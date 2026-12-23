import { test } from 'node:test';
import assert from 'node:assert/strict';
import { freshState, exportBackup, importBackup } from '../js/migrate.js';
import { defaultTracker, PEN_BY_WEEKDAY, refreshDefaultPens } from '../js/tracker.js';
import { napWritingOptional, noNapWriting, noWriteTab, noWriting, dayNotice } from '../js/days.js';
import { nowCard } from '../js/now.js';
import { viewHTML } from '../js/views.js';
import { toggleListed } from '../js/actions.js';
import { totalXP } from '../js/xp.js';
import { weekdayPlan } from '../js/rhythm.js';

const MON = '2026-11-16';
const TUE = '2026-11-17';
const WED = '2026-11-18';
const FRI = '2026-11-20';
const SAT = '2026-11-21';
const SUN = '2026-11-22';

function penById(list, id) {
  return list.find(pen => pen.id === id);
}

test('default pen-name days follow the D50 Author Focus schedule', () => {
  const pens = defaultTracker();
  assert.deepEqual(penById(pens, 'lyra-ashmere').days, [1]);
  assert.equal(penById(pens, 'lyra-ashmere').blurb, 'Mondays. Naptime: Lyra Ashmere Ream.');
  assert.deepEqual(penById(pens, 'ela-gordon').days, [3]);
  assert.equal(penById(pens, 'ela-gordon').blurb, 'Wednesdays. Naptime: Ela Gordon Ream.');
  assert.deepEqual(penById(pens, 'raegan-fox').days, [5]);
  assert.equal(penById(pens, 'raegan-fox').blurb, 'Fridays. Naptime and evening: Raegan Fox Ream.');
  assert.deepEqual(penById(pens, 'gameplay-han').days, [6]);
  assert.equal(penById(pens, 'gameplay-han').blurb, 'Saturdays. Xanzia TTRPGs and fanfics.');
  assert.equal(PEN_BY_WEEKDAY[1], 'lyra-ashmere');
  assert.equal(PEN_BY_WEEKDAY[3], 'ela-gordon');
  assert.equal(PEN_BY_WEEKDAY[5], 'raegan-fox');
  assert.equal(PEN_BY_WEEKDAY[0], null);
  assert.equal(PEN_BY_WEEKDAY[6], null);
});

test('saved pen days and blurbs refresh on load and import, and nothing else on those pens changes', () => {
  const state = freshState(WED);
  const ela = penById(state.penNames, 'ela-gordon');
  ela.days = [1];
  ela.blurb = 'Mondays.';
  ela.series[0].note = 'Keep this series note.';
  ela.series[0].items[0].status = 'done';
  const raegan = penById(state.penNames, 'raegan-fox');
  raegan.days = [3];
  raegan.blurb = 'Wednesdays.';
  const lyra = penById(state.penNames, 'lyra-ashmere');
  lyra.days = [4];
  lyra.blurb = 'Thursdays.';
  const han = penById(state.penNames, 'gameplay-han');
  han.days = [5];
  han.blurb = 'Fridays. Xanzia TTRPGs and fanfics.';
  state.penNames.push({
    id: 'custom-pen',
    name: 'Custom Pen',
    days: [2],
    blurb: 'Tuesdays.',
    series: [{ id: 'custom-series', name: 'Custom', note: 'Leave me', items: [{ id: 'c1', name: 'One', kind: 'book', status: 'current' }] }],
  });
  toggleListed(state, WED, 'a-open', true);
  const xp = totalXP(state);
  const gold = state.gold;
  const seriesBefore = JSON.stringify(ela.series);
  const notesBefore = ela.series[0].note;

  const loaded = importBackup(exportBackup(state, '2026-11-18T18:00:00.000Z'), { today: WED, waiveHistoricalBadges: false });
  assert.equal(loaded.state.schema, 3);
  assert.deepEqual(penById(loaded.state.penNames, 'ela-gordon').days, [3]);
  assert.equal(penById(loaded.state.penNames, 'ela-gordon').blurb, 'Wednesdays. Naptime: Ela Gordon Ream.');
  assert.deepEqual(penById(loaded.state.penNames, 'raegan-fox').days, [5]);
  assert.equal(penById(loaded.state.penNames, 'lyra-ashmere').blurb, 'Mondays. Naptime: Lyra Ashmere Ream.');
  assert.deepEqual(penById(loaded.state.penNames, 'gameplay-han').days, [6]);
  assert.equal(penById(loaded.state.penNames, 'ela-gordon').series[0].note, notesBefore);
  assert.equal(penById(loaded.state.penNames, 'ela-gordon').series[0].items[0].status, 'done');
  assert.equal(JSON.stringify(penById(loaded.state.penNames, 'ela-gordon').series), seriesBefore);
  assert.equal(penById(loaded.state.penNames, 'custom-pen').blurb, 'Tuesdays.');
  assert.deepEqual(penById(loaded.state.penNames, 'custom-pen').days, [2]);
  assert.equal(penById(loaded.state.penNames, 'custom-pen').series[0].note, 'Leave me');
  assert.equal(totalXP(loaded.state), xp);
  assert.equal(loaded.state.gold, gold);
  assert.equal(loaded.state.days[WED].checks['task:a-open'], true);

  const old = {
    app: 'home-base',
    schema: 3,
    data: {
      schema: 3,
      penNames: [
        { id: 'ela-gordon', name: 'Ela Gordon', days: [1], blurb: 'Mondays.', series: [{ id: 'wyatt', name: 'Wyatt Universe', note: 'Saved note', items: [{ id: 'sophomore', name: 'Sophomore Year', kind: 'book', status: 'current' }] }] },
        { id: 'raegan-fox', name: 'Raegan Fox', days: [3], blurb: 'Wednesdays.', series: [] },
        { id: 'lyra-ashmere', name: 'Lyra Ashmere', days: [4], blurb: 'Thursdays.', series: [] },
      ],
      xpLog: [{ date: WED, key: 'task:h-dishes', amount: 1, reason: 'Dishes and kitchen reset', kind: 'task', at: 1 }],
      gold: 7,
    },
  };
  const restored = importBackup(old, { today: WED });
  assert.equal(restored.mode, 'v3');
  assert.equal(restored.state.schema, 3);
  assert.deepEqual(penById(restored.state.penNames, 'ela-gordon').days, [3]);
  assert.equal(penById(restored.state.penNames, 'ela-gordon').series[0].note, 'Saved note');
  assert.equal(penById(restored.state.penNames, 'ela-gordon').series[0].items[0].status, 'current');
  assert.equal(totalXP(restored.state), 227);
  assert.equal(restored.state.gold, 7);

  const untouched = [{ id: 'ela-gordon', name: 'Ela Gordon', days: [1], blurb: 'Mondays.', series: [{ id: 'wyatt', note: 'stay' }] }];
  refreshDefaultPens(untouched);
  assert.deepEqual(untouched[0].days, [3]);
  assert.equal(untouched[0].series[0].note, 'stay');
});

test('Sunday naptime writing is optional, evening stays off, and Sick Day still hides writing', () => {
  const sunday = { notes: {}, checks: {} };
  assert.equal(noNapWriting(sunday, SUN), false);
  assert.equal(napWritingOptional(sunday, SUN), true);
  assert.equal(noWriteTab(sunday, SUN), false);
  assert.equal(noWriting(sunday, SUN), true);
  assert.equal(noNapWriting(sunday, TUE), false);
  assert.equal(napWritingOptional(sunday, TUE), false);
  assert.equal(noWriting(sunday, TUE), true);
  assert.equal(weekdayPlan(0).naptime, 'Optional');
  assert.equal(weekdayPlan(0).evening, 'Off');
  assert.match(dayNotice('break', 'medium', SUN), /Sunday: naptime writing is optional/);
  assert.doesNotMatch(dayNotice('break', 'medium', SUN), /Sunday: no writing/);

  const sick = { notes: { dayType: 'sick' }, checks: {} };
  assert.equal(noNapWriting(sick, SUN), true);
  assert.equal(napWritingOptional(sick, SUN), false);
  assert.equal(noWriteTab(sick, SUN), true);
  assert.equal(noWriting(sick, WED), true);

  const nap = nowCard(freshState(SUN), { iso: SUN, minutes: 12 * 60 + 20 });
  assert.equal(nap.note, 'Naptime writing is optional today. Skipping it is fine.');
  assert.deepEqual(nap.tasks.map(t => t.id), ['a-open', 'a-10', 'a-25']);
  assert.equal(nap.tasks[0].xp, 2);

  const evening = nowCard(freshState(SUN), { iso: SUN, minutes: 20 * 60 + 30 });
  assert.equal(evening.note, 'No writing tonight. Rest counts.');
  assert.deepEqual(evening.tasks.map(t => t.id), ['e-shutdown']);

  const state = freshState(SUN);
  state.ui.tab = 'write';
  state.date = SUN;
  const write = viewHTML(state, SUN, 12 * 60 + 20);
  assert.match(write, /Naptime writing is optional on Sunday/);
  assert.match(write, /Skipping it is fine/);
  assert.match(write, /Naptime: Optional · Evening: Off/);
  assert.match(write, /Author tasks/);
  assert.match(write, /Optional today. Skipping it is fine, and doing it still pays \+3 XP/);
  assert.doesNotMatch(write, /No writing on Sunday/);
  assert.doesNotMatch(write, /Sunday · no writing/);

  state.ui.tab = 'home';
  const home = viewHTML(state, SUN, 12 * 60 + 20);
  assert.match(home, /Naptime writing is optional/);
  assert.doesNotMatch(home, /No writing today. Rest is part of the plan/);

  state.ui.tab = 'today';
  const today = viewHTML(state, SUN, 10 * 60);
  assert.match(today, /Sunday: naptime writing is optional/);

  state.ui.tab = 'plan';
  const plan = viewHTML(state, SUN, 10 * 60);
  assert.match(plan, /Naptime writing is every day; Sunday is optional/);
  assert.match(plan, /Sunday naptime writing is optional/);

  const paid = toggleListed(state, SUN, 'a-open', true);
  assert.equal(paid.xp, 2);
  assert.equal(paid.gold, 2);
});

test('Wednesday Write opens Ela Gordon, Monday opens Lyra Ashmere, and Friday opens Raegan Fox', () => {
  const state = freshState(WED);
  state.ui.tab = 'write';
  state.date = WED;
  const wednesday = viewHTML(state, WED, 10 * 60);
  assert.match(wednesday, /<h2>Ela Gordon<\/h2>/);
  assert.match(wednesday, /Wednesdays\. Naptime: Ela Gordon Ream/);
  assert.doesNotMatch(wednesday, /Ela Gordon[\s\S]{0,80}Mondays/);
  assert.doesNotMatch(wednesday, /Raegan Fox[\s\S]{0,80}Wednesdays/);
  assert.doesNotMatch(wednesday, /Lyra Ashmere[\s\S]{0,80}Thursdays/);

  state.date = MON;
  const monday = viewHTML(state, MON, 10 * 60);
  assert.match(monday, /<h2>Lyra Ashmere<\/h2>/);
  assert.match(monday, /Mondays\. Naptime: Lyra Ashmere Ream/);

  state.date = FRI;
  const friday = viewHTML(state, FRI, 10 * 60);
  assert.match(friday, /<h2>Raegan Fox<\/h2>/);
  assert.match(friday, /Fridays\. Naptime and evening: Raegan Fox Ream/);

  state.date = SAT;
  const saturday = viewHTML(state, SAT, 10 * 60);
  assert.match(saturday, /Saturdays\. Xanzia TTRPGs and fanfics/);
  assert.doesNotMatch(saturday, /Fridays\. Xanzia TTRPGs and fanfics/);
});
