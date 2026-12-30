# API Contract (v0)

## `GET /api/demands?q=&category=`
Restituisce `{ "demands": Demand[] }` per richieste aperte, ordinate per data decrescente, massimo 100. `q` cerca in titolo e descrizione; `category` filtra la categoria. In questa versione non autenticato.

## `POST /api/demands`
JSON: `{ title: string, description?: string, category: string, budgetMax: number, quantity?: number, country?: string, urgency?: "Flexible"|"Entro 7 giorni"|"Urgente" }`. `budgetMax` è un intero in centesimi EUR. Risposta `201 { demand }`; JSON malformato `400`; validazione fallita `422 { error, details }`.

## Semantica
La creazione registra un'intenzione di acquisto, non un ordine o una promessa di fornitura. Nessuna API offerte è esposta finché non viene attivato un sourcing legittimo. Nessuna autenticazione/rate limiting al momento: non adatto a produzione pubblica senza protezioni.
