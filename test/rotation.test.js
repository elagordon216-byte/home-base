import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dateShift } from '../js/dates.js';
import { setDayType } from '../js/actions.js';
import { freshState } from '../js/migrate.js';
import {
  cycleIndex, fridayTreat, FRIDAY_TREATS, MENU_START_DEFAULT, setMenuStart, thursdayBake, THURSDAY_BAKES, weeksSinceStart,
} from '../js/menu.js';
import { totalXP } from '../js/xp.js';
import { viewHTML } from '../js/views.js';

const START = MENU_START_DEFAULT;
const WEEK1_MON = '2026-11-30';
const WEEK1_THU = '2026-12-03';
const WEEK1_FRI = '2026-12-04';
const WEEK2_MON = '2026-12-07';
const WEEK2_THU = '2026-12-10';
const WEEK2_FRI = '2026-12-11';

function home(state, date) {
  state.ui.tab = 'home';
  return viewHTML(state, date, 10 * 60);
}

function plan(state, date) {
  state.ui.tab = 'plan';
  return viewHTML(state, date, 10 * 60);
}

function listBlock(html, kind) {
  const start = html.indexOf(`data-rotation-list="${kind}"`);
  const end = html.indexOf('</div>', start);
  assert.ok(start >= 0 && end > start);
  return html.slice(start, end);
}

test('week of 30 Nov 2026 is Rolls and Cookies, and 7 Dec is Biscuits and Brownies', () => {
  assert.equal(START, WEEK1_MON);
  assert.deepEqual(THURSDAY_BAKES, ['Rolls', 'Biscuits', 'Flatbread', 'Pizza dough', 'Sweet bread', 'Muffins']);
  assert.deepEqual(FRIDAY_TREATS, ['Cookies', 'Brownies', 'Cake', 'Pie', 'Cinnamon rolls', 'Fruit crisp', 'Pudding', 'Homemade snack bars']);

  for (const iso of [WEEK1_MON, WEEK1_THU, WEEK1_FRI, '2026-12-06']) {
    assert.equal(weeksSinceStart(iso, START), 0, iso);
    assert.equal(thursdayBake(iso, START), 'Rolls');
    assert.equal(fridayTreat(iso, START), 'Cookies');
  }
  for (const iso of [WEEK2_MON, WEEK2_THU, WEEK2_FRI]) {
    assert.equal(weeksSinceStart(iso, START), 1, iso);
    assert.equal(thursdayBake(iso, START), 'Biscuits');
    assert.equal(fridayTreat(iso, START), 'Brownies');
  }
});

test('the bake wraps every 6 weeks and the treat wraps every 8', () => {
  for (let n = 0; n < 24; n++) {
    const monday = dateShift(START, n * 7);
    const thu = dateShift(monday, 3);
    const fri = dateShift(monday, 4);
    assert.equal(weeksSinceStart(thu, START), n);
    assert.equal(weeksSinceStart(fri, START), n);
    assert.equal(thursdayBake(thu, START), THURSDAY_BAKES[n % 6]);
    assert.equal(fridayTreat(fri, START), FRIDAY_TREATS[n % 8]);
  }
  assert.equal(thursdayBake(dateShift(START, 5 * 7), START), 'Muffins');
  assert.equal(thursdayBake(dateShift(START, 6 * 7), START), 'Rolls');
  assert.equal(fridayTreat(dateShift(START, 7 * 7), START), 'Homemade snack bars');
  assert.equal(fridayTreat(dateShift(START, 8 * 7), START), 'Cookies');
  assert.equal(thursdayBake(dateShift(START, 12 * 7), START), 'Rolls');
  assert.equal(fridayTreat(dateShift(START, 16 * 7), START), 'Cookies');
});

test('a date before the start Monday still names an item, and a new start Monday restarts both lists', () => {
  assert.equal(weeksSinceStart('2026-11-26', START), -1);
  assert.equal(cycleIndex(-1, 6), 5);
  assert.equal(cycleIndex(-1, 8), 7);
  assert.equal(thursdayBake('2026-11-26', START), 'Muffins');
  assert.equal(fridayTreat('2026-11-27', START), 'Homemade snack bars');
  assert.equal(cycleIndex(-2, 6), 4);
  assert.ok(THURSDAY_BAKES.includes(thursdayBake('2026-11-19', START)));

  const state = freshState(WEEK2_THU);
  assert.equal(setMenuStart(state, '2026-12-09'), WEEK2_MON);
  assert.equal(thursdayBake(WEEK2_THU, state.menuStart), 'Rolls');
  assert.equal(fridayTreat(WEEK2_FRI, state.menuStart), 'Cookies');
});

test('Home names the bake on Thursday and the treat on Friday, and Plan highlights this week', () => {
  const state = freshState(WEEK1_THU);
  const startXP = totalXP(state);
  const startGold = state.gold;
  const startLog = JSON.stringify(state.xpLog);

  const thursday = home(state, WEEK1_THU);
  assert.match(thursday, /data-rotation="bake"/);
  assert.match(thursday, /This week’s bake: Rolls/);
  assert.doesNotMatch(thursday, /This week’s treat/);
  assert.match(thursday, /Hearty meals \/ More baking if needed/);
  assert.match(thursday, /Warding/);
  assert.match(thursday, /data-kind="menu" data-id="breakfast"/);
  assert.match(thursday, /data-kind="menu" data-id="dinner"/);
  assert.doesNotMatch(thursday.slice(thursday.indexOf('data-rotation="bake"'), thursday.indexOf('data-kind="menu"')), /XP|gold|Hearthgold/i);

  const friday = home(state, WEEK1_FRI);
  assert.match(friday, /data-rotation="treat"/);
  assert.match(friday, /This week’s treat: Cookies \(kiddo can help\)/);
  assert.doesNotMatch(friday, /This week’s bake/);
  assert.match(friday, /Beautifully presented meals/);
  assert.match(friday, /Beautifying and harmonizing/);
  assert.match(friday, /data-kind="menu" data-id="lunch"/);

  const wednesday = home(state, '2026-12-02');
  assert.doesNotMatch(wednesday, /data-rotation=/);
  assert.match(wednesday, /International meals/);

  const later = home(state, WEEK2_THU);
  assert.match(later, /This week’s bake: Biscuits/);
  const laterFri = home(state, WEEK2_FRI);
  assert.match(laterFri, /This week’s treat: Brownies \(kiddo can help\)/);

  state.ui.tab = 'plan';
  const week1 = plan(state, WEEK1_THU);
  const bakes = listBlock(week1, 'bake');
  const treats = listBlock(week1, 'treat');
  assert.match(bakes, /<li class="on" aria-current="true">Rolls<\/li>/);
  assert.doesNotMatch(bakes, /<li class="on"[^>]*>Biscuits/);
  assert.match(treats, /<li class="on" aria-current="true">Cookies<\/li>/);
  assert.match(treats, /Your 4-year-old can help/);
  assert.doesNotMatch(week1.slice(week1.indexOf('data-rotations="week"'), week1.indexOf('data-plan="groceries"')), /overdue|color:\s*red|#c00/i);
  for (const name of THURSDAY_BAKES) assert.match(bakes, new RegExp(name));
  for (const name of FRIDAY_TREATS) assert.match(treats, new RegExp(name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));

  const week2 = plan(state, WEEK2_FRI);
  assert.match(listBlock(week2, 'bake'), /<li class="on" aria-current="true">Biscuits<\/li>/);
  assert.match(listBlock(week2, 'treat'), /<li class="on" aria-current="true">Brownies<\/li>/);

  state.ui.menuWeek = 3;
  const browsed = plan(state, WEEK1_THU);
  assert.match(browsed, /Week 3/);
  assert.match(listBlock(browsed, 'bake'), /<li class="on" aria-current="true">Rolls<\/li>/);
  assert.match(listBlock(browsed, 'treat'), /<li class="on" aria-current="true">Cookies<\/li>/);
  state.ui.menuWeek = null;

  setDayType(state, WEEK1_THU, 'holiday');
  const holiday = home(state, WEEK1_THU);
  assert.match(holiday, /This week’s bake: Rolls/);
  assert.match(holiday, /Hearty meals \/ More baking if needed/);
  assert.doesNotMatch(holiday, /data-id="h-main-clean"/);

  setMenuStart(state, WEEK2_MON);
  const restarted = plan(state, WEEK2_THU);
  assert.match(listBlock(restarted, 'bake'), /<li class="on" aria-current="true">Rolls<\/li>/);
  assert.match(listBlock(restarted, 'treat'), /<li class="on" aria-current="true">Cookies<\/li>/);

  assert.equal(totalXP(state), startXP);
  assert.equal(state.gold, startGold);
  assert.equal(JSON.stringify(state.xpLog), startLog);
  assert.equal(state.schema, 3);

  const ui = readFileSync(new URL('../js/ui.js', import.meta.url), 'utf8');
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  assert.match(ui, /home-base-v3/);
  assert.match(sw, /VERSION = '13'/);
});
