![Ramadan Rhythm](brand/logo.webp)

# Ramadan Rhythm

A daily wellness planner for Ramadan. Plenty of apps track worship. This one looks after the body that shows up for it: food, water, sleep and movement, planned around your local prayer times.

Built by Coach Rizwani, ISSA Certified Trainer and Nutritionist, for the BuildGood Ramadan Global Buildathon (7 to 13 December 2026), Productivity track.

## For judges

Open the live app and press **Try the demo** on the first screen. It loads a sample week and opens on day 7, the day after a hard one, so you can see the plan adapt, the note carried over from the day before, and the patterns on the Week tab. Use the plus button to step to day 21 and see the plan change for the last ten nights.

Live app: https://coachrizwani.github.io/ramadan-rhythm/

## What it does

1. **Four questions.** Where you are fasting, what your days look like (including whether you are the one preparing iftar), how active you are, and where you want extra help: more time for worship, better sleep, or keeping your strength.
2. **Today's rhythm.** A full day built from your Fajr and Maghrib times: suhoor, all five prayers, work, movement, iftar, Taraweeh, Quran, wind down and sleep. A countdown and a 24-hour strip show where you are in the fast.
3. **Check off and check in.** Tick habits as you go, count your water, log your energy in ten seconds, and note what was on your plate at suhoor and iftar. Each check-in gives plain feedback, with no grades and no guilt.
4. **Wrap up the day.** One tap closes the day with a short summary and one thing to carry into tomorrow. That one thing then shows at the top of the next day and on the block it relates to. Each day keeps its own log, and you can go back, edit and wrap up again.
5. **Adapt.** If your energy runs low, the next plan gets lighter: easier movement and an earlier night.
6. **Three phases.** The month is planned like a season: settle in (days 1 to 10), hold steady (11 to 20), and the last ten nights, when the plan protects the night with lighter movement, a nap and a night prayer before suhoor. Each day opens with a short coach's note.
7. **Put Ramadan in your calendar.** One file adds a suhoor wake-up, iftar and lights-out for every day of the month, with alerts, so the phone does the reminding and the app can stay closed.
8. **Your week.** Seven days of habits and energy, and the patterns behind your good days.

Ramadan has not started yet, so the app opens in preview mode: it shows how any day of the coming Ramadan will run in your city. You can also practise on today's prayer times.

## How it is built

No sign-in, no server, no tracking. Everything is saved on the person's own device.

Plans come from written rules, not from a live AI model, so they are instant, free and always available.

The code is split into small parts so each can be changed without touching the rest:

| File | Job |
| --- | --- |
| `js/prayer.js` | Prayer times, time zones, the Hijri calendar and when Ramadan starts |
| `js/plan.js` | The rules that turn prayer times and a profile into a day |
| `js/content.js` | Every piece of guidance, the meal and energy feedback, and the references |
| `js/insights.js` | The week view and the patterns it finds |
| `js/carry.js` | The one thing each day hands on to the next |
| `js/calendar.js` | The calendar file for the whole month |
| `js/store.js` | Saving and loading on the device |
| `js/cities.js` | Built-in city list |
| `js/views/` | One file per screen: today, check in, week, setup, plus the day wrap-up |
| `js/main.js` | Ties it together and handles taps |
| `css/app.css` | The look |

## Run it

It is a static site. Serve the folder with any web server:

```
python3 -m http.server 8000
```

Then open http://localhost:8000.

Run the checks for prayer times and the plan rules:

```
node test/plan.test.mjs
```

## Guidance and references

This app gives general wellness guidance, not medical advice. Anyone with a medical condition, on medication, pregnant or breastfeeding should speak to their doctor about fasting.

Health guidance draws on:

- British Nutrition Foundation, A healthy Ramadan
- Aspetar clinical guidelines: Ramadan fasting and exercise for healthy individuals
- British Heart Foundation, A heart-healthy Ramadan
- Rains and others (2015), Nutrition Journal: protein-rich breakfasts, fullness and blood sugar

Hadith references were checked against Arabic sources through Qaf (qaf.ai) and are given in plain-English renderings. Quran wording is quoted from the M.A.S. Abdel Haleem translation via Quran.com. Each reference in the app links to its source.

## Tools used

- Claude (Anthropic) for planning, code and design
- adhan-js for prayer time calculation (MIT licence, in `vendor/`)
- Sofia Sans and Sofia Sans Extra Condensed typefaces (SIL Open Font Licence, in `fonts/`)
