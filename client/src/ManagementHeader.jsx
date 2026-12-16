import React from 'react';

export default function ManagementHeader({ user, onLogout, loggingOut }) {
  return (
    <header className="site-header">
      <span>Miesto renginiai</span>
      <nav className="management-actions" aria-label="Paskyros veiksmai">
        <a href="/renginiai">Renginiai</a>
        <span className="account-name">{user.name}</span>
        <button type="button" onClick={onLogout} disabled={loggingOut}>Atsijungti</button>
      </nav>
    </header>
  );
}
