import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Session as AuthSession } from '@supabase/supabase-js';
import { AppState } from 'react-native';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Occurrence, occurrenceByKey, RULES, ymd } from './data';
import { friendlyError, supabase } from './supabase';

// Brugere, bookinger og ventelister ligger i Supabase. Reglerne (72 t, prøveuge, pladser,
// venteliste) håndhæves af databasen – appen viser bare status og kalder funktionerne.
// Favoritter og beskedvalg gemmes lokalt på telefonen.

export type Role = 'proeve' | 'medlem' | 'traener' | 'admin';
export type User = {
  id: string; name: string; email: string; role: Role; trainerId?: string | null;
  memberNumber: number; trialStartedAt: string;
};
export type Child = { id: string; name: string; birthYear: number | null };
export type Prefs = { reminder: boolean; cancellations: boolean; news: boolean };
export type MyBooking = { o: Occurrence; childId: string | null; status: 'booked' | 'waitlist'; position: number | null };
export type Participant = { name: string; isChild: boolean; status: 'booked' | 'waitlist' | 'late_cancel' };

type Counts = { booked: number; waitlist: number; capacity: number; cancelled: boolean };
type Template = { capacity: number; bookable: boolean; active: boolean };

export type Status =
  | { kind: 'aftale' }
  | { kind: 'cancelled' }
  | { kind: 'done' }
  | { kind: 'notOpen'; opensAt: Date }
  | { kind: 'open'; spotsLeft: number; cap: number; booked: number }
  | { kind: 'full'; cap: number; waiting: number }
  | { kind: 'mine'; cap: number; booked: number; late: boolean }
  | { kind: 'mineWait'; position: number };

type Result = { ok: boolean; message: string };

type Ctx = {
  ready: boolean;
  loading: boolean;
  user: User | null;
  children: Child[];
  favorites: string[];
  prefs: Prefs;
  myBookings: MyBooking[];
  refresh: () => Promise<void>;
  status: (o: Occurrence, childId?: string | null) => Status;
  book: (o: Occurrence, childId?: string | null) => Promise<Result>;
  cancel: (o: Occurrence, childId?: string | null) => Promise<Result>;
  sendCode: (email: string, name: string) => Promise<Result>;
  verifyCode: (email: string, code: string, name: string) => Promise<Result>;
  logout: () => Promise<void>;
  deleteAccount: () => Promise<Result>;
  addChild: (name: string, birthYear: number | null) => Promise<Result>;
  removeChild: (id: string) => Promise<Result>;
  canManage: (o: Occurrence) => boolean;
  participants: (o: Occurrence) => Promise<Participant[]>;
  cancelClass: (o: Occurrence, reason: string) => Promise<Result>;
  toggleFavorite: (holdId: string) => void;
  setPref: (k: keyof Prefs, v: boolean) => void;
  trialDaysLeft: () => number | null;
  canBook: () => { ok: boolean; reason?: string };
};

const LOCAL_KEY = 'efc-local-v2';
const DAYS_AHEAD = 8;
const k = (o: Occurrence) => `${o.session.id}|${ymd(o.start)}`;
const mineKey = (o: Occurrence, childId?: string | null) => `${k(o)}|${childId ?? ''}`;

const BookingCtx = createContext<Ctx | null>(null);

export function BookingProvider({ children: kids }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [session, setSession] = useState<AuthSession | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [childList, setChildList] = useState<Child[]>([]);
  const [templates, setTemplates] = useState<Record<string, Template>>({});
  const [counts, setCounts] = useState<Record<string, Counts>>({});
  const [mine, setMine] = useState<Record<string, { status: 'booked' | 'waitlist'; position: number | null }>>({});
  const [favorites, setFavorites] = useState<string[]>([]);
  const [prefs, setPrefs] = useState<Prefs>({ reminder: true, cancellations: true, news: true });

  // Lokale valg
  useEffect(() => {
    AsyncStorage.getItem(LOCAL_KEY).then((raw) => {
      if (!raw) return;
      try { const j = JSON.parse(raw); setFavorites(j.favorites ?? []); if (j.prefs) setPrefs(j.prefs); } catch {}
    }).catch(() => {});
  }, []);
  const saveLocal = (f: string[], p: Prefs) => AsyncStorage.setItem(LOCAL_KEY, JSON.stringify({ favorites: f, prefs: p })).catch(() => {});

  // Login-tilstand
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session)).finally(() => setReady(true));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const from = new Date(); from.setDate(from.getDate() - 1);
      const to = new Date(); to.setDate(to.getDate() + DAYS_AHEAD);
      const [tpl, st] = await Promise.all([
        supabase.from('class_templates').select('key,capacity,bookable,active'),
        supabase.rpc('class_status', { p_from: ymd(from), p_to: ymd(to) }),
      ]);
      if (tpl.data) setTemplates(Object.fromEntries(tpl.data.map((t: any) => [t.key, { capacity: t.capacity, bookable: t.bookable, active: t.active }])));
      if (st.data) setCounts(Object.fromEntries(st.data.map((r: any) => [`${r.template_key}|${r.class_date}`, { booked: r.booked, waitlist: r.waitlist, capacity: r.capacity, cancelled: r.cancelled }])));

      const uid = session?.user.id;
      if (!uid) { setUser(null); setChildList([]); setMine({}); return; }
      const [prof, ch, mb] = await Promise.all([
        supabase.from('profiles').select('id,full_name,email,role,trainer_slug,member_number,trial_started_at').eq('id', uid).maybeSingle(),
        supabase.from('children').select('id,full_name,birth_year').order('created_at'),
        supabase.rpc('my_bookings', { p_from: ymd(from), p_to: ymd(to) }),
      ]);
      if (prof.data) {
        const p: any = prof.data;
        setUser({ id: p.id, name: p.full_name || (p.email ?? '').split('@')[0], email: p.email ?? '', role: p.role, trainerId: p.trainer_slug, memberNumber: p.member_number, trialStartedAt: p.trial_started_at });
      }
      if (ch.data) setChildList(ch.data.map((c: any) => ({ id: c.id, name: c.full_name, birthYear: c.birth_year })));
      if (mb.data) setMine(Object.fromEntries(mb.data.map((b: any) => [`${b.template_key}|${b.class_date}|${b.child_id ?? ''}`, { status: b.status, position: b.waitlist_position }])));
    } finally {
      setLoading(false);
    }
  }, [session?.user.id]);

  useEffect(() => { if (ready) refresh().catch(() => {}); }, [ready, refresh]);

  // Hent friske tal, når appen åbnes igen
  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => { if (st === 'active') refresh().catch(() => {}); });
    return () => sub.remove();
  }, [refresh]);

  const trialDaysLeft = useCallback(() => {
    if (!user || user.role !== 'proeve') return null;
    const end = new Date(user.trialStartedAt).getTime() + RULES.trialDays * 864e5;
    return Math.max(0, Math.ceil((end - Date.now()) / 864e5));
  }, [user]);

  const canBook = useCallback(() => {
    if (!user) return { ok: false, reason: 'Log ind for at booke' };
    if (user.role === 'proeve' && (trialDaysLeft() ?? 0) <= 0) return { ok: false, reason: 'Din prøveuge er slut. Meld dig ind for at booke flere træninger.' };
    return { ok: true };
  }, [user, trialDaysLeft]);

  const status = useCallback((o: Occurrence, childId?: string | null): Status => {
    const t = templates[o.session.id];
    if (o.session.level === 'aftale' || (t && !t.bookable)) return { kind: 'aftale' };
    const c = counts[k(o)];
    if (c?.cancelled) return { kind: 'cancelled' };
    const now = Date.now();
    if (o.start.getTime() <= now) return { kind: 'done' };
    const cap = c?.capacity ?? t?.capacity ?? RULES.defaultCapacity;
    const booked = c?.booked ?? 0;
    const waiting = c?.waitlist ?? 0;
    const m = mine[mineKey(o, childId)];
    if (m?.status === 'booked') return { kind: 'mine', cap, booked, late: now > o.start.getTime() - RULES.cancelHoursBefore * 36e5 };
    if (m?.status === 'waitlist') return { kind: 'mineWait', position: m.position ?? 1 };
    const opensAt = new Date(o.start.getTime() - RULES.opensHoursBefore * 36e5);
    if (now < opensAt.getTime()) return { kind: 'notOpen', opensAt };
    if (booked >= cap) return { kind: 'full', cap, waiting };
    return { kind: 'open', spotsLeft: cap - booked, cap, booked };
  }, [templates, counts, mine]);

  const book = useCallback(async (o: Occurrence, childId?: string | null): Promise<Result> => {
    const { data, error } = await supabase.rpc('book_class', { p_key: o.session.id, p_date: ymd(o.start), p_child: childId ?? null });
    await refresh().catch(() => {});
    if (error) return { ok: false, message: friendlyError(error) };
    return data === 'waitlist'
      ? { ok: true, message: 'Du er på ventelisten. Får du en plads, får du besked med det samme.' }
      : { ok: true, message: 'Du er booket. Vi ses på måtten!' };
  }, [refresh]);

  const cancel = useCallback(async (o: Occurrence, childId?: string | null): Promise<Result> => {
    const before = mine[mineKey(o, childId)]?.status;
    const late = before === 'booked' && Date.now() > o.start.getTime() - RULES.cancelHoursBefore * 36e5;
    const { error } = await supabase.rpc('cancel_booking', { p_key: o.session.id, p_date: ymd(o.start), p_child: childId ?? null });
    await refresh().catch(() => {});
    if (error) return { ok: false, message: friendlyError(error) };
    if (before === 'waitlist') return { ok: true, message: 'Du er fjernet fra ventelisten.' };
    return { ok: true, message: late ? 'Du er meldt fra. Træneren kan se, at det var en sen afmelding.' : 'Du er meldt fra. Pladsen går videre til ventelisten.' };
  }, [mine, refresh]);

  const sendCode = useCallback(async (email: string, name: string): Promise<Result> => {
    const { error } = await supabase.auth.signInWithOtp({ email: email.trim().toLowerCase(), options: { shouldCreateUser: true, data: { full_name: name.trim() } } });
    if (error) {
      if (/rate|seconds/i.test(error.message)) return { ok: false, message: 'Vent lidt, før du beder om en ny kode.' };
      return { ok: false, message: friendlyError(error) };
    }
    return { ok: true, message: `Vi har sendt en kode til ${email.trim()}.` };
  }, []);

  const verifyCode = useCallback(async (email: string, code: string, name: string): Promise<Result> => {
    const { data, error } = await supabase.auth.verifyOtp({ email: email.trim().toLowerCase(), token: code.trim(), type: 'email' });
    if (error || !data.session) return { ok: false, message: 'Koden passer ikke eller er udløbet. Prøv igen.' };
    // Eksisterende brugere uden navn får navnet gemt
    if (name.trim()) await supabase.from('profiles').update({ full_name: name.trim() }).eq('id', data.session.user.id).eq('full_name', '');
    return { ok: true, message: 'Du er logget ind.' };
  }, []);

  const logout = useCallback(async () => { await supabase.auth.signOut(); setUser(null); setMine({}); setChildList([]); }, []);

  const deleteAccount = useCallback(async (): Promise<Result> => {
    const { error } = await supabase.rpc('delete_my_account');
    if (error) return { ok: false, message: friendlyError(error) };
    await supabase.auth.signOut().catch(() => {});
    setUser(null); setMine({}); setChildList([]);
    return { ok: true, message: 'Din konto er slettet.' };
  }, []);

  const addChild = useCallback(async (name: string, birthYear: number | null): Promise<Result> => {
    if (!user) return { ok: false, message: 'Log ind først.' };
    const { error } = await supabase.from('children').insert({ parent_id: user.id, full_name: name.trim(), birth_year: birthYear });
    await refresh().catch(() => {});
    return error ? { ok: false, message: friendlyError(error) } : { ok: true, message: `${name.trim()} er tilføjet.` };
  }, [user, refresh]);

  const removeChild = useCallback(async (id: string): Promise<Result> => {
    const { error } = await supabase.from('children').delete().eq('id', id);
    await refresh().catch(() => {});
    return error ? { ok: false, message: friendlyError(error) } : { ok: true, message: 'Barnet er fjernet.' };
  }, [refresh]);

  const canManage = useCallback((o: Occurrence) => {
    if (!user) return false;
    if (user.role === 'admin') return true;
    return user.role === 'traener' && !!user.trainerId && o.session.coaches.includes(user.trainerId);
  }, [user]);

  const participants = useCallback(async (o: Occurrence): Promise<Participant[]> => {
    const { data, error } = await supabase.rpc('class_participants', { p_key: o.session.id, p_date: ymd(o.start) });
    if (error) throw new Error(friendlyError(error));
    return (data ?? []).map((r: any) => ({ name: r.name || 'Uden navn', isChild: r.is_child, status: r.status }));
  }, []);

  const cancelClass = useCallback(async (o: Occurrence, reason: string): Promise<Result> => {
    const { error } = await supabase.rpc('cancel_class', { p_key: o.session.id, p_date: ymd(o.start), p_reason: reason || null });
    await refresh().catch(() => {});
    return error ? { ok: false, message: friendlyError(error) } : { ok: true, message: 'Træningen er aflyst.' };
  }, [refresh]);

  const myBookings = useMemo<MyBooking[]>(() => {
    const now = Date.now();
    return Object.entries(mine).map(([key, v]) => {
      const [tkey, date, child] = key.split('|');
      const o = occurrenceByKey(`${tkey}_${date}`);
      return o ? { o, childId: child || null, status: v.status, position: v.position } : null;
    }).filter((x): x is MyBooking => !!x && x.o.end.getTime() > now).sort((a, b) => +a.o.start - +b.o.start);
  }, [mine]);

  const value = useMemo<Ctx>(() => ({
    ready, loading, user, children: childList, favorites, prefs, myBookings, refresh, status, book, cancel,
    sendCode, verifyCode, logout, deleteAccount, addChild, removeChild, canManage, participants, cancelClass,
    trialDaysLeft, canBook,
    toggleFavorite: (id) => setFavorites((f) => { const n = f.includes(id) ? f.filter((x) => x !== id) : [...f, id]; saveLocal(n, prefs); return n; }),
    setPref: (key, v) => setPrefs((p) => { const n = { ...p, [key]: v }; saveLocal(favorites, n); return n; }),
  }), [ready, loading, user, childList, favorites, prefs, myBookings, refresh, status, book, cancel, sendCode, verifyCode, logout, deleteAccount, addChild, removeChild, canManage, participants, cancelClass, trialDaysLeft, canBook]);

  return <BookingCtx.Provider value={value}>{kids}</BookingCtx.Provider>;
}

export const useBooking = () => {
  const c = useContext(BookingCtx);
  if (!c) throw new Error('useBooking skal bruges inden for BookingProvider');
  return c;
};
