import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { freshState, exportBackup, importBackup } from '../js/migrate.js';
import { toggleListed } from '../js/actions.js';
import { TIME, WEEKEND_DAYTIME, WEEKEND_DAYTIME_UNCONFIRMED, blockFor, nowCard } from '../js/now.js';
import { weekday } from '../js/dates.js';
import { currentStreak, levelNumber, totalXP } from '../js/xp.js';
import { statsOf } from '../js/stats.js';
import { viewHTML } from '../js/views.js';

const MON = '2026-11-16';
const TUE = '2026-11-17';
const WED = '2026-11-18';
const THU = '2026-11-19';
const FRI = '2026-11-20';
const SUN = '2026-11-22';

function openIds(state, iso, minutes) {
  const day = state.days[iso] || (state.days[iso] = { checks: {}, notes: {}, custom: [] });
  day.checks = day.checks || {};
  const ids = [];
  let card = nowCard(state, { iso, minutes });
  const first = card;
  let guard = 0;
  while (card.tasks.length && guard++ < 8) {
    for (const t of card.tasks) {
      ids.push(t);
      day.checks[t.key] = true;
    }
    card = nowCard(state, { iso, minutes });
  }
  return { first, ids, cleared: card.cleared };
}

test('clock boundaries and the unconfirmed weekend daytime block', () => {
  assert.equal(weekday(THU), 4);
  assert.equal(TIME.morningEnd, 7 * 60 + 50);
  assert.equal(TIME.preschoolEnd, 15 * 60 + 20);
  assert.equal(TIME.daytimeEnd, 17 * 60);
  assert.equal(TIME.eveningEnd, 20 * 60 + 30);
  assert.equal(WEEKEND_DAYTIME_UNCONFIRMED, true);
  assert.equal(WEEKEND_DAYTIME.startMin, 7 * 60 + 50);
  assert.equal(WEEKEND_DAYTIME.endMin, 17 * 60);

  assert.equal(TIME.napStart, 12 * 60);
  assert.equal(TIME.prePickupStart, 14 * 60);

  assert.equal(blockFor(7 * 60 + 49, { wd: 4, dayType: 'weekday' }), 'morning');
  assert.equal(blockFor(7 * 60 + 50, { wd: 4, dayType: 'weekday' }), 'pre-nap');
  assert.equal(blockFor(11 * 60 + 59, { wd: 4, dayType: 'weekday' }), 'pre-nap');
  assert.equal(blockFor(12 * 60, { wd: 4, dayType: 'weekday' }), 'nap-writing');
  assert.equal(blockFor(13 * 60 + 59, { wd: 4, dayType: 'weekday' }), 'nap-writing');
  assert.equal(blockFor(14 * 60, { wd: 4, dayType: 'weekday' }), 'pre-pickup');
  assert.equal(blockFor(15 * 60 + 19, { wd: 4, dayType: 'weekday' }), 'pre-pickup');
  assert.equal(blockFor(15 * 60 + 20, { wd: 4, dayType: 'weekday' }), 'pickup');
  assert.equal(blockFor(17 * 60 - 1, { wd: 4, dayType: 'weekday' }), 'pickup');
  assert.equal(blockFor(17 * 60, { wd: 4, dayType: 'weekday' }), 'evening');
  assert.equal(blockFor(20 * 60 + 29, { wd: 4, dayType: 'weekday' }), 'evening');
  assert.equal(blockFor(20 * 60 + 30, { wd: 4, dayType: 'weekday' }), 'author');
  assert.equal(blockFor(10 * 60, { wd: 5, dayType: 'break' }), 'weekend-day');
  assert.equal(blockFor(10 * 60, { wd: 1, dayType: 'break' }), 'weekend-day');
  assert.equal(blockFor(12 * 60, { wd: 5, dayType: 'weekday' }), 'weekend-day');
  assert.equal(blockFor(14 * 60, { wd: 0, dayType: 'weekday' }), 'weekend-day');
  assert.equal(blockFor(10 * 60, { wd: 4, dayType: 'weekday' }), 'pre-nap');
});

test('Now card shows the next three tasks, with no morning-novel nudge on Tuesday or Sunday', () => {
  const state = freshState(THU);
  const morning = nowCard(state, { iso: THU, minutes: 7 * 60 });
  assert.deepEqual(morning.tasks.map(t => t.id), ['morning-novel', 'm-dressed', 'm-kids']);
  assert.equal(morning.tasks[0].xp, 3);

  const tue = nowCard(state, { iso: TUE, minutes: 7 * 60 });
  assert.equal(tue.tasks.some(t => t.id === 'morning-novel'), false);
  assert.equal(tue.tasks[0].id, 'm-dressed');

  const sun = nowCard(state, { iso: SUN, minutes: 10 * 60 });
  assert.equal(sun.blockId, 'weekend-day');
  assert.equal(sun.unconfirmed, true);
  assert.equal(sun.tasks.some(t => t.id === 'morning-novel'), false);

  const friday = nowCard(state, { iso: FRI, minutes: 10 * 60 });
  assert.equal(friday.blockId, 'weekend-day');

  const done = {
    'task:morning-novel': true,
    'task:m-dressed': true,
    'task:m-kids': true,
    'task:m-breakfast': true,
    'task:m-preschool': true,
  };
  state.days[THU] = { checks: done, notes: {}, custom: [] };
  const groom = nowCard(state, { iso: THU, minutes: 7 * 60 });
  assert.deepEqual(groom.tasks.map(t => t.id), ['s-shower', 's-teeth', 's-hair']);
  assert.equal(groom.tasks[0].xp, 1);
  assert.equal(groom.tasks[0].label, 'Shower');
});

test('Sick Day and Hyperfocus Now cards are the four essentials', () => {
  const state = freshState(THU);
  state.days[THU] = { checks: {}, notes: { dayType: 'sick' }, custom: [] };
  const sick = nowCard(state, { iso: THU, minutes: 9 * 60 });
  assert.equal(sick.blockId, 'essentials');
  assert.deepEqual(sick.tasks.map(t => t.id), ['bd-kids', 'bd-dishes', 'bd-food']);

  state.days[THU].notes.dayType = 'hyperfocus';
  const hyper = nowCard(state, { iso: THU, minutes: 21 * 60 });
  assert.equal(hyper.blockId, 'essentials');
  assert.equal(hyper.tasks.length, 3);

  state.days[THU].notes.dayType = 'holiday';
  const holiday = nowCard(state, { iso: THU, minutes: 12 * 60 + 30 });
  assert.equal(holiday.blockId, 'essentials');
  assert.equal(holiday.tasks.some(t => t.id === 'a-open'), false);
});

test('preschool hours split into pre-nap, nap writing, and pre-pickup', () => {
  for (const wd of [1, 2, 3, 4]) {
    assert.equal(blockFor(7 * 60 + 50, { wd, dayType: 'weekday' }), 'pre-nap');
    assert.equal(blockFor(11 * 60 + 59, { wd, dayType: 'weekday' }), 'pre-nap');
    assert.equal(blockFor(12 * 60, { wd, dayType: 'weekday' }), 'nap-writing');
    assert.equal(blockFor(13 * 60 + 59, { wd, dayType: 'weekday' }), 'nap-writing');
    assert.equal(blockFor(14 * 60, { wd, dayType: 'weekday' }), 'pre-pickup');
    assert.equal(blockFor(15 * 60 + 19, { wd, dayType: 'weekday' }), 'pre-pickup');
  }
  for (const wd of [0, 5, 6]) {
    assert.equal(blockFor(12 * 60, { wd, dayType: 'weekday' }), 'weekend-day');
    assert.equal(blockFor(14 * 60 + 30, { wd, dayType: 'weekday' }), 'weekend-day');
  }
  assert.equal(blockFor(13 * 60, { wd: 4, dayType: 'break' }), 'weekend-day');

  const state = freshState(THU);
  const prenap = openIds(state, THU, 9 * 60);
  assert.equal(prenap.first.blockId, 'pre-nap');
  assert.equal(prenap.first.title, 'Pre-nap');
  assert.equal(prenap.first.range, '7:50 AM–12 PM');
  assert.deepEqual(prenap.ids.map(t => t.id), ['h-main-clean', 'h-dirty-load', 'l-washer', 'l-dryer', 'h-lunch']);
  assert.equal(prenap.ids.find(t => t.id === 'h-lunch').xp, 0);
  assert.equal(prenap.cleared, true);

  for (const iso of [MON, WED, THU]) {
    const writing = openIds(freshState(iso), iso, 12 * 60 + 30);
    assert.equal(writing.first.blockId, 'nap-writing');
    assert.equal(writing.first.title, 'Nap time writing block');
    assert.equal(writing.first.range, '12 PM–2 PM');
    assert.equal(writing.first.note, '');
    assert.deepEqual(writing.ids.map(t => t.id), ['a-open', 'a-10', 'a-25', 'a-save']);
  }

  const rest = nowCard(freshState(TUE), { iso: TUE, minutes: 12 * 60 + 15 });
  assert.equal(rest.blockId, 'nap-writing');
  assert.deepEqual(rest.tasks, []);
  assert.equal(rest.cleared, true);
  assert.equal(rest.note, 'No writing today. Rest during nap time counts.');

  const anyway = freshState(TUE);
  anyway.days[TUE] = { checks: {}, notes: {}, custom: [], authorOverride: true };
  const writingTuesday = openIds(anyway, TUE, 13 * 60);
  assert.equal(writingTuesday.first.note, '');
  assert.deepEqual(writingTuesday.ids.map(t => t.id), ['a-open', 'a-10', 'a-25', 'a-save']);

  const prep = openIds(freshState(THU), THU, 14 * 60 + 10);
  assert.equal(prep.first.blockId, 'pre-pickup');
  assert.equal(prep.first.title, 'Pre-pickup');
  assert.equal(prep.first.range, '2 PM–3:20 PM');
  assert.deepEqual(prep.ids.map(t => t.id), ['h-reset', 'h-dishes', 'h-dinner-prep']);
  assert.equal(prep.ids.find(t => t.id === 'h-dinner-prep').xp, 0);

  const friday = nowCard(freshState(FRI), { iso: FRI, minutes: 12 * 60 });
  assert.equal(friday.blockId, 'weekend-day');
  const sunday = nowCard(freshState(SUN), { iso: SUN, minutes: 14 * 60 });
  assert.equal(sunday.blockId, 'weekend-day');

  const pickup = nowCard(freshState(THU), { iso: THU, minutes: 15 * 60 + 20 });
  assert.equal(pickup.blockId, 'pickup');
  assert.equal(pickup.title, 'After pickup');
  assert.deepEqual(pickup.tasks.map(t => t.id), ['e-toys', 'l-sort', 'e-machines']);
});

test('lunch and dinner prep pay no XP and no gold', () => {
  const state = freshState(THU);
  const xp = totalXP(state);
  const gold = state.gold;
  const wallet = state.wallet;
  const level = levelNumber(xp);
  const stats = statsOf(state);
  const log = JSON.parse(JSON.stringify(state.xpLog));
  const goldLog = JSON.parse(JSON.stringify(state.goldLog));
  const ledger = JSON.parse(JSON.stringify(state.goldLedger));

  assert.deepEqual(toggleListed(state, THU, 'h-lunch', true), { xp: 0, gold: 0 });
  assert.deepEqual(toggleListed(state, THU, 'h-dinner-prep', true), { xp: 0, gold: 0 });
  assert.equal(state.days[THU].checks['task:h-lunch'], true);
  assert.equal(state.days[THU].checks['task:h-dinner-prep'], true);
  assert.equal(totalXP(state), xp);
  assert.equal(state.gold, gold);
  assert.equal(state.wallet, wallet);
  assert.equal(levelNumber(totalXP(state)), level);
  assert.equal(currentStreak(state, THU), 0);
  assert.deepEqual(statsOf(state), stats);
  assert.deepEqual(state.xpLog, log);
  assert.deepEqual(state.goldLog, goldLog);
  assert.deepEqual(state.goldLedger, ledger);

  assert.deepEqual(toggleListed(state, THU, 'h-lunch', false), { xp: 0, gold: 0 });
  assert.deepEqual(toggleListed(state, THU, 'h-dinner-prep', false), { xp: 0, gold: 0 });
  assert.equal(state.days[THU].checks['task:h-lunch'], undefined);
  assert.equal(state.days[THU].checks['task:h-dinner-prep'], undefined);
  assert.equal(totalXP(state), xp);
  assert.equal(state.gold, gold);
  assert.deepEqual(state.xpLog, log);
  assert.equal(currentStreak(state, THU), 0);

  const paid = toggleListed(state, THU, 'h-dishes', true);
  assert.equal(paid.xp, 1);
  assert.equal(paid.gold, 1);
  const afterXP = totalXP(state);
  const afterGold = state.gold;
  const afterLog = state.xpLog.length;
  const streak = currentStreak(state, THU);
  state.lists.home.find(t => t.id === 'h-lunch').xp = 5;
  state.lists.home.find(t => t.id === 'h-dinner-prep').xp = 5;
  assert.deepEqual(toggleListed(state, THU, 'h-lunch', true), { xp: 0, gold: 0 });
  assert.deepEqual(toggleListed(state, THU, 'h-dinner-prep', true), { xp: 0, gold: 0 });
  assert.deepEqual(toggleListed(state, THU, 'h-lunch', false), { xp: 0, gold: 0 });
  assert.deepEqual(toggleListed(state, THU, 'h-dinner-prep', false), { xp: 0, gold: 0 });
  assert.equal(totalXP(state), afterXP);
  assert.equal(state.gold, afterGold);
  assert.equal(state.xpLog.length, afterLog);
  assert.equal(currentStreak(state, THU), streak);
  assert.equal(state.xpLog.some(e => e.key === 'task:h-lunch' || e.key === 'task:h-dinner-prep'), false);
  assert.equal(state.goldLedger[THU]['task:h-dishes'], 1);
  assert.equal(state.goldLedger[THU]['task:h-lunch'], undefined);
  assert.equal(state.goldLedger[THU]['task:h-dinner-prep'], undefined);
});

test('old backups gain lunch and dinner prep, and new backups keep their checks', () => {
  const state = freshState(THU);
  toggleListed(state, THU, 'h-dishes', true);
  const xp = totalXP(state);
  const gold = state.gold;
  const raw = exportBackup(state, '2026-11-19T12:00:00.000Z');
  raw.data.lists.home = raw.data.lists.home.filter(t => t.id !== 'h-lunch' && t.id !== 'h-dinner-prep');
  const again = importBackup(raw, { today: THU });
  assert.equal(again.mode, 'v3');
  assert.equal(again.state.schema, 3);
  assert.equal(again.state.lists.home.find(t => t.id === 'h-lunch').label, 'Lunch');
  assert.equal(again.state.lists.home.find(t => t.id === 'h-lunch').xp, 0);
  assert.equal(again.state.lists.home.find(t => t.id === 'h-dinner-prep').label, 'Dinner prep');
  assert.equal(again.state.lists.home.find(t => t.id === 'h-dinner-prep').xp, 0);
  assert.equal(again.state.lists.home.filter(t => t.id === 'h-lunch').length, 1);
  assert.equal(again.state.days[THU].checks['task:h-dishes'], true);
  assert.equal(again.state.days[THU].checks['task:h-lunch'], undefined);
  assert.equal(again.state.days[THU].checks['task:h-dinner-prep'], undefined);
  assert.equal(totalXP(again.state), xp);
  assert.equal(again.state.gold, gold);
  assert.deepEqual(again.state.xpLog, state.xpLog);

  const fresh = freshState(THU);
  toggleListed(fresh, THU, 'h-lunch', true);
  toggleListed(fresh, THU, 'h-dinner-prep', true);
  const round = importBackup(exportBackup(fresh, '2026-11-19T15:00:00.000Z'), { today: THU });
  assert.equal(round.state.schema, 3);
  assert.equal(round.state.days[THU].checks['task:h-lunch'], true);
  assert.equal(round.state.days[THU].checks['task:h-dinner-prep'], true);
  assert.equal(round.state.lists.home.find(t => t.id === 'h-lunch').xp, 0);
  assert.equal(totalXP(round.state), totalXP(fresh));
  assert.equal(round.state.gold, fresh.gold);
  assert.deepEqual(round.state.xpLog, fresh.xpLog);

  const bumped = exportBackup(freshState(THU), '2026-11-19T16:00:00.000Z');
  bumped.data.lists.home.find(t => t.id === 'h-lunch').xp = 1;
  bumped.data.lists.home.find(t => t.id === 'h-dinner-prep').xp = 2;
  const fixed = importBackup(bumped, { today: THU });
  assert.equal(fixed.state.lists.home.find(t => t.id === 'h-lunch').xp, 0);
  assert.equal(fixed.state.lists.home.find(t => t.id === 'h-dinner-prep').xp, 0);
  assert.equal(fixed.state.xpLog.length, freshState(THU).xpLog.length);
  assert.equal(fixed.state.gold, freshState(THU).gold);
});

test('Plan rhythm names the three preschool blocks, and the checklist shows no XP', () => {
  const state = freshState(THU);
  state.ui.tab = 'plan';
  const plan = viewHTML(state, THU, 10 * 60);
  assert.match(plan, /Pre-nap \(7:50 AM–12:00 PM\)/);
  assert.match(plan, /Cleaning, laundry, and lunch with the 1-year-old nearby/);
  assert.match(plan, /Nap time writing block \(12:00–2:00 PM\)/);
  assert.match(plan, /Focused writing block during nap time \(rest on Tuesdays\)/);
  assert.match(plan, /Pre-pickup \(2:00–3:20 PM\)/);
  assert.match(plan, /10-minute pickup, kitchen reset, and dinner prep before 3:20 pickup/);
  assert.doesNotMatch(plan, /While they’re at school/);

  state.ui.tab = 'today';
  state.days[THU] = { checks: {}, notes: { dayType: 'holiday' }, custom: [], showFull: true };
  const today = viewHTML(state, THU, 10 * 60);
  for (const id of ['h-lunch', 'h-dinner-prep']) {
    const slice = today.split(`data-id="${id}"`)[1].split('</button>')[0];
    assert.match(slice, /no XP/);
    assert.doesNotMatch(slice, /1 XP/);
    assert.doesNotMatch(slice, /\+0/);
  }
  const views = readFileSync(new URL('../js/views.js', import.meta.url), 'utf8');
  const skip = views.split('\n').find(line => line.includes('const HOLIDAY_SKIP'));
  assert.equal(skip.includes("'h-lunch'"), false);
  assert.equal(skip.includes("'h-dinner-prep'"), false);
  const ui = readFileSync(new URL('../js/ui.js', import.meta.url), 'utf8');
  assert.match(ui, /home-base-v3/);
});
