# Universal Demand Engine

## Scopo e decisione

Il Demand Engine rappresenta un’intenzione d’acquisto nel modo più preciso che il richiedente può esprimere, da un prodotto identificato fino a un bisogno la cui soluzione è ancora aperta. Demand resta il record centrale, non un ordine. Il modello è generalista: categorie, paesi, lingue e valute sono dati referenziati o codificati secondo standard, non enum globali chiusi.

La prima implementazione deve conservare l’API v0 e i campi correnti. Le nuove capacità entrano come campi opzionali versionati e modelli relazionali aggiuntivi. Nessun client esistente deve essere obbligato ad adottare subito il nuovo payload.

## Stato attuale e riuso

Oggi `POST /api/demands` accetta titolo, descrizione, categoria testuale aperta e facoltativa, budget massimo in centesimi EUR, quantità, paese con default IT e tre etichette di urgenza. `GET /api/demands` restituisce richieste aperte filtrabili per testo e categoria libera. `Demand` in Prisma conserva tali campi e gli stati `OPEN`, `MATCHING`, `CLOSED`. La validazione condivisa è in `lib/demand.ts`; l’API è anonima e i 9 test Vitest coprono il contratto esistente.

Riutilizzare `Demand`, gli endpoint, la validazione Zod, la semantica degli stati e i test come baseline. `category` ora non è vincolata a un elenco di settori: resta testo legacy e non sostituisce il futuro `CategoryRef` versionato. Non assumere che `country` default IT o `budgetMax` EUR siano adeguati come modello canonico futuro. Nessun matching è implementato. Il database attuale è SQLite per sviluppo; il passaggio a Postgres e auth appartiene al lavoro A.

## Modello di intento

Aggiungere `intent` come payload strutturato versionato. `intent.schemaVersion` indica la versione di schema, non la versione API. `intent.type` è uno dei valori stabili del dominio: `EXACT_PRODUCT`, `EQUIVALENT_PRODUCTS`, `CATEGORY`, `FEATURE_SET`, `NEED`, `OPEN_SOLUTION`. Questo insieme descrive la forma dell’intento e non limita il catalogo.

```json
{
  "schemaVersion": 1,
  "type": "FEATURE_SET",
  "locale": "it-IT",
  "text": { "title": "...", "description": "..." },
  "taxonomyRefs": [{ "system": "...", "id": "...", "version": "..." }],
  "productRefs": [],
  "requirements": [{ "key": "...", "operator": "EQ", "value": "...", "unit": null, "importance": "REQUIRED" }],
  "preferences": [{ "key": "...", "operator": "EQ", "value": "...", "unit": null, "importance": "PREFERRED" }],
  "substitution": { "accepted": true, "scope": "EQUIVALENT_AND_ALTERNATIVE", "excludedRefs": [] },
  "groupBuy": { "optIn": false, "targetQuantity": null, "minimumParticipants": null, "conditions": [] }
}
```

I riferimenti a tassonomie sono tuple `system + id`, con eventuale versione del vocabolario. I riferimenti prodotto sono identificatori del dominio B, per esempio ID interno, GTIN o identificatore esterno qualificato da namespace. Sono opachi per il Demand Engine: il modulo B ne definisce risoluzione e attributi. Non inserire enum locali di categorie, marche, paesi o attributi nel codice applicativo.

`requirements` e `preferences` usano la stessa struttura: `key` è un identificatore estensibile qualificato, `operator` un operatore validato dall’implementazione (`EQ`, `IN`, `RANGE`, `MIN`, `MAX`, `CONTAINS`), `value` JSON tipizzato, `unit` opzionale, `importance` distingue almeno `REQUIRED` da `PREFERRED`. Per `RANGE` i limiti sono espliciti. Attributi obbligatori non soddisfatti o ignoti non diventano match certi. Il significato e il tipo degli attributi sono governati da schema/tassonomia del modulo B. Preferenze contribuiscono al punteggio e non devono diventare vincoli duri senza dichiarazione esplicita.

## Prezzo, quantità e geografia

Il nuovo `price` distingue `min` e `max`, espressi in unità minori intere (`minorUnits`) e accompagnati da codice valuta ISO 4217 (`currency`). I limiti sono inclusivi e devono soddisfare `min <= max`. Non confrontare importi di valute diverse senza conversione datata e provenienza FX definita; la conversione non è parte del matching v1. `maxTotal` indica il budget totale per la quantità richiesta; `maxUnit` indica prezzo massimo unitario. Non inferire l’uno dall’altro in modo ambiguo.

`quantity.requested` è positiva; `quantity.minimumAcceptable` e `quantity.target` sono opzionali e coerenti con la richiesta. Sono numeri interi nel dominio v1. Misure frazionarie, unità e imballi richiedono modello di quantità dimensionale condiviso con B e sono differiti, non codificati con arrotondamenti impliciti.

`destination` include almeno un riferimento geografico normalizzato, una granularità (`COUNTRY`, `REGION`, `POSTAL_AREA` o `ADDRESS_PRIVATE`) e vincoli di consegna espliciti. Non memorizzare indirizzi precisi in dati pubblici: la gestione, minimizzazione e accesso sono responsabilità A. Nessuna lista globale chiusa di paesi: codici e copertura devono essere risolti da riferimenti dati mantenuti, e mercato servibile è determinato dalle offerte/logistica, non da una whitelist compilata nel motore.

`urgency` separa `requestedAt`, `neededBy` opzionale e una priorità dichiarata con codifica stabile. Le label UI sono localizzabili. La vecchia stringa `Flexible` / `Entro 7 giorni` / `Urgente` resta supportata nell’adapter v0 e non è la rappresentazione canonica.

## Sostituti e acquisto collettivo

La sostituibilità ha consenso esplicito (`accepted`), ambito e riferimenti esclusi. `OPEN_SOLUTION` permette al matching di cercare soluzioni alternative soltanto se la persona consente tale interpretazione; non implica accettazione automatica di sostituti.

L’acquisto collettivo è un opt-in distinto. Conserva obiettivo, minimo partecipanti/quantità e condizioni dichiarate, senza promettere un prezzo scontato o un ordine. `groupBuy` non cambia la quantità individuale richiesta. Stato di adesione, impegni e verifiche d’identità sono funzioni dei moduli A/E e non vanno simulati con visite o semplici click.

## API e compatibilità v0

- `POST /api/demands` continua ad accettare il payload v0. L’adapter crea una proiezione `intent` minima: tipo conservativo, testo, quantità, budget massimo EUR e destinazione-paese; non inventa caratteristiche, sostituzione o gruppo.
- È consentito inviare i vecchi campi e `intent` insieme. Se entrambi descrivono lo stesso concetto, la validazione rileva incoerenze (valuta/importi, quantità, paese); non sceglie silenziosamente un valore.
- Nuovo percorso/campi sono versionati e documentati; i client v0 continuano a ricevere `demand` con campi esistenti. Aggiungere `intent` alla risposta solo come campo additivo opzionale o tramite espansione esplicita, senza rimuovere o rinominare proprietà.
- `GET /api/demands?q=&category=` mantiene semantica, ordine e limite. La ricerca canonica nuova può accettare filtri additivi, ma non cambia il significato del filtro legacy.
- Conservare `category`, `budgetMax`, `currency`, `quantity`, `country` e `urgency` legacy durante la transizione. Definire un’unica funzione adapter in ingresso/uscita e testare la precedenza; evitare doppia logica client/server.
- Status `OPEN`, `MATCHING`, `CLOSED` rimangono stabili. Transizioni più ricche di moderazione/ownership sono dipendenze A. Matching significa elaborazione o risultati disponibili, non domanda verificata.

## Persistenza e migrazione

Migrazione additiva: aggiungere `intentSchemaVersion` e JSON `intent` o tabelle normalizzate equivalenti secondo le capacità del database scelto; non alterare/eliminare colonne v0. Prima distribuire schema compatibile, poi dual-write via adapter e backfill deterministico delle richieste esistenti. Lasciare `intent` nullo se i dati non consentono conversione senza supposizioni. Confrontare conteggi e campioni, quindi attivare lettura nuova dietro feature flag. Rollback: la lettura v0 resta possibile e i campi legacy sono ancora aggiornati. Indici e struttura definitiva sono subordinati alla decisione A/Postgres; evitare migrazione SQLite non reversibile.

Preferire JSON versionato per attributi aperti e un riferimento stabile alla tassonomia; normalizzare entità e relazioni che richiedono query, audit o vincoli (partecipazioni, cluster, history). Non duplicare catalogo prodotto, identificazione o schemi di attributo che competono a B.

## Confini con i moduli

- **A — Infrastructure & Identity:** account, ownership, permessi, consenso, moderazione, rate limiting, privacy, database di produzione e migrazioni operative.
- **B — Product & Sourcing:** catalogo generalista, tassonomie e attributi, identificazione/equivalenza prodotto, disponibilità delle fonti. C consuma i suoi contratti e non inventa prodotti.
- **C — Demand & Matching:** schema intento, validazione, vincoli e punteggio, cluster di domanda e spiegazioni.
- **D — Seller & Offer:** offerta verificabile, prezzi, valuta, quantità minima, disponibilità, spedizione e validità; C riceve questi fatti attraverso un contratto, non ne crea.
- **E — Social:** UI, partecipazione, feed e interazioni. Impression/click non sono domanda confermata.
- **F — AI & Analytics:** parsing assistito e semantica avanzata sono opzionali; l’AI non imposta vincoli, prezzi, disponibilità o stato commerciale. Il fallback deterministico deve restare.

## Piano di implementazione

1. Congelare fixture e test del contratto v0; documentare mapping e invarianti.
2. Definire tipi Zod versionati per `intent`, prezzo e quantità, senza rimuovere `demandSchema`.
3. Aggiungere adapter v0↔intent e controlli di incoerenza; dual-write dietro flag.
4. Aggiungere query e persistenza compatibili con SQLite corrente, mantenendo una via chiara a Postgres con A.
5. In un rilascio separato, abilitare matching read-only usando offerte/identità prodotto reali fornite da B/D.
6. Eseguire backfill dry-run, controlli di qualità e rollback prima dell’attivazione per utenti.

## Test e Definition of Done

Test unitari Zod per tutte le forme intento, attributi richiesti/opzionali, operatori, JSON non valido, importi interi, codici valuta, intervalli incoerenti, quantità e combinazioni non ammesse. Test d’integrazione API per POST/GET v0 immutati, payload misto coerente/incoerente, mapping di default e risposta additiva. Test migrazione/backfill su dati nulli, legacy e valori limite, con rollback di lettura. Test di autorizzazione e privacy competono ad A ma sono prerequisiti di esposizione pubblica.

C è pronto quando il contratto descrive i sei tipi d’intento senza categorie/paesi chiusi; prezzo e quantità hanno semantica esplicita; requisiti e preferenze si distinguono; sostituzione e gruppo richiedono consenso; API v0 e 9 test attuali restano verdi; backfill non inventa dati; le dipendenze B/D/A sono documentate; i test coprono casi avversariali; nessun dato commerciale o domanda verificata è sintetizzato.

## Riferimenti

- `PROJECT_MASTER.md` — decisioni di dominio e stato del progetto.
- `API_CONTRACT.md` — contratto HTTP v0.
- `MVP_REVIEW.md` — limiti dell’MVP e priorità operative.
- `prisma/schema.prisma` — schema persistito attuale.
- `lib/demand.ts` — validazione Zod corrente.
- Brief architetturale iniziale fornito dall’utente, i cui requisiti sono riflessi in questo documento e nell’architettura globale.
