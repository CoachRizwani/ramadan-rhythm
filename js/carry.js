// The one thing a day hands on to the next.
// The same result feeds two places: the wrap-up ("for tomorrow") and the top of the
// following day ("from yesterday"), so the two always agree.

import { HELPERS, CARRY, scorePlate } from './content.js';
import { dayEnergy } from './insights.js';

function hasAnything(log) {
  return !!log && (Object.keys(log.done || {}).length > 0 || log.water > 0 || (log.energy || []).length > 0
    || !!log.suhoor || !!log.iftar || !!(log.reflect && (log.reflect.tags.length || log.reflect.note)));
}

// Which block of the day each helper belongs to.
const HELPER_BLOCK = { suhoor: 'suhoor', water: 'iftar', nap: 'nap', early: 'sleep', move: 'move', quran: 'quran-1', 'light-iftar': 'dinner' };

// Returns null when the day has nothing logged.
// Otherwise { key, block, tomorrow, today }: block is the plan block it relates to, if any.
export function carryOver(log, waterTarget = 8) {
  if (!hasAnything(log)) return null;

  const energy = dayEnergy(log);
  if (energy !== null && energy <= 2) {
    return {
      key: 'energy', block: 'move',
      tomorrow: 'Tomorrow runs lighter: easier movement and an earlier night.',
      today: 'Your energy ran low yesterday, so today is lighter: easier movement and an earlier night.',
    };
  }

  const plates = [['suhoor', log.suhoor], ['iftar', log.iftar]]
    .map(([kind, entry]) => (entry ? { kind, result: scorePlate(kind, entry.tags) } : null))
    .filter((p) => p && p.result && p.result.keys.length);
  const fromPlate = (p) => {
    const key = p.result.keys[0];
    const block = p.kind === 'suhoor' ? 'suhoor' : key === 'no-dates' ? 'iftar' : 'dinner';
    return { key: `${p.kind}:${key}`, block, tomorrow: p.result.tips[0], today: CARRY[p.kind][key] || p.result.tips[0] };
  };
  const weak = plates.find((p) => !p.result.label.startsWith('Strong'));
  if (weak) return fromPlate(weak);

  if ((log.water || 0) < waterTarget - 2) {
    return {
      key: 'water', block: 'iftar',
      tomorrow: 'One thing for tomorrow: start your water at iftar and keep a glass in reach all evening.',
      today: `You logged ${log.water || 0} of ${waterTarget} glasses yesterday. Start at iftar tonight and keep a glass in reach all evening.`,
    };
  }

  const helped = log.reflect && log.reflect.tags.length ? HELPERS.find((h) => h.id === log.reflect.tags[0]) : null;
  if (helped) {
    const what = helped.label.charAt(0).toLowerCase() + helped.label.slice(1);
    return {
      key: `helper:${helped.id}`, block: HELPER_BLOCK[helped.id] || null,
      tomorrow: `You said ${what} helped. Make room for it again tomorrow.`,
      today: `Yesterday you said ${what} helped. Make room for it again today.`,
    };
  }

  if (plates.length) return fromPlate(plates[0]);

  return {
    key: 'steady', block: null,
    tomorrow: 'Same again tomorrow. Keeping it up is the win.',
    today: 'Yesterday went to plan. Same again today.',
  };
}
