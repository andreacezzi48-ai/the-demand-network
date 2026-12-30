# The Demand Network — Project Master

## Scopo
Piattaforma commerce-first che rende esplicita e aggregabile la domanda di acquisto. La prima versione raccoglie richieste autentiche con budget e condizioni; non presume che esistano offerte, venditori o una community prima che siano stati registrati.

## Decisioni operative
- Il nucleo è un monolite modulare Next.js con API server-side e database relazionale.
- La richiesta di acquisto (Demand) è il record centrale e un segnale d'intento, non un ordine.
- Catalogo, Offer, Source e licenze sono separati; ogni prezzo/offerta è datato e non viene inventato.
- Le integrazioni affiliate si attivano solo con accesso, approvazione e condizioni d'uso verificate.
- Nessun checkout o custodia di fondi nella fase iniziale.
- L'AI è posticipata finché non ci sono dati reali; non può determinare prezzo, disponibilità o stato transazionale.

## Stato
M1 — base web e Demand Card implementate. M2 — persistenza SQLite, API, validazione condivisa, ricerca/filtro, gestione errori, 9 test automatici e GitHub Actions implementati. Questo resta un MVP locale, non pronto per deployment pubblico: manca auth/ownership/moderazione e SQLite è solo per sviluppo. Nessuna fonte commerciale, sistema di pagamento o provider AI è collegato. Vedere `MVP_REVIEW.md`, `BETA_READINESS.md` e `DEPENDENCY_AUDIT.md`.

## Criteri di verità
Richieste e metriche devono derivare dal database. Offerte esterne devono citare fonte, merchant, URL, timestamp e autorizzazione/diritti d'immagine. Distinguere IMPORTED, VERIFIED, AFFILIATE_ACTIVE, DIRECT e COLLECTIVE_CONFIRMED. Non mostrare contatori fittizi.
