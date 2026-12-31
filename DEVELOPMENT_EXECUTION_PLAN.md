# THE DEMAND NETWORK — Piano di esecuzione

**Stato:** piano proposto; snapshot Git iniziale verificata il 31 dicembre 2026. L’iterazione corrente aggiorna la PR #1 esistente sul branch `manus/mvp-demand-cards`; non effettuare merge. Registrare nel report finale lo SHA pubblicato e l’esito CI.

## Baseline, repository e PR verificati

| Elemento | Verifica |
|---|---|
| `main` | `63679bf` — `Initial public release: The Demand Network README, roadmap, license`; `origin/main` allineato |
| Branch checkout | `manus/mvp-demand-cards`, HEAD `ac649c1`, allineato a `origin/manus/mvp-demand-cards` |
| PR #1 | `OPEN`, base `main`, head `manus/mvp-demand-cards`, commit completo `ac649c19d0db503037763b2c3f68b44b2ee28e0c`; verificata con `gh pr view 1` |
| Working tree alla snapshot | Modifiche locali da preservare. La categoria enum è stata sostituita da testo libero/facoltativo; sono presenti gli 11 documenti architetturali richiesti. Rimuovere solo note temporanee non linkate nei deliverable. |
| Stack dichiarato | Next.js 15 / React 19 / TypeScript strict, Prisma 6 con SQLite locale; Demand API v0 anonima, 9 test, modelli Source/Product/Offer rudimentali. Il controllo build/test dell’iterazione va registrato prima del push. |
| Stato funzionale | Nessun sourcing, auth o AI attivo; nessuna offerta commerciale reale verificata. `main` è solo initial release; PR #1 non è stata unita. |

La head PR iniziale contiene il commit CI indicato sopra; non si assume che rappresenti lo stato di lavoro locale. Questa iterazione prosegue sul branch esistente, preserva il lavoro locale e aggiorna la PR #1 dopo i controlli. Nessun merge automatico o aggiornamento di `main`.

## Regole di esecuzione e branch strategy

**Nessun merge autonomo.** Non fare merge di PR #1 né aggiornare `main`. È autorizzato aggiungere commit e pushare aggiornamenti non distruttivi sul branch PR esistente `manus/mvp-demand-cards`; non riscrivere la storia né fare force-push. La PR1 resta aperta in attesa di revisione finale del maintainer.

1. **Congelare e proteggere la baseline:** registrare `git status`, SHA, branch, esito test/build/CI e inventario dei file modificati. Non usare `reset`, `checkout` distruttivo o stash che includano modifiche da preservare.
2. **Aggiornare PR1 senza unirla:** mantenere il branch `manus/mvp-demand-cards`, aggiungere commit ordinari e pusharli sulla stessa PR. Il maintainer decide review e merge. Lavori futuri con ownership indipendente possono derivare dalla head aggiornata; non duplicare repository o aprire PR concorrenti per questa iterazione.
3. **Milestone 0 parallela:** contratti, tipi, test unitari puri, mock adapter e review dei documenti possono essere fatti in branch di modulo indipendenti, anche senza account provider o target DB. Per non creare conflitti reali prima del contract gate, isolare patch/types in cartelle di modulo o fixture temporanee non integrate; non creare implementazioni concorrenti di schema o API.
4. **Branch d’integrazione:** dopo ratifica dei contratti, creare `work/architecture-integration` da head PR1 (oppure da base aggiornata solo quando il merge PR1 sia deciso dal maintainer). Integrare moduli in PR piccole e ordinate. Non fare cherry-pick di codice che modifica gli stessi file senza assegnazione esplicita.
5. **Branch modulari:** `work/A-infra`, `work/B-sourcing`, `work/C-demand`, `work/D-offers`, `work/E-social`, `work/F-ai` solo dopo allocazione per file/ownership. Ciascuna branch deriva da una base comune dichiarata. I contributor aprono PR verso la branch d’integrazione, non verso `main`, salvo istruzione maintainer.
6. **Rebase e integrazione:** mantenere commit piccoli e topic branch aggiornate con la branch base condivisa. Dopo merge approvato di dipendenze, rebase delle branch dipendenti e rilancio di test; risolvere conflitti con owner dei file. Vietato force-push su branch condivise. Se PR1 viene unita, maintainer aggiorna base e apre/aggiorna PR d’integrazione; niente merge automatico.
7. **Gates contrattuali:** nessuna API/model code cross-modulo prima che DTO, owner del dato, compatibilità e test siano approvati. Mock unit-testabili sono ammessi prima. Nessun provider reale senza grant, credenziali/secret approvati e review termini/privacy.

### Quando è appropriato lavorare in parallelo

Parallelo subito: scrittura/valutazione contratti, test puri intent/matching, adapter mock, matrice di permessi, test di UI per stati vuoti/errori, benchmark deterministic-only, documentazione di migration dry-run. Parallelo dopo contract gate: moduli B e C su file distinti se il ref contract è congelato; E0 può avanzare senza API nuove; A può implementare base PostgreSQL e Auth adapter separatamente solo dopo scelte owner.

Non parallelizzare mutazioni simultanee a `prisma/schema.prisma`, `lib/demand.ts`, error envelope, API `/api/demands`, flag registry o pipeline CI. Per questi file nominare un owner unico e far proporre patch agli altri via PR. Nessun agente/contributor fa merge autonomo; l’integration owner controlla contratto, regressioni, migrazione e ordine.

## Ownership e mappa conflitti

Owner indicati come ruoli, non nomi assegnati: il maintainer/owner del repository nomina persone prima di iniziare. Il `module owner` propone; `integration owner` ratifica interfacce e sequenza.

| File/ambito | Owner primario | Contributor | Conflitti/dipendenze |
|---|---|---|---|
| `prisma/schema.prisma`, migrations, DB cutover | A + integration owner (un editor schema per PR) | B/C/D propongono migration additive separate | Massimo rischio conflitto; una sola migration series alla volta, ordine deciso con A |
| Auth, session, ownership, policy/flags | A | D per ruoli seller, C/E per requisiti | Dipende da scelta provider/secret/DB e policy owner; nessun ID client fidato |
| `app/api/demands/**`, `lib/demand.ts`, `API_CONTRACT.md` | C (con A security review) | E consumer; A modifica solo sicurezza autorizzativa concordata | Conflitto diretto con PR1/file working tree; preservare v0 e adapter unico |
| Product/Source/Taxonomy/Media DTO e adapter | B | C/D/F/E consumer | Non creare Offer in B; grant reali bloccano live sourcing |
| Seller/Offer DTO, policy e migration | D | B upstream, C/E consumer, A access control | Prezzo storico unità ignota; non convertire/mostrare finché non chiarita |
| Matching/clustering | C | B/D forniscono dati, E/A partecipazione | Non duplicare resolver B o facts D; output read-only fino a qualità dati |
| UI `components/**`, feed e route pages | E | C fornisce Demand read contract, D offer DTO | Nessuna affordance senza endpoint/policy; nessun fake data |
| AI router/evaluation/budget | F | B/C/D definiscono input, A privacy, E opt-in | Provider spenti; no secrets/spesa senza approvazione |
| CI/workflows, test setup/error envelope | A + integration owner | tutti attraverso patch | Modificare una volta dopo toolchain/base stabilite |
| Documenti globali di progetto | integration owner | owner A–F reviewano | Proteggere i deliverable architetturali versionati; mantenere ownership e revisione esplicite |

## Dipendenze e fasi

### Milestone 0 — Contratti testabili, senza accessi esterni

**Prerequisiti:** preservazione dello stato attuale e nomina degli owner; non attende account, API, provider, credenziali o hosting. Ratificare versioning, error mapping, ID opachi e semantica null/unknown.

**Lavori paralleli consentiti:** congelare fixture Demand API v0 e adapter concettuale; definire `ProductRef`, `VariantRef`, `CategoryRef`, `MarketCode`, `SourceRef`, `OfferRef`, `DemandIntent`, `MatchResult`, `IdentityContext`; scrivere test unitari puri con fixture sintetiche dichiarate; testare policy di autorizzazione come funzioni pure; mock `SourceAdapter` e provider AI; E0 UI per empty/no-result/failure; schema migration dry-run senza modificare DB di riferimento.

**Gate M0:** decision record approvato; invarianti e ownership dei campi mappati; contract tests verdi; nessun test fixture esposto in app; PR1 ancora separata. Questo gate consente lavoro implementativo locale, non rollout pubblico.

### M1 — Stabilizzare MVP e integrare PR #1 con decisione maintainer

**Prerequisiti:** owner decide gestione delle modifiche non committate; review PR #1; registrare test/build sulla base proposta. Il maintainer decide il merge della PR, senza merge da parte dell’esecutore del piano.

**Lavori:** confermare Next/React/Prisma version effettive, test 9+ e regressioni, lint/typecheck/build, CI Node. Risolvere eventuali difformità tra `main`, PR1 e working tree prima di creare base condivisa. Mantenere API v0 anonima solo in ambiente locale/controllato; non esporla pubblicamente.

**Gate M1:** baseline verde e SHA d’integrazione fissato dal maintainer. Se PR1 resta non mergiata, il branch di lavoro resta figlio della head PR e la decisione è riportata come dipendenza aperta.

### M2 — Base A e persistenza PostgreSQL

**Prerequisiti:** decisione owner su host/provider PostgreSQL, ambienti, regione, backup, secrets, RPO/RTO e piano per dati legacy. Contratti unit-testabili possono proseguire prima.

**Lavori:** migration versionate, PostgreSQL locale/test CI, schema vuoto, compatibilità Prisma 6 effettiva, report SQLite export/import e reconciliation; adapter Auth provider-neutral senza credenziali reali; rate limiter abstraction e fake store. Non introdurre owner a record storici per supposizione.

**Gate M2:** migrate clean su database vuoto, integrazione su PostgreSQL vero di test, restore/rollback dimostrato su copia isolata, invarianti query testate. Nessun deploy beta senza decisioni e secrets autorizzati.

### M3 — Beta privata sicura A + percorso manuale D/C

**Prerequisiti bloccanti per beta:** owner configura DB/Auth e secret manager; policy invito, privacy/retention, moderazione, admin, email, IP handling e accesso pilot approvate. La progettazione/test mock non dipende da tali accessi.

**Lavori:** sessione verificata server-side, ownership, edit/delete, moderation pending/approved, audit, limiter distribuito, CSRF/origin, payload cap, export/delete, backup/restore. Implementare risposta concierge/manuale solo attribuita a un actor autenticato e registrata come tale; no catalogo o prezzo fittizio.

**Gate M3:** test anonimo/owner/altro utente/moderatore, IDOR, escalation, limiter concorrente, cache isolation, privacy e restore superati; runbook/owner on-call approvati. La beta è a invito e non equivale a checkout.

### M4 — Canonical Demand C e feed E

**Prerequisiti:** API v0 preservata; base A sufficiente per le superfici che diventano pubbliche. E0 può partire in M0/M1; E1/owner UX attende visibilità e C lifecycle.

**Lavori:** intent v1 opzionale, schema Zod, adapter unico, backfill dry-run conservativo, feature flag e rollback lettura v0. Migliorare feed, detail/share e accessibilità. Nessun cambio incompatibile nel POST/GET v0.

**Gate M4:** regressione v0; payload legacy/misto; validazione prezzi e quantità; filtri/paginazione; private/pending non visibili; rendering/metadati senza PII; nessun contenuto demo.

### M5 — B catalogo/sourcing e D offerte, senza fonti live obbligatorie

**Prerequisiti:** DTO B/D approvati; PostgreSQL per persistenza condivisa. Adapters e fixture mock si possono implementare senza credentials. Ogni live integration dipende da account/approvazione/terms, cap per capability, autorizzazione immagine/prezzo/affiliate e secrets approvati.

**Lavori:** schema canonico additive; tassonomia/attributi versionati; resolver con review; source registry/grants; Offer/Seller dimensioni separate; unità `Offer.price` legacy chiarita con evidenza prima di ogni conversione. Procedure per seller/manual response possibili dopo auth/moderation.

**Gate M5:** idempotenza, provenance, rights gating, mercato, stale/expiry, migration report, concorrenza e read eligibility testati. Nessun prodotto o prezzo reale mostrato se fonte/grant mancanti; catalogo vuoto è risultato valido.

### M6 — Matching C e segnali/social E

**Prerequisiti:** B identity evidence e D Offer contract sufficienti; A/E hanno policy consenso/partecipante prima di contatori. Matching puro read-only può essere completato prima con fixture sintetiche marcate.

**Lavori:** pipeline progressive, hard constraints prima ranking, reason codes, confidence qualitativa e versioni; clustering compatibile con segmentazione mercato/valuta; UI offerte solo se presenti e eleggibili; analytics separata da engagement.

**Gate M6:** casi avversariali, cluster split/merge, nessun category-only, nessuna valuta cross-compare senza conversione tracciata; click/view non sono domanda verificata; feature flag non pubblica risultati non validati.

### M7 — F AI, analytics e monetizzazione sperimentale

**Prerequisiti:** A privacy/secrets/regioni/costi approvati; B–D DTO canonici; C baseline deterministica; E opt-in; decisione esplicita di spesa e provider. È possibile scrivere mock, fallback e evaluation offline senza provider.

**Lavori:** selezionare un task a valore misurabile; provider interface, cap costo, timeout, fallback deterministico, dataset minimo consentito, human review e ledger; rivalutare costo/terms al momento d’acquisto. Monetizzazione affiliate solo con partner/terms/merchant approvati; nessun checkout implicito.

**Gate M7:** comparazione offline contro baseline, quality thresholds definite dal product owner, consenso/ACL, regione, costo, fallback, retention e rollback superati. Nessuna API paid o credenziale attivata in assenza di approvazione esplicita.

## Ordine integrazione e rebase

Ordine raccomandato delle PR verso `work/architecture-integration`, dopo M0 e base M1 dichiarata:

1. **P0**: documentazione/contract fixtures e test puri, nessuna migrazione concorrente.
2. **P1**: A — infrastruttura PostgreSQL/migration harness, error/security primitives (dopo decisioni owner); stabilire una sola migration chain.
3. **P2**: B — product/source DTO e schema additive. Non abilitare source live.
4. **P3**: C — adapter intent v0 e test, poi matching read-only contro contratti B/D fake.
5. **P4**: D — Offer/Seller schema e read eligibility, dopo B/A; non reinterpretare prezzo legacy.
6. **P5**: A — auth/ownership/moderation/rate limit, coordinato con schema Demand e M3; prima dell’esposizione privata.
7. **P6**: E — E0 indipendente in anticipo; detail/profile/offer/social dopo API A/C/D.
8. **P7**: F — deterministic router/mock e evaluation; provider esterno per ultimo e solo con autorizzazione.

Questo è ordine di integrazione per dipendenze, non divieto di progettare/implementare componenti puri in parallelo. Una PR che cambia schema deve dichiarare migration predecessor e consumer. Rebase solo sulle dipendenze già integrate/approvate; rilanciare test completi e migration su DB vuoto dopo rebase. Se una dipendenza cambia DTO, fermare merge e aggiornare contract test prima dei consumer. Il maintainer esegue merge secondo policy repository; nessun merge autonomo. PR1 non fa parte di questa sequenza di merge deciso dall’agente: resta aperta, intatta, finché maintainer non dispone diversamente.

## API/data contract gates obbligatori

| Gate | Invarianti da firmare |
|---|---|
| API Demand v0 → intent | Route e campi legacy invariati; mapping deterministico; mixed payload inconsistente respinto; risposta additiva; backfill null se ambiguità |
| Identity/ownership | Issuer-scoped ID da sessione verificata; no userId client; owner-scoped update/delete nella query/transazione; legacy senza owner non attribuito |
| Catalogo B | Product/Variant/Identifier namespaced; CategoryRef include tassonomia/versione; attributi typed/schema versioned; observation/provenance preservate |
| Source rights | Grant distinti per access, store, display, image, price, affiliate e mercato; `enabled` non equivale a permesso; no ingestion senza grant |
| Offer D | Minor units + currency e semantica prezzo; legacy unità ignota non convertita; null≠zero; availability/shipping/market/freshness unknown espliciti; authorization/moderation/type/status distinti |
| Matching C | ProductRef ≠ OfferRef; hard constraints prima score; confidence non probabilità; cross-market segmentato; no engagement quale domanda verificata |
| Social E | Feed solo approved e pubblicabile; cursor stabile; private data non in metadata/cache; nessun CTA senza API; metriche distinte |
| AI F | input/output typed, task/schema/prompt versionati, consenso/region/budget e fallback; output non scrive fatti canonici |
| Migration/deploy | schema target scelto; migration clean, report dati, backup/restore/rollback; flag di rollout e owner operativo |

## Test, release gates e definition of done

Ogni milestone esegue i comandi effettivamente definiti nel progetto (almeno unit test, lint, typecheck e build; integrazione DB/PostgreSQL quando presente), senza presupporre script names diversi dai package script. Conservare output CI e SHA testato.

- **Baseline:** i 9 test dichiarati e test/build/CI passano sulla base fissata; regressione UI/API; nessun fixture commercialmente reale inventato.
- **Contratti:** test schema client/server, compatibilità API v0, campi null, errori/versioni, mock adapters; code review da proprietario producer e consumer.
- **Database:** migrate clean, migrazione legacy dry-run/import/report, constraint e concurrency su PostgreSQL, backup→restore, rollback verificato.
- **Sicurezza:** anon/auth/owner/non-owner/moderator/admin; IDOR/privilege escalation, CSRF, cache leak, rate limit multi-instance, log redatti, secret scanning.
- **Dati commerciali:** unità valuta, precisione, source rights, url, immagini, staleness/scadenza, revoke, mercato e Offer eligibility; nessuna inferenza da `OfferStatus`.
- **Matching/social:** exact/variant/equivalent/alternative consentite, vincoli hard, cluster compatibility, feed empty/no-filter/error; accessibilità e privacy/metadati.
- **AI:** mock/provider-off, timeout, budget exceeded, no consent, groundedness, prompt injection, ACL e fallback; nessun test contatta API paid senza esplicita autorizzazione.
- **Release:** deploy privato solo dopo signoff owner A/security/prodotto; feature flags off-by-default; runbook, rollback e support owner nominato. Il completamento di documentazione/contratti non equivale a beta-ready.

## Cross-check moduli A–F

Ogni specifica di modulo deve contenere stato attuale, riuso, implementazione, dipendenze, test e criteri di completamento. Questo piano conferma i punti seguenti e non sostituisce le DoD complete nei moduli:

| Modulo | Stato → riuso | Implementazione e dipendenze principali | Gate test/DoD |
|---|---|---|---|
| **A** | Nessun Auth/ownership/moderazione/rate limit; riuso Next/Zod/Prisma/CI | Postgres, identity adapter, policy, privacy/audit, backup; owner secrets/config e policy beta bloccano beta | DB migration/restore, IDOR, sessione, limiter condiviso, moderation e privacy; beta solo con signoff |
| **B** | Product/Source rudimentali, zero provider; riuso ID e provenance | modello globale versionato, adapter mock, resolver, rights gate; A storage/secrets e D/C ref; live source richiede grant/credentials | idempotenza, namespace/conflitti, diritti, stale, migration; DoD senza provider attivo dichiarato |
| **C** | Demand v0 e 9 test dichiarati, no matching; riuso API/Zod/schema | adapter compatibile, intent canonico, matching/clustering; A/B/D/E come da contratto | regressione v0, vincoli adversariali, reason/evidence e cluster; nessun false positive o engagement come domanda |
| **D** | Offer legacy ambiguo, zero seller/provider live; riuso Offer/Product/Source | Offer/Seller authorization e termini; A/B hard per beta/import, C/E consumer | mapping conservativo, price unit non convertito senza prova, permessi/freshness/conferma collettiva |
| **E** | Demand page/composer/feed reale; riuso UI e API esistenti | E0 indipendente, successive slice attendono A/C/D/F | empty/error/accessibility, privacy/cache, feed paginato e CTA reali; no fake social proof |
| **F** | Nessuna API AI/analytics; riuso ricerca/fallback deterministic | mock e interfacce in M0, provider dopo consenso, policy, region e cap costo; dipende da A–E | fallback, budget, ACL, privacy/evaluation, provider off; nessun output AI canonico non revisionato |

## Blocker e decisioni richieste all’owner

**Non bloccano M0:** accesso a Supabase o altro Auth; SMTP; provider AI; feed/cataloghi; affiliate account; API paid; storage immagini commerciale. Interfacce mock e contratti unit-testabili devono essere sviluppati senza attenderli.

**Bloccano rollout beta/Auth/PostgreSQL:** scelta database/hosting/regione; secrets e configurazione Auth/dominio/callback; modalità inviti e admin; policy moderazione, privacy, retention, export/delete e gestione IP; scelta limiter distribuito; backup/RPO/RTO e restore; decisione sulla visibilità/migrazione dei record anonimi; owner operativo e incident procedure.

**Bloccano sourcing/offerte live:** provider scelto e approvato; credenziali nel secret manager; termini correnti verificati per fonte/account/merchant/mercato/capability; diritti media separati; unità di `Offer.price` legacy e policy di prezzo; TTL e shipping/availability schema.

**Bloccano AI paid:** task prioritario, valutazione privacy/consenso e regione, provider/terms, limite massimo di spesa, qualità baseline e owner di review. Nessuna API paid o credential/provider è active.

**Decisioni prodotto ulteriori:** wedge/coorte iniziale senza vincolo architetturale permanente; definizione di partecipante/commitment verificato; categorie/tassonomia publisher e workflow admin; seller verification e condizioni collettive; metriche analytics e accessibilità/performance targets. Non inventare soglie o ricavi finché owner non li approva.

## Riferimenti relativi

- Architettura integrata: [`GLOBAL_ARCHITECTURE.md`](./GLOBAL_ARCHITECTURE.md).
- Documenti di modulo richiesti nel brief: [`GLOBAL_PRODUCT_DATA_MODEL.md`](./GLOBAL_PRODUCT_DATA_MODEL.md), [`UNIVERSAL_PRODUCT_SOURCING.md`](./UNIVERSAL_PRODUCT_SOURCING.md), [`UNIVERSAL_DEMAND_ENGINE.md`](./UNIVERSAL_DEMAND_ENGINE.md), [`GLOBAL_MATCHING_ARCHITECTURE.md`](./GLOBAL_MATCHING_ARCHITECTURE.md), [`SELLER_AND_OFFER_ENGINE.md`](./SELLER_AND_OFFER_ENGINE.md), [`SOCIAL_COMMERCE_SPEC.md`](./SOCIAL_COMMERCE_SPEC.md), [`AI_ARCHITECTURE.md`](./AI_ARCHITECTURE.md), [`INTERNATIONALIZATION_AND_SECURITY.md`](./INTERNATIONALIZATION_AND_SECURITY.md), [`COST_AND_MONETIZATION_MODEL.md`](./COST_AND_MONETIZATION_MODEL.md).
- Stato repository: [`PROJECT_MASTER.md`](./PROJECT_MASTER.md), [`ARCHITECTURE.md`](./ARCHITECTURE.md), [`MVP_REVIEW.md`](./MVP_REVIEW.md), [`BETA_READINESS.md`](./BETA_READINESS.md) e [`prisma/schema.prisma`](./prisma/schema.prisma). Note di lavoro non consegnabili non sono parte del repository canonico.

La baseline di Git e PR è stata verificata il 31 dicembre 2026. L’aggiornamento conclusivo deve riportare head commit, stato OPEN della PR, CI del nuovo SHA e confermare che non è stato eseguito alcun merge.
