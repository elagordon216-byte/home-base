// Sabbat menus, shopping lists, and pantry staples (D46).
// Edit this file to change a menu, its groceries, or a date.
// Dates are the civil days from the menu (Central Time): the same month and
// day each year. Yule is December 21 (Mon Dec 21 2026, Tue Dec 21 2027).
// Sabbat tasks still use js/moon.js. These dates are only for menus and groceries.

import { esc, taskButton } from './html.js';
import { dateShift, daysBetween, weekday } from './dates.js';
import { groceryChecked } from './menu.js';

const WEEK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const GROUPS = [
  ['produce', 'Produce'],
  ['dairy', 'Dairy'],
  ['meat', 'Meat'],
  ['pantry', 'Pantry'],
];

function item(id, name, qty) {
  return { id, name, qty };
}

function course(part, name, time, steps, picky) {
  return { part, name, time, steps, picky: picky || '' };
}

export const SABBAT_LEAD_DAYS = 14;

export const SABBAT_MENUS = [
  {
    key: 'yule',
    name: 'Yule',
    emoji: '🕯️',
    month: 12,
    day: 21,
    glance: 'Honey-glazed ham steaks, buttery mashed potatoes, oven carrots, sugar cookies, warm cider',
    why: 'Yule is the return of the sun on the longest night, so warm, golden, cozy foods (glazed ham, apples, sun-shaped cookies) welcome the light back.',
    courses: [
      course('Main', 'Honey-glazed ham steaks', 'prep 5 min, cook 10 min', [
        '2 precooked ham steaks (or thick-sliced deli ham). Warm in a skillet over medium heat, 3–4 min per side.',
        'Last minute: brush with 2 Tbsp honey + 1 Tbsp brown sugar + 1 tsp butter, melted together.',
      ], 'Plain warmed ham, no glaze. Cut into strips.'),
      course('Side 1', 'Buttery mashed potatoes', 'prep 10 min, cook 15–20 min', [
        'Peel and cube 2 lb potatoes. Boil until fork-tender (15–20 min), drain, mash with 3 Tbsp butter, ½ cup milk, salt.',
        'Shortcut: boxed or refrigerated mashed potatoes.',
      ]),
      course('Side 2', 'Oven carrots', 'prep 5 min, cook 20 min', [
        '1 bag baby carrots + 1 Tbsp oil + salt. Roast at 400°F for 20 min. Drizzle a little honey on the adult portion.',
      ], 'Plain roasted, or raw baby carrots with ranch.'),
      course('Treat', 'Sun and star sugar cookies', 'prep 10 min, bake 10 min', [
        '1 tube refrigerated sugar cookie dough, rolled out and cut with circle/star cutters (or a cup rim). Bake per package. Top with yellow frosting or sprinkles, or leave plain.',
      ]),
      course('Drink', 'Warm cider', '5 min', [
        'Heat apple juice or cider on the stove with a cinnamon stick. Kid cup: lukewarm.',
      ]),
    ],
    groceries: {
      produce: [
        item('potatoes', 'Potatoes', '2 lb'),
        item('carrots', 'Baby carrots', '1 bag'),
      ],
      dairy: [
        item('butter', 'Butter', 'for the glaze and potatoes'),
        item('milk', 'Milk', '½ cup'),
        item('dough', 'Refrigerated sugar cookie dough', '1 tube'),
      ],
      meat: [
        item('ham', 'Precooked ham steaks', '2, or thick-sliced deli ham'),
      ],
      pantry: [
        item('honey', 'Honey', '2 Tbsp, plus a little for the carrots'),
        item('brown-sugar', 'Brown sugar', '1 Tbsp'),
        item('oil', 'Oil', '1 Tbsp'),
        item('salt', 'Salt', ''),
        item('frosting', 'Yellow frosting or sprinkles', ''),
        item('cider', 'Apple juice or cider', ''),
        item('cinnamon', 'Cinnamon stick', '1'),
        item('mash', 'Boxed or refrigerated mashed potatoes', 'optional shortcut'),
        item('ranch', 'Ranch', 'optional, picky carrots'),
      ],
    },
  },
  {
    key: 'imbolc',
    name: 'Imbolc',
    emoji: '🌱',
    month: 2,
    day: 1,
    glance: 'Baked mac and cheese, buttered peas, honey butter biscuits, warm milk with honey',
    why: 'Imbolc honors Brigid and the first stirrings of spring, traditionally with dairy (milk, butter, cheese), seeds, and bread, so it is the perfect excuse for mac and cheese and biscuits.',
    courses: [
      course('Main', 'Easy baked mac and cheese', 'prep 10 min, cook 25 min', [
        'Boil 1 lb elbow macaroni. Drain. Stir in 2 Tbsp butter, 1 cup milk, 2 cups shredded cheddar until melted.',
        'Pour into a baking dish, top with ½ cup more cheese (and breadcrumbs for adults), bake at 350°F for 15 min.',
      ], 'Scoop out Marcus’s portion before baking, straight from the pot (or use boxed mac and cheese).'),
      course('Side', 'Buttered peas', 'prep 1 min, cook 5 min', [
        '1 bag frozen peas, microwaved or simmered, with butter and salt.',
      ], 'Swap in frozen corn or plain applesauce.'),
      course('Treat', 'Honey butter biscuits', 'prep 5 min, bake 12–15 min', [
        '1 can refrigerated biscuits, baked per package. Brush with 2 Tbsp melted butter + 1 Tbsp honey.',
      ]),
      course('Drink', 'Warm honey milk', '5 min', [
        'Warm milk with a small spoon of honey (and a pinch of cinnamon for adults). Kid cup: barely warm.',
      ]),
    ],
    groceries: {
      produce: [
        item('peas', 'Frozen peas', '1 bag'),
        item('corn', 'Frozen corn or applesauce', 'optional picky swap'),
      ],
      dairy: [
        item('butter', 'Butter', ''),
        item('milk', 'Milk', 'for the pasta and the honey milk'),
        item('cheddar', 'Shredded cheddar', 'about 2½ cups'),
        item('biscuits', 'Refrigerated biscuits', '1 can'),
      ],
      meat: [],
      pantry: [
        item('macaroni', 'Elbow macaroni', '1 lb'),
        item('crumbs', 'Breadcrumbs', 'optional, for adults'),
        item('boxed', 'Boxed mac and cheese', 'optional, for Marcus'),
        item('honey', 'Honey', ''),
        item('cinnamon', 'Cinnamon', 'optional, for adults'),
        item('salt', 'Salt', ''),
      ],
    },
  },
  {
    key: 'ostara',
    name: 'Ostara',
    emoji: '🌷',
    month: 3,
    day: 20,
    glance: 'Breakfast-for-dinner pancakes, scrambled eggs, fruit cups, Rice Krispie "nests", strawberry milk',
    why: 'Ostara is the spring equinox, a festival of eggs, new life, and balance, so eggs, fresh fruit, and little nests are right on theme.',
    courses: [
      course('Main', 'Breakfast-for-dinner pancakes', 'prep 5 min, cook 15 min', [
        'Pancake mix made per box. Cook on a griddle. Make a few small round bunny ones (one big circle + two small ears) for fun.',
      ], 'Plain pancakes with syrup on the side for dipping.'),
      course('Side 1', 'Scrambled eggs', 'prep 2 min, cook 5 min', [
        '6–8 eggs whisked with a splash of milk and salt. Cook low and slow in butter. Add cheese for the adults if wanted.',
      ], 'Plain eggs, no cheese, or skip and serve bacon or sausage links instead.'),
      course('Side 2', 'Fruit cups', 'prep 5 min', [
        'Sliced bananas, strawberries, or canned mandarin oranges. Let Marcus pick one fruit.',
      ]),
      course('Treat', 'Rice Krispie nests', 'prep 10 min, set 15 min', [
        'Melt 3 Tbsp butter + 4 cups mini marshmallows, stir in 5 cups crispy rice cereal. Press into a muffin tin to make nest shapes. Add a few jelly beans as eggs once cool.',
      ]),
      course('Drink', 'Strawberry milk', '2 min', [
        'Milk + strawberry syrup or powder.',
      ]),
    ],
    groceries: {
      produce: [
        item('fruit', 'Bananas, strawberries, or mandarin oranges', 'Marcus picks one'),
      ],
      dairy: [
        item('eggs', 'Eggs', '6–8'),
        item('milk', 'Milk', 'for the eggs and strawberry milk'),
        item('butter', 'Butter', '3 Tbsp, plus the pan'),
        item('cheese', 'Cheese', 'optional, for adults'),
      ],
      meat: [
        item('breakfast-meat', 'Bacon or sausage links', 'optional picky swap'),
      ],
      pantry: [
        item('pancake', 'Pancake mix', '1 box'),
        item('syrup', 'Syrup', ''),
        item('cereal', 'Crispy rice cereal', '5 cups'),
        item('marshmallow', 'Mini marshmallows', '4 cups'),
        item('jelly', 'Jelly beans', 'a few'),
        item('strawberry', 'Strawberry syrup or powder', ''),
        item('salt', 'Salt', ''),
      ],
    },
  },
  {
    key: 'beltane',
    name: 'Beltane',
    emoji: '🌼',
    month: 5,
    day: 1,
    glance: 'Sheet-pan chicken drumsticks, corn on the cob, strawberry shortcake, pink lemonade',
    why: 'Beltane celebrates fire, fertility, and blooming summer, and the first strawberries plus food cooked over flame (or a hot oven) are classic.',
    courses: [
      course('Main', 'Sheet-pan chicken drumsticks', 'prep 5 min, cook 40 min', [
        '8 drumsticks (one of the cheapest cuts), tossed in oil, salt, garlic powder, paprika. Bake at 425°F for 35–40 min, until 165°F inside.',
        'Optional: brush the adult pieces with BBQ sauce for the last 10 min.',
      ], 'Salt only, no paprika or sauce, or swap in chicken nuggets for Marcus.'),
      course('Side', 'Corn on the cob', 'prep 2 min, cook 5–8 min', [
        'Frozen mini cobs or fresh corn, boiled 5–8 min (or microwaved per bag). Butter and salt.',
      ], 'Cut kernels off the cob.'),
      course('Treat', 'Strawberry shortcake', 'prep 10 min', [
        'Store-bought pound cake or angel food cake, sliced strawberries tossed with 1 Tbsp sugar, whipped cream from a can.',
      ], 'Cake and whipped cream with strawberries on the side.'),
      course('Drink', 'Pink lemonade', '2 min', [
        'Powder or frozen concentrate mixed per package.',
      ]),
    ],
    groceries: {
      produce: [
        item('corn', 'Corn on the cob', 'frozen mini cobs or fresh'),
        item('berries', 'Strawberries', ''),
      ],
      dairy: [
        item('butter', 'Butter', ''),
        item('cream', 'Whipped cream', '1 can'),
      ],
      meat: [
        item('drums', 'Chicken drumsticks', '8'),
        item('nuggets', 'Chicken nuggets', 'optional, for Marcus'),
      ],
      pantry: [
        item('oil', 'Oil', ''),
        item('salt', 'Salt', ''),
        item('garlic', 'Garlic powder', ''),
        item('paprika', 'Paprika', ''),
        item('bbq', 'BBQ sauce', 'optional, for adults'),
        item('sugar', 'Sugar', '1 Tbsp'),
        item('cake', 'Pound cake or angel food cake', ''),
        item('lemonade', 'Pink lemonade mix', 'powder or frozen concentrate'),
      ],
    },
  },
  {
    key: 'litha',
    name: 'Litha',
    emoji: '☀️',
    month: 6,
    day: 21,
    glance: 'Grilled cheese sun sandwiches, watermelon, veggie sticks with ranch, frozen yogurt pops, sun tea',
    why: 'Litha is the summer solstice, the sun at its peak, so golden sun sandwiches, juicy watermelon, and sun tea brewed outside honor the longest day.',
    courses: [
      course('Main', 'Grilled cheese sun sandwiches', 'prep 5 min, cook 10 min', [
        'White or wheat bread, butter, American or cheddar cheese. Cook in a skillet until golden. Cut with a circle cookie cutter (or cut into triangles arranged like sun rays).',
        'Adults can add ham or tomato.',
      ], 'Plain grilled cheese. Crust off if needed.'),
      course('Side 1', 'Watermelon', 'prep 5 min', [
        'Precut or a small melon, sliced into wedges or sticks.',
      ]),
      course('Side 2', 'Veggie sticks with ranch', 'prep 5 min', [
        'Baby carrots, cucumber, snap peas, or bell pepper strips with ranch for dipping.',
      ], 'Any one veggie Marcus already eats, or crackers.'),
      course('Treat', 'Frozen yogurt pops', 'prep 5 min, freeze 4+ hours or overnight', [
        'Spoon vanilla or strawberry yogurt into paper cups, add a popsicle stick, freeze. Make these the night before.',
      ]),
      course('Drink', 'Sun tea', 'prep 2 min, steep 3–4 hours', [
        '4–6 tea bags (decaf is fine) in a gallon jar of water, set in a sunny window or outside. Sweeten and pour over ice. Kids get lemonade or water with a fruit slice.',
      ]),
    ],
    groceries: {
      produce: [
        item('melon', 'Watermelon', 'precut or a small melon'),
        item('veg', 'Baby carrots, cucumber, snap peas, or bell pepper', ''),
        item('tomato', 'Tomato', 'optional, for adults'),
      ],
      dairy: [
        item('butter', 'Butter', ''),
        item('cheese', 'American or cheddar cheese', ''),
        item('yogurt', 'Vanilla or strawberry yogurt', ''),
      ],
      meat: [
        item('ham', 'Ham', 'optional, for adults'),
      ],
      pantry: [
        item('bread', 'White or wheat bread', ''),
        item('ranch', 'Ranch', ''),
        item('crackers', 'Crackers', 'optional picky swap'),
        item('cups', 'Paper cups and popsicle sticks', ''),
        item('tea', 'Tea bags', '4–6'),
        item('sugar', 'Sugar', 'optional, for the tea'),
        item('lemonade', 'Lemonade', 'optional, for kids'),
      ],
    },
  },
  {
    key: 'lammas',
    name: 'Lughnasadh / Lammas',
    emoji: '🌾',
    month: 8,
    day: 1,
    glance: 'Homemade pizza on store dough, cucumber slices, corn muffins, iced tea',
    why: 'Lughnasadh/Lammas is the first grain harvest, the festival of bread, so homemade pizza, corn muffins, and anything baked from grain celebrate it.',
    courses: [
      course('Main', 'Homemade pizza on store dough', 'prep 10 min, cook 12–15 min', [
        '1 ball store-bought pizza dough (or a tube of refrigerated crust), ½ cup jarred pizza sauce, 2 cups shredded mozzarella, pepperoni if wanted. Bake at 450°F for 12–15 min.',
        'Let everyone top their own section.',
      ], 'Cheese-only section, or a white section with just butter and cheese if Marcus doesn’t like sauce.'),
      course('Side', 'Cucumber slices', 'prep 5 min', [
        'Sliced cucumber with a pinch of salt (or ranch).',
      ]),
      course('Treat', 'Corn muffins', 'prep 5 min, bake 15 min', [
        '1–2 boxes corn muffin mix (very cheap), made per box. Serve with butter and honey.',
      ]),
      course('Drink', 'Iced tea', '5 min', [
        'Leftover sun tea or iced tea mix. Kids get juice or milk.',
      ]),
    ],
    groceries: {
      produce: [
        item('cucumber', 'Cucumber', '1'),
      ],
      dairy: [
        item('mozz', 'Shredded mozzarella', '2 cups'),
        item('butter', 'Butter', ''),
      ],
      meat: [
        item('pepperoni', 'Pepperoni', 'optional'),
      ],
      pantry: [
        item('dough', 'Store-bought pizza dough or refrigerated crust', '1'),
        item('sauce', 'Pizza sauce', '½ cup'),
        item('salt', 'Salt or ranch', ''),
        item('muffins', 'Corn muffin mix', '1–2 boxes'),
        item('honey', 'Honey', ''),
        item('tea', 'Iced tea mix or tea bags', ''),
        item('kid-drink', 'Juice or milk for kids', ''),
      ],
    },
  },
  {
    key: 'mabon',
    name: 'Mabon',
    emoji: '🍎',
    month: 9,
    day: 23,
    glance: 'Slow-cooker pulled pork sliders, apple slices, roasted sweet potato fries, apple crisp, apple juice spritzer',
    why: 'Mabon is the autumn equinox and second harvest, the thanksgiving for apples and root vegetables, so apples show up all the way from plate to cup.',
    courses: [
      course('Main', 'Slow-cooker pulled pork sliders', 'prep 10 min, cook 6–8 hours on low', [
        '2–3 lb pork shoulder (cheap), salt, garlic powder, ½ cup apple juice. Cook on low 8 hours (or high 5). Shred, then mix the adult portion with BBQ sauce. Serve on slider buns or dinner rolls.',
        'Start it in the morning and dinner is ready when you are.',
      ], 'Plain shredded pork (no sauce) on a buttered roll, or a plain roll with cheese.'),
      course('Side 1', 'Roasted sweet potato fries', 'prep 10 min, cook 25 min', [
        '2 sweet potatoes cut into sticks, oil, salt. Bake at 425°F for 25 min, flipping once.',
      ], 'Frozen regular fries baked alongside.'),
      course('Side 2', 'Apple slices', '', [
        'Sliced apples, with peanut butter or caramel dip if wanted.',
      ]),
      course('Treat', 'Easy apple crisp', 'prep 15 min, bake 35 min', [
        '4 apples, sliced, tossed with 2 Tbsp sugar and 1 tsp cinnamon in a baking dish.',
        'Topping: ¾ cup oats + ½ cup flour + ½ cup brown sugar + 6 Tbsp melted butter. Crumble over the apples. Bake at 350°F for 35 min.',
        'Shortcut: canned apple pie filling under the topping.',
      ]),
      course('Drink', 'Apple juice spritzer', '2 min', [
        'Half apple juice, half sparkling water (or plain apple juice for Marcus).',
      ]),
    ],
    groceries: {
      produce: [
        item('sweets', 'Sweet potatoes', '2'),
        item('apples', 'Apples', 'for slices and the crisp'),
      ],
      dairy: [
        item('butter', 'Butter', '6 Tbsp for the crisp, plus the roll'),
        item('cheese', 'Cheese', 'optional picky roll'),
      ],
      meat: [
        item('pork', 'Pork shoulder', '2–3 lb'),
      ],
      pantry: [
        item('salt', 'Salt', ''),
        item('garlic', 'Garlic powder', ''),
        item('juice', 'Apple juice', ''),
        item('bbq', 'BBQ sauce', ''),
        item('buns', 'Slider buns or dinner rolls', ''),
        item('oil', 'Oil', ''),
        item('fries', 'Frozen fries', 'optional picky swap'),
        item('dip', 'Peanut butter or caramel', 'optional'),
        item('sugar', 'White sugar', '2 Tbsp'),
        item('cinnamon', 'Cinnamon', '1 tsp'),
        item('oats', 'Rolled oats', '¾ cup'),
        item('flour', 'Flour', '½ cup'),
        item('brown', 'Brown sugar', '½ cup'),
        item('filling', 'Canned apple pie filling', 'optional shortcut'),
        item('sparkle', 'Sparkling water', ''),
      ],
    },
  },
  {
    key: 'samhain',
    name: 'Samhain',
    emoji: '🎃',
    month: 10,
    day: 31,
    glance: 'Mild chili with toppings bar, cornbread, pumpkin muffins, hot cocoa',
    why: 'Samhain is the final harvest and the night the veil thins, a time for hearty, warming pots of food, pumpkins, and sitting down together (and remembering loved ones) before the dark half of the year.',
    courses: [
      course('Main', 'Mild chili with a toppings bar', 'prep 10 min, cook 25–30 min', [
        'Brown 1 lb ground beef or turkey with ½ diced onion. Drain. Add 1 can diced tomatoes, 1 can tomato sauce, 1–2 cans kidney or pinto beans (drained), 1 Tbsp chili powder, 1 tsp cumin, salt. Simmer 20 min.',
        'Toppings: shredded cheese, sour cream, crushed tortilla chips.',
      ], 'Before adding tomatoes and spices, scoop out some plain browned meat for Marcus. Serve with cheese and chips (a taco plate), or over plain rice or noodles.'),
      course('Side', 'Cornbread', 'prep 5 min, bake 20 min', [
        '1–2 boxes corn muffin mix, baked in a square pan per box.',
      ]),
      course('Treat', 'Pumpkin muffins', 'prep 10 min, bake 20 min', [
        '1 box spice cake mix + 1 can (15 oz) pumpkin purée, stirred together (nothing else). Bake in muffin cups at 350°F for about 20 min. Add chocolate chips for kid appeal.',
      ], 'Plain chocolate chip muffins from a mix.'),
      course('Drink', 'Hot cocoa', '5 min', [
        'Cocoa packets or powder with warm milk. Kid cup: lukewarm, with a couple of mini marshmallows.',
      ]),
    ],
    groceries: {
      produce: [
        item('onion', 'Onion', '½'),
      ],
      dairy: [
        item('cheese', 'Shredded cheese', ''),
        item('sour', 'Sour cream', ''),
        item('milk', 'Milk', 'for the cocoa'),
      ],
      meat: [
        item('beef', 'Ground beef or turkey', '1 lb'),
      ],
      pantry: [
        item('tomatoes', 'Diced tomatoes', '1 can'),
        item('sauce', 'Tomato sauce', '1 can'),
        item('beans', 'Kidney or pinto beans', '1–2 cans'),
        item('chili', 'Chili powder', '1 Tbsp'),
        item('cumin', 'Cumin', '1 tsp'),
        item('salt', 'Salt', ''),
        item('chips', 'Tortilla chips', ''),
        item('rice', 'Rice or noodles', 'optional picky swap'),
        item('cornbread', 'Corn muffin mix', '1–2 boxes'),
        item('cake', 'Spice cake mix', '1 box'),
        item('pumpkin', 'Pumpkin purée', '1 can, 15 oz'),
        item('choc', 'Chocolate chips', ''),
        item('muffins', 'Chocolate chip muffin mix', 'optional picky swap'),
        item('cocoa', 'Cocoa mix', ''),
        item('marshmallow', 'Mini marshmallows', ''),
      ],
    },
  },
];

export const SABBAT_STAPLES = [
  {
    section: 'Baking and dry goods',
    items: ['Flour', 'White sugar', 'Brown sugar', 'Honey', 'Rolled oats', 'Pancake mix', 'Corn muffin mix (several boxes)', 'Spice cake mix', 'Crispy rice cereal', 'Mini marshmallows', 'Elbow macaroni', 'Rice', 'Breadcrumbs (optional)', 'Chocolate chips', 'Sprinkles'],
  },
  {
    section: 'Spices',
    items: ['Salt', 'Pepper', 'Garlic powder', 'Paprika', 'Chili powder', 'Cumin', 'Cinnamon (ground and sticks)'],
  },
  {
    section: 'Canned and jarred',
    items: ['Diced tomatoes', 'Tomato sauce', 'Kidney or pinto beans', 'Pumpkin purée', 'Pizza sauce', 'BBQ sauce', 'Ranch dressing', 'Syrup', 'Canned mandarin oranges (optional)', 'Apple pie filling (optional)'],
  },
  {
    section: 'Fridge and freezer basics',
    items: ['Butter', 'Milk', 'Eggs', 'Shredded cheddar and mozzarella', 'Sliced American or cheddar cheese', 'Refrigerated biscuits and sugar cookie dough', 'Frozen peas', 'Frozen corn or mini cobs', 'Frozen fries', 'Whipped cream'],
  },
  {
    section: 'Drinks',
    items: ['Apple juice or cider', 'Tea bags', 'Pink lemonade mix', 'Cocoa mix', 'Strawberry syrup or powder', 'Sparkling water'],
  },
  {
    section: 'Everyday produce',
    items: ['Potatoes', 'Sweet potatoes', 'Onions', 'Baby carrots', 'Cucumbers', 'Apples', 'Bananas', 'Strawberries (in season, spring through summer)'],
  },
  {
    section: 'Supplies',
    items: ['Paper cups and popsicle sticks', 'Muffin liners', 'Circle and star cookie cutters (or a cup rim)'],
  },
];

const BY_KEY = Object.fromEntries(SABBAT_MENUS.map(menu => [menu.key, menu]));

function isoDate(year, month, day) {
  return year + '-' + String(month).padStart(2, '0') + '-' + String(day).padStart(2, '0');
}

export function sabbatDateLabel(iso) {
  const month = Number(String(iso).slice(5, 7));
  const day = Number(String(iso).slice(8, 10));
  return WEEK[weekday(iso)] + ', ' + MONTH[month - 1] + ' ' + day + ', ' + iso.slice(0, 4);
}

/** One occurrence per sabbat for the year before, of, and after iso. */
export function sabbatOccurrences(iso) {
  const year = Number(String(iso).slice(0, 4)) || 2026;
  const out = [];
  for (let y = year - 1; y <= year + 1; y++) {
    for (const menu of SABBAT_MENUS) {
      const date = isoDate(y, menu.month, menu.day);
      out.push({ id: menu.key + ':' + date, key: menu.key, date, menu });
    }
  }
  out.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  return out;
}

export function menuByKey(key) {
  return BY_KEY[key] || null;
}

/** The file’s sabbat day, when iso is that exact date. */
export function sabbatMenuOn(iso) {
  return sabbatOccurrences(iso).find(row => row.date === iso) || null;
}

/** The sabbat whose shopping window contains iso: 14 days before, through the day. */
export function sabbatGroceryFor(iso) {
  return sabbatOccurrences(iso).find(row => {
    const start = dateShift(row.date, -SABBAT_LEAD_DAYS);
    return iso >= start && iso <= row.date;
  }) || null;
}

/** The next file date strictly after iso. */
export function nextSabbatMenu(iso) {
  return sabbatOccurrences(iso).find(row => row.date > iso) || null;
}

/** File-dated sabbats on or after iso, soonest first. */
export function upcomingSabbatMenus(iso, count = 8) {
  return sabbatOccurrences(iso).filter(row => row.date >= iso).slice(0, count);
}

function courseHTML(row) {
  const steps = (row.steps || []).map(step => `<li>${esc(step)}</li>`).join('');
  const time = row.time ? ` (${esc(row.time)})` : '';
  const picky = row.picky ? `<p><em>Picky version (Marcus / Weston):</em> ${esc(row.picky)}</p>` : '';
  return `<p><strong>${esc(row.part)}: ${esc(row.name)}</strong>${time}</p>${steps ? `<ul>${steps}</ul>` : ''}${picky}`;
}

export function sabbatMenuInnerHTML(menu) {
  if (!menu) return '';
  return `<div class="sabbat-menu">
    <p><em>Why it fits:</em> ${esc(menu.why)}</p>
    ${(menu.courses || []).map(courseHTML).join('')}
  </div>`;
}

function groupBlocks(menu, renderItem) {
  return GROUPS.map(([key, label]) => {
    const items = menu.groceries?.[key] || [];
    if (!items.length) return '';
    return `<h3>${esc(label)}</h3>${renderItem(items)}`;
  }).join('');
}

function previewList(items) {
  return `<ul>${items.map(row => `<li>${esc(row.name)}${row.qty ? ` <small>(${esc(row.qty)})</small>` : ''}</li>`).join('')}</ul>`;
}

export function sabbatStaplesHTML() {
  const blocks = SABBAT_STAPLES.map(section => `<h3>${esc(section.section)}</h3><ul>${section.items.map(name => `<li>${esc(name)}</li>`).join('')}</ul>`).join('');
  return `<details class="card" data-sabbat-staples="1"><summary><strong>Sabbat pantry staples</strong></summary>${blocks}</details>`;
}

export function sabbatGroceryHTML(state, iso) {
  const active = sabbatGroceryFor(iso);
  if (active) {
    const checks = groupBlocks(active.menu, items => `<div class="tasks">${items.map(row => taskButton({
      kind: 'grocery',
      id: row.id,
      label: row.name,
      sub: row.qty,
      xp: '',
      done: groceryChecked(state, 'sabbat', active.id, row.id),
      extra: ` data-period="sabbat" data-bucket="${esc(active.id)}"`,
    })).join('')}</div>`);
    return `<div data-sabbat-groceries="${esc(active.id)}">
      <div class="head" style="margin-top:12px"><h3>Sabbat groceries</h3></div>
      <p class="muted">${esc(active.menu.name)} · ${esc(sabbatDateLabel(active.date))}. Checks are saved for this sabbat. They pay no XP and no gold.</p>
      ${checks}
      ${sabbatStaplesHTML()}
    </div>`;
  }
  const next = nextSabbatMenu(iso);
  if (!next) return '';
  const preview = groupBlocks(next.menu, previewList);
  return `<div data-sabbat-next="${esc(next.id)}">
    <details class="card" data-sabbat-preview="${esc(next.id)}">
      <summary>Next sabbat: ${esc(next.menu.name)}, ${esc(sabbatDateLabel(next.date))}</summary>
      ${preview}
    </details>
  </div>`;
}

export function sabbatDinnerHTML(iso) {
  const hit = sabbatMenuOn(iso);
  if (!hit) return '';
  return `<details class="card sabbat-dinner" data-sabbat-dinner="${esc(hit.id)}">
    <summary>Sabbat dinner tonight: ${esc(hit.menu.glance)}</summary>
    ${sabbatMenuInnerHTML(hit.menu)}
  </details>`;
}

export function sabbatScheduleHTML(iso) {
  const rows = upcomingSabbatMenus(iso, 8);
  if (!rows.length) return '';
  const next = rows[0];
  const cards = rows.map(row => `<details class="card sabbat-menu" data-sabbat-menu="${esc(row.id)}" data-date="${esc(row.date)}">
    <summary><strong>${esc(row.menu.emoji)} ${esc(row.menu.name)}</strong> <small>${esc(sabbatDateLabel(row.date))}</small></summary>
    ${sabbatMenuInnerHTML(row.menu)}
  </details>`).join('');
  return `<p class="muted" data-sabbat-schedule="1">Next: ${esc(next.menu.name)}, ${esc(sabbatDateLabel(next.date))}.</p>
    <div class="tasks" data-sabbat-menus="1">${cards}</div>`;
}
