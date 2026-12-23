import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { freshState, exportBackup, importBackup } from '../js/migrate.js';
import { toggleListed } from '../js/actions.js';
import { TIME, blockFor, nowCard } from '../js/now.js';
import { weekday } from '../js/dates.js';
import { currentStreak, levelNumber, totalXP } from '../js/xp.js';
import { statsOf } from '../js/stats.js';
import { viewHTML } from '../js/views.js';

const MON = '2026-11-16';
const TUE = '2026-11-17';
const WED = '2026-11-18';
const THU = '2026-11-19';
const FRI = '2026-11-20';
const SAT = '2026-11-21';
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

test('clock boundaries for preschool days and non-school days', () => {
  assert.equal(weekday(THU), 4);
  assert.equal(TIME.morningEnd, 7 * 60 + 50);
  assert.equal(TIME.nonschoolMorningEnd, 8 * 60);
  assert.equal(TIME.preschoolEnd, 15 * 60 + 20);
  assert.equal(TIME.daytimeEnd, 17 * 60);
  assert.equal(TIME.eveningEnd, 20 * 60 + 30);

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
  assert.equal(blockFor(7 * 60 + 55, { wd: 5, dayType: 'break' }), 'morning');
  assert.equal(blockFor(8 * 60, { wd: 5, dayType: 'break' }), 'nonschool-prenap');
  assert.equal(blockFor(10 * 60, { wd: 1, dayType: 'break' }), 'nonschool-prenap');
  assert.equal(blockFor(12 * 60, { wd: 5, dayType: 'weekday' }), 'nap-writing');
  assert.equal(blockFor(14 * 60, { wd: 0, dayType: 'weekday' }), 'nonschool-afternoon');
  assert.equal(blockFor(10 * 60, { wd: 4, dayType: 'weekday' }), 'pre-nap');
  assert.equal(blockFor(10 * 60, { wd: 4, dayType: 'holiday' }), 'nonschool-prenap');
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
  assert.equal(sun.blockId, 'nonschool-prenap');
  assert.equal(sun.unconfirmed, false);
  assert.equal(sun.tasks.some(t => t.id === 'morning-novel'), false);

  const friday = nowCard(state, { iso: FRI, minutes: 10 * 60 });
  assert.equal(friday.blockId, 'nonschool-prenap');
  assert.equal(friday.unconfirmed, false);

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
  assert.equal(holiday.blockId, 'nap-writing');
  assert.equal(holiday.title, 'Nap time');
  assert.equal(holiday.range, '12 PM–2 PM');
  assert.equal(holiday.tasks.some(t => t.id === 'a-open'), false);
  assert.deepEqual(holiday.tasks.map(t => t.id), ['bd-kids', 'bd-dishes', 'bd-food']);

  assert.equal(sick.title, 'Essentials');
  assert.equal(sick.range, 'just these');
  assert.equal(hyper.title, 'Essentials');
  assert.equal(hyper.range, 'just these');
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
    assert.equal(blockFor(12 * 60, { wd, dayType: 'weekday' }), 'nap-writing');
    assert.equal(blockFor(14 * 60 + 30, { wd, dayType: 'weekday' }), 'nonschool-afternoon');
  }
  assert.equal(blockFor(13 * 60, { wd: 4, dayType: 'break' }), 'nap-writing');

  const state = freshState(THU);
  const prenap = openIds(state, THU, 9 * 60);
  assert.equal(prenap.first.blockId, 'pre-nap');
  assert.equal(prenap.first.title, 'Pre-nap');
  assert.equal(prenap.first.range, '7:50 AM–12 PM');
  assert.deepEqual(prenap.ids.map(t => t.id), ['h-main-clean', 'h-dirty-load', 'l-washer', 'l-dryer', 'h-lunch']);
  assert.equal(prenap.ids.find(t => t.id === 'h-lunch').xp, 0);
  assert.equal(prenap.cleared, true);

  for (const iso of [MON, TUE, WED, THU]) {
    const writing = openIds(freshState(iso), iso, 12 * 60 + 30);
    assert.equal(writing.first.blockId, 'nap-writing');
    assert.equal(writing.first.title, 'Nap time writing block');
    assert.equal(writing.first.range, '12 PM–2 PM');
    assert.match(writing.first.note, /^Naptime: /);
    assert.deepEqual(writing.ids.map(t => t.id), ['a-open', 'a-10', 'a-25', 'a-save']);
  }

  const tuesdayNap = nowCard(freshState(TUE), { iso: TUE, minutes: 12 * 60 + 15 });
  assert.equal(tuesdayNap.blockId, 'nap-writing');
  assert.deepEqual(tuesdayNap.tasks.map(t => t.id), ['a-open', 'a-10', 'a-25']);
  assert.equal(tuesdayNap.note, 'Naptime: Draft current novel');

  const anyway = freshState(TUE);
  anyway.days[TUE] = { checks: {}, notes: {}, custom: [], authorOverride: true };
  const writingTuesday = openIds(anyway, TUE, 13 * 60);
  assert.equal(writingTuesday.first.note, 'Naptime: Draft current novel');
  assert.deepEqual(writingTuesday.ids.map(t => t.id), ['a-open', 'a-10', 'a-25', 'a-save']);

  const prep = openIds(freshState(THU), THU, 14 * 60 + 10);
  assert.equal(prep.first.blockId, 'pre-pickup');
  assert.equal(prep.first.title, 'Pre-pickup');
  assert.equal(prep.first.range, '2 PM–3:20 PM');
  assert.deepEqual(prep.ids.map(t => t.id), ['h-reset', 'h-dishes', 'h-dinner-prep']);
  assert.equal(prep.ids.find(t => t.id === 'h-dinner-prep').xp, 0);

  const friday = nowCard(freshState(FRI), { iso: FRI, minutes: 12 * 60 });
  assert.equal(friday.blockId, 'nap-writing');
  assert.equal(friday.unconfirmed, false);
  const sunday = nowCard(freshState(SUN), { iso: SUN, minutes: 14 * 60 });
  assert.equal(sunday.blockId, 'nonschool-afternoon');
  assert.equal(sunday.unconfirmed, false);

  const pickup = nowCard(freshState(THU), { iso: THU, minutes: 15 * 60 + 20 });
  assert.equal(pickup.blockId, 'pickup');
  assert.equal(pickup.title, 'After pickup');
  assert.deepEqual(pickup.tasks.map(t => t.id), ['e-toys', 'l-sort', 'e-machines']);
});

test('non-school days use morning until 8, pre-nap, nap time, and afternoon', () => {
  const cases = [
    { wd: 5, dayType: 'break' },
    { wd: 6, dayType: 'break' },
    { wd: 0, dayType: 'break' },
    { wd: 1, dayType: 'break' },
    { wd: 4, dayType: 'holiday' },
  ];
  for (const ctx of cases) {
    assert.equal(blockFor(7 * 60 + 55, ctx), 'morning');
    assert.equal(blockFor(8 * 60, ctx), 'nonschool-prenap');
    assert.equal(blockFor(11 * 60 + 59, ctx), 'nonschool-prenap');
    assert.equal(blockFor(12 * 60, ctx), 'nap-writing');
    assert.equal(blockFor(13 * 60 + 59, ctx), 'nap-writing');
    assert.equal(blockFor(14 * 60, ctx), 'nonschool-afternoon');
    assert.equal(blockFor(16 * 60 + 59, ctx), 'nonschool-afternoon');
    assert.equal(blockFor(17 * 60, ctx), 'evening');
  }
  assert.equal(blockFor(7 * 60 + 55, { wd: 4, dayType: 'weekday' }), 'pre-nap');

  const friday = openIds(freshState(FRI), FRI, 8 * 60);
  assert.equal(friday.first.blockId, 'nonschool-prenap');
  assert.equal(friday.first.title, 'Pre-nap');
  assert.equal(friday.first.range, '8 AM–12 PM');
  assert.equal(friday.first.unconfirmed, false);
  assert.deepEqual(friday.ids.map(t => t.id), ['h-main-clean', 'h-dirty-load', 'l-washer', 'l-dryer', 'h-lunch']);
  assert.equal(friday.ids.find(t => t.id === 'h-lunch').xp, 0);

  const early = nowCard(freshState(SAT), { iso: SAT, minutes: 7 * 60 + 55 });
  assert.equal(early.blockId, 'morning');
  assert.equal(early.title, 'Morning');
  assert.equal(early.range, 'until 8 AM');
  assert.equal(early.unconfirmed, false);

  for (const iso of [FRI, SAT]) {
    const writing = openIds(freshState(iso), iso, 12 * 60 + 30);
    assert.equal(writing.first.blockId, 'nap-writing');
    assert.equal(writing.first.title, 'Nap time');
    assert.equal(writing.first.range, '12 PM–2 PM');
    assert.match(writing.first.note, /^Naptime: /);
    assert.equal(writing.first.unconfirmed, false);
    assert.deepEqual(writing.ids.map(t => t.id), ['a-open', 'a-10', 'a-25', 'a-save']);
  }
  for (const iso of [MON, TUE, WED, THU]) {
    const state = freshState(iso);
    state.days[iso] = { checks: {}, notes: { dayType: 'break' }, custom: [] };
    const writing = openIds(state, iso, 13 * 60 + 59);
    assert.equal(writing.first.title, 'Nap time');
    assert.equal(writing.first.range, '12 PM–2 PM');
    assert.equal(writing.first.unconfirmed, false);
    assert.deepEqual(writing.ids.map(t => t.id), ['a-open', 'a-10', 'a-25', 'a-save']);
  }

  const sunday = nowCard(freshState(SUN), { iso: SUN, minutes: 12 * 60 });
  assert.equal(sunday.blockId, 'nap-writing');
  assert.equal(sunday.title, 'Nap time');
  assert.deepEqual(sunday.tasks.map(t => t.id), ['a-open', 'a-10', 'a-25']);
  assert.equal(sunday.cleared, false);
  assert.equal(sunday.note, 'Naptime writing is optional today. Skipping it is fine.');
  assert.equal(sunday.unconfirmed, false);

  const sickSunday = freshState(SUN);
  sickSunday.days[SUN] = { checks: {}, notes: { dayType: 'sick' }, custom: [] };
  const sickSundayNap = nowCard(sickSunday, { iso: SUN, minutes: 12 * 60 });
  assert.equal(sickSundayNap.blockId, 'essentials');
  assert.equal(sickSundayNap.note, 'Sick day: just the essentials. Survival counts.');

  const tueBreak = freshState(TUE);
  tueBreak.days[TUE] = { checks: {}, notes: { dayType: 'break' }, custom: [] };
  const tuesday = nowCard(tueBreak, { iso: TUE, minutes: 13 * 60 + 59 });
  assert.equal(tuesday.blockId, 'nap-writing');
  assert.deepEqual(tuesday.tasks.map(t => t.id), ['a-open', 'a-10', 'a-25']);
  assert.equal(tuesday.note, 'Naptime: Draft current novel');
  assert.equal(blockFor(7 * 60 + 55, { wd: 2, dayType: 'break' }), 'morning');
  assert.equal(blockFor(8 * 60, { wd: 2, dayType: 'break' }), 'nonschool-prenap');

  const anyway = freshState(SUN);
  anyway.days[SUN] = { checks: {}, notes: {}, custom: [], authorOverride: true };
  const writingSunday = openIds(anyway, SUN, 12 * 60 + 10);
  assert.equal(writingSunday.first.note, 'Naptime writing is optional today. Skipping it is fine.');
  assert.equal(writingSunday.first.cleared, false);
  assert.deepEqual(writingSunday.ids.map(t => t.id), ['a-open', 'a-10', 'a-25', 'a-save']);

  const afternoon = openIds(freshState(SAT), SAT, 16 * 60 + 59);
  assert.equal(afternoon.first.blockId, 'nonschool-afternoon');
  assert.equal(afternoon.first.title, 'Afternoon');
  assert.equal(afternoon.first.range, '2 PM–5 PM');
  assert.equal(afternoon.first.unconfirmed, false);
  assert.deepEqual(afternoon.ids.map(t => t.id), ['h-reset', 'h-dishes', 'h-dinner-prep', 'e-toys', 'l-sort']);
  assert.equal(afternoon.ids.find(t => t.id === 'h-dinner-prep').xp, 0);

  const evening = nowCard(freshState(FRI), { iso: FRI, minutes: 17 * 60 });
  assert.equal(evening.blockId, 'evening');
  assert.equal(evening.title, 'Evening');
  assert.equal(evening.range, '5 PM–8:30 PM');
  assert.deepEqual(evening.tasks.map(t => t.id), ['e-dinner', 'e-kitchen', 'e-toys']);

  const author = nowCard(freshState(SAT), { iso: SAT, minutes: 20 * 60 + 30 });
  assert.equal(author.blockId, 'author');
  assert.equal(author.title, 'Author shift');
  assert.equal(author.unconfirmed, false);
  assert.equal(author.note, 'Evening: Editing / Revising / Fanfiction');

  const tueEvening = nowCard(freshState(TUE), { iso: TUE, minutes: 20 * 60 + 30 });
  assert.equal(tueEvening.blockId, 'author');
  assert.deepEqual(tueEvening.tasks.map(t => t.id), ['e-shutdown']);
  assert.equal(tueEvening.note, 'No writing tonight. Rest counts.');

  const sunEvening = nowCard(freshState(SUN), { iso: SUN, minutes: 20 * 60 + 30 });
  assert.equal(sunEvening.blockId, 'author');
  assert.deepEqual(sunEvening.tasks.map(t => t.id), ['e-shutdown']);
  assert.equal(sunEvening.note, 'No writing tonight. Rest counts.');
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
  assert.match(plan, /Focused writing block during nap time, including Tuesday/);
  assert.match(plan, /Naptime writing is every day; Sunday is optional/);
  assert.match(plan, /Naptime: Optional · Evening: Off/);
  assert.doesNotMatch(plan, /Naptime writing is every day except Sunday/);
  assert.doesNotMatch(plan, /Sunday is rest unless you turn writing on/);
  assert.match(plan, /data-week-day="1"/);
  assert.match(plan, /Moon · Máni · Home, nourishment, family, care, reflection · Silver/);
  assert.match(plan, /Personal practice: Rest and recharge; possible bath with moon water/);
  assert.match(plan, /Kitchen: Meal Prep/);
  assert.match(plan, /Cleaning: Bedrooms/);
  assert.match(plan, /Garden: Water/);
  assert.match(plan, /Creative: Lunar cloths/);
  assert.match(plan, /Naptime: Lyra Ashmere Ream · Evening: Draft current novel/);
  assert.match(plan, /Monthly \/ quarterly \/ annual: Bedroom cleaning tasks/);
  assert.match(plan, /Mars · Týr · Action, discipline, maintenance, courage · Red/);
  assert.match(plan, /Naptime: Draft current novel · Evening: Off \(D&amp;D\)/);
  assert.match(plan, /Cleaning: Whole house; focus on public areas and porch \/ doorways/);
  assert.match(plan, /Cleaning: Whole-house reset; focus on pantry and fridge/);
  assert.match(plan, /Cleaning: Light reset/);
  assert.match(plan, /Sun · Sól · Vitality, renewal, family, planning · Gold/);
  assert.match(plan, /Pre-pickup \(2:00–3:20 PM\)/);
  assert.match(plan, /10-minute pickup, kitchen reset, and dinner prep before 3:20 pickup/);
  assert.doesNotMatch(plan, /While they’re at school/);
  assert.match(plan, /Preschool days/);
  assert.match(plan, /7:50 drop-off/);
  assert.match(plan, /3:20 pickup/);
  assert.match(plan, /Weekends, breaks, and holidays/);
  assert.match(plan, /Morning \(until 8:00 AM\)/);
  assert.match(plan, /Pre-nap \(8:00 AM–12:00 PM\)/);
  assert.match(plan, /Nap time \(12:00–2:00 PM\)/);
  assert.match(plan, /Afternoon \(2:00–5:00 PM\)/);
  assert.match(plan, /Dinner at 5:00/);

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
