import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';
import { SUPABASE_KEY, SUPABASE_URL } from './config';

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: {
    storage: Platform.OS === 'web' && typeof window === 'undefined' ? undefined : AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

// Forny login-token kun mens appen er åben (anbefalet af Supabase til mobilapps)
if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}

// Fejlkoder fra databasens booking-funktioner → tekst til brugeren
const MESSAGES: Record<string, string> = {
  not_logged_in: 'Du skal være logget ind.',
  trial_expired: 'Din prøveuge er slut. Meld dig ind for at booke flere træninger.',
  not_bookable: 'Dette hold bookes ikke i appen.',
  child_required: 'Vælg hvilket barn du booker for.',
  adults_only: 'Børn kan kun bookes på børneholdene.',
  not_your_child: 'Barnet findes ikke på din konto.',
  cancelled: 'Træningen er aflyst.',
  started: 'Træningen er allerede startet.',
  not_open: 'Booking er ikke åbnet endnu.',
  forbidden: 'Det har du ikke adgang til.',
  wrong_day: 'Træningen findes ikke den dag.',
};
export function friendlyError(e: unknown): string {
  const msg = (e as any)?.message ?? String(e);
  for (const k of Object.keys(MESSAGES)) if (msg.includes(k)) return MESSAGES[k];
  if (/fetch|network/i.test(msg)) return 'Ingen forbindelse. Tjek dit internet og prøv igen.';
  return 'Noget gik galt. Prøv igen om lidt.';
}
