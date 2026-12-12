// Saving and loading. Everything stays on the person's own device.
// If the browser blocks storage, the app still works for the session.

const KEY = 'ramadan-rhythm.v1';

export function emptyState() {
  return {
    schema: 2,               // 2: preview days keep their own logs
    ready: false,            // has setup been completed
    location: null,          // { name, country, lat, lng, tz }
    profile: {},             // see DEFAULT_PROFILE in plan.js
    prayer: { method: null, madhab: null, offsets: {}, hijriAdjust: 0 },
    view: { mode: 'ramadan', day: 1 },   // ramadan preview day, or 'today' for a practice fast
    logs: {},                // keyed by date, e.g. "2027-02-08"
    sample: false,           // true while sample data is loaded
  };
}

let memory = null;

export function load() {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) return { ...emptyState(), schema: 1, ...JSON.parse(raw) };
  } catch { /* storage unavailable: fall through */ }
  return memory ? JSON.parse(memory) : emptyState();
}

export function save(state) {
  const raw = JSON.stringify(state);
  memory = raw;
  try { window.localStorage.setItem(KEY, raw); } catch { /* keep going in memory */ }
}

export function clear() {
  memory = null;
  try { window.localStorage.removeItem(KEY); } catch { /* nothing to do */ }
}

export function emptyLog() {
  return { done: {}, water: 0, energy: [], suhoor: null, iftar: null, reflect: null, closed: false, edited: false };
}

export function logFor(state, dateKey) {
  if (!state.logs[dateKey]) state.logs[dateKey] = emptyLog();
  return state.logs[dateKey];
}
