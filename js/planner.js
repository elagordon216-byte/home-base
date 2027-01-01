// Menu surfaces, grocery checks, kitchen extras, trackers, and the Write / Witchy
// logs (D40, D41). Logs and lists pay no XP and no gold. New save fields are
// filled in by normalizePlanner so an older schema 3 backup still imports.

import { esc, panel, taskButton } from './html.js';
import { dateShift, fmtDate, isISO, weekStart, weekday } from './dates.js';
import { SABBAT_INFO, sabbatOn } from './moon.js';
import { priorityProject } from './labels.js';
import { ROOMS } from './rooms.js';
import { MENU_DATA } from './menu-data.js';
import {
  clearGrocery, fridayTreat, groceryChecked, groceryMonthKey, menuDay, menuStartOf, menuWeekNumber,
  mondayOfMenuWeek, monthlyGroceryItems, setMenuStart, THURSDAY_BAKES, thursdayBake, FRIDAY_TREATS,
  viewedMenuWeek, weeklyGroceryItems, weeksSinceStart, cycleIndex,
} from './menu.js';
import { sabbatDinnerHTML, sabbatGroceryHTML } from './sabbat-menus.js';
import {
  BIG_CLEANS, bigCleansForHome, bigCleansHidden, comingUpBigCleans, normalizeBigCleans,
  setMaintenanceLastDone, setMaintenanceNextDue,
} from './big-clean.js';

export const SABBAT_FOOD = {
  imbolc: 'Milk, bread, and hearth foods',
  ostara: 'Eggs, greens, and spring herbs',
  beltane: 'Honey, flowers, and berries',
  litha: 'Fresh herbs, fruits, and garden meals',
  lammas: 'Breads, grains, and harvest',
  mabon: 'Apples and root vegetables',
  samhain: 'Soups and roasted foods',
  yule: 'Spices, baking, and festive dishes',
};

export const SUNDAY_FLOW = [
  ['0:00', 'Look at this week’s menu and the fresh list.'],
  ['0:10', 'Start two proteins.'],
  ['0:40', 'Start two grains (rice, beans, or pasta).'],
  ['1:00', 'Roast 1–2 vegetable trays, unseasoned.'],
  ['1:20', 'Make one breakfast base (oats or a bake).'],
  ['1:40', 'Set aside baby-safe portions before seasoning. Soft / Marcus options stay mild.'],
  ['1:50', 'One dessert base, wash produce, portion meals, and label them by meal.'],
];

export const SUNDAY_PREP = [
  ['proteins', '2 proteins'],
  ['grains', '2 grains'],
  ['veg', '1–2 veg trays, roasted unseasoned'],
  ['breakfast', '1 breakfast base'],
  ['dessert', '1 dessert base'],
  ['wash', 'Wash produce'],
  ['portion', 'Portion meals and label them by meal'],
  ['baby', 'Baby-safe portions before seasoning'],
];

const PREP_TIPS = [
  'Store grains and proteins separately.',
  'Roast vegetables unseasoned.',
  'Label by meal.',
  'Freeze extras for emergency dinners.',
];

export const PREP_IDS = new Set(SUNDAY_PREP.map(([id]) => id));

export const FREEZER_IDEAS = [
  'Turkey chili',
  'Lentil soup',
  'Meatballs',
  'Cooked shredded chicken',
  'Vegetable soup',
  'Bean burrito filling',
];

export const DESSERTS = [
  { name: 'Greek yogurt chocolate pudding', blurb: 'Week 1 Friday.', steps: ['Stir cocoa and a little sugar into yogurt until smooth.', 'Chill if you have time. It is ready either way.'] },
  { name: 'Frozen chocolate banana bites', blurb: 'Week 2 Friday.', steps: ['Slice a banana.', 'Melt a few chocolate chips and dip or drizzle.', 'Freeze on a plate until firm.'] },
  { name: 'Black bean brownies', blurb: 'Week 3, baked with Thursday’s pasta.', steps: ['Mash one can of beans until smooth.', 'Mix in cocoa, a little sugar, one egg if you have it, and a few chocolate chips.', 'Bake in a small pan until the middle is set.'] },
  { name: 'No-bake oat fudge squares', blurb: 'Week 4, so the oven can stay on the skillet.', steps: ['Warm peanut butter with cocoa and a little sugar.', 'Stir in oats and a few chocolate chips.', 'Press into a pan and chill.'] },
  { name: 'Sweet potato brownie bites', blurb: 'If a sweet potato is left.', steps: ['Mash cooked sweet potato.', 'Stir in cocoa, a spoon of sugar, and a few chips.', 'Chill, or bake in small mounds until set.'] },
  { name: 'Stovetop hot cocoa', blurb: 'A cup, not a project.', steps: ['Warm milk.', 'Whisk in cocoa and a little sugar.', 'Stop when it tastes right.'] },
  { name: 'Peanut butter cocoa oats', blurb: 'Uses the breakfast oats.', steps: ['Stir oats with milk or yogurt, peanut butter, and cocoa.', 'Sweeten lightly. Eat warm or cold.'] },
  { name: 'Chocolate banana soft-serve', blurb: 'No ice cream maker.', steps: ['Freeze banana slices.', 'Blend with cocoa and a splash of milk until thick.', 'Eat it right away.'] },
  { name: 'Cocoa yogurt bark', blurb: 'A pan in the freezer.', steps: ['Spread yogurt mixed with cocoa on a lined pan.', 'Add banana slices if you want them.', 'Freeze, then break into pieces.'] },
  { name: 'Chocolate rice pudding', blurb: 'Uses leftover rice.', steps: ['Warm leftover rice with milk.', 'Stir in cocoa and a little sugar until thick.', 'Serve warm.'] },
  { name: 'Banana-cocoa oat muffins', blurb: 'The Thursday muffin, with cocoa.', steps: ['Mash banana with an egg, oats, and cocoa.', 'Spoon into a tin and bake until set.', 'Freeze extras.'] },
  { name: 'Peanut butter chocolate chip bites', blurb: 'No oven.', steps: ['Mix oats, peanut butter, and a few chocolate chips.', 'Add a spoon of milk if it is crumbly.', 'Roll into bites and chill.'] },
];

export const SWAPS = {
  Breakfast: ['Overnight oats', 'Egg sandwich, eggs and toast, or an egg burrito', 'Yogurt parfait', 'Banana-oat pancakes or baked oatmeal', 'Cottage cheese or yogurt and fruit', 'Breakfast burritos', 'Apple-cinnamon or banana oatmeal'],
  Lunch: ['Bean-and-cheese quesadilla, fruit, and yogurt', 'Leftovers, deconstructed, with fruit', 'Grilled cheese and fruit', 'Soup and bread'],
  Snacks: ['Fruit and yogurt', 'Cheese and bread', 'A quesadilla or leftover rice', 'A banana-oat muffin, if Thursday baking happened'],
};

export const REVISION_ITEMS = [
  ['structural', 'Structural edits'],
  ['character', 'Character consistency'],
  ['pacing', 'Plot pacing'],
  ['dialogue', 'Dialogue clarity'],
  ['line', 'Grammar / line edits'],
  ['proof', 'Final proofread'],
];

const RITUALS = ['Light a candle', 'Pull a story card', 'A 20-minute sprint', 'A story-idea journal'];
const STORY_SPREAD = [
  ['Protagonist energy', 'Who are they at the start of this scene?'],
  ['Conflict', 'What pushes back?'],
  ['Hidden obstacle', 'What don’t they see yet?'],
  ['Transformation', 'What changes if they get through it?'],
];
const WORLDBUILDING = ['Myth of origin', 'Cultural holiday', 'Sacred location', 'Traditional meal'];

export const BUDGET_CATEGORIES = [
  ['groceries', 'Groceries'],
  ['utilities', 'Utilities'],
  ['home', 'Home supplies'],
  ['transportation', 'Transportation'],
  ['subscriptions', 'Subscriptions'],
];

const CRAFT_TYPES = ['crochet', 'knitting', 'sewing', 'seasonal', 'holiday'];
const TINY_RESET = ['Beds made', 'Dining table cleared', 'Bathroom sink wiped', 'Desk cleared', 'Car trash'];

const CADENCE_LABEL = {
  monthly: 'Monthly',
  quarterly: 'Quarterly',
  'semi-annual': 'Semi-annual',
  annual: 'Annual',
};

function nid(prefix) {
  return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
}

function cleanList(raw, map) {
  if (!Array.isArray(raw)) return [];
  return raw.map(map).filter(Boolean);
}

function cleanFreezer(raw) {
  if (!raw || raw.id == null) return null;
  return {
    id: String(raw.id),
    meal: String(raw.meal || ''),
    frozen: isISO(raw.frozen) ? raw.frozen : null,
    servings: String(raw.servings ?? ''),
    useBy: isISO(raw.useBy) ? raw.useBy : null,
    used: !!raw.used,
    note: String(raw.note || ''),
  };
}

function cleanCraft(raw) {
  if (!raw || raw.id == null) return null;
  const type = CRAFT_TYPES.includes(raw.type) ? raw.type : 'seasonal';
  return {
    id: String(raw.id),
    name: String(raw.name || ''),
    type,
    materials: String(raw.materials || ''),
    start: isISO(raw.start) ? raw.start : null,
    finish: isISO(raw.finish) ? raw.finish : null,
    notes: String(raw.notes || ''),
  };
}

function cleanNoteRow(raw, kinds) {
  if (!raw || raw.id == null) return null;
  const kind = kinds.includes(raw.kind) ? raw.kind : kinds[0];
  return {
    id: String(raw.id),
    date: isISO(raw.date) ? raw.date : null,
    kind,
    text: String(raw.text || ''),
  };
}

function cleanGarden(raw) {
  const g = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  return {
    plans: cleanList(g.plans, row => cleanNoteRow(row, ['plan'])),
    observations: cleanList(g.observations, row => cleanNoteRow(row, ['observation'])),
    seeds: cleanList(g.seeds, row => cleanNoteRow(row, ['seed', 'harvest'])),
  };
}

function cleanSprint(raw) {
  if (!raw || raw.id == null) return null;
  const minutes = Math.floor(Number(raw.minutes));
  const words = Math.floor(Number(raw.words));
  return {
    id: String(raw.id),
    date: isISO(raw.date) ? raw.date : null,
    projectId: String(raw.projectId || ''),
    minutes: Number.isFinite(minutes) && minutes > 0 ? minutes : 0,
    words: Number.isFinite(words) && words > 0 ? words : 0,
    note: String(raw.note || ''),
  };
}

function cleanRitual(raw) {
  if (!raw || raw.id == null) return null;
  return {
    id: String(raw.id),
    date: isISO(raw.date) ? raw.date : null,
    mood: String(raw.mood || ''),
    note: String(raw.note || ''),
  };
}

function cleanRevision(raw) {
  const out = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const [projectId, bag] of Object.entries(raw)) {
    if (!bag || typeof bag !== 'object') continue;
    const next = {};
    for (const [id] of REVISION_ITEMS) if (bag[id]) next[id] = true;
    if (Object.keys(next).length) out[projectId] = next;
  }
  return out;
}

function cleanSabbatGroceries(raw) {
  const out = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const [bucket, slot] of Object.entries(raw)) {
    if (!/^(yule|imbolc|ostara|beltane|litha|lammas|mabon|samhain):\d{4}-\d{2}-\d{2}$/.test(bucket)) continue;
    if (!slot || typeof slot !== 'object' || Array.isArray(slot)) continue;
    const next = {};
    for (const [id, on] of Object.entries(slot)) {
      if (on && id) next[String(id)] = true;
    }
    if (Object.keys(next).length) out[bucket] = next;
  }
  return out;
}

function cleanBudget(raw) {
  const out = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const [month, cats] of Object.entries(raw)) {
    if (!/^\d{4}-\d{2}$/.test(month) || !cats || typeof cats !== 'object') continue;
    const slot = {};
    for (const [id, row] of Object.entries(cats)) {
      if (!row || typeof row !== 'object') continue;
      slot[id] = { budget: String(row.budget ?? ''), actual: String(row.actual ?? '') };
    }
    out[month] = slot;
  }
  return out;
}

export function normalizePlanner(state, today) {
  if (!isISO(state.menuStart)) state.menuStart = '2026-11-30';
  if (!state.groceries || typeof state.groceries !== 'object' || Array.isArray(state.groceries)) state.groceries = {};
  if (!state.groceries.monthly || typeof state.groceries.monthly !== 'object' || Array.isArray(state.groceries.monthly)) state.groceries.monthly = {};
  if (!state.groceries.weekly || typeof state.groceries.weekly !== 'object' || Array.isArray(state.groceries.weekly)) state.groceries.weekly = {};
  state.groceries.sabbat = cleanSabbatGroceries(state.groceries.sabbat);
  normalizeBigCleans(state, today);
  state.freezer = cleanList(state.freezer, cleanFreezer);
  state.craftProjects = cleanList(state.craftProjects, cleanCraft);
  state.garden = cleanGarden(state.garden);
  state.sprints = cleanList(state.sprints, cleanSprint);
  state.ritualLog = cleanList(state.ritualLog, cleanRitual);
  state.revision = cleanRevision(state.revision);
  state.budget = cleanBudget(state.budget);
}

export function inProgressCrafts(state) {
  return (state.craftProjects || []).filter(p => p.name && !p.finish);
}

export function duePhrase(rec, today) {
  if (rec?.nextDue && rec.nextDue > today) return 'Next look: ' + fmtDate(rec.nextDue, { weekday: false });
  return 'Ready when you are';
}

export function weeklyWords(state, project, iso) {
  const start = weekStart(iso);
  const end = dateShift(start, 6);
  const rows = (state.sprints || []).filter(s => s.projectId === project.id && s.date >= start && s.date <= end);
  const added = rows.reduce((sum, row) => sum + (Number(row.words) || 0), 0);
  const count = Number(project.wordCount);
  const has = project.wordCount !== '' && project.wordCount != null && Number.isFinite(count);
  return { added, sessions: rows.length, end: has ? count : null, start: has ? Math.max(0, count - added) : null };
}

export function toggleRevision(state, projectId, itemId) {
  if (!projectId || !REVISION_ITEMS.some(([id]) => id === itemId)) return { xp: 0, gold: 0 };
  if (!state.revision || typeof state.revision !== 'object') state.revision = {};
  const bag = state.revision[projectId] || (state.revision[projectId] = {});
  if (bag[itemId]) delete bag[itemId];
  else bag[itemId] = true;
  return { xp: 0, gold: 0 };
}

export function toggleFreezerUsed(state, id) {
  const row = (state.freezer || []).find(r => r.id === id);
  if (!row) return { xp: 0, gold: 0 };
  row.used = !row.used;
  return { xp: 0, gold: 0 };
}

function money(value) {
  const n = Number(String(value ?? '').replace(/[^0-9.-]/g, ''));
  return Number.isFinite(n) ? n : 0;
}

function moneyText(n) {
  const rounded = Math.round(n * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2);
}

function open(state, id) {
  return !state.ui?.collapsed?.[id];
}

function field(id) {
  const el = typeof document !== 'undefined' ? document.getElementById(id) : null;
  return el ? String(el.value || '') : '';
}

export function sabbatFoodHTML(key) {
  const line = SABBAT_FOOD[key];
  if (!line) return '';
  const name = SABBAT_INFO[key]?.name || key;
  return `<p class="quiet-note" data-sabbat-food="${esc(key)}"><strong>${esc(name)} kitchen.</strong> ${esc(line)}. On the festival dates this also sits with Kitchen and witchy. It doesn’t replace the sabbat tasks.</p>`;
}

function kitchenRotationHTML(date, start) {
  const wd = weekday(date);
  if (wd === 4) {
    return `<p class="task rotation-line" data-rotation="bake"><span class="t">This week’s bake: ${esc(thursdayBake(date, start))}</span></p>`;
  }
  if (wd === 5) {
    return `<p class="task rotation-line" data-rotation="treat"><span class="t">This week’s treat: ${esc(fridayTreat(date, start))} (kiddo can help)</span></p>`;
  }
  return '';
}

export function homeMenuHTML(state, date) {
  const start = menuStartOf(state);
  const rotation = kitchenRotationHTML(date, start);
  const { week, day } = menuDay(date, start);
  if (!day) return rotation;
  const meals = [
    ['breakfast', 'Breakfast', day.breakfast, ''],
    ['lunch', 'Lunch', day.lunch, ''],
    ['dinner', 'Dinner', day.dinner, day.kidPlate ? 'Kid plate: ' + day.kidPlate : ''],
  ];
  const dinnerNote = sabbatDinnerHTML(date);
  const buttons = meals.map(([id, label, text, sub]) => {
    const button = taskButton({
      kind: 'menu',
      id,
      label: label + ': ' + text,
      sub,
      xp: '',
      done: !!state.days?.[date]?.checks?.['menu:' + id],
      date,
    });
    return id === 'dinner' ? button + dinnerNote : button;
  }).join('');
  let prep = '';
  if (weekday(date) === 0) {
    const checks = state.days?.[date]?.checks || {};
    prep = `<h3>Sunday prep</h3>
      <p class="muted">About two hours, if you want it. The “Meal Prep” line above stays as it is. These checks pay nothing.</p>
      <div class="tasks">${SUNDAY_PREP.map(([id, label]) => taskButton({
        kind: 'prep', id, label, sub: 'Optional.', xp: '', done: !!checks['prep:' + id], date,
      })).join('')}</div>
      <ul class="muted">${PREP_TIPS.map(tip => `<li>${esc(tip)}</li>`).join('')}</ul>`;
  }
  const festival = sabbatOn(date);
  const sabbat = festival ? sabbatFoodHTML(festival.key) : '';
  let craft = '';
  if (weekday(date) === 4) {
    const names = inProgressCrafts(state).map(p => p.name);
    if (names.length) craft = `<p class="muted" data-craft-mention="1">In progress: ${names.map(esc).join(', ')}</p>`;
  }
  return `<p class="muted" data-menu-week="${week}">Week ${week} menu. A check is only for today. It pays no XP and no gold.</p>
    <div class="tasks" data-menu="today">${rotation}${buttons}</div>
    ${prep}${sabbat}${craft}`;
}

function rotationListHTML(kind, title, items, at, note) {
  const rows = items.map((name, i) => {
    const on = i === at;
    return `<li${on ? ' class="on" aria-current="true"' : ''}>${esc(name)}</li>`;
  }).join('');
  return `<div data-rotation-list="${kind}"><h3>${esc(title)}</h3>${note ? `<p class="muted">${esc(note)}</p>` : ''}<ol>${rows}</ol></div>`;
}

function rotationPlanHTML(today, start) {
  const n = weeksSinceStart(today, start);
  return `<div class="rotations" data-rotations="week">
    <p class="muted">These follow the menu’s start Monday. Not a checklist, and they pay nothing.</p>
    ${rotationListHTML('bake', 'Thursday bake', THURSDAY_BAKES, cycleIndex(n, THURSDAY_BAKES.length), '')}
    ${rotationListHTML('treat', 'Friday treat', FRIDAY_TREATS, cycleIndex(n, FRIDAY_TREATS.length), 'Your 4-year-old can help.')}
  </div>`;
}

function placeLabel(item) {
  if (item.house) return 'Whole house';
  const names = (item.rooms || []).map(id => ROOMS.find(r => r.id === id)?.name).filter(Boolean);
  return names.join(' and ');
}

function bigCleanTodayButtons(state, date, rows) {
  return rows.map(({ item, overflow }) => taskButton({
    kind: 'big',
    id: item.id,
    label: 'Big clean: ' + item.label,
    sub: (overflow ? 'Still open this week. ' : '') + (placeLabel(item) ? placeLabel(item) + '. ' : '') + 'Optional. Ready when you are. 2 XP and 1 gold. The room level stays put.',
    xp: '2 XP',
    done: state.bigCleans?.[item.id]?.paidOn === date,
    date,
  })).join('');
}

function comingUpRowsHTML(rows) {
  return rows.map(({ item, showOn }) => {
    const where = item.house ? 'Whole house' : (placeLabel(item) || 'Whole house');
    const cadence = CADENCE_LABEL[item.cadence] || item.cadence;
    return `<div class="card" data-big-coming="${esc(item.id)}"><strong>${esc(item.label)}</strong><small>${esc(where)} · ${esc(cadence)} · ${esc(fmtDate(showOn))}</small></div>`;
  }).join('');
}

/**
 * Home card: today’s Big cleans from every room, then the next few coming up.
 * Always shown when there is anything to list, including on a resting day.
 */
export function homeBigCleansCardHTML(state, date) {
  const hidden = bigCleansHidden(state, date);
  const todayRows = hidden ? [] : bigCleansForHome(state, date);
  const coming = comingUpBigCleans(state, date, 5);
  if (!todayRows.length && !coming.length && !hidden) return '';
  let todayBody;
  if (hidden) {
    todayBody = '<p class="muted">Big cleans are resting today.</p>';
  } else if (!todayRows.length) {
    todayBody = '<p class="muted">No big clean today. Here’s what’s coming.</p>';
  } else {
    todayBody = `<div class="tasks" data-big-cleans="home">${bigCleanTodayButtons(state, date, todayRows)}</div>`;
  }
  const comingBody = coming.length
    ? `<h3>Coming up</h3><div class="tasks" data-big-coming-up="home">${comingUpRowsHTML(coming)}</div>`
    : '';
  return `<section class="panel" data-big-cleans-card="home">
    <div class="head"><h2>Big cleans</h2><span class="pill">Optional</span></div>
    <p class="muted">Today’s extras from every room, plus what’s next. Checking one pays 2 XP and 1 gold. The room level stays put.</p>
    <h3>Today</h3>
    ${todayBody}
    ${comingBody}
  </section>`;
}

function groceryButtons(state, period, bucket, items) {
  return items.map(item => taskButton({
    kind: 'grocery',
    id: item.id,
    label: item.name,
    sub: item.qty,
    xp: '',
    done: groceryChecked(state, period, bucket, item.id),
    extra: ` data-period="${period}" data-bucket="${esc(bucket)}"`,
  })).join('');
}

function menuPlanHTML(state, today) {
  const start = menuStartOf(state);
  const viewed = viewedMenuWeek(state, today);
  const todayWeek = menuWeekNumber(today, start);
  const block = MENU_DATA.weeks.find(w => w.week === viewed) || MENU_DATA.weeks[0];
  const monday = mondayOfMenuWeek(today, start, viewed);
  const sunday = dateShift(monday, 6);
  const prepChecks = state.days?.[sunday]?.checks || {};
  const days = block.days.map(day => {
    const sundayBit = day.weekday === 'Sun' ? `<h3>Sunday prep · about 2 hours</h3>
      <p class="muted">Shown with this Sunday (${esc(fmtDate(sunday))}). Checks pay nothing. The everyday “Meal Prep” line is unchanged.</p>
      <ol class="muted">${SUNDAY_FLOW.map(([at, text]) => `<li><strong>${esc(at)}</strong> ${esc(text)}</li>`).join('')}</ol>
      <div class="tasks">${SUNDAY_PREP.map(([id, label]) => taskButton({
        kind: 'prep', id, label, sub: 'Optional.', xp: '', done: !!prepChecks['prep:' + id], date: sunday,
      })).join('')}</div>
      <ul class="muted">${PREP_TIPS.map(tip => `<li>${esc(tip)}</li>`).join('')}</ul>` : '';
    return `<div class="card menu-day"><h3>${esc(day.weekday)}</h3>
      <p><strong>Breakfast.</strong> ${esc(day.breakfast)}</p>
      <p><strong>Lunch.</strong> ${esc(day.lunch)}</p>
      <p><strong>Dinner.</strong> ${esc(day.dinner)}</p>
      <p class="muted"><strong>Kid plate.</strong> ${esc(day.kidPlate)}</p>
      <p class="muted">${esc(day.notes)}</p>
      ${sundayBit}
    </div>`;
  }).join('');
  const picker = [1, 2, 3, 4].map(n => `<button type="button" class="${n === viewed ? 'on' : ''}" data-act="menu-week" data-week="${n}">Week ${n}${n === todayWeek ? ' · today' : ''}</button>`).join('');
  const festival = sabbatOn(today);
  return `<section class="panel" data-plan="menu">
    <div class="head"><h2>Menu</h2><span class="pill">Week ${viewed}</span></div>
    <p class="muted">Four weeks, then it repeats. A skipped week keeps counting from the start Monday.</p>
    <label class="field">Week 1 starts Monday<input id="menuStart" data-bind="menu-start" type="date" value="${esc(start)}"></label>
    <div class="seg days">${picker}</div>
    ${rotationPlanHTML(today, start)}
    ${festival ? sabbatFoodHTML(festival.key) : ''}
    <div class="tasks" style="margin-top:10px">${days}</div>
  </section>`;
}

function groceryHTML(state, today) {
  const start = menuStartOf(state);
  const viewed = viewedMenuWeek(state, today);
  const month = groceryMonthKey(today);
  const weekKey = mondayOfMenuWeek(today, start, viewed);
  const monthly = monthlyGroceryItems();
  let last = '';
  const monthlyRows = monthly.map(item => {
    const head = item.section !== last ? `<h3>${esc(item.section)}</h3>` : '';
    last = item.section;
    return head + groceryButtons(state, 'monthly', month, [item]);
  }).join('');
  last = '';
  const weekly = weeklyGroceryItems(viewed);
  const weeklyRows = weekly.map(item => {
    const head = item.section !== last ? `<h3>${esc(item.section)}</h3>` : '';
    last = item.section;
    return head + groceryButtons(state, 'weekly', weekKey, [item]);
  }).join('');
  return `<section class="panel" data-plan="groceries">
    <div class="head"><h2>Groceries</h2><span class="pill">No XP</span></div>
    <p class="muted">Checks are saved. A new calendar month starts the pantry list over. A new menu week starts that week’s fresh list over. Clearing is just a reset.</p>
    <div class="head"><h3>Monthly pantry · ${esc(month)}</h3></div>
    <button type="button" class="secondary small" data-act="clear-grocery" data-period="monthly" data-bucket="${esc(month)}">Clear list</button>
    <div class="tasks">${monthlyRows}</div>
    <div class="head" style="margin-top:12px"><h3>Week ${viewed} fresh list</h3></div>
    <button type="button" class="secondary small" data-act="clear-grocery" data-period="weekly" data-bucket="${esc(weekKey)}">Clear list</button>
    <div class="tasks">${weeklyRows}</div>
    ${sabbatGroceryHTML(state, today)}
  </section>`;
}

function freezerHTML(state) {
  const rows = (state.freezer || []).map(row => `<div class="card" data-freezer="${esc(row.id)}">
    <label class="field">Meal<input data-bind="freezer" data-id="${esc(row.id)}" data-field="meal" type="text" value="${esc(row.meal)}"></label>
    <div class="grid2">
      <label class="field">Frozen<input data-bind="freezer-date" data-id="${esc(row.id)}" data-field="frozen" type="date" value="${esc(row.frozen || '')}"></label>
      <label class="field">Use by<input data-bind="freezer-date" data-id="${esc(row.id)}" data-field="useBy" type="date" value="${esc(row.useBy || '')}"></label>
    </div>
    <label class="field">Servings<input data-bind="freezer" data-id="${esc(row.id)}" data-field="servings" type="text" value="${esc(row.servings)}"></label>
    ${taskButton({ kind: 'freezer', id: row.id, label: row.used ? 'Used' : 'Still in the freezer', sub: 'A note for you. No XP.', xp: '', done: row.used })}
    <button type="button" class="secondary small" data-act="remove-freezer" data-id="${esc(row.id)}">Remove</button>
  </div>`).join('') || '<p class="muted">Nothing logged yet.</p>';
  const ideas = FREEZER_IDEAS.map(name => `<option value="${esc(name)}">${esc(name)}</option>`).join('');
  return panel('Freezer', `<p class="muted">Meal, date frozen, servings, use by, and whether it’s been used. Logging pays nothing.</p>
    <div class="tasks">${rows}</div>
    <label class="field">Meal<input id="freezerMeal" type="text" placeholder="Turkey chili"></label>
    <label class="field">Or pick a usual one<select id="freezerIdea"><option value="">Choose one</option>${ideas}</select></label>
    <div class="grid2">
      <label class="field">Frozen<input id="freezerDate" type="date"></label>
      <label class="field">Servings<input id="freezerServings" type="text"></label>
    </div>
    <label class="field">Use by<input id="freezerUse" type="date"></label>
    <button type="button" data-act="add-freezer">Add to the freezer</button>`, { id: 'freezer', open: open(state, 'freezer') });
}

function dessertHTML(state) {
  const cards = DESSERTS.map(item => `<details class="card"><summary><strong>${esc(item.name)}</strong></summary>
    <p class="muted">${esc(item.blurb)} A Friday swap, not an extra bake.</p>
    <ol>${item.steps.map(step => `<li>${esc(step)}</li>`).join('')}</ol>
  </details>`).join('');
  return panel('Chocolate desserts', `<p class="muted">Twelve swaps for Friday treat night. The menu already uses a few of them. The rest are optional. Nothing here pays XP or gold.</p>${cards}`, { id: 'desserts', open: open(state, 'desserts') });
}

function swapHTML(state) {
  const blocks = Object.entries(SWAPS).map(([title, items]) => `<h3>${esc(title)}</h3><div class="tasks">${items.map(item => `<div class="card">${esc(item)}</div>`).join('')}</div>`).join('');
  return panel('Meal swaps', `<p class="muted">For a day you don’t want the printed line. Same foods, just a different pick.</p>${blocks}
    <p class="quiet-note">Caffeine, quietly: up to about 400 mg a day for adults, about 95 mg in 8 oz of brewed coffee, and easier on sleep if the last cup is 6–8 hours before bed.</p>`, { id: 'swaps', open: open(state, 'swaps') });
}

function bigPlanHTML(state, today) {
  const groups = ['monthly', 'quarterly', 'semi-annual', 'annual'].map(cadence => {
    const items = BIG_CLEANS.filter(item => item.cadence === cadence);
    const rows = items.map(item => {
      const rec = state.bigCleans?.[item.id] || {};
      const where = item.planOnly ? 'Plan list only · Wednesday' : (item.house ? 'Thursday · whole house' : 'Focus day');
      return taskButton({
        kind: 'big',
        id: item.id,
        label: item.label,
        sub: `${CADENCE_LABEL[cadence]} · ${where} · ${duePhrase(rec, today)} · 2 XP and 1 gold if you check it. The room level stays put.`,
        xp: '2 XP',
        done: rec.paidOn === (state.date || today),
        date: state.date || today,
      });
    }).join('');
    return `<h3>${CADENCE_LABEL[cadence]}</h3><div class="tasks">${rows}</div>`;
  }).join('');
  return panel('Big cleans', `<p class="muted">Optional. A missed one stays ready when you are. Monthly refresh: pick one extra corner, not a whole-house deep clean. Den and office stay on this list.</p>${groups}`, { id: 'big-plan', pill: 'Optional', open: open(state, 'big-plan') });
}

function maintenanceHTML(state, today) {
  const rows = (state.maintenance || []).map(row => `<div class="card" data-maint="${esc(row.id)}">
    <strong>${esc(row.name)}</strong>
    <p class="muted">${esc(duePhrase(row, today))}</p>
    <div class="grid2">
      <label class="field">Last done<input data-bind="maint-last" data-id="${esc(row.id)}" type="date" value="${esc(row.lastDone || '')}"></label>
      <label class="field">Next look<input data-bind="maint-next" data-id="${esc(row.id)}" type="date" value="${esc(row.nextDue || '')}"></label>
    </div>
    <label class="field">Notes<input data-bind="maint-notes" data-id="${esc(row.id)}" type="text" value="${esc(row.notes || '')}"></label>
    ${row.builtIn ? '' : `<button type="button" class="secondary small" data-act="remove-maint" data-id="${esc(row.id)}">Remove</button>`}
  </div>`).join('');
  return panel('Home maintenance', `<p class="muted">Last done and the next look. A date is just a date. Logging here pays nothing. A linked Big clean updates this, and a date you set here updates that Big clean.</p>
    <div class="tasks">${rows}</div>
    <div class="row"><input id="maintName" type="text" placeholder="Add a row"><button type="button" class="small" data-act="add-maint">Add</button></div>`, { id: 'maintenance', open: open(state, 'maintenance') });
}

function budgetHTML(state, today) {
  const month = /^\d{4}-\d{2}$/.test(state.ui?.budgetMonth || '') ? state.ui.budgetMonth : groceryMonthKey(today);
  const saved = state.budget?.[month] || {};
  let budgetSum = 0;
  let actualSum = 0;
  const rows = BUDGET_CATEGORIES.map(([id, label]) => {
    const row = saved[id] || { budget: '', actual: '' };
    budgetSum += money(row.budget);
    actualSum += money(row.actual);
    return `<div class="card"><strong>${esc(label)}</strong>
      <label class="field">Budget<input data-bind="budget" data-month="${esc(month)}" data-cat="${esc(id)}" data-field="budget" type="text" inputmode="decimal" value="${esc(row.budget)}"></label>
      <label class="field">Actual<input data-bind="budget" data-month="${esc(month)}" data-cat="${esc(id)}" data-field="actual" type="text" inputmode="decimal" value="${esc(row.actual)}"></label>
    </div>`;
  }).join('');
  return panel('Budget', `<p class="muted">Your numbers, starting blank. A month at a time. The totals are just totals.</p>
    <label class="field">Month<input id="budgetMonth" data-bind="budget-month" type="month" value="${esc(month)}"></label>
    <div class="tasks">${rows}</div>
    <div class="stats">
      <div class="stat"><span>Budget</span><strong>${moneyText(budgetSum)}</strong></div>
      <div class="stat"><span>Actual</span><strong>${moneyText(actualSum)}</strong></div>
      <div class="stat"><span>Left</span><strong>${moneyText(budgetSum - actualSum)}</strong></div>
    </div>`, { id: 'budget', open: open(state, 'budget') });
}

function tinyHTML(state) {
  const items = TINY_RESET.map(item => `<div class="card">${esc(item)}</div>`).join('');
  return panel('Tiny reset', `<p class="muted">A reminder, not a new checklist. The everyday tasks already cover the daily reset.</p><div class="tasks">${items}</div>`, { id: 'tiny-reset', open: open(state, 'tiny-reset') });
}

export function planExtrasHTML(state, today) {
  return [
    menuPlanHTML(state, today),
    groceryHTML(state, today),
    freezerHTML(state),
    dessertHTML(state),
    swapHTML(state),
    bigPlanHTML(state, today),
    maintenanceHTML(state, today),
    budgetHTML(state, today),
    tinyHTML(state),
  ].join('');
}

function gardenColumn(title, rows) {
  const body = rows.length
    ? rows.map(row => `<div class="card"><strong>${esc(row.date ? fmtDate(row.date) : title)}</strong><small>${esc(row.kind === 'harvest' ? 'Harvest · ' : row.kind === 'seed' ? 'Seed · ' : '')}${esc(row.text)}</small></div>`).join('')
    : '<p class="muted">Nothing here yet.</p>';
  return `<h3>${esc(title)}</h3><div class="tasks">${body}</div>`;
}

export function craftHTML(state, today) {
  const projects = (state.craftProjects || []).map(p => `<div class="card" data-craft-row="${esc(p.id)}">
    <strong>${esc(p.name || 'Untitled')}</strong>
    <small>${esc(p.type)}${p.materials ? ' · ' + esc(p.materials) : ''}${p.start ? ' · started ' + esc(fmtDate(p.start)) : ''}${p.finish ? ' · finished ' + esc(fmtDate(p.finish)) : ' · in progress'}</small>
    ${p.notes ? `<small>${esc(p.notes)}</small>` : ''}
    <button type="button" class="secondary small" data-act="remove-craft" data-id="${esc(p.id)}">Remove</button>
  </div>`).join('') || '<p class="muted">No projects yet. A name is enough to start.</p>';
  const types = CRAFT_TYPES.map(t => `<option value="${t}">${t}</option>`).join('');
  const garden = state.garden || { plans: [], observations: [], seeds: [] };
  return `<p class="muted">Craft projects and the garden. These are diaries. They pay no XP and no gold. On Thursday, an in-progress project is named on Home.</p>
    <h3>Craft project log</h3>
    <div class="tasks" data-craft="log">${projects}</div>
    <label class="field">Name<input id="craftName" type="text"></label>
    <label class="field">Type<select id="craftType">${types}</select></label>
    <label class="field">Materials<input id="craftMaterials" type="text"></label>
    <div class="grid2">
      <label class="field">Start<input id="craftStart" type="date" value="${esc(today)}"></label>
      <label class="field">Finish<input id="craftFinish" type="date"></label>
    </div>
    <label class="field">Notes<input id="craftNotes" type="text"></label>
    <button type="button" data-act="add-craft">Add project</button>
    <h3>Garden</h3>
    <div data-garden="log">
      ${gardenColumn('Planting plans', garden.plans || [])}
      ${gardenColumn('Observations', garden.observations || [])}
      ${gardenColumn('Seeds and harvest', garden.seeds || [])}
    </div>
    <label class="field">What<select id="gardenKind"><option value="plan">Planting plan</option><option value="observation">Observation</option><option value="seed">Seed</option><option value="harvest">Harvest</option></select></label>
    <label class="field">Note<input id="gardenText" type="text"></label>
    <button type="button" data-act="add-garden">Add to the garden log</button>`;
}

export function writeExtrasHTML(state, today) {
  const date = state.date || today;
  const projects = state.authorProjects || [];
  const options = projects.map(p => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('');
  const mins = Math.floor(((state.days?.[date]?.focusMs) || 0) / 60000);
  const logged = (state.sprints || []).slice().reverse().slice(0, 12).map(row => {
    const project = projects.find(p => p.id === row.projectId);
    return `<div class="card"><strong>${esc(project?.name || 'Project')} · ${esc(row.date ? fmtDate(row.date) : '')}</strong><small>${row.minutes || 0} min · ${row.words || 0} words${row.note ? ' · ' + esc(row.note) : ''}</small></div>`;
  }).join('') || '<p class="muted">No sessions logged yet.</p>';
  const sprint = panel('Sprint log', `<p class="muted">Date, project, minutes, words, and a note. Minutes start from the author timer when it has any today. The timer still pays the XP. This log pays nothing.</p>
    <div class="tasks" data-write="sprint">${logged}</div>
    <label class="field">Date<input id="sprintDate" type="date" value="${esc(date)}"></label>
    <label class="field">Project<select id="sprintProject">${options}</select></label>
    <div class="grid2">
      <label class="field">Minutes<input id="sprintMinutes" type="number" min="0" value="${mins || ''}"></label>
      <label class="field">Words<input id="sprintWords" type="number" min="0" value=""></label>
    </div>
    <label class="field">Note<input id="sprintNote" type="text"></label>
    <button type="button" data-act="add-sprint">Log today’s session</button>`, { id: 'sprints', open: open(state, 'sprints') });
  const cards = projects.filter(p => p.stage !== 'Complete').map(p => {
    const week = weeklyWords(state, p, date);
    const ends = week.end == null ? '' : `<small>Start ${week.start} · end ${week.end}</small>`;
    return `<div class="card" data-words="${esc(p.id)}"><strong>${esc(p.name)}</strong><small>${week.added} words in the sprint log this week · ${week.sessions} session${week.sessions === 1 ? '' : 's'}</small>${ends}</div>`;
  }).join('') || '<p class="muted">Add a project and the week card will use its sprint log.</p>';
  const words = panel('Weekly words', `<p class="muted">Computed from the sprint log, so you don’t type the same number twice. If the project has a word count, start and end use that count minus this week’s logged words.</p><div class="tasks" data-write="words">${cards}</div>`, { id: 'words', open: open(state, 'words') });
  const priority = priorityProject(state);
  let revision = '';
  if (priority && priority.stage === 'Revision') {
    const bag = state.revision?.[priority.id] || {};
    const checks = REVISION_ITEMS.map(([id, label]) => taskButton({
      kind: 'revision',
      id,
      label,
      sub: 'Stays until you uncheck it. No XP.',
      xp: '',
      done: !!bag[id],
      extra: ` data-project="${esc(priority.id)}"`,
    })).join('');
    revision = panel('Revision checklist', `<p class="muted">${esc(priority.name)} is in Revision. These stay checked until you clear them.</p><div class="tasks" data-write="revision">${checks}</div>`, { id: 'revision', open: open(state, 'revision') });
  }
  const rituals = (state.ritualLog || []).slice().reverse().slice(0, 6).map(row => `<div class="card"><strong>${esc(row.mood || 'Ritual')}</strong><small>${esc(row.date ? fmtDate(row.date) : '')}${row.note ? ' · ' + esc(row.note) : ''}</small></div>`).join('');
  const sparks = panel('Sparks', `<p class="muted">Story tools. The daily Witchy card pull stays where it is. This spread is for the story. An optional line can hold a mood. It pays nothing.</p>
    <h3>Ritual ideas</h3>
    <div class="tasks">${RITUALS.map(item => `<div class="card">${esc(item)}</div>`).join('')}</div>
    <h3>4-card story spread</h3>
    <div class="tasks">${STORY_SPREAD.map(([name, prompt]) => `<div class="card"><strong>${esc(name)}</strong><small>${esc(prompt)}</small></div>`).join('')}</div>
    <h3>Worldbuilding prompts</h3>
    <div class="tasks">${WORLDBUILDING.map(item => `<div class="card">${esc(item)}</div>`).join('')}</div>
    <p class="muted">Worldbuilding, the canon bible, the timeline, and universe planners stay with the story bots.</p>
    <label class="field">Mood<input id="ritualMood" type="text" placeholder="Quiet, hopeful, stuck"></label>
    <label class="field">Note<input id="ritualNote" type="text"></label>
    <button type="button" data-act="add-ritual">Add a ritual line</button>
    <div class="tasks" style="margin-top:8px">${rituals}</div>`, { id: 'sparks', open: open(state, 'sparks') });
  return sprint + words + revision + sparks;
}

function blank(value) {
  return isISO(value) ? value : null;
}

export function plannerInput(state, el) {
  const bind = el.dataset.bind;
  if (bind === 'budget') {
    const month = el.dataset.month;
    const cat = el.dataset.cat;
    const fieldName = el.dataset.field;
    if (!/^\d{4}-\d{2}$/.test(month || '') || !cat || (fieldName !== 'budget' && fieldName !== 'actual')) return false;
    state.budget = state.budget || {};
    const slot = state.budget[month] || (state.budget[month] = {});
    const row = slot[cat] || (slot[cat] = { budget: '', actual: '' });
    row[fieldName] = el.value;
    return true;
  }
  if (bind === 'maint-notes') {
    const row = (state.maintenance || []).find(r => r.id === el.dataset.id);
    if (!row) return false;
    row.notes = el.value;
    return true;
  }
  if (bind === 'freezer') {
    const row = (state.freezer || []).find(r => r.id === el.dataset.id);
    const key = el.dataset.field;
    if (!row || !['meal', 'servings', 'note'].includes(key)) return false;
    row[key] = el.value;
    return true;
  }
  return false;
}

export function plannerChange(state, el) {
  const bind = el.dataset.bind;
  if (bind === 'budget' || bind === 'maint-notes' || bind === 'freezer') return true;
  if (bind === 'menu-start') {
    setMenuStart(state, el.value);
    return true;
  }
  if (bind === 'budget-month') {
    if (!state.ui) state.ui = {};
    state.ui.budgetMonth = el.value;
    return true;
  }
  if (bind === 'maint-last') {
    setMaintenanceLastDone(state, el.dataset.id, el.value);
    return true;
  }
  if (bind === 'maint-next') {
    setMaintenanceNextDue(state, el.dataset.id, el.value);
    return true;
  }
  if (bind === 'freezer-date') {
    const row = (state.freezer || []).find(r => r.id === el.dataset.id);
    const key = el.dataset.field;
    if (!row || !['frozen', 'useBy'].includes(key)) return false;
    row[key] = blank(el.value);
    return true;
  }
  return false;
}

export function plannerClick(state, act, el, date) {
  if (!state.ui) state.ui = {};
  if (act === 'menu-week') {
    const n = Number(el.dataset.week);
    if (n >= 1 && n <= 4) state.ui.menuWeek = n;
    return { draw: true };
  }
  if (act === 'clear-grocery') {
    clearGrocery(state, el.dataset.period, el.dataset.bucket);
    return { draw: true };
  }
  if (act === 'add-freezer') {
    const picked = field('freezerIdea');
    const meal = field('freezerMeal').trim() || picked;
    if (!meal) return { toast: 'Name the meal first.' };
    state.freezer = state.freezer || [];
    state.freezer.push({
      id: nid('f'),
      meal,
      frozen: blank(field('freezerDate')) || date,
      servings: field('freezerServings').trim(),
      useBy: blank(field('freezerUse')),
      used: false,
      note: '',
    });
    return { draw: true };
  }
  if (act === 'remove-freezer') {
    state.freezer = (state.freezer || []).filter(r => r.id !== el.dataset.id);
    return { draw: true };
  }
  if (act === 'add-craft') {
    const name = field('craftName').trim();
    if (!name) return { toast: 'Name the project first.' };
    const type = CRAFT_TYPES.includes(field('craftType')) ? field('craftType') : 'seasonal';
    state.craftProjects = state.craftProjects || [];
    state.craftProjects.push({
      id: nid('c'),
      name,
      type,
      materials: field('craftMaterials').trim(),
      start: blank(field('craftStart')),
      finish: blank(field('craftFinish')),
      notes: field('craftNotes').trim(),
    });
    return { draw: true };
  }
  if (act === 'remove-craft') {
    state.craftProjects = (state.craftProjects || []).filter(p => p.id !== el.dataset.id);
    return { draw: true };
  }
  if (act === 'add-garden') {
    const text = field('gardenText').trim();
    if (!text) return { toast: 'Add a short note first.' };
    const kind = field('gardenKind');
    state.garden = state.garden || { plans: [], observations: [], seeds: [] };
    const row = { id: nid('g'), date, kind, text };
    if (kind === 'observation') state.garden.observations.push({ ...row, kind: 'observation' });
    else if (kind === 'seed' || kind === 'harvest') state.garden.seeds.push(row);
    else state.garden.plans.push({ ...row, kind: 'plan' });
    return { draw: true };
  }
  if (act === 'add-sprint') {
    const projectId = field('sprintProject');
    const words = Math.max(0, Math.floor(Number(field('sprintWords')) || 0));
    const minutes = Math.max(0, Math.floor(Number(field('sprintMinutes')) || 0));
    if (!projectId) return { toast: 'Pick a project first.' };
    state.sprints = state.sprints || [];
    state.sprints.push({
      id: nid('s'),
      date: blank(field('sprintDate')) || date,
      projectId,
      minutes,
      words,
      note: field('sprintNote').trim(),
    });
    return { draw: true };
  }
  if (act === 'add-maint') {
    const name = field('maintName').trim();
    if (!name) return { toast: 'Name the row first.' };
    state.maintenance = state.maintenance || [];
    state.maintenance.push({
      id: nid('m'),
      name,
      lastDone: null,
      nextDue: null,
      notes: '',
      cadenceMonths: 1,
      builtIn: false,
    });
    return { draw: true };
  }
  if (act === 'remove-maint') {
    const row = (state.maintenance || []).find(r => r.id === el.dataset.id);
    if (!row || row.builtIn) return { draw: false };
    state.maintenance = state.maintenance.filter(r => r.id !== row.id);
    return { draw: true };
  }
  if (act === 'add-ritual') {
    const mood = field('ritualMood').trim();
    const note = field('ritualNote').trim();
    if (!mood && !note) return { toast: 'A mood or a note is enough.' };
    state.ritualLog = state.ritualLog || [];
    state.ritualLog.push({ id: nid('r'), date, mood, note });
    return { draw: true };
  }
  return null;
}
