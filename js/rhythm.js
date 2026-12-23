// Weekday kitchen/food line and Witchy weekly rhythm (D39, D50).
// These were never scored. A check is a note on that date: no XP, no Hearthgold.
// Tuesday stays bread. It is not the kitchen cleaning focus.

export const RHYTHM_FOOD = 'rhythm:food';
export const RHYTHM_WITCH = 'rhythm:witch';

/** Weekday kitchen line. Index matches Date.getDay (0 Sunday). */
export const FOOD_BY_WEEKDAY = {
  0: 'Meal Prep',
  1: 'Meal Prep',
  2: 'Bold flavors / Bread',
  3: 'International meals',
  4: 'Hearty meals / More baking if needed',
  5: 'Beautifully presented meals',
  6: 'Preserving / Pantry check',
};

/**
 * Witchy Weekly rhythm. Names match the Witchy Weekly tab.
 * Order is Monday through Sunday, matching that tab.
 */
export const WITCH_RHYTHM = [
  { wd: 1, name: 'Rest and recharge', prompt: 'Possible bath with moon water.', ruler: 'Moon', deity: 'Máni', color: 'Silver' },
  { wd: 2, name: 'Tackle difficult shadow work', prompt: 'Tackle difficult shadow work.', ruler: 'Mars', deity: 'Týr', color: 'Red' },
  { wd: 3, name: 'Witchy study', prompt: 'Witchy study.', ruler: 'Mercury', deity: 'Óðinn', color: 'Purple' },
  { wd: 4, name: 'Warding', prompt: 'Warding.', ruler: 'Jupiter', deity: 'Þórr', color: 'Blue' },
  { wd: 5, name: 'Beautifying and harmonizing', prompt: 'Possible devotional bath.', ruler: 'Venus', deity: 'Frigg / Freyja', color: 'Pink / Green' },
  { wd: 6, name: 'Transformation shadow work; weekly reflection', prompt: 'Transformation shadow work; weekly reflection.', ruler: 'Saturn', deity: 'Loki', color: 'Ember Orange' },
  { wd: 0, name: 'Grounding; weekly planning', prompt: 'Grounding; weekly planning.', ruler: 'Sun', deity: 'Sól', color: 'Gold' },
];

/** Plan tab weekday reference. Display only. */
export const WEEKDAY_PLAN = {
  0: {
    ruler: 'Sun', deity: 'Sól', theme: 'Vitality, renewal, family, planning', color: 'Gold',
    practice: 'Grounding; weekly planning', kitchen: 'Meal Prep', cleaning: 'Light reset',
    garden: 'Let it grow, but spend time in it', creative: 'No set routine',
    naptime: 'Optional', evening: 'Off', recurring: 'No major tasks',
  },
  1: {
    ruler: 'Moon', deity: 'Máni', theme: 'Home, nourishment, family, care, reflection', color: 'Silver',
    practice: 'Rest and recharge; possible bath with moon water', kitchen: 'Meal Prep', cleaning: 'Bedrooms',
    garden: 'Water', creative: 'Lunar cloths',
    naptime: 'Lyra Ashmere Ream', evening: 'Draft current novel', recurring: 'Bedroom cleaning tasks',
  },
  2: {
    ruler: 'Mars', deity: 'Týr', theme: 'Action, discipline, maintenance, courage', color: 'Red',
    practice: 'Tackle difficult shadow work', kitchen: 'Bold flavors / Bread', cleaning: 'Kitchen / Dining',
    garden: 'Pest / Weed control', creative: 'Sabbat cloth',
    naptime: 'Draft current novel', evening: 'Off (D&D)', recurring: 'Kitchen / Dining Room tasks',
  },
  3: {
    ruler: 'Mercury', deity: 'Óðinn', theme: 'Learning, communication, research, organization', color: 'Purple',
    practice: 'Witchy study', kitchen: 'International meals', cleaning: 'Living Room / Desk',
    garden: 'Research plants, check health, ensure everything is labeled', creative: 'Sabbat cloths / Look into next project',
    naptime: 'Ela Gordon Ream', evening: 'Check Ream pages and social media', recurring: 'Living Room and Desk tasks',
  },
  4: {
    ruler: 'Jupiter', deity: 'Þórr', theme: 'Structure, prosperity, protection, growth', color: 'Blue',
    practice: 'Warding', kitchen: 'Hearty meals / More baking if needed',
    cleaning: 'Whole house; focus on public areas and porch / doorways',
    garden: 'Check pests, identify problem areas / plants, plan how to keep animals away', creative: 'Sabbat cloths',
    naptime: 'Admin tasks', evening: 'Admin tasks', recurring: 'Household protection tasks',
  },
  5: {
    ruler: 'Venus', deity: 'Frigg / Freyja', theme: 'Beauty, relationships, creativity, pleasure', color: 'Pink / Green',
    practice: 'Beautifying and harmonizing; possible devotional bath', kitchen: 'Beautifully presented meals',
    cleaning: 'Bathrooms / Laundry / Bedrooms', garden: 'Flower beds / Floral arrangements',
    creative: 'Sabbat cloths / Check color harmony',
    naptime: 'Raegan Fox Ream', evening: 'Raegan Fox Ream', recurring: 'Bathroom or Laundry tasks',
  },
  6: {
    ruler: 'Saturn', deity: 'Loki', theme: 'Endings, transformation, freedom, clearing', color: 'Ember Orange',
    practice: 'Transformation shadow work; weekly reflection', kitchen: 'Preserving / Pantry check',
    cleaning: 'Whole-house reset; focus on pantry and fridge',
    garden: 'Harvest; remove and compost spent plants; remove and destroy diseased plants',
    creative: 'Sabbat cloths / Check steady, measurable progress',
    naptime: 'Editing / Revising / Fanfiction', evening: 'Editing / Revising / Fanfiction',
    recurring: 'Whole-house tasks, focusing on seasonal change',
  },
};

export function foodLabel(wd) {
  return FOOD_BY_WEEKDAY[wd] || '';
}

export function witchRhythm(wd) {
  return WITCH_RHYTHM.find(item => item.wd === wd) || null;
}

export function witchLine(item) {
  if (!item) return '';
  return item.ruler + ' · ' + item.deity + ' · ' + item.color;
}

export function weekdayPlan(wd) {
  return WEEKDAY_PLAN[wd] || null;
}

export function authorFocusLine(wd) {
  const plan = weekdayPlan(wd);
  if (!plan) return '';
  return 'Naptime: ' + plan.naptime + ' · Evening: ' + plan.evening;
}

export function isRhythmKey(key) {
  return key === RHYTHM_FOOD || key === RHYTHM_WITCH;
}
