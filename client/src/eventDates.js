export const eventTimeZone = 'Europe/Vilnius';

const eventDate = new Intl.DateTimeFormat('lt-LT', {
  dateStyle: 'long',
  timeStyle: 'short',
  timeZone: eventTimeZone
});

export function formatEventDate(value) {
  return eventDate.format(new Date(value));
}
