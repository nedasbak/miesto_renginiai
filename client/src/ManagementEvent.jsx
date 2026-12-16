import React from 'react';
import { formatEventDate } from './eventDates.js';

const eventStatuses = {
  pending: 'Laukia patvirtinimo',
  approved: 'Patvirtintas',
  blocked: 'Užblokuotas'
};

export default function ManagementEvent({ event, categoryName, children }) {
  return (
    <li className="management-event">
      <img src={event.imageUrl} alt="" loading="lazy" />
      <div className="management-event-info">
        <p className="event-category">{categoryName}</p>
        <h2>{event.title}</h2>
        <time dateTime={event.startsAt}>{formatEventDate(event.startsAt)}</time>
        <p>{event.location}</p>
      </div>
      <div className="management-event-actions">
        <span className={'event-status event-status-' + event.status}>{eventStatuses[event.status]}</span>
        {children}
      </div>
    </li>
  );
}
