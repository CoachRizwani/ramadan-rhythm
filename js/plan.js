// The plan engine. Give it prayer times and a few facts about the person,
// and it returns the day as a list of blocks. No screen code lives here,
// so the rules can be changed and tested on their own.
//
// All times are minutes after local midnight. Values past 1440 mean "after midnight tonight".

export const DEFAULT_PROFILE = {
  routine: 'day',        // day | shift | student | home
  workStart: 9 * 60,
  workEnd: 17 * 60,
  activity: 'light',     // light | active | training
  goals: [],             // up to two of: worship | sleep | strength
  water: null,           // glasses a night; null picks 8, or 10 for people who train
  cooks: false,          // prepares iftar for the household
  taraweeh: 'masjid',    // masjid | home | none
};

export const ROUTINE_HOURS = {
  day: [9 * 60, 17 * 60],
  student: [8 * 60 + 30, 15 * 60 + 30],
  shift: [7 * 60, 15 * 60],
};

// Ramadan in three phases, planned the way a season is planned.
export function phaseOf(day) {
  if (!day) return null;
  if (day <= 10) return 'settle';
  if (day <= 20) return 'steady';
  return 'last';
}

const TARAWEEH_MINUTES = { masjid: 75, home: 40, none: 0 };
const round5 = (n) => Math.round(n / 5) * 5;

export function buildPlan({ times: t, nextFajr, profile = {}, lowEnergy = false, ramadan = true, friday = false, phase = null, ramDay = 0 }) {
  const p = { ...DEFAULT_PROFILE, ...profile };
  const blocks = [];
  const add = (b) => { blocks.push(b); return b; };

  const goals = Array.isArray(p.goals) ? p.goals : [];
  const wantsWorship = goals.includes('worship');
  const wantsSleep = goals.includes('sleep');
  const wantsStrength = goals.includes('strength');
  const bigEater = p.activity === 'training' || wantsStrength;

  const nightShift = p.routine !== 'home' && p.workEnd <= p.workStart;
  const hasWork = p.routine !== 'home' && !nightShift;
  const ws = hasWork ? p.workStart : null;
  const we = hasWork ? p.workEnd : null;

  // Phase rules. The first three days ease the body in. The last ten nights protect the night.
  const lastTen = phase === 'last';
  const easing = phase === 'settle' && ramDay >= 1 && ramDay <= 3;

  // Movement steps down a level for the phase, and again if energy has been low.
  const down = (l) => (l === 'training' ? 'active' : 'light');
  let level = p.activity;
  if (lastTen || easing) level = down(level);
  if (lowEnergy) level = down(level);

  // ---- Suhoor and Fajr ----
  const suhoorLen = bigEater ? 55 : 45;
  const wake = round5(t.fajr - suhoorLen);
  // A night prayer before suhoor: for everyone in the last ten nights,
  // and earlier in the month for people who asked for more worship (unless sleep is also a priority).
  const qiyam = lastTen ? (wantsSleep ? 15 : 25) : (wantsWorship && !wantsSleep ? 15 : 0);
  if (qiyam) {
    add({ id: 'qiyam', kind: 'worship', start: wake - qiyam, end: wake, check: true, ref: lastTen ? 'lastTen' : null,
      title: `Night prayer, ${qiyam} minutes`,
      note: lastTen ? 'The last ten nights. Rise a little earlier and give this time to prayer and dua.'
        : 'A few quiet minutes of prayer and dua before you eat.' });
  }
  add({
    id: 'suhoor', kind: 'meal', start: wake, end: t.fajr, check: true, ref: 'suhoor',
    title: 'Suhoor',
    note: 'Start with protein and healthy fats: eggs, yogurt, nuts, avocado. Add a slow carb such as oats, some fruit and two glasses of water. Skip salty and sugary food: it makes the afternoon thirstier.',
    cutoff: t.fajr,
  });
  add({ id: 'fajr', kind: 'prayer', start: t.fajr, end: t.fajr + 15, check: true, title: 'Fajr', note: 'The fast begins.' });

  // ---- After Fajr: back to sleep, or a slow start ----
  const fajrDone = round5(t.fajr + 20);
  let morningSleep = 0;
  let awakeAfterFajr = true;
  let sleepBackStart = fajrDone + 5;
  if (wantsWorship) sleepBackStart += 20;
  if (hasWork) {
    const getReady = ws - 60;
    if (getReady - sleepBackStart >= 60) {
      const end = Math.min(getReady, sleepBackStart + 180);
      morningSleep = end - sleepBackStart;
      awakeAfterFajr = false;
      add({ id: 'sleep-back', kind: 'sleep', start: sleepBackStart, end, title: 'Back to sleep',
        note: 'This counts. Split sleep is how you get enough of it this month.' });
    }
  } else {
    const end = sleepBackStart + 105;
    morningSleep = end - sleepBackStart;
    awakeAfterFajr = false;
    add({ id: 'sleep-back', kind: 'sleep', start: sleepBackStart, end, title: 'Back to sleep',
      note: nightShift ? 'After a night shift, treat this as your main sleep and stretch it as long as you can.'
        : 'This counts. Split sleep is how you get enough of it this month.' });
  }

  // ---- Work or classes ----
  if (hasWork) {
    add({
      id: 'work', kind: 'work', start: ws, end: we,
      title: p.routine === 'student' ? 'Classes' : 'Work',
      note: 'Put the hardest task first. Focus usually holds best before Dhuhr.',
    });
  }

  // ---- Dhuhr and Asr ----
  add({ id: 'dhuhr', kind: 'prayer', start: t.dhuhr, end: t.dhuhr + 15, check: true,
    title: friday ? 'Jumuah' : 'Dhuhr', note: 'Pray, then walk for five minutes before you sit back down.' });
  add({ id: 'asr', kind: 'prayer', start: t.asr, end: t.asr + 15, check: true, title: 'Asr',
    note: 'The hardest stretch starts here. Log your energy so tomorrow can adapt.', link: 'checkin' });

  // ---- Iftar, Maghrib, main meal ----
  add({ id: 'iftar', kind: 'meal', start: t.maghrib, end: t.maghrib + 10, check: true, ref: 'iftar',
    title: 'Iftar: dates and water', note: 'Open gently. Two glasses of water before anything heavy.' });
  add({ id: 'maghrib', kind: 'prayer', start: t.maghrib + 10, end: t.maghrib + 20, check: true, title: 'Maghrib',
    note: 'Praying before the main meal gives your stomach a head start.' });
  const dinnerStart = t.maghrib + 25;
  const dinnerEnd = dinnerStart + 35;
  add({ id: 'dinner', kind: 'meal', start: dinnerStart, end: dinnerEnd, check: false, ref: 'thirds',
    title: 'Main meal', note: `Make protein the star: ${bigEater ? 'two palms' : 'a palm or two'} of chicken, fish, meat, eggs or lentils. Fill half the plate with vegetables, then add a fist of slow carbs. Eat slowly and stop before you are stuffed.` });

  // ---- Iftar prep, for the person who cooks ----
  // Planned first so that movement and Quran are fitted around it, not on top of it.
  let prepStart = null;
  const atWorkAtIftar = hasWork && ws < t.maghrib && we > t.maghrib - 25;
  if (p.cooks && !atWorkAtIftar) {
    const prepEnd = t.maghrib - 5;
    prepStart = round5(t.maghrib - 60);
    const homeBy = hasWork ? we + 15 : -Infinity;
    const late = homeBy > prepEnd - 30;                 // home with under half an hour to spare
    if (late) prepStart = Math.max(hasWork ? we : prepStart, prepEnd - 20);
    else prepStart = Math.max(prepStart, homeBy);
    add({ id: 'prep', kind: 'home', start: prepStart, end: prepEnd, check: false,
      title: late ? 'Iftar prep, kept quick' : 'Iftar prep',
      note: late ? 'You are home late today. Cook ahead on a free evening so tonight is reheating, not cooking.'
        : 'Cook once, eat twice: make extra protein now and tomorrow’s suhoor is already done.' });
  }

  // ---- Isha and Taraweeh ----
  const taraweehLen = ramadan ? TARAWEEH_MINUTES[p.taraweeh] ?? 75 : 0;
  add({ id: 'isha', kind: 'prayer', start: t.isha, end: t.isha + 15, check: true, title: 'Isha', note: '' });
  let nightEnd = t.isha + 15;
  if (taraweehLen) {
    add({ id: 'taraweeh', kind: 'prayer', start: t.isha + 15, end: t.isha + 15 + taraweehLen, check: true,
      title: 'Taraweeh', note: p.taraweeh === 'masjid' ? 'Walk there if you can. Take water with you.' : 'At home tonight. Keep a glass of water within reach.' });
    nightEnd = t.isha + 15 + taraweehLen;
  }

  // At work through Maghrib: cook tonight for tomorrow, after everything else is done.
  if (p.cooks && atWorkAtIftar) {
    const start = round5(Math.max(nightEnd, we + 15) + 5);
    add({ id: 'prep', kind: 'home', start, end: start + 25, check: false, title: 'Prep tomorrow’s iftar',
      note: 'You are at work at Maghrib. Cook and pack tonight so tomorrow’s iftar is ready when you are.' });
    nightEnd = start + 25;
  }

  // ---- Movement ----
  const moveLen = level === 'training' ? 45 : level === 'active' ? 30 : 20;
  const freeFrom = Math.max(hasWork ? we + 30 : 0, t.asr + 20);
  const preEnd = prepStart !== null ? prepStart - 10 : t.maghrib - 15;   // before cooking, or just before iftar
  const preStart = round5(preEnd - moveLen);
  const afterMeal = dinnerEnd + 10;
  let move;
  const beforeShift = round5(Math.max(t.dhuhr + 20, hasWork ? ws - 45 - moveLen : 0));
  if (atWorkAtIftar && beforeShift + moveLen <= ws - 20) {
    // At work through Maghrib: move before the shift, so the night is not overloaded.
    move = { start: beforeShift, end: beforeShift + moveLen, slot: 'beforeShift' };
  } else if (preStart >= freeFrom) {
    move = { start: preStart, end: preStart + moveLen, slot: prepStart !== null ? 'beforePrep' : 'pre' };
  } else if (level === 'light' && afterMeal + 15 <= t.isha - 5) {
    move = { start: afterMeal, end: afterMeal + 15, slot: 'meal' };
  } else if (lowEnergy && hasWork) {
    // Low energy: nothing goes after Taraweeh, so the night can start earlier.
    move = { start: t.dhuhr + 15, end: t.dhuhr + 30, slot: 'lunch' };
  } else {
    move = { start: nightEnd + 10, end: nightEnd + 10 + moveLen, slot: 'late' };
  }
  const moveTitle = {
    light: move.slot === 'meal' || move.slot === 'lunch' ? 'Walk, 15 minutes' : 'Walk, 20 minutes',
    active: 'Brisk walk or bodyweight circuit, 30 minutes',
    training: 'Strength session, 45 minutes',
  }[level];
  const moveNote = {
    pre: level === 'training'
      ? 'Keep the weight, cut the sets. You finish right before iftar, so you refuel within minutes.'
      : 'Easy enough that you could hold a conversation. You finish right before iftar.',
    beforePrep: 'Done before you start cooking, so the evening is clear.',
    beforeShift: 'Before your shift, because you are at work at Maghrib. Keep it easy: iftar is still hours away.',
    meal: 'A short walk after eating helps digestion and wakes you up for Isha.',
    lunch: 'A short walk after Dhuhr. Nothing is planned after Taraweeh tonight, so you can get to bed.',
    late: level === 'training'
      ? 'You are fed and hydrated now. Keep it tight so it does not eat your sleep.'
      : 'Short and easy. The walk home from the masjid counts.',
  }[move.slot];
  add({
    id: 'move', kind: 'move', start: move.start, end: move.end, check: true, title: moveTitle,
    note: lowEnergy ? `${moveNote} Lighter today because your energy ran low. That is the plan adapting, not you slipping.`
      : lastTen ? `${moveNote} Kept light on purpose: this week your energy belongs to the night.`
        : easing ? `${moveNote} Kept light for the first three days while your body adjusts.` : moveNote,
  });

  // ---- Quran ----
  const quranLen = wantsWorship ? 20 : 15;
  const wantQuran = wantsWorship ? 2 : 1;
  const overlaps = (s, e) => blocks.some((b) => b.kind !== 'work' && s < b.end && e > b.start);
  const candidates = [];
  if (awakeAfterFajr || wantsWorship) {
    candidates.push({ start: fajrDone, note: 'The quietest minutes of the day. Even one page.' });
  }
  const eveningStarts = Math.min(move.slot === 'pre' || move.slot === 'beforePrep' ? move.start : Infinity, prepStart !== null ? prepStart : Infinity, t.maghrib);
  const beforeMove = eveningStarts - quranLen - 10;
  if (beforeMove >= freeFrom) candidates.push({ start: Math.floor(beforeMove / 5) * 5, note: 'The last stretch before Maghrib. Let this carry you to iftar.' });
  const late = { start: nightEnd + (move.slot === 'late' ? moveLen + 15 : 5), note: 'A few pages before bed, while Taraweeh is still fresh.' };
  const lunch = hasWork ? { start: move.slot === 'lunch' ? move.end + 5 : t.dhuhr + 15, note: 'Lunch break has no lunch in it. Use some of it here.' } : null;
  // When sleep is a priority, the late-night slot is the last resort.
  for (const c of wantsSleep || lowEnergy ? [lunch, late] : [late, lunch]) if (c) candidates.push(c);
  let placed = 0;
  for (const c of candidates) {
    if (placed >= wantQuran) break;
    if (overlaps(c.start, c.start + quranLen)) continue;
    placed += 1;
    add({ id: `quran-${placed}`, kind: 'quran', start: c.start, end: c.start + quranLen, check: true,
      title: `Quran, ${quranLen} minutes`, note: c.note });
  }

  // ---- Nap ----
  let nap = 0;
  let napStart = t.dhuhr + 20;
  // The nap goes after any midday walk or Quran block, never on top of one.
  for (let i = 0; i < 4; i++) {
    const clash = blocks.find((b) => b.kind !== 'work' && napStart < b.end && napStart + 20 > b.start);
    if (!clash) break;
    napStart = clash.end + 5;
  }
  const freeAtMidday = !hasWork || we <= t.dhuhr || ws >= napStart + 30;

  // ---- Wind down and sleep ----
  const lastThing = Math.max(...blocks.filter((b) => b.kind !== 'work').map((b) => b.end));
  const wakeTomorrow = round5(nextFajr + 1440 - suhoorLen) - qiyam;
  const windLen = 30;
  const earliest = Math.ceil(lastThing / 5) * 5 + windLen;    // wind down starts once the last block ends
  let sleepAt = earliest + 10;
  sleepAt = Math.max(sleepAt, wakeTomorrow - 480);            // no need to be in bed more than 8 hours
  if (!wantsSleep && !lowEnergy && !lastTen) sleepAt = Math.max(sleepAt, 21 * 60 + 30);
  if (lowEnergy) sleepAt -= 30;                               // low energy: bed half an hour earlier
  sleepAt = Math.min(sleepAt, wakeTomorrow - 180);
  sleepAt = Math.max(sleepAt, earliest);
  const nightSleep = Math.max(0, wakeTomorrow - sleepAt);

  if (freeAtMidday && (nightSleep + morningSleep < 450 || lowEnergy || lastTen || !hasWork)) {
    nap = 20;
    add({ id: 'nap', kind: 'sleep', start: napStart, end: napStart + 20, check: true, title: 'Nap, 20 minutes',
      note: 'Set an alarm. Twenty minutes tops up the tank without leaving you groggy.' });
  } else if (nightSleep + morningSleep < 390 || lastTen) {
    add({ id: 'nap', kind: 'sleep', start: napStart, end: napStart + 15, check: true, optional: true,
      title: 'Eyes closed, 15 minutes', note: 'Sleep is short today. If you can find a quiet corner after Dhuhr, take it.' });
  }

  add({ id: 'wind', kind: 'rest', start: sleepAt - windLen, end: sleepAt, check: false, title: 'Wind down',
    note: 'Last glass of water. Set out suhoor. Phone on the charger, across the room.' });
  add({ id: 'sleep', kind: 'sleep', start: sleepAt, end: wakeTomorrow, check: true, title: 'Lights out',
    note: '', wake: wakeTomorrow });

  blocks.sort((a, b) => a.start - b.start || a.end - b.end);

  const waterTarget = Number(p.water) || (p.activity === 'training' ? 10 : 8);
  return {
    blocks,
    stats: {
      fast: t.maghrib - t.fajr,
      eatingWindow: nextFajr + 1440 - t.maghrib,
      nightSleep, morningSleep, nap,
      sleep: nightSleep + morningSleep + nap,
      water: waterTarget,
      wake: wake - qiyam, sleepAt, wakeTomorrow,
    },
    flags: { nightShift, lowEnergy, level, phase, easing, lastTen },
  };
}

// Which block is happening now, and which comes next.
export function position(blocks, nowMin) {
  const timed = blocks.filter((b) => b.kind !== 'work');
  let current = null;
  let next = null;
  for (const b of timed) {
    if (nowMin >= b.start && nowMin < b.end) current = current || b;
    else if (b.start > nowMin && !next) next = b;
  }
  return { current, next };
}
