import React, { useEffect, useState } from 'react';
import { apiRequest } from './api.js';

const timeZone = 'Europe/Vilnius';
const eventDate = new Intl.DateTimeFormat('lt-LT', {
  dateStyle: 'long',
  timeStyle: 'short',
  timeZone
});
const zoneOffset = new Intl.DateTimeFormat('en-GB', { timeZone, timeZoneName: 'longOffset' });

function dateBoundary(value, nextDay = false) {
  const midnight = new Date(value + 'T00:00:00Z');
  if (nextDay) midnight.setUTCDate(midnight.getUTCDate() + 1);

  const offset = zoneOffset.formatToParts(midnight).find(part => part.type === 'timeZoneName').value;
  const [hours = 0, minutes = 0, seconds = 0] = offset.slice(4).split(':').map(Number);
  const direction = offset.startsWith('GMT-') ? -1 : 1;
  const offsetMs = direction * (hours * 3600 + minutes * 60 + seconds) * 1000;

  return new Date(midnight.getTime() - offsetMs).toISOString();
}

export default function PublicEvents() {
  const [events, setEvents] = useState(null);
  const [categories, setCategories] = useState([]);
  const [query, setQuery] = useState(() => new URLSearchParams());
  const [error, setError] = useState('');
  const [categoryError, setCategoryError] = useState('');
  const [dateError, setDateError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    apiRequest('/categories', { signal: controller.signal })
      .then(data => {
        if (!controller.signal.aborted) setCategories(data.categories);
      })
      .catch(() => {
        if (!controller.signal.aborted) setCategoryError('Nepavyko įkelti kategorijų.');
      });

    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const path = query.size ? '/events?' + query : '/events';
    setEvents(null);
    setError('');

    apiRequest(path, { signal: controller.signal })
      .then(data => {
        if (!controller.signal.aborted) setEvents(data.events);
      })
      .catch(() => {
        if (!controller.signal.aborted) setError('Nepavyko įkelti renginių.');
      });

    return () => controller.abort();
  }, [query]);

  function applyFilters(event) {
    event.preventDefault();
    const { categoryId, from, to } = Object.fromEntries(new FormData(event.currentTarget));

    if (from && to && from > to) {
      setDateError('Pabaigos data turi sutapti su pradžios data arba būti vėlesnė.');
      return;
    }

    const params = new URLSearchParams();
    if (categoryId) params.set('categoryId', categoryId);
    if (from) params.set('from', dateBoundary(from));
    if (to) params.set('to', dateBoundary(to, true));

    setDateError('');
    setQuery(params);
  }

  function clearFilters() {
    setDateError('');
    setQuery(new URLSearchParams());
  }

  const categoryNames = new Map(categories.map(category => [category.id, category.name]));

  return (
    <main className="public-page">
      <header className="site-header">
        <h1>Miesto renginiai</h1>
        <a href="/">Valdymas</a>
      </header>
      <form className="event-filters" aria-label="Renginių filtrai" onSubmit={applyFilters} onReset={clearFilters}>
        <label>
          Kategorija
          <select name="categoryId">
            <option value="">Visos kategorijos</option>
            {categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}
          </select>
        </label>
        <label>
          Data nuo
          <input type="date" name="from" />
        </label>
        <label>
          Data iki
          <input type="date" name="to" />
        </label>
        <div className="filter-actions">
          <button type="submit">Filtruoti</button>
          <button type="reset">Išvalyti</button>
        </div>
      </form>
      {categoryError && <p className="error" role="alert">{categoryError}</p>}
      {dateError && <p className="error" role="alert">{dateError}</p>}
      {error && <p className="error" role="alert">{error}</p>}
      {!events && !error && <p role="status">Įkeliami renginiai…</p>}
      {events?.length === 0 && <p>{query.size ? 'Renginių pagal pasirinktus filtrus nerasta.' : 'Renginių kol kas nėra.'}</p>}
      {events?.length > 0 && (
        <div className="event-list">
          {events.map(event => (
            <article key={event.id} className="event-card">
              <img src={event.imageUrl} alt="" loading="lazy" />
              <div className="event-card-body">
                <p className="event-category">{categoryNames.get(event.categoryId)}</p>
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
