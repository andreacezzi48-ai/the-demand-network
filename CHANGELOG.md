# Changelog

## 0.1.0 — MVP foundations
- Aggiunta applicazione Next.js App Router con TypeScript strict e interfaccia responsive in italiano.
- Aggiunti Demand Cards: creazione persistente e ricerca tramite route API validate con Zod.
- Aggiunto schema Prisma per Demand, Source, Product e Offer con stato/provenienza/licenza.
- Interfaccia cold-start con feed vuoto esplicito; nessun dato demo o contatore inventato.
- Documentati API, architettura, roadmap e vincoli di sourcing.
- Non collegati: autenticazione, cataloghi, affiliate network, AI, notifiche, pagamenti e deployment.

## 0.2.0 — MVP hardening
- Corretto UX: retry su errori di rete, protezione da invii doppi, stati accessibili, feedback chiaro e filtri live per testo/categoria; rimosse diciture non vere e promesse di edit non disponibili.
- Allineate validazioni client/server e limiti di budget/quantità/categorie; errori DB restituiscono messaggi sicuri.
- Aggiunti 9 test Vitest per schema, create/read, filtri, input non valido e indisponibilità DB.
- Aggiunta GitHub Actions per install, Prisma validate/generate, typecheck, test e build.
- Aggiornate le dipendenze: Zod 4.6.7, override PostCSS 8.5.35, deepmerge-ts 8.0.3 ed effect 3.22.1; audit npm a zero.
- Documentati beta privata/Supabase, audit dipendenze e review prodotto.
