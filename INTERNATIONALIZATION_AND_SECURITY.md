# Global Infrastructure & Identity (Modulo A)

**Stato del modulo:** proposta architetturale; componenti descritti sotto come implementati, proposti o bloccati. **Non è una dichiarazione di conformità legale né un via libera al deploy pubblico.** Verifica documentale: 31 dicembre 2026. Scope esclusivo: identità, infrastruttura, i18n e sicurezza; prodotto/sourcing, demand/matching, offers, social, AI e relativi costi sono coperti altrove.

## Executive decision

Conservare l’MVP come monolite modulare Next.js/TypeScript: route handlers server-side, Prisma e CI già esistenti. Mantenere SQLite esclusivamente per lo sviluppo attuale finché la migrazione pianificata a PostgreSQL non è verificata. Prima di una beta multi-istanza, rendere PostgreSQL il database operativo, introdurre Auth provider-portable con Supabase Auth quale adapter iniziale previsto ma non configurato, identità e autorizzazioni verificate sul server, moderazione e audit, rate limit condiviso, procedure privacy e restore provate.

I campi MVP esistenti restano invariati in questa fase: `Demand.country` e `Demand.currency` mantengono i default attuali `IT`/`EUR`; non introdurre ora `ownerId`, locale o altri campi nello schema. L’identità viene derivata da sessione verificata e il collegamento owner sarà una migrazione separata, non un valore ricevuto dal client. Non rendere pubbliche nuove operazioni non protette. Nessun progetto Supabase, SMTP, segreto o provider è attivato da questa specifica.

## Stato, riuso e implementazione

| Area | Stato | Riuso / lavoro richiesto |
|---|---|---|
| Monolite e API | **Implementato** | Next.js App Router, TypeScript strict, route handlers, validazione Zod, Prisma, gestione errori e GitHub Actions. Estendere in moduli server-side senza microservizi. |
| Persistenza target | **Proposto** | PostgreSQL per deployment multi-istanza; migrazioni Prisma versionate e verificate; SQLite resta modalità locale transitoria. Conversione schema non equivale a cambiare solo `DATABASE_URL`. |
| Auth | **Bloccato** | Nessun provider collegato. Interfaccia `IdentityProvider`/adapter isolata; Supabase Auth via `@supabase/ssr` è opzione iniziale, soggetta a credenziali e configurazione approvate. Sessione cookie server-side, verifica claims/token lato server per ogni request protetta. |
| Ownership / ruoli | **Bloccato** | Nessun account né ownership oggi. In una migrazione successiva: `ownerId` referenzia ID stabile del provider; ruoli e policy interne applicate in server handlers, non dedotte dal client. |
| Moderazione / audit | **Bloccato** | Non esistono stati di moderazione, strumenti admin o audit. Proporre workflow esplicito e registro append-only, accesso admin ristretto e motivazione/actor per azioni privilegiate. |
| Rate limit condiviso | **Bloccato** | Nessun limitatore presente. Integrare un’interfaccia storage-backed comune a istanze; non usare memoria di processo o limiti Auth come protezione degli endpoint di prodotto. |
| Privacy / retention / recovery | **Bloccato** | Nessuna procedura verificata. Definire minimizzazione, accesso/export/cancellazione, retention e backup/restore test prima della beta. |
| I18n e dati geografici | **Proposto** | Standard di interoperabilità raccomandati per i nuovi contratti: locale BCP 47, valuta ISO 4217, paese ISO 3166, fuso IANA. Non sostituire ora i campi MVP né assumere disponibilità commerciale per paese. |

## Identità e autorizzazione

Definire un contratto provider-neutral (`getCurrentIdentity`, `requireIdentity`, `signIn`, `signOut`, callback e revoca) e tenere SDK, cookie e callback del provider in un adapter server-side. Conservare solo l’identificatore issuer-scoped dell’utente e i dati minimi necessari; non copiare password, token o segreti nel database applicativo o nei log. L’ID deve includere/essere vincolato all’issuer per evitare collisioni tra provider. La sostituzione provider richiede migrazione esplicita degli account, non un cambio di SDK.

Auth autentica, ma non concede automaticamente privilegi applicativi. Le route handlers che mutano dati ottengono l’identità dal contesto di request verificato dal server; ignorano `userId`/ruolo dichiarati dal browser. Una sessione assente o non valida produce risposta non autorizzata; l’utente autenticato senza permesso riceve forbidden. Ogni query di modifica deve includere la condizione owner o la policy di ruolo nella stessa operazione/transazione; testare IDOR su lettura, update e delete. Le letture pubbliche, se abilitate dopo moderazione, espongono esclusivamente campi approvati e minimizzati.

Ruoli iniziali da specificare prima dell’implementazione: utente, moderatore, amministratore. Principio del minimo privilegio, deny-by-default, separazione tra ruoli di contenuto e ruoli operativi, bootstrap admin controllato fuori dal client. Nessuna impersonificazione o escalation da pannello senza audit. Gli scope precisi e le regole di accesso della beta sono decisioni di prodotto/owner bloccanti.

## Moderazione, audit e API abuse

La futura pubblicazione di richieste deve essere subordinata a uno stato di moderazione applicativo distinto dallo stato di domanda commerciale: proposta `PENDING`, `APPROVED`, `REJECTED`, `REMOVED`, con transizioni permesse esplicite. In beta chiusa, le nuove richieste restano non pubbliche finché non approvate. Endpoint di report, coda moderazione e azioni admin richiedono autorizzazione dedicata; non inventare metriche o stato verificato. Registra chi ha fatto cosa, quando, oggetto, esito e motivo codificato; minimizza il testo libero potenzialmente personale. L’audit è append-only per ruoli applicativi ordinari, con accesso, retention e protezione definiti; non è sostitutivo dei log infrastrutturali.

Il rate limit è un servizio condiviso dietro interfaccia (`consume(key, policy)`), con storage atomico condiviso tra istanze, finestre/quote configurabili e comportamento fail-closed o degrado definito in base alla sensibilità. Chiavi composite per endpoint e soggetto: account, IP normalizzato o hash temporaneo con rotazione del segreto; non conservare indirizzi IP più del necessario. Limiti più stringenti su creazione, login/recovery e report; limiti di payload, timeout, validazione server-side, protezione CSRF coerente con cookie/sessione e controlli di origine. Challenge/honeypot solo se necessario e accessibile. Il rate limit Auth protegge il provider, non rimpiazza il limite applicativo. Definire risposte 429 e `Retry-After`, metriche aggregate e test concorrenza. Scelta del backend e soglie sono **proposte/bloccate** in attesa del deployment target; evitare claim di costo.

## Localizzazione, valute e geografie

Per nuovi contratti e preferenze utente adottare **BCP 47** per locale/lingua (es. `it-IT` come esempio sintattico, non come unica lingua), **ISO 4217** per identificatore valuta alfabetico di tre lettere, **ISO 3166** per identificatori paese (alpha-2 raccomandato come codice generale), e nomi **IANA TZDB** per zone temporali (es. `Europe/Rome` solo esempio). Questi sono formati interoperabili, non elenchi statici da hardcodare né indicazioni su disponibilità o conformità commerciale. La loro manutenzione segue le autorità registri/standard, i cui valori possono evolvere. [3] [4] [5] [6]

Separare la **UX** dalle **fonti autorevoli**: la UI localizza etichette e nomi visualizzati; il valore persistito/API resta codice normalizzato validato contro snapshot/versione corrente di un registry o catalogo mantenuto. L’utente può scegliere locale, valuta di visualizzazione, paese di residenza/destinazione e fuso indipendentemente quando il caso d’uso lo consente. Il paese preferito non prova residenza, eleggibilità o copertura di spedizione. Valuta di display non converte né sostituisce la valuta originale di un’offerta; ogni conversione futura deve dichiarare fonte/timestamp e non mutare importo originale. Importi già in minor units restano tali sino a una decisione di schema separata; non assumere uguale numero di decimali per ogni valuta. Date istantanee persistite in UTC; rendere in fuso IANA scelto/contestuale. Usare il registro locale/ICU per label, ordinamento e pluralizzazione, senza inferire codice dal nome tradotto.

Le capacità di mercato sono configurazione separata e versionabile (feature flag, disponibilità per regioni/mercati), non enum chiuso né logica `if country == ...` incorporata nei modelli. Non introdurre blocchi permanenti per paese o categoria. Consentire paesi, valute e fusi nuovi senza migrazione schema, ma sottoporre copertura effettiva, privacy e requisiti operativi a decisione separata. I campi esistenti `country` e `currency` non cambiano nel lavoro corrente; migrazione a codici validati/normalizzati e rimozione dei default impliciti richiede analisi dati e fase compatibile.

## Protezione dati, privacy e retention

Prima della beta: definire titolare/responsabili e basi/avvisi applicabili con revisione competente; minimizzare i dati, scoraggiare PII nei titoli/descrizioni, limitare accessi e logging, classificare dati account, contenuti, log e audit. Cancellazione account e Demand devono definire in modo verificabile cancellazione, anonimizzazione o conservazione eccezionale documentata; cancellare accessi provider e sessioni quando richiesto. Definire export per account, rettifica e tempi/owner di evasione secondo la policy scelta. Non promettere conformità a leggi senza valutazione legale per mercati reali.

Impostare una matrice di retention per ciascuna classe dati con durata, ragione, owner e job/verifica di cancellazione; oggi nessun periodo è noto, quindi resta decisione **bloccata**. Redigere log strutturati con request ID, attore pseudonimizzato, azione ed esito; escludere token, cookie, password, query sensibili e contenuti integrali non necessari. Segreti solo in secret manager del deployment, rotazione e accessi tracciati; nessun segreto in repository, log o bundle client. HTTPS e cookie Secure/HttpOnly/SameSite appropriati; configurazione anti-cache per risposte personalizzate.

## Backup, recovery e continuità

PostgreSQL è la destinazione, non una garanzia automatica di recuperabilità. Decidere RPO/RTO e owner; abilitare una strategia backup/export adeguata al deployment, cifratura e accesso minimo; proteggere snapshot/segreti separatamente; includere schema/migrazioni. Prima della beta documentare restore isolato da backup reale, verifica integrità/relazioni e smoke test applicativi, registrando durata, esito e lacune. Pianificare prova periodica e procedura di incident/recovery. Non assumere funzionalità o prezzi di un piano managed senza verifica: provider, frequenza, retention e responsabilità sono **bloccati** fino alla scelta infra. Backup non sostituisce retention o deletion policy.

## Dipendenze, rollout e feature flags

Ordine compatibile: (0) baseline e test regressione MVP; (1) decisioni deploy/owner e PostgreSQL, migrazioni additive e prova restore; (2) adapter identity + callback/cookie config in ambiente non produttivo; (3) lookup identità server-side e associazione owner senza fidarsi del client; (4) autorizzazioni e operazioni owner-only; (5) moderazione/audit e privacy operations; (6) rate limit condiviso e hardening; (7) test end-to-end e beta privata. Non bloccare design dei moduli B–F: condividere contratto user ID e codici standard, ma non modificare i loro modelli/ambiti in questo documento.

Feature flags server-side, con default sicuro: `auth_required`, `private_beta`, `demand_public_read`, `moderation_required`, `shared_rate_limit`, `locale_preferences`. La flag non deve bypassare autorizzazioni in produzione; accesso operatori e cambi devono essere auditabili. Prima del cutover mantenere endpoint/contratto MVP compatibile ove possibile, ma attivare gate pubblico solo dopo protezioni. Importazione dati legacy: identificare richieste preesistenti senza owner, non assegnarle fittiziamente a utenti; mantenerle private/non pubbliche finché una policy approvata non decide revisione, associazione esplicita o rimozione. Nessun cambio ai campi MVP nel deliverable corrente.

## Test e criteri di completamento

Test unitari per adapter e policy; test integrazione con PostgreSQL reale di test e migrazioni da schema pulito; non usare SQLite come prova equivalente di semantica PostgreSQL. Test route per anonimo/autenticato/owner/non-owner/moderatore/admin e verifica che ID client manipolato non cambi owner. Test moderazione: nessun pending visibile, transizioni illegali negate, ogni decisione auditata. Test rate limit concorrente multi-istanza e indisponibilità dello storage secondo policy. Test sessione invalida/scaduta, cookie refresh e cache isolation; regressione CSRF/origin. Test normalizzazione/validazione BCP 47, ISO 4217, ISO 3166, IANA zone, input sconosciuto senza crash, date/ora con DST, visualizzazione importi senza alterare valuta originale. Test export/cancellazione/retention su fixture sintetiche non rappresentanti utenti reali. Test backup→restore isolato e CI per lint/typecheck/build/test/migrate.

**Completamento del modulo per beta privata** solo quando: PostgreSQL e migrazioni sono riproducibili in CI; Auth configurata in ambiente autorizzato e indipendente dal codice Demand; sessione verificata server-side; ownership e ruoli testati; moderazione e audit operativi; rate limiting condiviso provato; policy privacy/retention approvate e flussi accesso/cancellazione verificati; restore reale riuscito e RPO/RTO approvati; gate e runbook attivati; regressioni MVP superate. Fino ad allora stato **non pronto** e endpoint esposti solo in locale o con perimetro privato esterno autorizzato.

## Riferimenti

Documenti di progetto: [`PROJECT_MASTER.md`](./PROJECT_MASTER.md), [`ARCHITECTURE.md`](./ARCHITECTURE.md), [`MVP_REVIEW.md`](./MVP_REVIEW.md), [`BETA_READINESS.md`](./BETA_READINESS.md) e [`prisma/schema.prisma`](./prisma/schema.prisma), baseline letta il 31 dicembre 2026.

[1]: https://supabase.com/docs/guides/auth/server-side/nextjs "Supabase SSR with Next.js" (consultata il 31 dicembre 2026).
[2]: https://www.postgresql.org/docs/current/ddl-constraints.html "PostgreSQL constraints" (consultata il 31 dicembre 2026).
[3]: https://www.rfc-editor.org/rfc/rfc5646 "IETF RFC 5646: Tags for Identifying Languages" (consultata il 31 dicembre 2026).
[4]: https://www.iso.org/iso-4217-currency-codes.html "ISO 4217 currency codes" (consultata il 31 dicembre 2026).
[5]: https://www.iso.org/iso-3166-country-codes.html "ISO 3166 country codes" (consultata il 31 dicembre 2026).
[6]: https://www.iana.org/time-zones "IANA Time Zone Database" (consultata il 31 dicembre 2026).

**Gap deliberati:** non verificati pricing/quote/limiti dei provider; non consultato un pricing Supabase perché non è necessario a questa specifica. Non valutati requisiti legali per mercati non definiti, backend rate limit, hosting, email provider, SLA, RPO/RTO o retention: richiedono scelta owner e verifiche dedicate. Nessuna conclusione di disponibilità commerciale per paese.
