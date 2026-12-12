// Prayer times, time zones and the Hijri calendar.
// Everything in the app that needs "what time is Fajr" goes through this file.

import { Coordinates, CalculationMethod, PrayerTimes, Madhab, HighLatitudeRule } from '../vendor/adhan.js';

export const METHODS = {
  NorthAmerica: 'ISNA (North America)',
  MuslimWorldLeague: 'Muslim World League',
  MoonsightingCommittee: 'Moonsighting Committee',
  Egyptian: 'Egyptian General Authority',
  Karachi: 'University of Islamic Sciences, Karachi',
  UmmAlQura: 'Umm al-Qura (Makkah)',
  Dubai: 'Dubai',
  Kuwait: 'Kuwait',
  Qatar: 'Qatar',
  Singapore: 'Singapore and Southeast Asia',
  Turkey: 'Diyanet (Turkey)',
  Tehran: 'Tehran',
};

export const PRAYERS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

const pad = (n) => String(n).padStart(2, '0');

// ---- plain calendar dates: { y, m, d } ----
export const keyOf = ({ y, m, d }) => `${y}-${pad(m)}-${pad(d)}`;
export const parseKey = (k) => {
  const [y, m, d] = k.split('-').map(Number);
  return { y, m, d };
};
export function addDays(ymd, n) {
  const dt = new Date(Date.UTC(ymd.y, ymd.m - 1, ymd.d + n));
  return { y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate() };
}
export function weekday(ymd) {
  return new Date(Date.UTC(ymd.y, ymd.m - 1, ymd.d)).getUTCDay();
}
export function daysBetween(a, b) {
  return Math.round((Date.UTC(b.y, b.m - 1, b.d) - Date.UTC(a.y, a.m - 1, a.d)) / 864e5);
}

// ---- time zones ----
const zoneFormatters = {};
function formatterFor(tz) {
  if (!zoneFormatters[tz]) {
    zoneFormatters[tz] = new Intl.DateTimeFormat('en-GB', {
      timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
    });
  }
  return zoneFormatters[tz];
}

export function deviceZone() {
  try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; } catch { return 'UTC'; }
}

export function safeZone(tz) {
  try { formatterFor(tz); return tz; } catch { return deviceZone(); }
}

// The wall-clock date and time in a zone for a given instant.
export function zoneParts(date, tz) {
  const o = {};
  for (const p of formatterFor(safeZone(tz)).formatToParts(date)) {
    if (p.type !== 'literal') o[p.type] = Number(p.value);
  }
  return { y: o.year, m: o.month, d: o.day, h: o.hour, min: o.minute, s: o.second };
}

export function todayIn(tz, now = new Date()) {
  const p = zoneParts(now, tz);
  return { y: p.y, m: p.m, d: p.d };
}

// Seconds since local midnight in the zone.
export function secondsNowIn(tz, now = new Date()) {
  const p = zoneParts(now, tz);
  return p.h * 3600 + p.min * 60 + p.s;
}

// The exact instant of a wall-clock time (minutes after midnight) on a calendar date in a zone.
export function zonedInstant(ymd, minutes, tz) {
  const wanted = Date.UTC(ymd.y, ymd.m - 1, ymd.d, 0, minutes);
  let guess = wanted;
  for (let i = 0; i < 2; i++) {
    const p = zoneParts(new Date(guess), tz);
    const shown = Date.UTC(p.y, p.m - 1, p.d, p.h, p.min);
    guess += wanted - shown;
  }
  return new Date(guess);
}

// ---- calculation method defaults ----
export function defaultMethod(tz = '') {
  const exact = {
    'Europe/Istanbul': 'Turkey', 'Asia/Riyadh': 'UmmAlQura', 'Asia/Dubai': 'Dubai', 'Asia/Muscat': 'Dubai',
    'Asia/Kuwait': 'Kuwait', 'Asia/Qatar': 'Qatar', 'Asia/Bahrain': 'Qatar', 'Asia/Tehran': 'Tehran',
    'Asia/Karachi': 'Karachi', 'Asia/Kolkata': 'Karachi', 'Asia/Dhaka': 'Karachi', 'Asia/Kabul': 'Karachi',
    'Asia/Colombo': 'Karachi', 'Asia/Singapore': 'Singapore', 'Asia/Kuala_Lumpur': 'Singapore',
    'Asia/Jakarta': 'Singapore', 'Asia/Brunei': 'Singapore', 'Europe/London': 'MoonsightingCommittee',
  };
  if (exact[tz]) return exact[tz];
  if (tz.startsWith('America/')) return 'NorthAmerica';
  if (tz.startsWith('Africa/')) return 'Egyptian';
  return 'MuslimWorldLeague';
}

export function defaultMadhab(tz = '') {
  return ['Asia/Karachi', 'Asia/Kolkata', 'Asia/Dhaka', 'Asia/Kabul', 'Europe/Istanbul'].includes(tz) ? 'hanafi' : 'shafi';
}

// ---- prayer times ----
// Returns minutes after local midnight for the given calendar date at the location.
// cfg: { method, madhab, offsets: { fajr, dhuhr, asr, maghrib, isha } }
export function prayerTimes(loc, ymd, cfg = {}) {
  const coords = new Coordinates(loc.lat, loc.lng);
  const make = CalculationMethod[cfg.method] || CalculationMethod[defaultMethod(loc.tz)];
  const params = make();
  params.madhab = cfg.madhab === 'hanafi' ? Madhab.Hanafi : Madhab.Shafi;
  params.highLatitudeRule = HighLatitudeRule.recommended(coords);
  const pt = new PrayerTimes(coords, new Date(ymd.y, ymd.m - 1, ymd.d), params);

  const off = cfg.offsets || {};
  const out = {};
  for (const name of ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha']) {
    const p = zoneParts(pt[name], loc.tz);
    const dayShift = daysBetween(ymd, { y: p.y, m: p.m, d: p.d });
    out[name] = dayShift * 1440 + p.h * 60 + p.min + (p.s >= 30 ? 1 : 0) + (Number(off[name]) || 0);
  }
  return out;
}

// ---- Hijri calendar ----
let hijriFormatter = null;
let hijriSupported = null;
function hijriFmt() {
  if (hijriSupported === null) {
    try {
      hijriFormatter = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
        timeZone: 'UTC', day: 'numeric', month: 'numeric', year: 'numeric',
      });
      hijriSupported = hijriFormatter.resolvedOptions().calendar === 'islamic-umalqura';
    } catch { hijriSupported = false; }
  }
  return hijriSupported ? hijriFormatter : null;
}

const HIJRI_MONTHS = ['Muharram', 'Safar', 'Rabi al-Awwal', 'Rabi al-Thani', 'Jumada al-Ula', 'Jumada al-Akhirah',
  'Rajab', 'Shaban', 'Ramadan', 'Shawwal', 'Dhul Qadah', 'Dhul Hijjah'];

// Fallback if the browser has no Hijri calendar: Umm al-Qura start of Ramadan 1448.
const FALLBACK_RAMADAN = { start: { y: 2027, m: 2, d: 8 }, days: 29, year: 1448 };

// adjust: days to shift for local moon sighting (+1 means your Ramadan starts a day later).
export function hijri(ymd, adjust = 0) {
  const g = addDays(ymd, -adjust);
  const f = hijriFmt();
  if (!f) {
    const n = daysBetween(FALLBACK_RAMADAN.start, g);
    if (n >= 0 && n < FALLBACK_RAMADAN.days) return { year: FALLBACK_RAMADAN.year, month: 9, day: n + 1, name: 'Ramadan' };
    return { year: null, month: null, day: null, name: '' };
  }
  const o = {};
  for (const p of f.formatToParts(new Date(Date.UTC(g.y, g.m - 1, g.d, 12)))) {
    if (p.type !== 'literal') o[p.type] = parseInt(p.value, 10);
  }
  return { year: o.year, month: o.month, day: o.day, name: HIJRI_MONTHS[o.month - 1] || '' };
}

// Where are we relative to Ramadan? Returns the current Ramadan if we are in it, otherwise the next one.
export function ramadanInfo(today, adjust = 0) {
  const h = hijri(today, adjust);
  if (h.month === 9) {
    const start = addDays(today, -(h.day - 1));
    return { inRamadan: true, day: h.day, start, daysUntil: 0, length: ramadanLength(start, adjust) };
  }
  for (let i = 1; i <= 400; i++) {
    const d = addDays(today, i);
    const hd = hijri(d, adjust);
    if (hd.month === 9 && hd.day === 1) {
      return { inRamadan: false, day: 0, start: d, daysUntil: i, length: ramadanLength(d, adjust) };
    }
  }
  return { inRamadan: false, day: 0, start: FALLBACK_RAMADAN.start, daysUntil: daysBetween(today, FALLBACK_RAMADAN.start), length: 30 };
}

function ramadanLength(start, adjust) {
  return hijri(addDays(start, 29), adjust).month === 9 ? 30 : 29;
}
