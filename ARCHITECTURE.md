# Architettura

## Scelta
Monolite modulare: Next.js App Router + TypeScript strict, route handlers come backend, Prisma con SQLite in sviluppo e migrazione prevista a PostgreSQL prima del deploy multi-istanza. Evitare microservizi e code prima che volumi misurati lo giustifichino.

## Moduli
- **Demand**: creazione, ricerca, stato e futuro matching.
- **Sourcing**: Source, Product e Offer; adapter indipendenti da aggiungere solo per provider autorizzati.
- **AI**: interfacce provider-agnostic future per interpret/embed/judge/explain. In questa versione non chiamate.
- **Commerciale**: checkout non implementato; eventuale provider di pagamento va isolato e valutato legalmente.

## Flusso Demand Card
Client → `POST /api/demands` → Zod validation server-side → Prisma → database. La lettura usa `GET /api/demands`; la pagina si aggiorna sul database e rende uno stato vuoto quando non esistono record.

## Sicurezza e limiti attuali
Niente autenticazione, rate limit o protezione anti-abuso nella beta locale; non esporre a traffico pubblico senza questi controlli. Non sono inclusi caricamenti immagini né dati personali di account. Per deployment production, usare PostgreSQL, migrazioni versionate, backup, logging e policy privacy/retention.
