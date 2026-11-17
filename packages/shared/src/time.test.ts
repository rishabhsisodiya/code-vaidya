import { describe, expect, it } from 'vitest';
import { formatDisplayTime } from './time.js';

describe('formatDisplayTime', () => {
  it('shows UTC instants in Asia/Kolkata (UTC+5:30)', () => {
    expect(formatDisplayTime('2026-11-17T09:05:00.000Z')).toBe('17 Nov 2026, 14:35 IST');
  });

  it('crosses the date line correctly', () => {
    expect(formatDisplayTime(new Date('2026-11-17T20:00:00.000Z'))).toBe('18 Nov 2026, 01:30 IST');
  });

  it('does not throw on garbage', () => {
    expect(formatDisplayTime('not a date')).toBe('invalid date');
  });
});
