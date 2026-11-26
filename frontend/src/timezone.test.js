import assert from 'node:assert/strict';
import test from 'node:test';
import { getLocalTimeZone, getTimeZoneForCoordinates, getUtcOffsetMinutes } from './timezone.js';

test('detects IANA time zones from selected place coordinates', () => {
  assert.equal(getTimeZoneForCoordinates(22.5726, 88.3639), 'Asia/Kolkata');
  assert.equal(getTimeZoneForCoordinates(26.776, 79.023), 'Asia/Kolkata');
  assert.equal(getTimeZoneForCoordinates(40.7128, -74.006), 'America/New_York');
  if (Intl.DateTimeFormat().resolvedOptions().timeZone === 'Asia/Calcutta') {
    assert.equal(getLocalTimeZone(), 'Asia/Kolkata');
  }
});

test('calculates the offset for the entered local date and time, including daylight saving', () => {
  assert.equal(getUtcOffsetMinutes('America/New_York', '2026-01-15', '12:00'), -300);
  assert.equal(getUtcOffsetMinutes('America/New_York', '2026-07-15', '12:00'), -240);
  assert.equal(getUtcOffsetMinutes('Asia/Kolkata', '2026-07-15', '12:00'), 330);
});
