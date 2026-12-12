// The conductor: holds the saved state, works out today's plan, draws the current screen,
// and handles every tap. Each screen lives in its own file under js/views.

import * as store from './store.js';
import {
  prayerTimes, ramadanInfo, todayIn, secondsNowIn, addDays, keyOf, weekday,
  defaultMethod, defaultMadhab, deviceZone,
} from './prayer.js';
import { buildPlan, position, ROUTINE_HOURS } from './plan.js';
import { isLowEnergy, sampleLogs } from './insights.js';
import { CITIES, findCities, guessCity } from './cities.js';
import { esc, act, countdown, fromTimeInput } from './ui.js';
import { renderToday } from './views/today.js';
import { renderCheckin } from './views/checkin.js';
import { renderWeek } from './views/week.js';
import { renderSetup } from './views/setup.js';

const TABS = [
  { id: 'today', label: 'Today' },
  { id: 'checkin', label: 'Check in' },
  { id: 'week', label: 'Week' },
  { id: 'setup', label: 'Setup' },
];

const root = document.getElementById('app');
let S = store.load();
let ctx = null;
const ui = { tab: 'today', openRef: null, cityQuery: '', cityResults: [], locMessage: '', confirmReset: false };

const fallbackCity = () => guessCity(deviceZone()) || CITIES.find((c) => c.name === 'Makkah');
if (!S.location) S.location = { ...fallbackCity() };

const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

// ---- work out everything the screens need ----
function context() {
  const loc = S.location;
  const now = new Date();
  const today = todayIn(loc.tz, now);
  const todayKey = keyOf(today);
  const cfg = {
    method: S.prayer.method || defaultMethod(loc.tz),
    madhab: S.prayer.madhab || defaultMadhab(loc.tz),
    offsets: S.prayer.offsets || {},
  };
  const ram = ramadanInfo(today, Number(S.prayer.hijriAdjust) || 0);

  let mode;
  let planDate = today;
  let ramDay = 0;
  if (ram.inRamadan) {
    mode = 'live';
    ramDay = ram.day;
  } else if (S.view.mode === 'today') {
    mode = 'practice';
  } else {
    mode = 'preview';
    ramDay = clamp(Number(S.view.day) || 1, 1, ram.length);
    planDate = addDays(ram.start, ramDay - 1);
  }

  const times = prayerTimes(loc, planDate, cfg);
  const todayTimes = mode === 'preview' ? prayerTimes(loc, today, cfg) : times;
  const nextFajr = prayerTimes(loc, addDays(planDate, 1), cfg).fajr;
  const plan = buildPlan({
    times, nextFajr, profile: S.profile,
    lowEnergy: isLowEnergy(S, todayKey),
    ramadan: mode !== 'practice',
    friday: weekday(planDate) === 5,
  });

  const nowSec = secondsNowIn(loc.tz, now);
  const nowMin = nowSec / 60;
  const phase = nowMin >= times.fajr && nowMin < times.maghrib ? 'fast' : 'eat';
  const targetMin = phase === 'fast' ? times.maghrib : nowMin < times.fajr ? times.fajr : nextFajr + 1440;

  return {
    S, ui, loc, today, todayKey, ram, mode, ramDay, planDate, times, todayTimes, plan, nowMin, phase,
    target: { min: targetMin, sec: targetMin * 60 - nowSec },
    log: S.logs[todayKey] || store.emptyLog(),
    pos: position(plan.blocks, nowMin),
  };
}

// ---- draw ----
function render() {
  ctx = context();
  const first = !S.ready;
  const tab = first ? 'setup' : ui.tab;
  const view = tab === 'checkin' ? renderCheckin(ctx)
    : tab === 'week' ? renderWeek(ctx)
      : tab === 'setup' ? renderSetup(ctx, first)
        : renderToday(ctx);

  const active = document.activeElement;
  const focusKey = active && active.dataset ? active.dataset.k : null;
  const scroll = window.scrollY;

  document.body.dataset.phase = ctx.phase;
  const theme = document.querySelector('meta[name="theme-color"]');
  if (theme) theme.setAttribute('content', ctx.phase === 'fast' ? '#FFB800' : '#2F45FF');

  root.innerHTML = `<main class="view view-${tab}">${view}</main>${first ? '' : tabBar(tab)}`;

  if (focusKey) {
    const again = root.querySelector(`[data-k="${CSS.escape(focusKey)}"]`);
    if (again) again.focus({ preventScroll: true });
  }
  window.scrollTo(0, scroll);
  signature = sign(ctx);
}

function tabBar(current) {
  return `<nav class="tabs" aria-label="Sections">${TABS.map((t) => `
    <button type="button" ${act('nav', t.id)} ${t.id === current ? 'aria-current="page"' : ''}>${esc(t.label)}</button>`).join('')}</nav>`;
}

// ---- change the saved state ----
function writeLog() {
  return store.logFor(S, ctx.todayKey);
}

function toggleIn(list, id) {
  const i = list.indexOf(id);
  if (i >= 0) list.splice(i, 1); else list.push(id);
}

function togglePlate(kind, id) {
  const log = writeLog();
  if (!log[kind]) log[kind] = { tags: [] };
  const tags = log[kind].tags;
  const exclusive = { skipped: null, stuffed: 'room', room: 'stuffed' };
  if (id === 'skipped' && !tags.includes('skipped')) tags.length = 0;
  else if (tags.includes('skipped')) tags.splice(tags.indexOf('skipped'), 1);
  if (exclusive[id] && tags.includes(exclusive[id])) tags.splice(tags.indexOf(exclusive[id]), 1);
  toggleIn(tags, id);
  if (!tags.length) log[kind] = null;
}

function setLocation(city) {
  S.location = { name: city.name, country: city.country || '', lat: city.lat, lng: city.lng, tz: city.tz };
  S.prayer.method = null;
  S.prayer.madhab = null;
  S.prayer.offsets = {};
  ui.cityQuery = '';
  ui.cityResults = [];
}

function energyMoment(c) {
  if (c.nowMin < c.times.dhuhr) return 'Morning';
  if (c.nowMin < c.times.asr) return 'Midday';
  if (c.nowMin < c.times.maghrib) return 'Afternoon';
  return 'Evening';
}

const actions = {
  nav(tab) {
    ui.tab = tab;
    ui.openRef = null;
    ui.confirmReset = false;
    try { if (window.location.hash !== `#${tab}`) window.location.hash = tab; } catch { /* hash not available */ }
    window.scrollTo(0, 0);
  },
  toggle(id) {
    const log = writeLog();
    if (log.done[id]) delete log.done[id]; else log.done[id] = true;
  },
  water(n) {
    const log = writeLog();
    const count = Number(n);
    log.water = log.water === count ? count - 1 : count;
  },
  energy(n) {
    const log = writeLog();
    const last = log.energy[log.energy.length - 1];
    const level = Number(n);
    if (last && ctx.nowMin - last.min >= 0 && ctx.nowMin - last.min < 45) last.level = level;
    else log.energy.push({ at: energyMoment(ctx), min: Math.round(ctx.nowMin), level, tags: [] });
  },
  energytag(id) {
    const log = writeLog();
    const last = log.energy[log.energy.length - 1];
    if (last) toggleIn(last.tags, id);
  },
  'plate-suhoor': (id) => togglePlate('suhoor', id),
  'plate-iftar': (id) => togglePlate('iftar', id),
  helper(id) {
    const log = writeLog();
    if (!log.reflect) log.reflect = { tags: [], note: '' };
    toggleIn(log.reflect.tags, id);
  },
  ref(id) { ui.openRef = ui.openRef === id ? null : id; },
  mode(m) { S.view.mode = m; },
  day(delta) { S.view.day = clamp((Number(S.view.day) || 1) + Number(delta), 1, ctx.ram.length); },
  routine(id) {
    S.profile.routine = id;
    if (ROUTINE_HOURS[id]) [S.profile.workStart, S.profile.workEnd] = ROUTINE_HOURS[id];
  },
  activity(id) { S.profile.activity = id; },
  goal(id) { S.profile.goal = id; },
  taraweeh(id) { S.profile.taraweeh = id; },
  madhab(id) { S.prayer.madhab = id; },
  hijri(v) { S.prayer.hijriAdjust = Number(v) || 0; },
  city(i) {
    const city = ui.cityResults[Number(i)];
    if (city) { setLocation(city); ui.locMessage = ''; }
  },
  locate() {
    const fail = () => { ui.locMessage = 'Location is not available here. Search for your city instead.'; };
    if (!navigator.geolocation) return fail();
    return new Promise((resolve) => {
      try {
        navigator.geolocation.getCurrentPosition((pos) => {
          setLocation({
            name: 'My location', country: '',
            lat: Math.round(pos.coords.latitude * 1000) / 1000,
            lng: Math.round(pos.coords.longitude * 1000) / 1000,
            tz: deviceZone(),
          });
          ui.locMessage = 'Using your current location.';
          resolve();
        }, () => { fail(); resolve(); }, { timeout: 8000, maximumAge: 600000 });
      } catch { fail(); resolve(); }
    });
  },
  finish() {
    S.ready = true;
    actions.nav('today');
  },
  sample(what) {
    if (what === 'load') {
      const logs = sampleLogs(ctx.todayKey);
      for (const [key, log] of Object.entries(logs)) if (!S.logs[key]) S.logs[key] = log;
      S.sample = true;
    } else {
      for (const key of Object.keys(S.logs)) if (S.logs[key].sample) delete S.logs[key];
      S.sample = false;
    }
  },
  reset(step) {
    if (step === 'ask') { ui.confirmReset = true; return; }
    ui.confirmReset = false;
    if (step !== 'yes') return;
    store.clear();
    S = store.emptyState();
    S.location = { ...fallbackCity() };
    ui.tab = 'today';
    window.scrollTo(0, 0);
  },
};

root.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  const fn = actions[el.dataset.act];
  if (!fn) return;
  Promise.resolve(fn(el.dataset.arg)).then(() => { store.save(S); render(); });
});

// Typing in the city box updates only the result list, so the keyboard stays open.
root.addEventListener('input', (e) => {
  const field = e.target.dataset ? e.target.dataset.field : null;
  if (field === 'city') {
    ui.cityQuery = e.target.value;
    ui.cityResults = findCities(ui.cityQuery);
    const list = document.getElementById('city-results');
    if (list) {
      list.innerHTML = ui.cityResults.map((city, i) => `
        <li><button type="button" ${act('city', i)}>${esc(city.name)}<small>${esc(city.country)}</small></button></li>`).join('')
        || (ui.cityQuery.trim().length > 1 ? '<li class="quiet">No match in the built-in list. Try the nearest big city, or use your current location.</li>' : '');
    }
  } else if (field === 'note') {
    const log = writeLog();
    if (!log.reflect) log.reflect = { tags: [], note: '' };
    log.reflect.note = e.target.value.slice(0, 500);
    store.save(S);
  }
});

root.addEventListener('change', (e) => {
  const field = e.target.dataset ? e.target.dataset.field : null;
  if (!field || field === 'city' || field === 'note') return;
  if (field === 'workStart' || field === 'workEnd') S.profile[field] = fromTimeInput(e.target.value);
  else if (field === 'method') S.prayer.method = e.target.value;
  else if (field.startsWith('offset-')) {
    S.prayer.offsets[field.slice(7)] = clamp(Math.round(Number(e.target.value) || 0), -30, 30);
  }
  store.save(S);
  render();
});

// ---- keep the clock moving ----
let signature = '';
function sign(c) {
  return [c.phase, c.todayKey, c.pos.current && c.pos.current.id, c.pos.next && c.pos.next.id, Math.floor(c.nowMin / 5)].join('|');
}

setInterval(() => {
  if (!ctx || !S.ready) return;
  const nowSec = secondsNowIn(ctx.loc.tz);
  const cd = document.getElementById('cd');
  if (cd) cd.textContent = countdown(ctx.target.min * 60 - nowSec);
  const needle = document.getElementById('needle');
  if (needle) needle.setAttribute('x', String((nowSec / 86400) * 960 - 2));
  const typing = document.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
  if (ui.tab === 'today' && !typing && nowSec % 20 === 0 && sign(context()) !== signature) render();
}, 1000);

function tabFromHash() {
  const id = (window.location.hash || '').replace('#', '');
  return TABS.some((t) => t.id === id) ? id : null;
}
window.addEventListener('hashchange', () => {
  const id = tabFromHash();
  if (id && id !== ui.tab) { ui.tab = id; ui.openRef = null; render(); window.scrollTo(0, 0); }
});
document.addEventListener('visibilitychange', () => { if (!document.hidden) render(); });

ui.tab = tabFromHash() || 'today';
render();
