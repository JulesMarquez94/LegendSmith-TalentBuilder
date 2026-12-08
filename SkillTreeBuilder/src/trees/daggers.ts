import type { ArtifactDef,TreeDef } from '../talents/types.ts'
import {
apply,
buff,
damage,
dot,
grant,
more,
plus,
proc,
refund,
restore,
spread,
stat,
talent,
} from './authoring.ts'

// The rogue's artifact and its set (6 Dec 2026): Poison, Fan of Knives and Eviscerate. Combo
// points start empty and Quick Strike (the main attack) builds them. Combo points pay in steps: an
// ability that costs 2 spends 4 or 6 if you have them, and grows with every step (see `combo` on the
// artifact). That's the daggers' rule, not the abilities'. Fan of Knives and Eviscerate are weapon
// strikes for any melee weapon; Poison rides every weapon attack, a bow's arrows too, but no spell.
// Their talents aim only at themselves or at families and tags (direct damage, DoTs, area damage,
// finishers), and only the daggers' own tree talks about steps and combo points. Since 1 Dec 2026, every weapon's full bar is worth the same 10 points and fills at about the same speed:
// the bar holds 10 combo points (was 6) and Quick Strike strikes every 1.5 sec (was 1) for 390 (was 260),
// so a 3-point spell comes about every 6 sec of fighting and Quick Strike's damage a second is unchanged.

// ---------- Twin Daggers: the artifact and its main attack, Quick Strike ----------

const tree: TreeDef = {
  id: 'twin-daggers',
  kind: 'artifact',
  role: 'damage',
  color: '#c8404f',
  columns: 4,
  pointsPerRow: 2,

  ability: {
    name: 'Quick Strike',
    castTime: 'Instant',
    range: '5 range',
    description:
      'Strike the enemy nearest your crosshair, dealing damage and gaining a combo point. Hold the key to keep striking.',
  },
  spec: {
    // Holding the main-attack key repeats it every global cooldown: that is the daggers' auto attack.
    tags: ['main-attack', 'melee', 'weapon'],
    range: 5,
    gcd: 1.5,
    effects: [damage(61), { type: 'restore', restore: 1 }],
    text:
      'Strike the enemy nearest your crosshair within {yd(range)} yd for {int(e0.amount)} damage. ' +
      'Gives {counted(e1.restore)}.',
  },

  talents: [
    // Row 1
    talent({
      id: 'flickering-blades',
      name: 'Flickering Blades',
      row: 0,
      col: 1,
      per: [0.1, 0.2],
      text: "Quick Strike's global cooldown is {} sec shorter, so you build combo points faster.",
      does: (v) => [plus('gcd', 'main-attack', -v)],
    }),
    talent({
      id: 'bandolier',
      name: 'Bandolier',
      row: 0,
      col: 2,
      per: [1, 2],
      text: 'You can hold {} more combo points, so your abilities can take more steps.',
      does: (v) => [stat('maxResource', v)],
    }),
    talent({
      id: 'compounding',
      name: 'Compounding',
      row: 0,
      col: 3,
      per: [15, 30],
      text: 'Each step past the first adds {}% more on top of its own 100%.',
      does: (v) => [stat('comboBonus', v)],
    }),

    // Row 2
    talent({
      id: 'lucky-cut',
      name: 'Lucky Cut',
      row: 1,
      col: 0,
      per: [100],
      text: 'When Quick Strike critically strikes, you have a {}% chance to gain 1 more combo point.',
      does: (v) => [proc('crit', 'main-attack', [restore(1)], { chance: v })],
    }),
    talent({
      id: 'sharp-eyes',
      name: 'Sharp Eyes',
      row: 1,
      col: 1,
      per: [3, 6],
      text: 'You have +{}% critical chance.',
      does: (v) => [stat('crit', v)],
    }),
    talent({
      id: 'adrenaline',
      name: 'Adrenaline',
      row: 1,
      col: 2,
      requires: 'bandolier',
      per: [5, 10],
      text: 'Spending combo points in 3 or more steps at once gives you {}% haste for 6 sec.',
      does: (v) => [
        proc('cast', 'spell', [buff({ id: 'adrenaline', name: 'Adrenaline', duration: 6, stats: { haste: v } })], {
          when: { paidAtLeast: 3 },
        }),
      ],
    }),
    talent({
      id: 'sleight-of-hand',
      name: 'Sleight of Hand',
      row: 1,
      col: 3,
      requires: 'compounding',
      per: [15, 30],
      text: 'Spending combo points in 3 or more steps at once has a {}% chance to give you half of them back.',
      does: (v) => [proc('cast', 'spell', [refund(50)], { chance: v, when: { paidAtLeast: 3 } })],
    }),

    // Row 3
    talent({
      id: 'follow-through',
      name: 'Follow-Through',
      row: 2,
      col: 0,
      per: [15, 30],
      text: 'After you spend combo points, Quick Strike deals {}% more damage for 5 sec.',
      does: (v) => [
        proc('cast', 'spell', [
          buff({ id: 'follow-through', name: 'Follow-Through', duration: 5, mods: [more('amount', 'main-attack', v)] }),
        ]),
      ],
    }),
    talent({
      id: 'restless-hands',
      name: 'Restless Hands',
      row: 2,
      col: 1,
      requires: 'flickering-blades',
      text: 'After you spend combo points in 2 or more steps, your next Quick Strike gives 1 more combo point.',
      does: () => [
        proc(
          'cast',
          'spell',
          [
            buff({
              id: 'restless-hands',
              name: 'Restless Hands',
              duration: 10,
              mods: [plus('restore', { all: ['main-attack', 'resource'] }, 1)],
              consumeOn: 'main-attack',
            }),
          ],
          { when: { paidAtLeast: 2 } },
        ),
      ],
    }),

    // Row 4
    talent({
      id: 'encore',
      name: 'Encore',
      row: 3,
      col: 3,
      requires: 'sleight-of-hand',
      per: [10, 20],
      text: 'Spending combo points in 3 or more steps at once has a {}% chance to make the ability go off again at the same strength, for free.',
      does: (v) => [proc('cast', 'spell', [{ do: 'recast' }], { chance: v, when: { paidAtLeast: 3 } })],
    }),
  ],
}

export const twinDaggers: ArtifactDef = {
  id: 'twin-daggers',
  name: 'Twin Daggers',
  color: '#c8404f',
  role: 'damage',
  reach: 'melee',
  resource: 'Combo points',
  resourceStart: 0,
  combo: true,
  traits: ['blade', 'dagger', 'melee'],
  stats: { maxResource: 10, resourceRegen: 0 },
  description:
    'Damage. Strikes build combo points; every ability that costs some spends as many steps of its cost as you have, ' +
    'growing with each (a cost of 2 spends 4, 6, 8 or 10).',
  tree,
}

// ---------- The abilities: three of these go in the damage slots ----------

// Weapon strikes: any melee weapon can make them ("melee only"), not a bow or a caster's weapon.
const daggers = {
  role: 'damage',
  kind: 'damage',
  madeFor: 'twin-daggers',
  needs: 'melee',
  columns: 4,
  pointsPerRow: 2,
} as const

// ---------- Eviscerate: a finisher of several weapon strikes ----------

/** Each of Eviscerate's strikes. */
const CUT = 34

export const eviscerate: TreeDef = {
  ...daggers,
  id: 'eviscerate',
  color: '#ff5c5c',
  ability: {
    name: 'Eviscerate',
    castTime: 'Instant',
    range: '5 range',
    description: 'Finisher. A flurry of three weapon strikes at the enemy nearest your crosshair. Melee weapons only.',
  },
  spec: {
    tags: ['finisher', 'weapon'],
    cost: 2,
    range: 5,
    effects: [damage(CUT, 'target'), damage(CUT, 'target'), damage(CUT, 'target')],
    text:
      'Finisher. Strikes the enemy nearest your crosshair within {yd(range)} yd three times, ' +
      '{int(e0.amount)} damage each.{if e0.radius > 0} Every enemy within {yd(e0.radius)} yd of it is hit ' +
      'too.{end} Every strike is a weapon attack. Costs {counted(cost)}.',
  },
  talents: [
    talent({
      id: 'brutal-finish',
      name: 'Brutal Finish',
      row: 0,
      col: 0,
      per: [5, 10, 15],
      text: 'Your finishers deal {}% more damage.',
      does: (v) => [more('amount', 'finisher', v)],
    }),
    talent({
      id: 'deep-cuts',
      name: 'Deep Cuts',
      row: 0,
      col: 1,
      per: [4, 8, 12],
      text: 'Your direct damage deals {}% more.',
      does: (v) => [more('amount', 'direct-damage', v)],
    }),
    talent({
      id: 'ruinous-strikes',
      name: 'Ruinous Strikes',
      row: 0,
      col: 3,
      per: [15, 30],
      text: 'Your direct damage has +{}% crit damage.',
      does: (v) => [plus('critDamage', 'direct-damage', v)],
    }),
    talent({
      id: 'precise-cuts',
      name: 'Precise Cuts',
      row: 1,
      col: 0,
      requires: 'brutal-finish',
      per: [5, 10],
      text: "Eviscerate's strikes have +{}% critical chance.",
      does: (v) => [plus('critChance', 'eviscerate', v)],
    }),
    talent({
      id: 'cleaving-finish',
      name: 'Cleaving Finish',
      row: 1,
      col: 2,
      per: [3, 6],
      text: 'Eviscerate also hits every enemy within {} yd of its target.',
      does: (v) => [plus('radius', 'eviscerate', v)],
    }),
    talent({
      id: 'mercy-stroke',
      name: 'Mercy Stroke',
      row: 2,
      col: 1,
      per: [15, 30],
      text: 'Your damage is {}% higher against enemies below 35% health.',
      does: (v) => [more('amount', 'damage', v, { targetBelow: 35 })],
    }),
    talent({
      id: 'red-haze',
      name: 'Red Haze',
      row: 2,
      col: 3,
      per: [5, 10],
      text: 'After a finisher, you have +{}% haste for 6 sec.',
      does: (v) => [
        proc('cast', 'finisher', [buff({ id: 'red-haze', name: 'Red Haze', duration: 6, stats: { haste: v } })]),
      ],
    }),
    talent({
      id: 'gathering-cruelty',
      name: 'Gathering Cruelty',
      row: 3,
      col: 0,
      requires: 'precise-cuts',
      text: 'After every 2 finishers, your next finisher deals 50% more damage.',
      does: () => [
        proc(
          'cast',
          'finisher',
          [
            buff({
              id: 'gathering-cruelty',
              name: 'Gathering Cruelty',
              duration: 30,
              mods: [more('amount', 'finisher', 50)],
              consumeOn: 'finisher',
            }),
          ],
          { every: 2 },
        ),
      ],
    }),
    talent({
      id: 'fourth-cut',
      name: 'Fourth Cut',
      row: 3,
      col: 2,
      requires: 'cleaving-finish',
      text: 'Apex: Eviscerate strikes a fourth time.',
      does: () => [grant('eviscerate', damage(CUT, 'target', { name: 'Fourth Cut' }))],
    }),
  ],
}

// ---------- Fan of Knives: a spin of weapon strikes around you ----------

export const fanOfKnives: TreeDef = {
  ...daggers,
  id: 'fan-of-knives',
  color: '#b9c4d0',
  ability: {
    name: 'Fan of Knives',
    castTime: 'Instant',
    range: '8 yd around you',
    description:
      'Spin with your weapon out, striking every enemy around you as hard as your main attack. Melee weapons only.',
  },
  spec: {
    tags: ['weapon'],
    cost: 2,
    // As hard as Quick Strike, the daggers' main attack ("deals your artifact weapon attack damage around").
    effects: [damage(61, 'self', { radius: 8 })],
    text:
      'Spins with your weapon out, striking every enemy within {yd(e0.radius)} yd of you for ' +
      '{int(e0.amount)} damage. Every hit is a weapon attack, so Poison rides it. Costs {counted(cost)}.',
  },
  talents: [
    talent({
      id: 'whirling-steel',
      name: 'Whirling Steel',
      row: 0,
      col: 0,
      per: [9, 18],
      text: 'Your area damage deals {}% more.',
      does: (v) => [more('amount', 'aoe', v)],
    }),
    talent({
      id: 'long-reach',
      name: 'Long Reach',
      row: 0,
      col: 1,
      per: [2, 4],
      text: 'Your area damage reaches {} yd farther.',
      does: (v) => [plus('radius', 'aoe', v)],
    }),
    talent({
      id: 'needle-points',
      name: 'Needle Points',
      row: 0,
      col: 2,
      per: [5, 10],
      text: 'Your area damage has +{}% critical chance.',
      does: (v) => [plus('critChance', 'aoe', v)],
    }),
    talent({
      id: 'salted-wounds',
      name: 'Salted Wounds',
      row: 1,
      col: 0,
      per: [10, 20],
      text: 'Your area damage deals {}% more to enemies with one of your damage-over-time effects.',
      does: (v) => [more('amount', 'aoe', v, { targetHas: 'dot' })],
    }),
    talent({
      id: 'second-spin',
      name: 'Second Spin',
      row: 1,
      col: 1,
      per: [15, 30],
      text: 'Fan of Knives has a {}% chance to spin a second time, for free.',
      does: (v) => [plus('echo', 'fan-of-knives', v)],
    }),
    talent({
      id: 'light-footwork',
      name: 'Light Footwork',
      row: 1,
      col: 3,
      per: [10, 20],
      text: 'Fan of Knives costs {}% less.',
      does: (v) => [more('cost', 'fan-of-knives', -v)],
    }),
    talent({
      id: 'scattered-blood',
      name: 'Scattered Blood',
      row: 2,
      col: 0,
      requires: 'salted-wounds',
      text:
        'When your area damage hits an enemy with one of your damage-over-time effects, it copies one of them to ' +
        "the nearest enemy within 8 yd that doesn't have it.",
      does: () => [proc('hit', 'aoe', [spread('dot', 8)], { when: { targetHas: 'dot' } })],
    }),
    talent({
      id: 'parting-flourish',
      name: 'Parting Flourish',
      row: 2,
      col: 3,
      requires: 'light-footwork',
      per: [25, 50],
      text: 'Your finishers have a {}% chance to also throw Fan of Knives, for free.',
      does: (v) => [proc('cast', 'finisher', [{ do: 'fire', ability: 'fan-of-knives' }], { chance: v })],
    }),
    talent({
      id: 'edge-tempest',
      name: 'Edge Tempest',
      row: 3,
      col: 1,
      requires: 'second-spin',
      per: [5, 10],
      text: 'Each Fan of Knives makes your area damage deal {}% more for 6 sec, stacking up to 3 times.',
      does: (v) => [
        proc('cast', 'fan-of-knives', [
          buff({
            id: 'edge-tempest',
            name: 'Edge Tempest',
            duration: 6,
            maxStacks: 3,
            mods: [more('amount', 'aoe', v)],
          }),
        ]),
      ],
    }),
    talent({
      id: 'ragged-edges',
      name: 'Ragged Edges',
      row: 3,
      col: 3,
      text: 'Fan of Knives leaves a bleed on every enemy it hits: 4.7 damage every sec for 6 sec.',
      does: () => [
        proc('hit', { all: ['fan-of-knives', 'direct-damage'] }, [
          apply(dot(4.7, 6, 1, 'event', { name: 'Ragged Edges' })),
        ]),
      ],
    }),
  ],
}

// ---------- Poison: passive, your weapon attacks poison ----------

/** Poison's own ticks. */
const VENOM = { all: ['poison', 'dot'] }

/** Weapon attacks: your main attack's hit and weapon strikes (not their bleeds, not spells). */
const WEAPON_HIT = { all: ['weapon', 'direct-damage'] }

export const poison: TreeDef = {
  id: 'poison',
  role: 'damage',
  kind: 'damage',
  madeFor: 'twin-daggers',
  // "it works with actual melee, like the bow ... something where logically you shoot something".
  needs: ['melee', 'bow'],
  color: '#7bd66b',
  columns: 4,
  pointsPerRow: 2,
  ability: {
    name: 'Poison',
    castTime: 'Passive',
    range: 'Your weapon',
    description:
      'Passive. Your weapon attacks poison their target, a damage over time that stacks. Melee weapons and bows; spells never poison.',
  },
  spec: {
    passive: { on: 'hit', match: WEAPON_HIT },
    effects: [dot(3, 8, 1, 'event', { name: 'Poison', maxStacks: 5 })],
    text:
      'Passive. Every hit of your weapon attacks (your main attack with a melee weapon or a bow, and weapon ' +
      'strikes) poisons its target: {int(e0.amount)} damage every {sec(e0.interval)} sec for ' +
      '{sec(e0.duration)} sec, stacking up to {e0.maxStacks} times; every hit refreshes them. Spells never poison.',
  },
  talents: [
    // Row 1
    talent({
      id: 'virulent-toxin',
      name: 'Virulent Toxin',
      row: 0,
      col: 0,
      per: [8, 16, 24],
      text: 'Poison deals {}% more.',
      does: (v) => [more('amount', VENOM, v)],
    }),
    talent({
      id: 'deep-venom',
      name: 'Deep Venom',
      row: 0,
      col: 1,
      per: [1, 2],
      text: 'Poison stacks {} more times.',
      does: (v) => [plus('maxStacks', 'poison', v)],
    }),
    talent({
      id: 'lingering-venom',
      name: 'Lingering Venom',
      row: 0,
      col: 3,
      per: [2, 4],
      text: 'Poison lasts {} sec longer.',
      does: (v) => [plus('duration', 'poison', v)],
    }),

    // Row 2
    talent({
      id: 'envenom',
      name: 'Envenom',
      row: 1,
      col: 0,
      requires: 'virulent-toxin',
      per: [3, 6],
      text: 'Your weapon attacks deal {}% more for each stack of Poison on their target.',
      does: (v) => [more('amount', WEAPON_HIT, v, { stacksOf: 'poison' })],
    }),
    talent({
      id: 'double-dose',
      name: 'Double Dose',
      row: 1,
      col: 1,
      requires: 'deep-venom',
      text: 'Each weapon hit adds 2 stacks of Poison.',
      does: () => [plus('stacks', 'poison', 1)],
    }),
    talent({
      id: 'quick-toxin',
      name: 'Quick Toxin',
      row: 1,
      col: 3,
      per: [10, 20],
      text: 'Poison ticks {}% faster.',
      does: (v) => [more('tickRate', 'poison', v)],
    }),

    // Row 3
    talent({
      id: 'spreading-venom',
      name: 'Spreading Venom',
      row: 2,
      col: 1,
      per: [5, 10],
      text: "Each Poison tick has a {}% chance to spread it to the nearest enemy within 8 yd that doesn't have it.",
      does: (v) => [proc('hit', VENOM, [spread('poison', 8)], { chance: v })],
    }),
    talent({
      id: 'caustic',
      name: 'Caustic',
      row: 2,
      col: 3,
      per: [10, 20],
      text: 'Poison has +{}% critical chance.',
      does: (v) => [plus('critChance', 'poison', v)],
    }),

    // Row 4
    talent({
      id: 'toxic-burst',
      name: 'Toxic Burst',
      row: 3,
      col: 0,
      requires: 'envenom',
      per: [50, 100],
      text: 'Apex: a critical weapon hit adds another stack of Poison {}% of the time.',
      does: (v) => [proc('crit', WEAPON_HIT, [{ do: 'fire', ability: 'poison', at: 'event' }], { chance: v })],
    }),
  ],
}
