// Now card (D28, D29, D48, D49).
// Preschool days (Mon–Thu in session): morning until 7:50, pre-nap, nap writing, pre-pickup, pickup.
// Non-school days (Fri–Sun, breaks, and holidays): morning until 8:00, pre-nap, nap time, afternoon.
// A holiday uses that clock for the card title and range, and still shows only the four essentials.
// Sick Day and Hyperfocus stay on the essentials block.

import { weekday } from './dates.js';
import { BADDAY_ITEMS, DEFAULT_LISTS } from './v2-data.js';
import { dayTypeOf, essentialsOn, morningNovelOptional, napWritingOptional, noNapWriting, noWriting, preschoolUnlikely } from './days.js';
import { isWorkoutDay, WORKOUT_ID } from './workouts.js';
import { focusRoomIds } from './rooms.js';
import { weekdayPlan } from './rhythm.js';

export const TIME = {
  morningEnd: 7 * 60 + 50,
  nonschoolMorningEnd: 8 * 60,
  napStart: 12 * 60,
  prePickupStart: 14 * 60,
  preschoolEnd: 15 * 60 + 20,
  daytimeEnd: 17 * 60,
  eveningEnd: 20 * 60 + 30,
};

const XP = {};
for (const group of Object.values(DEFAULT_LISTS)) {
  for (const [id, , xp] of group) XP[id] = xp;
}

const LABEL = {};
for (const group of Object.values(DEFAULT_LISTS)) {
  for (const [id, label] of group) LABEL[id] = label;
}
for (const [id, label] of BADDAY_ITEMS) LABEL[id] = label;

function clock(min) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hr = h % 12 || 12;
  return m ? `${hr}:${String(m).padStart(2, '0')} ${suffix}` : `${hr} ${suffix}`;
}

/** Weekends, break days, and holidays. Preschool Mon–Thu stay on the 7:50 clock. */
export function nonSchoolSchedule(wd, dayType) {
  if (dayType === 'break' || dayType === 'holiday') return true;
  return wd === 0 || wd === 5 || wd === 6;
}

export function blockFor(minutes, { wd, dayType }) {
  const off = nonSchoolSchedule(wd, dayType);
  if (minutes < (off ? TIME.nonschoolMorningEnd : TIME.morningEnd)) return 'morning';
  if (minutes >= TIME.eveningEnd) return 'author';
  if (minutes >= TIME.daytimeEnd) return 'evening';
  if (off) {
    if (minutes < TIME.napStart) return 'nonschool-prenap';
    if (minutes < TIME.prePickupStart) return 'nap-writing';
    return 'nonschool-afternoon';
  }
  if (minutes < TIME.napStart) return 'pre-nap';
  if (minutes < TIME.prePickupStart) return 'nap-writing';
  if (minutes < TIME.preschoolEnd) return 'pre-pickup';
  return 'pickup';
}

const BLOCK_META = {
  morning: { title: 'Morning', range: () => `until ${clock(TIME.morningEnd)}` },
  'pre-nap': { title: 'Pre-nap', range: () => `${clock(TIME.morningEnd)}–${clock(TIME.napStart)}` },
  'nonschool-prenap': { title: 'Pre-nap', range: () => `${clock(TIME.nonschoolMorningEnd)}–${clock(TIME.napStart)}` },
  'nap-writing': { title: 'Nap time writing block', range: () => `${clock(TIME.napStart)}–${clock(TIME.prePickupStart)}` },
  'pre-pickup': { title: 'Pre-pickup', range: () => `${clock(TIME.prePickupStart)}–${clock(TIME.preschoolEnd)}` },
  'nonschool-afternoon': { title: 'Afternoon', range: () => `${clock(TIME.prePickupStart)}–${clock(TIME.daytimeEnd)}` },
  pickup: { title: 'After pickup', range: () => `${clock(TIME.preschoolEnd)}–${clock(TIME.daytimeEnd)}` },
  evening: { title: 'Evening', range: () => `${clock(TIME.daytimeEnd)}–${clock(TIME.eveningEnd)}` },
  author: { title: 'Author shift', range: () => `after ${clock(TIME.eveningEnd)}` },
  essentials: { title: 'Essentials', range: () => 'just these' },
};

function describeBlock(blockId, { wd, dayType }) {
  const meta = BLOCK_META[blockId];
  if (blockId === 'morning' && nonSchoolSchedule(wd, dayType)) {
    return { title: 'Morning', range: `until ${clock(TIME.nonschoolMorningEnd)}` };
  }
  if (blockId === 'nap-writing' && nonSchoolSchedule(wd, dayType)) {
    return { title: 'Nap time', range: meta.range() };
  }
  return { title: meta.title, range: meta.range() };
}

function poolFor(blockId, { wd, dayType, notes, iso, writing }) {
  if (blockId === 'morning') {
    const ids = ['morning-novel', 'm-dressed', 'm-kids', 'm-breakfast'];
    if (!preschoolUnlikely(notes, iso)) ids.push('m-preschool');
    ids.push('s-shower', 's-teeth', 's-hair', 's-face', 's-deodorant', 's-skin');
    if (isWorkoutDay(iso)) ids.push(WORKOUT_ID);
    if (morningNovelOptional(iso)) return ids.filter(id => id !== 'morning-novel');
    return ids;
  }
  if (blockId === 'pre-nap' || blockId === 'nonschool-prenap') return ['h-main-clean', 'h-dirty-load', 'l-washer', 'l-dryer', 'h-lunch'];
  if (blockId === 'nap-writing') return writing ? ['a-open', 'a-10', 'a-25', 'a-save'] : [];
  if (blockId === 'pre-pickup') return ['h-reset', 'h-dishes', 'h-dinner-prep'];
  if (blockId === 'nonschool-afternoon') return ['h-reset', 'h-dishes', 'h-dinner-prep', 'e-toys', 'l-sort'];
  if (blockId === 'pickup') return ['e-toys', 'l-sort', 'e-machines', 'e-prep'];
  if (blockId === 'evening') return ['e-dinner', 'e-kitchen', 'e-toys', 'e-bedtime', 'e-machines'];
  if (!writing) return ['e-shutdown'];
  return ['morning-novel', 'a-open', 'a-10', 'a-25', 'a-save'];
}

function taskMeta(state, id, wd) {
  if (id === 'morning-novel') {
    const title = state.morningNovel?.title || 'your novel';
    return { label: `Morning novel · ${title}`, xp: 3, key: 'task:morning-novel' };
  }
  if (id.startsWith('bd-')) return { label: LABEL[id] || id, xp: 0, key: 'bad:' + id };
  let xp = XP[id] ?? 1;
  if (id === 'h-main-clean' && focusRoomIds(wd).length) xp += 1;
  let label = LABEL[id] || id;
  if (id === 'a-open') label = label.replace('{priority}', prioritySafe(state));
  return { label, xp, key: 'task:' + id };
}

function prioritySafe(state) {
  const ps = state.authorProjects || [];
  const p = ps.find(x => x.priority && x.stage !== 'Complete') || ps.find(x => !['Complete', 'On hold'].includes(x.stage));
  return p ? p.name : 'your current project';
}

/**
 * Next 3 tasks for this time of day.
 * Sick Day, Hyperfocus, and Bad Day mode show the four essentials instead.
 * A Holiday uses the non-school clock for its title and range, and stays on that
 * essentials list so the card never nudges cleaning or laundry.
 */
export function nowCard(state, { iso, minutes }) {
  const day = state.days?.[iso] || { checks: {}, notes: {} };
  const notes = day.notes || {};
  const type = dayTypeOf(notes, iso);
  const wd = weekday(iso);
  const checks = day.checks || {};
  const essentials = essentialsOn(day, iso);
  const holiday = type === 'holiday';
  const blockId = (!holiday && essentials) ? 'essentials' : blockFor(minutes, { wd, dayType: type });
  const meta = describeBlock(blockId, { wd, dayType: type });
  const napWriting = !noNapWriting(day, iso);
  const eveningWriting = !noWriting(day, iso);
  const writing = blockId === 'nap-writing' ? napWriting : eveningWriting;
  const ids = (holiday || blockId === 'essentials')
    ? BADDAY_ITEMS.map(([id]) => id)
    : poolFor(blockId, { wd, dayType: type, notes, iso, writing });
  const tasks = ids.map(id => {
    const info = taskMeta(state, id, wd);
    const done = !!checks[info.key];
    return { id, ...info, done };
  });
  const open = tasks.filter(t => !t.done);
  let note = '';
  if (holiday) note = 'Holiday: just the essentials. No cleaning or laundry nudge. The full list is still there.';
  else if (essentials && type === 'hyperfocus') note = 'Hyperfocus: just the essentials. The rest of the list is still there.';
  else if (essentials && type === 'sick') note = 'Sick day: just the essentials. Survival counts.';
  else if (blockId === 'nap-writing' && noNapWriting(day, iso)) note = 'No writing today. Rest during nap time counts.';
  else if (blockId === 'author' && noWriting(day, iso)) note = 'No writing tonight. Rest counts.';
  else if (blockId === 'nap-writing' && napWritingOptional(day, iso)) note = 'Naptime writing is optional today. Skipping it is fine.';
  else if (blockId === 'nap-writing' && napWriting) note = 'Naptime: ' + (weekdayPlan(wd)?.naptime || '');
  else if (blockId === 'author' && eveningWriting) note = 'Evening: ' + (weekdayPlan(wd)?.evening || '');
  else if (morningNovelOptional(iso) && blockId === 'morning') note = 'Morning novel is optional today. No nudge if you skip it.';
  return {
    blockId,
    title: meta.title,
    range: meta.range,
    unconfirmed: false,
    note,
    tasks: open.slice(0, 3),
    remaining: open.length,
    cleared: open.length === 0,
  };
}
