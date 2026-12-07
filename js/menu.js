// Rotating menu week math (D40) and the Thursday bake / Friday treat lists (D43).
// Week 1 is the Monday in menuStart (default 30 Nov 2026). The week number is
// floor(days since that Monday / 7) mod 4, plus 1. A skipped week keeps counting.
// The bake is that same week count mod 6, and the treat is that count mod 8.

import { dateShift, daysBetween, isISO, weekStart, weekday } from './dates.js';
import { MENU_DATA } from './menu-data.js';

export const MENU_START_DEFAULT = '2026-11-30';

export const THURSDAY_BAKES = [
  'Rolls',
  'Biscuits',
  'Flatbread',
  'Pizza dough',
  'Sweet bread',
  'Muffins',
];

export const FRIDAY_TREATS = [
  'Cookies',
  'Brownies',
  'Cake',
  'Pie',
  'Cinnamon rolls',
  'Fruit crisp',
  'Pudding',
  'Homemade snack bars',
];

const SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function menuStartOf(state) {
  return isISO(state?.menuStart) ? state.menuStart : MENU_START_DEFAULT;
}

/** Weeks since the menu start Monday. Negative when the date is before that Monday. */
export function weeksSinceStart(iso, start = MENU_START_DEFAULT) {
  const origin = isISO(start) ? start : MENU_START_DEFAULT;
  return Math.floor(daysBetween(origin, iso) / 7);
}

/** Non-negative remainder, so a week before the start still names a real item. */
export function cycleIndex(n, length) {
  const len = length | 0;
  if (len <= 0) return 0;
  const index = Math.trunc(Number(n) || 0) % len;
  return (index + len) % len;
}

/** 1–4. Dates before the start Monday still land on a week in the cycle. */
export function menuWeekNumber(iso, start = MENU_START_DEFAULT) {
  return cycleIndex(weeksSinceStart(iso, start), 4) + 1;
}

export function thursdayBake(iso, start = MENU_START_DEFAULT) {
  return THURSDAY_BAKES[cycleIndex(weeksSinceStart(iso, start), THURSDAY_BAKES.length)];
}

export function fridayTreat(iso, start = MENU_START_DEFAULT) {
  return FRIDAY_TREATS[cycleIndex(weeksSinceStart(iso, start), FRIDAY_TREATS.length)];
}

/** Monday that opens the 4-week cycle containing iso. */
export function cycleMonday(iso, start = MENU_START_DEFAULT) {
  const origin = isISO(start) ? start : MENU_START_DEFAULT;
  const cycle = Math.floor(daysBetween(origin, iso) / 28);
  return dateShift(origin, cycle * 28);
}

/** Calendar Monday for menu week 1–4 inside the cycle that contains iso. */
export function mondayOfMenuWeek(iso, start, weekNumber) {
  const n = Math.min(4, Math.max(1, Number(weekNumber) || 1));
  return dateShift(cycleMonday(iso, start), (n - 1) * 7);
}

export function menuWeekBlock(weekNumber) {
  return MENU_DATA.weeks.find(w => w.week === weekNumber) || MENU_DATA.weeks[0];
}

export function menuDay(iso, start = MENU_START_DEFAULT) {
  const week = menuWeekNumber(iso, start);
  const name = SHORT[weekday(iso)];
  const day = menuWeekBlock(week).days.find(d => d.weekday === name);
  return { week, day };
}

export function viewedMenuWeek(state, today) {
  const picked = Number(state?.ui?.menuWeek);
  if (picked >= 1 && picked <= 4) return picked;
  return menuWeekNumber(today, menuStartOf(state));
}

/** Snap a chosen date to the Monday of that week, so Week 1 always starts on a Monday. */
export function setMenuStart(state, iso) {
  if (!isISO(iso)) return menuStartOf(state);
  state.menuStart = weekStart(iso);
  return state.menuStart;
}

export function monthlyGroceryItems() {
  const out = [];
  MENU_DATA.groceries.monthly.forEach((section, s) => {
    section.items.forEach((item, i) => {
      out.push({ id: 'm' + s + '-' + i, section: section.section, name: item.name, qty: item.qty });
    });
  });
  return out;
}

export function weeklyGroceryItems(weekNumber) {
  const block = MENU_DATA.groceries.weekly.find(w => w.week === weekNumber) || MENU_DATA.groceries.weekly[0];
  const out = [];
  block.sections.forEach((section, s) => {
    section.items.forEach((item, i) => {
      out.push({ id: 'w' + weekNumber + '-' + s + '-' + i, section: section.section, name: item.name, qty: item.qty });
    });
  });
  return out;
}

export function groceryMonthKey(iso) {
  return String(iso).slice(0, 7);
}

function bag(state) {
  if (!state.groceries || typeof state.groceries !== 'object') state.groceries = {};
  if (!state.groceries.monthly || typeof state.groceries.monthly !== 'object') state.groceries.monthly = {};
  if (!state.groceries.weekly || typeof state.groceries.weekly !== 'object') state.groceries.weekly = {};
  if (!state.groceries.sabbat || typeof state.groceries.sabbat !== 'object') state.groceries.sabbat = {};
  return state.groceries;
}

export function groceryChecked(state, period, bucket, id) {
  const g = state.groceries;
  return !!g?.[period]?.[bucket]?.[id];
}

export function toggleGrocery(state, period, bucket, id, on) {
  if (period !== 'monthly' && period !== 'weekly' && period !== 'sabbat') return { xp: 0, gold: 0 };
  if (!bucket || !id) return { xp: 0, gold: 0 };
  const g = bag(state);
  const slot = g[period][bucket] || (g[period][bucket] = {});
  if (on) slot[id] = true;
  else delete slot[id];
  return { xp: 0, gold: 0 };
}

export function clearGrocery(state, period, bucket) {
  if (period !== 'monthly' && period !== 'weekly') return;
  const g = bag(state);
  if (bucket) g[period][bucket] = {};
}

export { MENU_DATA };
