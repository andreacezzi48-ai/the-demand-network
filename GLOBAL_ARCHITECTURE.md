# THE DEMAND NETWORK — Architettura globale

**Stato del documento:** architettura target e baseline implementata distinti. Snapshot iniziale verificata il 31 dicembre 2026; in questa iterazione `Demand.category` è stata resa libera e facoltativa e sono stati aggiunti gli 11 documenti collegati. PR #1 non è stata unita; nessun provider o servizio esterno è stato attivato.

THE DEMAND NETWORK resta un monolite modulare Next.js con Demand quale record centrale d’intento. Il progetto non è un marketplace transazionale: una Demand non è un ordine, Offer e Product hanno proprietari di dominio separati e nessuna offerta o prodotto viene generato per riempire un feed vuoto. Il database locale attuale è SQLite; PostgreSQL, autenticazione, sourcing, matching, social avanzato e AI sono obiettivi, non servizi già operativi.

## Baseline controllata e stato target

La verifica Git iniziale rileva `main`/`origin/main` a `63679bf` (`Initial public release: The Demand Network README, roadmap, license`) e checkout `manus/mvp-demand-cards` a `ac649c1` (`ci: update GitHub Actions to Node 24 releases`), allineato al remoto prima di questa iterazione. PR #1 era aperta verso `main` con head `ac649c19d0db503037763b2c3f68b44b2ee28e0c`. La modifica implementativa circoscritta sostituisce l’enum di otto categorie con testo facoltativo fino a 100 caratteri; il filtro resta testuale e i test lo coprono. Il lavoro documentale comprende gli 11 file elencati sotto. Nessun servizio esterno risulta attivato; registrare nel report conclusivo head/CI dopo il push.

| Area | Stato implementato osservato/documentato | Target, non attivo |
|---|---|---|
| Web/API | Next.js App Router, route handlers, TypeScript strict, Demand Card e API GET/POST v0, Zod, gestione errori, GitHub Actions; 9 test; categoria Demand testuale libera e facoltativa | Monolite con moduli di dominio e contratti versionati |
| Persistenza | Prisma 6 e schema SQLite locale. Demand ha `OPEN/MATCHING/CLOSED`; Product/Source/Offer sono rudimentali | PostgreSQL per beta condivisa; migrazioni versionate, restore verificato |
| Identity/safety | Nessun account, ownership, moderazione o rate limiting condiviso | Auth adapter, policy server-side, moderazione, audit, privacy, limiter condiviso |
| Catalogo/offerte | Nessun provider o feed attivo; nessun sourcing o flusso Offer verificato end-to-end | Dati con provenienza/diritti, offerte attribuibili e fresche, solo dopo grant verificati |
| Social/AI | Feed vuoto intenzionale; nessuna community, analytics o AI attiva | Slice progressive, flaggate e basate su fatti reali; fallback deterministici |

## Principi architetturali

- Un solo deploy applicativo e un solo schema relazionale per il monolite; moduli interni con ownership esplicita, dipendenze orientate verso contratti e servizi di dominio, non accesso arbitrario ai modelli altrui. Non introdurre microservizi, code o vector DB senza misure che giustifichino la complessità.
- Demand esprime intenzione e condizioni dichiarate. Non è transazione né prova di acquisto. Impression, click e follow non attestano domanda verificata.
- Nessun dato demo/fittizio può sembrare catalogo reale o attività utente. Fixture sintetiche sono ammesse solo in test e marcate come tali.
- Deterministico prima di AI. Matching hard constraints, denaro, disponibilità, autorizzazioni, visibilità e transizioni restano decisioni verificabili di dominio. AI può proporre interpretazioni, mai inventare o mutare fatti canonici.
- API e schemi evolvono in modo additivo, con validazione condivisa, versioni esplicite e test contrattuali. SQLite non prova la semantica o concorrenza PostgreSQL.
- Default deny per autenticazione, accesso, pubblicazione, sourcing, riuso media e chiamate esterne.

## Moduli e canonical boundaries

| Modulo | Proprietà canonica | Deve consumare, non duplicare |
|---|---|---|
| **A — Global Infrastructure & Identity** | Runtime/config, IdentityProvider, AuthorizationPolicy, account reference, visibilità/moderazione Demand, rate limit, audit/security policy, privacy e lifecycle dati | Auth SDK non deve entrare nel dominio; non possiede tassonomia, matching, offer o UI |
| **B — Universal Product & Sourcing** | Product/Variant/Identifier, tassonomia e schemi attributi versionati, osservazioni, Source registry/capability e media rights; adapter e ingestion | D mantiene Offer e seller; C decide compatibilità; B non promuove observation a offerta verificata |
| **C — Demand Engine & Matching** | Intent canonico Demand, adapter v0, regole di eleggibilità/matching, risultati spiegabili e clustering | B fornisce ProductRef/CategoryRef; D fornisce Offer facts; A governa identity/visibility; E fornisce partecipazione qualificata |
| **D — Seller & Offer Engine** | Seller/Membership commerciale, Offer e termini, provenienza/authorization offer-side, market/shipping/stock/validità, verifica e OfferEvent | A fornisce identità e ruoli piattaforma; B Product/Source; C DemandRef; D non fa checkout, sourcing o clustering |
| **E — Social Commerce Frontend** | Esperienza UI e composizione feed/discovery; eventuali segnali d’esperienza solo se contrattati e governati | API server e policy dei moduli proprietari; non crea stato dominio o fatti commerciali nel client |
| **F — AI Intelligence & Analytics** | Router/capability AI e ledger minimo per task, prompt/schema/evaluation; analisi solo su dati autorizzati | Proposte ai moduli proprietari; non è source of truth, non decide accesso/prezzo/stock, non possiede il tracking social di prodotto |

Servizi cross-cutting (clock, request/correlation ID, logging redatto, error mapping, schema validation e flag runtime server-side) sono infrastruttura condivisa, non duplicati in ciascun dominio.

## Contratti canonici e compatibilità

Le definizioni concrete dei DTO sono approvate come gate prima dell’integrazione; i riferimenti seguenti stabiliscono forma e proprietà, non endpoint già disponibili.

- **Demand API v0:** mantenere `GET/POST /api/demands` e shape/semantica corrente compatibili durante l’evoluzione. Adapter unico v0↔intent; non dedurre attributi, consenso sostituti o gruppo. Campi nuovi solo opzionali/additivi. Le incoerenze tra payload legacy e canonico vengono rifiutate esplicitamente.
- **IntentRef/DemandRef:** ID opaco + versione schema; lingua/locale separata dal mercato; prezzo intero in minor units con valuta esplicita e base `maxUnit`/`maxTotal`; destinazione e requisiti con semantica dichiarata. Gli importi legacy di Demand restano EUR/cents secondo v0, senza reinterpretazione automatica.
- **ProductRef/VariantRef:** ID canonico B o identificatore namespaced con issuer e stato evidenza. La categoria è `taxonomyId + categoryId + version`; gli attributi puntano a definizione/versione e tipo/unità. Non usare nome o GTIN come prova assoluta isolata.
- **SourceRef/Provenance:** source ID, record/evidence ref, timestamp e capability grant per uso/mercato. Accesso API/feed, memorizzazione, display prezzo, immagini e affiliate link sono autorizzazioni indipendenti.
- **OfferRef:** Offer ID D e contratto versionato con importo minor-unit + currency, tipo prezzo, disponibilità e timestamp, validità/freshness, mercato/destinazione, condizioni di spedizione/quantità, provenance e display eligibility. Campo mancante è `unknown`, non zero/true. `OfferStatus` legacy non sostituisce authorization, moderation, verifica o freshness.
- **IdentityContext:** derivato server-side da sessione verificata; riferimento stabile issuer-scoped. Nessun `actorId` o ruolo fidato dal client. Authorization policy e ownership si applicano nel server handler e nella stessa operazione di mutazione.
- **MatchResult:** candidate tipizzato Product/Offer, fase, eleggibilità `ELIGIBLE/INELIGIBLE/UNKNOWN`, score separato, confidence qualitativa, reason codes, evidenze, timestamp e versione regole. Il punteggio non supera un hard constraint.
- **SocialEvent/AIResult:** versioni schema esplicite, timestamp UTC, request ID e riferimenti a fonti; payload minimizzati. Un risultato AI è proposta con provider/model/versione e fallback, non comando di scrittura canonica.

Versionare separatamente trasporto API, schema DTO, tassonomia e regole di dominio. Prima scelta: versioning compatibile/additivo sul contratto v0; breaking change richiede nuova versione/percorso o finestra di transizione, consumer inventory, test contract e piano di deprecazione approvato. I cursori feed sono opachi e stabili; gli errori futuri usano error envelope concordato senza riscrivere silenziosamente l’API v0.

## Event flow end-to-end

1. Client invia richiesta a Route Handler. Validazione schema, limiti payload, correlation ID e policy auth/rate-limit precedono mutazioni.
2. Demand service applica adapter API v0 e persiste Demand. Nella baseline locale la scrittura è anonima; beta richiede identity verificata, owner server-side e moderazione `PENDING` separata da `DemandStatus`.
3. Evento applicativo interno (es. `DemandCreated`, `DemandUpdated`, `DemandModerationChanged`) viene prodotto solo dopo commit, con ID, schema version, occurredAt UTC, actor pseudonimo/nullable e request ID. Per la prima fase non introdurre broker: usare chiamata di dominio sincrona; se l’affidabilità di consegna asincrona diventa necessaria, valutare outbox transazionale in PostgreSQL.
4. B esegue ingestion solo sotto capability grant valido, registra run/observation/evidence e risolve Product; ambiguità va a revisione. Non esistono run reali nella baseline.
5. C calcola matching read-only e versionato su Demand/Product/Offer. Prima hard constraints su consenso, identità, attributi essenziali, mercato, consegna, valuta, prezzo e quantità; poi score. C non crea offer né domanda aggregata da impression.
6. D importa o riceve una risposta commerciale autorizzata, la sottopone a policy, verifica/moderazione e conserva eventi. Una condizione collettiva è proposta finché non esiste conferma esplicita attribuibile al seller e valida.
7. E legge solo proiezioni pubblicabili dai servizi di dominio. Feed vuoto, zero risultati per filtro e errore sono stati distinti; niente demo data. Cache pubblica solo dopo policy/invalidation; contenuti personali/private `private, no-store`.
8. F, se autorizzato e attivato per task specifico, riceve il minimo payload consentito. Restituisce proposta tipizzata o fallback deterministico; nessun provider API a pagamento/credenziale è attivo.

Gli eventi di dominio non equivalgono a telemetry analytics. Audit amministrativo è distinto da log tecnico e product analytics. Conservare solo metadati necessari; retention e accesso sono decisioni A/owner.

## Storage e migrazioni

**Oggi:** `prisma/schema.prisma` dichiara datasource `sqlite`; Demand conserva `budgetMax Int`, `currency EUR`, `country IT`, quantità, urgenza, status `OPEN/MATCHING/CLOSED` e categoria testuale libera (l’API la rende facoltativa). `Source.enabled` default false. Product ha campi semplici `externalId/name/brand/gtin/category/country`. Offer ha `price Int?` senza unità formalizzata, valuta/disponibilità testuali, URL, immagine/licenza, stato legacy, `observedAt/validUntil`.

**Target:** Prisma rimane data access/migration layer; PostgreSQL è destinazione per beta condivisa, non collegata ancora. Conversione richiede inventario versione e DB, backup, schema/migrazioni in CI, import con report e controllo relazionale, test integrazione PostgreSQL e rollback. Non cambiare ora i default o reinterpretare campi storici. Non attribuire owner ai record legacy senza evidenza: mantenerli non pubblici fino a policy review/associazione esplicita/rimozione.

Aggiunte canoniche vanno introdotte con migration additive e transizione misurabile. JSON versionato serve a attributi estendibili; relazioni che partecipano a permessi, join, unicità o query importanti restano relazionali. Indici si motivano su query e piano reale. Nessun `db push` in produzione; nessun dual-write tra SQLite e PostgreSQL. Cutover coordinato con finestra, backup, import, reconciliation, smoke, switch e rollback.

## Deployment e configurazione

- **Sviluppo corrente:** applicazione Next.js/Prisma su SQLite locale; nessun account provider, segreto o fonte commerciale attiva. CI esistente va mantenuta e ampliata.
- **Target beta:** un deployment Next.js e PostgreSQL gestito o self-hosted scelto dall’owner; limiter distribuito/atomico; secret manager; backup e restore collaudati; log/monitoring redatti. Hosting, provider DB, regione, RPO/RTO e costi restano decisioni owner, non assunti.
- **Auth:** Supabase Auth è opzione proposta nel materiale di readiness, non decisione operativa vincolante né configurata. Adapter provider-neutral, callback/cookie verificati secondo versioni effettive. Nessuna chiave è presente o attiva. Eventuale SMTP/email richiede scelta e credenziali approvate.
- **Scalabilità:** una singola app/db è adeguata alla fase. Separare worker/job solo quando carico, durata o affidabilità misurati lo richiedono; scheduling di sourcing non si abilita prima di grant e runtime scelti.
- **Fixture:** i dati synthetic servono ai test isolati; non esporli in ambienti d’uso come catalogo reale.

## Feature flags e rollout

Flag server-side configurabili per ambiente e coorte; default spento/deny. La configurazione DB (`database_postgres`) è una scelta di deployment e non un toggle per singola request.

| Flag proposto | Gate e comportamento |
|---|---|
| `auth_required` | Richiesto sulle mutazioni beta; non disattivare per bypass in produzione |
| `private_beta` | Accesso/letture limitati a coorte autorizzata |
| `moderation_required` | Nuova Demand non visibile prima dell’approvazione |
| `demand_public_read` | Espone solo record approved e campi minimizzati |
| `shared_rate_limit` | Le mutazioni non si aprono finché limiter condiviso non è testato |
| `intent_v1_read/write` | Adapter e persistenza canonica additivi; rollback su lettura v0 |
| `matching_read_only` | Risultati non transazionali e non pubblici finché contratti/dati non passano gate |
| `sourcing_<sourceKey>` | Specifica fonte disattiva senza capability, termini e secrets validi |
| `seller_offers` | Solo dopo auth, audit, autorizzazione e moderazione |
| `ai_<task>` | Off per default; specifico consenso, regione, cap costo e provider autorizzato |
| `locale_preferences` | Preferenze UX, senza riscrivere valuta/paese legacy |
| `social_<slice>` | Attiva una slice solo se API/policy owner sono pronte |

Ogni flag ha owner, default, ambiente/coorte, criterio di attivazione, telemetry redatta e rollback. Disabilitare esposizione non cancella dati. Nessuna flag segreta nel bundle e nessun bypass amministrativo non auditato.

## Privacy e sicurezza

- Autenticazione non equivale ad autorizzazione. Identity server-side verificata e issuer-scoped; policy deny-by-default, query owner-scoped, ruoli seller distinti dai ruoli platform, test IDOR e privilege escalation.
- Moderazione separata da Demand lifecycle. Nella beta privata le richieste create sono pending; GET pubblico include solo approvate. Legacy senza owner non si pubblica al cutover senza decisione.
- Rate limit storage-backed per endpoint/actor e, se necessario, IP pseudonimizzato con retention/rotazione approvata; 429/Retry-After. Nessun fallback in-memory multi-istanza. Limiti payload, timeout, paginazione, validazione Zod e protezione CSRF/origin per cookie-auth.
- Log senza auth header, cookie, token, segreti, PII o testo integrale non necessario. Audit append-only per atti privilegiati, accesso e retention separati.
- Cookie Secure/HttpOnly/SameSite e cache privata/no-store adeguate; nessun token in URL. Link outbound validati per impedire open redirect; contenuti/media pubblicati solo dopo gate di provenienza e diritti.
- Codici nei nuovi contratti: locale BCP 47, valuta ISO 4217, paese ISO 3166, time zone IANA TZDB. I campi legacy EUR/IT non si cambiano in questa fase. Formattazione UI non converte denaro; conversione futura richiede fonte e timestamp dichiarati. Le specifiche degli standard sono referenziate sotto [1–4].
- Beta resta bloccata su privacy notice/finalità, retention, export/deletion, policy moderazione e abuse, regioni/provider, backup restore e approvazione owner. Questo documento non è attestazione di conformità giuridica.

## Stato, riuso, implementazione, dipendenze, test e completamento A–F

| Modulo | Stato e riuso | Implementazione e dipendenze | Test e criterio di completamento |
|---|---|---|---|
| **A — Infrastructure & Identity** | Riusare Next.js route handlers, Zod, Prisma, error handling e Actions. Auth/ownership, moderation, audit, limiter e privacy non implementati. SQLite locale; schema MVP invariato. | Migration PostgreSQL e backup; IdentityProvider/AuthorizationPolicy; ruoli, owner mapping, moderation, audit, limiter condiviso, lifecycle privacy e flags. Dipende da scelta owner su hosting/DB, Auth/secret manager, policy inviti/privacy/retention, coorte/admin e limiter. | Contract/unit test auth anonima/valida/scaduta, spoof/IDOR, policy/ruoli, moderazione/audit; integrazione PostgreSQL/migration clean; rate limit concorrente/failure; export/delete/restore. **Done beta:** sessione server verificata, owner-scoped, write anonime chiuse, pending invisibili, limiter distribuito provato, policy/restore/runbook approvati e CI verde. |
| **B — Product & Sourcing** | Riusare Product/Source/Offer e ID, provenance legacy; oggi rudimentali e nessuna source attiva. | Product/Variant/Identifier/tassonomia/schemi/MediaAsset versionati; registry capability e adapter idempotente; review ambiguità, stale/dead letter. Dipende da A per storage/secrets/jobs/accesso; C per ref; D per passaggio offer; termini e grant per ogni fonte. | Contract adapter mock, namespace/identificatori, versioning schema, conflitti/review, rights gate, idempotenza/retry/expiry e PostgreSQL. **Done:** categoria nuova senza schema migration, provenance e grant testati, media protetti, nessuna fonte dichiarata attiva senza onboarding verificato. |
| **C — Demand & Matching** | Riusare Demand, API v0, Zod, stati, filtri e 9 test. Matching/clustering assenti. | Intent versionato e adapter v0 unico; matching read-only, vincoli prima score; clustering dinamico solo dopo segnali qualificati. Dipende da B ProductRef/CategoryRef, D OfferRef, A ownership/visibility e E partecipanti/consenso; F solo assistivo opzionale. | Regressione 9 test e compatibilità payload v0; incoerenze mixed payload; test hard constraints, valuta/prezzo/market/quantità, varianti/sostituti, stale; cluster merge/split e no category-only. **Done:** risultati spiegabili/versionati, nessuno score scavalca vincolo, fixture non esposte, nessuna domanda verificata via impression. |
| **D — Seller & Offer** | Riusare Product/Source/Offer, OfferStatus e timestamp. Seller, membership, mercati, shipping/stock strutturati e workflow assenti. | Schema Offer/Seller e authorization/moderation/freshness separati; seller manuale solo con audit/auth; import B solo con grant. Dipende da A identity, DB, policy e audit; B Product/Source/capabilities; C DemandRef; E display. | Valuta minor units e null vs zero, permessi cross-seller, grant scaduto, price/stock freshness, moderation, collective confirmation/expiry, migrazione senza conversione prezzo ignota. **Done:** solo offer eleggibili leggibili; provenance, authorization e timestamp; nessuna offerta collettiva certa senza conferma; nessun checkout. |
| **E — Social Commerce** | Riusare pagina/card/composer, feed Demand reale, ricerca/filtro e empty state. Niente profili, feed ranking, gruppi, notifiche o offer UI. | Migliorare feed e accessibilità; poi dettaglio/share, owner UX, risposte, segnali, preferenze e community a slice. Dipende da A visibility/auth/consent/cache; C lifecycle/categoria; D OfferRef; F ranking/analytics quando approvati. | Empty/no-match/503 distinti; privacy/metadati/cache, paging deterministico, offer freshness/outbound, keyboard/screenreader/mobile, nessun fake social proof. **Done:** ogni affordance ha API/policy, nessun PII/private leak, provenienza visibile, errori/retry corretti e test CI. |
| **F — AI & Analytics** | Nessun provider AI/analytics/vector DB; Zod, Demand e ricerca testuale costituiscono fallback. | Tipi/provider-neutral, deterministic fallback, router/task cap e ledger minimale; attivare singoli task solo con dati B–D canonici e consensi. Dipende da A privacy/secrets/regioni, B–D DTO/provenance, C regole, E opt-in. | Mock contract, offline/fallback/timeout/budget/privacy/ACL, grounding/prompt injection, costo/qualità per task, cancellazione derivati. **Done:** provider esplicito e autorizzato o off; cap e consensi testati; output non muta Offer/Demand; qualità approvata e rollback documentato. |

## Documenti di modulo e riferimenti interni

I documenti seguenti sono specifiche complementari, non sostituiscono l’architettura globale. I nomi sono quelli del brief; i link sono relativi alla root repository.

1. [`GLOBAL_PRODUCT_DATA_MODEL.md`](./GLOBAL_PRODUCT_DATA_MODEL.md) — B, modello dati prodotto.
2. [`UNIVERSAL_PRODUCT_SOURCING.md`](./UNIVERSAL_PRODUCT_SOURCING.md) — B, sourcing.
3. [`UNIVERSAL_DEMAND_ENGINE.md`](./UNIVERSAL_DEMAND_ENGINE.md) — C, intent e API.
4. [`GLOBAL_MATCHING_ARCHITECTURE.md`](./GLOBAL_MATCHING_ARCHITECTURE.md) — C, matching/clustering.
5. [`SELLER_AND_OFFER_ENGINE.md`](./SELLER_AND_OFFER_ENGINE.md) — D.
6. [`SOCIAL_COMMERCE_SPEC.md`](./SOCIAL_COMMERCE_SPEC.md) — E.
7. [`AI_ARCHITECTURE.md`](./AI_ARCHITECTURE.md) — F, AI e analytics.
8. [`INTERNATIONALIZATION_AND_SECURITY.md`](./INTERNATIONALIZATION_AND_SECURITY.md) — A.
9. [`COST_AND_MONETIZATION_MODEL.md`](./COST_AND_MONETIZATION_MODEL.md) — F, costi e modelli economici.
10. [`GLOBAL_ARCHITECTURE.md`](./GLOBAL_ARCHITECTURE.md) — integrazione globale.
11. [`DEVELOPMENT_EXECUTION_PLAN.md`](./DEVELOPMENT_EXECUTION_PLAN.md) — sequenza esecutiva e governance branch.

## Riferimenti

Fonti interne: [`PROJECT_MASTER.md`](./PROJECT_MASTER.md), [`ARCHITECTURE.md`](./ARCHITECTURE.md), [`MVP_REVIEW.md`](./MVP_REVIEW.md), [`BETA_READINESS.md`](./BETA_READINESS.md), [`prisma/schema.prisma`](./prisma/schema.prisma) e gli 11 documenti di modulo elencati sopra. La baseline Git e la PR #1 sono state verificate localmente e con `gh` il 31 dicembre 2026.

[1] IETF, [RFC 5646 / BCP 47](https://www.rfc-editor.org/rfc/rfc5646), e IANA, [Language Subtag Registry](https://www.iana.org/assignments/language-subtag-registry/language-subtag-registry).
[2] ISO, [ISO 4217 currency codes](https://www.iso.org/iso-4217-currency-codes.html).
[3] ISO, [ISO 3166 country codes](https://www.iso.org/iso-3166-country-codes.html).
[4] IANA, [Time Zone Database](https://www.iana.org/time-zones).
[5] PostgreSQL, [DDL Constraints](https://www.postgresql.org/docs/current/ddl-constraints.html), per vincoli relazionali e integrità referenziale.

**Stato provider:** nessuna API paid, credenziale, account Auth, provider AI, catalogo/feed commerciale, fonte affiliate, storage commerciale o SMTP è attiva o collegata. Non avviare servizi senza approvazione owner e configurazione autorizzata.
