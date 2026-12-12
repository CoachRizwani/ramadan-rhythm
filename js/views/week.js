// The Week screen: seven days of habits and energy, plus what seems to help.

import { esc, act } from '../ui.js';
import { weekday } from '../prayer.js';
import { HABITS } from '../content.js';
import { lastDays, insights } from '../insights.js';

const DAY_LETTERS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function renderWeek(c) {
  const days = lastDays(c.S, c.planDate, 7, c.prefix, c.plan.stats.water);
  const logged = days.filter((d) => d.log).length;
  const found = insights(c.S, c.planDate, c.prefix, c.plan.stats.water);

  const head = days.map((d) => `<th scope="col" class="${d.key === c.dayKey ? 'is-today' : ''}">${DAY_LETTERS[weekday(d.date)]}</th>`).join('');
  const energyRow = days.map((d) => {
    const e = d.energy;
    return `<td class="${d.key === c.dayKey ? 'is-today' : ''}"><div class="ebar" title="${e === null ? 'No check-in' : `Energy ${e.toFixed(1)}`}"><i style="height:${e === null ? 0 : (e / 5) * 100}%"></i></div><span class="eval">${e === null ? '' : e.toFixed(1)}</span></td>`;
  }).join('');
  const rows = HABITS.map((h) => `
    <tr><th scope="row">${esc(h.label)}</th>${days.map((d) => `<td class="${d.key === c.dayKey ? 'is-today' : ''}"><span class="cell${d.habits[h.id] ? ' on' : ''}" aria-label="${d.habits[h.id] ? 'Done' : 'Not done'}"></span></td>`).join('')}</tr>`).join('');

  const insightBlock = found.length
    ? `<ul class="insights">${found.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>`
    : `<p class="quiet">${logged < 3 ? 'Check in for three days and patterns start to show here: what your best days have in common.' : 'No clear pattern yet. Keep logging energy and meals.'}</p>`;

  const sample = c.S.sample
    ? `<p class="sample-note">You are looking at sample data. <button type="button" class="link" ${act('sample', 'clear')}>Clear the sample week</button></p>`
    : (logged < 3 ? `<p class="sample-note">Nothing logged yet? <button type="button" class="link" ${act('sample', 'load')}>Load a sample week</button> to see how this fills in.</p>` : '');

  return `
  <header class="page-head">
    <h1>Your week</h1>
    <p>The seven days up to ${esc(c.dayName.toLowerCase())}. Not a scorecard: a way to see what your good days have in common.</p>
  </header>
  ${sample}
  <section class="card">
    <h2 class="section-title">Energy and habits</h2>
    <div class="week-scroll">
      <table class="week">
        <thead><tr><td></td>${head}</tr></thead>
        <tbody>
          <tr class="energy-row"><th scope="row">Energy</th>${energyRow}</tr>
          ${rows}
        </tbody>
      </table>
    </div>
  </section>
  <section class="card">
    <h2 class="section-title">What is working</h2>
    ${insightBlock}
  </section>`;
}
