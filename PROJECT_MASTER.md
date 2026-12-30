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
M1 — base web e Demand Card implementate nel repository. M2 — persistenza SQLite via Prisma e API implementate; autenticazione e deployment production non ancora collegati/verificati. Nessuna fonte commerciale, sistema di pagamento o provider AI è collegato.

## Criteri di verità
Richieste e metriche devono derivare dal database. Offerte esterne devono citare fonte, merchant, URL, timestamp e autorizzazione/diritti d'immagine. Distinguere IMPORTED, VERIFIED, AFFILIATE_ACTIVE, DIRECT e COLLECTIVE_CONFIRMED. Non mostrare contatori fittizi.
