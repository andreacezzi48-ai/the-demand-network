# Social Commerce Frontend — Modulo E

**Stato:** proposta architetturale incrementale, non implementata.
**Ambito:** esperienza frontend commerce-first universale per THE DEMAND NETWORK.
**Baseline:** Next.js 15 App Router; pagina Demand con composer, ricerca e filtro categoria; richieste persistite autentiche; feed vuoto intenzionale se il DB non contiene richieste. Nessuna autenticazione, profili, gruppi, offerte, notifiche, creator, contatori impression o algoritmo feed è attualmente disponibile.

## Obiettivo e principi

Il modulo rende esplorabile la domanda reale e conduce ogni interazione verso una richiesta concreta, una risposta verificata o un’offerta con provenienza verificabile. La dimensione social serve a scoprire e coordinare intenzioni d’acquisto; non deve diventare un flusso di contenuti senza legame commerciale.

- Mostrare solo dati provenienti da servizi e database dichiarati; stati dimostrativi sono consentiti solo in test/storybook e non devono essere presentati come utenti, richieste o offerte reali.
- Separare richiesta, risposta/offerta, prodotto, fonte e venditore; una Demand non è un ordine, un’offerta non è una transazione e una view non è domanda commerciale verificata.
- Applicare visibility, ownership e moderazione sul server. L’interfaccia non determina autorizzazioni.
- Supportare tassonomie e mercati estendibili: categorie e paesi sono dati/feature availability, non enum rigidi della UI.
- Mostrare la provenienza e lo stato dei dati commerciali vicino all’azione di conversione.
- Costruire prima discovery e risposta autentica, poi community e raccomandazioni; non attendere un ranking AI per rendere usabile il feed.

## Stato corrente e riuso

Riusare la pagina Demand Card, composer, ricerca/filtro per categoria, schema/validazione condivisi e integrazione esistente con `GET /api/demands` e `POST /api/demands`. Conservare il rendering dello stato vuoto quando non esistono record e il linguaggio che chiarisce che la richiesta è un’intenzione, non un ordine. Riutilizzare i pattern di errore e gli stati responsive della pagina esistente, verificandone i componenti reali al momento dell’implementazione.

Non presumere che esistano componenti account, profilo, card offerta, notifiche, moderazione UI o design system separato. La documentazione disponibile non nomina tali componenti. Nessuna riscrittura da zero dell’MVP è prevista.

## Esperienza proposta

### Navigazione e feed universale

La home autenticata o pubblica (secondo policy di beta) presenta una barra di ricerca e una navigazione composta da **Per te**, **Richieste**, **Categorie**, **Community** (solo quando abilitata) e **Le mie attività** (solo con identità). Ogni sezione nascosta o disabilitata non deve apparire come destinazione rotta. La prima iterazione può mantenere l’attuale pagina e aggiungere discovery senza personalizzazione.

Il feed è una lista paginata di elementi reali con ordinamento esplicito, predefinito cronologico per contenuti recenti e non personalizzati. Il ranking futuro può considerare compatibilità richiesta/offerta, mercato, preferenze dichiarate, freschezza e diversità; non deve ottimizzare l’engagement fine a sé stesso. Filtri visibili: categoria tassonomica, mercato/destinazione, tipo di richiesta, intervallo temporale e stato commerciale solo se il dato esiste. L’utente può azzerare ogni filtro e vedere a quale feed/ordinamento sta guardando.

Ogni Demand Card comunica titolo, bisogno/descrizione, categoria e breadcrumb, budget con valuta e semantica (massimo o fascia), quantità, destinazione quando pubblicabile, urgenza e data, stato/moderazione appropriato, autore visibile secondo privacy, e azioni disponibili. Non esporre PII, localizzazione precisa o condizioni private. Se una richiesta ha risposte, mostrare conteggio derivato dal server soltanto dopo che l’endpoint esiste; il conteggio non sostituisce il riepilogo delle condizioni di offerta.

### Discovery tassonomica

Le categorie sono gerarchiche, localizzabili e gestite da un catalogo tassonomico estendibile. La UI supporta navigazione per breadcrumb, ricerca categorie, alias/traduzioni e categorie senza risultati. Il contratto deve identificare la categoria con ID stabile, versione tassonomia e label locale; il testo localizzato non è chiave. Attributi specifici vivono nei dati di categoria/request e non diventano filtri universali codificati nel client. Filtri che non hanno dati o supporto nel mercato corrente non sono offerti.

### Scheda condivisibile e dettaglio richiesta

Ogni richiesta approvata pubblica ha un URL canonico e una card riutilizzabile in feed, categorie e anteprima condivisione. Le pagine server-rendered espongono title/description e metadati Open Graph derivati dalla richiesta pubblica; includono canonical URL e non inseriscono dati privati nei metadati. Per richieste non pubbliche, rimosse o non accessibili, restituire pagina/not-found coerente senza rivelare se esiste un record privato. La condivisione usa URL canonico; non crea automaticamente impression o attribuzione commerciale.

Il dettaglio spiega condizioni, autore e stato; presenta risposte/offerte solo se autorizzate e disponibili. La CTA principale deve essere contestuale: “Rispondi alla richiesta” per venditore/utente abilitato; “Segui aggiornamenti” solo se notifiche e consenso sono attivi; “Condividi richiesta” sempre se pubblica. “Compra” compare solo quando esiste un percorso commerciale reale supportato; non implica checkout presente.

### Profili, creator e community

Profilo v1: identità pubblica scelta dall’utente, nome visualizzato, avatar solo se caricato/autorizzato, paese o mercati solo su consenso, bio facoltativa e attività pubbliche approvate. Non mostrare email, telefono, indirizzo o richieste private. Reputazione/verified badge solo se definita da verifica esplicita e fonte; mai assegnare badge per anzianità, follower o interazioni.

Creator è un’etichetta/ruolo con criteri e disclosure definiti, non una classe di utenti privilegiata in feed. Contenuti sponsorizzati e link remunerati richiedono disclosure leggibile e provenienza dell’offerta. Community/gruppi sono collezioni tematiche o di mercato, con regole, moderazione e privacy determinate; partecipazione e membership non devono esporre liste di membri per default. Group-buy è un flusso separato con soglia/validità/condizioni confermate dal venditore; un gruppo di interessati non garantisce prezzo o disponibilità collettiva.

Questi elementi dipendono da A (identity, ruoli e moderazione), C (demand e compatibilità), D (risposte/offerte) e policy prodotto. Non esporli come se fossero già disponibili.

### Interazioni e notifiche

Interazioni v1 ammesse: salva/segnala richiesta, segui domanda o categoria, invia risposta autorizzata e condivisione. Evitare like generici o streak, oppure renderli secondari e senza ranking fino a una valutazione d’abuso. Ogni interazione ha attore autenticato, oggetto, timestamp, consenso/visibilità e idempotency key dove mutabile. Segnalazione genera una coda di moderazione, non rimozione automatica salvo regole di sicurezza configurate.

Notifiche in-app/email sono opt-in, preferenze granulari, riepiloghi configurabili e link che rispettano l’accesso. Non inviare notifiche di “nuova offerta” se la risposta non è stata moderata/verificata secondo policy. Disiscrizione e preferenze devono funzionare anche senza visitare il feed. Le consegne email richiedono A/infrastruttura e configurazione provider; fino ad allora niente UI che prometta avvisi.

### Preferenze e raccomandazioni

Impostazioni: lingua, valuta di visualizzazione, mercato/destinazione, categorie seguite, notifiche e privacy. Raccomandazioni iniziali deterministiche e spiegabili, basate su preferenze esplicite e compatibilità dei dati reali. Etichette “Perché vedi questa richiesta” quando personalizzata. Possibilità di correggere, ignorare o resettare preferenze. Nessun profilo inferito da dati sensibili; nessun uso di interazioni come prova di intenzione d’acquisto. Algoritmi AI, costi, feature flag e fallback appartengono a F.

## Route frontend e API proposte

Sono **proposte**, non contratti implementati. Gli endpoint vanno aggiunti solo coordinando i moduli proprietari dei dati. Gli handler risiedono nel Next.js App Router come backend-for-frontend; rispettare il comportamento di caching scelto esplicitamente. La documentazione Next.js consultata indica che i Route Handler non sono cached di default e che GET può essere reso cached optando esplicitamente: feed personalizzati/mercato-variabili/privati restano dinamici e con policy cache private/no-store salvo analisi di sicurezza e correttezza.

| Route | Scopo e vincoli |
|---|---|
| `/` | Discovery; feed reale con stato vuoto distinto da errore. |
| `/demands/[id]` | Dettaglio pubblico soltanto per record pubblicabili. Metadati senza PII. |
| `/categories/[...slug]` | Categoria localizzata con ID stabile risolto server-side. |
| `/people/[handle]` | Profilo pubblico opt-in; handle/record non accessibili indistinguibili. |
| `/communities/[slug]` | Solo dopo rilascio membership, policy e moderazione. |
| `/notifications` | Solo con identità, API e preferenze attive. |
| `/settings/preferences` | Solo con identity/ownership server-side. |

### Lettura feed

`GET /api/feed?cursor={opaque}&limit={1..50}&categoryId={id}&market={marketCode}&sort={recent|relevance}&q={text}`

Risposta proposta:

```json
{
  "items": [{
    "kind": "demand",
    "id": "uuid",
    "url": "/demands/uuid",
    "title": "...",
    "summary": "...",
    "category": {"id": "stable-id", "label": "...", "taxonomyVersion": "..."},
    "budget": {"minMinor": null, "maxMinor": 25000, "currency": "EUR", "basis": "per_item"},
    "quantity": 1,
    "market": {"country": "IT", "region": null},
    "createdAt": "ISO-8601 UTC",
    "status": "OPEN",
    "author": {"id": "opaque-public-id", "displayName": "...", "profileUrl": null},
    "commercialStatus": "NO_VERIFIED_RESPONSE",
    "responseSummary": null
  }],
  "page": {"nextCursor": null, "hasMore": false},
  "applied": {"sort": "recent", "market": "IT", "categoryId": null},
  "taxonomyVersion": "..."
}
```

Il payload è illustrativo; `author` può essere anonimo e ogni campo nullable secondo privacy/schema C. `commercialStatus` è un enum derivato dal dominio D; non trasformare `NO_VERIFIED_RESPONSE` in un claim visibile se la sorgente non è disponibile. `total` non è richiesto, per evitare scansioni e contatori impropri.

Continuare a supportare l’attuale `GET /api/demands?q=&category=` durante transizione. Definire un adapter BFF che riutilizza il dominio Demand, non un secondo archivio o logica di validazione. Cursor firmato/opaque, ordinamento deterministico con tie-breaker ID, limiti server-side e query parametrizzate.

### Lettura e mutazioni aggiuntive

| Endpoint proposto | Semantica |
|---|---|
| `GET /api/categories?parentId=&locale=` | Nodi e breadcrumb della tassonomia con versione, senza categorie inventate lato UI. |
| `GET /api/demands/{id}` | Record accessibile secondo visibility; 404 opaco per private/non accessibile. |
| `POST /api/demands/{id}/follow` / `DELETE .../follow` | Richiede sessione, ownership non necessaria; idempotente per coppia utente/oggetto. |
| `POST /api/demands/{id}/reports` | Segnalazione autenticata o challenge anonima solo se A lo consente; rate limit e audit. |
| `POST /api/demands/{id}/responses` | Rinvia al contratto D; mai creare un’offerta client-side. |
| `GET /api/me/preferences` / `PATCH /api/me/preferences` | Sessione; aggiornamento parziale validato, audit e default espliciti. |
| `GET /api/me/notifications?cursor=` / `PATCH /api/me/notifications/{id}` | Sessione; stato letto/azione idempotente; accesso owner-only. |
| `GET /api/profiles/{handle}` | Solo campi pubblici scelti; nessun identificatore sensibile. |
| `GET /api/communities/{slug}` | Solo community attiva e scope pubblico/membership verificato. |

Error envelope uniforme proposto: `{ "error": { "code": "...", "message": "...", "requestId": "...", "fieldErrors": {} } }`. Mantenere codici HTTP utili: 400 JSON/query malformata, 401 autenticazione assente, 403 azione negata, 404 non trovato/non accessibile, 409 conflitto versione/stato, 422 validazione, 429 rate limit con retry hint, 503 indisponibilità dipendenza. Nessun dettaglio DB/segreto nell’errore. Compatibilità con contratto API v0 va gestita esplicitamente; non cambiare in-place le risposte senza versione o adapter.

## Eventi e semantica delle metriche

Eventi applicativi proposti, con `eventId`, `occurredAt` UTC, `actorId` pseudonimizzato/null, `sessionId` pseudonimizzato, `objectType`, `objectId`, `market`, `locale`, `currency`, `surface`, `consentState`, `schemaVersion`, `requestId`. Eventi analytics non sostituiscono record di dominio.

- `feed_item_impression`: card visibile secondo soglia tecnica definita e deduplicazione per sessione/oggetto/finestra; metrica di esposizione UI, non reach univoca né intenzione.
- `demand_detail_open`: apertura del dettaglio; intento di esplorazione debole.
- `demand_followed`, `share_initiated`, `response_started`, `response_submitted`: azioni con definizioni distinte. La condivisione avviata non prova che il destinatario l’abbia vista.
- `offer_outbound_clicked`: click verso merchant con `offerId`, URL target allowlisted, seller/source e timestamp snapshot; misura outbound, non acquisto.
- `commercial_intent_verified`: evento qualificato dal dominio C/D (es. risposta buyer intenzionale confermata o impegno/azione verificabile concordata); include metodo e evidence reference accessibile secondo policy, non solo view/like/follow.
- `commercial_outcome_verified`: esito attestato da fonte/merchant o prova ammessa, con livello di verifica e data; non inferirlo dal click. Definizione e fonte devono essere documentate da D.

Dashboard separate: impression, detail/intent, outbound e outcome commercialmente verificato. Deduplicare bot/crawler e traffico interno secondo regole documentate. Escludere impression da pre-render/preview crawler o segnalarle a parte. Nessun “X persone stanno guardando”, “popolare” o social proof generato da soglie spurie. Non mostrare contatori pubblici finché definizione, anti-abuso e denominatore non sono concordati. Event collection soggetta a consenso/privacy e retention decisa da A.

## Provenienza e stati commerciali

La card distingue visivamente: **richiesta** dell’utente; **risposta del venditore**; **offerta osservata/importata**; **offerta verificata**; **affiliate active** con disclosure; **direct**; **collective confirmed**. Conservare le etichette di dominio già definite dal master project (`IMPORTED`, `VERIFIED`, `AFFILIATE_ACTIVE`, `DIRECT`, `COLLECTIVE_CONFIRMED`) senza fonderle. Per ogni offerta, il frontend mostra merchant/venditore, prezzo e valuta, shipping se disponibile, destinazione, disponibilità, timestamp verifica, scadenza, fonte e disclosure. Distingue prezzo osservato, promozionale e negoziato. Se un dato è mancante o scaduto, dichiararlo e disabilitare CTA non sicura. Nessun prezzo/offerta fittizi e nessuna garanzia di sconto di gruppo senza conferma venditore.

## Visibilità, moderazione e sicurezza

Stati suggeriti da coordinare con A/C: `DRAFT`, `PENDING_REVIEW`, `APPROVED`, `HIDDEN`, `REJECTED`, `CLOSED`, `DELETED`. Solo record `APPROVED` e pubblici entrano nel feed/discovery. Owner può vedere stati propri non pubblici; moderatori con ruolo server-side possono revisionare e registrare audit. Non esporre stato di revisione per richieste di altri. Feed e cache non devono contenere record privati o PENDING.

Ownership è verificata su ogni GET sensibile e mutazione lato server. Per contenuti segnalati, predisporre rate limit per actor/IP tramite storage condiviso, limiti dimensione, schema validation, sanitizzazione rendering e protezioni CSRF/sessione secondo A. Link outbound allowlist/normalizzazione contro open redirect; non caricare immagini remote arbitrarie. Moderazione: motivi enumerati, decisione, moderatore, timestamp, appeal/escalation e audit. Anti-spam UX: cooldown trasparente, idempotenza invio, honeypot/challenge proporzionati, limiti per account e abuso link; nessun CAPTCHA obbligatorio sistematico senza evidenza.

## Locale, valuta e geografia

URL/lingua e display locale non cambiano il valore persistito. Salvare importi come interi in minor units con currency ISO 4217 e gestione valute zero/tre decimali tramite libreria/metadata affidabile; non assumere sempre centesimi o EUR. L’API indica sempre valuta e semantica dell’importo. Conversione è una vista indicativa: mostra valuta originale, tasso, provider e timestamp; non usarla come offerta né per decisioni di checkout. Se tasso assente, mostrare importo originale.

Usare codici paese/regioni normalizzati e market availability per feature/sourcing; non inferire paese preciso da IP come preferenza persistente. Le categorie e le etichette UI sono localizzate con fallback lingua esplicito. Date in UTC nel dato e resa locale nel client. Quantità e unità esplicitano base (pezzo, lotto, abbonamento, ecc.) quando definita dal dominio. Usare `Intl` solo per formattazione, non per conversione finanziaria.

## Accessibilità e performance

Obiettivo di prodotto: flussi tastiera completi, focus visibile, semantica landmark, heading gerarchici, label/errori associati, annunci discreti per aggiornamento risultati, controlli con nome accessibile, contrasto verificato e rispetto di `prefers-reduced-motion`. Non affidare categoria/stato solo al colore. Card intera non deve annidare link e pulsanti in modo invalido. Filtri utilizzabili su mobile e con screen reader; gestione focus nel reset/submit. Test manuale tastiera e screen reader prima del pilot. La conformità normativa formale e target di standard richiedono decisione A/prodotto e audit dedicato; non attestare conformità non testata.

Performance: paginazione cursor-based, server rendering iniziale per dati pubblici, client interattivo minimo per filtri/azioni, immagini ottimizzate e solo con diritti, niente fetch n+1 per conteggi, skeleton soltanto durante caricamento e non come contenuto reale. Preferire cache pubblica solo per tassonomia o contenuti pubblici con invalidazione verificabile; feed autenticato, personalizzato o dipendente da mercato/consenso non condividere cache tra utenti. Valutare LCP/INP/CLS e budget bundle prima di fissare target quantitativi. API paginata, query indicizzabili e timeout/abort dei filtri. La documentazione Next.js consultata copre i Route Handler e la possibilità di opt-in alla cache, non definisce le scelte di prodotto o la policy privacy qui proposta.

## Stati UX obbligatori

| Stato | Comportamento |
|---|---|
| Caricamento | Skeleton semanticamente marcato; nessun numero/placeholder spacciato per dato. Preservare filtri e annunciare risultato al completamento. |
| Nessuna richiesta nel sistema | Feed vuoto intenzionale, copy chiaro che non ci sono richieste pubblicate, CTA “Pubblica una richiesta” con composer esistente. Mai riempire con esempi. |
| Nessun risultato per filtri | Mostrare filtri attivi e azione “Rimuovi filtri”; distinguere dal feed globalmente vuoto. |
| Errore DB/API | Messaggio recuperabile, retry e request ID; conservare testo/filtri, non mostrare cache obsoleta come attuale senza etichetta. |
| Offline/timeout | Stato rete, retry idempotente per mutazioni e nessuna conferma di invio finché server non conferma. |
| Sessione mancante | Consentire navigazione pubblica; per azioni protette spiegare accesso richiesto e riprendere il flusso al ritorno. |
| Richiesta non accessibile | 404/opacità privacy, nessuna fuga di esistenza o moderazione altrui. |
| Nessuna offerta | Dire “Nessuna risposta/offerta verificata disponibile” e offrire azioni coerenti; non mostrare prodotto placeholder. |
| Offerta scaduta/non verificabile | Badge esplicito, prezzo non presentato come corrente, outbound disabilitato o conferma di nuova verifica. |

## Slice incrementali, dipendenze e DoD

| Slice | Contenuto / riuso | Dipendenze | DoD e test |
|---|---|---|---|
| E0 — Feed robusto | Rifinire pagina Demand, stati loading/empty/no-results/error, card accessibile, query URL e filtri; riusare composer, API/validazione esistenti. | Nessuna nuova capability oltre audit degli endpoint correnti. | Test unit/component/API per feed vuoto vs filtri vuoti vs 503; submit non produce successo falso; keyboard/mobile; nessun fixture visibile. |
| E1 — Discovery condivisibile | Dettaglio canonico, card share, metadati per record pubblico, category breadcrumb da dati. | C: schema ID/visibility Demand e query; A: privacy/access control. | Test accesso public/private, metadati senza PII, link condiviso e record rimosso, localizzazione label. |
| E2 — Identity e ownership UX | Profilo opt-in, “mie richieste”, edit/delete owner-only e stato moderazione personale. | A: Auth/sessione/ruoli/ownership; C: API lifecycle. | Test anon/owner/altro owner/admin, regressione feed, deletion/privacy; nessuna mutazione client autorizzata solo per ID. |
| E3 — Risposte e conversion loop | Dettaglio risposta e offerta, CTA contestuale e provenance, stati scadenza/disponibilità. | D: contratto Seller/Offer, autorizzazioni, merchant/source, validità; A: audit. | Test provenienza per ogni classe, valuta/spedizione/date, offerta stale, outbound allowlist; click non registrato come acquisto. |
| E4 — Intent signals | Follow, report, response-start/submitted, telemetry distinta e dashboard privata. | A: rate limit/consenso/storage; C/D: stato dell’intento e outcome; F: metriche/analytics se assegnate. | Test idempotenza, dedup impression, bot/internal exclusion, privacy/retention e definizioni metriche approvate; no social-proof UI. |
| E5 — Preferenze e notifiche | Preferenze di mercato/lingua/categoria, notifiche in-app/email opt-in. | A: identity, delivery, consent; C/D: eventi autorizzati e moderati. | Test unsubscribe, preferenze, owner-only, duplicati, link non accessibili e fallimento provider. |
| E6 — Community e raccomandazioni | Gruppi, membership, profili creator e feed personalizzato solo a flag. | A: ruoli/moderazione/privacy; C: compatibilità; D: offerte/gruppi collettivi; F: ranking AI/costi e fallback. | Test isolamento gruppi, ranking spiegabile/fallback, feature flag, fairness/diversità da definire, nessun dato simulato. |

Ogni slice è rilasciata dietro feature flag quando introduce endpoint o dipendenze non pronte. La beta pubblica richiede prima i gate MVP: PostgreSQL/migrazioni, auth, ownership, moderazione, rate limit condiviso, privacy/retention e backup verificato.

## Piano test cross-slice

- **Contratti:** schema condiviso client/server, cursor invalidi, campi nullable, error envelope e compatibilità v0.
- **Autorizzazione:** anonimo, proprietario, altro utente, moderatore; test privacy per ID enumerabile e cache.
- **Verità contenuti:** DB vuoto, zero filtri, record pending/hidden, API fallita, offerta assente/scaduta; nessun dato synth visibile.
- **Locale:** importi e valute con minor units diverse, lingua fallback, paese senza feature/source, date/timezone e categorie localizzate.
- **Affidabilità:** paginazione senza duplicati/salti, retry/idempotenza, timeout, rate limit, errori merchant e revalidazione cache.
- **Accessibilità/performance:** tastiera, screen reader, zoom/reflow mobile, immagini, bundle, query, metriche web reali secondo target concordati.
- **Moderazione/abuso:** report flood, spam submission, URL malevoli, payload grandi, escaping, audit e rimozione dai feed.
- **Analytics:** impression dedup e crawler separati, conversion event con evidence reference, outbound senza attribuzione vendita.

## Gap e decisioni necessarie

I documenti forniti non specificano al momento schema effettivo dei componenti UI, modello tassonomia definitivo, disponibilità reale di profili/community, policy di visibilità/retention, provider analytics, threshold di impression, workflow di verifica commerciale, localizzazione/currency library, target prestazionali né standard di accessibilità da certificare. Il presente documento propone semantiche e interfacce, non attribuisce tali decisioni a moduli implementati.

Priorità di integrazione: A definisce identity/visibility/consent/abuse; C definisce Demand lifecycle, tassonomia e significato dell’intento; D definisce response/offer provenance, scadenza e outbound; E orchestra UI e percorsi di conversione; F definisce raccomandazioni/strumentazione/costi senza assumere che impressions siano domanda. Contratti comuni vanno approvati prima di implementare route che attraversano più moduli.

## References

- Next.js, [Route Handlers — App Router](https://nextjs.org/docs/app/getting-started/route-handlers), consultata il 31 dicembre 2026. Riferimento tecnico limitato a convenzioni Route Handler e comportamento di caching. Le scelte applicative in questa specifica sono proposte.
- Documenti di progetto forniti: `PROJECT_MASTER.md`, `ARCHITECTURE.md`, `API_CONTRACT.md`, `MVP_REVIEW.md` e brief utente. Non sono fonti esterne e non provano funzionalità oltre lo stato dichiarato in tali documenti.
