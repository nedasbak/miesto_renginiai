const eventTimeZone = 'Europe/Vilnius';

const eventDate = new Intl.DateTimeFormat('lt-LT', {
  dateStyle: 'long',
  timeStyle: 'short',
  timeZone: eventTimeZone
});
const zoneOffset = new Intl.DateTimeFormat('en-GB', { timeZone: eventTimeZone, timeZoneName: 'longOffset' });
const inputDate = new Intl.DateTimeFormat('en-GB', {
  timeZone: eventTimeZone,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23'
});

function offsetAt(date) {
  const offset = zoneOffset.formatToParts(date).find(part => part.type === 'timeZoneName').value;
  const [hours = 0, minutes = 0, seconds = 0] = offset.slice(4).split(':').map(Number);
  const direction = offset.startsWith('GMT-') ? -1 : 1;

  return direction * (hours * 3600 + minutes * 60 + seconds) * 1000;
}

export function formatEventDate(value) {
  return eventDate.format(new Date(value));
}

export function formatEventDateInput(value) {
  const { year, month, day, hour, minute } = Object.fromEntries(
    inputDate.formatToParts(new Date(value)).map(part => [part.type, part.value])
  );

  return year + '-' + month + '-' + day + 'T' + hour + ':' + minute;
}

export function parseEventDateInput(value) {
  const timestamp = new Date(value + 'Z').getTime();
  if (!Number.isFinite(timestamp)) return null;

  const day = 24 * 60 * 60 * 1000;
  const offsets = [offsetAt(new Date(timestamp - day)), offsetAt(new Date(timestamp + day))];
  const matches = offsets.map(offset => new Date(timestamp - offset))
    .filter(date => formatEventDateInput(date) === value)
    .sort((a, b) => a - b);

  return matches[0]?.toISOString() ?? null;
}

export function eventDateBoundary(value, nextDay = false) {
  const midnight = new Date(value + 'T00:00:00Z');
  if (nextDay) midnight.setUTCDate(midnight.getUTCDate() + 1);

  return new Date(midnight.getTime() - offsetAt(midnight)).toISOString();
}
