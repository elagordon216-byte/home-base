// D47. Glasses of water for one day. A count only: no XP, gold, streak, or checklist credit.

import { blankDay } from './defaults.js';

export const WATER_GLASSES = 8;

export function waterCount(state, date) {
  const raw = state?.days?.[date]?.water;
  if (raw == null || raw === '') return 0;
  const n = Math.floor(Number(raw));
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(WATER_GLASSES, n));
}

/**
 * Tap glass `glass` (1–8). Fills every glass up through that one.
 * Tapping the last filled glass empties just that glass, so a mis-tap is one tap to undo.
 */
export function tapWater(state, date, glass) {
  if (!state.days || typeof state.days !== 'object' || Array.isArray(state.days)) state.days = {};
  if (!state.days[date] || typeof state.days[date] !== 'object' || Array.isArray(state.days[date])) {
    state.days[date] = blankDay();
  }
  const current = waterCount(state, date);
  const n = Number(glass);
  if (!Number.isInteger(n) || n < 1 || n > WATER_GLASSES) return current;
  const next = n === current ? n - 1 : n;
  state.days[date].water = next;
  return next;
}

/** Clamp a saved count. A day with no water field is left alone so an older backup stays as it was. */
export function normalizeDayWater(day) {
  if (!day || typeof day !== 'object' || !Object.prototype.hasOwnProperty.call(day, 'water')) return;
  if (day.water == null || day.water === '') {
    delete day.water;
    return;
  }
  const n = Math.floor(Number(day.water));
  day.water = Number.isFinite(n) ? Math.max(0, Math.min(WATER_GLASSES, n)) : 0;
}
