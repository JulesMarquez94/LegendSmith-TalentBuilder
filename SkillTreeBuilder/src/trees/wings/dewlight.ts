import type { ArtifactDef, TreeDef } from '../../talents/types.ts'
import { apply, buff, heal, hot, more, plus, proc, restore, stat, talent } from '../authoring.ts'

// The Wings, healer's pair (Jules, 5 Dec 2026: "wings for healers and then wings for damage dealers, two different
// artifacts, same animation base"). In the game both are the Wings: the body gets smaller and hovers on the fairy
// animations. Nightshade Wings (./nightshade.ts) is the damage dealer's pair.
//
// Where the Lifewarden Staff heals after the damage and the Tome of Dawn wards before it, Dewlight Wings keeps a
// gentle heal over time on everyone: Moonmote, the main attack, strikes an enemy and sends a mote of moonlight to
// the lowest-health ally that doesn't have one yet. Its tree also heals while you glide, which the other healers
// can't, and turns time spent moving into a faster next heal. Dew is its resource: it starts full and refills on
// its own; Moonmote gives none back (Dewfall, the keystone, does). This is the Wings' own tree, so it talks in dew.

/** Moonmote's cast before talents. */
const CAST = 1.5

/** Moonmote's mote: the heal over time it sends to an ally. */
const MOTE = { all: ['main-attack', 'hot'] } as const

/** The mote: healing per tick, ticks a second apart, for this long. */
const MOTE_HEAL = { amount: 75, duration: 6 }

/** Windborne: % faster for each second of gliding, so the next heal is instant after 4. */
const WINDBORNE = 25

const tree: TreeDef = {
  id: 'dewlight-wings',
  kind: 'artifact',
  role: 'healer',
  color: '#b9e8a4',
  columns: 4,
  pointsPerRow: 2,

  ability: {
    name: 'Moonmote',
    castTime: '1.5 sec cast',
    range: '40 range',
    description:
      'Strike the enemy nearest your crosshair with moonlight, and send a mote to the lowest-health ally without one: ' +
      'a gentle heal over time.',
  },
  spec: {
    tags: ['main-attack'],
    castTime: CAST,
    range: 40,
    effects: [
      { type: 'damage', amount: 255 },
      hot(MOTE_HEAL.amount, MOTE_HEAL.duration, 1, 'lowest-missing', { name: 'Moonmote' }),
    ],
    text:
      'Strike the enemy nearest your crosshair within {yd(range)} yd for {int(e0.amount)} damage, and send a mote of ' +
      'moonlight to {if e1.targets > 1}the {e1.targets} lowest-health allies{else}the lowest-health ally{end} in range ' +
      "that doesn't have one yet: {overTime(e1, ' healing')}.",
  },

  talents: [
    // Row 1
    talent({
      id: 'dewdrops',
      name: 'Dewdrops',
      row: 0,
      col: 0,
      per: [5, 10],
      text: 'Your heals over time heal {}% more.',
      does: (v) => [more('amount', 'hot', v)],
    }),
    talent({
      id: 'deep-dew',
      name: 'Deep Dew',
      row: 0,
      col: 1,
      per: [100, 200, 300],
      text: 'Raises your maximum dew by {}.',
      does: (v) => [stat('maxResource', v)],
    }),
    talent({
      id: 'quick-wings',
      name: 'Quick Wings',
      row: 0,
      col: 3,
      per: [3, 6],
      text: 'You have +{}% haste.',
      does: (v) => [stat('haste', v)],
    }),

    // Row 2
    talent({
      id: 'lingering-light',
      name: 'Lingering Light',
      row: 1,
      col: 0,
      requires: 'dewdrops',
      per: [2, 4],
      text: "Moonmote's mote heals for {} sec longer.",
      does: (v) => [plus('duration', MOTE, v)],
    }),
    talent({
      id: 'morning-mist',
      name: 'Morning Mist',
      row: 1,
      col: 1,
      requires: 'deep-dew',
      per: [1, 2],
      text: 'You regenerate {} more dew per sec.',
      does: (v) => [stat('resourceRegen', v)],
    }),
    talent({
      id: 'glide-grace',
      name: 'Glide Grace',
      row: 1,
      col: 3,
      requires: 'quick-wings',
      per: [75, 150],
      text: 'Every second you spend gliding (moving) heals the lowest-health ally in range for {}.',
      does: (v) => [proc('moving', 'moving', [apply(heal(v, 'lowest', { name: 'Glide Grace' }))])],
    }),

    // Row 3
    talent({
      id: 'twin-motes',
      name: 'Twin Motes',
      row: 2,
      col: 0,
      requires: 'lingering-light',
      text: 'Moonmote sends a mote to 2 allies.',
      does: () => [plus('targets', MOTE, 1)],
    }),
    talent({
      id: 'bright-petals',
      name: 'Bright Petals',
      row: 2,
      col: 1,
      per: [3, 6],
      text: 'You have +{}% critical chance.',
      does: (v) => [stat('crit', v)],
    }),
    talent({
      id: 'windborne',
      name: 'Windborne',
      row: 2,
      col: 3,
      requires: 'glide-grace',
      text:
        `Every second you spend gliding gives you a stack of Windborne: your next heal spell casts ${WINDBORNE}% faster ` +
        `for each stack, and instantly at ${100 / WINDBORNE}.`,
      does: () => [
        proc('moving', 'moving', [
          buff({
            id: 'windborne',
            name: 'Windborne',
            duration: Infinity,
            maxStacks: 100 / WINDBORNE,
            consumeOn: 'heal',
            mods: [more('castTime', 'heal', -WINDBORNE)],
          }),
        ]),
      ],
    }),

    // Row 4: the keystone
    talent({
      id: 'dewfall',
      name: 'Dewfall',
      row: 3,
      col: 1,
      requires: 'bright-petals',
      text:
        "When a Moonmote's mote heals to its end, it lands 2 sec of its healing once more, and you regain 10 dew.",
      does: () => [proc('expire', MOTE, [{ do: 'burst', seconds: 2 }, restore(10)])],
    }),
  ],
}

export const dewlightWings: ArtifactDef = {
  id: 'dewlight-wings',
  name: 'Dewlight Wings',
  color: '#b9e8a4',
  role: 'healer',
  reach: 'ranged',
  resource: 'Dew',
  traits: [],
  stats: { maxResource: 800, resourceRegen: 18 },
  description:
    "Healer, from range: the healer's Wings (you hover, smaller, on fey wings). Moonmote, the main attack, keeps " +
    'a heal over time on your allies. Dew starts full and refills on its own, 18 a second.',
  tree,
}
