import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { apiRequest } from './api.js';
import PublicEvents from './PublicEvents.jsx';
import UserEvents from './UserEvents.jsx';
import './styles.css';

async function request(path, options) {
  const data = await apiRequest('/auth/' + path, options);
  return data?.user ?? null;
}

function App() {
  const [user, setUser] = useState(null);
  const [registering, setRegistering] = useState(() => /^\/registracija\/?$/.test(window.location.pathname));
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loginEmail, setLoginEmail] = useState('');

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

  async function submitCredentials(event) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError('');
    setNotice('');

    try {
      const account = await request(registering ? 'register' : 'login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(fields)
      });

      if (registering) {
        window.history.replaceState(null, '', '/');
        setRegistering(false);
        setLoginEmail(account.email);
        setNotice('Paskyra sukurta. Dabar galite prisijungti.');
      } else {
        setUser(account);
      }
    } catch (issue) {
      setError(issue.message || 'Nepavyko pateikti duomenų.');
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

  const formTitle = registering ? 'Registracija' : 'Prisijungimas';
  const submitLabel = registering ? 'Registruotis' : 'Prisijungti';

  if (user?.role === 'user') {
    return <UserEvents user={user} onLogout={logout} loggingOut={busy} logoutError={error} />;
  }

  return (
    <main className="auth-page">
      <header className="site-header">
        <span>Miesto renginiai</span>
        <a href="/renginiai">Renginiai</a>
      </header>
      <section aria-labelledby="page-title">
        <h1 id="page-title">{user?.name ?? formTitle}</h1>
        {error && <p className="error" role="alert">{error}</p>}
        {notice && <p role="status">{notice}</p>}
        {loading && <p role="status">Tikrinama sesija…</p>}
        {!loading && user && <button type="button" onClick={logout} disabled={busy}>Atsijungti</button>}
        {!loading && !user && (
          <>
            <form key={formTitle} onSubmit={submitCredentials}>
              {registering && (
                <label>
                  Vardas
                  <input name="name" autoComplete="name" maxLength={100} required />
                </label>
              )}
              <label>
                El. paštas
                <input name="email" type="email" autoComplete="username" maxLength={254} defaultValue={loginEmail} required />
              </label>
              <label>
                Slaptažodis
                <input
                  name="password"
                  type="password"
                  autoComplete={registering ? 'new-password' : 'current-password'}
                  minLength={registering ? 8 : undefined}
                  required
                />
              </label>
              <button type="submit" disabled={busy}>{busy ? 'Palaukite…' : submitLabel}</button>
            </form>
            <p className="auth-switch">
              <a href={registering ? '/' : '/registracija'}>
                {registering ? 'Grįžti į prisijungimą' : 'Sukurti paskyrą'}
              </a>
            </p>
          </>
        )}
      </section>
    </main>
  );
}

const isPublicPage = /^\/renginiai\/?$/.test(window.location.pathname);
createRoot(document.getElementById('root')).render(isPublicPage ? <PublicEvents /> : <App />);
