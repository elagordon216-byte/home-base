import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { freshState, exportBackup, importBackup } from '../js/migrate.js';
import { clearToday, setDayType, toggleBigClean, toggleListed, togglePlainCheck } from '../js/actions.js';
import { FOCUS_ROOMS, liveLevel, settleDay } from '../js/rooms.js';
import {
  addMonths, BIG_CLEAN_FOCUS_XP, BIG_CLEAN_GOLD, BIG_CLEAN_TASK_XP, bigCleanById, bigCleansForHome,
  comingUpBigCleans, nextBigCleanHomeDate, setMaintenanceLastDone,
} from '../js/big-clean.js';
import {
  clearGrocery, groceryChecked, menuDay, menuWeekNumber, monthlyGroceryItems, setMenuStart, toggleGrocery, weeklyGroceryItems,
} from '../js/menu.js';
import { MENU_DATA } from '../js/menu-data.js';
import { toggleRevision, weeklyWords } from '../js/planner.js';
import { totalXP } from '../js/xp.js';
import { viewHTML } from '../js/views.js';

const WED = '2026-12-02';
const THU = '2026-12-03';
const FRI = '2026-12-04';
const SAT = '2026-12-05';
const SUN = '2026-12-06';
const MON = '2026-11-30';

function home(state, date, room) {
  state.ui.tab = 'home';
  if (room) state.ui.room = room;
  return viewHTML(state, date, 10 * 60);
}

test('the menu is four weeks, and Week 1 starts Monday 30 Nov 2026', () => {
  assert.equal(MENU_DATA.weeks.length, 4);
  for (const week of MENU_DATA.weeks) assert.equal(week.days.length, 7);
  assert.equal(menuWeekNumber(MON, MON), 1);
  assert.equal(menuWeekNumber(THU, MON), 1);
  assert.equal(menuWeekNumber('2026-12-07', MON), 2);
  assert.equal(menuWeekNumber('2026-12-28', MON), 1);
  const thursday = menuDay(THU, MON);
  assert.equal(thursday.week, 1);
  assert.match(thursday.day.breakfast, /Banana-oat pancakes/);
  assert.match(thursday.day.dinner, /mac and cheese/);
  assert.match(thursday.day.kidPlate, /broccoli on the side/);
  assert.ok(monthlyGroceryItems().length > 20);
  assert.ok(weeklyGroceryItems(1).some(item => item.name === 'Bananas'));
  const state = freshState(THU);
  assert.equal(setMenuStart(state, '2026-12-02'), MON);
  state.menuStart = '2026-12-07';
  assert.equal(menuWeekNumber('2026-12-07', state.menuStart), 1);
});

test('Home on Thursday shows the menu lines, and a check pays nothing', () => {
  const state = freshState(THU);
  const html = home(state, THU, 'living');
  assert.match(html, /Kitchen and witchy/);
  assert.match(html, /data-kind="menu" data-id="breakfast"/);
  assert.match(html, /data-kind="menu" data-id="lunch"/);
  assert.match(html, /data-kind="menu" data-id="dinner"/);
  assert.match(html, /Banana-oat pancakes/);
  assert.match(html, /Kid plate: Mac and cheese, fruit; broccoli on the side/);
  assert.match(html, /data-kind="rhythm" data-id="food"/);
  assert.match(html, /Warding/);
  const startXP = totalXP(state);
  const startGold = state.gold;
  const marked = togglePlainCheck(state, THU, 'menu:dinner', true);
  assert.deepEqual(marked, { xp: 0, gold: 0 });
  assert.equal(totalXP(state), startXP);
  assert.equal(state.gold, startGold);
  assert.equal(state.xpLog.some(e => String(e.key).startsWith('menu:')), false);
});

test('grocery checks are saved per month and per week, pay nothing, and clear', () => {
  const state = freshState(THU);
  const startXP = totalXP(state);
  const startGold = state.gold;
  const month = '2026-12';
  const week = MON;
  const item = monthlyGroceryItems()[0];
  toggleGrocery(state, 'monthly', month, item.id, true);
  toggleGrocery(state, 'weekly', week, 'w1-0-0', true);
  assert.equal(groceryChecked(state, 'monthly', month, item.id), true);
  assert.equal(groceryChecked(state, 'weekly', week, 'w1-0-0'), true);
  assert.equal(groceryChecked(state, 'monthly', '2027-01', item.id), false);
  assert.equal(totalXP(state), startXP);
  assert.equal(state.gold, startGold);
  state.ui.tab = 'plan';
  const html = viewHTML(state, THU, 10 * 60);
  assert.match(html, /data-plan="menu"/);
  assert.match(html, /data-plan="groceries"/);
  assert.match(html, /Week 1 · today/);
  assert.match(html, /Clear list/);
  assert.match(html, new RegExp('data-id="' + item.id + '"'));
  assert.match(html, /class="task done"/);
  clearGrocery(state, 'monthly', month);
  assert.equal(groceryChecked(state, 'monthly', month, item.id), false);
  assert.equal(totalXP(state), startXP);
});

test('a Big clean pays the focus-day main clean package and does not move the room', () => {
  const mainState = freshState(WED);
  const main = toggleListed(mainState, WED, 'h-main-clean', true);
  assert.equal(main.xp, 2);
  assert.equal(main.gold, 1);
  assert.equal(BIG_CLEAN_TASK_XP + BIG_CLEAN_FOCUS_XP, main.xp);
  assert.equal(BIG_CLEAN_GOLD, main.gold);

  const state = freshState(WED);
  const startXP = totalXP(state);
  const startGold = state.gold;
  const startWallet = state.wallet;
  const rooms = JSON.stringify(state.rooms);
  const levelBefore = liveLevel(state.rooms, 'living', state.days[WED]?.checks, 3);
  const paid = toggleBigClean(state, WED, 'living-monthly', true);
  assert.equal(paid.xp, main.xp);
  assert.equal(paid.gold, main.gold);
  assert.equal(totalXP(state), startXP + 2);
  assert.equal(state.gold, startGold + 1);
  assert.equal(state.wallet, startWallet + 2);
  assert.equal(state.xpLog.find(e => e.key === 'big:living-monthly').amount, 1);
  assert.equal(state.xpLog.find(e => e.key === 'big-bonus:living-monthly').amount, 1);
  assert.equal(state.xpLog.some(e => e.key === 'focus-bonus'), false);
  assert.equal(JSON.stringify(state.rooms), rooms);
  assert.equal(liveLevel(state.rooms, 'living', state.days[WED]?.checks, 3), levelBefore);
  const settled = settleDay(state.rooms, state.days[WED].checks, WED, false);
  assert.equal(settled.rooms.living.level, state.rooms.living.level);
  assert.equal(state.maintenance.find(r => r.id === 'hvac').lastDone, null);

  const hvac = toggleBigClean(state, THU, 'hvac-monthly', true);
  assert.equal(hvac.xp, 2);
  assert.equal(hvac.gold, 1);
  assert.equal(totalXP(state), startXP + 4);
  assert.equal(state.gold, startGold + 2);
  assert.equal(state.maintenance.find(r => r.id === 'hvac').lastDone, THU);
  const xpAfter = totalXP(state);
  const goldAfter = state.gold;
  setMaintenanceLastDone(state, 'hvac', '2026-11-01');
  assert.equal(totalXP(state), xpAfter);
  assert.equal(state.gold, goldAfter);
  assert.equal(state.bigCleans['hvac-monthly'].lastDone, '2026-11-01');

  const undone = toggleBigClean(state, WED, 'living-monthly', false);
  assert.equal(undone.xp, -2);
  assert.equal(undone.gold, -1);
  assert.equal(totalXP(state), startXP + 2);
  assert.equal(state.gold, startGold + 1);
  assert.equal(state.bigCleans['living-monthly'].paidOn, null);
  assert.equal(state.bigCleans['living-monthly'].lastDone, null);
});

test('Wednesday shows the living-room Big clean, and Saturday shows it again if it was not done', () => {
  const wednesday = freshState(WED);
  const wed = home(wednesday, WED, 'living');
  assert.match(wed, /data-kind="big" data-id="living-monthly"/);
  assert.match(wed, /Big clean: Dust shelves/);
  assert.match(wed, /data-id="h-main-clean"/);
  assert.doesNotMatch(wed, /data-id="den-office"/);
  assert.doesNotMatch(wed, /Still open this week/);
  assert.equal(FOCUS_ROOMS[3].join(), 'living');
  assert.equal(FOCUS_ROOMS[6].length, 6);

  const monday = freshState(MON);
  const mon = home(monday, MON, 'mine');
  assert.match(mon, /data-kind="big" data-id="beds-monthly"/);

  const thursday = freshState(THU);
  const thu = home(thursday, THU, 'kitchen');
  assert.match(thu, /data-kind="big" data-id="hvac-monthly"/);

  const friday = freshState(FRI);
  const fri = home(friday, FRI, 'bath');
  assert.match(fri, /data-kind="big" data-id="bath-monthly"/);
  assert.match(fri, /data-kind="big" data-id="washer-monthly"/);

  const saturday = freshState(SAT);
  saturday.ui.room = 'kitchen';
  const sat = home(saturday, SAT, 'kitchen');
  assert.match(sat, /data-kind="big" data-id="living-monthly"/);
  assert.match(sat, /Still open this week/);
  assert.doesNotMatch(sat, /overdue/i);
  assert.doesNotMatch(sat, /color:\s*red|#c00|#e11|class="over"/);

  toggleBigClean(saturday, WED, 'living-monthly', true);
  const done = home(saturday, SAT, 'kitchen');
  assert.doesNotMatch(done, /data-id="living-monthly"/);

  const holidayWeek = freshState(SAT);
  setDayType(holidayWeek, MON, 'holiday');
  const skippedHoliday = home(holidayWeek, SAT, 'kitchen');
  assert.doesNotMatch(skippedHoliday, /data-id="beds-monthly"/);
  assert.match(skippedHoliday, /data-id="living-monthly"/);
});

test('Big cleans stay off Home on Sick Day, Holiday, Hyperfocus, and Bad Day', () => {
  for (const type of ['sick', 'holiday', 'hyperfocus']) {
    const state = freshState(WED);
    setDayType(state, WED, type);
    assert.equal(bigCleansForHome(state, WED, 'living').length, 0);
    const html = home(state, WED, 'living');
    assert.doesNotMatch(html, /data-kind="big"/);
    assert.match(html, /data-big-cleans-card="home"/);
    assert.match(html, /Big cleans are resting today/);
    assert.match(html, /Coming up/);
    assert.match(html, /data-big-coming=/);
  }
  const bad = freshState(WED);
  bad.days[WED] = { checks: {}, custom: [], notes: {}, badDay: true };
  const badHtml = home(bad, WED, 'living');
  assert.doesNotMatch(badHtml, /data-kind="big"/);
  assert.match(badHtml, /Big cleans are resting today/);
  assert.match(badHtml, /data-big-coming=/);
  const low = freshState(WED);
  low.days[WED] = { checks: {}, custom: [], notes: { energy: 'low' }, badDay: false };
  assert.match(home(low, WED, 'living'), /data-id="living-monthly"/);
});

test('the Home Big cleans card lists today from every room, not only the selected room', () => {
  const friday = freshState(FRI);
  const kitchen = home(friday, FRI, 'kitchen');
  assert.match(kitchen, /data-big-cleans-card="home"/);
  const houseAt = kitchen.indexOf('Your house');
  const cardAt = kitchen.indexOf('data-big-cleans-card="home"');
  const roomAt = kitchen.indexOf('🍽️ Kitchen/dining');
  assert.ok(houseAt >= 0 && cardAt > houseAt && roomAt > cardAt);
  assert.match(kitchen, /data-kind="big" data-id="bath-monthly"/);
  assert.match(kitchen, /data-kind="big" data-id="washer-monthly"/);
  assert.match(kitchen, /Bathroom/);
  assert.match(kitchen, /Laundry room/);
  assert.equal((kitchen.match(/data-kind="big" data-id="bath-monthly"/g) || []).length, 1);
  const living = home(friday, FRI, 'living');
  assert.match(living, /data-kind="big" data-id="bath-monthly"/);
  const paid = toggleBigClean(friday, FRI, 'bath-monthly', true);
  assert.equal(paid.xp, 2);
  assert.equal(paid.gold, 1);
  const after = home(friday, FRI, 'kitchen');
  assert.match(after, /data-kind="big" data-id="bath-monthly"/);
  assert.match(after, /class="task done"[^>]*data-id="bath-monthly"/);
});

test('Coming up lists the next Big cleans soonest first, not the ones due today', () => {
  const sunday = freshState(SUN);
  const html = home(sunday, SUN, 'kitchen');
  assert.match(html, /No big clean today\. Here’s what’s coming\./);
  assert.doesNotMatch(html, /data-kind="big"/);
  const coming = comingUpBigCleans(sunday, SUN, 5);
  assert.equal(coming.length, 5);
  assert.deepEqual(coming.map(row => row.item.id), [
    'beds-monthly',
    'kitchen-monthly',
    'living-monthly',
    'hvac-monthly',
    'smoke-monthly',
  ]);
  assert.deepEqual(coming.map(row => row.showOn), [
    '2026-12-07',
    '2026-12-08',
    '2026-12-09',
    '2026-12-10',
    '2026-12-10',
  ]);
  const first = html.indexOf('data-big-coming="beds-monthly"');
  const second = html.indexOf('data-big-coming="kitchen-monthly"');
  const third = html.indexOf('data-big-coming="living-monthly"');
  assert.ok(first >= 0 && second > first && third > second);
  assert.match(html, /My bedroom and Kids&#39; bedroom/);
  assert.match(html, /Whole house/);
  assert.match(html, /Monthly/);
  assert.equal(sunday.bigCleans['bath-quarter'].nextDue, '2027-03-06');
  assert.equal(nextBigCleanHomeDate(sunday, bigCleanById('bath-quarter'), SUN), '2027-03-12');
  const friday = freshState(FRI);
  const fridayComing = comingUpBigCleans(friday, FRI, 5);
  assert.equal(fridayComing.some(row => row.item.id === 'bath-monthly'), false);
  assert.equal(fridayComing[0].item.id, 'beds-monthly');
  assert.equal(fridayComing[0].showOn, '2026-12-07');
});

test('Plan keeps den and office off the Wednesday room, and logs pay nothing', () => {
  const state = freshState(THU);
  state.ui.tab = 'plan';
  const plan = viewHTML(state, THU, 10 * 60);
  assert.match(plan, /data-id="den-office"/);
  assert.match(plan, /Home maintenance/);
  assert.match(plan, /Budget/);
  assert.match(plan, /Car oil change/);
  assert.match(plan, /Freezer/);
  assert.doesNotMatch(plan, /overdue/i);
  const start = totalXP(state);
  state.sprints.push({ id: 's1', date: THU, projectId: 'project-sophomore-year', minutes: 20, words: 400, note: 'chapter' });
  const card = weeklyWords(state, state.authorProjects[0], THU);
  assert.equal(card.added, 400);
  assert.equal(card.sessions, 1);
  assert.equal(totalXP(state), start);
  state.ui.tab = 'write';
  const write = viewHTML(state, THU, 10 * 60);
  assert.match(write, /data-write="sprint"/);
  assert.match(write, /data-write="revision"/);
  assert.match(write, /Structural edits/);
  assert.match(write, /400 words in the sprint log/);
  const rev = toggleRevision(state, 'project-sophomore-year', 'structural');
  assert.deepEqual(rev, { xp: 0, gold: 0 });
  assert.equal(state.revision['project-sophomore-year'].structural, true);
  state.authorProjects[0].stage = 'Drafting';
  assert.doesNotMatch(viewHTML(state, THU, 10 * 60), /data-write="revision"/);
});

test('Sunday prep, sabbat food, and a Thursday craft name stay off the score', () => {
  const sunday = freshState(SUN);
  const html = home(sunday, SUN, 'kitchen');
  assert.match(html, /Meal Prep/);
  assert.match(html, /data-kind="prep" data-id="proteins"/);
  assert.match(html, /Baby-safe portions before seasoning/);
  const prep = togglePlainCheck(sunday, SUN, 'prep:proteins', true);
  assert.deepEqual(prep, { xp: 0, gold: 0 });
  assert.doesNotMatch(home(freshState(WED), WED, 'living'), /data-kind="prep"/);

  const samhain = freshState('2026-10-31');
  assert.match(home(samhain, '2026-10-31', 'kitchen'), /data-sabbat-food="samhain"/);
  assert.match(home(samhain, '2026-10-31', 'kitchen'), /Soups and roasted foods/);
  assert.doesNotMatch(home(freshState(WED), WED, 'living'), /data-sabbat-food/);

  const craft = freshState(THU);
  craft.craftProjects.push({ id: 'c1', name: 'Winter scarf', type: 'knitting', materials: '', start: THU, finish: null, notes: '' });
  assert.match(home(craft, THU, 'living'), /In progress: Winter scarf/);
  assert.doesNotMatch(home(craft, WED, 'kitchen'), /Winter scarf/);
  craft.ui.tab = 'witchy';
  craft.ui.witchy = 'craft';
  const witch = viewHTML(craft, THU, 10 * 60);
  assert.match(witch, /data-craft="log"/);
  assert.match(witch, /data-garden="log"/);
  assert.match(witch, /Winter scarf/);
});

test('an older backup gains the new fields and does not change XP or gold', () => {
  const older = {
    app: 'home-base',
    schema: 3,
    exportedAt: '2026-11-19T12:00:00.000Z',
    data: {
      schema: 3,
      app: 'home-base',
      baseline: 226,
      wallet: 230,
      gold: 4,
      xpLog: [{ date: '2026-11-18', key: 'task:h-dishes', amount: 1, reason: 'Dishes', kind: 'task' }],
      goldLog: [],
      goldLedger: {},
      days: {},
      rooms: {},
    },
  };
  const xp = 227;
  const { state } = importBackup(older, { today: THU });
  assert.equal(state.schema, 3);
  assert.equal(totalXP(state), xp);
  assert.equal(state.gold, 4);
  assert.equal(state.wallet, 230);
  assert.equal(state.menuStart, '2026-11-30');
  assert.equal(state.bigCleans['living-monthly'].lastDone, null);
  assert.equal(state.bigCleans['living-monthly'].nextDue, null);
  assert.equal(state.bigCleans['bath-quarter'].nextDue, addMonths(THU, 3));
  assert.equal(state.maintenance.find(r => r.id === 'oil').name, 'Car oil change');
  assert.deepEqual(state.budget, {});
  assert.deepEqual(state.sprints, []);
  const again = importBackup(exportBackup(state, '2026-12-03T12:00:00.000Z'), { today: THU });
  assert.equal(totalXP(again.state), xp);
  assert.equal(again.state.gold, 4);
  assert.deepEqual(again.state.xpLog, state.xpLog);
});

test('clearing the day gives a Big clean’s XP and gold back and does not go below the day before it', () => {
  const state = freshState(WED);
  const startXP = totalXP(state);
  const startGold = state.gold;
  toggleListed(state, WED, 'h-dishes', true);
  toggleBigClean(state, WED, 'living-monthly', true);
  togglePlainCheck(state, WED, 'menu:lunch', true);
  const cleared = clearToday(state, WED);
  assert.equal(cleared.xp, 3);
  assert.equal(cleared.gold, 2);
  assert.equal(totalXP(state), startXP);
  assert.equal(state.gold, startGold);
  assert.equal(state.bigCleans['living-monthly'].paidOn, null);
  assert.equal(state.days[WED].checks['menu:lunch'], undefined);
});

test('the offline cache lists the new modules', () => {
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  assert.match(sw, /VERSION = '14'/);
  for (const file of ['menu-data.js', 'menu.js', 'sabbat-menus.js', 'big-clean.js', 'planner.js', 'workouts.js']) {
    assert.match(sw, new RegExp(file));
  }
});
