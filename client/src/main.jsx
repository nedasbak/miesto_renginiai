import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';

async function request(path, options) {
  const response = await fetch('/api/auth/' + path, options);

  if (response.status === 204) return null;

  const data = await response.json();
  if (!response.ok) throw new Error(data.error);

  return data.user;
}

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    request('session', { signal: controller.signal })
      .then(setUser)
      .catch(() => {
        if (!controller.signal.aborted) setError('Nepavyko patikrinti prisijungimo.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, []);

  async function submitLogin(event) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError('');

    try {
      const account = await request('login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(fields)
      });
      setUser(account);
    } catch (issue) {
      setError(issue.message || 'Nepavyko prisijungti.');
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    setBusy(true);
    setError('');

    try {
      await request('logout', { method: 'POST' });
      setUser(null);
    } catch {
      setError('Nepavyko atsijungti.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main>
      <header>Miesto renginiai</header>
      <section aria-labelledby="page-title">
        <h1 id="page-title">{user ? user.name : 'Prisijungimas'}</h1>
        {error && <p className="error" role="alert">{error}</p>}
        {loading && <p role="status">Tikrinama sesija…</p>}
        {!loading && user && <button type="button" onClick={logout} disabled={busy}>Atsijungti</button>}
        {!loading && !user && (
          <form onSubmit={submitLogin}>
            <label>
              El. paštas
              <input name="email" type="email" autoComplete="username" required />
            </label>
            <label>
              Slaptažodis
              <input name="password" type="password" autoComplete="current-password" required />
            </label>
            <button type="submit" disabled={busy}>{busy ? 'Jungiamasi…' : 'Prisijungti'}</button>
          </form>
        )}
      </section>
    </main>
  );
}

createRoot(document.getElementById('root')).render(<App />);
