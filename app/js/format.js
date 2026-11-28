// Formatting helpers shared by every page: money in the chosen currency,
// dates, percentages and HTML escaping. Amounts are stored in US dollars and
// converted only when they are shown.

export const RATES = { USD: 1, EUR: 0.92, CNY: 7.1 };
const SYMBOL = { USD: '$', EUR: '€', CNY: '¥' };

let currency = 'USD';

export function setCurrency(code) {
  currency = RATES[code] ? code : 'USD';
}

export function getCurrency() {
  return currency;
}

/** Converts a stored USD amount into the display currency. */
export function toDisplay(usd) {
  return usd * RATES[currency];
}

/** Converts an amount typed in the display currency back to USD. */
export function fromDisplay(value) {
  return Math.round((Number(value) / RATES[currency]) * 100) / 100;
}

export function money(usd, opts = {}) {
  const v = toDisplay(usd);
  const digits = opts.whole ? 0 : 2;
  const abs = Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });
  const sign = v < 0 ? '−' : opts.plus && v > 0 ? '+' : '';
  return sign + SYMBOL[currency] + abs;
}

/** Short money for chart axes: $1.2k, ¥45k. */
export function moneyShort(usd) {
  const v = toDisplay(usd);
  const a = Math.abs(v);
  const s = a >= 1e6 ? (a / 1e6).toFixed(1) + 'M' : a >= 1e4 ? Math.round(a / 1e3) + 'k' : a >= 1e3 ? (a / 1e3).toFixed(1) + 'k' : String(Math.round(a));
  return (v < 0 ? '−' : '') + SYMBOL[currency] + s;
}

export function pct(x, digits = 0) {
  return (x * 100).toFixed(digits) + '%';
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** '2026-11-05' -> 'Nov 5' */
export function shortDate(iso) {
  const [, m, d] = iso.split('-');
  return MONTHS[Number(m) - 1] + ' ' + Number(d);
}

/** '2026-11' -> 'Nov' or 'Nov 2026' */
export function monthLabel(ym, long = false) {
  const [y, m] = ym.split('-');
  return long ? MONTHS_LONG[Number(m) - 1] + ' ' + y : MONTHS[Number(m) - 1];
}

export function weekday(iso) {
  return WEEKDAYS[new Date(iso + 'T12:00:00Z').getUTCDay()];
}

export function weekdayIndex(iso) {
  return new Date(iso + 'T12:00:00Z').getUTCDay();
}

export function daysBetween(a, b) {
  return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5);
}

export function addMonths(ym, n) {
  const [y, m] = ym.split('-').map(Number);
  const t = y * 12 + (m - 1) + n;
  return Math.floor(t / 12) + '-' + String((t % 12) + 1).padStart(2, '0');
}

export function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
}

export function round2(x) {
  return Math.round(x * 100) / 100;
}
