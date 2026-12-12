// The Check in screen: energy, what was on the plate at suhoor and iftar, and what helped.

import { esc, act, chips, refCard } from '../ui.js';
import { renderWrap } from './wrap.js';
import { ENERGY_LEVELS, ENERGY_TAGS, PLATES, HELPERS, REFS, SAFETY_NOTE, scorePlate, energyResponse } from '../content.js';

export function renderCheckin(c) {
  return `
  <header class="page-head">
    <h1>Check in</h1>
    <p>${esc(c.dayName)}. Ten seconds, no grades. What you log here shapes the next day's plan.</p>
  </header>
  ${energy(c)}
  ${plate('suhoor', c)}
  ${plate('iftar', c)}
  ${reflect(c)}
  ${renderWrap(c)}`;
}

function energy(c) {
  const last = c.log.energy[c.log.energy.length - 1] || null;
  const buttons = ENERGY_LEVELS.map((l) => `
    <button type="button" class="level" ${act('energy', l.n)} aria-pressed="${!!last && last.level === l.n}">
      <strong>${l.n}</strong><span>${esc(l.label)}</span>
    </button>`).join('');
  const earlier = c.log.energy.length > 1
    ? `<p class="quiet">Earlier: ${c.log.energy.slice(0, -1).map((e) => `${esc(e.at)} ${e.level}`).join(', ')}</p>` : '';
  const response = last ? `
    <div class="feedback">
      ${energyResponse(last.level, last.tags).map((l) => `<p>${esc(l)}</p>`).join('')}
      ${last.level <= 2 ? `<p class="quiet">${esc(SAFETY_NOTE)}</p>${refCard(REFS.ease)}` : ''}
    </div>` : '';
  return `
  <section class="card">
    <h2 class="section-title">How is your energy?</h2>
    <div class="levels">${buttons}</div>
    ${last ? `<p class="field-label">Anything off?</p>${chips('energytag', ENERGY_TAGS, last.tags)}` : ''}
    ${response}
    ${earlier}
  </section>`;
}

function plate(kind, c) {
  const p = PLATES[kind];
  const tags = (c.log[kind] && c.log[kind].tags) || [];
  const result = scorePlate(kind, tags);
  return `
  <section class="card">
    <h2 class="section-title">${esc(p.title)}</h2>
    <p class="field-label">${esc(p.question)}</p>
    ${chips(`plate-${kind}`, p.tags, tags)}
    ${result ? `
    <div class="feedback">
      <p class="verdict">${esc(result.label)}</p>
      <p>${esc(result.line)}</p>
      ${result.tips.map((t) => `<p>${esc(t)}</p>`).join('')}
    </div>` : ''}
  </section>`;
}

function reflect(c) {
  const r = c.log.reflect || { tags: [], note: '' };
  return `
  <section class="card">
    <h2 class="section-title">What helped?</h2>
    ${chips('helper', HELPERS, r.tags)}
    <label class="field-label" for="note">Anything to remember for next time</label>
    <textarea id="note" data-field="note" rows="3" placeholder="Slept at ten and Fajr felt easy">${esc(r.note || '')}</textarea>
    ${r.tags.length ? '<p class="quiet">Saved. Your week view tracks what keeps showing up.</p>' : ''}
  </section>`;
}
