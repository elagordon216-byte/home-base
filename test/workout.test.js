import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { freshState, exportBackup, importBackup } from '../js/migrate.js';
import { setDayType, toggleListed } from '../js/actions.js';
import { dateShift, weekday } from '../js/dates.js';
import { totalXP } from '../js/xp.js';
import { statsOf } from '../js/stats.js';
import { viewHTML } from '../js/views.js';
import { nowCard } from '../js/now.js';
import {
  addMonths, DEFAULT_WORKOUT_START, monthIndex, phaseOf, WORKOUT_ID, WORKOUT_LEDGER_KEY,
} from '../js/workouts.js';

const MON = '2026-12-07';
const TUE = '2026-12-08';
const WED = '2026-12-09';
const THU = '2026-12-10';
const FRI = '2026-12-11';
const SAT = '2026-12-12';
const SUN = '2026-12-13';

function view(state, iso) {
  state.date = iso;
  state.ui.tab = 'today';
  return viewHTML(state, iso, 8 * 60);
}

function button(html, id) {
  const found = html.match(new RegExp(`data-id="${id}"[\\s\\S]*?<\\/button>`));
  return found ? found[0] : '';
}

function routine(html) {
  const at = html.indexOf('workout-routine');
  if (at < 0) return '';
  const end = html.indexOf('</details>', at);
  return html.slice(at, end);
}

function nextWeekday(iso, wd) {
  let d = iso;
  while (weekday(d) !== wd) d = dateShift(d, 1);
  return d;
}

test('Workout shows Monday through Saturday and Sunday is a recovery note', () => {
  assert.equal(weekday(MON), 1);
  assert.equal(weekday(SUN), 0);
  const state = freshState(MON);
  for (const iso of [MON, TUE, WED, THU, FRI, SAT]) {
    const html = view(state, iso);
    assert.match(button(html, WORKOUT_ID), /Workout/, iso);
    assert.match(html, /<details class="card workout-routine"/, iso);
    assert.doesNotMatch(html, /<details class="card workout-routine" open/, iso);
    assert.equal(html.includes('data-workout="recovery"'), false, iso);
  }
  state.ui.workoutRoutineOpen = true;
  assert.match(view(state, MON), /<details class="card workout-routine" open/);
  state.ui.workoutRoutineOpen = false;

  const sunday = view(state, SUN);
  assert.equal(button(sunday, WORKOUT_ID), '');
  assert.match(sunday, /data-workout="recovery"/);
  assert.match(sunday, /rolling pin/);
  assert.match(sunday, /tennis ball/);
  assert.match(sunday, /easy walk/);
  assert.doesNotMatch(sunday, /data-act="check"[^>]*data-id="s-workout"|data-id="s-workout"/);
});

test('each weekday shows its own session, and the list is not extra checkboxes', () => {
  const state = freshState(MON);
  const monday = view(state, MON);
  assert.match(monday, /Dance Practice/);
  assert.match(monday, /30–45 min/);
  assert.match(monday, /Chk Chk Boom/);
  assert.match(monday, /Just Right/);
  assert.match(monday, /Crown/);
  assert.match(monday, /Back Door/);
  assert.match(monday, /Search for a mirrored dance tutorial/);
  assert.doesNotMatch(monday, /Goblet Squat/);
  assert.doesNotMatch(monday, /No hard cardio/);
  assert.doesNotMatch(routine(monday), /data-act="check"/);

  const tuesday = view(state, TUE);
  assert.match(tuesday, /Lower Body \+ Core/);
  assert.match(tuesday, /Goblet Squat/);
  assert.match(tuesday, /3 × 10/);
  assert.match(tuesday, /Romanian Deadlift/);
  assert.match(tuesday, /Glute Bridge/);
  assert.match(tuesday, /Bodyweight Squat/);
  assert.match(tuesday, /3 × 30 sec/);
  assert.match(tuesday, /Easier:/);
  assert.match(tuesday, /Harder:/);
  assert.match(tuesday, /gallon jug/i);
  assert.doesNotMatch(tuesday, /Chk Chk Boom/);
  assert.doesNotMatch(tuesday, /Reverse Crunch/);
  assert.doesNotMatch(tuesday, /4 × 10/);
  assert.doesNotMatch(routine(tuesday), /data-act="check"/);

  const wednesday = view(state, WED);
  assert.match(wednesday, /Recovery Dance/);
  assert.match(wednesday, /20–30 min/);
  assert.match(wednesday, /No hard cardio/);
  assert.match(wednesday, /Chk Chk Boom/);
  assert.doesNotMatch(wednesday, /30–45 min/);
  assert.doesNotMatch(wednesday, /Goblet Squat/);

  const thursday = view(state, THU);
  assert.match(thursday, /Upper Body \+ Core/);
  assert.match(thursday, /Towel pulldown/);
  assert.match(thursday, /Reverse Crunch/);
  assert.match(thursday, /Shoulder Press/);
  assert.match(thursday, /Lateral Raise/);
  assert.match(thursday, /Easier:/);
  assert.match(thursday, /Harder:/);
  assert.doesNotMatch(thursday, /Goblet Squat/);
  assert.doesNotMatch(thursday, /Chk Chk Boom/);

  const friday = view(state, FRI);
  assert.match(friday, /performance stamina/);
  assert.match(friday, /45–60 min/);
  assert.match(friday, /Chk Chk Boom/);
  assert.doesNotMatch(friday, /No hard cardio/);
  assert.doesNotMatch(friday, /30–45 min/);
  assert.doesNotMatch(friday, /Goblet Squat/);

  const saturday = view(state, SAT);
  assert.match(saturday, /freestyle/);
  assert.match(saturday, /45–60 min/);
  assert.doesNotMatch(saturday, /Chk Chk Boom/);
  assert.doesNotMatch(saturday, /Goblet Squat/);
  assert.doesNotMatch(saturday, /Towel pulldown/);
});

test('Phase 2 starts after 3 months and each strength day changes', () => {
  const start = DEFAULT_WORKOUT_START;
  const boundary = addMonths(start, 3);
  assert.equal(boundary, '2027-03-07');
  assert.equal(monthIndex(dateShift(boundary, -1), start), 3);
  assert.equal(phaseOf(dateShift(boundary, -1), start), 1);
  assert.equal(monthIndex(boundary, start), 4);
  assert.equal(phaseOf(boundary, start), 2);

  const state = freshState(MON);
  const phase2Monday = nextWeekday(boundary, 1);
  const monday = view(state, phase2Monday);
  assert.match(monday, /data-phase="2"/);
  assert.match(monday, /CASE 143/);
  assert.match(monday, /45–60 min/);
  assert.doesNotMatch(monday, /Chk Chk Boom/);
  assert.doesNotMatch(monday, /30–45 min/);

  const tuesday = view(state, nextWeekday(boundary, 2));
  assert.match(tuesday, /Home Upper Body/);
  assert.match(tuesday, /4 × 10/);
  assert.match(tuesday, /Reverse fly/);
  assert.match(tuesday, /4 × 15/);
  assert.match(tuesday, /3 × 45 sec/);
  assert.doesNotMatch(tuesday, /Walking lunges/);
  assert.doesNotMatch(tuesday, /Goblet Squat/);

  const thursday = view(state, nextWeekday(boundary, 4));
  assert.match(thursday, /Home Lower Body/);
  assert.match(thursday, /Walking lunges/);
  assert.match(thursday, /calf raises/i);
  assert.match(thursday, /4 × 10/);
  assert.doesNotMatch(thursday, /Reverse fly/);
  assert.doesNotMatch(thursday, /V-Taper/);

  const saturday = view(state, nextWeekday(boundary, 6));
  assert.match(saturday, /V-Taper/);
  assert.match(saturday, /Stair or step walk/);
  assert.match(saturday, /15 min/);
  assert.doesNotMatch(saturday, /Walking lunges/);
  assert.doesNotMatch(saturday, /Goblet Squat/);

  const month7 = nextWeekday(addMonths(start, 6), 1);
  assert.equal(phaseOf(month7, start), 2);
  assert.equal(monthIndex(month7, start), 7);
  const mid = view(state, month7);
  assert.match(mid, /3-song performance set/);
  assert.doesNotMatch(mid, /CASE 143/);

  const month10 = nextWeekday(addMonths(start, 9), 1);
  assert.equal(monthIndex(month10, start), 10);
  const late = view(state, month10);
  assert.match(late, /10 min cooldown/);
  assert.doesNotMatch(late, /3-song performance set/);

  state.workoutStart = '2026-09-07';
  const shifted = view(state, MON);
  assert.match(shifted, /data-phase="2"/);
  assert.match(shifted, /CASE 143/);
  assert.doesNotMatch(shifted, /Chk Chk Boom/);
});

test('Workout pays the same 1 XP and 1 gold as other self-care and counts as Spirit', () => {
  const state = freshState(MON);
  const start = totalXP(state);
  const shower = toggleListed(state, MON, 's-shower', true);
  const work = toggleListed(state, MON, WORKOUT_ID, true);
  assert.equal(WORKOUT_LEDGER_KEY, 'task:s-workout');
  assert.equal(shower.xp, 1);
  assert.equal(shower.gold, 1);
  assert.equal(work.xp, 1);
  assert.equal(work.gold, 1);
  assert.equal(state.goldLedger[MON][WORKOUT_LEDGER_KEY], 1);
  assert.equal(state.xpLog.find(e => e.key === WORKOUT_LEDGER_KEY).amount, 1);
  assert.deepEqual(state.xpLog.filter(e => e.date === MON).map(e => e.key).sort(), ['task:s-shower', 'task:s-workout']);
  assert.equal(statsOf(state).spiritXP, 2);
  assert.equal(totalXP(state) - start, 2);
  assert.equal(state.gold, 2);
  toggleListed(state, MON, WORKOUT_ID, false);
  assert.equal(totalXP(state) - start, 1);
  assert.equal(state.gold, 1);
  assert.equal(state.rooms.bath.level, 1);
});

test('a Sick Day hides Workout with the rest of self-care, and a Holiday keeps it optional', () => {
  const state = freshState(MON);
  assert.doesNotMatch(button(view(state, MON), WORKOUT_ID), /Optional today/);

  setDayType(state, MON, 'sick');
  assert.equal(button(view(state, MON), WORKOUT_ID), '');
  assert.equal(button(view(state, MON), 's-shower'), '');
  state.days[MON].showFull = true;
  const sick = view(state, MON);
  assert.match(button(sick, 's-shower'), /Shower/);
  assert.match(button(sick, WORKOUT_ID), /Optional today/);

  setDayType(state, WED, 'holiday');
  const holiday = view(state, WED);
  assert.match(button(holiday, WORKOUT_ID), /Optional today/);
  assert.match(holiday, /No hard cardio/);
  assert.match(holiday, /data-id="s-shower"/);
  assert.doesNotMatch(holiday, /data-id="h-main-clean"/);
});

test('an older backup gains the workout row and start date without changing XP or gold', () => {
  const state = freshState(MON);
  toggleListed(state, MON, 's-shower', true);
  const xp = totalXP(state);
  const gold = state.gold;
  const log = JSON.parse(JSON.stringify(state.xpLog));
  const raw = JSON.parse(JSON.stringify(exportBackup(state, '2026-12-07T12:00:00.000Z')));
  raw.data.lists.self = raw.data.lists.self.filter(t => t.id !== WORKOUT_ID);
  delete raw.data.workoutStart;
  const again = importBackup(raw, { today: MON });
  assert.equal(again.mode, 'v3');
  assert.equal(again.state.schema, 3);
  assert.equal(again.state.app, 'home-base');
  assert.equal(totalXP(again.state), xp);
  assert.equal(again.state.gold, gold);
  assert.deepEqual(again.state.xpLog, log);
  assert.equal(again.state.workoutStart, DEFAULT_WORKOUT_START);
  const row = again.state.lists.self.find(t => t.id === WORKOUT_ID);
  assert.equal(row.label, 'Workout');
  assert.equal(row.xp, 1);
  assert.equal(again.state.lists.self.filter(t => t.id === WORKOUT_ID).length, 1);
  assert.equal(again.state.days[MON].checks['task:s-shower'], true);

  state.workoutStart = '2026-09-07';
  toggleListed(state, MON, WORKOUT_ID, true);
  state.lists.self.find(t => t.id === WORKOUT_ID).archived = true;
  const kept = importBackup(exportBackup(state, '2026-12-07T13:00:00.000Z'), { today: MON });
  assert.equal(kept.state.workoutStart, '2026-09-07');
  assert.equal(kept.state.lists.self.filter(t => t.id === WORKOUT_ID).length, 1);
  assert.equal(kept.state.lists.self.find(t => t.id === WORKOUT_ID).archived, true);
  assert.equal(kept.state.days[MON].checks[WORKOUT_LEDGER_KEY], true);
  assert.equal(kept.state.goldLedger[MON][WORKOUT_LEDGER_KEY], 1);
  assert.equal(totalXP(kept.state), totalXP(state));
  assert.equal(kept.state.gold, state.gold);

  const ui = readFileSync(new URL('../js/ui.js', import.meta.url), 'utf8');
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  assert.match(ui, /home-base-v3/);
  assert.match(sw, /VERSION = '10'/);
  assert.match(sw, /workouts\.js/);
});

test('the Plan tab keeps the workout start date', () => {
  const state = freshState(MON);
  state.ui.tab = 'plan';
  const html = viewHTML(state, MON, 8 * 60);
  assert.match(html, /data-bind="workout-start"/);
  assert.match(html, /value="2026-12-07"/);
  assert.match(html, /Phase 1/);
  state.date = '2027-03-08';
  const later = viewHTML(state, '2027-03-08', 8 * 60);
  assert.match(later, /Phase 2/);
});

test('the Now card offers Workout on a weekday morning and not on Sunday', () => {
  const state = freshState(MON);
  const done = ['morning-novel', 'm-dressed', 'm-kids', 'm-breakfast', 'm-preschool', 's-shower', 's-teeth', 's-hair', 's-face', 's-deodorant', 's-skin'];
  state.days[MON] = { checks: Object.fromEntries(done.map(id => ['task:' + id, true])), notes: {}, custom: [] };
  const morning = nowCard(state, { iso: MON, minutes: 7 * 60 });
  assert.equal(morning.tasks[0].id, WORKOUT_ID);
  assert.equal(morning.tasks[0].xp, 1);
  const sunday = nowCard(state, { iso: SUN, minutes: 7 * 60 });
  assert.equal(sunday.tasks.some(t => t.id === WORKOUT_ID), false);
});
