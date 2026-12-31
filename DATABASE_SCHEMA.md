# Database schema

Implementazione Prisma in `prisma/schema.prisma`.

- `Demand`: richiesta, budget massimo in centesimi, valuta, quantità, paese, urgenza e stato; `category` è testo libero (non enum di settore) e l’API la rende facoltativa, normalizzando l’assenza a stringa vuota per lo schema MVP; indici su creazione e dimensioni di matching.
- `Source`: provider, tipo, termini e licenza immagini, data verifica termini e abilitazione esplicita (default false).
- `Product`: anagrafica canonica e identificativi esterni/GTIN, categoria e paese.
- `Offer`: fatto commerciale collegato a prodotto e fonte: merchant, prezzo/valuta, disponibilità, URL originale/affiliato, licenza immagine, stato, `observedAt` e `validUntil`.

`OfferStatus` separa IMPORTED, VERIFIED, AFFILIATE_ACTIVE, DIRECT e COLLECTIVE_CONFIRMED. SQLite è solo per sviluppo iniziale; per concorrenza e hosting production migrare a PostgreSQL. I dati Open Food Facts, se introdotti, vanno isolati in un database/schema separato per rispettare ODbL e obblighi di condivisione.
