// The Today screen: countdown, the 24-hour rhythm strip, what is next, and the full day.

import { esc, act, clock, fmt, dur, countdown, dateLabel, refCard } from '../ui.js';
import { REFS, WATER_PACING } from '../content.js';

export function renderToday(c) {
  return hero(c) + modeBar(c) + upNext(c) + timeline(c) + water(c) + closing();
}

// ---- hero ----
function hero(c) {
  const title = c.mode === 'live' ? `Day ${c.ramDay} of Ramadan`
    : c.mode === 'preview' ? `Ramadan day ${c.ramDay}, preview` : 'Practice fast';
  const fasting = c.phase === 'fast';
  const label = fasting ? 'Iftar in' : 'Fajr in';
  const sub = fasting ? `Maghrib at ${fmt(c.times.maghrib)}` : `Eating window closes at ${fmt(c.target.min)}`;
  return `
  <header class="hero">
    <div class="hero-top">
      <p class="wordmark">Ramadan<br>Rhythm</p>
      <p class="hero-date"><strong>${esc(title)}</strong><span>${esc(dateLabel(c.planDate))}</span><span>${esc(c.loc.name)}</span></p>
    </div>
    <p class="count-label">${label}</p>
    <p class="count" id="cd">${countdown(c.target.sec)}</p>
    <p class="count-sub">${esc(sub)}</p>
    ${strip(c)}
    <dl class="stats">
      <div><dt>Fast</dt><dd>${dur(c.plan.stats.fast)}</dd></div>
      <div><dt>Sleep planned</dt><dd>${dur(c.plan.stats.sleep)}</dd></div>
      <div><dt>Water</dt><dd>${c.log.water}<small> of ${c.plan.stats.water}</small></dd></div>
    </dl>
  </header>`;
}

// The day as 96 bars, one per quarter hour. Tall bars are prayers and meals, low bars are sleep.
function strip(c) {
  const { blocks } = c.plan;
  const W = 960;
  const H = 112;
  const heights = { sleep: 14, rest: 24, idle: 30, work: 40, quran: 60, move: 76, meal: 94, prayer: 108 };
  const kindAt = (m) => {
    let found = null;
    for (const b of blocks) {
      const inside = (m >= b.start && m < b.end) || (m + 1440 >= b.start && m + 1440 < b.end);
      if (!inside) continue;
      if (b.kind === 'work') { found = found || 'work'; continue; }
      return b.kind;
    }
    return found || 'idle';
  };
  let bars = '';
  for (let q = 0; q < 96; q++) {
    const m = q * 15 + 7;
    const kind = kindAt(m);
    const h = heights[kind];
    const fasting = m >= c.times.fajr && m < c.times.maghrib;
    const past = m < c.nowMin;
    bars += `<rect class="bar k-${kind}${fasting ? ' fasting' : ''}${past ? ' past' : ''}" x="${q * 10 + 1.5}" y="${H - h}" width="7" height="${h}"/>`;
  }
  const x = (min) => (Math.min(1440, Math.max(0, min)) / 1440) * W;
  const now = x(c.nowMin);
  const fajrPct = (x(c.times.fajr) / W) * 100;
  const maghribPct = (x(c.times.maghrib) / W) * 100;
  return `
  <figure class="strip">
    <svg viewBox="0 0 ${W} ${H + 4}" preserveAspectRatio="none" role="img" aria-label="Your day in quarter hours. Fasting from ${fmt(c.times.fajr)} to ${fmt(c.times.maghrib)}.">
      ${bars}
      <rect class="needle" id="needle" x="${now - 2}" y="0" width="4" height="${H + 4}"/>
    </svg>
    <figcaption>
      <span class="${fajrPct > 22 ? 'end' : ''}" style="left:${fajrPct}%">Fajr ${fmt(c.times.fajr)}</span>
      <span class="${maghribPct > 76 ? 'end' : ''}" style="left:${maghribPct}%">Maghrib ${fmt(c.times.maghrib)}</span>
    </figcaption>
  </figure>`;
}

// ---- preview or practice ----
function modeBar(c) {
  if (c.mode === 'live') return '';
  const away = c.ram.daysUntil === 1 ? 'Ramadan starts tomorrow.' : `Ramadan is ${c.ram.daysUntil} days away.`;
  if (c.mode === 'preview') {
    return `
    <section class="mode">
      <p>${away} This is how day ${c.ramDay} will run in ${esc(c.loc.name)}. Check things off today to build the rhythm early.</p>
      <div class="mode-row">
        <div class="stepper">
          <button type="button" ${act('day', '-1')} aria-label="Earlier day" ${c.ramDay <= 1 ? 'disabled' : ''}>&minus;</button>
          <span>Day ${c.ramDay} of ${c.ram.length}</span>
          <button type="button" ${act('day', '1')} aria-label="Later day" ${c.ramDay >= c.ram.length ? 'disabled' : ''}>+</button>
        </div>
        <button type="button" class="link" ${act('mode', 'today')}>Use today's times</button>
      </div>
    </section>`;
  }
  return `
  <section class="mode">
    <p>${away} You are running a practice fast on today's prayer times.</p>
    <div class="mode-row"><button type="button" class="link" ${act('mode', 'ramadan')}>Preview a day in Ramadan</button></div>
  </section>`;
}

// ---- what is happening now ----
function upNext(c) {
  const b = c.pos.current || c.pos.next;
  if (!b) {
    return `<section class="upnext"><span class="tag">Done</span><h2>That is the day.</h2><p>Log what helped, then sleep. Tomorrow builds on this one.</p></section>`;
  }
  const isNow = !!c.pos.current;
  const wait = b.start - c.nowMin;
  const tag = isNow ? 'Now' : `Next, in ${dur(Math.max(1, wait))}`;
  const done = !!c.log.done[b.id];
  return `
  <section class="upnext">
    <span class="tag">${esc(tag)}</span>
    <h2>${esc(b.title)}</h2>
    <p>${esc(noteFor(b, c))}</p>
    ${b.check ? `<button type="button" class="btn" ${act('toggle', b.id)} aria-pressed="${done}">${done ? 'Done' : 'Mark as done'}</button>` : ''}
  </section>`;
}

function noteFor(b, c) {
  if (b.id === 'suhoor') return `${b.note} Stop eating and drinking by ${fmt(b.cutoff)}.`;
  if (b.id === 'sleep') {
    const s = c.plan.stats;
    return `Up at ${fmt(b.wake)} for suhoor. That is ${dur(s.nightSleep)} tonight${s.morningSleep ? `, plus ${dur(s.morningSleep)} after Fajr` : ''}.`;
  }
  if (b.kind === 'work') return `Until ${fmt(b.end)}. ${b.note}`;
  return b.note;
}

// ---- the full day ----
function timeline(c) {
  const rows = c.plan.blocks.map((b) => {
    const t = clock(b.start);
    const done = !!c.log.done[b.id];
    const isNow = c.pos.current && c.pos.current.id === b.id;
    const past = b.end <= c.nowMin && b.kind !== 'work';
    const open = c.ui.openRef === b.id;
    const cls = ['row', `k-${b.kind}`, done ? 'is-done' : '', isNow ? 'is-now' : '', past && !done ? 'is-past' : ''].filter(Boolean).join(' ');
    return `
    <li class="${cls}">
      <div class="row-time">${t.h}<small>${t.ap}</small></div>
      <div class="row-body">
        <h3>${esc(b.title)}${b.optional ? ' <em>optional</em>' : ''}</h3>
        ${noteFor(b, c) ? `<p>${esc(noteFor(b, c))}</p>` : ''}
        ${b.ref ? `<button type="button" class="link" ${act('ref', b.id)} aria-expanded="${open}">${open ? 'Hide the reference' : 'Why this'}</button>` : ''}
        ${b.link ? `<button type="button" class="link" ${act('nav', b.link)}>Log energy</button>` : ''}
        ${open ? refCard(REFS[b.ref]) : ''}
      </div>
      ${b.check ? `<button type="button" class="check" ${act('toggle', b.id)} aria-pressed="${done}" aria-label="${esc(b.title)}: ${done ? 'done' : 'not done'}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12.5l5 5L20 6.5"/></svg></button>` : '<span class="check-gap"></span>'}
    </li>`;
  }).join('');
  const lighter = c.plan.flags.lowEnergy ? '<p class="adapt">Your energy ran low, so today is lighter: easier movement and an earlier night.</p>' : '';
  const night = c.plan.flags.nightShift ? '<p class="adapt">Night shifts are not fully supported yet. This plan treats the hours after Fajr as your main sleep.</p>' : '';
  return `<section class="day"><h2 class="section-title">Today's rhythm</h2>${lighter}${night}<ol class="rows">${rows}</ol></section>`;
}

// ---- water ----
function water(c) {
  const target = c.plan.stats.water;
  let glasses = '';
  for (let i = 1; i <= target; i++) {
    glasses += `<button type="button" class="glass" ${act('water', i)} aria-pressed="${c.log.water >= i}" aria-label="${i} ${i === 1 ? 'glass' : 'glasses'}"></button>`;
  }
  return `
  <section class="water">
    <h2 class="section-title">Water</h2>
    <p class="water-count"><strong>${c.log.water}</strong> of ${target} glasses between iftar and suhoor</p>
    <div class="glasses">${glasses}</div>
    <p class="quiet">${esc(WATER_PACING)}</p>
  </section>`;
}

function closing() {
  return `<section class="closing">${refCard(REFS.steady)}</section>`;
}
