# Audit dipendenze — 31 dicembre 2026

## Esito
Audit iniziale: 7 pacchetti/advisory aggregati da npm, 1 moderate e 6 high. Audit finale (`npm audit` e `npm audit --omit=dev`): **0 vulnerabilità** (0 info/low/moderate/high/critical). L’audit viene ripetuto in CI? No: la CI esegue install, Prisma, typecheck, test e build; una fase audit dedicata resta miglioramento opzionale.

## Elementi iniziali e correzioni

| Pacchetto | Catena e severità iniziale | Impatto | Correzione/versione | Compatibilità/verifica |
|---|---|---|---|---|
| `next` 15.5.31 | Diretto, moderate nel grafo npm perché dipendeva da PostCSS vulnerabile | Usato in produzione; rischio legato alle trasformazioni CSS/source map durante build/dev, non a richieste applicative normali | Next 15.5.31 mantenuto; override PostCSS `8.5.35`. Fix alternativo npm: Next `16.5.3` (major) | PostCSS 8.x è compatibile col range Next (`^8.4.31`); build production passata. Evitato Next 16 major richiesto dall’audit automatico. |
| `postcss` 8.4.31 | Transitivo tramite Next, high (advisory su XSS stringifier/path traversal/source-map) | Superficie di build/developer tool; vulnerabilità in pipeline di elaborazione CSS | Override npm a `8.5.35` (oltre le soglie corrette `>8.5.22`) | Patch/minor nella stessa major; build Next verificata. |
| `zod` 3.25.76 | Diretto, high per denial-of-service/memory exhaustion su collezioni vincolate | Validazione dati dell’API di produzione | Upgrade a `4.6.7` | Major: provati e verificati `safeParse`, errori, API, typecheck, nove test e build. |
| `prisma` 6.19.3 | Diretto nel package tree (CLI/dev tooling), high tramite `@prisma/config` | CLI/config usati per schema, generate e migrazioni; evitare input di config/schema non fidati. Nessun dato utente è fuso da questa utility nel percorso API runtime | Versione Prisma 6 mantenuta; override transitivi sotto riportati. Fix npm suggerito: Prisma `7.10.1` (major) | Evitati Prisma 7 e i relativi cambi di configurazione/stack. `prisma validate` e `generate` eseguiti con gli override. |
| `@prisma/config` 6.19.3 | Transitivo tramite Prisma, high | Caricamento/configurazione Prisma in fase di build/dev | La release config della linea Prisma `7.10.1` usa `deepmerge-ts` 8.0.2, ma richiederebbe il major upgrade dell’ORM; per Prisma 6 sono applicati override verificati a `deepmerge-ts` e `effect` | La linea Prisma 6 non aveva un backport del pacchetto config corretto al momento dell’audit. Gli override sono espliciti e testati. |
| `deepmerge-ts` 7.1.5 | Transitivo esatto in Prisma config, high (stack exhaustion con grafi ricorsivi) | Call site nel merger di configurazione Prisma; non è una query dell’app. Un `prisma.config.ts` non fidato è già codice eseguito localmente | Override a `8.0.3` | Major dell’utility: v8 modifica semantica Map e mutazione di `deepmergeInto`. Discussione upstream Prisma identifica l’uso del solo export `deepmerge` al call-site c12 e non prevede cambio API per Prisma; validazione/generazione Prisma e build passate. Rivalutare/rimuovere override quando Prisma 6 lo aggiornerà nativamente. |
| `effect` 3.21.0 | Transitivo esatto in Prisma config, high per ReDoS di `Schema.TemplateLiteral` | Toolchain config; nessun handler Effect nel prodotto | Override a `3.22.1` | Rimane major 3, fix successivo alla versione vulnerabile; toolchain Prisma e build verificate. |

## Analisi e fonti
- `npm audit` iniziale offriva Next 16.5.3 e Zod 4.6.7 come fix automatici, entrambi major. Next 16 è stato evitato: l’override compatibile PostCSS ha eliminato il finding senza cambiare framework. Per Prisma il fix automatico era la linea 7.10.1; si è mantenuta la linea 6 con override mirati, sottoposti alla pipeline completa.
- Il passaggio Zod 3→4 è stato scelto dopo verifica del piccolo perimetro di uso (`z.object`, `z.enum`, `safeParse`, `issues`, `flatten`) e test/build completi.
- Prisma upstream: [issue #30052 — bump deepmerge-ts a 8+](https://github.com/prisma/orm/issues/30052), risolta upstream a livello più recente; le note discutono il call-site e le differenze v8. La scelta locale mantiene Prisma 6 e applica override limitati, non un aggiornamento forzato del framework ORM.
- Advisory: [PostCSS](https://github.com/advisories/GHSA-r28c-9q8g-f849), [Zod](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5), [deepmerge-ts](https://github.com/advisories/GHSA-ggr8-5vv4-36mx), [Effect](https://github.com/advisories/GHSA-7589-6fvf-x4pw).

## Riproduzione
```bash
npm ci
npm audit
npm audit --omit=dev
```

Un audit a zero dipendenze vulnerabili non sostituisce gli aggiornamenti regolari o la revisione di lockfile/PR.
