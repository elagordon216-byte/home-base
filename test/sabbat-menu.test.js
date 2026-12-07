import { test } from 'node:test';
import assert from 'node:assert/strict';
import { freshState, exportBackup, importBackup } from '../js/migrate.js';
import { toggleSpan } from '../js/actions.js';
import { toggleGrocery, groceryChecked } from '../js/menu.js';
import { sabbatOn } from '../js/moon.js';
import { totalXP } from '../js/xp.js';
import { viewHTML } from '../js/views.js';
import {
  SABBAT_MENUS, menuByKey, nextSabbatMenu, sabbatDateLabel, sabbatGroceryFor, sabbatMenuOn, upcomingSabbatMenus,
} from '../js/sabbat-menus.js';

const DATES = [
  ['yule', '2026-12-21', 'Mon, Dec 21, 2026', 'Honey-glazed ham steaks'],
  ['imbolc', '2027-02-01', 'Mon, Feb 1, 2027', 'Easy baked mac and cheese'],
  ['ostara', '2027-03-20', 'Sat, Mar 20, 2027', 'Breakfast-for-dinner pancakes'],
  ['beltane', '2027-05-01', 'Sat, May 1, 2027', 'Sheet-pan chicken drumsticks'],
  ['litha', '2027-06-21', 'Mon, Jun 21, 2027', 'Grilled cheese sun sandwiches'],
  ['lammas', '2027-08-01', 'Sun, Aug 1, 2027', 'Homemade pizza on store dough'],
  ['mabon', '2027-09-23', 'Thu, Sep 23, 2027', 'Slow-cooker pulled pork sliders'],
  ['samhain', '2027-10-31', 'Sun, Oct 31, 2027', 'Mild chili with a toppings bar'],
];

function plan(date) {
  const state = freshState(date);
  state.ui.tab = 'plan';
  return viewHTML(state, date, 10 * 60);
}

function home(date) {
  const state = freshState(date);
  state.ui.tab = 'home';
  state.ui.room = 'kitchen';
  return viewHTML(state, date, 10 * 60);
}

function witchy(date) {
  const state = freshState(date);
  state.ui.tab = 'witchy';
  state.ui.witchy = 'sabbat';
  return viewHTML(state, date, 10 * 60);
}

test('the file dates match the menu, including next Yule on Tue Dec 21 2027', () => {
  assert.equal(SABBAT_MENUS.length, 8);
  for (const [key, date, label, dish] of DATES) {
    const menu = menuByKey(key);
    assert.equal(sabbatDateLabel(date), label);
    assert.equal(sabbatMenuOn(date).key, key);
    assert.equal(sabbatMenuOn(date).id, key + ':' + date);
    assert.equal(menu.courses[0].name, dish);
    assert.match(menu.why, /./);
    assert.ok(menu.courses.some(row => row.picky));
    assert.ok(menu.courses.some(row => row.time));
  }
  assert.equal(sabbatDateLabel('2027-12-21'), 'Tue, Dec 21, 2027');
  assert.equal(sabbatMenuOn('2027-12-21').key, 'yule');
  assert.equal(nextSabbatMenu('2027-10-31').id, 'yule:2027-12-21');
  assert.equal(sabbatOn('2026-04-30').key, 'beltane');
  assert.equal(sabbatOn('2027-12-22').key, 'yule');
  assert.equal(sabbatOn('2027-12-21'), null);
});

test('Sabbat groceries open 14 days before Yule 2026 and stay closed on Dec 6', () => {
  const before = plan('2026-12-06');
  assert.doesNotMatch(before, /data-sabbat-groceries=/);
  assert.doesNotMatch(before, /<h3>Sabbat groceries<\/h3>/);
  assert.match(before, /data-sabbat-next="yule:2026-12-21"/);
  assert.match(before, /Next sabbat: Yule, Mon, Dec 21, 2026/);
  assert.match(before, /<details class="card" data-sabbat-preview="yule:2026-12-21">/);
  assert.doesNotMatch(before, /data-sabbat-preview="yule:2026-12-21"[^>]*open/);
  assert.match(before, /Potatoes/);

  const open = plan('2026-12-07');
  assert.match(open, /<h3>Sabbat groceries<\/h3>/);
  assert.match(open, /data-sabbat-groceries="yule:2026-12-21"/);
  assert.match(open, /data-period="sabbat" data-bucket="yule:2026-12-21"/);
  assert.match(open, /Precooked ham steaks/);
  assert.match(open, /Produce/);
  assert.match(open, /Dairy/);
  assert.match(open, /Meat/);
  assert.match(open, /Pantry/);
  assert.match(open, /data-sabbat-staples="1"/);
  assert.match(open, /Sabbat pantry staples/);
  assert.match(open, /Rolled oats/);
  assert.doesNotMatch(open, /<details class="card" data-sabbat-staples="1" open/);
  assert.equal(sabbatGroceryFor('2026-12-07').id, 'yule:2026-12-21');
  assert.equal(sabbatGroceryFor('2026-12-06'), null);
  assert.equal(sabbatGroceryFor('2026-12-21').id, 'yule:2026-12-21');
  assert.match(plan('2026-12-21'), /data-sabbat-groceries="yule:2026-12-21"/);

  const after = plan('2026-12-22');
  assert.doesNotMatch(after, /data-sabbat-groceries=/);
  assert.match(after, /Next sabbat: Imbolc, Mon, Feb 1, 2027/);
  assert.equal(sabbatGroceryFor('2027-01-18').id, 'imbolc:2027-02-01');
  assert.equal(sabbatGroceryFor('2027-01-17'), null);
});

test('each sabbat on the Witchy list shows its file date and full menu, collapsed', () => {
  const html = witchy('2026-12-07');
  assert.match(html, /data-kind="sabbat" data-id="yule:intention"/);
  assert.match(html, /data-sabbat-schedule="1"/);
  assert.match(html, /Next: Yule, Mon, Dec 21, 2026/);
  for (const [key, date, label, dish] of DATES) {
    const id = key + ':' + date;
    assert.match(html, new RegExp('data-sabbat-menu="' + id + '"'));
    assert.match(html, new RegExp('data-date="' + date + '"'));
    assert.ok(html.includes(label), label);
    const chunk = html.split('data-sabbat-menu="' + id + '"')[1].split('data-sabbat-menu=')[0];
    assert.match(chunk, /Why it fits:/);
    assert.match(chunk, new RegExp(dish.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    assert.match(chunk, /Picky version \(Marcus \/ Weston\)/);
    assert.match(chunk, /prep|cook|bake|min/);
    assert.doesNotMatch(html, new RegExp('data-sabbat-menu="' + id + '"[^>]*\\sopen'));
  }
  assert.equal(upcomingSabbatMenus('2026-12-07', 8).map(row => row.id).join(','), DATES.map(([key, date]) => key + ':' + date).join(','));

  const nextYule = witchy('2027-12-01');
  assert.match(nextYule, /data-sabbat-menu="yule:2027-12-21"/);
  assert.match(nextYule, /Tue, Dec 21, 2027/);
  assert.doesNotMatch(nextYule, /data-date="2027-12-22"/);
});

test('Home shows the sabbat dinner line only on the file’s sabbat day, beside the rotation dinner', () => {
  const yule = home('2026-12-21');
  assert.match(yule, /data-kind="menu" data-id="dinner"/);
  assert.match(yule, /data-sabbat-dinner="yule:2026-12-21"/);
  assert.match(yule, /Sabbat dinner tonight: Honey-glazed ham steaks, buttery mashed potatoes, oven carrots, sugar cookies, warm cider/);
  assert.match(yule, /Why it fits:/);
  assert.match(yule, /Picky version \(Marcus \/ Weston\)/);
  assert.doesNotMatch(yule, /data-sabbat-dinner="yule:2026-12-21"[^>]*open/);
  assert.doesNotMatch(home('2026-12-20'), /Sabbat dinner tonight/);
  assert.doesNotMatch(home('2026-12-22'), /Sabbat dinner tonight/);
  assert.doesNotMatch(home('2027-04-30'), /Sabbat dinner tonight/);
  assert.match(home('2027-05-01'), /Sabbat dinner tonight: Sheet-pan chicken drumsticks/);
  assert.match(home('2027-12-21'), /data-sabbat-dinner="yule:2027-12-21"/);
  assert.doesNotMatch(home('2027-12-22'), /Sabbat dinner tonight/);
  assert.match(home('2026-10-31'), /data-sabbat-food="samhain"/);
  assert.match(home('2026-10-31'), /Sabbat dinner tonight: Mild chili/);
});

test('a sabbat grocery check pays no XP and no gold, and a sabbat task still pays gold', () => {
  const state = freshState('2026-12-07');
  const xp = totalXP(state);
  const gold = state.gold;
  const log = JSON.stringify(state.xpLog);
  const marked = toggleGrocery(state, 'sabbat', 'yule:2026-12-21', 'ham', true);
  assert.deepEqual(marked, { xp: 0, gold: 0 });
  assert.equal(groceryChecked(state, 'sabbat', 'yule:2026-12-21', 'ham'), true);
  assert.equal(groceryChecked(state, 'sabbat', 'yule:2027-12-21', 'ham'), false);
  assert.equal(totalXP(state), xp);
  assert.equal(state.gold, gold);
  assert.equal(JSON.stringify(state.xpLog), log);

  state.ui.tab = 'plan';
  const html = viewHTML(state, '2026-12-07', 10 * 60);
  assert.match(html, /data-id="ham"[^>]*data-period="sabbat"/);
  assert.doesNotMatch(html.split('data-sabbat-groceries=')[1].split('data-sabbat-staples')[0], /\+\d+ XP|\+1 🪙/);

  const task = toggleSpan(state, '2026-12-07', 'sabbat', 'yule:intention', true);
  assert.equal(task.xp, 0);
  assert.equal(task.gold, 1);
  assert.equal(state.gold, gold + 1);
  assert.equal(totalXP(state), xp);
});

test('an older backup restores, and sabbat grocery checks come back with it', () => {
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
  const { state } = importBackup(older, { today: '2026-12-07' });
  assert.equal(state.schema, 3);
  assert.equal(totalXP(state), xp);
  assert.equal(state.gold, 4);
  assert.deepEqual(state.groceries.sabbat, {});

  toggleGrocery(state, 'sabbat', 'yule:2026-12-21', 'ham', true);
  toggleGrocery(state, 'sabbat', 'yule:2026-12-21', 'potatoes', true);
  const again = importBackup(exportBackup(state, '2026-12-07T12:00:00.000Z'), { today: '2026-12-07' });
  assert.equal(again.state.schema, 3);
  assert.equal(totalXP(again.state), xp);
  assert.equal(again.state.gold, 4);
  assert.deepEqual(again.state.xpLog, state.xpLog);
  assert.equal(groceryChecked(again.state, 'sabbat', 'yule:2026-12-21', 'ham'), true);
  assert.equal(groceryChecked(again.state, 'sabbat', 'yule:2026-12-21', 'potatoes'), true);
  assert.equal(groceryChecked(again.state, 'sabbat', 'imbolc:2027-02-01', 'ham'), false);
});
