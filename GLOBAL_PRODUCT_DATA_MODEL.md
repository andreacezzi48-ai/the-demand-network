# Global product data model

## Decisione

Il catalogo canonico deve distinguere l’identità stabile del prodotto dalle asserzioni ricevute da ciascuna fonte. `Product` rappresenta l’entità riconciliata; identificatori, valori di attributo e media mantengono provenienza e validità. Le osservazioni commerciali restano nel dominio Offer del modulo D. Le categorie si aggiungono come dati e schemi versionati, non con una migrazione per ogni nuovo ramo tassonomico.

## Stato attuale

Lo schema Prisma usa SQLite. `Product` contiene `externalId`, `name`, `brand`, `gtin`, `category` e `country`; ha una constraint `@@unique([externalId, name])`. `Offer` è collegata a `Product` e `Source`. Non esistono entità per tassonomia, schema di attributi, modello/variante, più identificatori o media con provenienza. `Offer.price` è un intero senza contratto esplicito per unità minore. Non risultano provider attivi. La persistenza SQLite è dichiarata per lo sviluppo MVP, non per la produzione.

## Componenti da riutilizzare

- Mantenere `Product` come radice del catalogo canonico e preservare gli ID già assegnati.
- Mantenere `Source` come identità della provenienza commerciale. Le licenze dei contenuti e i termini della fonte sono informazioni collegate, non proprietà intrinseche di un prodotto.
- Mantenere le relazioni `Offer.productId` e `Offer.sourceId`. Il modulo B non ridefinisce prezzo, disponibilità transazionale o logica di offerta.
- Conservare i campi legacy durante una migrazione compatibile. `gtin`, `externalId`, `category` e `country` diventano input da ricondurre alle nuove relazioni.

## Modello canonico proposto

### Prodotto, modello e variante

- **Product**: identità canonica con `id`, nome preferito, `brandId` opzionale, `modelId` opzionale, stato di risoluzione e date di creazione/aggiornamento. Non contiene un unico paese: i mercati sono relazioni.
- **Brand**: entità normalizzata con nome visualizzato, forme alias e provenienza dei nomi. Non imporre unicità globale sul nome normalizzato senza gestione degli omonimi.
- **ProductModel**: famiglia/modello del produttore, collegata al brand quando noto. Il codice modello/MPN non è automaticamente una variante vendibile.
- **ProductVariant**: configurazione identificabile acquistabile (per esempio capacità, taglia, colore, dimensione confezione), con relazione a Product o ProductModel e attributi di variante. Identificatori e offerte possono puntare alla variante. Un prodotto senza varianti può puntare direttamente al Product.
- **ProductRelation**: relazione tipizzata e direzionale, per casi come `variant_of`, `replacement_for`, `compatible_with` o `bundle_component`. Ogni relazione conserva fonte/evidenza e stato; non equivale a una decisione di equivalenza del motore C.

La canonicalizzazione non deve fondere automaticamente prodotti diversi sulla base del nome o della marca. Un GTIN valido può essere una prova forte per lo specifico trade item, ma l’associazione deve comunque tenere conto del livello confezione/variante e dei conflitti dei dati osservati. GS1 definisce GTIN come chiave per identificare trade item che possono essere prezzati, ordinati o fatturati [3].

### Identificatori e namespace

Usare una tabella `ProductIdentifier` (o `VariantIdentifier`) invece dei soli campi `gtin` ed `externalId`:

| Campo | Significato |
|---|---|
| `id` | Chiave interna immutabile |
| `entityType`, `entityId` | Product, model o variant a cui si riferisce |
| `namespace` | Vocabolario esplicito: `GTIN`, `MPN`, `UPC`, `EAN` se utile come alias di formato, `ISBN`, oppure `provider:<source-key>` |
| `valueRaw`, `valueNormalized` | Valore originale e forma canonica per lookup |
| `issuer` / `sourceId` | Emittente o fonte che ha fornito il codice |
| `validFrom`, `validTo` | Validità conosciuta, senza cancellare valori storici |
| `verificationStatus` | `UNVERIFIED`, `OBSERVED`, `VALIDATED`, `CONFLICTED`, `RETIRED` |
| `evidenceRef` | Riferimento all’osservazione grezza o al batch |

La chiave d’unicità deve essere condizionale all’ambito: `(namespace, valueNormalized, issuer)` per identificatori provider-scoped; GTIN può essere un namespace globale, ma conflitti e dati non validi vanno messi in revisione anziché respinti silenziosamente. Validare formato, lunghezza e check digit ove pertinente; validazione sintattica non prova titolarità o autenticità. `MPN` è il codice del produttore e va associato al namespace/brand o issuer, non trattato come globalmente univoco. Conservare zeri iniziali per i codici rappresentati come stringhe.

### Tassonomia globale versionata

Definire `Taxonomy` (identità e publisher), `TaxonomyVersion` (release immutabile), `Category` (ID stabile nella tassonomia), e `CategoryClosure` oppure percorso antenato-materializzato della specifica versione per discendenza efficiente. `Category` include `code`, label multilingua/locale come record separati, descrizione, stato e `parentCategoryId`; la posizione gerarchica appartiene alla versione. Una versione nuova può spostare, dividere o deprecare nodi senza riscrivere lo storico. Conservare codici esterni attraverso `CategoryMapping(sourceTaxonomy, sourceVersion, sourceCode, targetCategory, confidence, provenance)`.

Non codificare categorie nell’enum Prisma, in colonne dedicate o nelle API come lista chiusa. Aggiungere un nodo, traduzioni, alias e mapping deve essere un’operazione amministrativa sui dati. Le tassonomie esterne possono coesistere; il sistema mantiene un’identità di categoria interna e mapping espliciti, non presume una corrispondenza perfetta fra sistemi.

### Attributi tipizzati e schemi

Usare `CategoryAttributeDefinition` versionato, con `key` stabile, label localizzate, definizione, ambito (`PRODUCT`, `MODEL`, `VARIANT`), tipo, unità/dimensione, cardinalità, obbligatorietà, regole di validazione, valori ammessi ove enumerati e condizioni di applicabilità. Tipi ammessi: stringa, testo, numero decimale, intero, booleano, data/ora, valore con unità, quantità intervallo, enum controllato, codice/URI e oggetto strutturato validato. Una definizione non deve cambiare semantica o tipo dentro la stessa versione pubblicata.

Un record `CategorySchemaVersion` punta a uno schema documentato/versionato (JSON Schema o formato equivalente) e dichiara validator/versione e digest. `ProductAttributeValue` contiene valore JSON tipizzato, riferimenti a definizione e versione schema, lingua/unità, fonte, osservato/validità e stato di risoluzione. JSONB è adatto a estensioni strutturate e campi eterogenei; non sostituisce colonne relazionali per join, chiavi, vincoli o attributi ad alta frequenza di ricerca. Validare nel servizio d’ingestione prima della scrittura e salvare gli errori in coda di quarantena, non rimuovere silenziosamente chiavi non riconosciute. In produzione aggiungere vincoli o trigger SQL per invarianti critiche che il client non può garantire da solo.

Attributi globali stabili e ad alto uso (es. nome, brand, identificatore, dimensioni normalizzate) possono avere colonne o tabelle dedicate; campi specifici per categoria usano definizioni e valori. Promuovere un campo JSON a colonna richiede evidenza di query e piano di migrazione, non una nuova tabella/campo per ogni categoria.

### Osservazioni e provenienza

`ProductObservation` (o record equivalente) conserva `sourceId`, chiave esterna, batch, timestamp di osservazione, payload/raw-object reference, schema fonte, hash, esito di normalizzazione e link all’entità canonica. Attributi e nomi possono avere più asserzioni concorrenti; selezione del valore preferito considera affidabilità/freschezza e politiche esplicite, mantenendo sempre chi ha affermato cosa. Payload grezzi con dati personali o condizioni di riuso devono avere retention, controllo d’accesso e storage appropriato.

### Media e diritti

Separare `ProductMediaAsset` dal prodotto e dagli URL di offerta. Campi minimi: URI originale, URI derivato controllato, tipo/ruolo (main, detail, packaging), checksum, dimensioni/format, `sourceId`, `sourceAssetId`, autore/titolare noto, URL di origine, licenza con URI/versione, attribution text, prova o riferimento di autorizzazione, territori/usi permessi, restrizioni, timestamp di raccolta, scadenza/revisione dei diritti, stato di approvazione e stato del derivato. URL pubblico non implica diritto di riuso. Bloccare visualizzazione/replica quando licenza o autorizzazione mancano o sono scadute. Per CC BY 4.0 l’attribuzione richiede credito appropriato, link alla licenza e indicazione delle modifiche; il deed ricorda che altri diritti possono incidere sull’uso [4]. Non generalizzare queste condizioni a licenze diverse.

### Mercati e geografia

`ProductMarketAvailability` rappresenta disponibilità informativa di un prodotto nel mercato con `marketCode`, giurisdizione, fonte, observed/valid timestamps e stato. Non equivale a stock o promessa di vendita. Usare codici paese/regione standardizzati come stringhe con validazione di dominio, evitando colonne country non normalizzate. Coprire i mercati con zero o più righe. Regole fiscali, import/export e spedizione non sono dati universali del prodotto: appartengono all’offerta/fulfillment, gestiti dal modulo D, e possono riferire mercato e destinazione.

## Prezzo, stock, seller e offerta: confini di responsabilità

La fonte e l’identità merchant sono parte del sourcing B. `Seller` e `Offer` come fatti negoziali/condizioni commerciali appartengono al modulo D. B fornisce identificatori canonici, market/category e riferimenti di provenienza tramite contratto concordato. Se serve conservare osservazioni grezze di prezzo o stock prima che D le accetti come Offer, usare eventi/record d’ingestione non esposti come prezzo corrente. Il prezzo canonico deve essere in valuta ISO 4217 e intero in unità minore con esplicito `amountMinor` e scala/valuta; non riusare `Offer.price` finché non è chiarito il contratto. Prezzo, promozione e prezzo negoziato sono semantiche D. Shipping è specifico di seller, tratta, destinazione e offerta, non del Product.

## PostgreSQL e indicizzazione

La destinazione di produzione raccomandata è PostgreSQL. Prisma espone `Json` per campi JSON; le funzioni di query hanno differenze e limiti documentati, quindi query JSONB avanzate e indici mirati possono richiedere migrazioni SQL raw/versionate [1] [2]. PostgreSQL documenta GIN per ricerche su chiavi e coppie chiave/valore JSONB, con operator classes e trade-off distinti [1]. Non creare automaticamente un indice GIN universale: misurare query reali, limitare payload e preferire indici di espressione o colonne promosse quando le query sono note.

Indici iniziali da validare con piani di query:

- `ProductIdentifier(namespace, valueNormalized, issuer)` con vincolo d’unicità appropriato e indice per `entityType, entityId`.
- `Product(brandId, modelId)` e ricerca normalizzata del nome tramite strategia di ricerca dedicata.
- `Category(parentCategoryId)`, `CategoryClosure(ancestorId, descendantId)` e mapping per codice esterno/versione.
- `ProductAttributeValue(definitionId, normalized scalar)` per attributi selezionati; un GIN JSONB mirato per containment effettivamente richiesto.
- `ProductObservation(sourceId, sourceExternalId)` univoco nello scope fonte; indici su `observedAt`, batch ed esito.
- `ProductMediaAsset(productId, status)` e checksum; indici temporali per riesame/expiry.
- `ProductMarketAvailability(marketCode, productId, validUntil)`.

Evitare un unico indice JSONB su ogni colonna JSON e attributo categoria. Evitare di indicizzare dati non interrogati; osservare cardinalità, dimensioni e costo di aggiornamento. La documentazione PostgreSQL distingue l’indicizzazione GIN `jsonb_ops` da `jsonb_path_ops` e descrive gli operatori supportati [1].

## Strategia di migrazione PostgreSQL

1. **Inventario e backup.** Rilevare versioni Prisma/runtime, snapshot SQLite, conteggi e nullabilità; preservare ID esistenti. La decisione infrastrutturale e il cutover sono coordinati con A.
2. **Schema compatibile.** Introdurre in migrazione Prisma nuove tabelle e colonne nullable senza rimuovere il legacy. Verificare le differenze tra provider SQLite e PostgreSQL su constraint, tipi e JSON. Non eseguire una migrazione distruttiva direttamente sull’unico dataset.
3. **Backfill deterministico.** `Product.gtin` diventa `ProductIdentifier(namespace=GTIN)`; `externalId` diventa identificatore provider solo quando `Source` è identificabile, altrimenti resta un legacy identifier quarantinato. `category` e `country` vengono mappati a category/market solo con mapping verificabile; valori non mappati restano recuperabili, senza assegnare una categoria inventata.
4. **Verifica e doppia lettura.** Confrontare conteggi, collisioni, identificatori duplicati, righe non mappate, prezzi e relazioni Offer; usare controlli di integrità e report di scarto. L’app legge nuovo e legacy secondo flag e compara risultati.
5. **Cutover e rollback.** La strategia A decide backup, finestra, connessione e rollback; abilitare scrittura al nuovo modello solo dopo test. Mantenere campi legacy read-only per una finestra concordata, poi rimuoverli in una migrazione separata.
6. **Evoluzione schema categoria.** Nuove categorie e definizioni sono dati/versioni. Migrazioni DB sono riservate a nuove primitive generiche o cambi di storage, non a nuovi attributi settoriali.

## Dipendenze e confini

- **A — Global Infrastructure & Identity:** PostgreSQL, migrazioni, backup, access control, ownership e policy di accesso alle osservazioni.
- **D — Seller & Offer Engine:** contratto definitivo per Seller, Offer, price minor units, stock, mercati di consegna, shipping e validità.
- **C — Demand & Matching:** consuma categorie, attributi e relazioni canoniche; mantiene le decisioni di matching e compatibilità.
- **F — AI & Analytics:** può proporre classificazioni/attributi ma non modifica identità canoniche senza validazione e provenance.
- **E — Social:** consuma media approvati e dati leggibili; non tratta media senza diritti come asset pubblicabili.

Per lavorare in parallelo, concordare un file/API contract di `ProductRef`, `VariantRef`, `CategoryRef`, `MarketCode`, `SourceRef` e schema attributi versionato. Nessun cambio a Demand, ranking, seller transaction, UI o stack AI rientra nel modulo B.

## Test richiesti

- Test di unità su normalizzazione di namespace, preservazione degli zeri, GTIN sintatticamente valido/non valido e MPN con issuer.
- Validazione schema: attributi richiesti, tipi, unità, enum, null, cardinalità, versione schema e campi non riconosciuti.
- Test tassonomia su gerarchia, versioni immutabili, alias, spostamento/deprecazione e mapping tra codici esterni.
- Test di provenienza: due fonti in conflitto, scelta del valore preferito senza perdere le asserzioni, scadenza e storico.
- Test diritti media: blocco di asset senza autorizzazione, licenza scaduta o attribution incompleta; gestione delle modifiche dove richiesto.
- Test migrazione SQLite→PostgreSQL con fixture solo sintetiche di schema (mai cataloghi/prodotti inventati presentati come reali), preservation ID/Offer, collisioni e report per non mappati.
- Test d’integrazione contro PostgreSQL per constraint, transazioni, JSONB, indici e query Prisma effettivamente usate; benchmark con dataset generato dichiarato sintetico, senza trattarlo da catalogo.

## Definition of Done

- Il modello canonico e i contratti Product/Variant/Identifier/Taxonomy/Attribute/Media sono approvati da A, C e D.
- Tassonomia e schemi attributi sono versionabili e aggiungere una categoria non richiede modifica Prisma/SQL.
- Ogni dato importabile conserva fonte, timestamp e collegamento all’evidenza; le conflittualità non spariscono.
- Identificatori provider-scoped non si sovrappongono ai GTIN globali e le collisioni sono revisionabili.
- Rights gating impedisce media non autorizzati; mercati non vengono dedotti da un singolo campo paese.
- Migrazione/cutover PostgreSQL ha piano verificato con backup e rollback approvati da A; SQLite rimane solo sviluppo.
- Test essenziali, query/index review e documentazione dei limiti Prisma JSON sono verdi.

## Riferimenti

[1]: https://www.postgresql.org/docs/current/datatype-json.html "PostgreSQL JSON Types" (consultato il 31 dicembre 2026).
[2]: https://www.prisma.io/docs/orm/v7/prisma-client/special-fields-and-types/working-with-json-fields "Prisma working with JSON fields" (consultato il 31 dicembre 2026).
[3]: https://www.gs1.org/standards/id-keys/gtin "GS1 Global Trade Item Number" (consultato il 31 dicembre 2026).
[4]: https://creativecommons.org/licenses/by/4.0/deed.en "Creative Commons Attribution 4.0 International Deed" (consultato il 31 dicembre 2026).
