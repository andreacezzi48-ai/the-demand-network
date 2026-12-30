# Beta privata — readiness e scelta infrastrutturale

## Stato attuale (non pronto per beta pubblica)
Demand Cards sono leggibili e creabili senza account. Non esistono ownership, modifica/cancellazione, moderazione, rate limiting, gestione delle richieste privacy o backup production. Il database configurato è SQLite locale; non usarlo per deployment pubblico multi-istanza. La beta deve restare locale o dietro un accesso privato esterno finché non sono completate le protezioni seguenti.

## Valutazione Supabase (consultato 31 dicembre 2026)
La pagina ufficiale prezzi indica Free a $0 con PostgreSQL 500 MB/progetto, 50.000 MAU, 5 GB egress, 1 GB Storage e al massimo 2 progetti attivi; i progetti Free possono essere sospesi dopo circa 7 giorni di attività database insufficiente. Non include backup automatici. È adeguato per prototipo/pilot con dati non critici se si accetta la pausa e si esportano backup autonomamente.

Il piano Pro parte da $25/mese; include 8 GB database/progetto, 100.000 MAU, 250 GB egress, backup giornalieri per 7 giorni e progetti non sospesi per inattività. I costi/limiti possono cambiare e devono essere riconfermati prima dell’attivazione. Le quote MAU non sono il vincolo più probabile del pilot; disponibilità, backup, email e recovery sono più rilevanti.

Supabase Auth è incluso, ma il provider email integrato è limitato a 2 email/ora per progetto: per inviti reali e flussi di recovery serve configurare SMTP proprio oppure un Email Send Hook e verificarne costi/termini. Auth include limiti di richiesta; non sostituisce il rate limiting applicativo dei form pubblici.

**Raccomandazione:** prima beta chiusa: un progetto Supabase Free può bastare se accetti la possibile pausa, configuri backup/export e invii gli inviti manualmente o con SMTP approvato. Per una beta affidabile con accesso continuativo e backup gestiti, pianificare il Pro da $25/mese (prezzo attuale della pagina al momento della verifica). Non è stato creato alcun progetto né collegata alcuna chiave.

## Architettura di migrazione
- Provider runtime target: PostgreSQL gestito su Supabase; mantenere SQLite solo come modalità di sviluppo locale.
- Il provider Prisma è dichiarato nello schema e non può essere commutato cambiando solo una URL. Pianificare due schemi o una singola migrazione a PostgreSQL; preferibile passare l'intero team a PostgreSQL locale/managed prima di Beta, con `prisma migrate` e migration SQL versionate. Non usare `db push` su produzione.
- Collegare Next.js a Supabase Auth via `@supabase/ssr` con cookie server-side, callback e protezione delle route. Chiavi `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY` sono necessarie; la service-role key (se mai necessaria) deve restare solo lato server.
- Non fidarsi del `userId` ricevuto dal browser: derive ownership dall'identità verificata server-side.

## Requisiti pre-beta (bloccanti)
1. Autenticazione e inviti: sign-up disabilitato o allowlist; sessione server-side e verifica account.
2. Ownership: aggiungere `ownerId` a Demand; GET pubblico espone solo richieste moderate; PATCH/DELETE richiedono owner verificato. Registrare cancellazioni secondo retention policy.
3. Moderazione: stato `PENDING/APPROVED/REJECTED`; niente schede pubbliche prima di revisione nella prima coorte. Aggiungere report/abuse path e strumenti admin con audit log.
4. Rate limiting anti-spam per account e IP (con storage condiviso nel deployment), honeypot/CSRF appropriati e limiti di payload. Non fare affidamento su limiti per-processo in serverless.
5. Privacy: minimizzare dati; non chiedere PII nei campi descrittivi; informativa/consenso, retention e processo verificato per accesso/cancellazione account e richieste; gestione export e deletion cascade.
6. Operatività: PostgreSQL, migrations, backup verificabile/restore test, logging senza segreti/PII e monitoraggio errori.

## Dati e credenziali necessari dall'owner
- Creare un progetto Supabase e fornire i parametri pubblici di progetto tramite secret manager: URL e anon/publishable key.
- Configurare email SMTP/Email Send Hook se si vogliono inviti o recovery affidabili oltre le 2 email/ora built-in; fornire le credenziali al secret manager, mai al repository.
- Scegliere policy di invito, privacy/retention, moderazione e chi può accedere al pilot.
- Nessun segreto o dato di account è presente nel repository; auth, PostgreSQL e SMTP non sono attivi.

## Fonti ufficiali verificate
- [Supabase pricing](https://supabase.com/pricing) — limiti e prezzi dei piani (consultato 2026-12-31).
- [Supabase Free project pausing](https://supabase.com/docs/guides/platform/free-project-pausing) — sospensione dopo una settimana a bassa attività, resume.
- [Supabase Auth rate limits](https://supabase.com/docs/guides/auth/rate-limits) — limiti auth/email, provider built-in 2 email/ora.
