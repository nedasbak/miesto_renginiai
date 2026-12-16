import React, { useEffect, useState } from 'react';
import { apiRequest } from './api.js';
import { eventDateBoundary, formatEventDate } from './eventDates.js';
import ConcertPhoto from './ConcertPhoto.jsx';
import Icon from './Icon.jsx';
import SiteHeader from './SiteHeader.jsx';

export default function PublicEvents() {
  const [events, setEvents] = useState(null);
  const [categories, setCategories] = useState([]);
  const [query, setQuery] = useState(() => new URLSearchParams());
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [error, setError] = useState('');
  const [categoryError, setCategoryError] = useState('');
  const [dateError, setDateError] = useState('');
  const [ratingCounts, setRatingCounts] = useState({});
  const [ratingError, setRatingError] = useState(null);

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
      setDateError('Pabaiga negali būti ankstesnė už pradžią.');
      return;
    }

    const params = new URLSearchParams();
    if (categoryId) params.set('categoryId', categoryId);
    if (from) params.set('from', eventDateBoundary(from));
    if (to) params.set('to', eventDateBoundary(to, true));

    setDateError('');
    setQuery(params);
    setFiltersOpen(false);
  }

  function clearFilters() {
    setDateError('');
    setQuery(new URLSearchParams());
    setFiltersOpen(false);
  }

  async function rateEvent(eventId) {
    setRatingError(previous => previous?.eventId === eventId ? null : previous);

    try {
      const { ratingCount } = await apiRequest('/events/' + eventId + '/ratings', { method: 'POST' });
      setRatingCounts(previous => ({
        ...previous,
        [eventId]: Math.max(previous[eventId] ?? 0, ratingCount)
      }));
    } catch {
      setRatingError({ eventId, message: 'Nepavyko išsaugoti įvertinimo.' });
    }
  }

  const categoryNames = new Map(categories.map(category => [category.id, category.name]));

  return (
    <main className="public-page">
      <div className="public-hero">
        <ConcertPhoto festival />
        <SiteHeader>
          <a href="/"><Icon name="user-round" /> Mano paskyra</a>
        </SiteHeader>
        <h1>Kur einam?</h1>
      </div>
      <div className="public-directory">
        <div className="directory-heading">
          <h2 id="directory-title">{query.size ? 'Paieškos rezultatai' : 'Visi renginiai'}</h2>
          <button
            type="button"
            className="filter-toggle secondary-button"
            aria-controls="filters"
            aria-expanded={filtersOpen}
            onClick={() => setFiltersOpen(!filtersOpen)}
          >
            <Icon name="sliders-horizontal" size={18} />
            Filtrai{query.size > 0 && ' (' + query.size + ')'}
          </button>
        </div>
        <form
          id="filters"
          className="event-filters"
          data-open={filtersOpen}
          aria-label="Renginių filtrai"
          onSubmit={applyFilters}
          onReset={clearFilters}
        >
          <h2><Icon name="sliders-horizontal" /> Filtrai</h2>
          <label className="filter-category">
            Kategorija
            <select name="categoryId">
              <option value="">Visos kategorijos</option>
              {categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}
            </select>
          </label>
          <label>
            Nuo
            <input type="date" name="from" />
          </label>
          <label>
            Iki
            <input type="date" name="to" />
          </label>
          {categoryError && <p className="error" role="alert">{categoryError}</p>}
          {dateError && <p className="error" role="alert">{dateError}</p>}
          <div className="filter-actions">
            <button type="submit"><Icon name="search" size={18} /> Ieškoti</button>
            <button type="reset" className="text-button">Išvalyti</button>
          </div>
        </form>
        <section className="event-results" aria-labelledby="directory-title">
          {error && <p className="error" role="alert">{error}</p>}
          {!events && !error && <p role="status">Ieškome renginių…</p>}
          {events?.length === 0 && (
            <div className="empty-state" role="status">
              <Icon name={query.size ? 'calendar-search' : 'calendar-days'} size={44} />
              <p>{query.size ? 'Tokių renginių neradome' : 'Dar nėra paskelbtų renginių'}</p>
              {query.size ? (
                <button className="text-button" type="reset" form="filters">Rodyti visus renginius</button>
              ) : (
                <a href="/">Pasiūlyk renginį <Icon name="arrow-right" size={18} /></a>
              )}
            </div>
          )}
          {events?.length > 0 && (
            <div className="event-list">
              {events.map(event => (
                <article key={event.id} className="event-card">
                  <img src={event.imageUrl} alt="" loading="lazy" />
                  <div className="event-card-info">
                    <p className="event-category">{categoryNames.get(event.categoryId)}</p>
                    <h3>{event.title}</h3>
                    <time dateTime={event.startsAt}><Icon name="calendar-days" size={17} />{formatEventDate(event.startsAt)}</time>
                    <p><Icon name="map-pin" size={17} />{event.location}</p>
                  </div>
                  <div className="event-rating">
                    <span className="rating-count" role="status" aria-label="Įvertinimų skaičius">
                      {Math.max(event.ratingCount, ratingCounts[event.id] ?? 0)}
                    </span>
                    <button type="button" aria-label={'Įvertinti renginį ' + event.title} onClick={() => rateEvent(event.id)}>
                      <Icon name="star" size={25} />
                    </button>
                  </div>
                  {ratingError?.eventId === event.id && <p className="error rating-error" role="alert">{ratingError.message}</p>}
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
