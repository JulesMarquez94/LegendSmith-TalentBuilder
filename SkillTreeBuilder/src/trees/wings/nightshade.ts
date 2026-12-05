import type { ArtifactDef, TreeDef } from '../../talents/types.ts'
import { buff, dot, more, plus, proc, spread, stat, talent } from '../authoring.ts'

// The Wings, damage dealer's pair (Jules, 5 Dec 2026: "wings for healers and then wings for damage dealers, two
// different artifacts, same animation base"). In the game both are the Wings: the body gets smaller and hovers on the
// fairy animations. Dewlight Wings (./dewlight.ts) is the healer's pair.
//
// A caster that poisons: Nightshade Dart, the main attack, hits the enemy nearest your crosshair and adds a stack of
// Nightshade, a poison that ticks harder with every stack, and each dart refreshes them all. Where the Fire Staff
// bursts on crits and the bow shoots, the Wings build a poison up and keep it up. Its tree feeds the poison, spreads
// it, and turns time spent gliding (moving) into a quicker, harder next dart. Venom is its resource: it starts empty
// and every dart gives some (no regeneration), so a 3-point spell takes about 6 sec of darts, like any weapon that
// doesn't refill on its own. This is the Wings' own tree, so it talks in venom.

/** Nightshade Dart's cast before talents. */
const CAST = 1.2

/** Nightshade Dart's hit, not its poison. */
const DART = { all: ['main-attack', 'direct-damage'] } as const

/** The venom Nightshade Dart gives. */
const DART_VENOM = { all: ['main-attack', 'resource'] } as const

/** Nightshade, the poison: damage per stack per tick, ticks a second apart, for this long, up to this many stacks. */
const POISON = { amount: 19, duration: 8, maxStacks: 5 }

/** The poison itself, for talents. */
const NIGHTSHADE = { all: ['main-attack', 'dot'] } as const

/** Glide Strike: the most stacks, and per stack: % faster cast and % more damage on the next dart. */
const GLIDE = { stacks: 3, faster: 34, harder: 15 }

const tree: TreeDef = {
  id: 'nightshade-wings',
  kind: 'artifact',
  role: 'damage',
  color: '#9b6fd6',
  columns: 4,
  pointsPerRow: 2,

  ability: {
    name: 'Nightshade Dart',
    castTime: '1.2 sec cast',
    range: '40 range',
    description:
      'Throw a dart of nightshade at the enemy nearest your crosshair: damage, a stack of a poison that grows with ' +
      'every dart, and venom for your spells.',
  },
  spec: {
    tags: ['main-attack', 'ranged'],
    castTime: CAST,
    range: 40,
    effects: [
      { type: 'damage', amount: 155 },
      dot(POISON.amount, POISON.duration, 1, 'same', { name: 'Nightshade', maxStacks: POISON.maxStacks }),
      // 0.8 of a point: 8 venom.
      { type: 'restore', restore: 0.8 },
    ],
    text:
      'Throw a dart at the enemy nearest your crosshair within {yd(range)} yd for {int(e0.amount)} damage, and add ' +
      "{if e1.stacks > 1}{e1.stacks} stacks{else}a stack{end} of Nightshade: {overTime(e1, ' damage per stack')}, up " +
      'to {e1.maxStacks} stacks. Each dart refreshes every stack. Gives {int(e2.restore)} {resource}.',
  },

  talents: [
    // Row 1
    talent({
      id: 'deadly-nightshade',
      name: 'Deadly Nightshade',
      row: 0,
      col: 0,
      per: [4, 8, 12],
      text: 'Your damage over time deals {}% more.',
      does: (v) => [more('amount', 'dot', v)],
    }),
    talent({
      id: 'venom-sacs',
      name: 'Venom Sacs',
      row: 0,
      col: 1,
      per: [10, 20],
      text: 'Nightshade Dart gives {}% more venom.',
      does: (v) => [more('restore', DART_VENOM, v)],
    }),
    talent({
      id: 'fey-swiftness',
      name: 'Fey Swiftness',
      row: 0,
      col: 3,
      per: [3, 6],
      text: 'You have +{}% haste.',
      does: (v) => [stat('haste', v)],
    }),

    // Row 2
    talent({
      id: 'creeping-venom',
      name: 'Creeping Venom',
      row: 1,
      col: 0,
      requires: 'deadly-nightshade',
      per: [1, 2],
      text: `Nightshade stacks up to {} more times (${POISON.maxStacks + 1}, then ${POISON.maxStacks + 2}).`,
      does: (v) => [plus('maxStacks', NIGHTSHADE, v)],
    }),
    talent({
      id: 'sharp-darts',
      name: 'Sharp Darts',
      row: 1,
      col: 1,
      per: [3, 6],
      text: 'You have +{}% critical chance.',
      does: (v) => [stat('crit', v)],
    }),
    talent({
      id: 'glide-strike',
      name: 'Glide Strike',
      row: 1,
      col: 3,
      requires: 'fey-swiftness',
      text:
        `Every second you spend gliding (moving) gives you a stack of Glide Strike, up to ${GLIDE.stacks}: your next ` +
        `Nightshade Dart casts ${GLIDE.faster}% faster and hits ${GLIDE.harder}% harder for each stack (instant at ` +
        `${GLIDE.stacks}).`,
      does: () => [
        proc('moving', 'moving', [
          buff({
            id: 'glide-strike',
            name: 'Glide Strike',
            duration: Infinity,
            maxStacks: GLIDE.stacks,
            consumeOn: 'main-attack',
            mods: [more('castTime', 'main-attack', -GLIDE.faster), more('amount', DART, GLIDE.harder)],
          }),
        ]),
      ],
    }),

    // Row 3
    talent({
      id: 'wilting',
      name: 'Wilting',
      row: 2,
      col: 0,
      requires: 'creeping-venom',
      per: [3, 6],
      text: 'Nightshade Dart hits {}% harder for each stack of Nightshade on its target.',
      does: (v) => [more('amount', DART, v, { stacksOf: NIGHTSHADE })],
    }),
    talent({
      id: 'virulence',
      name: 'Virulence',
      row: 2,
      col: 1,
      text: 'When Nightshade Dart critically strikes, Nightshade spreads to the nearest enemy within 10 yd without it.',
      does: () => [proc('crit', DART, [spread(NIGHTSHADE, 10)])],
    }),
    talent({
      id: 'fey-precision',
      name: 'Fey Precision',
      row: 2,
      col: 3,
      requires: 'glide-strike',
      per: [5, 10],
      text: 'Your direct damage has +{}% critical chance.',
      does: (v) => [plus('critChance', 'direct-damage', v)],
    }),

    // Row 4: the keystone
    talent({
      id: 'nightbloom',
      name: 'Nightbloom',
      row: 3,
      col: 1,
      requires: 'sharp-darts',
      text:
        'Every fifth Nightshade Dart is instant, adds 2 stacks of Nightshade and gives twice the venom.',
      does: () => [
        // The count starts at 1: the buff comes with the 4th dart and is used up by the 5th, then every fifth.
        proc(
          'cast',
          'main-attack',
          [
            buff({
              id: 'nightbloom',
              name: 'Nightbloom',
              duration: Infinity,
              consumeOn: 'main-attack',
              mods: [more('castTime', 'main-attack', -100), plus('stacks', NIGHTSHADE, 1), more('restore', DART_VENOM, 100)],
            }),
          ],
          { every: 5, startCount: 1 },
        ),
      ],
    }),
  ],
}

export const nightshadeWings: ArtifactDef = {
  id: 'nightshade-wings',
  name: 'Nightshade Wings',
  color: '#9b6fd6',
  role: 'damage',
  reach: 'ranged',
  resource: 'Venom',
  resourceStart: 0,
  // A point of an ability's cost is 10 venom: Doom Bolt's 3 is 30.
  unit: 10,
  traits: [],
  stats: { maxResource: 100, resourceRegen: 0 },
  description:
    "Damage, from range: the damage dealer's Wings (you hover, smaller, on fey wings). Venom starts empty: every " +
    'Nightshade Dart gives 8 and poisons its target a little more.',
  tree,
}
