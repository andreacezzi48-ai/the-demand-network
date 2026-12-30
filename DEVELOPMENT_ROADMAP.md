# Roadmap di sviluppo

1. **M1 — Fondamenta (implementato)**: Next.js, TypeScript strict, design responsive, ricerca, filtro e pubblicazione Demand Card.
2. **M2 — Persistenza e qualità (implementato iniziale)**: Prisma/SQLite locale, API validate, 9 test automatici, typecheck e GitHub Actions. SQLite non è il database per deployment multi-istanza.
3. **M2b — Beta privata (prossimo sprint)**: Postgres, autenticazione a invito, ownership server-side, edit/delete owner-only, moderazione, rate limit e privacy/retention. Bloccato dalla configurazione del progetto Auth/DB, SMTP e decisioni owner.
4. **M2c — Pilot concierge**: un wedge iniziale, risposta manuale verificata, consenso e misura del tempo alla risposta/retention; no offerte inventate.
5. **M3 — Sourcing**: adapter/feed reali autorizzati, termini e licenze verificati, deduplica, freshness e audit sync. Bloccato da approvazioni e credenziali affiliate.
6. **M4 — Seller Marketplace**: account venditore e offerte dirette verificate.
7. **M5 — Matching/AI**: prima matching deterministico; attivare AI solo con test set e budget.
8. **M6 — Group buying**: intenti aggregati prima; pagamenti solo dopo verifica legale e provider idoneo.
9. **M7–M9 — Social, notifiche, monetizzazione, mobile e lancio**: solo dopo prova di utilizzo ricorrente e unit economics.

## Metriche da iniziare a raccogliere
Richieste create, richieste con almeno un'offerta verificata, click outbound attribuibili, ritorno a 7/30 giorni, tempo alla prima risposta venditore e richieste soddisfatte. Non mostrare metriche non supportate da eventi reali. La revisione di prodotto completa è in `MVP_REVIEW.md`.
