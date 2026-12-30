# Valutazione prodotto — MVP Hardening Sprint

## Problemi che l’MVP risolve oggi
- Raccoglie intenzioni di acquisto con categoria, budget, quantità, paese e urgenza.
- Salva richieste in un database e consente ricerca testuale e filtro categoria.
- Comunica chiaramente che una Demand Card è una richiesta, non un ordine; il feed non inventa richieste/offerte.
- Offre una base responsive, validazione server/client coerente e API testabili.

È uno strumento di cattura della domanda, non ancora una piattaforma social commerce completa e non una beta pubblica sicura.

## Funzionalità mancanti per utenti reali
- Identità, account, inviti e proprietà delle richieste.
- Modifica/cancellazione della propria richiesta; stato di moderazione e strumenti admin.
- Protezioni contro spam/abusi, rate limiting e gestione delle richieste privacy/cancellazione.
- Risposta alle richieste, offerte reali, prodotti, sourcing, link/deeplink commerciali, comparazione e matching.
- Aggregazione di gruppo/social, notifiche, assistente AI, seller onboarding e checkout.
- Database PostgreSQL per deployment multi-istanza, migrations, backup e restore verificato.
- Servizio di fulfillment/concièrge: oggi una richiesta non riceve una risposta commerciale.

Non distribuire pubblicamente come servizio transazionale nella configurazione corrente; le richieste e i relativi dettagli sono pubblici e chiunque può crearle.

## Tre priorità
1. **Beta privata protetta:** Supabase Auth/inviti, ownership server-side, richieste `PENDING/APPROVED`, modifica/eliminazione e moderazione manuale; applicare l’identità verificata a ogni operazione.
2. **Chiudere il loop di valore:** scegliere un solo wedge iniziale, offrire una risposta concierge manuale e autorizzata, chiedere feedback e misurare tempi/ritorno; non aspettare l’automazione per validare che la domanda venga soddisfatta.
3. **Prontezza operativa:** PostgreSQL e migrations versionate, rate limit distribuito, logging/privacy, backup + restore test, CI e processo di deletion/export.

## Pronto vs dipendenze
**Pronto tecnicamente:** UI Demand Card; API GET/POST validate; ricerca per testo/categoria; schema iniziale Source/Product/Offer; stati vuoti senza dati finti; CI locale test/build; documentazione e audit dipendenze a zero.

**Richiede infrastruttura/configurazione:** database Postgres/Supabase project e URL; Supabase Auth URL/anon key e redirect/cookie config; SMTP o email hook per inviti/recovery affidabili; secrets nel manager, dominio/callback URLs, policy privacy e moderazione, hosting, backup e rate limiter condiviso. Le chiavi non sono state fornite e nessun servizio è collegato.

**Richiede autorizzazione/partner:** cataloghi/feed e immagini commerciali, deeplink/affiliazioni, feed di venditori. Ogni network richiede termini correnti, approvazioni per merchant e credenziali. AI provider, pagamenti e checkout sono deliberatamente assenti.

## Sprint successivo raccomandato (1–2 settimane)
Obiettivo: pilot chiuso che consegna una prima risposta verificata, non catalogo ampio.
1. Chiudere wedge/criteri di pilot e onboarding a invito.
2. Migrare a Postgres, aggiungere Auth server-side e ownership.
3. Implementare `PENDING/APPROVED/CLOSED`, edit/delete owner-only e console minima di moderazione.
4. Consentire risposta concierge manuale con consenso/visibilità controllata; misurare richiesta→risposta, soddisfazione e ritorno.
5. Proteggere API (rate limit per account/IP via storage condiviso, honeypot o challenge proporzionato), definire privacy/retention e verificare backup.
6. Solo dopo aver validato risposta/retention, introdurre un singolo provider di sourcing autorizzato nel wedge selezionato. Non creare catalogo generalista o AI prima che ci siano segnali e accessi.

Questa sequenza conserva la visione internazionale generalista come direzione, ma concentra la prima distribuzione e l’apprendimento in un segmento dove la domanda si può servire davvero.
