// Turns the daily logs into the week view: which habits were kept, how energy moved,
// and what seems to help this particular person.

import { addDays, keyOf } from './prayer.js';
import { emptyLog } from './store.js';
import { HELPERS } from './content.js';

const avg = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);

export function dayEnergy(log) {
  return log && log.energy && log.energy.length ? avg(log.energy.map((e) => e.level)) : null;
}

export function habitsDone(log, waterTarget = 8) {
  const done = (log && log.done) || {};
  const prayers = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'].filter((p) => done[p]).length;
  return {
    suhoor: !!done.suhoor || !!(log && log.suhoor && !log.suhoor.tags.includes('skipped')),
    water: ((log && log.water) || 0) >= Math.max(6, waterTarget - 2),
    move: !!done.move,
    quran: !!done['quran-1'] || !!done['quran-2'],
    sleep: !!done.sleep,
    prayers: prayers === 5,
    prayerCount: prayers,
  };
}

// Logs are stored under a date key. Preview days carry a prefix so they never mix with real days.
export function lastDays(state, day, n = 7, prefix = '', waterTarget = 8) {
  const out = [];
  for (let i = n - 1; i >= 0; i--) {
    const key = prefix + keyOf(addDays(day, -i));
    const log = state.logs[key] || null;
    out.push({ key, date: addDays(day, -i), log, energy: dayEnergy(log), habits: habitsDone(log, waterTarget) });
  }
  return out;
}

// Was energy low the day before, or already low on this day? Used to soften the plan.
export function isLowEnergy(state, day, prefix = '') {
  const here = dayEnergy(state.logs[prefix + keyOf(day)]);
  if (here !== null) return here <= 2;
  const before = dayEnergy(state.logs[prefix + keyOf(addDays(day, -1))]);
  return before !== null && before <= 2;
}

function compare(days, test, yes, no) {
  const a = days.filter((d) => d.energy !== null && test(d)).map((d) => d.energy);
  const b = days.filter((d) => d.energy !== null && !test(d)).map((d) => d.energy);
  if (a.length < 2 || b.length < 2) return null;
  const diff = avg(a) - avg(b);
  if (Math.abs(diff) < 0.5) return null;
  return {
    diff,
    text: `${diff > 0 ? yes : no} Energy averaged ${avg(a).toFixed(1)} on those days and ${avg(b).toFixed(1)} on the others.`,
  };
}

export function insights(state, day, prefix = '', waterTarget = 8) {
  const days = lastDays(state, day, 14, prefix, waterTarget).filter((d) => d.log);
  const out = [];
  const tests = [
    [(d) => d.log.suhoor && d.log.suhoor.tags.includes('protein'), 'Protein at suhoor is working for you.', 'Protein at suhoor has not lifted your energy yet.'],
    [(d) => d.habits.water, 'Days you hit your water target are better days.', 'Water alone is not moving your energy much.'],
    [(d) => d.habits.sleep, 'Lights out on time pays you back.', 'Bedtime is not the lever right now.'],
    [(d) => d.habits.move, 'Days you move are better days.', 'Movement days have felt harder. Try the lighter option.'],
  ];
  for (const [test, yes, no] of tests) {
    const c = compare(days, test, yes, no);
    if (c && c.diff > 0) out.push(c.text);
  }

  const counts = {};
  for (const d of days) for (const t of (d.log.reflect && d.log.reflect.tags) || []) counts[t] = (counts[t] || 0) + 1;
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  if (top && top[1] >= 2) {
    const label = (HELPERS.find((h) => h.id === top[0]) || {}).label || top[0];
    out.push(`You keep naming the same thing in your reflections: ${label.toLowerCase()} (${top[1]} days). Protect it.`);
  }
  return out;
}

// A believable week of logs so the week view can be explored straight away.
export function sampleLogs(today, prefix = '') {
  // Six days ending on a hard one, so the next day shows the plan adapting.
  const week = [
    { e: [3, 3], protein: false, water: 5, sleep: false, move: true, quran: true, helped: ['people'] },
    { e: [4, 4], protein: true, water: 8, sleep: true, move: true, quran: true, helped: ['suhoor', 'early'] },
    { e: [4, 3], protein: true, water: 7, sleep: true, move: false, quran: true, helped: ['suhoor', 'water'] },
    { e: [3, 2], protein: false, water: 6, sleep: false, move: true, quran: false, helped: ['nap'] },
    { e: [4, 4], protein: true, water: 8, sleep: true, move: true, quran: true, helped: ['suhoor', 'plan'] },
    { e: [2, 2], protein: false, water: 4, sleep: false, move: false, quran: true, helped: ['people'] },
  ];
  const logs = {};
  week.forEach((w, i) => {
    const key = prefix + keyOf(addDays(today, -(week.length - i)));
    const log = emptyLog();
    log.sample = true;
    log.closed = true;
    log.water = w.water;
    log.energy = [{ at: 'Asr', level: w.e[0], tags: [] }, { at: 'Before iftar', level: w.e[1], tags: [] }];
    log.suhoor = { tags: w.protein ? ['protein', 'slowcarb', 'water'] : ['sugary', 'water'] };
    log.iftar = { tags: ['dates', 'protein', 'produce'] };
    log.reflect = { tags: w.helped, note: '' };
    log.done = { suhoor: true, fajr: true, dhuhr: true, asr: true, maghrib: true, isha: true, iftar: true };
    if (w.sleep) log.done.sleep = true;
    if (w.move) log.done.move = true;
    if (w.quran) log.done['quran-1'] = true;
    logs[key] = log;
  });
  return logs;
}
