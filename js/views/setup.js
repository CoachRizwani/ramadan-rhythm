// Setup: the first-run questions, and the same form later as settings.

import { esc, act, chips, toTimeInput, refCard, fmt, dateLabel } from '../ui.js';
import { METHODS, PRAYERS, defaultMethod, defaultMadhab } from '../prayer.js';
import { ROUTINES, ACTIVITIES, GOALS, TARAWEEH, WATER_TARGETS, REFS, HEALTH_SOURCES, SAFETY_NOTE, COACH } from '../content.js';
import { DEFAULT_PROFILE } from '../plan.js';

export function renderSetup(c, first) {
  const p = { ...DEFAULT_PROFILE, ...c.S.profile };
  const head = first ? `
    <header class="hero hero-intro">
      <img class="logo logo-big" src="brand/logo.webp" alt="Ramadan Rhythm" width="1100" height="595">
      <p class="intro">Plenty of apps track your worship. This one looks after the body that shows up for it: food, water, sleep and movement, planned around your prayer times.</p>
      <p class="by">Built by ${esc(COACH.name)}, ${esc(COACH.credentials)}.</p>
      ${refCard(REFS.amanah)}
      <div class="demo">
        <button type="button" class="btn btn-wide" ${act('demo')}>Try the demo</button>
        <p class="quiet">Loads a sample week and opens on day 7, so you can see the plan adapt. No setup needed.</p>
      </div>
    </header>
    <div class="page-head"><h1>Four questions</h1><p>Takes under a minute. Everything stays on this device.</p></div>`
    : `<header class="page-head"><h1>Setup</h1><p>Change anything here and today's plan rebuilds straight away.</p></header>`;

  return `
  ${head}
  ${location(c)}
  <section class="card">
    <h2 class="section-title">Your days</h2>
    ${chips('routine', ROUTINES, p.routine, { hint: true })}
    ${p.routine !== 'home' ? `
    <div class="pair">
      <label>Starts<input type="time" data-field="workStart" value="${toTimeInput(p.workStart)}"></label>
      <label>Ends<input type="time" data-field="workEnd" value="${toTimeInput(p.workEnd)}"></label>
    </div>` : ''}
    <p class="field-label">At home</p>
    ${chips('cooks', [{ id: 'yes', label: 'I prepare iftar', hint: 'Adds prep time before Maghrib and plans the rest around it' }], p.cooks ? 'yes' : null, { hint: true })}
  </section>
  <section class="card">
    <h2 class="section-title">How active are you?</h2>
    ${chips('activity', ACTIVITIES, p.activity, { hint: true })}
  </section>
  <section class="card">
    <h2 class="section-title">Where do you want extra help?</h2>
    <p class="quiet">Steady energy is built into every plan. Pick up to two more, or none.</p>
    ${chips('goal', GOALS, Array.isArray(p.goals) ? p.goals : [], { hint: true })}
    <p class="field-label">Taraweeh</p>
    ${chips('taraweeh', TARAWEEH, p.taraweeh)}
  </section>
  ${first ? '' : `
  <section class="card">
    <h2 class="section-title">Water target</h2>
    <p class="quiet">One glass is 250 ml, about a cup. Eight is a good default. Start at six if that feels like a lot, and go to ten if you train or sweat at work.</p>
    ${chips('watertarget', WATER_TARGETS, String(c.plan.stats.water))}
  </section>`}
  ${first ? `<div class="cta"><button type="button" class="btn btn-big" ${act('finish')}>Build my day</button></div>` : calendar(c) + advanced(c) + about(c)}`;
}

function location(c) {
  const loc = c.loc;
  const results = c.ui.cityResults.map((city, i) => `
    <li><button type="button" ${act('city', i)}>${esc(city.name)}<small>${esc(city.country)}</small></button></li>`).join('');
  return `
  <section class="card">
    <h2 class="section-title">Where are you fasting?</h2>
    <p class="current-loc"><strong>${esc(loc.name)}</strong>${loc.country ? `<span>${esc(loc.country)}</span>` : ''}
      <span>Today: Fajr ${fmt(c.realTimes.fajr)}, Maghrib ${fmt(c.realTimes.maghrib)}</span>
      ${c.mode === 'preview' ? `<span>Ramadan day ${c.ramDay} (${esc(dateLabel(c.planDate, { day: 'numeric', month: 'long' }))}): Fajr ${fmt(c.times.fajr)}, Maghrib ${fmt(c.times.maghrib)}</span>` : ''}</p>
    <label class="field-label" for="city">Search for a city</label>
    <input id="city" type="search" data-field="city" autocomplete="off" placeholder="Toronto, London, Karachi" value="${esc(c.ui.cityQuery)}">
    <ul class="results" id="city-results">${results}</ul>
    <button type="button" class="link" ${act('locate')}>Use my current location</button>
    ${c.ui.locMessage ? `<p class="quiet">${esc(c.ui.locMessage)}</p>` : ''}
  </section>`;
}

function calendar(c) {
  return `
  <section class="card">
    <h2 class="section-title">Put Ramadan in your calendar</h2>
    <p>One file adds a suhoor wake-up, iftar and lights-out for all ${c.ram.length} days, each with an alert, using your prayer times and setup. Your phone does the reminding, so this app can stay closed.</p>
    <button type="button" class="btn" ${act('calendar')}>Add Ramadan to my calendar</button>
    ${c.ui.calMessage ? `<p class="quiet">${esc(c.ui.calMessage)}</p>` : ''}
    <p class="quiet">Changed your city, hours or goals? Download it again. Days follow the calculated start of Ramadan, shifted by your moon sighting setting.</p>
  </section>`;
}

function advanced(c) {
  const pr = c.S.prayer;
  const method = pr.method || defaultMethod(c.loc.tz);
  const madhab = pr.madhab || defaultMadhab(c.loc.tz);
  const offsets = PRAYERS.map((name) => `
    <label>${name[0].toUpperCase() + name.slice(1)}<input type="number" inputmode="numeric" step="1" min="-30" max="30" data-field="offset-${name}" value="${Number(pr.offsets[name]) || 0}"></label>`).join('');
  return `
  <section class="card">
    <h2 class="section-title">Prayer times</h2>
    <label class="field-label" for="method">Calculation method</label>
    <select id="method" data-field="method">
      ${Object.entries(METHODS).map(([id, label]) => `<option value="${id}" ${id === method ? 'selected' : ''}>${esc(label)}</option>`).join('')}
    </select>
    <p class="field-label">Asr</p>
    ${chips('madhab', [{ id: 'shafi', label: 'Standard' }, { id: 'hanafi', label: 'Hanafi' }], madhab)}
    <p class="field-label">Match your masjid's timetable</p>
    <p class="quiet">Add or subtract minutes so the app agrees with the timetable you follow.</p>
    <div class="offsets">${offsets}</div>
    <p class="field-label">Moon sighting</p>
    ${chips('hijri', [{ id: '-1', label: 'A day earlier' }, { id: '0', label: 'As calculated' }, { id: '1', label: 'A day later' }], String(pr.hijriAdjust || 0))}
    <p class="quiet">The start of Ramadan depends on the moon. If your community starts on a different day, shift it here.</p>
  </section>`;
}

function about(c) {
  return `
  <section class="card">
    <h2 class="section-title">About</h2>
    <p>Ramadan Rhythm builds each day from your local prayer times and a set of coaching rules. It gives general wellness guidance, not medical advice.</p>
    <p>${esc(SAFETY_NOTE)}</p>
    ${refCard(REFS.ease)}
    <p class="field-label">Where the guidance comes from</p>
    <ul class="sources">${HEALTH_SOURCES.map((s) => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.name)}</a></li>`).join('')}</ul>
    <p class="quiet">Hadith references were checked against Arabic sources through Qaf. Quran wording is from the Abdel Haleem translation on Quran.com. Tap "Why this" on a block to see each one.</p>
    <p class="quiet">Your check-ins are saved on this device only. Nothing is sent anywhere.</p>
  </section>
  <section class="card">
    <h2 class="section-title">Your data</h2>
    ${c.S.sample
      ? `<button type="button" class="btn btn-ghost" ${act('sample', 'clear')}>Clear the sample week</button>`
      : `<button type="button" class="btn btn-ghost" ${act('sample', 'load')}>Load a sample week</button>`}
    ${c.ui.confirmReset
      ? `<p>This erases your setup and every check-in on this device.</p>
         <div class="pair"><button type="button" class="btn" ${act('reset', 'yes')}>Erase everything</button><button type="button" class="btn btn-ghost" ${act('reset', 'no')}>Keep my data</button></div>`
      : `<button type="button" class="btn btn-ghost" ${act('reset', 'ask')}>Erase everything</button>`}
  </section>
  <p class="credit">Built by ${esc(COACH.name)}, ${esc(COACH.credentials)}, for the BuildGood Ramadan Global Buildathon, December 2026.</p>`;
}
