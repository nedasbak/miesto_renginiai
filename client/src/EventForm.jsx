import React, { useState } from 'react';
import { apiRequest } from './api.js';
import { formatEventDateInput, parseEventDateInput } from './eventDates.js';

export default function EventForm({ categories, currentEvent, onSaved, onCancel }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const initialTime = currentEvent ? formatEventDateInput(currentEvent.startsAt) : '';
  const heading = currentEvent ? 'Redaguoti renginį' : 'Naujas renginys';
  const submitLabel = currentEvent ? 'Išsaugoti pakeitimus' : 'Pateikti renginį';

  async function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const timeInput = form.get('startsAt');
    const startsAt = currentEvent && timeInput === initialTime
      ? currentEvent.startsAt
      : parseEventDateInput(timeInput);

    if (!startsAt) {
      setError('Pasirinkite galiojančią datą ir laiką Vilniuje.');
      return;
    }

    form.set('startsAt', startsAt);
    if (currentEvent && !form.get('image')?.name) form.delete('image');
    setBusy(true);
    setError('');

    try {
      const path = currentEvent ? '/events/' + currentEvent.id : '/events';
      const { event: savedEvent } = await apiRequest(path, { method: currentEvent ? 'PUT' : 'POST', body: form });
      onSaved(savedEvent);
    } catch (issue) {
      setError(issue.message || 'Nepavyko išsaugoti renginio.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="event-form-panel" aria-labelledby="event-form-title">
      <h2 id="event-form-title">{heading}</h2>
      {error && <p className="error" role="alert">{error}</p>}
      <form className="event-form" onSubmit={submit}>
        <label>
          Pavadinimas
          <input name="title" defaultValue={currentEvent?.title} maxLength={150} required autoFocus />
        </label>
        <label>
          Kategorija
          <select name="categoryId" defaultValue={currentEvent?.categoryId ?? ''} required>
            <option value="" disabled>Pasirinkite kategoriją</option>
            {categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}
          </select>
        </label>
        <label>
          Renginio data ir laikas Vilniuje
          <input type="datetime-local" name="startsAt" defaultValue={initialTime} required />
        </label>
        <label>
          Vieta
          <input name="location" defaultValue={currentEvent?.location} maxLength={200} required />
        </label>
        {currentEvent && <img className="event-form-preview" src={currentEvent.imageUrl} alt="Dabartinė renginio nuotrauka" />}
        <label className="event-form-wide">
          {currentEvent ? 'Nauja nuotrauka (pasirinktinai)' : 'Nuotrauka'}
          <input type="file" name="image" accept="image/jpeg,image/png,image/webp" required={!currentEvent} />
          <small>JPEG, PNG arba WebP, iki 5 MB.</small>
        </label>
        <div className="filter-actions event-form-wide">
          <button type="submit" disabled={busy}>{busy ? 'Saugoma…' : submitLabel}</button>
          <button className="secondary-button" type="button" onClick={onCancel} disabled={busy}>Atšaukti</button>
        </div>
      </form>
    </section>
  );
}
