import React, { useEffect, useState } from 'react';
import { apiJson, apiRequest } from './api.js';

export default function AdminUsers() {
  const [accounts, setAccounts] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    apiRequest('/admin/users', { signal: controller.signal })
      .then(data => {
        if (!controller.signal.aborted) setAccounts(data.users);
      })
      .catch(() => {
        if (!controller.signal.aborted) setError('Nepavyko įkelti vartotojų.');
      });

    return () => controller.abort();
  }, []);

  async function blockUser(account) {
    setSaving(true);
    setError('');
    setNotice('');

    try {
      const { user } = await apiJson('/admin/users/' + account.id, 'PATCH', { isBlocked: true });
      setAccounts(previous => previous.map(item => item.id === user.id ? user : item));
      setSelectedId(null);
      setNotice('Vartotojas užblokuotas.');
    } catch (issue) {
      setError(issue.message || 'Nepavyko užblokuoti vartotojo.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <section aria-labelledby="admin-users-title">
      <h1 id="admin-users-title">Vartotojai</h1>
      {error && <p className="error" role="alert">{error}</p>}
      {notice && <p role="status">{notice}</p>}
      {!accounts && !error && <p role="status">Įkeliami vartotojai…</p>}
      {accounts?.length === 0 && <p>Registruotų vartotojų kol kas nėra.</p>}
      {accounts?.length > 0 && (
        <ul className="admin-items">
          {accounts.map(account => (
            <li className="admin-item" key={account.id}>
              <div>
                <h2>{account.name}</h2>
                <p>{account.email}</p>
              </div>
              <div className="management-event-actions">
                <span className={'event-status ' + (account.isBlocked ? 'event-status-blocked' : 'event-status-approved')}>
                  {account.isBlocked ? 'Užblokuotas' : 'Aktyvus'}
                </span>
                {!account.isBlocked && selectedId !== account.id && (
                  <button
                    className="danger-button"
                    type="button"
                    aria-label={'Blokuoti vartotoją ' + account.name}
                    onClick={() => setSelectedId(account.id)}
                    disabled={saving}
                  >Blokuoti</button>
                )}
                {!account.isBlocked && selectedId === account.id && (
                  <>
                    <button className="secondary-button" type="button" onClick={() => setSelectedId(null)} disabled={saving}>Atšaukti</button>
                    <button className="danger-button" type="button" onClick={() => blockUser(account)} disabled={saving}>Patvirtinti blokavimą</button>
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
