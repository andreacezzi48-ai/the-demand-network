# Global matching architecture

## Decisione

Il matching valuta richieste e prodotti/offerte in passaggi progressivi e spiegabili. Prima applica vincoli duri di mercato, consegna, valuta, quantità e prezzo; solo le coppie ammissibili ricevono uno score. Il sistema non aggrega per sola categoria e non dichiara domanda commerciale verificata sulla base di viste, impression o click.

Il matching produce candidati e motivazioni, non un ordine, una disponibilità garantita o un’offerta. Identità prodotto, tassonomia, attributi, logistica e fatti commerciali appartengono ai contratti dei moduli B e D.

## Stato attuale e riuso

Non esiste matching implementato. L’API v0 raccoglie e cerca Demand per testo/categoria. Lo schema Prisma conserva `DemandStatus` (`OPEN`, `MATCHING`, `CLOSED`), una categoria stringa, importo budget intero con EUR predefinito, quantità, paese e urgenza. Sono presenti modelli iniziali `Product`, `Source` e `Offer`, ma non un processo di matching o un contratto di attendibilità sufficiente per inferire equivalenza o copertura globale. I 9 test Vitest esistenti sono baseline.

Riutilizzare Demand, le API e gli stati per l’orchestrazione. Non usare il filtro categoria come algoritmo di matching e non trattare record Offer incompleti/scaduti come prova di disponibilità. A fornisce auth, privacy e database di produzione; B fornisce identità, tassonomie e attributi; D fornisce offerte con prezzo, valuta, destinazione, estoque/disponibilità e validity; E fornisce segnali social con etichette distinte; F può fornire parsing o rappresentazioni semantiche, mai decisioni commerciali autonome.

## Unità di input e output

Input `Demand` è l’intento canonico descritto in `UNIVERSAL_DEMAND_ENGINE.md`. Input candidato può essere un Product oppure un Offer associato a Product. La distinzione va mantenuta: un prodotto può essere semanticamente pertinente senza che esista un’offerta servibile.

Ogni risultato contiene almeno `demandId`, `candidateRef` tipizzato (`PRODUCT` o `OFFER`), `stage`, `eligibility`, `score` nullable, `confidence`, `reasons[]`, `evidenceRefs[]`, `evaluatedAt`, versione della regola e, se applicabile, scadenza dell’evidenza. `eligibility` assume `ELIGIBLE`, `INELIGIBLE`, `UNKNOWN`; un vincolo ignoto non viene convertito in esito positivo. `confidence` esprime quanto è sostenuta la classificazione semantica/prodotto, non la probabilità di acquisto o la certezza di fornitura.

I reason code sono stabili e localizzabili, per esempio `EXACT_IDENTIFIER`, `VARIANT_COMPATIBLE`, `REQUIRED_ATTRIBUTE_MISMATCH`, `COUNTRY_NOT_SERVED`, `DELIVERY_UNCONFIRMED`, `CURRENCY_MISMATCH`, `PRICE_ABOVE_MAX`, `QUANTITY_BELOW_MIN`, `PREFERRED_ATTRIBUTE_MATCH`. Il payload espone valori e riferimenti verificabili in modo sicuro. Non includere indirizzi privati né dati personali nei motivi pubblici.

## Pipeline progressiva

Eseguire le fasi nell’ordine seguente. Una fase successiva amplia la ricerca solo se l’intento lo consente e la fase precedente non produce un candidato adeguato. Conservare il livello più specifico raggiunto. In un caso ambiguo, astenersi o chiedere chiarimenti invece di promuovere automaticamente a fase più permissiva.

1. **Identità esatta prodotto:** confronto tra identificatori qualificati esatti (ID catalogo B o codici normalizzati con namespace). Non basta uguaglianza del titolo. Identità prodotto non certifica la validità dell’offerta.
2. **Variante compatibile:** stesso prodotto/famiglia secondo le relazioni di B, con verifica degli attributi di variante richiesti (taglia, capacità, colore, compatibilità o attributi specifici di schema). Escludere mismatch su un requisito essenziale. “Compatibile” deve essere sostenuto da relazione o attributi affidabili, non da somiglianza del nome.
3. **Prodotto equivalente:** risoluzione equivalente fornita da B oppure confronto deterministico su identificatori e attributi essenziali; le preferenze determinano graduatoria. Applicabile solo in base al tipo d’intento e al consenso sostituzione.
4. **Soluzione alternativa:** mappatura tra bisogno/risultato atteso e caratteristiche funzionali, se l’intento è `NEED` o `OPEN_SOLUTION` e la sostituzione è accettata. Per ogni candidato esporre quale bisogno o requisito soddisfa e quale rimane incerto. Questa fase non promuove automaticamente un prodotto alternativo a equivalente.

`CATEGORY` e `FEATURE_SET` sono segnali di recupero candidati, non sufficienti per accettare una corrispondenza. L’appartenenza alla stessa categoria può essere condizione di ricerca o un attributo ponderato, mai l’unica evidenza per match o cluster.

## Vincoli duri e score

Applicare i vincoli separatamente dallo score. L’esito hard constraint decide se il candidato può essere mostrato come servibile. Lo score ordina i candidati già ammissibili e non può sovrascrivere una violazione.

| Vincolo | Regola |
|---|---|
| Mercato/destinazione | L’offerta dichiara destinazione coperta e il dato è corrente. Paese/area non coperti: `INELIGIBLE`; copertura ignota: `UNKNOWN`. Nessuna whitelist globale fissata nel codice. |
| Consegna | Requisiti dichiarati (indirizzo/area, tempi o modalità) sono soddisfatti da dati D/logistici. Se la promessa non è disponibile, non dedurla dalla sola presenza dell’offerta. |
| Valuta | Confrontare importi soltanto nella stessa valuta richiesta. Conversione è ammessa solo con fonte, timestamp e regola FX espliciti; in v1 assente, quindi mismatch/ignota non è ammissibile per il confronto di prezzo. |
| Quantità | Disponibilità e quantità minima dell’offerta soddisfano quantità e soglia minima accettabile. Un gruppo può soddisfare condizioni aggregate solo se il venditore le ha dichiarate e il modello E registra partecipanti idonei. |
| Prezzo | Prezzo osservato, data e validità sono presenti; applicare `maxUnit` o `maxTotal` alla stessa base e quantità. Includere la spedizione se il limite utente è all-in; se non è noto, esito `UNKNOWN`. Non sommare/convertire con assunzioni. |
| Requisiti | Tutti gli attributi `REQUIRED` sono verificati e compatibili. Attributo essenziale sconosciuto porta a `UNKNOWN`, non a match pieno. |
| Consenso | Un sostituto è escluso se l’utente non ha accettato quel livello o ha escluso quel riferimento. |

Solo dopo l’eleggibilità calcolare uno score deterministico versionato: evidenza di identità/fase, copertura degli attributi richiesti noti, preferenze soddisfatte, distanza dai limiti prezzo e pertinenza testuale possono contribuire. Definire pesi e normalizzazione in una configurazione versionata e testata, non incorporarli in dati ad hoc. Non mostrare score come probabilità. Se serve una soglia, parametrizzarla per fase e calibrare con dati di esito etichettati; in assenza di tali dati, mostrare motivi e livello di evidenza senza claims probabilistici.

## Confidenza e spiegabilità

La confidenza semantica considera provenienza e qualità dell’evidenza: identificatore esatto, relazione prodotto validata da B, attributi strutturati, testo non verificato. La specifica v1 può usare livelli espliciti (`HIGH`, `MEDIUM`, `LOW`, `INSUFFICIENT`) con regole pubblicate invece di percentuali senza calibrazione. Separare sempre:

- confidenza che il candidato corrisponda all’intento;
- idoneità commerciale dell’offerta al momento della valutazione;
- interesse/partecipazione degli utenti;
- domanda transazionale verificata, che richiede evidenza aggiuntiva prevista da prodotto e policy.

Un risultato include motivi positivi e limiti: requisito soddisfatto, attributo mancante, vincolo sconosciuto, offerta scaduta. La spiegazione deve essere riproducibile dalla versione della regola e dai riferimenti evidenza.

## Matching cross-market e currency

Consentire cluster tra mercati diversi solo quando le condizioni sono compatibili o esplicitamente normalizzabili. Un cluster può condividere un bisogno semantico globale, ma l’offerta/risposta va segmentata per destinazione, valuta, logistica, prezzo e quantità. Non fondere in un unico totale servibile partecipanti in mercati senza copertura dimostrata. Non convertire prezzi sulla sola base del codice paese o di una valuta predefinita.

## Clustering dinamico della domanda

Cluster rappresenta richieste compatibili, non un prodotto o un’offerta. La versione iniziale è un grafo di compatibilità: nodi Demand attive; arco con livello di relazione, vincoli compatibili, evidence refs, motivi, versione regole e timestamp. La formazione usa intent type, identificatori/tassonomia di B, requisiti e sostituzione dichiarata. Categoria condivisa da sola non crea archi.

Aggiornare il grafo su creazione/modifica/chiusura di Demand, cambi di consenso, mutazione degli attributi rilevanti, scadenza offerta se l’arco dipende da offerta, oppure modifica delle regole. Iniziare con recompute incrementale per Demand coinvolte; eseguire riconciliazione batch per correggere archi obsoleti. Cluster ID può cambiare quando componenti si fondono o si dividono; mantenere history e alias/supersedes, non promettere identificatore permanente.

Per ogni cluster conservare:

- componenti e relazioni di compatibilità con relativo livello;
- numero di partecipanti distinti, numero di richieste e quantità aggregata separati;
- quantità aggregata normalizzata soltanto quando unità e significato sono compatibili;
- mercati/destinazioni e valuta segmentati;
- condizioni comuni, condizioni discordanti e vincoli non verificati;
- stato derivato (candidato, compatibile, stale, dissolto), regola/versione e storico delle variazioni;
- confidenza qualitativa e provenienza dei segnali.

Una richiesta non equivale automaticamente a un partecipante verificato. Conteggiare un partecipante per soggetto/consenso secondo policy A/E; deduplicazione, ownership e opt-in vanno stabiliti da A/E. Visualizzazioni, impression, bookmark e click vanno riportati come engagement separato. Non influiscono su domanda confermata né su quantità collettiva. Per indicare domanda commerciale verificata servono evidenze esplicite (ad esempio partecipazione autenticata con impegno qualificato secondo policy di prodotto, e condizioni/offerta confermate dal venditore tramite D); la definizione esatta e gli eventuali vincoli normativi sono fuori da C.

## API/servizi e ciclo operativo

Esporre internamente un servizio puro di valutazione (`evaluateDemandAgainstCandidate`) e un servizio di compatibilità (`compareDemands`). Persistenza e API pubbliche si aggiungono dopo accordo sui contratti B/D. Possibili endpoint additivi: consultazione candidati per Demand e cluster compatibili; mai cambiare la risposta v0 implicita senza negoziare versionamento.

Valutazioni riproducibili registrano versione algoritmo, snapshot/riferimenti ai fatti usati, istante e motivi. Ricalcolare quando fatti cambiano o scadono; rendere stale i risultati la cui offerta/evidenza non è più valida. Evitare scansione completa a ogni GET: indicizzare identificatori, tassonomia e attributi secondo storage scelto; il piano query e la ricerca semantica sono dipendenze B/F.

## Migrazione e priorità

Fase 0: nessun matching in produzione; tenere gli stati v0 e documentare semantica. Fase 1: introdurre intent canonico e parser deterministico, mantenendo adapter v0 secondo `UNIVERSAL_DEMAND_ENGINE.md`. Fase 2: matching read-only su fixture affidabili, con output spiegabile senza mostrarlo agli utenti. Fase 3: collegare identità prodotto B e dati offerta D con freshness e coverage; feature flag e mercati limitati dalla copertura dati reale, non da limiti architetturali. Fase 4: cluster di richieste compatibili e history; partecipazione autentica solo quando A/E è pronto. Non attivare scraping, conversione valutaria o provider AI a pagamento come prerequisiti.

## Test

Unitari per ogni fase e vincolo, operatori/requisiti, scoring stabile, motivi, versionamento regole e confidence. Integrazione con adapter B/D e contratti finti marcati, distinguendo fixture da dati live. Test cluster per fusione/divisione, ricomputo incrementale, stale e segmentazione cross-country/currency. API test per nessuna regressione v0 e accesso agli output soltanto dietro policy di A.

Casi avversariali obbligatori:

- stesso titolo e categoria ma modelli/varianti incompatibili;
- GTIN identico con condizione di mercato o variante non compatibile;
- equivalente plausibile ma sostituzione rifiutata o riferimento escluso;
- alternativa utile per `NEED` ma non accettata da `EXACT_PRODUCT`;
- requisito essenziale mancante o contraddittorio, testo semanticamente simile;
- paese servito senza consegna all’area richiesta, oppure copertura non dichiarata;
- stessa cifra nominale in valute diverse, tasso FX assente/obsoleto;
- prezzo unitario sotto il tetto ma totale (o spedizione inclusa) sopra;
- quantità richiesta oltre stock o quantità minima venditore;
- dati offerta scaduti, prezzo nullo, availability sconosciuta;
- migliaia di viste/click ma zero partecipanti idonei;
- cluster con esigenze simili ma condizioni di prezzo o destinazione incompatibili;
- cambiamento di una richiesta che deve scindere cluster e aggiornare storico senza contatori fantasma.

## Definition of Done

Il matching è pronto per una beta read-only quando pipeline e vincoli sono deterministici e versionati; nessuno score può aggirare vincoli; ogni risultato espone fase, motivi, confidenza qualitativa, timestamp e provenienza; candidate Product e Offer sono distinti; nessun aggregato si basa sulla sola categoria o engagement; cluster dinamici registrano partecipanti, quantità e storico separati; dati cross-market sono segmentati; fixture e casi avversariali sono coperti; API v0 non cambia; l’integrazione reale attende contratti e qualità dati B/D e i controlli A/E.

## Riferimenti

- `PROJECT_MASTER.md` — Demand come intenzione, separazione delle offerte e criteri di verità.
- `API_CONTRACT.md` — semantica API v0.
- `MVP_REVIEW.md` — matching assente e limiti dell’MVP.
- `prisma/schema.prisma` — modelli e stati correnti.
- `lib/demand.ts` — vincoli di validazione correnti.
- Requisiti globali di progetto, riflessi nell’architettura integrata e nei documenti di modulo.
