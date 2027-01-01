// Big cleans (D42) and the home maintenance rows they share dates with.
// A finished Big clean pays the same package as Today's main cleaning task on a
// focus day: that task is 1 XP and 1 gold, plus the +1 focus bonus (D6).
// The awards use their own keys, so the main clean's focus bonus is untouched.
// Checking one never moves a room level (D36). Nothing here is shown as overdue.

import { dateShift, isISO, parseISO, isoOf, weekStart, weekday } from './dates.js';
import { dayTypeOf, isHoliday } from './days.js';
import { focusRoomIds } from './rooms.js';

/** Task XP, matching h-main-clean in the home list. */
export const BIG_CLEAN_TASK_XP = 1;
/** Focus bonus XP, matching the weekday cleaning focus bonus. */
export const BIG_CLEAN_FOCUS_XP = 1;
/** Hearthgold, matching an ordinary home task. */
export const BIG_CLEAN_GOLD = 1;

export const CADENCE_MONTHS = {
  monthly: 1,
  quarterly: 3,
  'semi-annual': 6,
  annual: 12,
};

export const MAINTENANCE_DEFAULTS = [
  { id: 'hvac', name: 'HVAC filter', cadenceMonths: 1 },
  { id: 'smoke', name: 'Smoke detectors', cadenceMonths: 1 },
  { id: 'dryer', name: 'Dryer vent cleaning', cadenceMonths: 12 },
  { id: 'water', name: 'Water heater check', cadenceMonths: 12 },
  { id: 'appliance', name: 'Appliance service', cadenceMonths: 12 },
  { id: 'oil', name: 'Car oil change', cadenceMonths: 3 },
];

/**
 * One checkbox per draft bullet, so a Tuesday with four phrases is still one pay.
 * planOnly items stay on the Plan list. house items show on Thursday with any room open.
 * Linked maintenance id updates the tracker when this is checked, and the other way.
 */
export const BIG_CLEANS = [
  { id: 'bath-monthly', cadence: 'monthly', weekdays: [5], rooms: ['bath'], label: 'Wash bath mats; wipe the mirror; a quick toiletries tidy' },
  { id: 'kitchen-monthly', cadence: 'monthly', weekdays: [2], rooms: ['kitchen'], label: 'Sanitize the trash can; wipe cabinet fronts' },
  { id: 'beds-monthly', cadence: 'monthly', weekdays: [1], rooms: ['mine', 'kids'], label: 'Wash all sheets and pillowcases; wipe nightstands' },
  { id: 'living-monthly', cadence: 'monthly', weekdays: [3], rooms: ['living'], label: 'Dust shelves; wipe electronics / screens' },
  { id: 'washer-monthly', cadence: 'monthly', weekdays: [5], rooms: ['laundry'], label: 'Run a washer cleaning cycle; tidy laundry supplies' },
  { id: 'hvac-monthly', cadence: 'monthly', weekdays: [4], house: true, maintenance: 'hvac', label: 'Check the HVAC filter and replace it if it is dirty' },
  { id: 'smoke-monthly', cadence: 'monthly', weekdays: [4], house: true, maintenance: 'smoke', label: 'Test smoke and CO detectors' },

  { id: 'bath-quarter', cadence: 'quarterly', weekdays: [5], rooms: ['bath'], label: 'Scrub the toilet more thoroughly; clean shower grout' },
  { id: 'kitchen-quarter', cadence: 'quarterly', weekdays: [2], rooms: ['kitchen'], label: 'Clean the refrigerator; clean the oven; organize the pantry; a deeper cabinet clean' },
  { id: 'beds-quarter', cadence: 'quarterly', weekdays: [1], rooms: ['mine', 'kids'], label: 'Vacuum floors more thoroughly, including under the bed if you can; a light closet tidy' },
  { id: 'living-quarter', cadence: 'quarterly', weekdays: [3], rooms: ['living'], label: 'Vacuum under furniture; vacuum or wipe furniture; wash interior windows in living areas' },
  { id: 'hvac-quarter', cadence: 'quarterly', weekdays: [4], house: true, maintenance: 'hvac', label: 'Replace the HVAC filter if it was not replaced this quarter' },
  { id: 'fans-quarter', cadence: 'quarterly', weekdays: [4], house: true, label: 'Dust ceiling fans and vent covers' },

  { id: 'mattress-semi', cadence: 'semi-annual', weekdays: [1], rooms: ['mine', 'kids'], label: 'Rotate mattresses' },
  { id: 'batteries-semi', cadence: 'semi-annual', weekdays: [4], house: true, maintenance: 'smoke', label: 'Replace smoke / CO detector batteries' },
  { id: 'behind-semi', cadence: 'semi-annual', weekdays: [2], rooms: ['kitchen'], label: 'Clean behind and under the fridge and stove' },
  { id: 'windows-semi', cadence: 'semi-annual', weekdays: [3], rooms: ['living'], label: 'Wash windows more thoroughly if the quarterly pass was skipped' },
  { id: 'gutters-semi', cadence: 'semi-annual', weekdays: [4], house: true, label: 'Gutters, if the house has them' },

  { id: 'dryer-annual', cadence: 'annual', weekdays: [4], house: true, rooms: ['laundry'], maintenance: 'dryer', label: 'Clean the dryer vent' },
  { id: 'water-annual', cadence: 'annual', weekdays: [4], house: true, maintenance: 'water', label: 'Water heater check' },
  { id: 'appliance-annual', cadence: 'annual', weekdays: [4], house: true, maintenance: 'appliance', label: 'Appliance service check (fridge coils, washer hoses, dryer lint housing)' },
  { id: 'hvac-pro-annual', cadence: 'annual', weekdays: [4], house: true, label: 'HVAC professional service' },
  { id: 'extinguisher-annual', cadence: 'annual', weekdays: [4], house: true, label: 'Fire-extinguisher check' },

  { id: 'den-office', cadence: 'quarterly', weekdays: [3], rooms: [], planOnly: true, label: 'Den / office: paperwork sort, dust shelves, clean the keyboard, vacuum that floor' },
];

export function addMonths(iso, n) {
  const src = parseISO(iso);
  const day = src.getDate();
  const target = new Date(src.getFullYear(), src.getMonth() + n, 1, 12);
  const last = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  target.setDate(Math.min(day, last));
  return isoOf(target);
}

export function bigCleanById(id) {
  return BIG_CLEANS.find(item => item.id === id) || null;
}

function cleanRecord(raw) {
  const rec = {
    lastDone: isISO(raw?.lastDone) ? raw.lastDone : null,
    nextDue: isISO(raw?.nextDue) ? raw.nextDue : null,
    paidOn: isISO(raw?.paidOn) ? raw.paidOn : null,
    notes: typeof raw?.notes === 'string' ? raw.notes : '',
  };
  if (raw?.prior && typeof raw.prior === 'object') {
    rec.prior = {
      lastDone: isISO(raw.prior.lastDone) ? raw.prior.lastDone : null,
      nextDue: isISO(raw.prior.nextDue) ? raw.prior.nextDue : null,
      paidOn: isISO(raw.prior.paidOn) ? raw.prior.paidOn : null,
    };
  }
  return rec;
}

function blankMaintenance(d) {
  return {
    id: d.id,
    name: d.name,
    lastDone: null,
    nextDue: null,
    notes: '',
    cadenceMonths: d.cadenceMonths,
    builtIn: true,
  };
}

function cleanMaintenance(raw) {
  const known = MAINTENANCE_DEFAULTS.find(d => d.id === raw.id);
  const cadence = Math.floor(Number(raw.cadenceMonths));
  const row = {
    id: String(raw.id),
    name: String(raw.name || known?.name || 'Maintenance'),
    lastDone: isISO(raw.lastDone) ? raw.lastDone : null,
    nextDue: isISO(raw.nextDue) ? raw.nextDue : null,
    notes: typeof raw.notes === 'string' ? raw.notes : '',
    cadenceMonths: Number.isFinite(cadence) && cadence > 0 ? cadence : (known?.cadenceMonths || 1),
    builtIn: raw.builtIn !== false && !!known,
  };
  if (raw.prior && typeof raw.prior === 'object') {
    row.prior = {
      lastDone: isISO(raw.prior.lastDone) ? raw.prior.lastDone : null,
      nextDue: isISO(raw.prior.nextDue) ? raw.prior.nextDue : null,
      stampedOn: isISO(raw.prior.stampedOn) ? raw.prior.stampedOn : null,
    };
  }
  return row;
}

export function normalizeBigCleans(state, today) {
  const src = state.bigCleans && typeof state.bigCleans === 'object' && !Array.isArray(state.bigCleans)
    ? state.bigCleans
    : {};
  const next = {};
  for (const item of BIG_CLEANS) {
    const raw = src[item.id];
    const rec = cleanRecord(raw);
    if (!raw && item.cadence !== 'monthly') rec.nextDue = addMonths(today, CADENCE_MONTHS[item.cadence]);
    next[item.id] = rec;
  }
  for (const [id, raw] of Object.entries(src)) {
    if (!next[id] && raw && typeof raw === 'object') next[id] = cleanRecord(raw);
  }
  state.bigCleans = next;

  const rows = Array.isArray(state.maintenance) ? state.maintenance.filter(r => r && r.id != null) : [];
  const cleaned = rows.map(cleanMaintenance);
  for (const d of MAINTENANCE_DEFAULTS) {
    if (!cleaned.some(r => r.id === d.id)) cleaned.push(blankMaintenance(d));
  }
  state.maintenance = cleaned;
}

/** Sick Day, Holiday, Hyperfocus, and an explicit Bad Day hide Big cleans the way cleaning leaves the essentials view. */
export function bigCleansHidden(state, iso) {
  const day = state.days?.[iso];
  const type = dayTypeOf(day?.notes, iso);
  if (type === 'sick' || type === 'hyperfocus' || type === 'holiday') return true;
  return !!day?.badDay;
}

/** Due on iso when the next look is today or earlier, or when a monthly item has never been scheduled. */
export function dueBy(rec, item, iso) {
  if (rec?.nextDue) return rec.nextDue <= iso;
  if (rec?.lastDone) return addMonths(rec.lastDone, CADENCE_MONTHS[item.cadence] || 1) <= iso;
  return true;
}

function focusDateOf(resetDay, focusWd) {
  return dateShift(weekStart(resetDay), focusWd - 1);
}

function doneBetween(rec, start, end) {
  if (rec?.paidOn && rec.paidOn >= start && rec.paidOn <= end) return true;
  if (rec?.lastDone && rec.lastDone >= start && rec.lastDone <= end) return true;
  return false;
}

/**
 * Big cleans to show under the room card, on that room's focus day.
 * They sit with Today's main cleaning task no matter which room is open,
 * the same way the main clean does. House-wide Thursday items are included.
 * Overflow: Saturday only, still-open Mon–Fri items whose focus day was not a Holiday.
 */
export function bigCleansForHome(state, iso) {
  if (bigCleansHidden(state, iso)) return [];
  const wd = weekday(iso);
  const focused = focusRoomIds(wd);
  const out = [];
  for (const item of BIG_CLEANS) {
    if (item.planOnly) continue;
    const rec = state.bigCleans?.[item.id] || {};
    const paid = rec.paidOn === iso;
    const onOwnDay = item.weekdays.includes(wd);
    const roomOk = !!item.house || (item.rooms || []).some(id => focused.includes(id));
    if (onOwnDay && roomOk && (paid || dueBy(rec, item, iso))) {
      out.push({ item, overflow: false });
      continue;
    }
    if (wd !== 6 || item.weekdays.includes(6)) continue;
    const focusWd = item.weekdays.find(d => d >= 1 && d <= 5);
    if (focusWd == null) continue;
    const focusDate = focusDateOf(iso, focusWd);
    if (isHoliday(state.days?.[focusDate]?.notes, focusDate)) continue;
    if (doneBetween(rec, focusDate, iso)) continue;
    if (!dueBy(rec, item, focusDate)) continue;
    out.push({ item, overflow: true });
  }
  return out;
}

export function rollBigClean(item, date) {
  return addMonths(date, CADENCE_MONTHS[item.cadence] || 1);
}

function itemWeekday(item) {
  return item.weekdays.find(d => d >= 1 && d <= 5) ?? item.weekdays[0];
}

/** Cadence due date: stored next look, last done plus cadence, or today if never scheduled. */
export function bigCleanDueDate(rec, item, today) {
  if (rec?.nextDue) return rec.nextDue;
  if (rec?.lastDone) return addMonths(rec.lastDone, CADENCE_MONTHS[item.cadence] || 1);
  return today;
}

/** First date on or after iso that falls on this item’s own weekday. */
export function rollToOwnWeekday(iso, item) {
  const wd = itemWeekday(item);
  const cur = weekday(iso);
  return dateShift(iso, (wd - cur + 7) % 7);
}

/**
 * Date this Big clean will next show on Home: its next due date rolled forward
 * to its own weekday. If that due date is today or earlier, the next own weekday
 * on or after today.
 */
export function nextBigCleanHomeDate(state, item, today) {
  const rec = state.bigCleans?.[item.id] || {};
  const due = bigCleanDueDate(rec, item, today);
  const start = due > today ? due : today;
  return rollToOwnWeekday(start, item);
}

/**
 * Next Big cleans that are not due today, soonest first.
 * Hidden days still list these; today’s due items stay off this list.
 */
export function comingUpBigCleans(state, today, limit = 5) {
  const todayIds = new Set(bigCleansForHome(state, today).map(row => row.item.id));
  const rows = [];
  for (const item of BIG_CLEANS) {
    if (item.planOnly) continue;
    if (todayIds.has(item.id)) continue;
    const showOn = nextBigCleanHomeDate(state, item, today);
    if (!showOn || showOn <= today) continue;
    rows.push({ item, showOn });
  }
  rows.sort((a, b) => (a.showOn < b.showOn ? -1 : a.showOn > b.showOn ? 1 : 0));
  return rows.slice(0, limit);
}

export function stampMaintenance(state, rowId, date) {
  const row = (state.maintenance || []).find(r => r.id === rowId);
  if (!row) return;
  if (!row.prior || row.prior.stampedOn !== date) {
    row.prior = { lastDone: row.lastDone, nextDue: row.nextDue, stampedOn: date };
  }
  row.lastDone = date;
  row.nextDue = addMonths(date, row.cadenceMonths || 1);
}

export function restoreMaintenance(state, rowId, date) {
  const still = BIG_CLEANS.some(item => item.maintenance === rowId && state.bigCleans?.[item.id]?.paidOn === date);
  if (still) return;
  const row = (state.maintenance || []).find(r => r.id === rowId);
  if (!row?.prior || row.prior.stampedOn !== date) return;
  row.lastDone = row.prior.lastDone;
  row.nextDue = row.prior.nextDue;
  delete row.prior;
}

/** Tracker edit. Moves linked Big-clean dates and pays nothing. */
export function setMaintenanceLastDone(state, rowId, iso) {
  const row = (state.maintenance || []).find(r => r.id === rowId);
  if (!row) return;
  delete row.prior;
  if (!isISO(iso)) {
    row.lastDone = null;
    row.nextDue = null;
  } else {
    row.lastDone = iso;
    row.nextDue = addMonths(iso, row.cadenceMonths || 1);
  }
  for (const item of BIG_CLEANS) {
    if (item.maintenance !== rowId) continue;
    const rec = state.bigCleans[item.id];
    if (!rec) continue;
    rec.lastDone = row.lastDone;
    rec.nextDue = row.lastDone ? addMonths(row.lastDone, CADENCE_MONTHS[item.cadence] || 1) : null;
  }
}

export function setMaintenanceNextDue(state, rowId, iso) {
  const row = (state.maintenance || []).find(r => r.id === rowId);
  if (!row) return;
  row.nextDue = isISO(iso) ? iso : null;
  for (const item of BIG_CLEANS) {
    if (item.maintenance !== rowId) continue;
    if ((CADENCE_MONTHS[item.cadence] || 1) !== row.cadenceMonths) continue;
    const rec = state.bigCleans[item.id];
    if (rec) rec.nextDue = row.nextDue;
  }
}

export function bigCleanLabel(id) {
  return bigCleanById(id)?.label || id;
}
