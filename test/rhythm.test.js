import { test } from 'node:test';
import assert from 'node:assert/strict';
import { freshState, exportBackup, importBackup } from '../js/migrate.js';
import { clearToday, setDayType, toggleListed, toggleRhythm, toggleWitch } from '../js/actions.js';
import { FOOD_BY_WEEKDAY, foodLabel, RHYTHM_FOOD, RHYTHM_WITCH, witchRhythm } from '../js/rhythm.js';
import { snapshotFor } from '../js/snapshot.js';
import { statsOf } from '../js/stats.js';
import { totalXP } from '../js/xp.js';
import { viewHTML } from '../js/views.js';
import { weekday } from '../js/dates.js';

const SUN = '2026-11-15';
const MON = '2026-11-16';
const TUE = '2026-11-17';
const WED = '2026-11-18';
const THU = '2026-11-19';
const FRI = '2026-11-20';
const SAT = '2026-11-21';

const FOOD = {
  [SUN]: 'Meal Prep',
  [MON]: 'Meal Prep',
  [TUE]: 'Bold flavors / Bread',
  [WED]: 'International meals',
  [THU]: 'Hearty meals / More baking if needed',
  [FRI]: 'Beautifully presented meals',
  [SAT]: 'Preserving / Pantry check',
};

const WITCH = {
  [SUN]: ['Grounding; weekly planning', 'Grounding; weekly planning.'],
  [MON]: ['Rest and recharge', 'Possible bath with moon water.'],
  [TUE]: ['Tackle difficult shadow work', 'Tackle difficult shadow work.'],
  [WED]: ['Witchy study', 'Witchy study.'],
  [THU]: ['Warding', 'Warding.'],
  [FRI]: ['Beautifying and harmonizing', 'Possible devotional bath.'],
  [SAT]: ['Transformation shadow work; weekly reflection', 'Transformation shadow work; weekly reflection.'],
};

function home(state, date) {
  state.ui.tab = 'home';
  state.ui.room = state.ui.room || '';
  return viewHTML(state, date, 10 * 60);
}

function rhythmBlock(html) {
  const start = html.indexOf('data-rhythm="day"');
  const end = html.indexOf('Your house');
  assert.ok(start >= 0 && end > start, 'rhythm block sits above the house');
  return html.slice(start, end);
}

test('each weekday has the kitchen line and the Witchy weekly rhythm', () => {
  assert.equal(foodLabel(2), 'Bold flavors / Bread');
  assert.equal(foodLabel(3), 'International meals');
  assert.equal(witchRhythm(3).name, 'Witchy study');
  assert.deepEqual(FOOD_BY_WEEKDAY[2], 'Bold flavors / Bread');
  for (const date of [SUN, MON, TUE, WED, THU, FRI, SAT]) {
    const wd = weekday(date);
    assert.equal(foodLabel(wd), FOOD[date]);
    assert.equal(witchRhythm(wd).name, WITCH[date][0]);
    assert.equal(witchRhythm(wd).prompt, WITCH[date][1]);
  }
});

test('Home shows both checkboxes for that date, including on a holiday, and not only for one room', () => {
  const state = freshState(WED);
  state.ui.room = 'bath';
  const bath = home(state, WED);
  const block = rhythmBlock(bath);
  assert.match(block, /International meals/);
  assert.match(block, /Witchy study/);
  assert.match(block, /Mercury · Óðinn · Purple/);
  assert.match(block, /data-kind="rhythm" data-id="food" data-date="2026-11-18"/);
  assert.match(block, /data-kind="rhythm" data-id="witch" data-date="2026-11-18"/);
  assert.equal(bath.split('data-kind="rhythm" data-id="food"').length - 1, 1);
  assert.doesNotMatch(block, /class="xp">\+/);
  assert.doesNotMatch(block, /🪙/);
  assert.doesNotMatch(block, /Living Room \/ Desk/);
  assert.doesNotMatch(block, /h-main-clean/);
  assert.doesNotMatch(block, /data-kind="task"/);
  assert.ok(bath.indexOf('Now') < bath.indexOf('Kitchen and witchy'));
  assert.match(bath, /No everyday task lives here/);

  state.ui.room = 'kitchen';
  const kitchen = rhythmBlock(home(state, WED));
  assert.match(kitchen, /International meals/);
  assert.match(kitchen, /Witchy study/);

  const tuesday = rhythmBlock(home(state, TUE));
  assert.match(tuesday, /Bold flavors \/ Bread/);
  assert.match(tuesday, /Tackle difficult shadow work/);
  assert.doesNotMatch(tuesday, /Kitchen \/ Dining/);
  assert.doesNotMatch(tuesday, /h-main-clean/);

  setDayType(state, THU, 'holiday');
  state.ui.room = 'kitchen';
  const holiday = home(state, THU);
  const holidayRhythm = rhythmBlock(holiday);
  assert.match(holidayRhythm, /Hearty meals \/ More baking if needed/);
  assert.match(holidayRhythm, /Warding/);
  assert.doesNotMatch(holiday, /data-id="h-main-clean"/);
  assert.doesNotMatch(holidayRhythm, /Whole house/);
});

test('a rhythm check is stored on that date, pays nothing, and does not lower XP or gold', () => {
  const state = freshState(WED);
  const startXP = totalXP(state);
  const startGold = state.gold;
  const startWallet = state.wallet;
  const rooms = JSON.stringify(state.rooms);
  const paid = toggleListed(state, WED, 'h-dishes', true);
  assert.equal(paid.xp, 1);
  assert.equal(paid.gold, 1);
  const afterTask = totalXP(state);
  const statsBefore = statsOf(state);

  const food = toggleRhythm(state, WED, 'food', true);
  const witch = toggleRhythm(state, WED, 'witch', true);
  assert.deepEqual(food, { xp: 0, gold: 0 });
  assert.deepEqual(witch, { xp: 0, gold: 0 });
  assert.equal(state.days[WED].checks[RHYTHM_FOOD], true);
  assert.equal(state.days[WED].checks[RHYTHM_WITCH], true);
  assert.equal(state.days[WED].witchy, undefined);
  assert.equal(totalXP(state), afterTask);
  assert.equal(state.gold, startGold + 1);
  assert.equal(state.wallet, startWallet + 1);
  assert.equal(state.xpLog.some(e => String(e.key).startsWith('rhythm:')), false);
  assert.equal(state.goldLog.some(e => String(e.key || '').includes('rhythm')), false);
  assert.equal(JSON.stringify(state.goldLedger[WED] || {}), JSON.stringify({ 'task:h-dishes': 1 }));
  assert.equal(statsOf(state).practices, statsBefore.practices);
  assert.equal(statsOf(state).hearth, statsBefore.hearth);
  assert.equal(JSON.stringify(state.rooms), rooms);
  assert.equal(state.days[THU], undefined);

  const html = home(state, WED);
  assert.match(html, /class="task done" data-act="check" data-kind="rhythm" data-id="food"/);
  assert.match(html, /class="task done" data-act="check" data-kind="rhythm" data-id="witch"/);
  const next = home(state, THU);
  assert.doesNotMatch(next, /class="task done" data-act="check" data-kind="rhythm"/);
  assert.match(next, /Hearty meals \/ More baking if needed/);

  toggleRhythm(state, WED, 'food', false);
  toggleRhythm(state, WED, 'witch', false);
  assert.equal(state.days[WED].checks[RHYTHM_FOOD], undefined);
  assert.equal(state.days[WED].checks[RHYTHM_WITCH], undefined);
  assert.equal(totalXP(state), afterTask);
  assert.equal(state.gold, startGold + 1);
  assert.equal(totalXP(state) >= startXP, true);

  assert.deepEqual(toggleRhythm(state, WED, 'nope', true), { xp: 0, gold: 0 });
  assert.equal(state.xpLog.filter(e => e.date === WED).length, 1);
});

test('the Witchy Weekly tab uses the same stored check, not a second copy', () => {
  const state = freshState(WED);
  state.date = WED;
  toggleRhythm(state, WED, 'witch', true);
  state.ui.tab = 'witchy';
  state.ui.witchy = 'weekly';
  const weekly = viewHTML(state, WED, 10 * 60);
  assert.equal(weekly.split('data-kind="rhythm"').length - 1, 1);
  assert.match(weekly, /class="task done" data-act="check" data-kind="rhythm" data-id="witch" data-date="2026-11-18"/);
  assert.match(weekly, /Wednesday — Witchy study/);
  assert.match(weekly, /Mercury · Óðinn · Purple/);
  assert.match(weekly, /Monday — Rest and recharge/);
  assert.doesNotMatch(weekly, /data-kind="rhythm" data-id="food"/);
  assert.doesNotMatch(weekly, /1 🪙/);
  assert.equal(state.days[WED].checks[RHYTHM_WITCH], true);
  assert.equal(state.days[WED].witchy, undefined);

  state.ui.tab = 'home';
  const homeHtml = viewHTML(state, WED, 10 * 60);
  assert.match(homeHtml, /class="task done" data-act="check" data-kind="rhythm" data-id="witch" data-date="2026-11-18"/);

  state.date = THU;
  state.ui.tab = 'witchy';
  const thursday = viewHTML(state, THU, 10 * 60);
  assert.match(thursday, /data-kind="rhythm" data-id="witch" data-date="2026-11-19"/);
  assert.doesNotMatch(thursday, /class="task done" data-act="check" data-kind="rhythm"/);
  assert.equal(state.days[WED].checks[RHYTHM_WITCH], true);

  const daily = toggleWitch(state, WED, 'checks', 'ground', 'witch:ground', 'Witchy practice', true);
  assert.equal(daily.gold, 1);
  assert.equal(daily.xp, 0);
  assert.equal(state.days[WED].checks[RHYTHM_WITCH], true);
});

test('clearing the day removes the rhythm checks and does not take XP or gold below the real tasks', () => {
  const state = freshState(WED);
  const startXP = totalXP(state);
  const startGold = state.gold;
  toggleListed(state, WED, 'h-dishes', true);
  toggleRhythm(state, WED, 'food', true);
  toggleRhythm(state, WED, 'witch', true);
  const cleared = clearToday(state, WED);
  assert.equal(cleared.xp, 1);
  assert.equal(cleared.gold, 1);
  assert.equal(state.days[WED].checks[RHYTHM_FOOD], undefined);
  assert.equal(state.days[WED].checks[RHYTHM_WITCH], undefined);
  assert.equal(state.days[WED].checks['task:h-dishes'], undefined);
  assert.equal(totalXP(state), startXP);
  assert.equal(state.gold, startGold);
});

test('an end-of-day snapshot does not score a rhythm check', () => {
  const state = freshState(WED);
  toggleListed(state, WED, 'h-dishes', true);
  toggleRhythm(state, WED, 'food', true);
  toggleRhythm(state, WED, 'witch', true);
  const snap = snapshotFor(state, WED, false);
  assert.equal(snap.taskXP, 1);
  assert.equal(snap.bonusXP, 0);
  assert.equal(snap.completedCount, 1);
  assert.deepEqual(snap.completed, ['Dishes and kitchen reset']);
  assert.equal(snap.witchyCount, 0);
  assert.equal(snap.goldEarned, 1);
});

test('schema 3 keeps rhythm checks, and an older save without them still imports', () => {
  const state = freshState(WED);
  toggleListed(state, WED, 's-shower', true);
  toggleRhythm(state, WED, 'food', true);
  toggleRhythm(state, WED, 'witch', true);
  const xp = totalXP(state);
  const gold = state.gold;
  const log = JSON.parse(JSON.stringify(state.xpLog));
  const again = importBackup(exportBackup(state, '2026-11-18T18:00:00.000Z'), { today: WED });
  assert.equal(again.mode, 'v3');
  assert.equal(again.state.schema, 3);
  assert.equal(again.state.days[WED].checks[RHYTHM_FOOD], true);
  assert.equal(again.state.days[WED].checks[RHYTHM_WITCH], true);
  assert.equal(again.state.days[WED].checks['task:s-shower'], true);
  assert.equal(totalXP(again.state), xp);
  assert.equal(again.state.gold, gold);
  assert.deepEqual(again.state.xpLog, log);

  const older = freshState(WED);
  toggleListed(older, MON, 'h-dishes', true);
  const olderXP = totalXP(older);
  const raw = exportBackup(older, '2026-11-16T12:00:00.000Z');
  delete raw.data.days[MON].checks[RHYTHM_FOOD];
  delete raw.data.days[MON].checks[RHYTHM_WITCH];
  const restored = importBackup(raw, { today: WED });
  assert.equal(restored.state.schema, 3);
  assert.equal(restored.state.days[MON].checks['task:h-dishes'], true);
  assert.equal(restored.state.days[MON].checks[RHYTHM_FOOD], undefined);
  assert.equal(totalXP(restored.state), olderXP);
  assert.equal(restored.state.gold, older.gold);
});

test('a v2 backup still imports, and the Plan food sentence stays the short form of the same week', () => {
  const v2 = {
    app: 'home-base-quest-board',
    schema: 2,
    exportedAt: '2026-11-18T12:00:00.000Z',
    data: {
      schema: 2,
      baseline: 300,
      wallet: 300,
      reward: 'Run #1 tickets',
      days: {
        '2026-11-18': { checks: { 'task:h-dishes': true }, custom: [], notes: { kind: 'normal', energy: 'medium' } },
      },
      xpLog: [{ date: '2026-11-18', key: 'task:h-dishes', amount: 1, reason: 'Dishes and kitchen reset', kind: 'task', at: 1 }],
      gold: 4,
      goldLog: [],
      goldLedger: { '2026-11-18': { 'task:h-dishes': 1 } },
    },
  };
  const { state, mode } = importBackup(v2, { today: WED });
  assert.equal(mode, 'v2');
  assert.equal(state.schema, 3);
  assert.equal(state.days[WED].checks['task:h-dishes'], true);
  assert.equal(state.days[WED].checks[RHYTHM_FOOD], undefined);
  assert.equal(state.days[WED].checks[RHYTHM_WITCH], undefined);
  assert.equal(totalXP(state), 301);
  assert.equal(state.gold, 4);
  assert.equal(state.xpLog.some(e => String(e.key).startsWith('rhythm:')), false);

  state.ui.tab = 'plan';
  state.date = WED;
  const plan = viewHTML(state, WED, 10 * 60);
  assert.match(plan, /Monday meal prep\. Tuesday bold flavors \/ bread\. Wednesday international meals\. Thursday hearty meals \/ more baking if needed\. Friday beautifully presented meals\. Saturday preserving \/ pantry check\. Sunday meal prep\./);

  state.ui.tab = 'write';
  state.date = MON;
  const mondayWrite = viewHTML(state, MON, 10 * 60);
  assert.match(mondayWrite, /Naptime: Lyra Ashmere Ream · Evening: Draft current novel/);
  assert.match(mondayWrite, /Draft current novel/);
  assert.match(mondayWrite, /<h2>Lyra Ashmere<\/h2>/);
  assert.match(mondayWrite, /Mondays\. Naptime: Lyra Ashmere Ream/);
  assert.doesNotMatch(mondayWrite, /<h2>Ela Gordon<\/h2>/);

  state.date = WED;
  const wednesdayWrite = viewHTML(state, WED, 10 * 60);
  assert.match(wednesdayWrite, /<h2>Ela Gordon<\/h2>/);
  assert.match(wednesdayWrite, /Wednesdays\. Naptime: Ela Gordon Ream/);
  assert.match(wednesdayWrite, /Naptime: Ela Gordon Ream · Evening: Check Ream pages and social media/);
  assert.doesNotMatch(wednesdayWrite, /<h2>Raegan Fox<\/h2>/);

  state.date = TUE;
  const tuesdayWrite = viewHTML(state, TUE, 10 * 60);
  assert.match(tuesdayWrite, /Naptime: Draft current novel · Evening: Off \(D&amp;D\)/);
  assert.match(tuesdayWrite, /Author tasks/);

  state.date = FRI;
  const fridayWrite = viewHTML(state, FRI, 10 * 60);
  assert.match(fridayWrite, /<h2>Raegan Fox<\/h2>/);
  assert.match(fridayWrite, /Fridays\. Naptime and evening: Raegan Fox Ream/);
  assert.match(fridayWrite, /Naptime: Raegan Fox Ream · Evening: Raegan Fox Ream/);
  assert.match(fridayWrite, /Saturdays\. Xanzia TTRPGs and fanfics/);
});
