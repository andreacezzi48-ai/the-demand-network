# Universal product sourcing

## Decisione

Sourcing B è un livello provider-agnostic per acquisire, normalizzare e risolvere dati di catalogo in modo tracciabile. Ogni connettore implementa un contratto comune, ma autorizzazioni, termini e capacità sono granulari per fonte, account, territorio, endpoint e uso dei singoli dati. Le osservazioni non diventano automaticamente prodotti canonici, immagini pubblicabili o offerte commerciali attive.

## Stato attuale

`Source` registra nome, tipo, URL termini, licenza immagini, verifica termini e flag `enabled` (default false). `Product` è rudimentale; `Offer` contiene merchant, price/currency, disponibilità, URL originale e affiliato, immagine/licenza, stato, `observedAt` e `validUntil`. Nessun provider è attivo. La documentazione esistente richiede fonti autorizzate, link affiliati approvati, immagini con diritti, dati datati e conservazione della provenienza. SQLite è lo storage corrente di sviluppo.

Il flag `Source.enabled` non è sufficiente per autorizzare ogni operazione. Non collegare provider finché non si verificano account, documentazione e termini correnti per il caso d’uso reale.

## Componenti da riutilizzare

- Riutilizzare `Source` come record di registry, estendendolo con chiavi stabili, tipo protocollo, titolare/account, ambienti, owner operativo, stato e versione adapter.
- Riutilizzare i riferimenti `Offer.sourceId` e `Product` canonico; il contratto Offer e seller appartiene al modulo D.
- Mantenere `originalUrl`, `affiliateUrl`, `imageLicense`, `observedAt`, `validUntil` come base legacy, senza assumere che campi URL/immagine autorizzino visualizzazione o affiliate tracking.
- Riutilizzare separazione `IMPORTED`, `VERIFIED`, `AFFILIATE_ACTIVE`, `DIRECT`, `COLLECTIVE_CONFIRMED`, chiarendo che sono stati commerciali definiti da D e non capability d’accesso del provider.

## Oggetti e contratti

### Source registry e capability

Ogni fonte/connettore ha `Source` e `SourceCapabilityGrant` (o equivalente) distinti. La capability è un record esplicito con `capability`, resource/scope, mercati, account o merchant, stato, prova/documento, approvatore, data autorizzazione, `validFrom`, `validUntil` e ultima verifica. Le capability possono includere:

- leggere endpoint/API o scaricare feed;
- importare e conservare metadati di catalogo;
- conservare payload grezzi, con durata/limiti espliciti;
- mostrare titolo/descrizione/attributi, con campi autorizzati;
- scaricare, derivare, cachare o mostrare immagini;
- mostrare prezzi/disponibilità e per quanto tempo;
- creare/trasformare link affiliati per account e merchant approvati;
- accedere ai dati seller o ricevere catalogo diretto;
- pubblicare/mostrare in un mercato specifico.

Un grant per catalogo non concede uso di immagini; accesso a API non implica diritto a creare affiliate link; account affiliato non dimostra accesso ai dati del merchant. Conservare fonti normative (termini, contratto, documentazione API) e prove di verifica. `enabled` è un interruttore operativo aggiuntivo, non autorizzazione legale o grant universale.

### Adapters

Interfacce concettuali, non vincolate a una libreria:

```ts
interface SourceAdapter {
  descriptor(): AdapterDescriptor;
  validateConfiguration(config: unknown): ValidationResult;
  fetchPage(input: FetchCursor, context: AuthorizedRunContext): Promise<FetchPageResult>;
  normalize(record: RawRecord, context: NormalizeContext): NormalizedObservation;
  acknowledge?(cursor: FetchCursor, result: PageOutcome): Promise<void>;
}
```

`AdapterDescriptor` dichiara protocollo, capability richieste, scope, formati, limiti di frequenza, paginazione/webhook, supporto delta/full, chiavi idempotenti, mercati e versioni. Il contratto non deve presupporre che tutti i provider offrano tutte queste funzioni. Il runtime fornisce timeout, retry policy, audit, segreti, quota, clock e logger; l’adapter non decide diritti o finalità di esposizione.

Implementazioni pianificabili: API commerciali autorizzate; feed XML/CSV/JSON via upload o endpoint autorizzato; affiliate network; catalogo API/feed di marketplace; merchant API/feed diretti; seller submission/manuale. Sono modalità di trasporto/provenienza, non fonti reali già collegate. Nessun endpoint o prodotto di test deve essere inventato e poi rappresentato come dato effettivo.

### Run, batch e righe

- `IngestionRun`: source, adapter/versione, avvio/fine, modalità (incrementale/full), mercati, cursor watermark, capability snapshot, conteggi, stato, idempotency key e trace ID.
- `IngestionRecord`: chiave fonte/record, run, payload reference/hash, timestamp fonte, timestamp ricezione, versione schema, normalizzazione, errori, risultato risoluzione, entità correlate e retention.
- `SourceEvent`: aggiornamenti/cancellazioni/ritiri ricevuti, con `effectiveAt` e sequenza/versione fonte, se disponibile.
- `DeadLetterRecord`: record non recuperabile con errore tipizzato, tentativi, prossima azione, stato di revisione e collegamento al payload autorizzato.

Payload grezzo è conservato in object storage se il contratto lo consente; database registra URI protetta, checksum e policy retention. Se la licenza vieta la conservazione, non conservarlo: salvare soltanto riferimenti/hashes consentiti e campi minimi necessari.

## Workflow

1. **Onboarding e review diritti.** Registrare fonte, owner, mercato, termini/API, data e autore della verifica, autorizzazioni separate e scadenze. Nessun run parte se le capability richieste non sono attive.
2. **Configurazione isolata.** Segreti fuori dal database di catalogo; riferimenti a secret manager e scope minimi. Separare sandbox e produzione, senza confondere dati di test con catalogo reale.
3. **Pianificazione/run.** Start con run idempotente, cursor/checkpoint, limiti per provider, quota e lock per evitare doppie importazioni concorrenti. Incrementali per default se supportati; full reconciliation solo quando autorizzata e necessaria.
4. **Acquisizione.** Validare autenticazione, schema, dimensione, cursor, provenienza e timestamp. Conservare risposta grezza in base al grant. Distinguere assenza del record, errore temporaneo, errore permanente e ritiro esplicito.
5. **Normalizzazione.** Mappare namespace di identificazione, brand/model/variant, categoria esterna, unità, lingua, mercato e timestamps. Usare mapping versionati e validazione contro il category schema. Il valore sorgente resta tracciabile; non indovinare valute, paesi o unità.
6. **Risoluzione prodotto.** Cercare prima gli identificatori forti con namespace/issuer appropriati. Poi MPN/brand, modello/variante e segnali descrittivi. Produrre candidati con motivazioni e confidence. Match certo secondo policy può collegare automaticamente; match ambiguo crea `ProductResolutionReview`. Nessuna fusione automatica basata sulla sola similarità del nome.
7. **Scrittura idempotente.** Upsert su `(sourceId, sourceExternalId)` o chiave deterministica documento/canale, con unique constraint e transazione. Salvare observation prima o insieme all’aggiornamento; replay dello stesso evento non crea duplicati né cambia il risultato già accettato. Sequenze vecchie non sovrascrivono dati più recenti.
8. **Consegna downstream.** Inviare `ProductRef`, category/attribute evidence e gli eventi commerciali al modulo D tramite contract versionato. B non promuove autonomamente un’osservazione a Offer `VERIFIED` o `AFFILIATE_ACTIVE`.
9. **Esito e audit.** Run espone conteggi acquired/normalized/resolved/reviewed/rejected/retired, durate, errori e watermark; log strutturati redatti da segreti. Mantiene audit degli interventi manuali.

## Risoluzione e revisione

Pipeline progressiva, non un deduplicatore binario:

1. Exact identifier: GTIN validato o namespace+issuer+value provider-scoped.
2. MPN con brand/issuer e segnali di variante compatibili.
3. Brand/model/variant e attributi deterministici, con regole dichiarate.
4. Somiglianza nome/descrizione come generazione di candidati, mai prova da sola.

Ogni esito contiene score/feature spiegabili, versione resolver, prove usate, candidati scartati e politica applicata. Stati: `AUTO_LINKED`, `REVIEW_REQUIRED`, `NO_MATCH`, `REJECTED`, `MERGE_APPROVED`. Revisore può confermare, creare entità separata o approvare merge; registrare chi, quando e ragione. Un merge mantiene alias degli ID precedenti, riferimenti alle offerte/osservazioni e audit reversibile. Modulo C consuma relazioni di identità e decide equivalenza per matching secondo il proprio scope.

## Errori, retry e dead letter

Classificare errori: auth/permission, quota/rate limit, timeout/network, server temporaneo, schema/parse, dato non valido, capability scaduta, collisione identità, errore interno. Retry solo temporanei e quota limit con backoff esponenziale, jitter e rispetto dell’eventuale `Retry-After`; limiti massimi e circuit breaker per fonte. Errori permanenti vanno a dead letter, non in loop. Revoca o scadenza capability interrompe l’acquisizione e blocca l’esposizione interessata. Retry manuale richiede autorizzazione valida e conserva trace/replay link. Evitare log di credenziali e PII.

## Freshness e dati stantii

Ogni osservazione conserva tempo evento provider e tempo acquisizione. Definire freshness per source/capability/field, non un TTL uguale per tutti. Gli stati interni possono essere `CURRENT`, `STALE`, `EXPIRED`, `WITHDRAWN`, `RIGHTS_BLOCKED`; non confonderli con `OfferStatus`. `validUntil` dichiarato dalla fonte prevale per il campo a cui si riferisce; in assenza, un policy TTL può declassare l’osservazione senza cancellare lo storico. Missing data in un feed incrementale non significa ritirato. Ritiro si registra soltanto su tombstone/evento esplicito o confronto completo autorizzato con esito positivo. Scaduti non sono presentati come attuali e la data osservata rimane visibile dove appropriato.

## Attribuzione URL e diritti

Conservare separati `sourceProductUrl`, `merchantLandingUrl`, `trackingUrl`/affiliate URL, URL di redirect/shortener se ammessi e timestamp di generazione/verifica. Registrare account/merchant grant, provider che ha creato il tracking, campaign/subID, mercato e termini d’uso. Non inventare parametri, non trasformare un URL in affiliate link senza approvazione specifica, non rimuovere parametri imposti dalla rete e non presentare tracking come endorsement. Per link non affiliato usare URL fonte/merchant autorizzato. La pubblicazione di immagine passa il rights gate e il modello media in `GLOBAL_PRODUCT_DATA_MODEL.md`; il grant conserva licenza/territorio/uso e attribution richiesta. Le fonti dei feed non sono prova automatica della titolarità dei contenuti.

## Indici e osservabilità

- Unique idempotency key per run e `(sourceId, sourceRecordId)` per record, con gestione di null e scope provider.
- `IngestionRun(sourceId, status, startedAt)`; `IngestionRecord(runId, outcome)`; `DeadLetterRecord(status, nextAttemptAt)`.
- `SourceCapabilityGrant(sourceId, capability, status, validUntil)` e indice di lookup per autorizzazione effettiva.
- `ProductResolutionReview(status, createdAt, score)` e lookup per identificatori/entità candidate.
- `ProductObservation(sourceId, sourceExternalId, observedAt)` e riferimenti a product/variant.
- In PostgreSQL, JSONB per payload normalizzati/documentati, non come unica memoria dei campi ricercati. GIN e indici di espressione si aggiungono in base alle query misurate. Prisma supporta campi `Json` e filtri JSON per i connettori documentati, ma alcune operazioni e query richiedono attenzione ai limiti del client [1]; PostgreSQL documenta l’indicizzazione GIN JSONB e il compromesso tra operator classes [2].

Metriche operative: success rate per step/provider, lag da watermark, record in review/dead letter, errori per classe, grant prossimi a scadenza, età dell’ultima osservazione per capability e rate di match/rifiuto. I numeri descrivono esecuzioni reali, non dati di catalogo.

## Dipendenze e confini

- **A — Infra & Identity:** PostgreSQL, secret storage, job execution, object storage, access control, audit, backup e rate limiting condiviso.
- **B — Product Data Model:** contratto Product/Variant/Identifier/Taxonomy/Attribute/Media e revision workflow.
- **D — Seller & Offer:** Seller, merchant account, Offer, importazione prezzo/stock, currency minor-unit, spedizione, mercati serviti e semantica degli stati commerciali.
- **C — Demand & Matching:** usa identità/proprietà canoniche, senza dipendere da adapter provider-specific.
- **E — Social:** usa solo contenuti e media esposti dal rights gate.
- **F — AI:** può assistere estrazione e candidate ranking, ma deve lasciare provenance, confidence e approvazione umana nei casi ambigui.

La prima integrazione produttiva dipende da account e termini verificati. I contratti, fake adapter isolati per test e procedura di onboarding possono essere sviluppati prima; nessuna credenziale/API a pagamento va attivata senza autorizzazione.

## Test richiesti

- Contract test comune per ogni adapter: config invalida, timeout, pagina/cursor, duplicati, delta, omissioni, tombstone e schema inatteso.
- Test autorizzazione negata per ogni capability mancante/scaduta, inclusi casi distinti: catalog read, image use, price display, affiliate link e mercato.
- Idempotenza su replay, eventi fuori ordine, concorrenza run e ripresa da checkpoint.
- Normalizzazione per valuta/unità/mercato/lingua, valori null e identificatori malformati; niente default silenziosi.
- Resolver: exact match, namespace mismatch, MPN omonimo, GTIN conflittuale, varianti diverse, similarità alta ma ambigua, revisione/merge e audit.
- Retry: transient vs permanent, backoff, quota, circuit breaker e dead letter senza infinite retry.
- Freshness: TTL specifico, validUntil fonte, ritiro esplicito, full feed incompleto, feed incrementale con record mancante.
- Attribution: link originario conservato, URL affiliate generato solo con grant merchant/account attivo e parametri tracciati; immagine bloccata se manca diritto.
- Integrazione con PostgreSQL per unique constraints, transazioni, concorrenza, query JSON e indici; SQLite test limitati non sostituiscono quelli di destinazione.
- Nessun catalogo fittizio in test integrati esterni; fixture sintetiche marcate come tali e non esposte come esempi reali.

## Definition of Done

- Registry e schema capability distinguono accesso dati, pubblicazione, immagini, prezzi, mercati e affiliazione.
- Contratto adapter documenta config, cursori, idempotenza, output normalizzato e gestione errori; almeno un adapter di test locale usa fixture sintetiche dichiarate, senza fingere provider attivo.
- Ogni record importato conserva fonte e timestamps, payload/reference secondo autorizzazione, versione schema e outcome.
- Resolver è progressivo, spiegabile, idempotente e inoltra candidati ambigui a review; merge è auditabile.
- Retry/dead letter, revoche, ritiri e stale/expiry hanno stati e test specifici.
- I link affiliati sono creati solo con grant verificato e URL attribuiti; immagini non autorizzate restano non esposte.
- Contratti Product/Offer concordati con D e capability/runtime con A; nessuna sovrapposizione con matching C o AI F.
- Nessun provider è dichiarato attivo senza onboarding reale, approvazione e test del contratto; l’assenza di fonti resta uno stato valido.

## Riferimenti

[1]: https://www.prisma.io/docs/orm/v7/prisma-client/special-fields-and-types/working-with-json-fields "Prisma working with JSON fields" (consultato il 31 dicembre 2026).
[2]: https://www.postgresql.org/docs/current/datatype-json.html "PostgreSQL JSON Types" (consultato il 31 dicembre 2026).
