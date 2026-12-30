# Product Sourcing Engine

## Stato
Architettura e modello dati predisposti; nessun provider, feed commerciale o catalogo reale collegato. I dettagli riportati nell'analisi Claude per Awin, Amazon Creators API, eBay, impact.com e Open Food Facts non sono verifiche effettuate da questo repository e devono essere ricontrollati direttamente sui termini/documenti correnti prima dell'integrazione.

## Requisiti per ogni adapter
1. Registrare fonte, endpoint/tipo, termini, paesi e ultima verifica dei termini.
2. Acquisire solo da API/feed autorizzati; niente scraping non autorizzato.
3. Conservare identificativo e payload d'origine in storage adeguato, normalizzare valuta/paese e registrare `observedAt`.
4. Non mostrare immagini senza licenza esplicita; non creare link affiliati senza approvazione del merchant.
5. Trattare l'offerta come fatto datato: prezzo e disponibilità scaduti non vanno presentati come attuali.
6. Deduplicare prima tramite GTIN, poi codice produttore; similarità fuzzy/AI solo come supporto e con controllo prudente.
7. Tracciare esiti sincronizzazione, errori, ritiri e aggiornamenti; mai cancellare la provenienza.

## Blocchi esterni
Servono titolarità/account affiliati, approvazione per singolo merchant e documentazione d'uso di prezzo, immagini, cache e deeplink. Finché mancano, il catalogo resta onestamente vuoto. Open Food Facts è limitato agli alimentari e la licenza ODbL richiede analisi di compatibilità e separazione dei dati.
