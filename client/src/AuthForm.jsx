import React, { useState } from 'react';
import { demoAccounts } from '../../shared/demoAccounts.js';
import Icon from './Icon.jsx';

export default function AuthForm({ registering, initialEmail, onSubmit, onFill, busy, error, notice }) {
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);

  function fillAccount(account) {
    setEmail(account.email);
    setPassword(account.password);
    setVisible(false);
    onFill();
  }

  return (
    <form className="auth-ticket" aria-labelledby="page-title" onSubmit={onSubmit}>
      <div className="auth-fields">
        <div>
          <h1 id="page-title">{registering ? 'Sukurk paskyrą' : 'Prisijunk'}</h1>
          <p className="auth-switch">
            {registering ? 'Jau turi paskyrą? ' : 'Dar neturi paskyros? '}
            <a href={registering ? '/' : '/registracija'}>{registering ? 'Prisijunk' : 'Registruokis'}</a>
          </p>
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        {notice && <p role="status">{notice}</p>}
        {registering && (
          <label>
            Vardas
            <span className="auth-input">
              <Icon name="user-round" />
              <input name="name" autoComplete="name" placeholder="Tavo vardas" maxLength={100} required />
            </span>
          </label>
        )}
        <label>
          El. paštas
          <span className="auth-input">
            <Icon name="mail" />
            <input
              name="email"
              type="email"
              autoComplete="username"
              placeholder="vardas@pastas.lt"
              maxLength={254}
              value={email}
              onChange={event => setEmail(event.target.value)}
              required
            />
          </span>
        </label>
        <div className="password-field">
          <label htmlFor="password">Slaptažodis</label>
          <div className="auth-input">
            <Icon name="lock-keyhole" />
            <input
              id="password"
              name="password"
              type={visible ? 'text' : 'password'}
              autoComplete={registering ? 'new-password' : 'current-password'}
              minLength={registering ? 8 : undefined}
              placeholder={registering ? 'Bent 8 simboliai' : 'Įvesk slaptažodį'}
              value={password}
              onChange={event => setPassword(event.target.value)}
              required
            />
            <button
              type="button"
              className="password-toggle"
              aria-label={visible ? 'Slėpti slaptažodį' : 'Rodyti slaptažodį'}
              onClick={() => setVisible(!visible)}
            >
              <Icon name={visible ? 'eye-off' : 'eye'} />
            </button>
          </div>
        </div>
        <button type="submit" disabled={busy}>
          {busy ? 'Palauk…' : registering ? 'Registruotis' : 'Prisijungti'}
          <Icon name="arrow-right" />
        </button>
      </div>
      {!registering && (
        <div className="demo-accounts" role="group" aria-labelledby="demo-heading">
          <svg className="ticket-tear" viewBox="0 0 460 24" preserveAspectRatio="none" aria-hidden="true">
            <path fill="white" d="M0 0H460a12 12 0 0 0 0 24H0A12 12 0 0 0 0 0Z" />
            <path stroke="#cecbdc" strokeWidth="1.5" strokeDasharray="5 6" d="M25 12H435" />
          </svg>
          <h2 id="demo-heading">Bandomosios paskyros</h2>
          <div className="demo-options">
            {demoAccounts.map(account => {
              const isAdmin = account.role === 'admin';
              const selected = email === account.email && password === account.password;
              return (
                <button
                  type="button"
                  key={account.role}
                  onClick={() => fillAccount(account)}
                  disabled={busy}
                  aria-pressed={selected}
                >
                  <Icon name={selected ? 'check' : isAdmin ? 'shield-check' : 'user-round'} size={18} />
                  {isAdmin ? 'Administratorius' : 'Vartotojas'}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </form>
  );
}
