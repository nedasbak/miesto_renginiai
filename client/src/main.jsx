import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { apiRequest } from './api.js';
import AuthForm from './AuthForm.jsx';
import ConcertPhoto from './ConcertPhoto.jsx';
import Icon from './Icon.jsx';
import AdminDashboard from './AdminDashboard.jsx';
import PublicEvents from './PublicEvents.jsx';
import SiteHeader from './SiteHeader.jsx';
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
    clearFeedback();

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
        setNotice('Paskyra sukurta. Įvesk slaptažodį ir prisijunk.');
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
      setLoginEmail('');
      setUser(null);
    } catch {
      setError('Nepavyko atsijungti.');
    } finally {
      setBusy(false);
    }
  }

  function clearFeedback() {
    setError('');
    setNotice('');
  }

  if (user) {
    const Dashboard = user.role === 'admin' ? AdminDashboard : UserEvents;
    return <Dashboard user={user} onLogout={logout} loggingOut={busy} logoutError={error} />;
  }

  return (
    <main className="auth-page">
      <ConcertPhoto />
      <SiteHeader>
        <a href="/renginiai">Visi renginiai <Icon name="arrow-up-right" /></a>
      </SiteHeader>
      <div className="auth-layout">
        {loading ? <p role="status">Tikrinama paskyra…</p> : (
          <AuthForm
            key={registering ? 'register' : 'login'}
            registering={registering}
            initialEmail={loginEmail}
            onSubmit={submitCredentials}
            onFill={clearFeedback}
            busy={busy}
            error={error}
            notice={notice}
          />
        )}
      </div>
    </main>
  );
}

const isPublicPage = /^\/renginiai\/?$/.test(window.location.pathname);
createRoot(document.getElementById('root')).render(isPublicPage ? <PublicEvents /> : <App />);
