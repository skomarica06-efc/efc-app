// Offentlige nøgler. De må gerne ligge i appen: Supabase-nøglen er en "publishable" nøgle,
// og al adgang styres af sikkerhedsreglerne (RLS) i databasen. Sentry-DSN er også offentlig.
// Hemmelige nøgler (service role, Sentry auth token) må ALDRIG ligge her.
export const SUPABASE_URL = 'https://rovjwukgbwtcrniuehid.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_wHrIccLSP7OlcnjuYfALkQ_M9ARQjHB';
export const SENTRY_DSN = 'https://d39bb7e76e8fc1d353553fedd78c21dd@o4512646183780352.ingest.de.sentry.io/4512646233391184';
