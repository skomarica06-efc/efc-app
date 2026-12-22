# Esbjerg Fightcenter – app

Klubbens app til iPhone og Android (Expo / React Native).

## Adskilt fra hjemmesiden

| | Hjemmeside | App |
|---|---|---|
| GitHub-repo | `esbjergfightcenter` | `efc-app` |
| Teknik | Astro | Expo / React Native |
| Udgives via | Netlify (automatisk ved push) | Expo Build → App Store og Google Play |

- De to projekter deler **ingen kode**. En ændring i det ene repo kan ikke ødelægge det andet.
- Det eneste, de deler, er **data** (hold, skema, trænere, nyheder). Hjemmesiden er kilden.
  Appen har lige nu en kopi i `data/`. Senere henter appen dataene fra hjemmesiden.
- Ændres datafilernes opbygning på hjemmesiden, skal appen testes bagefter.

## Kom i gang

```bash
npm install
npx expo start      # udviklingsserver
npx tsc --noEmit    # typetjek
```

## Booking-regler (aftalt 22/12-2026)

Står i `lib/data.ts` under `RULES`: booking åbner 72 timer før, afmelding senest 2 timer før,
prøvetrænere kan booke i 7 dage. Standard 30 pladser pr. hold er en antagelse.

## Status

Prototype. Login og bookinger gemmes lokalt på telefonen, indtil backend (Supabase) er sat op.

## Backend (Supabase) og fejlrapportering (Sentry)

- **Supabase-projekt:** `rovjwukgbwtcrniuehid` (EU, Irland). Tabeller: `profiles`, `class_templates`, `bookings`, `children`, `class_cancellations`, `late_cancellations`, `push_tokens`, `admin_emails`.
- Alle booking-regler ligger i databasefunktioner: `book_class`, `cancel_booking`, `my_bookings`, `class_status`, `class_participants`, `cancel_class`, `set_role`, `delete_my_account`.
- `class_templates.key` = `"<ugedag>-<start>-<hold>"` og skal passe med `data/schedule.json`. Ændres skemaet på hjemmesiden, skal tabellen og appens kopi opdateres.
- Nye brugere bliver prøvetræner (7 dage). E-mails i `admin_emails` bliver admin automatisk.
- Børn bookes af forælderen (`children` + `bookings.child_id`). Kun børnehold kan bookes for børn.
- **Sentry:** org `esbjerg-fight-center`, projekt `efc-app` (EU). Upload af source maps er slået fra, indtil der ligger et `SENTRY_AUTH_TOKEN` som hemmelighed i EAS.
