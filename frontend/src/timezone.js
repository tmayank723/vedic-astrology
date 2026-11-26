import tzLookup from 'tz-lookup';

const preferredTimeZoneNames = {
  'Asia/Calcutta': 'Asia/Kolkata'
};

function preferredTimeZoneName(timeZone) {
  return preferredTimeZoneNames[timeZone] || timeZone;
}

export function getLocalTimeZone() {
  return preferredTimeZoneName(Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC');
}

export function getTimeZoneForCoordinates(latitude, longitude) {
  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90
    || !Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
    throw new Error('Choose a valid location to detect its time zone.');
  }
  return preferredTimeZoneName(tzLookup(latitude, longitude));
}

function getOffsetAtInstant(timeZone, instant) {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    timeZoneName: 'longOffset'
  });
  const offsetText = formatter.formatToParts(new Date(instant))
    .find((part) => part.type === 'timeZoneName')?.value;
  if (offsetText === 'GMT' || offsetText === 'UTC') return 0;

  const match = /^(?:GMT|UTC)([+-])(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(offsetText || '');
  if (!match) throw new Error(`Could not determine the UTC offset for ${timeZone}.`);

  const [, sign, hours, minutes, seconds = '0'] = match;
  const totalMinutes = Number(hours) * 60 + Number(minutes) + Number(seconds) / 60;
  return Math.round((sign === '-' ? -1 : 1) * totalMinutes);
}

export function getUtcOffsetMinutes(timeZone, dateString, timeString) {
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateString || '');
  const timeMatch = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(timeString || '');
  if (!dateMatch || !timeMatch) {
    throw new Error('Enter a valid local date and time to calculate the time-zone offset.');
  }

  const [, year, month, day] = dateMatch.map(Number);
  const [, hour, minute] = timeMatch.map(Number);
  const localAsUtc = Date.UTC(year, month - 1, day, hour, minute);
  const localDate = new Date(localAsUtc);
  if (localDate.getUTCFullYear() !== year || localDate.getUTCMonth() !== month - 1
    || localDate.getUTCDate() !== day) {
    throw new Error('Enter a valid local date and time to calculate the time-zone offset.');
  }

  const initialOffset = getOffsetAtInstant(timeZone, localAsUtc);
  const utcInstant = localAsUtc - initialOffset * 60_000;
  return getOffsetAtInstant(timeZone, utcInstant);
}
