import React, { useEffect, useState } from 'react';
import { apiRequest } from './api.js';
import { formatEventDate } from './eventDates.js';
import EventForm from './EventForm.jsx';

const eventStatuses = {
  pending: 'Laukia patvirtinimo',
  approved: 'Patvirtintas',
  blocked: 'Užblokuotas'
};

export default function UserEvents({ user, onLogout, loggingOut, logoutError }) {
  const [results, setResults] = useState(null);
  const [error, setError] = useState('');
  const [eventForm, setEventForm] = useState(null);
  const [notice, setNotice] = useState('');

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

  function openForm(event = null) {
    setNotice('');
    setEventForm({ event });
  }

  function saveEvent(event) {
    const saved = eventForm.event ? { ...event, imageUrl: event.imageUrl + '?v=' + Date.now() } : event;
    setResults(previous => ({
      ...previous,
      events: [...previous.events.filter(item => item.id !== saved.id), saved]
        .sort((a, b) => a.startsAt.localeCompare(b.startsAt) || a.id.localeCompare(b.id))
    }));
    setNotice(eventForm.event ? 'Pakeitimai išsaugoti. Renginys laukia patvirtinimo.' : 'Renginys pateiktas tvirtinti.');
    setEventForm(null);
  }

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
        <div className="management-title">
          <h1 id="own-events-title">Mano renginiai</h1>
          {results?.categories.length > 0 && !eventForm && (
            <button type="button" onClick={() => openForm()}>Pridėti renginį</button>
          )}
        </div>
        {logoutError && <p className="error" role="alert">{logoutError}</p>}
        {error && <p className="error" role="alert">{error}</p>}
        {notice && <p role="status">{notice}</p>}
        {!results && !error && <p role="status">Įkeliami jūsų renginiai…</p>}
        {results?.categories.length === 0 && <p>Renginį galėsite pridėti, kai administratorius įves kategoriją.</p>}
        {eventForm && (
          <EventForm
            categories={results.categories}
            currentEvent={eventForm.event}
            onSaved={saveEvent}
            onCancel={() => setEventForm(null)}
          />
        )}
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
                <div className="management-event-actions">
                  <span className={'event-status event-status-' + event.status}>{eventStatuses[event.status]}</span>
                  <button
                    className="secondary-button"
                    type="button"
                    aria-label={'Redaguoti renginį ' + event.title}
                    onClick={() => openForm(event)}
                    disabled={Boolean(eventForm)}
                  >Redaguoti</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
