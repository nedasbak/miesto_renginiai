import React, { useEffect, useState } from 'react';
import { apiJson, apiRequest } from './api.js';
import AdminCategories from './AdminCategories.jsx';
import AdminUsers from './AdminUsers.jsx';
import ManagementEvent from './ManagementEvent.jsx';
import ManagementHeader from './ManagementHeader.jsx';
import Icon from './Icon.jsx';

function AdminEvents() {
  const [results, setResults] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const options = { signal: controller.signal };

    Promise.all([apiRequest('/admin/events', options), apiRequest('/categories', options)])
      .then(([{ events }, { categories }]) => {
        if (!controller.signal.aborted) setResults({ events, categories });
      })
      .catch(() => {
        if (!controller.signal.aborted) setError('Nepavyko įkelti renginių.');
      });

    return () => controller.abort();
  }, []);

  async function moderate(eventId, status) {
    setUpdating(true);
    setError('');
    setNotice('');

    try {
      const { event } = await apiJson('/admin/events/' + eventId + '/status', 'PATCH', { status });

      setResults(previous => ({
        ...previous,
        events: previous.events.map(item => item.id === event.id ? event : item)
      }));
      setNotice(status === 'approved' ? 'Renginys patvirtintas.' : 'Renginys užblokuotas.');
    } catch (issue) {
      setError(issue.message || 'Nepavyko pakeisti renginio būsenos.');
    } finally {
      setUpdating(false);
    }
  }

  const categoryNames = new Map(results?.categories.map(category => [category.id, category.name]));

  return (
    <section aria-labelledby="admin-events-title">
      <h1 id="admin-events-title">Renginių peržiūra</h1>
      {error && <p className="error" role="alert">{error}</p>}
      {notice && <p role="status">{notice}</p>}
      {!results && !error && <p role="status">Įkeliami renginiai…</p>}
      {results?.events.length === 0 && (
        <div className="empty-state">
          <Icon name="calendar-days" size={44} />
          <p>Dar nėra pateiktų renginių</p>
        </div>
      )}
      {results?.events.length > 0 && (
        <ul className="management-event-list">
          {results.events.map(event => (
            <ManagementEvent key={event.id} event={event} categoryName={categoryNames.get(event.categoryId)}>
              {event.status !== 'approved' && (
                <button
                  type="button"
                  aria-label={'Patvirtinti renginį ' + event.title}
                  onClick={() => moderate(event.id, 'approved')}
                  disabled={updating}
                >Patvirtinti</button>
              )}
              {event.status !== 'blocked' && (
                <button
                  className="danger-button"
                  type="button"
                  aria-label={'Blokuoti renginį ' + event.title}
                  onClick={() => moderate(event.id, 'blocked')}
                  disabled={updating}
                >Blokuoti</button>
              )}
            </ManagementEvent>
          ))}
        </ul>
      )}
    </section>
  );
}

const sections = {
  events: { label: 'Renginiai', icon: 'calendar-days', View: AdminEvents },
  users: { label: 'Vartotojai', icon: 'users-round', View: AdminUsers },
  categories: { label: 'Kategorijos', icon: 'layout-grid', View: AdminCategories }
};

export default function AdminDashboard({ user, onLogout, loggingOut, logoutError }) {
  const [section, setSection] = useState('events');
  const { View } = sections[section];

  return (
    <main className="management-page">
      <ManagementHeader user={user} onLogout={onLogout} loggingOut={loggingOut}>
        <nav className="admin-nav" aria-label="Administravimo skiltys">
          {Object.entries(sections).map(([id, { label, icon }]) => (
            <button type="button" key={id} aria-pressed={section === id} onClick={() => setSection(id)}>
              <Icon name={icon} /> {label}
            </button>
          ))}
        </nav>
      </ManagementHeader>
      <div className="management-content">
        {logoutError && <p className="error" role="alert">{logoutError}</p>}
        <View />
      </div>
    </main>
  );
}
