import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Occurrence, RULES } from './data';

// PROTOTYPE: Alt gemmes lokalt på telefonen. Når backend (Supabase) er oprettet,
// flyttes brugere, bookinger og ventelister til serveren med samme regler.

export type Role = 'medlem' | 'proeve' | 'traener';
export type User = { name: string; email: string; role: Role; trainerId?: string; createdAt: string };
export type Prefs = { reminder: boolean; cancellations: boolean; news: boolean };

type State = {
  user: User | null;
  bookings: Record<string, 'booked' | 'waitlist'>;
  favorites: string[];
  prefs: Prefs;
};

const KEY = 'efc-proto-v1';
const initial: State = { user: null, bookings: {}, favorites: [], prefs: { reminder: true, cancellations: true, news: true } };

// Simuleret belægning, så prototypen viser fulde hold og venteliste. Erstattes af rigtige tal fra serveren.
const hash = (s: string) => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); };
export function othersBooked(o: Occurrence) {
  const cap = RULES.defaultCapacity;
  const h = hash(o.key);
  if (h % 7 === 0) return { booked: cap, waiting: 1 + (h % 4) };
  const hoursLeft = (o.start.getTime() - Date.now()) / 36e5;
  const fill = Math.max(0.15, Math.min(0.9, 1 - hoursLeft / (RULES.opensHoursBefore * 1.3)));
  return { booked: Math.min(cap - 1, Math.round(cap * fill * (0.55 + (h % 40) / 100))), waiting: 0 };
}

export type Status =
  | { kind: 'aftale' }
  | { kind: 'done' }
  | { kind: 'notOpen'; opensAt: Date }
  | { kind: 'open'; spotsLeft: number; cap: number; booked: number }
  | { kind: 'full'; cap: number; waiting: number }
  | { kind: 'mine'; canCancel: boolean; cap: number; booked: number }
  | { kind: 'mineWait'; position: number; canCancel: boolean };

type Ctx = State & {
  ready: boolean;
  status: (o: Occurrence) => Status;
  book: (o: Occurrence) => 'booked' | 'waitlist' | 'denied';
  cancel: (o: Occurrence) => boolean;
  login: (u: Omit<User, 'createdAt'>) => void;
  logout: () => void;
  deleteAccount: () => void;
  toggleFavorite: (holdId: string) => void;
  setPref: (k: keyof Prefs, v: boolean) => void;
  trialDaysLeft: () => number | null;
  canBook: () => { ok: boolean; reason?: string };
};

const BookingCtx = createContext<Ctx | null>(null);

export function BookingProvider({ children }: { children: React.ReactNode }) {
  const [st, setSt] = useState<State>(initial);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY).then((raw) => { if (raw) try { setSt({ ...initial, ...JSON.parse(raw) }); } catch {} }).finally(() => setReady(true));
  }, []);
  useEffect(() => { if (ready) AsyncStorage.setItem(KEY, JSON.stringify(st)).catch(() => {}); }, [st, ready]);

  const trialDaysLeft = useCallback(() => {
    if (!st.user || st.user.role !== 'proeve') return null;
    const end = new Date(st.user.createdAt).getTime() + RULES.trialDays * 864e5;
    return Math.max(0, Math.ceil((end - Date.now()) / 864e5));
  }, [st.user]);

  const canBook = useCallback(() => {
    if (!st.user) return { ok: false, reason: 'Log ind for at booke' };
    if (st.user.role === 'proeve' && (trialDaysLeft() ?? 0) <= 0) return { ok: false, reason: 'Din prøveuge er slut – meld dig ind for at booke' };
    return { ok: true };
  }, [st.user, trialDaysLeft]);

  const status = useCallback((o: Occurrence): Status => {
    if (o.session.level === 'aftale') return { kind: 'aftale' };
    const now = Date.now();
    if (o.start.getTime() <= now) return { kind: 'done' };
    const opensAt = new Date(o.start.getTime() - RULES.opensHoursBefore * 36e5);
    const cap = RULES.defaultCapacity;
    const others = othersBooked(o);
    const canCancel = now < o.start.getTime() - RULES.cancelHoursBefore * 36e5;
    const mine = st.bookings[o.key];
    if (mine === 'booked') return { kind: 'mine', canCancel, cap, booked: Math.min(cap, others.booked + 1) };
    if (mine === 'waitlist') return { kind: 'mineWait', position: others.waiting + 1, canCancel: true };
    if (now < opensAt.getTime()) return { kind: 'notOpen', opensAt };
    if (others.booked >= cap) return { kind: 'full', cap, waiting: others.waiting };
    return { kind: 'open', spotsLeft: cap - others.booked, cap, booked: others.booked };
  }, [st.bookings]);

  const book = useCallback((o: Occurrence) => {
    if (!canBook().ok) return 'denied' as const;
    const s = status(o);
    if (s.kind === 'open') { setSt((p) => ({ ...p, bookings: { ...p.bookings, [o.key]: 'booked' } })); return 'booked' as const; }
    if (s.kind === 'full') { setSt((p) => ({ ...p, bookings: { ...p.bookings, [o.key]: 'waitlist' } })); return 'waitlist' as const; }
    return 'denied' as const;
  }, [status, canBook]);

  const cancel = useCallback((o: Occurrence) => {
    const s = status(o);
    if ((s.kind === 'mine' || s.kind === 'mineWait') && s.canCancel) {
      setSt((p) => { const b = { ...p.bookings }; delete b[o.key]; return { ...p, bookings: b }; });
      return true;
    }
    return false;
  }, [status]);

  const value = useMemo<Ctx>(() => ({
    ...st, ready, status, book, cancel, trialDaysLeft, canBook,
    login: (u) => setSt((p) => ({ ...p, user: { ...u, createdAt: new Date().toISOString() } })),
    logout: () => setSt((p) => ({ ...p, user: null })),
    deleteAccount: () => setSt(initial),
    toggleFavorite: (id) => setSt((p) => ({ ...p, favorites: p.favorites.includes(id) ? p.favorites.filter((x) => x !== id) : [...p.favorites, id] })),
    setPref: (k, v) => setSt((p) => ({ ...p, prefs: { ...p.prefs, [k]: v } })),
  }), [st, ready, status, book, cancel, trialDaysLeft, canBook]);

  return <BookingCtx.Provider value={value}>{children}</BookingCtx.Provider>;
}

export const useBooking = () => {
  const c = useContext(BookingCtx);
  if (!c) throw new Error('useBooking skal bruges inden for BookingProvider');
  return c;
};
