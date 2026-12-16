import React from 'react';

export function Brand() {
  return (
    <a className="site-brand" href="/renginiai">
      <img src="/media/ticket.svg" alt="" width="50" height="50" />
      Miesto renginiai
    </a>
  );
}

export default function SiteHeader({ children }) {
  return (
    <header className="site-header">
      <Brand />
      <nav className="site-nav" aria-label="Svetainės navigacija">
        {children}
      </nav>
    </header>
  );
}
