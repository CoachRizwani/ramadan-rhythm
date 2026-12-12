// Sanity checks for prayer times and the plan engine. Run: node test/plan.test.mjs
import { prayerTimes, ramadanInfo, hijri, addDays, defaultMethod } from '../js/prayer.js';
import { buildPlan } from '../js/plan.js';

const f = (m) => { const x = ((m % 1440) + 1440) % 1440; const h = Math.floor(x / 60); return `${((h + 11) % 12) + 1}:${String(x % 60).padStart(2, '0')}${h < 12 ? 'am' : 'pm'}`; };
let failures = 0;
const ok = (cond, msg) => { if (!cond) { failures++; console.log('FAIL', msg); } };

const places = [
  { name: 'Toronto', lat: 43.65, lng: -79.38, tz: 'America/Toronto' },
  { name: 'London', lat: 51.51, lng: -0.13, tz: 'Europe/London' },
  { name: 'Makkah', lat: 21.39, lng: 39.86, tz: 'Asia/Riyadh' },
  { name: 'Jakarta', lat: -6.21, lng: 106.85, tz: 'Asia/Jakarta' },
  { name: 'Oslo', lat: 59.91, lng: 10.75, tz: 'Europe/Oslo' },
];
const info = ramadanInfo({ y: 2026, m: 12, d: 11 });
console.log('Ramadan info from 2026-12-11:', JSON.stringify(info));
ok(info.start.y === 2027 && info.start.m === 2 && info.start.d === 8, 'Ramadan 1448 starts 2027-02-08 (Umm al-Qura)');
ok(hijri({ y: 2027, m: 2, d: 8 }).day === 1, 'hijri day 1');
ok(hijri({ y: 2027, m: 2, d: 9 }, 1).day === 1, 'hijri adjust +1');

for (const loc of places) {
  const day = info.start;
  const cfg = { method: defaultMethod(loc.tz) };
  const t = prayerTimes(loc, day, cfg);
  const t2 = prayerTimes(loc, addDays(day, 1), cfg);
  console.log(`\n${loc.name} (${cfg.method}) ${Object.entries(t).map(([k, v]) => `${k} ${f(v)}`).join('  ')}`);
  ok(t.fajr < t.sunrise && t.sunrise < t.dhuhr && t.dhuhr < t.asr && t.asr < t.maghrib && t.maghrib < t.isha, `${loc.name} order`);
  for (const routine of ['day', 'home', 'student', 'shift']) {
    for (const activity of ['light', 'training']) {
      for (const goals of [[], ['worship'], ['worship', 'sleep'], ['sleep', 'strength']]) {
        for (const lowEnergy of [false, true]) {
          const profile = { routine, activity, goals, taraweeh: 'masjid', workStart: routine === 'shift' ? 14 * 60 : routine === 'student' ? 510 : 540, workEnd: routine === 'shift' ? 22 * 60 : routine === 'student' ? 930 : 1020 };
          for (const [phase, ramDay] of [['settle', 2], ['steady', 15], ['last', 25]]) {
          for (const cooks of [false, true]) {
          const plan = buildPlan({ times: t, nextFajr: t2.fajr, profile: { ...profile, cooks }, lowEnergy, ramadan: true, phase, ramDay });
          const ids = plan.blocks.map((b) => b.id);
          ok(new Set(ids).size === ids.length, `${loc.name} unique ids`);
          ok(ids.includes('qiyam') === (phase === 'last' || (goals.includes('worship') && !goals.includes('sleep'))), `${loc.name}/${goals} night prayer only for worship without sleep`);
          if (goals.includes('worship')) ok(ids.includes('quran-2'), `${loc.name}/${routine}/${activity}/${goals}/${lowEnergy} has two Quran blocks`);
          for (const need of ['suhoor', 'fajr', 'dhuhr', 'asr', 'iftar', 'maghrib', 'isha', 'taraweeh', 'move', 'quran-1', 'sleep']) ok(ids.includes(need), `${loc.name}/${routine}/${activity}/${goals} has ${need}`);
          ok(plan.stats.nightSleep >= 180, `${loc.name}/${routine}/${activity} night sleep ${plan.stats.nightSleep}`);
          const mv = plan.blocks.find((b) => b.id === 'move');
          ok(!(mv.start < t.maghrib + 25 && mv.end > t.maghrib), `${loc.name}/${routine} move not over iftar`);
          const nonWork = plan.blocks.filter((b) => b.kind !== 'work');
          for (let i = 1; i < nonWork.length; i++) ok(nonWork[i].start >= nonWork[i - 1].end - 0, `${loc.name}/${routine}/${activity}/${goals}/${lowEnergy}: ${nonWork[i - 1].id}(${f(nonWork[i - 1].start)}-${f(nonWork[i - 1].end)}) overlaps ${nonWork[i].id}(${f(nonWork[i].start)})`);
          ok(ids.includes('prep') === cooks, `${loc.name}/${routine} prep block only for cooks`);
          if (cooks) { const pr = plan.blocks.find((b) => b.id === 'prep'); ok((pr.title.includes('tomorrow') || pr.end <= t.maghrib) && pr.end - pr.start >= 15, `${loc.name}/${routine} prep fits before Maghrib (${pr.end - pr.start} min)`); }
          if (phase === 'last') ok(ids.includes('nap'), `${loc.name}/${routine}/${activity}/${goals} last ten has a nap`);
          }
          }
        }
      }
    }
  }
  if (loc.name === 'Toronto') {
    const plan = buildPlan({ times: t, nextFajr: t2.fajr, profile: {}, ramadan: true });
    for (const b of plan.blocks) console.log(`  ${f(b.start).padStart(7)} - ${f(b.end).padStart(7)}  ${b.kind.padEnd(6)} ${b.title}`);
    console.log('  stats', JSON.stringify(plan.stats));
  }
}
console.log(failures ? `\n${failures} FAILURES` : '\nAll checks passed');
process.exit(failures ? 1 : 0);
