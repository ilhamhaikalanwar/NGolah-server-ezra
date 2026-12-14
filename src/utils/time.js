const DEFAULT_TZ = 'Asia/Jakarta';

/**
 * Format a Unix timestamp (seconds) or Date into WIB (HH:mm).
 * @param {number|Date} input
 * @param {string} timeZone
 * @returns {string}
 */
export function formatWibTime(input, timeZone = DEFAULT_TZ) {
  const date = typeof input === 'number' ? new Date(input * 1000) : input;
  return new Intl.DateTimeFormat('id-ID', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
}

/**
 * Format a Date or ISO date string into Indonesian date format (e.g. "Senin, 14 Des 2026").
 * @param {number|Date|string} input
 * @param {string} timeZone
 * @returns {string}
 */
export function formatIndonesianDate(input, timeZone = DEFAULT_TZ) {
  const date =
    typeof input === 'number'
      ? new Date(input * 1000)
      : typeof input === 'string'
        ? new Date(input)
        : input;

  return new Intl.DateTimeFormat('id-ID', {
    timeZone,
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

/**
 * Get YYYY-MM-DD string in target timezone for an offset in days from today.
 * @param {number} dayOffset
 * @param {string} timeZone
 * @returns {string}
 */
export function getDateStringInTz(dayOffset = 0, timeZone = DEFAULT_TZ) {
  const now = new Date();
  const target = new Date(now.getTime() + dayOffset * 86400 * 1000);
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(target);

  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return `${map.year}-${map.month}-${map.day}`;
}

/**
 * Get start and end Unix timestamps (seconds) for a day offset in WIB (UTC+7).
 * @param {number} dayOffset 0 = today, 1 = tomorrow, etc.
 * @returns {{ start: number, end: number, dateStr: string }}
 */
export function getWibDayRange(dayOffset = 0) {
  const dateStr = getDateStringInTz(dayOffset, DEFAULT_TZ);
  const startMs = Date.parse(`${dateStr}T00:00:00+07:00`);
  const endMs = Date.parse(`${dateStr}T23:59:59+07:00`);
  return {
    start: Math.floor(startMs / 1000),
    end: Math.floor(endMs / 1000),
    dateStr,
  };
}
