import React, { useState } from 'react';
import { apiRequest } from './api.js';
import { parseEventDateInput } from './eventDates.js';

export default function EventForm({ categories, onSaved, onCancel }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const startsAt = parseEventDateInput(form.get('startsAt'));

    if (!startsAt) {
      setError('Pasirinkite galiojančią datą ir laiką Vilniuje.');
      return;
    }

    form.set('startsAt', startsAt);
    setBusy(true);
    setError('');

    try {
      const { event: savedEvent } = await apiRequest('/events', { method: 'POST', body: form });
      onSaved(savedEvent);
    } catch (issue) {
      setError(issue.message || 'Nepavyko išsaugoti renginio.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="event-form-panel" aria-labelledby="event-form-title">
      <h2 id="event-form-title">Naujas renginys</h2>
      {error && <p className="error" role="alert">{error}</p>}
      <form className="event-form" onSubmit={submit}>
        <label>
          Pavadinimas
          <input name="title" maxLength={150} required />
        </label>
        <label>
          Kategorija
          <select name="categoryId" defaultValue="" required>
            <option value="" disabled>Pasirinkite kategoriją</option>
            {categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}
          </select>
        </label>
        <label>
          Renginio data ir laikas Vilniuje
          <input type="datetime-local" name="startsAt" required />
        </label>
        <label>
          Vieta
          <input name="location" maxLength={200} required />
        </label>
        <label className="event-form-wide">
          Nuotrauka
          <input type="file" name="image" accept="image/jpeg,image/png,image/webp" required />
          <small>JPEG, PNG arba WebP, iki 5 MB.</small>
        </label>
        <div className="filter-actions event-form-wide">
          <button type="submit" disabled={busy}>{busy ? 'Saugoma…' : 'Pateikti renginį'}</button>
          <button className="secondary-button" type="button" onClick={onCancel} disabled={busy}>Atšaukti</button>
        </div>
      </form>
    </section>
  );
}
