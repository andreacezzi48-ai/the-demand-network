# Costi e monetizzazione — THE DEMAND NETWORK

## Principi di stima

Il costo iniziale va contenuto mantenendo il monolite Next.js/Prisma e funzioni deterministic-first. Il progetto non ha ancora AI provider, search/vector DB, analytics, cataloghi o email service collegati. Non esistono volumi misurati né ricavi; questo documento non prevede utenti o ricavi e non attribuisce tariffe non verificate.

Separare **prezzi verificati**, **formule di calcolo** e **ipotesi operative**. Le tariffe provider sono variabili temporali e geografiche: prima di approvare un acquisto registrare data di consultazione, valuta, piano, regione, unità fatturabile, quote gratuite, imposte, limiti, termini di retention e condizioni d’uso. Il contesto di verifica è il 31 dicembre 2026. Supabase è la sola infrastruttura con prezzo e limiti numerici già documentati in `BETA_READINESS.md`; riferimenti diretti inclusi sotto. Per gli altri servizi non inserire importi finché non si conferma il listino ufficiale del piano e della regione selezionati.

## Costi di erogazione

| Voce | Componenti da includere | Formula mensile (variabili) | Stato |
|---|---|---|---|
| Applicazione/compute | hosting Next.js, build, funzioni/server, scheduler, log inclusi/extra | `C_app = canone + Σ(ore_compute × tariffa_compute) + richieste eccedenti + build` | Nessun hosting collegato; selezione e prezzo da verificare |
| DB | compute/piano, storage DB, backup, replica, connessioni, egress | `C_db = piano + max(0, GB_db − quota_db) × tariffa_db + backup + replica + egress_db` | Supabase Free/Pro documentati sotto; SQLite attuale non è servizio gestito |
| Storage e immagini | capacità, operazioni, retrieval, trasformazioni, retention e backup | `C_storage = GB_giorno medi × tariffa_GB-mese + operazioni × tariffa_operazione + retrieval + trasformazioni` | Nessun upload immagini o storage commerciale collegato |
| Banda ed egress | trasferimento verso client, provider esterni e tra regioni | `C_egress = max(0, GB_out − quota_inclusa) × tariffa_egress + trasferimenti interregionali` | Distinguere banda inclusa da egress fatturato; verificare provider/regioni |
| Cataloghi/API | accesso feed/API, chiamate, sincronizzazioni, attribuzione, licenza e minimi contrattuali | `C_catalog = Σ(canone_i + chiamate_i × prezzo_chiamata_i + feed/minimi_i + lavoro verifica termini)` | Nessun catalogo collegato; accesso e diritti sono ipotesi, non prezzi disponibili |
| Inference AI | token input/output/cache o immagini/audio, chiamate, batch, tool/grounding, residency | `C_AI = Σ_task [N_task × (Tin × Pin + Tout × Pout + Tcache × Pcache)/U] + C_tool + C_region + C_retry` | Nessun provider collegato; calcolare da usage e listino ufficiale per modello |
| Embeddings/semantic retrieval | token embedding, re-embedding dopo schema/modello, storage indice, query/rerank | `C_embed = N_ingest × token_medi × prezzo_embedding/U + N_reembed × … + C_index + N_query × prezzo_query` | Nessun vector DB o servizio embedding collegato |
| Osservabilità | error tracking, logs, metriche, retention, analytics prodotto | `C_obs = piano + eventi/volume eccedente + retention + export` | Nessuna piattaforma analytics collegata; minimizzare dati e PII |
| Email | inviti, verifica, recovery, notifiche, reputazione, domini | `C_email = canone + max(0, invii − quota) × prezzo_unitario + domini/servizi deliverability` | Supabase built-in email limitato, vedere sotto; SMTP non attivo |
| Operatori e sourcing manuale | ore ricerca/validazione, merchant outreach, concierge, review, supporto | `C_ops = Σ(ore_per_attività × costo_orario pieno) + costi transazione/strumenti` | Necessario per il primo loop; nessun importo assunto |
| Acquisizione utenti | campagne, creator, incentivi, contenuti, eventi e referral fraud | `C_acq = spesa canale + incentivi + produzione + costo strumenti` | Nessuna campagna avviata; misurare per canale e cohort |
| Compliance e gestione | privacy, legale, traduzioni, imposte, charge dispute/affiliate ops | `C_admin = canoni + ore + consulenze + imposte/commissioni applicabili` | Non quantificato; dipende da paesi e partner |

`U` indica l’unità del listino, ad esempio 1.000 o 1.000.000 token; va registrata con il prezzo. `N_task`, token medi, GB e richieste restano variabili da misurare, non volumi predefiniti. Il costo mensile totale è `C_total = C_app + C_db + C_storage + C_egress + C_catalog + C_AI + C_embed + C_obs + C_email + C_ops + C_acq + C_admin`.

### Supabase: dati già verificati nel repository

`BETA_READINESS.md` riporta consultazione del 31 dicembre 2026: Free `$0`, PostgreSQL 500 MB/progetto, 50.000 MAU, 5 GB egress, 1 GB Storage, massimo 2 progetti attivi; Free può sospendersi dopo circa 7 giorni di bassa attività DB e non include backup automatici. Il documento riporta Pro da `$25/mese`, 8 GB database/progetto, 100.000 MAU, 250 GB egress, backup giornalieri per 7 giorni e niente pausa per inattività. Registra anche limite del provider email integrato di 2 email/ora/progetto. Questi valori sono citazioni riutilizzate dalla verifica del repository, non una nuova conferma indipendente di tutte le condizioni al checkout. Prima di un’attivazione, confrontare il listino ufficiale e add-on/regione. Supabase non è oggi collegato e il DB MVP è SQLite locale. [1] [2] [3]

### Provider AI: prezzo verificato e formula, non budget

Le pagine ufficiali pubblicano prezzi per modello e modalità e possono variare. La pagina OpenAI espone tariffe token per modello, con prezzi diversi per input, output, cache, contesto, batch e regioni; Anthropic espone prezzi token e maggiorazioni per caching/residenza; Google Gemini distingue tier, modalità, grounding e trattamento dati. Nessuna di queste pagine implica che un provider sia scelto o attivo. Prima di qualsiasi test con dati reali occorre autorizzazione, account, valutazione privacy/terms e un tetto di spesa.

Per ciascun modello selezionato leggere il valore ufficiale contemporaneo: `Pin` per token input, `Pout` per token output, `Pcache` se applicabile, e `U` unità del listino. Il costo per richiesta è `(Tin × Pin + Tout × Pout + Tcache × Pcache)/U`, al quale aggiungere retrieval, tool, retry e premium regionale. Confrontare costo e qualità sul medesimo evaluation set. Una tariffa zero o un tier di prova non equivale a costo stabile o idoneità privacy: le condizioni sui dati possono differire per tier. I modelli selezionati sono decisione futura, non raccomandazione d’acquisto.

## Scenari parametrizzati

Questi scenari sono condizioni operative, non previsioni di traffico o risultati economici.

| Scenario | Configurazione | Driver misurati | Regola di passaggio |
|---|---|---|---|
| S0 — sviluppo locale | Next.js/Prisma/SQLite esistente; funzioni deterministiche; mock per provider; sourcing/review manuale | ore engineering, errori/test, tempo concierge | proseguire quando policy, contratto e valore del flusso sono definiti; nessun servizio AI esterno |
| S1 — pilot protetto | Postgres/Auth/beta privata da A; provider spenti per default; campionamento di task AI solo dopo consenso e approvazione; budget cap rigido | richieste consentite, costo per task osservato, review time, precision/abstention, egress, deliverability | attivare capacità specifica solo se qualità misurata supera baseline e costo marginale è accettabile rispetto al valore osservato |
| S2 — crescita misurata | scale orizzontale DB/app, cache, batch/queue se giustificate, vector retrieval solo con benchmark, più fonti autorizzate | costo marginale per demand soddisfatta, tassi di errore, freshness e margine netto per canale/mercato | rivedere architettura quando soglie misurate di latenza, spesa o disponibilità sono violate |

Per un budget prima del pilot, usare preventivi ufficiali per ogni regione e compilare un foglio con: `prezzo_unitario`, `unità`, `quota`, `forecast_volume` (da pilot solo quando misurato), `spesa_prevista`, `limite_bloccante`, `data_verifica`. In assenza di volume misurato riportare formule e intervalli di capacità del piano, non un totale mensile inventato.

## Unit economics da misurare

- `Costo per Demand trattata = C_operativo attribuibile / numero di Demand trattate`.
- `Costo AI per Demand = C_AI del periodo / Demand che hanno effettivamente invocato AI`.
- `Costo concierge per Demand soddisfatta = ore e costi manuali attribuibili / Demand soddisfatte con evidenza`.
- `Margine lordo per transazione attribuita = ricavo riconosciuto − costi diretti di partner, pagamento se introdotto, assistenza e reversals`.
- `CAC per canale = spesa canale / nuovi utenti qualificati attribuibili`, definendo qualificazione e finestra di attribuzione prima del test.
- `Rapporto contribution/CAC = contribution margin attribuibile / CAC`, da osservare per coorte e mercato, senza assumere un valore target universale.

Non conteggiare visualizzazioni, clic o commissioni stimate come domanda verificata, vendite o ricavi incassati. Distinguere conversione attribuita, commissione maturata, approvata dal network e liquidata.

## Monetizzazione compatibile con il prodotto

| Modello | Base economica | Condizioni da verificare | Costi/rischi da sottrarre |
|---|---|---|---|
| Affiliate | commissione per acquisto attribuito secondo regole del network/merchant | ammissione al programma, autorizzazione specifica merchant, disclosure, deeplink, finestra/cookie, paesi, uso prezzi/immagini, cancellazioni | fee di rete, resi, mancata attribuzione, aggiornamento feed, assistenza e compliance |
| Commissione merchant | take rate o fee concordata su transazione/lead/ordine completato | contratto, definizione evento fatturabile, riconciliazione, status merchant e rimborsi; checkout non presente nell’MVP | gestione partner, dispute, supporto e eventuale payment processing; evitare doppia commissione non dichiarata |
| B2B seller tools | abbonamento, seat, servizi o analisi aggregata per seller | disponibilità di segnali sufficienti, consenso/base legale, isolamento tenant e protezione dalla re-identificazione; nessun accesso a dati personali altrui | supporto, sicurezza, qualità dati, retention e costi analitici |

La priorità consigliata è validare manualmente una risposta utile alle Demand Card e la disponibilità dei merchant a rispondere. L’affiliate può essere testato solo dopo approvazione e verifica termini. Gli strumenti B2B richiedono dati aggregati reali e access control, non una dashboard dimostrativa con metriche inventate. Non aggiungere checkout o custodia fondi nella fase iniziale, in coerenza con `PROJECT_MASTER.md`.

## Stato, riuso, implementazione e dipendenze

**Stato attuale:** MVP Next.js/Prisma/SQLite; nessun provider AI, DB gestito, catalogo, storage immagini, analytics o email provider collegato. Supabase Free/Pro è stato valutato in `BETA_READINESS.md`, ma non attivato. Non esistono dati di spesa o ricavo misurati.

**Riuso:** riusare limiti e link ufficiali già registrati per Supabase; riusare demand persistite e ricerca corrente per baseline e per misurare costi manuali. Mantenere fonti, Offer e attribuzione separati; non creare prezzi o conversioni fittizi.

**Implementazione richiesta:** realizzare un budget sheet/configurazione dopo la selezione di hosting/DB/email; misurare logging, DB, storage/egress e ore operative; introdurre contabilità AI per task solo dopo approvazione provider e consenso; definire dashboard interna con spesa effettiva, limiti e alert; mantenere modello aggiornabile con fonte e data per ogni tariffa. Le formule sopra sono lo schema, non codice né impegno d’acquisto.

**Dipendenze:** A per PostgreSQL, hosting, auth, backup, rate limit, secrets e regioni; B/D per cataloghi autorizzati e condizioni commerciali; C per definizione di Demand soddisfatta e matching; E per canali di acquisizione e attribuzione; F per budget AI e ledger. Email e analytics hanno provider da selezionare in seguito.

**Test:** riconciliare stima contro fatture/usage export; testare unità, valute, soglie incluse e sovrapprezzi regionali; validare che il tetto di spesa disattivi l’inferenza e ritorni al fallback; controllare deduplicazione, cache e retry; confrontare scenario senza AI con assistito; verificare affiliate attribution e status di commissione su record reali autorizzati; testare export/cancellazione e log senza PII.

**Definition of Done:** ogni voce ha owner, fonte primaria, regione, data verifica e variabile di volume; prezzi storici separati dalle tariffe attuali; scenari non contengono volumi o ricavi ipotetici travestiti da fatti; budget cap e fallback sono implementabili e testabili; metriche di unit economics hanno definizioni esplicite; monetizzazione dipende da termini e dati effettivi; nessun provider è stato attivato nell’ambito di questo documento.

## References

[1]: https://supabase.com/pricing "Supabase pricing"
[2]: https://supabase.com/docs/guides/platform/free-project-pausing "Supabase Free project pausing"
[3]: https://supabase.com/docs/guides/auth/rate-limits "Supabase Auth rate limits"
[4]: https://developers.openai.com/api/docs/pricing "OpenAI API pricing"
[5]: https://platform.claude.com/docs/en/about-claude/pricing "Anthropic Claude API pricing"
[6]: https://aistudio.google.com/docs/pricing "Google Gemini Developer API pricing"
[7]: https://aws.amazon.com/s3/pricing/ "Amazon S3 pricing"
