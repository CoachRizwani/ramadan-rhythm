// All the words and coaching rules that are not about time.
// This is the file to edit when the guidance changes: references, meal feedback,
// energy responses and reflection prompts all live here.

// ---- References ----
// Hadith wording below is a plain-English rendering of the Arabic. Each was checked against
// the Arabic sources through Qaf (qaf.ai). Quran wording is quoted exactly from the
// M.A.S. Abdel Haleem translation via Quran.com.
export const REFS = {
  amanah: {
    text: 'Your body has a right over you.',
    source: 'Hadith of Abdullah ibn Amr ibn al-As, reported in Sunan al-Nasai',
    url: 'https://qaf.ai/passages/efb36f3f-43df-5cc8-aa27-d72edc5341e8',
  },
  suhoor: {
    text: 'Eat suhoor, for in suhoor there is blessing.',
    source: 'Sahih al-Bukhari 1923, Sahih Muslim 1095',
    url: 'https://qaf.ai/passages/dde6c056-c1e1-5ca3-9fee-98d180cf3cff',
  },
  iftar: {
    text: 'The Prophet, peace be upon him, would break his fast with fresh dates before praying. If there were none, then dried dates. If there were none, a few sips of water.',
    source: 'Sunan Abi Dawud 2356, Jami al-Tirmidhi 696',
    url: 'https://qaf.ai/passages/0915ce7b-2c52-506f-81fa-a4b94e9e5997',
  },
  thirds: {
    text: 'A few bites are enough to keep a person going. If more is needed: a third for food, a third for drink, a third for breath.',
    source: 'Jami al-Tirmidhi 2380, Sunan Ibn Majah 3349',
    url: 'https://qaf.ai/passages/a5065295-8352-5a9e-9608-ecfe065c8ab5',
  },
  steady: {
    text: 'The deeds God loves most are the ones kept up consistently, even if they are small.',
    source: 'Sahih Muslim 783',
    url: 'https://qaf.ai/passages/284c3139-9552-564a-bc84-45d566e7ebca',
  },
  lastTen: {
    text: 'When the last ten nights began, the Prophet, peace be upon him, would give life to his night, wake his family, and devote himself fully.',
    source: 'Narrated by Aisha. Sahih al-Bukhari 2024, also in Sahih Muslim',
    url: 'https://qaf.ai/passages/c5a4863c-e158-5583-b1cd-4ecde7de6917',
  },
  ease: {
    text: '“God wants ease for you, not hardship.”',
    source: 'Quran 2:185, Abdel Haleem translation',
    url: 'https://quran.com/2:185',
  },
  balance: {
    text: '“eat and drink [as We have permitted] but do not be extravagant”',
    source: 'Quran 7:31, Abdel Haleem translation',
    url: 'https://quran.com/7:31',
  },
};

// Health guidance sources, shown on the Setup screen.
export const HEALTH_SOURCES = [
  { name: 'British Nutrition Foundation: A healthy Ramadan', url: 'https://www.nutrition.org.uk/creating-a-healthy-diet/a-healthy-ramadan' },
  { name: 'Aspetar clinical guidelines: Ramadan fasting and exercise for healthy individuals', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10966349' },
  { name: 'British Heart Foundation: A heart-healthy Ramadan', url: 'https://www.bhf.org.uk/healthy-ramadan' },
  { name: 'Rains and others, 2015: protein-rich breakfasts, fullness and blood sugar', url: 'https://doi.org/10.1186/s12937-015-0002-7' },
];

// ---- The three phases of the month ----
export const PHASES = {
  settle: { n: 1, name: 'Settle in', days: 'Days 1 to 10', line: 'Your body is learning a new clock. Win the basics: suhoor, water, sleep.' },
  steady: { n: 2, name: 'Hold steady', days: 'Days 11 to 20', line: 'The routine is yours now. Keep it simple and keep it the same.' },
  last: { n: 3, name: 'Last ten nights', days: 'Day 21 on', line: 'The plan now protects the night: lighter movement, a nap, and time to pray before suhoor.' },
};

export const COACH = { name: 'Coach Rizwani', credentials: 'ISSA Certified Trainer and Nutritionist' };

// ---- Coach's notes: one for each day of Ramadan ----
export const COACH_NOTES = [
  // Settle in
  'Day one. Your body is learning a new clock, so go easy on it. Win the basics today: suhoor, water, sleep.',
  'A headache this week is usually caffeine or water, not weakness. Drink steadily tonight and it settles within a few days.',
  'Hunger comes in waves. It rises, peaks and passes. Notice it, breathe, and carry on with your day.',
  'By now you know your hardest hour. Plan around it: put the easy work there and keep meetings out of it.',
  'Your body is an amanah, a trust. Looking after it this month is part of your worship, not a break from it.',
  'Do not let iftar undo the fast. Dates, water, prayer, then one plate. You will stand better in Taraweeh.',
  'One week in. Open the Week tab and look at what your good days had in common. Do more of that.',
  'Sleep is the first thing Ramadan takes. Guard your lights-out time like an appointment you cannot move.',
  'Small and steady beats big and brief. A short walk every day does more than one heroic workout.',
  'The first ten days are nearly done and the routine is yours. Thank Allah for the strength, then keep going.',
  // Hold steady
  'This is the stretch where the excitement fades. Discipline is doing it anyway: same suhoor, same water, same bedtime.',
  'If your energy dipped this week, do not push harder. Fix the input: more protein at suhoor, more water tonight.',
  'Check your niyyah. Why are you fasting, working and training today? A clear intention makes the same effort lighter.',
  'Protect one block of focused work before Dhuhr. Your mind is clearest in the morning. Spend it on what matters.',
  'Halfway. You have already shown you can do this. The second half goes to whoever protects their sleep.',
  'Strength is kept this month, not built. Keep the weight, cut the sets, and be satisfied with that.',
  'Notice who you are at four in the afternoon. Sabr is easy when you are fed. This hour is where it is trained.',
  'Plan the last ten nights now. Clear your evenings, cook ahead, and tell work what to expect from you.',
  'Protein and vegetables at iftar are how you stand in prayer at night without feeling heavy.',
  'Tomorrow the last ten nights begin. Sleep well tonight. From here the plan changes to protect your nights.',
  // Last ten nights
  'The last ten nights. Your plan now protects the night: lighter movement, a nap, and time before suhoor to pray.',
  'You cannot give the night your best on no sleep. The nap after Dhuhr is not laziness this week. It is strategy.',
  'Eat lighter at iftar tonight. A heavy stomach takes the night from you.',
  'Maintenance only in the gym. Your energy has one job this week, and it is not a personal best.',
  'Do your part, then leave the outcome to Allah. That is tawakkul: full effort, then full trust.',
  'Tired is normal now. Tired is not the same as done. Water, a nap, a short walk, and go again.',
  'Give tonight everything you have. You have been building toward nights like this all month.',
  'Start thinking about what you keep. Pick two habits from this month that come with you after Eid.',
  'Finish strong. The last days are where most people coast. Same suhoor, same water, same effort.',
  'A full month. Open the Week tab and write down what worked. That is your plan for the other eleven months.',
];
export const coachNote = (day) => COACH_NOTES[Math.min(COACH_NOTES.length, Math.max(1, day)) - 1];

// ---- Routine, activity and goal options ----
export const ROUTINES = [
  { id: 'day', label: 'Day job', hint: 'Roughly nine to five' },
  { id: 'shift', label: 'Shifts', hint: 'Set your own hours' },
  { id: 'student', label: 'Student', hint: 'Classes in the day' },
  { id: 'home', label: 'At home', hint: 'No fixed hours' },
];
export const ACTIVITIES = [
  { id: 'light', label: 'Mostly sitting', hint: 'A daily walk is the goal' },
  { id: 'active', label: 'On my feet', hint: 'Active most days' },
  { id: 'training', label: 'I train', hint: 'Gym or sport, three times a week or more' },
];
export const GOALS = [
  { id: 'worship', label: 'More time for worship', hint: 'Quran, prayer and dua' },
  { id: 'sleep', label: 'Better sleep', hint: 'Protect my nights' },
  { id: 'strength', label: 'Keep my strength', hint: 'Hold on to muscle' },
];
export const WATER_TARGETS = [
  { id: '6', label: '6 glasses' },
  { id: '8', label: '8 glasses' },
  { id: '10', label: '10 glasses' },
];
export const TARAWEEH = [
  { id: 'masjid', label: 'At the masjid' },
  { id: 'home', label: 'At home' },
  { id: 'none', label: 'Not tonight' },
];

// ---- Meal check-ins ----
// Each tag has points. The total picks a verdict, and the missing or unhelpful tags pick the advice.
export const PLATES = {
  suhoor: {
    title: 'Suhoor',
    question: 'What was on your plate before Fajr?',
    tags: [
      { id: 'protein', label: 'Protein', hint: 'eggs, yogurt, lentils, meat', pts: 2 },
      { id: 'slowcarb', label: 'Slow carbs', hint: 'oats, wholegrain bread, brown rice', pts: 2 },
      { id: 'produce', label: 'Fruit or veg', pts: 1 },
      { id: 'fats', label: 'Healthy fats', hint: 'nuts, avocado, olive oil', pts: 2 },
      { id: 'water', label: 'Two glasses of water', pts: 2 },
      { id: 'salty', label: 'Salty food', pts: -1 },
      { id: 'sugary', label: 'Sugary food or juice', pts: -1 },
      { id: 'fried', label: 'Fried food', pts: -1 },
      { id: 'skipped', label: 'I slept through it', pts: 0 },
    ],
    verdicts: [
      { min: 6, label: 'Strong suhoor', line: 'That plate will carry you. Protein and healthy fats keep you full, and slow carbs release energy for hours.' },
      { min: 3, label: 'Solid suhoor', line: 'Good base. One small upgrade tomorrow makes it stronger.' },
      { min: -9, label: 'Light suhoor', line: 'You may feel this one by Asr. Go easy on yourself this afternoon.' },
    ],
    advice: {
      skipped: 'It happens. Tonight, set suhoor out before bed and put the alarm across the room. Even a date, yogurt and water is a suhoor.',
      'no-protein': 'Add protein tomorrow: eggs, yogurt, lentils or last night’s chicken. It is what holds you past Dhuhr.',
      'no-fats': 'Add a healthy fat tomorrow: a handful of nuts, half an avocado or olive oil on your eggs. Fat slows the meal down so it lasts longer.',
      'no-slowcarb': 'Add a slow carb tomorrow: oats, wholegrain bread or brown rice. It burns slower than white bread or cereal.',
      'no-water': 'Two glasses of water at suhoor, sipped, not chugged in the last minute.',
      salty: 'Salty food at suhoor tends to mean a thirstier afternoon. Save it for after iftar.',
      sugary: 'Sweet cereal, pastries and juice burn off by mid-morning. Swap in fruit.',
      fried: 'Fried food sits heavy and does not last. Keep it for an occasional iftar.',
    },
  },
  iftar: {
    title: 'Iftar',
    question: 'How did you break your fast?',
    tags: [
      { id: 'dates', label: 'Dates and water first', pts: 2 },
      { id: 'prayed', label: 'Prayed before the main meal', pts: 1 },
      { id: 'protein', label: 'A proper serving of protein', pts: 3 },
      { id: 'produce', label: 'Vegetables or salad', pts: 2 },
      { id: 'slowcarb', label: 'Slow carbs', pts: 1 },
      { id: 'room', label: 'Stopped before I was stuffed', pts: 2 },
      { id: 'fried', label: 'Fried food', pts: -1 },
      { id: 'sweets', label: 'Sweets or sugary drinks', pts: -1 },
      { id: 'stuffed', label: 'Ate until it hurt', pts: -2 },
    ],
    verdicts: [
      { min: 7, label: 'Strong iftar', line: 'Refuelled without the crash. You will feel the difference in Taraweeh.' },
      { min: 4, label: 'Solid iftar', line: 'Good plate. One change tomorrow tightens it up.' },
      { min: -9, label: 'Heavy iftar', line: 'No guilt. Iftar is a celebration. Tomorrow, try one change.' },
    ],
    advice: {
      'no-dates': 'Open with dates and water, then pause. It takes the edge off so you do not race through the main meal.',
      'no-produce': 'Start the main meal with salad, soup or vegetables. They rehydrate you and slow the rest down.',
      'no-protein': 'Make protein the centre of the plate tomorrow: a palm or two. With only two meals a day, each one has to carry more of it.',
      stuffed: 'Serve one plate, sit down with it, and wait ten minutes before seconds. Fullness arrives late.',
      fried: 'Pick one fried thing you love and enjoy it. Just one.',
      sweets: 'Have the sweet after Taraweeh instead of straight after the fast. It lands softer.',
      'no-room': 'Leave a little room. Taraweeh on a packed stomach is hard work.',
    },
  },
};

export function scorePlate(kind, tags = []) {
  const plate = PLATES[kind];
  const has = (id) => tags.includes(id);
  if (!tags.length) return null;
  if (kind === 'suhoor' && has('skipped')) {
    return { score: -5, label: 'Missed suhoor', line: 'A long day on an empty tank. Be gentle with yourself and protect tonight’s sleep.', tips: [plate.advice.skipped], keys: ['skipped'] };
  }
  const score = plate.tags.filter((t) => has(t.id)).reduce((sum, t) => sum + t.pts, 0);
  const verdict = plate.verdicts.find((v) => score >= v.min);
  const tips = [];
  const keys = [];
  const order = kind === 'suhoor'
    ? [['sugary', has('sugary')], ['salty', has('salty')], ['no-protein', !has('protein')], ['no-fats', !has('fats')], ['no-slowcarb', !has('slowcarb')], ['no-water', !has('water')], ['fried', has('fried')]]
    : [['stuffed', has('stuffed')], ['no-protein', !has('protein')], ['no-dates', !has('dates')], ['no-produce', !has('produce')], ['no-room', !has('room') && !has('stuffed')], ['sweets', has('sweets')], ['fried', has('fried')]];
  for (const [key, on] of order) if (on && tips.length < 2) { tips.push(plate.advice[key]); keys.push(key); }
  return { score, label: verdict.label, line: verdict.line, tips, keys };
}

// The same advice, worded for the top of the following day.
export const CARRY = {
  suhoor: {
    skipped: 'You slept through suhoor yesterday. Even a date, yogurt and water counts. Tonight, set it out before bed.',
    'no-protein': 'Yesterday’s suhoor was short on protein. Add eggs, yogurt, lentils or leftover chicken today.',
    'no-fats': 'Yesterday’s suhoor had no healthy fat. Add nuts, avocado or olive oil today so the meal lasts longer.',
    'no-slowcarb': 'Yesterday’s suhoor had no slow carb. Add oats, wholegrain bread or brown rice today.',
    'no-water': 'You skipped water at suhoor yesterday. Two glasses today, sipped.',
    salty: 'Yesterday’s suhoor was salty. Keep the salt for after iftar today and see if the afternoon is less thirsty.',
    sugary: 'Yesterday’s suhoor was sugary. Swap in fruit today and see if your energy holds longer.',
    fried: 'Yesterday’s suhoor was fried. Go lighter today.',
  },
  iftar: {
    stuffed: 'You ate until it hurt yesterday. Tonight: one plate, sit down with it, and wait ten minutes before seconds.',
    'no-protein': 'Yesterday’s iftar was short on protein. Make it the centre of the plate tonight.',
    'no-dates': 'Tonight, open with dates and water, then pause before the main meal.',
    'no-produce': 'Yesterday’s plate had no vegetables. Start tonight’s meal with salad, soup or vegetables.',
    'no-room': 'Tonight, leave a little room. Taraweeh is easier for it.',
    sweets: 'Tonight, save the sweet for after Taraweeh.',
    fried: 'Tonight, pick one fried thing you love and enjoy it. Just one.',
  },
};

// ---- Energy check-in ----
export const ENERGY_LEVELS = [
  { n: 1, label: 'Empty' },
  { n: 2, label: 'Low' },
  { n: 3, label: 'Okay' },
  { n: 4, label: 'Good' },
  { n: 5, label: 'Strong' },
];
export const ENERGY_TAGS = [
  { id: 'thirsty', label: 'Thirsty' },
  { id: 'hungry', label: 'Hungry' },
  { id: 'sleepy', label: 'Sleepy' },
  { id: 'headache', label: 'Headache' },
  { id: 'foggy', label: 'Foggy' },
  { id: 'stressed', label: 'Stressed' },
];

export function energyResponse(level, tags = []) {
  const lines = [];
  if (level >= 4) lines.push('Good. Notice what you did last night and this morning, because that is your formula.');
  else if (level === 3) lines.push('Holding steady. That is a win on a fasting day.');
  else lines.push('Thanks for being honest. Today’s plan gets lighter and tonight’s bedtime moves earlier. Nothing to make up.');

  const fix = {
    thirsty: 'Thirsty: tonight, spread your glasses from iftar to suhoor instead of loading up at the end.',
    hungry: 'Hungry: tomorrow’s suhoor needs more protein and slow carbs. Log your plate so we can check.',
    sleepy: 'Sleepy: take twenty minutes after Dhuhr if you can, and guard tonight’s lights-out time.',
    headache: 'Headache: common in the first week, often from less caffeine or water. Drink steadily after iftar and ease off coffee gradually.',
    foggy: 'Foggy: move the thinking work to the morning and do the routine work now.',
    stressed: 'Stressed: two minutes of slow breathing after your next prayer. Then one task, not five.',
  };
  for (const t of tags) if (fix[t] && lines.length < 3) lines.push(fix[t]);
  return lines;
}

export const SAFETY_NOTE = 'If you feel faint, dizzy or unwell, stop and look after yourself. If you have a medical condition, take medication, or are pregnant or breastfeeding, speak to your doctor about fasting.';

// ---- Reflection ----
export const HELPERS = [
  { id: 'suhoor', label: 'A proper suhoor' },
  { id: 'water', label: 'Enough water' },
  { id: 'nap', label: 'A nap' },
  { id: 'early', label: 'An early night' },
  { id: 'move', label: 'Moving my body' },
  { id: 'quran', label: 'Time with the Quran' },
  { id: 'light-iftar', label: 'A lighter iftar' },
  { id: 'plan', label: 'Having a plan' },
  { id: 'people', label: 'Family or friends' },
];

// Habits tracked on the week view. Each one is read from the day's log.
export const HABITS = [
  { id: 'suhoor', label: 'Suhoor' },
  { id: 'water', label: 'Water' },
  { id: 'move', label: 'Move' },
  { id: 'quran', label: 'Quran' },
  { id: 'sleep', label: 'Sleep' },
  { id: 'prayers', label: 'Prayers' },
];

export const GLASS_NOTE = 'One glass is 250 ml, about a cup. Water first. Milk and soup count too. Go easy on tea and coffee.';
export function waterPacing(target) {
  if (target <= 6) return 'Two at iftar, one with the meal, one around Isha, two at suhoor.';
  if (target >= 10) return 'Two at iftar, one with the meal, three around Isha and Taraweeh, one before bed, three across suhoor.';
  return 'Two at iftar, one with the meal, two around Isha, one before bed, two at suhoor.';
}
