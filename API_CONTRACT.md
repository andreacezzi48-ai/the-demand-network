# API Contract (v0)

## `GET /api/demands?q=&category=`
Restituisce `{ "demands": Demand[] }` per richieste aperte, ordinate per data decrescente, massimo 100. `q` cerca in titolo e descrizione; `category` filtra la categoria. In questa versione non autenticato. Errore DB: `503 { error }` senza dettagli interni.

## `POST /api/demands`
JSON: `{ title: string, description?: string, category?: string, budgetMax: number, quantity?: number, country?: string, urgency?: "Flexible"|"Entro 7 giorni"|"Urgente" }`. `budgetMax` è un intero in centesimi EUR. `category` è libera, facoltativa, trim e max 100 caratteri; se omessa viene normalizzata a stringa vuota per compatibilità con il modello Prisma attuale. Non esiste un enum di settori. Titolo, descrizione, quantità, paese e budget rispettano i limiti dello schema condiviso. Risposta `201 { demand }`; JSON malformato `400`; validazione fallita `422 { error, details }`; errore DB `503 { error }` senza dettagli interni.

## Semantica
La creazione registra un'intenzione di acquisto, non un ordine o una promessa di fornitura. Nessuna API offerte è esposta finché non viene attivato un sourcing legittimo. Nessuna autenticazione/rate limiting al momento: non adatto a produzione pubblica senza protezioni.
