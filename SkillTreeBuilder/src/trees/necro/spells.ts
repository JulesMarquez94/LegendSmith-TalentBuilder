import { ranks } from '../../game/format.ts'
import type { EffectSpec } from '../../game/types.ts'
import type { TreeDef } from '../../talents/types.ts'
import {
buff,
cooldown,
damage,
dot,
grant,
hostileZone,
more,
moreByStat,
plus,
proc,
talent,
} from '../authoring.ts'

// The cultist's spells: with Plague, the one-handed sword's set (6 Dec 2026: the sword "has
// Plague, Miasma and Harvest"). They fit any damage weapon and cost whatever it holds (blood on the
// sword, imps on the book, combo points on the daggers), so their talents never lean on one weapon:
// they aim at their own ability or at families (DoTs, direct damage, area damage, zones), never at
// another ability or at imps, and give resource back as a share of what the cast cost.

const book = {
  role: 'damage',
  kind: 'damage',
  madeFor: 'blightblade',
  columns: 4,
  pointsPerRow: 2,
} as const

// ---------- Harvest: damage per DoT on every afflicted enemy ----------

/** Harvest's own hits, not their splash. */
const HARVEST_HIT = { all: ['harvest', 'direct-damage'] } as const

/** Lone Reaper's bonuses when Harvest hits only one enemy: more damage, and more splash. */
const LONE = [20, 40]
const LONE_SPLASH = [50, 100]

export const harvest: TreeDef = {
  ...book,
  id: 'harvest',
  bowForm: {
    name: 'Reaping Shot',
    look: "One arrow splits in the air into spectral scythe blades, one for every afflicted enemy.",
  },
  reviewed: true,
  color: '#b8e04a',
  ability: {
    name: 'Harvest',
    castTime: 'Instant',
    range: '40 range',
    description: 'Every enemy with your damage-over-time effects takes damage for each one on it.',
  },
  spec: {
    // No cooldown: its cost is the only limit on how often you Harvest.
    cost: 5,
    range: 40,
    effects: [damage(86, 'afflicted', { perEffect: 'dot' })],
    text:
      'Every enemy within {yd(range)} yd takes {int(e0.amount)} damage for each of your ' +
      'damage-over-time effects on it. Three DoTs, three times the damage. {if autocast > 0}Goes off ' +
      'on its own every {sec(autocast)} sec, for free.{else}Costs {counted(cost)}.{end}',
  },
  talents: [
    // Row 1
    talent({
      id: 'bountiful-harvest',
      name: 'Bountiful Harvest',
      row: 0,
      col: 0,
      per: [5, 10, 15],
      text: 'Harvest deals {}% more for each of your damage-over-time effects on its target.',
      does: (v) => [more('amount', HARVEST_HIT, v, { each: 'dot' })],
    }),
    talent({
      id: 'keen-scythe',
      name: 'Keen Scythe',
      row: 0,
      col: 1,
      per: [10, 20, 30],
      text: 'Harvest deals {}% more damage.',
      does: (v) => [more('amount', HARVEST_HIT, v)],
    }),
    talent({
      id: 'reapers-due',
      name: "Reaper's Due",
      row: 0,
      col: 3,
      text: 'Harvest costs 20% less.',
      does: () => [more('cost', 'harvest', -20)],
    }),

    // Row 2
    talent({
      id: 'chaff',
      name: 'Chaff',
      row: 1,
      col: 0,
      requires: 'bountiful-harvest',
      per: [10, 20],
      text: 'Each hit of Harvest splashes {}% of its damage onto every other enemy within 8 yd of the one it hit.',
      does: (v) => [plus('splash', HARVEST_HIT, v)],
    }),
    talent({
      id: 'ripening',
      name: 'Ripening',
      row: 1,
      col: 1,
      requires: 'keen-scythe',
      text: 'Potency also raises Harvest’s damage, by the same %.',
      does: () => [moreByStat('amount', HARVEST_HIT, 'potency')],
    }),
    talent({
      id: 'reaping',
      name: 'Reaping',
      row: 1,
      col: 2,
      per: [0.5, 1],
      text:
        'Each tick of your damage over time adds {}% to your next Harvest’s damage, stacking up to 100 times. ' +
        'Harvest uses them up.',
      does: (v) => [
        proc('hit', 'dot', [
          buff({
            id: 'reaping',
            name: 'Reaping',
            duration: Infinity,
            maxStacks: 100,
            consumeOn: 'harvest',
            mods: [more('amount', HARVEST_HIT, v)],
          }),
        ]),
      ],
    }),

    // Row 3
    talent({
      id: 'lone-reaper',
      name: 'Lone Reaper',
      row: 2,
      col: 0,
      requires: 'chaff',
      per: LONE,
      text: `When Harvest hits only one enemy, it deals {}% more and splashes ${ranks(LONE_SPLASH)}% more.`,
      does: (v) => [
        more('amount', HARVEST_HIT, v, { single: true }),
        plus('soloSplash', HARVEST_HIT, LONE_SPLASH[LONE.indexOf(v)]),
      ],
    }),
    talent({
      id: 'windfall',
      name: 'Windfall',
      row: 2,
      col: 3,
      requires: 'reapers-due',
      per: [2, 4, 6],
      text:
        'Each tick of your damage over time has a {}% chance to make your next Harvest free. ' +
        'Can’t happen more than once every 20 sec.',
      does: (v) => [
        proc('hit', 'dot', [
          buff({
            id: 'windfall',
            name: 'Windfall',
            duration: Infinity,
            consumeOn: 'harvest',
            mods: [more('cost', 'harvest', -100)],
          }),
        ], { chance: v, cooldown: 20 }),
      ],
    }),

    // Row 4
    talent({
      id: 'endless-harvest',
      name: 'Endless Harvest',
      row: 3,
      col: 2,
      requires: 'reaping',
      text: 'Harvest becomes a passive: it goes off on its own every 10 sec, for free.',
      does: () => [plus('autocast', 'harvest', 10)],
    }),
  ],
}

// ---------- Miasma: a cloud that stacks Pox on everyone inside ----------

/** Miasma's Pox, from the cloud or from Emanation: the same stacks either way. */
const POX = { all: ['miasma', 'dot'] } as const
const MIASMA_RADIUS = 8
const pox = (target: 'event' | 'self', extra: Partial<EffectSpec> = {}) =>
  dot(2.3, 18, 1, target, { name: 'Pox', key: 'miasma:pox', rolling: true, ...extra })

export const miasma: TreeDef = {
  ...book,
  id: 'miasma',
  bowForm: {
    name: 'Miasma Arrow',
    look: "An arrow shot high that bursts over the target into the choking cloud.",
  },
  reviewed: true,
  color: '#9b7fd1',
  ability: {
    name: 'Miasma',
    castTime: 'Instant',
    range: '40 range',
    cooldown: '30 sec cooldown',
    description: 'Fill the ground around an enemy with a cloud that gives everyone inside a stack of Pox every second.',
  },
  spec: {
    cost: 5,
    cooldown: 30,
    range: 40,
    effects: [hostileZone(0, 3, 1, MIASMA_RADIUS, { name: 'Miasma', inflicts: pox('event') })],
    text:
      '{if autocast > 0}Miasma emanates from you: every {sec(autocast)} sec, every enemy within ' +
      '{yd(auto.radius)} yd of you gets {if auto.stacks > 1}{auto.stacks} stacks{else}a stack{end} of ' +
      "Pox, for free. Pox deals {overTime(zone.inflicts, ' damage per stack')}, each stack on its own " +
      'timer.{else}Fills a {yd(zone.radius)} yd area around the enemy nearest your crosshair with ' +
      'Miasma for {sec(zone.duration)} sec. Every {sec(zone.interval)} sec, every enemy inside gets ' +
      '{if zone.inflicts.stacks > 1}{zone.inflicts.stacks} stacks{else}a stack{end} of Pox. Pox deals ' +
      "{overTime(zone.inflicts, ' damage per stack')}, each stack on its own timer. Costs " +
      '{counted(cost)}.{end}',
  },
  talents: [
    // Row 1
    talent({
      id: 'restless-fog',
      name: 'Restless Fog',
      row: 0,
      col: 0,
      per: [0.3, 0.6],
      text: "Each tick of your damage over time has a 6% chance to take {} sec off Miasma's cooldown.",
      does: (v) => [proc('hit', 'dot', [cooldown('miasma', v)], { chance: 6 })],
    }),
    talent({
      id: 'lingering-pox',
      name: 'Lingering Pox',
      row: 0,
      col: 1,
      per: [3, 6, 9],
      text: 'Each stack of Pox lasts {} sec longer.',
      does: (v) => [plus('duration', POX, v)],
    }),
    talent({
      id: 'clinging-cloud',
      name: 'Clinging Cloud',
      row: 0,
      col: 3,
      per: [2, 4],
      text: "Miasma's area is {} yd wider, and it follows the enemy it was placed on.",
      does: (v) => [plus('radius', 'miasma', v), plus('follow', { all: ['miasma', 'zone'] }, 1)],
    }),

    // Row 2
    talent({
      id: 'virulent-pox',
      name: 'Virulent Pox',
      row: 1,
      col: 0,
      per: [10, 20, 30],
      text: 'Pox deals {}% more damage.',
      does: (v) => [more('amount', POX, v)],
    }),
    talent({
      id: 'concentrated-pox',
      name: 'Concentrated Pox',
      row: 1,
      col: 1,
      requires: 'lingering-pox',
      per: [15, 30],
      text: 'Pox deals {}% more damage while it’s on only one enemy.',
      does: (v) => [more('amount', POX, v, { alone: POX })],
    }),
    talent({
      id: 'noxious-burst',
      name: 'Noxious Burst',
      row: 1,
      col: 3,
      requires: 'clinging-cloud',
      per: [31, 63],
      text: 'Miasma also deals {} damage to every enemy in its area when you place it.',
      does: (v) => [grant('miasma', damage(v, 'target', { radius: MIASMA_RADIUS, name: 'Noxious Burst' }))],
    }),

    // Row 3
    talent({
      id: 'thickening-fog',
      name: 'Thickening Fog',
      row: 2,
      col: 0,
      text: 'Miasma lasts 1 sec longer.',
      does: () => [plus('duration', { all: ['miasma', 'zone'] }, 1)],
    }),
    talent({
      id: 'choking-burst',
      name: 'Choking Burst',
      row: 2,
      col: 3,
      requires: 'noxious-burst',
      per: [4, 8],
      text: "Miasma's direct damage deals {}% more for each stack of Pox on the enemy it hits.",
      does: (v) => [more('amount', { all: ['miasma', 'direct-damage'] }, v, { stacksOf: POX })],
    }),

    // Row 4: a choice, one or the other
    talent({
      id: 'emanation',
      name: 'Emanation',
      row: 3,
      col: 1,
      excludes: 'quickening-pulse',
      text:
        'Miasma emanates from you instead of being cast: every 10 sec, every enemy within 8 yd of you gets a stack of ' +
        'Pox, for free.',
      does: () => [
        plus('autocast', 'miasma', 10),
        grant('miasma', pox('self', { radius: MIASMA_RADIUS, auto: true })),
      ],
    }),
    talent({
      id: 'quickening-pulse',
      name: 'Quickening Pulse',
      row: 3,
      col: 2,
      excludes: 'emanation',
      text: 'Miasma gives Pox twice as often: every 0.5 sec.',
      does: () => [more('tickRate', { all: ['miasma', 'zone'] }, 100)],
    }),
  ],
}
