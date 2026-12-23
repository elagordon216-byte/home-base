// Five day types (D31) and the weekday rules that still apply (D4, D27, D32).
// Holiday is chosen by hand. It is never the automatic weekday.

import { weekday } from './dates.js';

export const DAY_TYPES = [
  { id: 'weekday', name: 'Weekday/Preschool', short: 'Weekday', hint: 'Monday–Thursday, preschool in session.' },
  { id: 'break', name: 'Weekend/Break', short: 'Break', hint: 'Friday–Sunday, plus spring, summer, and fall breaks.' },
  { id: 'sick', name: 'Sick Day', short: 'Sick', hint: 'Low energy or another focus. Four essentials are enough.' },
  { id: 'hyperfocus', name: 'Hyperfocus', short: 'Hyper', hint: 'The day went somewhere else. +10 XP, fading pauses, essentials only.' },
  { id: 'holiday', name: 'Holiday', short: 'Holiday', hint: 'Bare basics: essentials, self-care, and today’s witchy tasks. No cleaning.' },
];

export function autoDayType(iso) {
  const w = weekday(iso);
  return (w === 0 || w === 5 || w === 6) ? 'break' : 'weekday';
}

/**
 * Old v2 day-type strings stay in the saved day and are read here.
 * Tuesday evening off, and Sunday naptime optional / evening off, are decided from the real weekday, not from those old labels.
 */
export function dayTypeOf(notes, iso) {
  if (notes?.dayType && DAY_TYPES.some(t => t.id === notes.dayType)) return notes.dayType;
  switch (notes?.kind) {
    case 'fallbreak': return 'break';
    case 'sick': return 'sick';
    case 'hyperfocus': return 'hyperfocus';
    case 'holiday': return 'holiday';
    case 'sunday': return 'break';
    case 'tuesday': return 'weekday';
    case 'normal': return 'weekday';
    case 'custom': return 'weekday';
    default: return autoDayType(iso);
  }
}

export function dayTypeName(id) {
  return DAY_TYPES.find(t => t.id === id)?.name || id;
}

export function isHoliday(notes, iso) {
  return dayTypeOf(notes, iso) === 'holiday';
}

/** Essentials checklist is showing. Explicit badDay wins, matching v2. */
export function essentialsOn(day, iso) {
  if (!day) return false;
  if (day.badDay !== undefined) return !!day.badDay;
  const type = dayTypeOf(day.notes, iso);
  if (type === 'sick' || type === 'hyperfocus' || type === 'holiday') return true;
  return (day.notes?.energy || 'medium') === 'low';
}

/**
 * A focus day does not count as missed on this date (D4, D32, D36).
 * Sunday pauses by weekday. Sick Day, Hyperfocus, and Holiday pause even if the full list is open.
 * Low energy and a manual Bad Day toggle also pause, because that is Bad Day mode.
 * A day with no saved record pauses only on Sunday. A clean on a paused Sick Day or Hyperfocus still counts.
 * A Holiday pauses and also does not level a room (see rooms.js).
 */
export function isFadePaused(state, iso) {
  if (weekday(iso) === 0) return true;
  const day = state.days?.[iso];
  if (!day) return false;
  const type = dayTypeOf(day.notes, iso);
  if (type === 'sick' || type === 'hyperfocus' || type === 'holiday') return true;
  return essentialsOn(day, iso);
}

/** Nap writing is off on Sick Day. Sunday nap writing is optional. Tuesday nap writing stays on (D50). */
export function noNapWriting(day, iso) {
  if (day?.authorOverride) return false;
  return dayTypeOf(day?.notes, iso) === 'sick';
}

/** Sunday naptime writing is available and never required. Sick Day still hides it. */
export function napWritingOptional(day, iso) {
  if (noNapWriting(day, iso)) return false;
  return weekday(iso) === 0;
}

/** Evening author shift stays off on Tuesday and Sunday, plus Sick Day. */
export function noWriting(day, iso) {
  if (day?.authorOverride) return false;
  const w = weekday(iso);
  if (w === 0 || w === 2) return true;
  return dayTypeOf(day?.notes, iso) === 'sick';
}

/** Write tab author tasks follow nap writing, except Sick Day still hides them. */
export function noWriteTab(day, iso) {
  return noNapWriting(day, iso);
}

/** D27: morning novel is optional on Tuesday and Sunday. No nudge if skipped. */
export function morningNovelOptional(iso) {
  const w = weekday(iso);
  return w === 0 || w === 2;
}

export function preschoolUnlikely(notes, iso) {
  if (dayTypeOf(notes, iso) !== 'weekday') return true;
  const w = weekday(iso);
  return w === 0 || w === 5 || w === 6;
}

export function dayNotice(type, energy, iso) {
  const w = weekday(iso);
  const bits = [];
  if (type === 'weekday') bits.push('Weekday: essentials first, then today’s main cleaning task.');
  if (type === 'break') bits.push('Weekend or break: no preschool run. A slower start is part of the plan.');
  if (type === 'sick') bits.push('Sick day: kids safe, everyone fed, urgent needs only. Cleaning and author work are optional.');
  if (type === 'hyperfocus') bits.push('Hyperfocus day: +10 XP. A focus day missed for this reason doesn’t drop a room. The four essentials are enough, and the full list is still there.');
  if (type === 'holiday') bits.push('Holiday: bare basics. The four essentials, self-care, and today’s witchy tasks. No cleaning or laundry nudge. Rooms don’t move, and this day doesn’t count as a missed focus day.');
  if (w === 2) bits.push('Tuesday: naptime writing is on. Evening is off for D&D, unless you tap “Writing anyway.”');
  if (w === 0) bits.push('Sunday: naptime writing is optional. Evening is off. Sunday is a light reset, not a room focus day.');
  if (energy === 'low') bits.push('Low energy: bare basics are enough.');
  if (energy === 'high') bits.push('Extra energy is welcome. Every extra task stays optional.');
  return bits.join(' ');
}
