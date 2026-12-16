import React, { useEffect, useState } from 'react';
import { apiJson, apiRequest } from './api.js';

export default function AdminCategories() {
  const [categories, setCategories] = useState(null);
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    apiRequest('/categories', { signal: controller.signal })
      .then(data => {
        if (!controller.signal.aborted) setCategories(data.categories);
      })
      .catch(() => {
        if (!controller.signal.aborted) setError('Nepavyko įkelti kategorijų.');
      });

    return () => controller.abort();
  }, []);

  async function addCategory(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');

    try {
      const { category } = await apiJson('/categories', 'POST', { name });
      setCategories(previous => [...previous, category].sort((a, b) => a.name.localeCompare(b.name, 'lt')));
      setName('');
      setNotice('Kategorija pridėta.');
    } catch (issue) {
      setError(issue.message || 'Nepavyko pridėti kategorijos.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <section aria-labelledby="admin-categories-title">
      <h1 id="admin-categories-title">Renginių kategorijos</h1>
      <form className="category-form" onSubmit={addCategory}>
        <label>
          Kategorijos pavadinimas
          <input name="name" value={name} onChange={event => setName(event.target.value)} maxLength={80} required />
        </label>
        <button type="submit" disabled={!categories || saving || !name.trim()}>Pridėti kategoriją</button>
      </form>
      {error && <p className="error" role="alert">{error}</p>}
      {notice && <p role="status">{notice}</p>}
      {!categories && !error && <p role="status">Įkeliamos kategorijos…</p>}
      {categories?.length === 0 && <p>Kategorijų kol kas nėra.</p>}
      {categories?.length > 0 && (
        <ul className="admin-items">
          {categories.map(category => <li className="admin-item" key={category.id}>{category.name}</li>)}
        </ul>
      )}
    </section>
  );
}
