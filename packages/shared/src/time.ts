import { DISPLAY_TIME_ZONE } from './constants.js';

const formatter = new Intl.DateTimeFormat('en-IN', {
  timeZone: DISPLAY_TIME_ZONE,
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

/** Formats a UTC instant for people: "17 Nov 2026, 14:35 IST". Used by the UI and (later) emails. */
export function formatDisplayTime(value: Date | string): string {
  const date = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return 'invalid date';
  return `${formatter.format(date)} IST`;
}
