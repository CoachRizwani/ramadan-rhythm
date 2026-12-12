// "Add Ramadan to my calendar": builds one calendar file covering every day of the month,
// so the phone's own calendar does the reminding and the app can stay closed.

import { prayerTimes, addDays, keyOf, zonedInstant } from './prayer.js';
import { buildPlan, phaseOf } from './plan.js';
import { fmt, dur } from './ui.js';

const pad = (n) => String(n).padStart(2, '0');
const stamp = (d) => `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}00Z`;
const clean = (t) => String(t).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');

// Calendar files limit lines to 75 characters. Longer ones continue on the next line after a space.
function fold(line) {
  const out = [];
  let rest = line;
  while (rest.length > 74) { out.push(rest.slice(0, 74)); rest = ` ${rest.slice(74)}`; }
  out.push(rest);
  return out.join('\r\n');
}

function event({ uid, start, end, title, note, alertMinutes }) {
  return [
    'BEGIN:VEVENT',
    `UID:${uid}@ramadan-rhythm`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(end)}`,
    `SUMMARY:${clean(title)}`,
    `DESCRIPTION:${clean(note)}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${clean(title)}`,
    `TRIGGER:-PT${alertMinutes}M`,
    'END:VALARM',
    'END:VEVENT',
  ].map(fold).join('\r\n');
}

// Three events a day: wake for suhoor, iftar, lights out.
export function buildCalendar({ loc, cfg, ram, profile }) {
  const events = [];
  for (let day = 1; day <= ram.length; day++) {
    const date = addDays(ram.start, day - 1);
    const times = prayerTimes(loc, date, cfg);
    const nextFajr = prayerTimes(loc, addDays(date, 1), cfg).fajr;
    const plan = buildPlan({ times, nextFajr, profile, ramadan: true, phase: phaseOf(day), ramDay: day });
    const at = (min) => zonedInstant(date, min, loc.tz);
    const key = keyOf(date);
    const s = plan.stats;

    events.push(event({
      uid: `${key}-suhoor`, start: at(s.wake), end: at(times.fajr), alertMinutes: 0,
      title: `Day ${day}: wake for suhoor`,
      note: `Fajr is at ${fmt(times.fajr)}. Protein and healthy fats first, then a slow carb, fruit and two glasses of water.`,
    }));
    events.push(event({
      uid: `${key}-iftar`, start: at(times.maghrib), end: at(times.maghrib + 20), alertMinutes: 10,
      title: `Day ${day}: iftar at ${fmt(times.maghrib)}`,
      note: `A ${dur(s.fast)} fast. Dates and water first, pray Maghrib, then one plate with protein as the star.`,
    }));
    events.push(event({
      uid: `${key}-sleep`, start: at(s.sleepAt), end: at(s.sleepAt + 15), alertMinutes: 30,
      title: `Day ${day}: lights out at ${fmt(s.sleepAt)}`,
      note: `Wind down now. Last glass of water, set out suhoor, phone across the room. Up at ${fmt(s.wakeTomorrow)}.`,
    }));
  }
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Ramadan Rhythm//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    fold(`X-WR-CALNAME:Ramadan Rhythm (${clean(loc.name)})`),
    ...events,
    'END:VCALENDAR',
  ].join('\r\n');
}
