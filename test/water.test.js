import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { freshState, exportBackup, importBackup } from '../js/migrate.js';
import { refresh, setDayType, toggleListed } from '../js/actions.js';
import { tapWater, waterCount } from '../js/water.js';
import { currentStreak, levelNumber, totalXP } from '../js/xp.js';
import { statsOf } from '../js/stats.js';
import { viewHTML } from '../js/views.js';

const MON = '2026-12-07';
const TUE = '2026-12-08';
const WED = '2026-12-09';

function view(state, iso) {
  state.date = iso;
  state.ui.tab = 'today';
  return viewHTML(state, iso, 8 * 60);
}

function selfBlock(html) {
  const start = html.indexOf('data-panel="list-self"');
  assert.ok(start >= 0, 'self-care section is on Today');
  const rest = html.slice(start);
  const next = rest.indexOf('data-panel=', 10);
  return next === -1 ? rest : rest.slice(0, next);
}

test('tapping glasses sets the count', () => {
  const state = freshState(MON);
  assert.equal(waterCount(state, MON), 0);
  assert.equal(tapWater(state, MON, 1), 1);
  assert.equal(tapWater(state, MON, 4), 4);
  assert.equal(state.days[MON].water, 4);
  assert.equal(tapWater(state, MON, 8), 8);
  assert.equal(waterCount(state, MON), 8);

  state.ui.tab = 'today';
  const html = view(state, MON);
  const self = selfBlock(html);
  assert.equal((html.match(/data-act="water"/g) || []).length, 8);
  assert.match(self, /<strong>Water<\/strong>/);
  assert.match(self, /8 of 8/);
  assert.match(self, /data-id="s-shower"/);
  assert.match(self, /data-id="s-workout"/);
  assert.ok(self.indexOf('data-act="water"') < self.indexOf('data-id="s-shower"'));
  assert.equal((html.match(/class="glass filled"/g) || []).length, 8);
  assert.match(self, /All 8\. That’s a full day of water\./);
  assert.doesNotMatch(self, /data-act="water"[^>]*data-kind=/);
  assert.doesNotMatch(self, /data-glass="\d+"[^>]*data-act="check"/);
});

test('tapping the last filled glass lowers it', () => {
  const state = freshState(MON);
  tapWater(state, MON, 5);
  assert.equal(tapWater(state, MON, 5), 4);
  assert.equal(waterCount(state, MON), 4);
  assert.equal(tapWater(state, MON, 4), 3);
  assert.equal(tapWater(state, MON, 1), 1);
  assert.equal(tapWater(state, MON, 1), 0);
  assert.equal(state.days[MON].water, 0);

  const html = view(state, MON);
  assert.match(html, /0 of 8/);
  assert.equal((html.match(/class="glass filled"/g) || []).length, 0);
  assert.doesNotMatch(html, /full day of water/);
  assert.equal((html.match(/aria-pressed="false"/g) || []).length, 8);
});

test('count resets on a new day and past days stay saved', () => {
  const state = freshState(MON);
  tapWater(state, MON, 6);
  assert.equal(waterCount(state, TUE), 0);
  assert.equal(state.days[TUE], undefined);

  const monday = view(state, MON);
  assert.match(selfBlock(monday), /6 of 8/);
  assert.equal((monday.match(/class="glass filled"/g) || []).length, 6);

  const tuesday = view(state, TUE);
  assert.match(selfBlock(tuesday), /0 of 8/);
  assert.equal((tuesday.match(/class="glass filled"/g) || []).length, 0);
  assert.equal(waterCount(state, MON), 6);
  assert.equal(state.days[MON].water, 6);
  assert.equal(waterCount(state, TUE), 0);
});

test('no XP or gold changes from any water tap', () => {
  const state = freshState(MON);
  toggleListed(state, MON, 's-shower', true);
  refresh(state, MON);
  const xp = totalXP(state);
  const gold = state.gold;
  const log = JSON.stringify(state.xpLog);
  const goldLog = JSON.stringify(state.goldLog);
  const ledger = JSON.stringify(state.goldLedger);
  const level = levelNumber(xp);
  const streak = currentStreak(state, MON);
  const stats = statsOf(state);
  const bath = state.rooms.bath.level;
  const checks = JSON.stringify(state.days[MON].checks);

  for (let glass = 1; glass <= 8; glass++) {
    tapWater(state, MON, glass);
    tapWater(state, MON, waterCount(state, MON));
  }
  tapWater(state, MON, 8);
  tapWater(state, MON, 3);
  setDayType(state, MON, 'sick');
  tapWater(state, MON, 2);
  setDayType(state, MON, 'holiday');
  tapWater(state, MON, 7);
  tapWater(state, MON, 7);
  refresh(state, MON);

  assert.equal(totalXP(state), xp);
  assert.equal(state.gold, gold);
  assert.equal(JSON.stringify(state.xpLog), log);
  assert.equal(JSON.stringify(state.goldLog), goldLog);
  assert.equal(JSON.stringify(state.goldLedger), ledger);
  assert.equal(levelNumber(totalXP(state)), level);
  assert.equal(currentStreak(state, MON), streak);
  assert.deepEqual(statsOf(state), stats);
  assert.equal(state.rooms.bath.level, bath);
  assert.equal(JSON.stringify(state.days[MON].checks), checks);
  assert.equal(state.xpLog.some(e => String(e.key).includes('water')), false);
  assert.equal(state.goldLog.some(e => String(e.description || e.key || '').toLowerCase().includes('water')), false);
});

test('Sick Day and Holiday still show the water row, and it is not a second checklist', () => {
  const state = freshState(MON);
  setDayType(state, MON, 'sick');
  const sick = view(state, MON);
  assert.equal((sick.match(/data-act="water"/g) || []).length, 8);
  assert.match(selfBlock(sick), /<strong>Water<\/strong>/);
  assert.equal(sick.includes('data-id="s-shower"'), false);
  assert.equal(sick.includes('data-id="s-workout"'), false);

  state.days[MON].showFull = true;
  const full = view(state, MON);
  assert.equal((full.match(/data-act="water"/g) || []).length, 8);
  assert.match(selfBlock(full), /data-id="s-shower"/);

  setDayType(state, WED, 'holiday');
  const holiday = view(state, WED);
  assert.equal((holiday.match(/data-act="water"/g) || []).length, 8);
  const block = selfBlock(holiday);
  assert.match(block, /<strong>Water<\/strong>/);
  assert.match(block, /data-id="s-shower"/);
  assert.match(block, /0 of 8/);
});

test('backup and restore includes water counts', () => {
  const state = freshState(MON);
  toggleListed(state, MON, 's-teeth', true);
  tapWater(state, MON, 3);
  tapWater(state, TUE, 8);
  const xp = totalXP(state);
  const gold = state.gold;
  const log = JSON.parse(JSON.stringify(state.xpLog));
  const file = exportBackup(state, '2026-12-08T16:00:00.000Z');
  assert.equal(file.schema, 3);
  assert.equal(file.app, 'home-base');
  assert.equal(file.data.days[MON].water, 3);
  assert.equal(file.data.days[TUE].water, 8);

  const again = importBackup(JSON.parse(JSON.stringify(file)), { today: MON });
  assert.equal(again.mode, 'v3');
  assert.equal(again.state.schema, 3);
  assert.equal(again.state.days[MON].water, 3);
  assert.equal(again.state.days[TUE].water, 8);
  assert.equal(waterCount(again.state, WED), 0);
  assert.equal(again.state.days[MON].checks['task:s-teeth'], true);
  assert.equal(totalXP(again.state), xp);
  assert.equal(again.state.gold, gold);
  assert.deepEqual(again.state.xpLog, log);
});

test('an old backup without water restores', () => {
  const state = freshState(MON);
  toggleListed(state, MON, 's-shower', true);
  const xp = totalXP(state);
  const gold = state.gold;
  const log = JSON.parse(JSON.stringify(state.xpLog));
  const raw = exportBackup(state, '2026-12-07T12:00:00.000Z');
  assert.equal(raw.schema, 3);
  assert.equal(raw.data.days[MON].water, undefined);
  assert.equal(Object.prototype.hasOwnProperty.call(raw.data, 'water'), false);

  const again = importBackup(JSON.parse(JSON.stringify(raw)), { today: MON });
  assert.equal(again.mode, 'v3');
  assert.equal(again.state.schema, 3);
  assert.equal(again.state.app, 'home-base');
  assert.equal(again.state.days[MON].water, undefined);
  assert.equal(waterCount(again.state, MON), 0);
  assert.equal(again.state.days[MON].checks['task:s-shower'], true);
  assert.equal(totalXP(again.state), xp);
  assert.equal(again.state.gold, gold);
  assert.deepEqual(again.state.xpLog, log);

  const ui = readFileSync(new URL('../js/ui.js', import.meta.url), 'utf8');
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../css/app.css', import.meta.url), 'utf8');
  assert.match(ui, /home-base-v3/);
  assert.match(sw, /VERSION = '13'/);
  assert.match(sw, /water\.js/);
  assert.match(css, /\.glass \{[^}]*min-height: 52px/);
  assert.match(css, /\.glass \{[^}]*min-width: 44px/);
});
