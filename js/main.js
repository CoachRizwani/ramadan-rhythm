// The conductor: holds the saved state, works out the plan for the day being viewed,
// draws the current screen, and handles every tap. Each screen lives in its own file under js/views.

import * as store from './store.js';
import {
  prayerTimes, ramadanInfo, todayIn, secondsNowIn, addDays, keyOf, weekday,
  defaultMethod, defaultMadhab, deviceZone,
} from './prayer.js';
import { buildPlan, position, phaseOf, ROUTINE_HOURS } from './plan.js';
import { buildCalendar } from './calendar.js';
import { isLowEnergy, sampleLogs } from './insights.js';
import { carryOver } from './carry.js';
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

// Taps that change a day's log. Making one on a wrapped-up day reopens it.
const LOG_EDITS = new Set(['toggle', 'water', 'energy', 'energytag', 'plate-suhoor', 'plate-iftar', 'helper']);

const root = document.getElementById('app');
let S = store.load();
let ctx = null;
const ui = { tab: 'today', openRef: null, cityQuery: '', cityResults: [], locMessage: '', calMessage: '', confirmReset: false, liveDay: null };

const fallbackCity = () => guessCity(deviceZone()) || CITIES.find((c) => c.name === 'Makkah');
if (!S.location) S.location = { ...fallbackCity() };

const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

// ---- bring older saved data up to date ----
function migrate() {
  if (S.schema === 2) return;
  const today = todayIn(S.location.tz);
  const ram = ramadanInfo(today, Number(S.prayer.hijriAdjust) || 0);
  // Version 1 kept one log per calendar day. Preview days now keep their own.
  for (const key of Object.keys(S.logs)) if (S.logs[key].sample) delete S.logs[key];
  S.sample = false;
  const todayKey = keyOf(today);
  if (!ram.inRamadan && S.view.mode !== 'today' && S.logs[todayKey]) {
    const day = clamp(Number(S.view.day) || 1, 1, ram.length);
    S.logs[`p-${keyOf(addDays(ram.start, day - 1))}`] = S.logs[todayKey];
    delete S.logs[todayKey];
  }
  // One goal became up to two.
  if (!Array.isArray(S.profile.goals)) {
    const map = { quran: ['worship'], sleep: ['sleep'], strength: ['strength'] };
    S.profile.goals = map[S.profile.goal] || [];
    delete S.profile.goal;
  }
  S.schema = 2;
  store.save(S);
}
migrate();

// ---- work out everything the screens need ----
function context() {
  const loc = S.location;
  const now = new Date();
  const today = todayIn(loc.tz, now);
  const cfg = {
    method: S.prayer.method || defaultMethod(loc.tz),
    madhab: S.prayer.madhab || defaultMadhab(loc.tz),
    offsets: S.prayer.offsets || {},
  };
  const ram = ramadanInfo(today, Number(S.prayer.hijriAdjust) || 0);

  // Which day is on screen?
  let mode;
  let planDate = today;
  let ramDay = 0;
  let isCurrent = true;
  if (ram.inRamadan) {
    mode = 'live';
    ramDay = clamp(ui.liveDay || ram.day, 1, ram.day);
    isCurrent = ramDay === ram.day;
    planDate = addDays(ram.start, ramDay - 1);
  } else if (S.view.mode === 'today') {
    mode = 'practice';
  } else {
    mode = 'preview';
    ramDay = clamp(Number(S.view.day) || 1, 1, ram.length);
    planDate = addDays(ram.start, ramDay - 1);
  }
  const prefix = mode === 'preview' ? 'p-' : '';
  const dayKey = prefix + keyOf(planDate);

  const times = prayerTimes(loc, planDate, cfg);
  const realTimes = mode === 'preview' || !isCurrent ? prayerTimes(loc, today, cfg) : times;
  const nextFajr = prayerTimes(loc, addDays(planDate, 1), cfg).fajr;
  const stage = mode === 'practice' ? null : phaseOf(ramDay);   // which third of the month
  const plan = buildPlan({
    times, nextFajr, profile: S.profile, phase: stage, ramDay,
    lowEnergy: isLowEnergy(S, planDate, prefix),
    ramadan: mode !== 'practice',
    friday: weekday(planDate) === 5,
  });

  const nowSec = secondsNowIn(loc.tz, now);
  const clockMin = nowSec / 60;
  const phaseTimes = isCurrent ? times : realTimes;
  const phase = clockMin >= phaseTimes.fajr && clockMin < phaseTimes.maghrib ? 'fast' : 'eat';
  const nowMin = isCurrent ? clockMin : 99999;      // a past day has no "now"
  const targetMin = phase === 'fast' ? times.maghrib : clockMin < times.fajr ? times.fajr : nextFajr + 1440;

  return {
    S, ui, loc, cfg, today, ram, mode, ramDay, stage, isCurrent, planDate, prefix, dayKey,
    dayName: mode === 'practice' ? 'Today' : `Day ${ramDay}`,
    times, realTimes, plan, nowMin, phase,
    target: { min: targetMin, sec: targetMin * 60 - nowSec },
    log: { ...store.emptyLog(), ...(S.logs[dayKey] || {}) },
    pos: position(plan.blocks, nowMin),
    // What the day before hands on to this one.
    carry: carryOver(S.logs[prefix + keyOf(addDays(planDate, -1))], plan.stats.water),
    carryFrom: mode !== 'practice' && ramDay > 1 ? `day ${ramDay - 1}` : 'yesterday',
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
  const log = store.logFor(S, ctx.dayKey);
  for (const [k, v] of Object.entries(store.emptyLog())) if (!(k in log)) log[k] = v;
  return log;
}

function reopenIfClosed() {
  const log = S.logs[ctx.dayKey];
  if (log && log.closed) { log.closed = false; log.edited = true; }
}

function toggleIn(list, id) {
  const i = list.indexOf(id);
  if (i >= 0) list.splice(i, 1); else list.push(id);
}

function togglePlate(kind, id) {
  const log = writeLog();
  if (!log[kind]) log[kind] = { tags: [] };
  const tags = log[kind].tags;
  const exclusive = { stuffed: 'room', room: 'stuffed' };
  if (id === 'skipped' && !tags.includes('skipped')) tags.length = 0;
  else if (id !== 'skipped' && tags.includes('skipped')) tags.splice(tags.indexOf('skipped'), 1);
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
  ui.liveDay = null;
}

function energyMoment(c) {
  if (!c.isCurrent) return 'Logged later';
  if (c.nowMin < c.times.dhuhr) return 'Morning';
  if (c.nowMin < c.times.asr) return 'Midday';
  if (c.nowMin < c.times.maghrib) return 'Afternoon';
  return 'Evening';
}

function goTop(tab) {
  ui.tab = tab;
  ui.openRef = null;
  ui.confirmReset = false;
  ui.calMessage = '';
  try { if (window.location.hash !== `#${tab}`) window.location.hash = tab; } catch { /* hash not available */ }
  window.scrollTo(0, 0);
}

const actions = {
  nav: goTop,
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
    const minute = ctx.isCurrent ? Math.round(ctx.nowMin) : 0;
    const recent = last && (!ctx.isCurrent || (minute - last.min >= 0 && minute - last.min < 45));
    if (recent) last.level = level;
    else log.energy.push({ at: energyMoment(ctx), min: minute, level, tags: [] });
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
  wrap() {
    const log = writeLog();
    log.closed = true;
    log.edited = false;
  },
  nextday() {
    S.view.day = clamp((Number(S.view.day) || 1) + 1, 1, ctx.ram.length);
    goTop('today');
  },
  ref(id) { ui.openRef = ui.openRef === id ? null : id; },
  mode(m) { S.view.mode = m; },
  day(delta) { S.view.day = clamp((Number(S.view.day) || 1) + Number(delta), 1, ctx.ram.length); },
  liveday(arg) {
    if (arg === 'today') { ui.liveDay = null; return; }
    const day = clamp(ctx.ramDay + Number(arg), 1, ctx.ram.day);
    ui.liveDay = day === ctx.ram.day ? null : day;
  },
  routine(id) {
    S.profile.routine = id;
    if (ROUTINE_HOURS[id]) [S.profile.workStart, S.profile.workEnd] = ROUTINE_HOURS[id];
  },
  cooks() { S.profile.cooks = !S.profile.cooks; },
  activity(id) { S.profile.activity = id; },
  goal(id) {
    if (!Array.isArray(S.profile.goals)) S.profile.goals = [];
    toggleIn(S.profile.goals, id);
    while (S.profile.goals.length > 2) S.profile.goals.shift();
  },
  taraweeh(id) { S.profile.taraweeh = id; },
  watertarget(n) { S.profile.water = Number(n) || null; },
  madhab(id) { S.prayer.madhab = id; },
  hijri(v) { S.prayer.hijriAdjust = Number(v) || 0; ui.liveDay = null; },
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
    goTop('today');
  },
  // One tap for judges and the curious: a sample week, landing on the day after a hard one.
  demo() {
    S.view.mode = 'ramadan';
    ctx = context();
    actions.sample('load');
    S.ready = true;
    goTop('today');
  },
  calendar() {
    const text = buildCalendar({ loc: ctx.loc, cfg: ctx.cfg, ram: ctx.ram, profile: S.profile });
    try {
      const url = URL.createObjectURL(new Blob([text], { type: 'text/calendar;charset=utf-8' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = 'ramadan-rhythm.ics';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      ui.calMessage = window.self !== window.top
        ? 'Downloads are switched off in this preview. Open the public site in your browser and tap this again.'
        : `Done. Open the downloaded file to add all ${ctx.ram.length} days to your calendar.`;
    } catch {
      ui.calMessage = 'Your browser blocked the download. Try again in Safari or Chrome.';
    }
  },
  sample(what) {
    if (what === 'load') {
      // In preview, move to day 7 so the sample fills days 1 to 6.
      let day = ctx.planDate;
      if (ctx.mode === 'preview' && ctx.ramDay < 7) {
        S.view.day = Math.min(7, ctx.ram.length);
        day = addDays(ctx.ram.start, S.view.day - 1);
      }
      const logs = sampleLogs(day, ctx.prefix);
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
    ui.liveDay = null;
    ui.tab = 'today';
    window.scrollTo(0, 0);
  },
};

root.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  const name = el.dataset.act;
  const fn = actions[name];
  if (!fn) return;
  Promise.resolve(fn(el.dataset.arg)).then(() => {
    if (LOG_EDITS.has(name)) reopenIfClosed();
    store.save(S);
    render();
  });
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
  if (!field || field === 'city') return;
  if (field === 'note') { reopenIfClosed(); store.save(S); render(); return; }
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
  return [c.phase, c.dayKey, c.pos.current && c.pos.current.id, c.pos.next && c.pos.next.id, Math.floor(c.nowMin / 5)].join('|');
}

setInterval(() => {
  if (!ctx || !S.ready) return;
  const nowSec = secondsNowIn(ctx.loc.tz);
  if (ctx.isCurrent) {
    const cd = document.getElementById('cd');
    if (cd) cd.textContent = countdown(ctx.target.min * 60 - nowSec);
    const needle = document.getElementById('needle');
    if (needle) needle.setAttribute('x', String((nowSec / 86400) * 960 - 2));
  }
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
