# Modulo F — AI Intelligence & Analytics

## Decisione architetturale

Progettare ora un livello AI sostituibile e attivarlo solo dopo aver validato dati, privacy e valore del flusso concierge. L’MVP non collega provider AI, cataloghi, motori di ricerca, vector DB o analytics. Il modulo resta nel monolite Next.js/Prisma; nessuna dipendenza esterna è necessaria per le prime funzioni deterministic-first.

Il sistema usa tre classi separate:

- **Deterministico:** validazione, regole di compatibilità, calcolo prezzi e valute, ordinamento esplicito, limiti geografici e scadenze. Fonte di verità per stati, condizioni, offerte e numeri.
- **AI:** interpretazione, estrazione probabilistica, classificazione suggerita, semantica e generazione linguistica. Produce output tipizzati con provenienza e confidenza; non scrive fatti commerciali o stati senza verifica.
- **Automazione:** job pianificati o trigger che orchestrano adapter, ricalcoli, notifiche e review. Una automazione invoca AI come dipendenza esplicita, non è di per sé AI.

## Confini e responsabilità

F consuma Demand e i dati canonicali di B–D; non possiede il catalogo, l’offerta, il flusso sociale o la policy di autenticazione globale di A/E. F pubblica proposte o derivati versionati a servizi interni. C mantiene la decisione di matching e le regole di aggregazione della domanda. D mantiene prezzo, disponibilità e conferma del venditore. E mostra assistenza e raccomandazioni rispettando le preferenze utente.

Nessun servizio AI può inventare prodotti, prezzi, sconti, venditori, disponibilità o conferme collettive. Ogni affermazione fattuale dell’assistente deve riferirsi a record presenti e freschi, o essere marcata come non verificata.

## Contratti provider-agnostic

Definire interfacce TypeScript interne, versionate, senza esportare SDK dei vendor nei route handler:

```ts
type TaskContext = {
  tenantId?: string; userId?: string; market: string; locale: string;
  purpose: string; consent: { aiProcessing: boolean; personalization: boolean };
  dataClass: "public" | "user_content" | "sensitive";
  deadlineMs?: number; maxCostUsd?: number;
};
type TaskResult<T> = {
  value: T; provider: string; model: string; promptVersion: string;
  schemaVersion: string; latencyMs: number; usage?: TokenUsage;
  confidence?: number; warnings: string[];
};
interface TextGenerationProvider { generate<T>(request: GenerateRequest<T>): Promise<TaskResult<T>> }
interface EmbeddingProvider { embed(request: EmbedRequest): Promise<EmbeddingResult> }
interface StructuredExtractionProvider { extract<T>(request: ExtractRequest<T>): Promise<TaskResult<T>> }
interface SemanticIndex { upsert(items: IndexItem[]): Promise<void>; query(request: SemanticQuery): Promise<SemanticHit[]> }
interface IntelligenceTasks {
  parseDemand(input: DemandInput, ctx: TaskContext): Promise<ParsedDemand>;
  extractAttributes(input: ContentInput, ctx: TaskContext): Promise<AttributeProposal[]>;
  classify(input: ContentInput, taxonomyVersion: string, ctx: TaskContext): Promise<ClassProposal[]>;
  retrieve(input: SemanticQueryInput, ctx: TaskContext): Promise<SemanticHit[]>;
  match(input: MatchInput, ctx: TaskContext): Promise<MatchProposal[]>;
  recommend(input: RecommendationInput, ctx: TaskContext): Promise<Recommendation[]>;
  compareOffers(input: OfferComparisonInput, ctx: TaskContext): Promise<OfferComparison>;
  assist(input: AssistantInput, ctx: TaskContext): Promise<GroundedAnswer>;
  analyzeMarket(input: MarketAnalysisInput, ctx: TaskContext): Promise<MarketInsight[]>;
}
```

Le interfacce concrete vanno implementate quando inizia lo sviluppo; questo documento non introduce codice. Tutte le richieste hanno schema JSON validato lato server, dimensioni massime, timeout, idempotency key dove utile, controllo autorizzazioni e risultato esplicito di fallback. Le capacità richieste sono dichiarate (`structured_output`, lingua, embeddings, tool use, regione, streaming) e validate contro un registro di capability del provider. Se un provider non soddisfa vincoli, il router ne seleziona un altro o usa fallback.

### Adapter iniziali

1. `DeterministicProvider`: regole e baseline locali senza costo API; funziona anche offline.
2. `HostedModelProvider`: adapter opzionale per un fornitore conforme, implementabile senza dipendenza dall’SDK nel dominio. Nessun provider è scelto o collegato ora.
3. `EmbeddingProvider` e `SemanticIndex`: interfacce distinte. In prima fase usare ricerca testuale/attributi già nell’app; non introdurre vector DB prima che un benchmark provi il vantaggio.
4. `MarketDataSource`: input autorizzati, con fonte e licenza. L’AI non naviga o raccoglie dati autonomamente; ricerca web e cataloghi richiedono un adapter, diritti, budget e limiti separati.

Non assumere che un singolo API compatibile equivalga a portabilità completa. Tenere i parametri specifici in adapter; mappare gli errori a categorie comuni; testare almeno mock e fallback.

## Funzioni e livelli di rischio

| Funzione | Fonte primaria | AI ammessa | Fallback deterministico | Controllo |
|---|---|---|---|---|
| Parsing Demand in campi | testo inviato + schema | suggerire campi, locale e unità | schema manuale, estrazione regex/unità | utente conferma prima di pubblicare |
| Estrazione attributi | record/scheda con provenienza | proporre attributi con span/evidenza | mapping schema/categoria | review per campi essenziali |
| Classificazione | tassonomia versionata | ordinare classi candidate | selezione utente o categoria esistente | soglia; “non classificato” valido |
| Ricerca semantica | demand e dati autorizzati | embeddings e reranking | testo, filtri, token matching | filtri hard prima del ranking |
| Matching | vincoli domanda e offer | similarità come segnale ausiliario | stadi C: identità, variante, equivalenza, bisogno | non aggregare incompatibili; review in casi incerti |
| Raccomandazioni | preferenze consentite e dati reali | ranking/personalizzazione opt-in | ranking per regole trasparenti | spiegazione e opt-out |
| Comparazione offerte | snapshot Offer D | spiegare differenze | calcoli deterministici di totale, valuta, spedizione e freschezza | mostra timestamp e fonte; nessun prezzo generato |
| Assistente acquisto | retrieval da record autorizzati | risposta in linguaggio naturale con citazioni interne | risultati di ricerca + template | grounding, rifiuto quando dati insufficienti |
| Market intelligence | Demand aggregate e fonti autorizzate | sintesi di pattern e ipotesi | aggregazioni SQL e soglie | solo aggregati, minimizzazione, review umana |
| Strumenti seller | dati del solo seller autorizzato | riassunti e suggerimenti | dashboard SQL | access control tenant, niente dati cross-seller |

Per i ranking che impattano visibilità commerciale, registrare i feature group e la ragione comprensibile. Un punteggio semantico non sostituisce condizioni rigide di paese, prezzo, quantità, spedizione o equivalenza.

## Routing, budget e regioni

Il router sceglie l’adapter in base a task, locale, schema, latenza richiesta, limite massimo di spesa, classe dati, consenso, capacità e regione. Configurazione versionata e allowlist esplicita; provider spento per default. Ogni tenant/ambiente può imporre provider e regione consentiti. Non inviare dati a un endpoint se residenza, retention, subprocessori o termini non sono stati approvati.

Impostare limiti per singola richiesta, utente/tenant e periodo; circuit breaker e rate limit; cache solo per contenuti eleggibili e con TTL/privacy definiti; deduplicare batch e richieste; usare modelli leggeri per classificazione/estrazione e modelli più capaci solo se un test giustifica il costo. Le funzioni non interattive possono essere batch solo se il provider supporta tale modalità e il ritardo è accettabile. Le tariffe cambiano: leggere il listino ufficiale in fase di procurement e mantenere il costo unitario in configurazione, non nel codice.

## Dati, consenso e sicurezza

- Prima di inviare testo utente a un provider, verificare informativa e base/consenso applicabile al caso; personalizzazione e trattamento AI sono preferenze distinguibili. Se manca consenso o autorizzazione, usare il percorso deterministico o chiedere una scelta.
- Minimizzare il payload: escludere account, email, IP, dati di pagamento e campi liberi non necessari. Pseudonimizzare identificativi e redigere log e prompt.
- La classe `sensitive` è negata al provider esterno salvo valutazione e autorizzazione dedicate. Nessuna chiave nel client o repository; secrets solo lato server e secret manager quando esisterà.
- Trattare prompt e output come input non fidati: schema/validazione, difesa da prompt injection, nessun tool execution implicito, escaping di UI, access control su retrieval.
- Applicare retention e cancellazione ai log, cache, embeddings e dataset di valutazione; cancellazione utente deve propagarsi alle copie derivate secondo policy.
- L’indice semantico è dato derivato: conserva ID fonte, tenant/ACL, modello, versione embedding e timestamp; filtra autorizzazioni prima di restituire hit. Ricostruibile dal dato canonico.
- L’AI non decide moderazione finale, identità, eleggibilità finanziaria, conferma ordine o pubblicazione di affermazioni commerciali.

## Prompt, versioni ed evaluation

Ogni task ha `taskId`, versione prompt/template, schema input/output, versione tassonomia/regole, adapter/modello, locale e fallback. Modifiche prompt sono revisionabili; nessun prompt include secrets. Salvo audit: ID richiesta e record sorgente, timestamp, versione, provider/model, esito, costo misurato/estimato, latenza, fallback, reviewer e correzioni. Non conservare testo integrale per default; retention e accesso sono limitati.

Prima del rollout costruire golden set sintetico e poi esempi reali minimizzati/consentiti, con casi multilingua e categorie ampie. Metriche: exact-match su campi obbligatori, precision/recall delle proposte, tasso di astensione, falsi match per livello, correttezza dei calcoli (che devono essere deterministici), groundedness e citazioni, latenza, costo per task, errori per lingua/mercato e differenze tra gruppi pertinenti. Versionare il dataset e i risultati. A ogni modifica eseguire regressione offline; canary limitato e comparazione shadow prima di cambiare default. Soglie sono specifiche per task e vanno fissate dal product owner prima del rilascio, non inventate qui.

Human review obbligatoria per: nuovi attributi essenziali, equivalenze e alternative incerte, dati di mercato esterni, contenuti di seller insight che possono rivelare domanda, violazioni/abusi e risposte non grounded. Registrare override e motivo; trasformarli in esempi di test dopo minimizzazione.

## Analisi e audit

Separare eventi di prodotto da telemetria AI e da audit di sicurezza. Eventi analytics minimizzati e pseudonimizzati; consenso/opt-out dove richiesto; niente tracking di testo libero per default. Attribuire metriche al dato database reale. Misurare copertura e qualità, non contatori fittizi.

Campi minimi dell’AI ledger: `taskId`, `requestId`, `tenantId` pseudonimo, `purpose`, `provider`, `model`, `region`, `promptVersion`, `schemaVersion`, `input/output token counts` se disponibili, costo, latency, status, fallback, consent state, source record IDs, review status. Il ledger non archivia prompt o PII in chiaro.

## Stato attuale, riuso e lavoro richiesto

**Stato:** nessun provider AI, search/vector DB, analytics o catalogo collegato. L’MVP Next.js/Prisma/SQLite ha API e validazione server-side, ricerca testuale/filtro e dati Demand persistiti. `ARCHITECTURE.md` già prevede interfacce AI future; `PROJECT_MASTER.md` posticipa l’AI finché non esistono dati reali. Rispettare questa scelta.

**Riuso:** schema Zod/API e ricerca esistente per fallback; Demand come segnale di intent; regole di provenienza e freshness definite in `PRODUCT_SOURCING.md`; roadmap PostgreSQL/Auth in `BETA_READINESS.md`. SQLite resta solo sviluppo, non analytics condivisa o deployment multi-istanza.

**Implementazione richiesta:** dopo auth/ownership e policy privacy di A, definire DTO e contratti interni; separare servizio dominio, router e adapter; registrare configurazione budget/regioni; introdurre audit/metrics minimizzati; avviare solo task selezionati dietro feature flag. Vector DB, provider commerciali e analytics hosted richiedono decisioni successive basate su benchmark, terms e costi.

**Dipendenze:** A per Postgres, Auth, ownership, secrets, privacy e rate limit; B/D per schemi canonicali e provenienza; C per criteri e livelli di matching; E per opt-in personalizzazione/UI. Nessuna credenziale è richiesta per definire mock e test.

**Test:** unit test fallback/offline e validazione schemi; contract test adapter con mock; test timeout, retry idempotente, quota, circuit breaker e routing regionale; test privacy/consenso/ACL e cancellazione derivati; test prompt-injection e dati non grounded; valutazione multilingua e regressione per ogni versione; calcoli confronto offerte verificati solo con funzioni deterministiche; test che API fallisca in modo sicuro senza provider.

**Definition of Done:** ogni capacità esposta ha contratto tipizzato, deterministico baseline e stato provider esplicito; nessuna chiave o servizio esterno attivo senza approvazione; consensi, regione, budget e logging sono testati; output non verificato non modifica Offer o stato Demand; qualità e soglie sono approvate per task; review e rollback documentati; tutti i test passano e la documentazione è aggiornata.

## References

[1]: https://developers.openai.com/api/docs/pricing "OpenAI API pricing"
[2]: https://platform.claude.com/docs/en/about-claude/pricing "Anthropic Claude API pricing"
[3]: https://aistudio.google.com/docs/pricing "Google Gemini Developer API pricing"
[4]: https://supabase.com/pricing "Supabase pricing"
[5]: https://supabase.com/docs/guides/auth/rate-limits "Supabase Auth rate limits"
