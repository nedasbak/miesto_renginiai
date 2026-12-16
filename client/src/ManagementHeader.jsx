import React from 'react';
import { Brand } from './SiteHeader.jsx';
import Icon from './Icon.jsx';
import ConcertPhoto from './ConcertPhoto.jsx';

export default function ManagementHeader({ user, onLogout, loggingOut, children }) {
  return (
    <header className="management-sidebar">
      <ConcertPhoto />
      <Brand />
      {children}
      <div className="management-actions">
        <a href="/renginiai">Visi renginiai <Icon name="arrow-up-right" /></a>
        <span className="account-name">{user.name}</span>
        <button type="button" onClick={onLogout} disabled={loggingOut}>
          <Icon name="log-out" size={18} /> Atsijungti
        </button>
      </div>
    </header>
  );
}
