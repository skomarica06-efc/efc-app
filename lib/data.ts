import schedule from '../data/schedule.json';
import holdData from '../data/hold.json';
import traenereData from '../data/traenere.json';
import klubData from '../data/klub.json';
import nyhederData from '../data/nyheder.json';

// Data kommer fra hjemmesiden (samme JSON-filer). Senere hentes de live fra esbjergfightcenter.dk.
export type Session = {
  day: number; start: string; end: string; title: string; hold: string;
  also?: string[]; age: string; level: string; coaches: string[]; note?: string;
};
export type Hold = (typeof holdData)[number] & { page?: string };
export type Traener = (typeof traenereData)[number];
export type Nyhed = (typeof nyhederData)[number];

export const DAYS: string[] = schedule.days;
// id = nøglen i databasen (class_templates.key), fx "1-18.30-mma"
export const sessions = (schedule.sessions as Session[]).map((s) => ({ ...s, id: `${s.day}-${s.start}-${s.hold}` }));
const sById = new Map(sessions.map((s) => [s.id, s]));
export type SessionWithId = (typeof sessions)[number];
export const hold = holdData as Hold[];
export const traenere = traenereData as Traener[];
export const klub = klubData as any;
export const nyheder = nyhederData as Nyhed[];

export const LEVELS: Record<string, string> = { alle: 'Begyndervenligt', oevede: 'For øvede', aftale: 'Efter aftale' };
export const AGES: Record<string, string> = { born36: 'Børn 3–6 år', junior: 'Junior 7+ år', voksne: 'Unge & voksne' };

const tById = new Map(traenere.map((t) => [t.id, t]));
export const trainer = (id: string) => tById.get(id);
export const coachName = (id: string) => tById.get(id)?.name ?? id;
export const coachFirst = (id: string) => (tById.get(id)?.name ?? id).split(' ')[0];
export const coachesLine = (s: Session) => s.coaches.map(coachFirst).join(' & ');
export const holdById = (id: string) => hold.find((h) => h.id === id);
export const sessionsForHold = (id: string) => sessions.filter((s) => s.hold === id || s.also?.includes(id));
export const sessionsForTrainer = (id: string) => sessions.filter((s) => s.coaches.includes(id));

// ---- Booking-regler (aftalt 22/12-2026) ----
export const RULES = {
  opensHoursBefore: 72, // booking åbner 72 timer før
  cancelHoursBefore: 2, // afmelding under 2 timer før er tilladt, men vises som sen afmelding for træneren
  trialDays: 7, // prøvetrænere kan booke i 1 uge
  defaultCapacity: 30, // Aftalt: 30 pr. hold til en start. Det rigtige tal ligger i databasen pr. hold.
};

// Ét konkret træningspas på en bestemt dato
export type Occurrence = { key: string; session: SessionWithId; start: Date; end: Date };

const atTime = (date: Date, hhmm: string) => {
  const [h, m] = hhmm.split('.').map(Number);
  const d = new Date(date); d.setHours(h, m, 0, 0); return d;
};
export const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
// JS: 0 = søndag. Skemaet: 0 = mandag.
export const schedIndex = (d: Date) => (d.getDay() + 6) % 7;

export function occurrencesOn(date: Date): Occurrence[] {
  const di = schedIndex(date);
  return sessions
    .filter((s) => s.day === di)
    .map((s) => ({ key: `${s.id}_${ymd(date)}`, session: s, start: atTime(date, s.start), end: atTime(date, s.end) }))
    .sort((a, b) => a.start.getTime() - b.start.getTime());
}

export function occurrenceByKey(key: string): Occurrence | undefined {
  const [id, date] = key.split('_');
  const s = sById.get(id);
  if (!s || !date) return;
  const [y, mo, da] = date.split('-').map(Number);
  const d = new Date(y, mo - 1, da);
  return { key, session: s, start: atTime(d, s.start), end: atTime(d, s.end) };
}

export function upcoming(days = 7, from = new Date()): Occurrence[] {
  const out: Occurrence[] = [];
  for (let i = 0; i < days; i++) {
    const d = new Date(from); d.setDate(d.getDate() + i); d.setHours(0, 0, 0, 0);
    out.push(...occurrencesOn(d));
  }
  return out.filter((o) => o.end.getTime() > from.getTime());
}

export const isBookable = (s: Session) => s.level !== 'aftale';

export const fmtDay = (d: Date) => {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const x = new Date(d); x.setHours(0, 0, 0, 0);
  const diff = Math.round((x.getTime() - today.getTime()) / 864e5);
  if (diff === 0) return 'I dag';
  if (diff === 1) return 'I morgen';
  return `${DAYS[schedIndex(d)]} ${d.getDate()}/${d.getMonth() + 1}`;
};
export const fmtTime = (d: Date) => `${String(d.getHours()).padStart(2, '0')}.${String(d.getMinutes()).padStart(2, '0')}`;
export const fmtDate = (iso: string) => new Date(iso).toLocaleDateString('da-DK', { day: 'numeric', month: 'long', year: 'numeric' });
