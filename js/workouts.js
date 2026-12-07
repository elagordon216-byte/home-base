// D45. Home workout plan. Edit this file to change sessions, sets, or phases.
// Checking the one Workout row pays the usual self-care XP and gold.
// Nothing in here is a checkbox, and none of it pays on its own.
// Ledger key for that row is task:s-workout.

import { isISO, isoOf, parseISO, weekday } from './dates.js';

export const WORKOUT_ID = 's-workout';
export const WORKOUT_LEDGER_KEY = 'task:' + WORKOUT_ID;
export const DEFAULT_WORKOUT_START = '2026-12-07';

export const HOUSEHOLD_WEIGHTS = [
  { item: 'Gallon water or milk jug (full)', heavy: '~8–8.5 lb', goodFor: 'Squats, RDLs, rows, lunges, calf raises' },
  { item: 'Half-gallon jug', heavy: '~4 lb', goodFor: 'Shoulder press, lateral raises once bottles get easy' },
  { item: '2-liter soda bottle', heavy: '~4.4 lb', goodFor: 'Shoulder press, rows' },
  { item: '16.9 oz water bottle', heavy: '~1.1 lb', goodFor: 'Lateral raises, reverse flys' },
  { item: 'Canned goods (15 oz)', heavy: '~1 lb each', goodFor: 'Lateral raises, reverse flys' },
  { item: 'Laundry detergent jug', heavy: '~7–11 lb, depending on size and how full', goodFor: 'Squats, rows, RDLs' },
  { item: 'Backpack with books', heavy: '10–25 lb, adjustable', goodFor: 'Squats, RDLs, rows, lunges, weighted bridges' },
  { item: 'Sturdy chair (no wheels)', heavy: '—', goodFor: 'Supported rows, seated presses, box squats' },
  { item: 'Towel on a hard floor', heavy: '—', goodFor: 'Slider for core and back moves, pull-aparts' },
  { item: 'Couch, step, or bottom stair', heavy: '—', goodFor: 'Elevation for bridges, calf raises, step-ups' },
  { item: 'Wall', heavy: '—', goodFor: 'Balance support, wall sits, easier planks' },
];

export const WEIGHT_TIPS = [
  'Make it heavier or lighter by filling jugs and bottles partway, or by adding or removing books from the backpack.',
  'Check caps and handles before you lift. Hold a jug by the body if the handle feels flimsy.',
  'The last 2–3 reps should feel challenging, but you could still do 1–2 more. If 20 reps feel easy, go heavier or use the harder option.',
  'Skip heavy weighted side bends and heavy oblique crunches. No side bends while holding a detergent jug.',
  'If anything causes sharp pain, not just muscle effort, stop that move and use the easier option.',
];

export const STARTER_CHOREO = {
  title: 'Easy starter choreo (choruses)',
  songs: [
    'GOT7 “Just Right”',
    'Stray Kids “Chk Chk Boom”',
    'TXT “Crown”',
    'Stray Kids “Back Door” (just the chorus)',
  ],
  tip: 'Search for a mirrored dance tutorial. Learn it Monday, slow it down Wednesday, run it Friday.',
};

export const DANCE_BANDS = [
  { from: 1, to: 3, title: 'Months 1–3', text: 'Easy choruses.' },
  { from: 4, to: 6, title: 'Months 4–6', text: 'Full songs like God’s Menu, CASE 143, and Lullaby.' },
  { from: 7, to: 9, title: 'Months 7–9', text: 'A 3-song performance set.' },
  { from: 10, to: 12, title: 'Months 10–12', text: 'Full idol practice: 10 min warm-up, 45 min choreography, 15 min conditioning, 10 min cooldown.' },
];

export const RECOVERY = {
  kind: 'recovery',
  name: 'Recovery',
  text: 'Stretch and take an easy walk. A rolling pin for your thighs and calves, a tennis ball against the wall for your upper back and glutes, or a firm, full water bottle under your calves and feet.',
};

const LOWER_WARMUP = {
  title: 'Warm-up',
  time: '5 min',
  text: 'March in place, walk laps around the house, or step up and down on the bottom stair. You can also dance to one or two songs.',
  easier: 'Slow marching.',
  harder: 'High knees, or faster stair steps.',
};

const UPPER_WARMUP = {
  title: 'Warm-up',
  time: '5 min',
  text: 'The same march, laps, or stair steps. Add 20 arm circles each way and 10 towel pull-aparts.',
  easier: 'Slow marching, and smaller arm circles.',
  harder: 'High knees, or faster stair steps, then the arm circles.',
};

const EASY_FINISH = {
  title: 'Finish',
  time: '10 min',
  text: 'A 10-minute walk outside or around the house, easy stair laps, or an easy dance song or two.',
};

const PHASE2_FINISH = {
  title: 'Finish',
  time: 'easy walk',
  text: 'Finish with an easy walk, the same as Phase 1.',
};

function move(name, sets, extra) {
  return { name, sets, ...extra };
}

const GOBLET = move('Goblet Squat', '3 × 10', {
  was: 'Leg Press',
  use: 'A gallon jug, detergent jug, or book backpack held against your chest.',
  how: 'Feet shoulder-width, toes slightly out. Sit your hips back and down, then drive up through your whole foot.',
  easier: 'Chair box squat. Sit down to a sturdy chair and stand back up, with no weight or a light bottle.',
  harder: 'Wear the backpack and hold a jug, or a Bulgarian split squat (back foot on the couch or a chair), 3 × 8 per leg.',
});

const RDL = move('Romanian Deadlift', '3 × 10', {
  use: 'Two gallon jugs (one per hand), a detergent jug, or the backpack held in front by its straps.',
  how: 'Slight bend in your knees. Push your hips back and slide the weight down your thighs, then stand by squeezing your glutes.',
  easier: 'No weight, with a broom handle along your back (head, upper back, and tailbone) to learn the hinge.',
  harder: 'A heavier backpack, a 3-second lower, or single-leg RDLs with one hand on the wall, 3 × 8 per leg.',
});

const BRIDGE = move('Glute Bridge', '3 × 15', {
  use: 'No equipment. The floor is enough.',
  how: 'Knees bent, feet flat. Push through your heels, lift your hips, squeeze your glutes, and lower slowly.',
  easier: 'A smaller range of motion, or a 1-second hold at the top.',
  harder: 'Rest a jug or the backpack on your hips, put your feet on the couch or a step, or single-leg bridges, 3 × 10 per leg.',
});

const BODY_SQUAT = move('Bodyweight Squat', '2 × 15', {
  use: 'No equipment.',
  how: 'Same shape as the goblet squat. Reach your arms forward if you want balance.',
  easier: 'Squat to a chair, or hold the wall or a counter.',
  harder: 'A 3-second lower, or a pause at the bottom.',
});

const PLANK_30 = move('Plank', '3 × 30 sec', {
  use: 'A towel or rug under your elbows.',
  how: 'Forearms down, elbows under your shoulders, body in one line. Squeeze your glutes and keep breathing.',
  easier: 'Hands on the couch or a wall, or a plank from your knees.',
  harder: 'Shoulder taps, or forearms on a towel, sliding it slowly forward and back a few inches.',
});

const PULLDOWN = move('Towel pulldown + prone pulldown', '3 × 10', {
  was: 'Lat Pulldown',
  use: 'A bath towel, and the floor. One round of both moves counts as one set.',
  how: 'Towel: hands wide overhead, pull it outward and down to your upper chest, hold 2 seconds. Prone: face down, arms overhead, pull your elbows toward your ribs, then reach back out.',
  easier: 'Only the towel version, with a shorter hold.',
  harder: 'A water bottle or can in each hand for the prone pulldown. A band over a door is optional, not required.',
});

const ROW = move('Bent-over row', '3 × 10', {
  was: 'Seated Row',
  use: 'The book backpack, two gallon jugs, or a detergent jug for one-arm rows.',
  how: 'Hinge about 45° with a flat back. Pull toward your belly button, squeeze your shoulder blades, and lower slowly.',
  easier: 'One-arm supported row: hand and knee on a sturdy chair or the couch, 3 × 10 per arm.',
  harder: 'A heavier backpack, a 2-second squeeze at the top, or a 3-second lower.',
});

const PRESS = move('Shoulder Press', '3 × 10', {
  use: 'Two half-gallon jugs, 2-liter bottles, or full gallon jugs once you are stronger. Sit on a sturdy chair.',
  how: 'Start at shoulder height, press until your arms are straight overhead, then lower slowly.',
  easier: 'Lighter bottles, or one arm at a time.',
  harder: 'Gallon jugs, standing presses, or pike push-ups.',
});

const RAISE = move('Lateral Raise', '3 × 15', {
  use: '16.9 oz water bottles or soup cans to start, then half-gallon jugs or a partly filled detergent jug.',
  how: 'Slight bend in your elbows. Raise your arms out to shoulder height, then lower slowly.',
  easier: 'Bend your elbows to 90°, or go lighter.',
  harder: 'A 3-second lower, a 1-second pause at the top, or heavier jugs.',
});

const CRUNCH = move('Reverse Crunch', '3 × 12', {
  use: 'No equipment. A towel or rug is enough.',
  how: 'On your back, knees bent. Bring your knees toward your chest, curl your hips slightly off the floor, then lower slowly.',
  easier: 'Dead bugs, 12 total, or a smaller curl.',
  harder: 'Squeeze a water bottle between your knees, take 3 seconds to lower, or hold the couch legs for a bigger range.',
});

const FACE_PULL = move('Reverse fly + towel face pull', '3 × 15', {
  was: 'Face Pull',
  use: 'Water bottles or cans, and a towel.',
  how: 'Reverse fly: hinge with a flat back and raise your arms out to the sides, 15 reps. Then 5 slow towel face pulls toward your face, elbows high and back.',
  easier: 'Kneel with your chest on the couch arm or a chair back, or skip the weight.',
  harder: 'Half-gallon jugs, a 2-second pause at the top, or prone Y-T-W raises on the floor with cans.',
});

const LUNGES = move('Walking lunges', '3 × 12 per leg', {
  use: 'A hallway. Add a jug in each hand, or wear the backpack, once bodyweight feels easy.',
  how: 'Step forward and lower until both knees are about 90°, then push through into the next lunge. Torso stays upright.',
  easier: 'Stationary reverse lunges with one hand on the wall or a chair.',
  harder: 'Carry jugs or the backpack, or step up onto a sturdy step or the bottom stair while holding weight.',
});

const CALVES = move('Stair-edge calf raises', '3 × 20', {
  use: 'The edge of a step or the bottom stair, plus the wall or railing. A jug in your free hand adds weight.',
  how: 'Balls of your feet on the edge. Lower your heels, then rise onto your toes and pause. No bouncing.',
  easier: 'On a flat floor with both hands on the wall.',
  harder: 'Single-leg raises, 3 × 12 per leg, or hold a gallon jug.',
});

const INCLINE = move('Stair or step walk', '15 min', {
  was: 'Incline Walk',
  use: 'Your stairs, a single sturdy step, or a hilly walk outside.',
  how: 'Walk up and down at a steady pace, or step up and down on the bottom stair, switching the leading leg every minute.',
  easier: 'Alternate 1 minute of steps with 1 minute of marching in place.',
  harder: 'Wear the book backpack, or go faster.',
});

function withSets(base, sets, extra = {}) {
  return { ...base, sets, ...extra };
}

const SESSIONS = {
  1: {
    1: {
      kind: 'dance',
      name: 'Dance Practice',
      time: '30–45 min',
      guidance: 'No equipment needed. Stray Kids or GOT7 choreography, Just Dance, or K-pop cardio videos. Learn the moves and build stamina, not perfection. Clear a space and wear supportive shoes.',
    },
    2: {
      kind: 'strength',
      name: 'Home Workout A: Lower Body + Core',
      time: '~40–50 min',
      warmup: LOWER_WARMUP,
      exercises: [GOBLET, RDL, BRIDGE, BODY_SQUAT, PLANK_30],
      finish: EASY_FINISH,
    },
    3: {
      kind: 'dance',
      name: 'Recovery Dance',
      time: '20–30 min',
      guidance: 'No equipment needed. Learn choreography slowly, stretch, and do mobility work. No hard cardio.',
    },
    4: {
      kind: 'strength',
      name: 'Home Workout B: Upper Body + Core',
      time: '~40–50 min',
      warmup: UPPER_WARMUP,
      exercises: [PULLDOWN, ROW, PRESS, RAISE, CRUNCH],
      finish: EASY_FINISH,
    },
    5: {
      kind: 'dance',
      name: 'Dance Practice',
      time: '45–60 min',
      guidance: 'No equipment needed. Run the entire song and build performance stamina.',
    },
    6: {
      kind: 'walk',
      name: 'Walking Day or freestyle dance',
      time: '45–60 min',
      guidance: 'No equipment needed. Walk outside or around the neighborhood, or dance freestyle.',
    },
  },
  2: {
    1: {
      kind: 'dance',
      name: 'Dance Practice',
      time: '45–60 min',
      guidance: 'No equipment needed. Dance practice. Learn the song you are on and run it clean.',
    },
    2: {
      kind: 'strength',
      name: 'Home Upper Body',
      time: '~45–55 min',
      note: 'Fuller jugs or a heavier backpack fit this phase. The harder option is fair game.',
      warmup: UPPER_WARMUP,
      exercises: [
        withSets(PULLDOWN, '4 × 10', { use: 'A bath towel, plus a water bottle or can in each hand for the prone pulldown.' }),
        withSets(ROW, '4 × 10'),
        PRESS,
        withSets(RAISE, '4 × 15'),
        FACE_PULL,
        withSets(PLANK_30, '3 × 45 sec'),
      ],
      finish: PHASE2_FINISH,
    },
    3: {
      kind: 'dance',
      name: 'Dance Practice',
      time: '45–60 min',
      guidance: 'No equipment needed. Dance practice. Run the songs you already know and add the next piece.',
    },
    4: {
      kind: 'strength',
      name: 'Home Lower Body',
      time: '~45–55 min',
      note: 'Fuller jugs or a heavier backpack fit this phase. The harder option is fair game.',
      warmup: LOWER_WARMUP,
      exercises: [
        withSets(GOBLET, '4 × 10'),
        withSets(RDL, '4 × 10'),
        LUNGES,
        withSets(BRIDGE, '4 × 15', { use: 'A jug or the backpack on your hips, or your feet up on the couch.' }),
        CALVES,
        withSets(CRUNCH, '3 × 15'),
      ],
      finish: PHASE2_FINISH,
    },
    5: {
      kind: 'dance',
      name: 'Dance Practice',
      time: '60 min',
      guidance: 'No equipment needed. Your main calorie-burning day. Run full songs and keep the energy up.',
    },
    6: {
      kind: 'strength',
      name: 'Home Upper Body (V-Taper)',
      time: '~40 min',
      note: 'This session is here to build the shoulder-to-waist line.',
      warmup: UPPER_WARMUP,
      exercises: [
        withSets(PULLDOWN, '3 × 10'),
        withSets(ROW, '3 × 10'),
        withSets(RAISE, '3 × 15'),
        FACE_PULL,
        INCLINE,
      ],
      finish: null,
    },
  },
};

export function addMonths(iso, n) {
  const d = parseISO(iso);
  const day = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + n);
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(day, last));
  return isoOf(d);
}

export function workoutStartOf(state) {
  const start = state?.workoutStart;
  return isISO(start) ? start : DEFAULT_WORKOUT_START;
}

/** Month 1 begins on the start date. The next month begins on that same day next month. */
export function monthIndex(iso, start = DEFAULT_WORKOUT_START) {
  const begin = isISO(start) ? start : DEFAULT_WORKOUT_START;
  if (!isISO(iso) || iso < begin) return 1;
  let n = 1;
  while (n < 240) {
    if (iso < addMonths(begin, n)) return n;
    n += 1;
  }
  return n;
}

/** Phase 1 is months 1–3. Phase 2 starts the day month 4 begins. */
export function phaseOf(iso, start = DEFAULT_WORKOUT_START) {
  return monthIndex(iso, start) <= 3 ? 1 : 2;
}

export function isWorkoutDay(iso) {
  const wd = weekday(iso);
  return wd >= 1 && wd <= 6;
}

export function sessionFor(iso, start = DEFAULT_WORKOUT_START) {
  if (!isISO(iso)) return null;
  if (!isWorkoutDay(iso)) return RECOVERY;
  return SESSIONS[phaseOf(iso, start)][weekday(iso)];
}

export function stepGoal(iso, start = DEFAULT_WORKOUT_START) {
  const month = monthIndex(iso, start);
  if (month <= 1) return 6000;
  if (month === 2) return 7000;
  if (month === 3) return 8000;
  return 10000;
}

/** Dance-day extra. Phase 1 is the starter choruses. Phase 2 is the band for this month. */
export function danceNotes(iso, start = DEFAULT_WORKOUT_START) {
  const session = sessionFor(iso, start);
  if (!session || session.kind !== 'dance') return null;
  if (phaseOf(iso, start) === 1) return { kind: 'starter', ...STARTER_CHOREO };
  const month = monthIndex(iso, start);
  const band = DANCE_BANDS.find(b => month >= b.from && month <= b.to) || DANCE_BANDS[DANCE_BANDS.length - 1];
  return { kind: 'progression', title: band.title, text: band.text };
}

export function phaseBlurb(phase) {
  if (phase === 1) return 'Phase 1 is the first 3 months: dance on Monday, Wednesday, and Friday, strength on Tuesday and Thursday, and a walk or freestyle on Saturday.';
  return 'Phase 2 starts after 3 months: strength on Tuesday, Thursday, and Saturday, and dance on Monday, Wednesday, and Friday.';
}
