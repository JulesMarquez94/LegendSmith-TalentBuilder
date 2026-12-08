import type { TreeDef } from '../../talents/types.ts'
import { apply,buff,dot,more,moreByStat,plus,proc,talent } from '../authoring.ts'

// Inferno Orb (29 Nov 2026): the Fire Staff's big hit, a 4 sec cast. Built in, Overheat: every 16 critical
// strikes of your direct damage give a stack that makes your next Inferno Orb instant: 1 at a time, 3 with Deep Overheat.
// Made for the staff, but any damage weapon can cast it ("selectable on all characters").
// Its tree: crit damage, a cheaper cast, a longer cast for more damage, fewer crits per stack, more
// stacks, and two apex talents: haste after a full cast (Pyre Rush), or always a crit with your crit
// chance turned into damage (Certain Ruin). It throws fire from a staff, so it needs one; its talents
// aim only at itself. No talent of a spell gives resource back: only the weapon's own tree may.

/** Afterburn's burn lasts this long, a tick a second. */
const AFTERBURN = 6

/** Its cast before talents, which Slow Burn's damage is in proportion to. */
const CAST = 4

/** Slow Burn: seconds longer per rank, and its % more damage (a little better than in proportion). */
const SLOW = [0.5, 1]
const SLOW_PCT = [15, 30]

/** Its hit: 1,800 at first, 1,500 on 30 Nov 2026 ("so it not so worth it to cast"), 1,300 on 4 Dec ("the fire orbs
 * does too much damage. So let's reduce that a little bit"), 203 on 5 Dec in the squish (every number ÷6.4, written for level 1). */
const HIT = 203

export const infernoOrb: TreeDef = {
  id: 'inferno-orb',
  reviewed: true,
  bowForm: {
    name: 'Explosive Shot',
    look: "The orb's fire gathers on the arrowhead through a long draw; the arrow bursts in a big explosion on its target.",
  },
  kind: 'damage',
  role: 'damage',
  madeFor: 'fire-staff',
  color: '#ff5a1f',
  columns: 4,
  pointsPerRow: 2,

  ability: {
    name: 'Inferno Orb',
    castTime: '4 sec cast',
    range: '40 range',
    description:
      'Hurl a huge ball of fire at the enemy nearest your crosshair. Every 16 critical strikes of your direct damage make the next one instant (Overheat).',
  },
  spec: {
    tags: ['ranged'],
    cost: 3,
    castTime: CAST,
    range: 40,
    critCharge: { name: 'Overheat', crits: 16, max: 1 },
    effects: [{ type: 'damage', amount: HIT }],
    text:
      'Hurls a huge ball of fire at the enemy nearest your crosshair within {yd(range)} yd for ' +
      '{int(e0.amount)} damage.{if e0.splash > 0} {pct(e0.splash)}% of it splashes onto every other ' +
      'enemy within 8 yd.{end} Costs {counted(cost)}. Overheat: every {critCharge.crits} critical ' +
      'strikes of your direct damage give a stack (up to {critCharge.max}) that makes your next ' +
      'Inferno Orb instant ({sec(castTime)} sec cast otherwise).',
  },

  talents: [
    // Row 1
    talent({
      id: 'white-heat',
      name: 'White Heat',
      row: 0,
      col: 0,
      per: [15, 30, 45],
      text: "Inferno Orb's critical strikes deal {}% more damage.",
      does: (v) => [plus('critDamage', 'inferno-orb', v)],
    }),
    talent({
      id: 'lean-burn',
      name: 'Lean Burn',
      row: 0,
      col: 1,
      per: [15, 30],
      text: 'Inferno Orb costs {}% less.',
      does: (v) => [more('cost', 'inferno-orb', -v)],
    }),
    talent({
      id: 'slow-burn',
      name: 'Slow Burn',
      row: 0,
      col: 3,
      per: SLOW,
      text: `Inferno Orb takes {} sec longer to cast and deals ${SLOW_PCT.join('/')}% more damage.`,
      does: (v) => [plus('castTime', 'inferno-orb', v), more('amount', 'inferno-orb', SLOW_PCT[SLOW.indexOf(v)])],
    }),

    // Row 2
    talent({
      id: 'afterburn',
      name: 'Afterburn',
      row: 1,
      col: 0,
      requires: 'white-heat',
      per: [15, 30],
      text: `Inferno Orb's target burns for {}% of the hit over ${AFTERBURN} sec.`,
      does: (v) => [
        proc('hit', { all: ['inferno-orb', 'direct-damage'] }, [
          apply(dot(0, AFTERBURN, 1, 'event', { name: 'Afterburn', fixedDuration: true }), { pct: v / AFTERBURN, of: 'amount' }),
        ]),
      ],
    }),
    talent({
      id: 'quick-ignition',
      name: 'Quick Ignition',
      row: 1,
      col: 1,
      per: [1, 2],
      text: 'Overheat needs {} fewer critical strikes for each stack (16: 15 or 14).',
      does: (v) => [plus('chargeCrits', 'inferno-orb', -v)],
    }),
    talent({
      id: 'searing-burst',
      name: 'Searing Burst',
      row: 1,
      col: 2,
      per: [10, 20, 30],
      text: '{}% of each Inferno Orb hit splashes onto every other enemy within 8 yd of its target.',
      does: (v) => [plus('splash', 'inferno-orb', v)],
    }),

    // Row 3
    talent({
      id: 'deep-overheat',
      name: 'Deep Overheat',
      row: 2,
      col: 1,
      requires: 'quick-ignition',
      per: [1, 2],
      text: 'Overheat holds {} more stacks (2 or 3).',
      does: (v) => [plus('chargeMax', 'inferno-orb', v)],
    }),

    // Row 4: the two apex talents
    talent({
      id: 'certain-ruin',
      name: 'Certain Ruin',
      row: 3,
      col: 0,
      requires: 'afterburn',
      text:
        'Inferno Orb always critically strikes. Your critical chance raises its damage by as much instead ' +
        '(25% critical chance: 25% more damage).',
      does: () => [plus('critChance', 'inferno-orb', 100), moreByStat('amount', 'inferno-orb', 'crit')],
    }),
    talent({
      id: 'pyre-rush',
      name: 'Pyre Rush',
      row: 3,
      col: 3,
      requires: 'slow-burn',
      text: 'When you cast Inferno Orb in full (not made instant), you gain 40% haste for 8 sec.',
      does: () => [
        proc('cast', 'inferno-orb', [buff({ id: 'pyre-rush', name: 'Pyre Rush', duration: 8, stats: { haste: 40 } })], {
          when: { fullCast: true },
        }),
      ],
    }),
  ],
}
