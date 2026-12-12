// Wrapping up a day: the button that closes it out, and the summary shown once it is closed.
// A wrapped day can still be edited. Any change reopens it so it can be wrapped up again.

import { esc, act, fmt } from '../ui.js';
import { HABITS, scorePlate } from '../content.js';
import { habitsDone, dayEnergy } from '../insights.js';

function hasAnything(log) {
  return Object.keys(log.done).length > 0 || log.water > 0 || log.energy.length > 0
    || !!log.suhoor || !!log.iftar || !!(log.reflect && (log.reflect.tags.length || log.reflect.note));
}

function tomorrowLine(c, energy, plates) {
  if (energy !== null && energy <= 2) return 'Tomorrow runs lighter: easier movement and an earlier night.';
  const tip = plates.map((p) => p && p.tips[0]).find(Boolean);
  if (tip) return tip;
  if (c.log.water < c.plan.stats.water - 2) return 'One thing for tomorrow: start your water at iftar and keep a glass in reach all evening.';
  return 'Same again tomorrow. Keeping it up is the win.';
}

export function renderWrap(c) {
  const log = c.log;
  const name = c.dayName;

  if (!log.closed) {
    const line = log.edited
      ? 'You changed something after wrapping up. Wrap up again to save the day.'
      : `Closes out ${name.toLowerCase()} so the next one starts blank. You can come back and edit it any time.`;
    return `
    <section class="wrap">
      <h2 class="section-title">${log.edited ? 'Day reopened' : 'Finished for the day?'}</h2>
      <p>${esc(line)}</p>
      <button type="button" class="btn btn-big" ${act('wrap')}>${log.edited ? 'Wrap up again' : `Wrap up ${esc(name.toLowerCase())}`}</button>
    </section>`;
  }

  const habits = habitsDone(log, c.plan.stats.water);
  const kept = HABITS.filter((h) => habits[h.id]);
  const energy = dayEnergy(log);
  const suhoor = log.suhoor ? scorePlate('suhoor', log.suhoor.tags) : null;
  const iftar = log.iftar ? scorePlate('iftar', log.iftar.tags) : null;

  const facts = [];
  facts.push(['Habits kept', `${kept.length} of ${HABITS.length}`]);
  facts.push(['Water', `${log.water} of ${c.plan.stats.water}`]);
  if (energy !== null) facts.push(['Energy', energy.toFixed(1)]);

  const next = c.mode === 'preview' && c.ramDay < c.ram.length
    ? `<button type="button" class="btn" ${act('nextday')}>Start day ${c.ramDay + 1}</button>`
    : c.mode === 'live' && !c.isCurrent
      ? `<button type="button" class="btn" ${act('liveday', 'today')}>Back to today</button>`
      : `<p class="quiet">Up at ${fmt(c.plan.stats.wakeTomorrow)} for suhoor.</p>`;

  return `
  <section class="wrap is-closed">
    <span class="tag">Wrapped up</span>
    <h2 class="wrap-title">${esc(name)} is done.</h2>
    ${hasAnything(log) ? `
    <dl class="stats">${facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
    ${kept.length ? `<p>Kept: ${esc(kept.map((h) => h.label).join(', '))}.</p>` : ''}
    ${suhoor || iftar ? `<p>${[suhoor && suhoor.label, iftar && iftar.label].filter(Boolean).map(esc).join(' and ')}.</p>` : ''}`
    : '<p>Nothing logged for this day, and that is allowed. Tomorrow is a new one.</p>'}
    <p class="wrap-next">${esc(tomorrowLine(c, energy, [suhoor, iftar]))}</p>
    ${next}
    <p class="quiet">Remembered something? Change anything above and this day reopens.</p>
  </section>`;
}
