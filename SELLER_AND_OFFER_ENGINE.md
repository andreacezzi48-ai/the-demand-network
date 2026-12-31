# Seller & Offer Engine (Modulo D)

## Obiettivo e confini

Il modulo D rappresenta **chi propone un’offerta, da quale fonte proviene, a quali condizioni documentate, in quale mercato e con quale autorizzazione**. È un sistema generalista e internazionale: categorie e geografie sono dati/configurazioni, non enum chiusi né vincoli strutturali. Una Offer è un’asserzione commerciale datata e attribuibile, non un ordine, una promessa di fulfillment o prova automatica che un prezzo sia acquistabile.

Il modulo comprende identità e profilo commerciale del seller, verifica e ruoli seller-side, record canonical di offer, provenienza/autorizzazione, condizioni, freschezza, moderazione e cronologia degli eventi. Non comprende catalog sourcing/risoluzione prodotto (B), domanda/matching (C), infrastruttura/auth generale (A), UI/social (E), AI o economia/monetizzazione (F), né pagamenti, checkout, custodia di fondi o fulfillment. Si integra con i loro identificatori e contratti, senza duplicarne la responsabilità.

## Stato attuale verificato

Prisma contiene `Source`, `Product`, `Offer` e `OfferStatus` (`IMPORTED`, `VERIFIED`, `AFFILIATE_ACTIVE`, `DIRECT`, `COLLECTIVE_CONFIRMED`). `Offer` collega prodotto e fonte e registra merchantName, prezzo intero opzionale, valuta opzionale, disponibilità testuale, URL originale/affiliato, immagine e licenza, stato, `observedAt` e `validUntil`. `Source.enabled` parte disabilitato. Non risultano provider, feed o fonti commerciali attivi. Non esistono seller account, ruoli/verifica seller, mercati/spedizione, stock strutturato, quantità minima, termini negoziati, esplicito `verifiedBy`, né autorizzazione per singola offer e relativa storia. Lo storage dichiarato è SQLite per sviluppo; i documenti indicano PostgreSQL per deployment condiviso.

Riutilizzare i modelli e i campi esistenti come base/migrazione compatibile, senza riscrivere catalogo o Demand. `OfferStatus` esistente non deve diventare un proxy di stato autorizzativo, approvazione moderazione, tipologia prezzo o freshness: sono dimensioni ortogonali. Conservare timestamp e provenienza esistenti durante l’estensione. La grafia corretta nello schema è `observedAt`.

## Concetti e tipi

### Seller identity e ruoli

Separare l’identità del seller dal nome visualizzato nell’offerta. `Seller` rappresenta un soggetto commerciale (persona autorizzata o organizzazione); contiene ID interno, display name, tipo soggetto, stato lifecycle, mercati dichiarati/configurati, contatti solo secondo policy/privacy del modulo A, timestamps. Non duplicare credenziali o meccanismi di autenticazione: `authUserId`/membership sono riferimenti a identità gestite da A. Un seller può avere più membri tramite `SellerMembership(sellerId, userId, role, status, grantedBy, createdAt, revokedAt)`.

Ruoli minimi e distinti: `OWNER` (amministrazione e deleghe del seller), `MANAGER` (gestione offerte e membri secondo policy), `OFFER_EDITOR` (crea/aggiorna offerte), `RESPONDER` (risponde manualmente alle richieste, solo se autorizzato dal flusso C), `VIEWER` (lettura). `PLATFORM_REVIEWER` e `PLATFORM_ADMIN` appartengono al piano di moderazione/piattaforma, non sono ruoli seller. Autorizzazione server-side su ogni mutazione, ownership e scope seller; la UI non è un controllo accessi.

`SellerVerification` è una registrazione di verifica, non un badge auto-dichiarato: tipo/ambito (identità, controllo dell’organizzazione o altro processo configurato), stato `NOT_STARTED/PENDING/VERIFIED/REJECTED/EXPIRED`, verificatore (user o processo identificabile), timestamps, scadenza, riferimenti a evidenze protetti e non pubblici, motivazione/codice e audit. Non inventare provider KYC o requisiti legali: i livelli, evidenze e policy devono essere scelti con A e responsabili privacy/compliance prima di attivarli. La verifica del seller non implica verifica di ogni offerta.

Il record pubblico del merchant esterno non equivale a un account seller verificato. `merchantName` può restare snapshot espositivo, ma va collegato, quando noto e legittimo, a `sellerId`; non dedurre identità o account dall’omonimia.

### Offerta canonical

Ogni offer collega un prodotto B, un seller eventualmente identificato, una fonte e/o un autore, e conserva la provenienza originaria. Distinguere almeno:

- **OBSERVED**: osservazione di prezzo/condizioni riportate da una fonte autorizzata o da acquisizione consentita; non implica adesione o conferma corrente del merchant.
- **PROMO**: offerta promozionale esplicitamente rappresentata dalla fonte/seller, con prezzo base e promo, condizioni e scadenza documentate quando disponibili. Non dedurre sconto da differenze tra fonti.
- **NEGOTIATED**: proposta/condizione negoziata attribuibile a seller o agente autorizzato, legata a un ambito di destinatari/demand quando applicabile, con validità e termini registrati; non è automaticamente garantita a ogni utente.
- **CONDITIONAL_COLLECTIVE**: proposta dipendente da soglia/volume o altra condizione collettiva. La soglia, la metrica (partecipanti/pezzi/ordini), prezzo e condizioni sono **proposti** finché una conferma esplicita, attribuibile al seller, non li conferma. Solo allora si può rappresentare come confermata, con prova/audit, ambito e scadenza. Se manca conferma esplicita o expiry applicabile, non presentare sconto/soglia come certo o attivo; mantenere stato non confermato o non pubblicabile secondo policy.

Il modello separa `offerType`, `OfferStatus` legacy/lifecycle, `authorizationState`, `moderationState`, `priceType/terms` e freshness. Transizioni non implicite: per esempio `VERIFIED` non significa `DIRECT`, autorizzato, stock disponibile, o prezzo garantito; `COLLECTIVE_CONFIRMED` richiede conferma documentata e non va assegnato sulla sola inferenza.

Campi concettuali canonici (nomi esemplificativi, non migration già eseguita):

- Identità/legami: `id`, `productId` (B), `sellerId?`, `sourceId?`, `createdByUserId?`, `respondingToDemandId?` (solo riferimento C, nullable), `merchantNameSnapshot`.
- Classificazione: `offerType`, `status`, `moderationState`, `authorizationState`, `visibility/scope`.
- Prezzo: `amountMinor` intero, `currencyCode` ISO 4217 maiuscolo, opzionale `listAmountMinor`, `promoAmountMinor` o componenti distinti, con invarianti di valuta e significato esplicito. Nessun float. Importi in minor unit secondo esponente/precisione della valuta, non assumere sempre due decimali; validazione e conversione demandate a libreria/tabella di valuta versionata/configurata. Non convertire valute silenziosamente né trattare un importo nullo come zero.
- Trattamento fiscale: `taxTreatment` enum aperto/estensibile (incluso `UNKNOWN`), eventuale aliquota/importo solo se fonte li dichiara, e flag/descrizione se prezzo include/esclude imposte. Non calcolare imposte come fatto dell’offerta senza dati attendibili e regole di mercato (fuori D).
- Spedizione: condizioni strutturate e possibilmente componenti costo+valuta, `shippingIncluded`/unknown, metodo/servizio come dato dichiarato, tempi solo quando forniti. Separare prezzo merce e spedizione; non mostrare un totale landed cost se tasse/spedizione sono sconosciute. Non presumere consegna gratuita.
- Disponibilità/quantità: `availabilityState` (es. in stock, out, preorder, made-to-order, unknown; estendibile), `stockQuantity?`, `stockAsOf?`, `minimumQuantity?`, `maximumQuantity?`, unità di misura quando diversa da pezzi, multipli/incremento se dichiarato. Assenza = unknown, non illimitato.
- Mercati: destinazioni esplicite a granularità definita (`market/country/region` e/o area di consegna) con inclusioni/esclusioni; non derivare disponibilità da sede seller, paese prodotto o lingua. Modello riusabile/estendibile, non lista hard-coded di soli paesi abilitati.
- Condizioni: termini strutturati con versione/schema e testo sorgente preservato quando consentito; quantità, varianti, eligibility, coupon/codice, pagamento/consegna, resi/garanzie solo se dichiarati e con fonte. Niente reinterpretazione come garanzia della piattaforma.
- Provenienza/diritti: `sourceId?`, tipo origine, identificatore record upstream, URL originale, URL commerciale/affiliate distinto e autorizzato, payload/hash o riferimento protetto ove consentito, `imagePermissionState` separato dalla licenza dell’immagine, `attributionText`, `termsSnapshot/version`, timestamp di verifica dei termini. Non trattare accessibilità pubblica come autorizzazione.
- Tempo: `observedAt` (quando il fatto fu acquisito/dichiarato), `createdAt`, `updatedAt`, `validFrom?`, `validUntil?`, `lastVerifiedAt?`, `verifiedByUserId?` o actor non-umano identificabile; freshness policy deterministica per modalità e fonte, scadenza esplicita per condizioni temporanee. `validUntil` non deve essere inventato; se assente, l’offerta non diventa per questo perpetua e va trattata secondo TTL/stale policy configurata.
- Verifica: esito e granularità dei controlli (seller, prezzo, disponibilità, mercato, condizioni, autorizzazione), attore, metodo, evidenza/riferimento, timestamp e validità. `verifiedBy` non è una stringa libera priva di audit.

Le relazioni di molti-a-molti (mercati serviti, membership, autorizzazioni/evidenze) vanno modellate esplicitamente o mediante JSON validato/versionato solo per payload non interrogati; evitare campi JSON non validati per valori che determinano permessi, query o vincoli. Schema finale da concordare con A/B e provider del database.

### Provenienza e authorization state

Ogni offer registra obbligatoriamente **origine e stato di autorizzazione**, anche se lo stato è `UNKNOWN/UNVERIFIED`. Avere un `Source` abilitato non basta: autorizzazione all’accesso/import, uso di prezzo, creazione/visualizzazione link, uso dell’immagine e presentazione dell’offerta sono capacità differenti. Registrare per ciascuna capacità applicabile: soggetto che concede (seller/source/network), ambito (feed, merchant, mercato, prodotto/asset, link), stato `UNKNOWN/PENDING/GRANTED/DENIED/REVOKED/EXPIRED`, prova o riferimento, termini/versione, data inizio/scadenza e verificatore. Negare/disabilitare per default ciò che non è verificato; enforcement server-side prima dell’import e prima della pubblicazione/link.

Origini distinte nel contratto:

1. `DIRECT_MERCHANT`: merchant integrazione diretta, seller legato e autorizzazione/consenso documentati.
2. `AFFILIATE`: provenienza da network o programma affiliato; merchant approval, possibilità/diritto di link affiliato e regole sui contenuti verificati indipendentemente, non presunti dalla presenza URL.
3. `EXTERNAL_CATALOG`: catalogo esterno osservato/importato; merchant può non avere account né aver confermato l’offerta. Preservare source record e limiti di utilizzo.
4. `MANUAL_RESPONSE`: risposta inserita da operatore/concierge della piattaforma; registrare autore autenticato, dichiarazione del contatto, seller attribuito e prova/consenso secondo procedura. Non fingere integrazione diretta.
5. `SELLER_SUBMITTED`: proposta inserita da seller/membro autorizzato; registrare seller, utente submitter, permesso/ruolo al momento, dichiarazioni e moderazione. Submission non equivale a verifica.

Una offer può avere più aspetti di provenienza ma deve avere un `primaryOrigin` esplicito e una provenienza immutabile in audit. URL originale, deeplink affiliato e URL di submission non si sovrascrivono tra loro.

## Moderazione, lifecycle e pubblicazione

Separare stati di moderazione (`PENDING_REVIEW/APPROVED/REJECTED/REMOVED`, policy da definire), stato commerciale legacy (`OfferStatus`), authorization state, verifica puntuale e freshness. Un record può esistere internamente senza essere pubblicabile. Pubblicazione richiede almeno: collegamento prodotto valido; origine e attribuzione; permessi verificati per contenuto/uso; valuta/importo validi se esposti; mercato/condizioni rappresentati senza ambiguità; moderazione ammessa; dato non scaduto secondo policy. Il tipo/contesto può consentire campi ignoti espliciti, non trasformarli in certezze.

Gli aggiornamenti non devono cancellare la storia. `OfferEvent` append-only registra `offerId`, tipo evento, actor/source, timestamp, campi cambiati o snapshot/versione, reason/code, evidenza/riferimento e correlation/import job ID. Eventi includono creazione/import, variazione prezzo/stock/mercato/termini, verifica o fallimento, approvazione/rifiuto/rimozione, grant/revoca/scadenza autorizzazione, conferma/ritiro condizione collettiva e scadenza/ritiro. Minimizzare dati personali nei payload; applicare retention/accesso secondo A. Lo stato corrente è proiezione ricostruibile/aggiornabile, gli eventi non sono modificabili da API normali.

Policy freshness: TTL configurabile per fonte e tipo di dato, `staleAt` derivato (non confuso con scadenza commerciale), stato `FRESH/STALE/EXPIRED/UNKNOWN` calcolato da timestamp e policy. Nessun valore di TTL inventato qui: definirli per provider/uso prima dell’attivazione. Se prezzo o stock scaduti, nascondere o etichettare chiaramente come non aggiornati secondo UX E; mai riportarli come correnti. Una promo o proposta collettiva deve cessare alla scadenza documentata, oppure restare non confermata/non attiva quando manca scadenza richiesta dalla policy.

## API e contratti di integrazione

Servizi server-side, non endpoint pubblici di scrittura anonima:

- seller profile/membership/verification: creazione e mutazione protette, audit e riferimenti Auth A;
- `create/update/submit Offer` con validazione schema, controllo ruolo, idempotency per import/submit, protezioni concorrenti e motivo di modifica;
- `record observation/import` solo tramite adapter B autorizzato o operatore consentito;
- `verify Offer` con actor, attributi verificati e evidence reference;
- `moderate Offer` con ruolo piattaforma e reason code;
- `read eligible offers` filtra server-side authorization, moderation, market applicability, freshness, valuta e compatibilità dati; mantenere campi unknown dichiarati;
- `confirm collective terms` solo con evidenza esplicita del seller/attore autorizzato e scadenza, versione e quantità/soglia; transizione atomica e audit.

Contratto di lettura restituisce importi minor-unit + currency, price type, trattamento tax/shipping, disponibilità e timestamp, destinazioni, quantità minima/limiti, termini, source attribution, authorization/display eligibility e `observedAt/lastVerifiedAt/validUntil`. I consumer non ricostruiscono questi fatti da testo libero o da `OfferStatus`.

I nomi e trasporti API sono da concordare con lo stack esistente; questa specifica non presume endpoint/provider implementati.

## Implementazione per fasi

1. **Contratti e schema**: mappa dei campi legacy→nuovi, invarianti e migrazione additiva; definire seller/membership, provenance/authorization, offer type/prezzi, shipping/tax/availability/market/quantity, verification, moderation ed event history. Non migrare a enum chiusi che impediscano nuovi mercati/categorie.
2. **Access control e manuale**: dipendenza Auth/ownership A; implementare seller membership, policy server-side e submission/risposta manuale con audit, senza provider commerciali attivi. Manuale è percorso operativo, non fonte inventata.
3. **Read eligibility e moderation**: filtri deterministici, stale/expiry e viste operatore; non mostrare righe demo o offerte fabricate.
4. **Adapter boundary**: consumare contratti Source/provenance di B; attivare un provider solo dopo credenziali, termini e autorizzazioni confermati dall’integrazione responsabile. Nessun provider è nominato o attivato in questa consegna.
5. **Collective terms**: registrare proposta e conferma esplicita con versione/expiry; non calcolare automaticamente discount/soglie né toccare logica di clustering/matching C.
6. **Produzione**: migrazione Postgres, concorrenza/locking, retention, monitoraggio e recovery dipendono da A; nessun checkout o pagamento.

## Dipendenze e ownership cross-modulo

- **A — Infrastructure & Identity (hard dependency per beta seller pubblica)**: provider auth, user ID, ruoli piattaforma, storage Postgres, audit/privacy/retention e sicurezza. D definisce riferimenti e policy d’uso, non reimplementa auth.
- **B — Product & Sourcing (hard dependency per offer su catalogo/import)**: `Product.id`, `Source.id`, adapter e stato dei termini; D definisce i requisiti offer-side di provenance e authorization. Nessun scraping o provider in assenza di approvazione.
- **C — Demand & Matching (integrazione opzionale per offerte legate a demand)**: reference ID e contratto demand; D non decide equivalenza, cluster, compatibilità o quantità aggregata.
- **E — Social Commerce**: lettura sicura e rappresentazione di prezzo, availability, provenance, scadenza e seller verification; E non inferisce verifica né sconto.
- **F — AI & Economics**: fuori scope; AI non determina prezzo, stock, conferma, authorized state o stato transazionale.

## Test richiesti

- unit: validazione valuta/currency, importi interi e precisione currency-aware; `null` distinto da zero; status separati; expiry e freshness deterministici; tipi offer e invarianti promo/negoziate/collettive;
- authorization: ogni origine con capacità separate; disabled/unknown/denied/revoked/expired non pubblicabile per la capacità interessata; seller/source non confusi; deeplink non creato senza grant;
- access control: ruoli seller isolati, revoca membership, owner/editor/responder/viewer e reviewer platform distinti; tentativi cross-seller/IDOR respinti server-side;
- provenance/audit: autore, source, URL, evidence, verifica e modifiche persistono; aggiornamento non cancella eventi; idempotency import;
- market/stock/shipping/tax: inclusioni/esclusioni; campi unknown non interpretati come copertura globale, stock infinito o costo zero; nessun total landed quando componenti ignote;
- collective: proposta non confermata mai esposta come certa; conferma solo attore autorizzato, quantità/soglia e unità esplicite, expiry; revoca/scadenza rimuove eleggibilità;
- moderation/freshness: pending/rejected/removed/stale/expired esclusi dalla vista eleggibile; una verifica di seller non aggiorna automaticamente l’offer;
- integrazione: migration su fixture legacy conserva IDs/prezzi/valute/timestamp/URL/status; Product/Source mancanti non consentono orphan; test API e permessi con database supportato; test paralleli/concorrenza su update/confirm;
- regressione: zero offer fake in catalog/feed, nessun cambio ai flussi Demand esistenti.

## Definition of Done

- modello canonical e migration reviewati con A/B; mapping legacy documentato e fixture reale/anonimizzata, senza dati commerciali inventati;
- separazione esplicita offer type, status, authorization, moderation, verification e freshness;
- seller identity/membership con controlli server-side e audit, nessun ruolo/claim autoassegnato;
- ogni offer, incluse importate e manuali, ha origin, source/actor, authorization state, attribution, timestamp e decisione di pubblicabilità tracciabili;
- denaro in minor-unit + valuta ISO 4217, shipping/tax e disponibilità con semantica unknown esplicita; mercati, quantità minima, condizioni e expiry modellati;
- nessuna soglia/sconto collettivo dichiarata certa senza conferma esplicita autorizzata e expiry;
- history append-only, moderazione e stale policy testate; read API non espone record non eleggibili;
- suite automatica passa e include casi permission denied/expired/stale e migratory; deployment non dichiara provider attivi in assenza di accesso e autorizzazione;
- consumer E/C ricevono contratto versionato e non si attribuisce a D logica fuori scope.

## Riferimenti

Fonti di progetto: `PROJECT_MASTER.md`, `DATABASE_SCHEMA.md`, `PRODUCT_SOURCING.md`, `MVP_REVIEW.md`, `prisma/schema.prisma` e requisiti architetturali condivisi. Non sono stati citati standard o policy esterni; ISO 4217 è richiamato come requisito esplicito, senza affermazioni aggiuntive su specifiche esterne.
