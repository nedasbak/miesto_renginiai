import React, { useEffect, useState } from 'react';
import { apiRequest } from './api.js';

const eventDate = new Intl.DateTimeFormat('lt-LT', {
  dateStyle: 'long',
  timeStyle: 'short',
  timeZone: 'Europe/Vilnius'
});

export default function PublicEvents() {
  const [results, setResults] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    const options = { signal: controller.signal };

    Promise.all([
      apiRequest('/events', options),
      apiRequest('/categories', options)
    ]).then(([{ events }, { categories }]) => {
      setResults({
        events,
        categoryNames: new Map(categories.map(category => [category.id, category.name]))
      });
    }).catch(() => {
      if (!controller.signal.aborted) setError('Nepavyko įkelti renginių.');
    });

    return () => controller.abort();
  }, []);

  return (
    <main className="public-page">
      <header className="site-header">
        <h1>Miesto renginiai</h1>
        <a href="/">Valdymas</a>
      </header>
      {error && <p className="error" role="alert">{error}</p>}
      {!results && !error && <p role="status">Įkeliami renginiai…</p>}
      {results?.events.length === 0 && <p>Renginių kol kas nėra.</p>}
      {results?.events.length > 0 && (
        <div className="event-list">
          {results.events.map(event => (
            <article key={event.id} className="event-card">
              <img src={event.imageUrl} alt="" loading="lazy" />
              <div className="event-card-body">
                <p className="event-category">{results.categoryNames.get(event.categoryId)}</p>
                <h2>{event.title}</h2>
                <time dateTime={event.startsAt}>{eventDate.format(new Date(event.startsAt))}</time>
                <p>{event.location}</p>
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
