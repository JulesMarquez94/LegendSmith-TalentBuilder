import { counted, int, sec, yd } from '../../game/format.ts'
import type { TreeDef } from '../../talents/types.ts'
import { apply, damage, more, plus, proc, talent } from '../authoring.ts'

// Rain of Fire (Jules, 29 Nov 2026): the Fire Staff's area channel. Fire falls on every enemy in an area
// around the enemy nearest your crosshair once a second, and each fall takes its mana: the channel pays
// with every tick, so a faster rain spends faster. Like every channel it has no set length; at 2 points a
// fall a full bar lasts about 6 sec (Jules: channels must consume). No talent of a spell gives resource
// back. Its area is a
// quarter smaller than the game's first version (10.4): Wide Storm gives it back. Jules's talents: area
// damage, a cheaper channel, faster falls, a wider area, and the apex Lingering Blaze. The rest is
// Claude's fill. It falls from a staff's call, so it needs one; its talents aim at itself or area damage.

/** Its area before talents: three quarters of the first version's 10.4. */
const RADIUS = 7.8

/** Quickfall: % faster falls per rank, giving a fall every 0.9 or 0.8 sec. */
const QUICK = [100 / 9, 25]

/** Lingering Blaze: seconds it keeps falling after you stop, and the cooldown it then has. */
const LINGER = 3

/** Inferno Crown: every this many falls, a great fireball worth this many falls. */
const CROWN = { every: 5, falls: 3 }

const FALL = 300

export const rainOfFire: TreeDef = {
  id: 'rain-of-fire',
  kind: 'damage',
  role: 'damage',
  madeFor: 'fire-staff',
  needs: 'staff',
  color: '#ff6a2a',
  columns: 4,
  pointsPerRow: 2,

  ability: {
    name: 'Rain of Fire',
    castTime: 'Channel',
    range: '40 range',
    description:
      'Channel: fire falls on every enemy around the enemy nearest your crosshair once a second, each fall taking its mana, until you stop or run out.',
  },
  spec: {
    tags: ['ranged'],
    // 2 points (200 mana) with every fall.
    cost: 2,
    channel: 1,
    channelPay: 'tick',
    range: 40,
    effects: [damage(FALL, 'target', { radius: RADIUS })],
    text: (a) => {
      const e = a.effects[0]
      return (
        `Channel: fire falls on the enemy nearest your crosshair within ${yd(a.range)} yd and every enemy within ` +
        `${yd(e.radius)} yd of it every ${sec(a.channel)} sec, for ${int(e.amount)} damage each. Each fall costs ` +
        `${counted(a.cost, a.resource)}; it runs until you stop it (press it again, move or use another ability) or run out.` +
        (a.linger > 0 ? ` After you stop, it keeps falling for ${sec(a.linger)} sec, for free.` : '')
      )
    },
  },

  talents: [
    // Row 1
    talent({
      id: 'wildfire',
      name: 'Wildfire',
      row: 0,
      col: 0,
      per: [5, 10, 15],
      text: 'Your area damage deals {}% more.',
      does: (v) => [more('amount', 'aoe', v)],
    }),
    talent({
      id: 'lean-clouds',
      name: 'Lean Clouds',
      row: 0,
      col: 1,
      per: [10, 20],
      text: 'Each fall of Rain of Fire costs {}% less.',
      does: (v) => [more('cost', 'rain-of-fire', -v)],
    }),
    talent({
      id: 'quickfall',
      name: 'Quickfall',
      row: 0,
      col: 3,
      per: QUICK,
      text: 'Rain of Fire falls every 0.9/0.8 sec instead of every 1 sec, and takes its @resource that often.',
      does: (v) => [plus('channelRate', 'rain-of-fire', v)],
    }),

    // Row 2
    talent({
      id: 'blistering-heat',
      name: 'Blistering Heat',
      row: 1,
      col: 0,
      requires: 'wildfire',
      per: [4, 8, 12],
      text: 'Rain of Fire has +{}% critical chance.',
      does: (v) => [plus('critChance', 'rain-of-fire', v)],
    }),
    talent({
      id: 'searing-finish',
      name: 'Searing Finish',
      row: 1,
      col: 1,
      requires: 'lean-clouds',
      per: [10, 20],
      text: 'Rain of Fire deals {}% more damage to enemies below 50% health.',
      does: (v) => [more('amount', 'rain-of-fire', v, { targetBelow: 50 })],
    }),
    talent({
      id: 'wide-storm',
      name: 'Wide Storm',
      row: 1,
      col: 3,
      per: [1.3, 2.6],
      text: `Rain of Fire's area is {} yd wider (${RADIUS + 2.6} yd at most).`,
      does: (v) => [plus('radius', 'rain-of-fire', v)],
    }),

    // Row 3
    talent({
      id: 'fire-within',
      name: 'Fire Within',
      row: 2,
      col: 0,
      requires: 'blistering-heat',
      per: [20, 40],
      text: "Rain of Fire's critical strikes deal {}% more damage.",
      does: (v) => [plus('critDamage', 'rain-of-fire', v)],
    }),

    // Row 4: the apex talents
    talent({
      id: 'inferno-crown',
      name: 'Inferno Crown',
      row: 3,
      col: 0,
      requires: 'fire-within',
      text:
        `Every ${CROWN.every}th fall of Rain of Fire brings down a great fireball: ${CROWN.falls} falls' worth ` +
        `(${CROWN.falls * FALL}) to every enemy in its area.`,
      does: () => [
        proc('tick', 'rain-of-fire', [apply(damage(CROWN.falls * FALL, 'target', { radius: RADIUS, name: 'Inferno Crown' }))], {
          every: CROWN.every,
        }),
      ],
    }),
    talent({
      id: 'lingering-blaze',
      name: 'Lingering Blaze',
      row: 3,
      col: 3,
      requires: 'wide-storm',
      text:
        `When you stop channelling Rain of Fire, it keeps falling for ${LINGER} sec, for free, but it then has a ` +
        `${LINGER} sec cooldown.`,
      does: () => [plus('linger', 'rain-of-fire', LINGER), plus('cooldown', 'rain-of-fire', LINGER)],
    }),
  ],
}
