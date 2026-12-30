# Roadmap di sviluppo

1. **M1 — Fondamenta (implementato)**: Next.js, TypeScript strict, design responsive, ricerca e pubblicazione Demand Card.
2. **M2 — Persistenza (implementazione iniziale)**: schema Prisma/SQLite, API validate e query persistenti. Da completare: auth, autorizzazioni, test automatizzati e PostgreSQL per produzione.
3. **M3 — Sourcing**: adapter/feed reali autorizzati, termini e licenze verificati, deduplica, freshness, audit sync. Bloccato da approvazioni e credenziali affiliate.
4. **M4 — Seller Marketplace**: account venditore e offerte dirette verificate.
5. **M5 — AI/matching**: provider abstraction e matching deterministico iniziale; attivare AI solo con test set e budget.
6. **M6 — Group buying**: intenti aggregati prima; pagamenti solo dopo verifica legale e provider idoneo.
7. **M7 — Social e notifiche**: solo dopo prova di utilizzo ricorrente.
8. **M8–M9 — Monetizzazione, mobile e lancio**: misurare conversione/retention prima di scalare.

## Metriche da iniziare a raccogliere
Richieste create, richieste con almeno un'offerta verificata, click outbound attribuibili, ritorno a 7/30 giorni, tempo alla prima risposta venditore. Non mostrare metriche non supportate da eventi reali.
