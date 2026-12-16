import React, { useEffect, useState } from 'react';
import { apiRequest } from './api.js';
import { formatEventDate } from './eventDates.js';

const eventStatuses = {
  pending: 'Laukia patvirtinimo',
  approved: 'Patvirtintas',
  blocked: 'Užblokuotas'
};

export default function UserEvents({ user, onLogout, loggingOut, logoutError }) {
  const [results, setResults] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    const options = { signal: controller.signal };

    Promise.all([apiRequest('/events/mine', options), apiRequest('/categories', options)])
      .then(([{ events }, { categories }]) => {
        if (!controller.signal.aborted) setResults({ events, categories });
      })
      .catch(() => {
        if (!controller.signal.aborted) setError('Nepavyko įkelti jūsų renginių.');
      });

    return () => controller.abort();
  }, []);

  const categoryNames = new Map(results?.categories.map(category => [category.id, category.name]));

  return (
    <main className="management-page">
      <header className="site-header">
        <span>Miesto renginiai</span>
        <nav className="management-actions" aria-label="Paskyros veiksmai">
          <a href="/renginiai">Renginiai</a>
          <span className="account-name">{user.name}</span>
          <button type="button" onClick={onLogout} disabled={loggingOut}>Atsijungti</button>
        </nav>
      </header>
      <section aria-labelledby="own-events-title">
        <h1 id="own-events-title">Mano renginiai</h1>
        {logoutError && <p className="error" role="alert">{logoutError}</p>}
        {error && <p className="error" role="alert">{error}</p>}
        {!results && !error && <p role="status">Įkeliami jūsų renginiai…</p>}
        {results?.events.length === 0 && <p>Dar nesate pateikę renginių.</p>}
        {results?.events.length > 0 && (
          <ul className="management-event-list">
            {results.events.map(event => (
              <li key={event.id} className="management-event">
                <img src={event.imageUrl} alt="" loading="lazy" />
                <div className="management-event-info">
                  <p className="event-category">{categoryNames.get(event.categoryId)}</p>
                  <h2>{event.title}</h2>
                  <time dateTime={event.startsAt}>{formatEventDate(event.startsAt)}</time>
                  <p>{event.location}</p>
                </div>
                <span className={'event-status event-status-' + event.status}>{eventStatuses[event.status]}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
