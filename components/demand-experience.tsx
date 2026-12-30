'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import { demandCategories, demandSchema, MAX_BUDGET_CENTS, MAX_QUANTITY } from '@/lib/demand';

type Demand = {
  id: string;
  title: string;
  description: string;
  category: string;
  budgetMax: number;
  currency: string;
  quantity: number;
  country: string;
  urgency: string;
  createdAt: string;
};

export function DemandExperience() {
  const [demands, setDemands] = useState<Demand[]>([]);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [loading, setLoading] = useState(true);
  const [feedError, setFeedError] = useState('');
  const [formError, setFormError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setFeedError('');
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    if (category) params.set('category', category);
    try {
      const response = await fetch(`/api/demands?${params.toString()}`, { cache: 'no-store', signal });
      if (!response.ok) throw new Error('feed');
      const data: { demands: Demand[] } = await response.json();
      setDemands(data.demands);
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
      setFeedError('Non riusciamo a caricare le richieste. Controlla la connessione e riprova.');
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [query, category]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => void load(controller.signal), 220);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [load]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    const form = event.currentTarget;
    setFormError('');
    setSuccess('');

    const fields = new FormData(form);
    const parsed = demandSchema.safeParse({
      title: String(fields.get('title') ?? ''),
      description: String(fields.get('description') ?? ''),
      category: String(fields.get('category') ?? ''),
      budgetMax: Math.round(Number(fields.get('budget')) * 100),
      quantity: Number(fields.get('quantity')),
      country: String(fields.get('country') ?? 'IT').trim().toUpperCase(),
      urgency: String(fields.get('urgency') ?? 'Flexible')
    });

    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      setFormError(firstIssue?.message ?? 'Controlla i campi inseriti.');
      form.querySelector<HTMLElement>(`[name="${String(firstIssue?.path[0] ?? 'title')}"]`)?.focus();
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch('/api/demands', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(parsed.data)
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setFormError(data.error ?? (response.status === 422 ? 'Controlla i campi inseriti.' : 'Servizio non disponibile. Riprova.'));
        return;
      }
      form.reset();
      setSuccess('Richiesta pubblicata. È ora visibile nel feed.');
      await load();
    } catch {
      setFormError('Errore di rete: la richiesta non è stata inviata. Controlla la connessione e riprova.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main>
      <header className="topbar">
        <a className="brand" href="#top" aria-label="The Demand Network, inizio pagina"><span className="brand-mark">D</span> THE DEMAND NETWORK</a>
        <nav aria-label="Navigazione principale"><a href="#feed">Esplora</a><a href="#create">Pubblica una richiesta</a></nav>
        <a className="nav-cta" href="#create">Inizia ora <span aria-hidden="true">↗</span></a>
      </header>

      <section className="hero" id="top">
        <div className="hero-copy">
          <p className="eyebrow"><span className="pulse" aria-hidden="true"/> IL COMMERCIO PARTE DA TE</p>
          <h1>La domanda<br/>ha <em>potere.</em></h1>
          <p className="hero-text">Dichiara cosa vuoi acquistare e a quali condizioni. Quando la domanda si unisce, può aprire nuove opportunità per tutti.</p>
          <div className="hero-actions"><a className="button button-light" href="#create">Esprimi un desiderio <span aria-hidden="true">↗</span></a><a className="text-link" href="#feed">Scopri le richieste <span aria-hidden="true">↓</span></a></div>
          <div className="hero-note"><span className="hero-note-icon" aria-hidden="true">↗</span><span>Ogni grande acquisto comincia<br/>con una richiesta.</span></div>
        </div>
        <div className="hero-art" aria-hidden="true"><div className="orb orb-one"/><div className="orb orb-two"/><div className="orbit orbit-a"/><div className="orbit orbit-b"/><div className="hero-card"><div className="card-label">UNA RICHIESTA, NUOVE POSSIBILITÀ</div><div className="product-glyph">◉</div><strong>Più voce.<br/>Più scelta.</strong><small>La tua domanda muove il mercato.</small><div className="card-line"/></div><span className="art-tag tag-a">01 — DICHIARA</span><span className="art-tag tag-b">02 — AGGREGA</span><span className="art-tag tag-c">03 — OTTIENI</span><div className="spark">✳</div></div>
        <div className="hero-bottom"><span>UN MARKETPLACE GUIDATO DALLA DOMANDA</span><span>ITALIA · EUROPA · OVUNQUE</span></div>
      </section>

      <section className="ticker" aria-label="La domanda merita una rete"><span>NON CERCARE NEL RUMORE</span><b aria-hidden="true">✳</b><span>FAI SENTIRE LA TUA DOMANDA</span><b aria-hidden="true">✳</b><span>IL MERCATO TI ASCOLTA</span><b aria-hidden="true">✳</b></section>

      <section className="feed-section" id="feed" aria-labelledby="feed-title">
        <div className="section-heading"><div><p className="eyebrow dark">IL PUNTO DI PARTENZA</p><h2 id="feed-title">Le richieste<br/><em>in primo piano.</em></h2></div><p>Le schede mostrate sono richieste effettivamente pubblicate. Non ci sono ancora offerte commerciali collegate.</p></div>
        <div className="feed-tools">
          <label className="search"><span aria-hidden="true">⌕</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cerca nelle richieste" aria-label="Cerca per titolo o descrizione"/></label>
          <label className="category-filter">Categoria<select value={category} onChange={(event) => setCategory(event.target.value)} aria-label="Filtra per categoria"><option value="">Tutte le categorie</option>{demandCategories.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
          <span className="live-label">{loading ? 'CARICAMENTO…' : `${demands.length} ${demands.length === 1 ? 'RICHIESTA' : 'RICHIESTE'} TROVATE`}</span>
        </div>
        <div aria-live="polite" aria-busy={loading}>
          {feedError ? <div className="feed-error" role="alert">{feedError}<button type="button" className="retry-button" onClick={() => void load()}>Riprova</button></div>
            : loading ? <div className="empty">Caricamento richieste…</div>
              : demands.length ? <div className="demand-grid">{demands.map((demand) => <article className="demand-card" key={demand.id}><div className="demand-top"><span className="category">{demand.category}</span><span className="country">{demand.country}</span></div><h3>{demand.title}</h3><p>{demand.description || 'Nessun dettaglio aggiuntivo.'}</p><div className="demand-bottom"><span>Budget massimo<strong>{(demand.budgetMax / 100).toLocaleString('it-IT', { style: 'currency', currency: demand.currency })}</strong></span><span>Quantità<strong>{demand.quantity}</strong></span></div><small className="demand-date">Pubblicata il {new Date(demand.createdAt).toLocaleDateString('it-IT')}</small></article>)}</div>
                : <div className="empty-state"><div className="empty-icon" aria-hidden="true">＋</div><div><h3>{query || category ? 'Nessuna richiesta trovata.' : 'Qui la domanda è tutta da scrivere.'}</h3><p>{query || category ? 'Modifica la ricerca o il filtro. Puoi anche pubblicare una nuova richiesta.' : 'Non mostriamo contenuti inventati. Pubblica la prima richiesta e dai inizio alla rete.'}</p><a href="#create" className="text-link dark-link">Crea una richiesta <span aria-hidden="true">↗</span></a></div></div>}
        </div>
      </section>

      <section className="create-section" id="create" aria-labelledby="create-title">
        <div className="create-copy"><p className="eyebrow"><span className="pulse" aria-hidden="true"/> LA TUA RICHIESTA, LE TUE REGOLE</p><h2 id="create-title">Che cosa<br/>stai <em>cercando?</em></h2><p>Descrivi cosa ti serve e quanto vorresti spendere. La richiesta viene salvata nel feed pubblico; in questa versione non può essere modificata o cancellata dall’utente.</p><div className="privacy-note"><span aria-hidden="true">↗</span><p><b>La trasparenza prima di tutto.</b><br/>La richiesta è un’intenzione, non un ordine. Non includere nome, email, telefono o altri dati personali: il feed è pubblico.</p></div></div>
        <form className="demand-form" onSubmit={submit} aria-busy={submitting}>
          <div className="form-head"><span>NUOVA DEMAND CARD</span><span>01 / 01</span></div>
          <label htmlFor="demand-title">Cosa vuoi trovare?<input id="demand-title" name="title" required minLength={4} maxLength={100} autoComplete="off" placeholder="Es. Cuffie wireless con cancellazione rumore" aria-describedby="title-hint"/><small id="title-hint" className="field-hint">Da 4 a 100 caratteri.</small></label>
          <label htmlFor="demand-description">Dettagli <span className="optional">FACOLTATIVO</span><textarea id="demand-description" name="description" maxLength={1000} placeholder="Descrivi le caratteristiche che contano per te…" rows={3}/></label>
          <div className="form-row"><label htmlFor="demand-category">Categoria<select id="demand-category" name="category" required defaultValue=""><option value="" disabled>Seleziona</option>{demandCategories.map((item) => <option key={item} value={item}>{item}</option>)}</select></label><label htmlFor="demand-budget">Budget massimo (€)<input id="demand-budget" name="budget" required type="number" min="0.01" max={MAX_BUDGET_CENTS / 100} step="0.01" inputMode="decimal" placeholder="150"/></label></div>
          <div className="form-row"><label htmlFor="demand-quantity">Quantità<input id="demand-quantity" name="quantity" type="number" min="1" max={MAX_QUANTITY} step="1" defaultValue="1"/></label><label htmlFor="demand-country">Paese (codice ISO)<input id="demand-country" name="country" minLength={2} maxLength={2} pattern="[A-Za-z]{2}" defaultValue="IT" autoCapitalize="characters" aria-label="Codice paese a due lettere"/></label></div>
          <label htmlFor="demand-urgency">Tempistica<select id="demand-urgency" name="urgency" defaultValue="Flexible"><option>Flexible</option><option>Entro 7 giorni</option><option>Urgente</option></select></label>
          {formError && <p className="form-error" role="alert">{formError}</p>}{success && <p className="form-success" role="status">{success}</p>}
          <button className="button button-dark" type="submit" disabled={submitting}>{submitting ? 'Pubblicazione in corso…' : 'Pubblica la richiesta'} <span aria-hidden="true">{submitting ? '…' : '↗'}</span></button>
          <small className="form-foot">Pubblicando, confermi che la richiesta è autentica e non costituisce un ordine d’acquisto.</small>
        </form>
      </section>

      <section className="how"><p className="eyebrow dark">SEMPLICE, COME DOVREBBE ESSERE</p><div className="how-grid"><article><span>01</span><h3>Chiedi</h3><p>Indica cosa vuoi, il tuo budget e le condizioni che contano.</p></article><article><span>02</span><h3>Unisci</h3><p>Richieste compatibili potranno far emergere un bisogno condiviso.</p></article><article><span>03</span><h3>Scegli</h3><p>Se in futuro saranno disponibili risposte reali, potrai valutarle con chiarezza.</p></article></div></section>
      <footer><a className="brand" href="#top"><span className="brand-mark">D</span> THE DEMAND NETWORK</a><span>La domanda merita una rete.</span><span>© 2026 THE DEMAND NETWORK</span></footer>
    </main>
  );
}
