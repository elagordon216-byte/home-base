// Weekday kitchen/food line and Witchy weekly rhythm (D39).
// These were never scored. A check is a note on that date: no XP, no Hearthgold.
// Tuesday stays bread, if practical. It is not the kitchen-and-floors cleaning focus.

export const RHYTHM_FOOD = 'rhythm:food';
export const RHYTHM_WITCH = 'rhythm:witch';

/** v2 Weekly Schedule Snapshot, Food. Weekday index matches Date.getDay (0 Sunday). */
export const FOOD_BY_WEEKDAY = {
  0: 'Light meal prep for the week',
  1: 'Batch cooking / prep components',
  2: 'Homemade bread, if practical',
  3: 'Simple fresh meal',
  4: 'Baking / homemade treat',
  5: 'Treat day and easy reset',
  6: 'Family meal or flexible food plan',
};

/**
 * Witchy Weekly rhythm. Prompts are the ones already on the Witchy Weekly tab.
 * Order is Monday through Sunday, matching that tab.
 */
export const WITCH_RHYTHM = [
  { wd: 1, name: 'Hearth & protection', prompt: 'Set a household intention; refresh one small home or altar area while doing the bathroom and batch-cooking routine.' },
  { wd: 2, name: 'Kitchen witchery', prompt: 'Bread day: an intention for nourishment, a recipe note, or a kitchen blessing. No writing required.' },
  { wd: 3, name: 'Study & divination', prompt: 'Pull a card, read a short reference, or add one note to your grimoire.' },
  { wd: 4, name: 'Craft & growth', prompt: 'Fiber craft, seasonal making, plant care, or baking with an intention.' },
  { wd: 5, name: 'Beauty & gratitude', prompt: 'Seasonal decor, a self-care ritual, or three things to celebrate.' },
  { wd: 6, name: 'Nature & connection', prompt: 'Notice the season outdoors, or a family-friendly seasonal activity.' },
  { wd: 0, name: 'Reflection & reset', prompt: 'A weekly spread, a look at the coming week, one tiny intention. No writing required.' },
];

export function foodLabel(wd) {
  return FOOD_BY_WEEKDAY[wd] || '';
}

export function witchRhythm(wd) {
  return WITCH_RHYTHM.find(item => item.wd === wd) || null;
}

export function isRhythmKey(key) {
  return key === RHYTHM_FOOD || key === RHYTHM_WITCH;
}
