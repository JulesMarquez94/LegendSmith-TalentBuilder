import { ranks } from '../game/format.ts'
import type { TreeDef } from '../talents/types.ts'
import { dot,more,plus,proc,spread,talent } from './authoring.ts'

// From "Plague - Skill Tree.pptx". Rows and columns start at 0.
// Per-rank values go in braces, one per rank: "{0.5/1/1.5}". The deck's X values are filled in here,
// and its "your plagues" talents that only raise a number now raise every damage-over-time effect,
// so they help Miasma's Pox and the other DoTs too.

const VOLATILE_SHORTEN = [0.5, 1, 1.5]
const VOLATILE_DAMAGE = [1, 2, 3]
const TERMINAL_INTERVAL = [0.8, 0.6, 0.4]

export const plague: TreeDef = {
  id: 'plague',
  bowForm: {
    name: 'Plague Arrow',
    look: "Each arrow carries the next sickness (rot-green for Pox, black for Blight, sickly yellow for Malady) and bursts into spores on its target.",
  },
  reviewed: true,
  kind: 'damage',
  role: 'damage',
  madeFor: 'blightblade',
  color: '#7ccf3a',
  columns: 4,
  pointsPerRow: 2,

  ability: {
    name: 'Plague',
    castTime: 'Instant',
    range: '40 range',
    description: 'Plague the target. This ability rotates between inflicting Pox, Blight and Malady after each use.',
  },
  effects: [
    {
      name: 'Pox',
      castTime: 'Instant',
      range: '40 range',
      description: 'Plague the target, causing 14 Decay damage every sec for 12 sec.',
    },
    {
      name: 'Blight',
      castTime: 'Instant',
      range: '40 range',
      description: 'Plague the target, causing 11 Decay damage every sec for 18 sec.',
    },
    {
      name: 'Malady',
      castTime: 'Instant',
      range: '40 range',
      description: 'Plague the target, causing 8.6 Decay damage every sec for 24 sec.',
    },
  ],
  spec: {
    // Free on any weapon: the one spell of the book that costs nothing.
    range: 40,
    cycle: true,
    effects: [
      dot(14, 12, 1, 'target', { name: 'Pox' }),
      dot(11, 18, 1, 'target', { name: 'Blight' }),
      dot(8.6, 24, 1, 'target', { name: 'Malady' }),
    ],
    text:
      'Plague the enemy nearest your crosshair within {yd(range)} yd. Each use inflicts the next of ' +
      "{e0.name} ({overTime(e0, ' damage')}), {e1.name} ({overTime(e1, ' damage')}) and {e2.name} " +
      "({overTime(e2, ' damage')}). Costs nothing.",
  },

  talents: [
    // Row 1
    talent({
      id: 'lasting-plagues',
      name: 'Lasting Plagues',
      row: 0,
      col: 1,
      per: [3, 6],
      text: 'Increases the duration of your damage-over-time effects by {} sec.',
      does: (v) => [plus('duration', 'dot', v)],
    }),
    talent({
      id: 'potent-plagues',
      name: 'Potent Plagues',
      row: 0,
      col: 2,
      per: [9, 18],
      text: 'Increases the damage of your damage-over-time effects by {}%.',
      does: (v) => [more('amount', 'dot', v)],
    }),

    // Row 2
    talent({
      id: 'pandemic',
      name: 'Pandemic',
      row: 1,
      col: 0,
      text: 'Your direct damage to a target with a plague spreads a fresh plague to one enemy within 15 yd that does not have one.',
      does: () => [proc('hit', 'direct-damage', [spread('plague', 15)], { when: { targetHas: 'plague' } })],
    }),
    {
      id: 'volatile-plague',
      name: 'Volatile Plague',
      row: 1,
      col: 1,
      maxRank: 3,
      description:
        `Dealing direct damage shortens the duration of your plagues by ${ranks(VOLATILE_SHORTEN)} sec ` +
        `and instantly deals ${ranks(VOLATILE_DAMAGE)} sec worth of damage.`,
      effects: (rank) => [
        proc('hit', 'direct-damage', [
          { do: 'pulse', match: 'plague', seconds: VOLATILE_DAMAGE[rank - 1] },
          { do: 'extend', match: 'plague', seconds: -VOLATILE_SHORTEN[rank - 1], scope: 'event' },
        ]),
      ],
    },

    // Row 3
    talent({
      id: 'critical-condition',
      name: 'Critical Condition',
      row: 2,
      col: 0,
      // 4 Dec 2026 ("reduce this to 1 second every time you crit"): 2 sec worth -> 1.
      text: 'Whenever you critically strike a target with direct damage, your plagues on it instantly deal 1 sec worth of damage.',
      does: () => [proc('crit', 'direct-damage', [{ do: 'pulse', match: 'plague', seconds: 1 }])],
    }),
    talent({
      id: 'aggravating',
      name: 'Aggravating',
      row: 2,
      col: 2,
      requires: 'potent-plagues',
      per: [0.3, 0.6],
      text: 'Direct damage extends the duration of your plagues by {} sec.',
      does: (v) => [proc('hit', 'direct-damage', [{ do: 'extend', match: 'plague', seconds: v, scope: 'event' }])],
    }),

    // Row 4
    {
      id: 'terminal',
      name: 'Terminal',
      row: 3,
      col: 0,
      maxRank: 3,
      description: `Your damage-over-time effects deal their damage every ${ranks(TERMINAL_INTERVAL)} sec instead of every 1 sec.`,
      // Every 0.8 sec instead of 1 is 25% faster ticking; 0.6 is 67%, 0.4 is 150%.
      effects: (rank) => [more('tickRate', 'dot', (1 / TERMINAL_INTERVAL[rank - 1] - 1) * 100)],
    },
    talent({
      id: 'bursting-sores',
      name: 'Bursting Sores',
      row: 3,
      col: 1,
      requires: 'volatile-plague',
      text: 'When a plague ends, the target takes damage equal to 20 sec worth of damage.',
      does: () => [proc('expire', 'plague', [{ do: 'burst', seconds: 20 }])],
    }),
    talent({
      id: 'convalescence',
      name: 'Convalescence',
      row: 3,
      col: 3,
      requires: 'aggravating',
      per: [2, 4, 6],
      text: 'Targets take {}% increased damage from you for each unique damage-over-time effect.',
      does: (v) => [more('amount', 'damage', v, { each: 'dot' })],
    }),
  ],
}
