# The Demand Network

Piattaforma commerce-first che parte dalla domanda: gli utenti dichiarano cosa desiderano, budget e condizioni; le richieste possono diventare segnali aggregati per commercianti e community. La beta non promette offerte o sconti non verificati.

## Avvio locale

Richiede Node.js 20+. Copia `.env.example` in `.env`, installa le dipendenze e inizializza SQLite:

```bash
npm install
npx prisma generate
npx prisma db push
npm run dev
```

Apri `http://localhost:3000`. Pubblica una Demand Card dal modulo: viene salvata nel database e appare nel feed. L'API v0 è descritta in [`API_CONTRACT.md`](API_CONTRACT.md).

Verifiche locali: `npm test`, `npm run typecheck` e `npm run build`. GitHub Actions esegue gli stessi controlli, oltre a validazione e generazione Prisma.

## Stato effettivo
MVP con Next.js, TypeScript strict, API server-side, test e Prisma/SQLite. Non esporre a utenti pubblici: richieste e dettagli sono pubblici, chiunque può leggere e creare, e non esistono autenticazione, ownership, modifica/cancellazione o moderazione. Non sono ancora collegati provider di catalogo/affiliazione, AI, email, pagamenti o database di produzione. Il feed iniziale vuoto è intenzionale: nessun dato commerciale viene simulato.

## Documentazione
- [Project master](PROJECT_MASTER.md)
- [Architettura](ARCHITECTURE.md)
- [Roadmap](DEVELOPMENT_ROADMAP.md)
- [Schema dati](DATABASE_SCHEMA.md)
- [Sourcing prodotti](PRODUCT_SOURCING.md)
- [Readiness beta privata](BETA_READINESS.md)
- [Valutazione MVP e sprint successivo](MVP_REVIEW.md)
- [Audit dipendenze](DEPENDENCY_AUDIT.md)
- [Changelog](CHANGELOG.md)
