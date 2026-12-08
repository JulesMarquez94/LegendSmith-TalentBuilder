import type { ArtifactDef,TreeDef } from '../../talents/types.ts'
import { apply,buff,dot,more,plus,proc,restore,stat,talent } from '../authoring.ts'

// The Fire Staff: the ranged caster's artifact, on mana. Mana starts empty and regenerates only in
// combat, so every fight opens with Fireballs. Most of the mana comes from that regeneration; each
// Fireball adds a little. The staff's tree pulls three ways: crits (up to a guaranteed crit on every
// third Fireball), mana (more regeneration, mana back from crits, and Bellows at the end: every Fireball
// hit stokes your regeneration) and fire damage (a burn after crits, bigger crits).
//
// Pacing (29 Nov 2026; `game/sim/pacing.ts` measures it): a 3-point spell takes about 6 sec of
// combat to afford on most weapons, and about 7 on this one, since its mana keeps coming while you do
// something else. A point is 100 mana (`unit`), so 3 points are 300: 27 a second plus 35 per Fireball
// (6 Dec 2026: Fireball a 2 sec cast, its mana a bigger share; was 30 a second plus 20 per 1.5 sec Fireball).
// Talents raise generation by 50% at most, so the best build in this tree gets there in no less than
// about 4.7 sec. This is the staff's own tree, so it talks in mana.

/** Fireball's cast before talents (6 Dec 2026: 2 sec; was 1.5). */
const CAST = 2

/** Fireball's hit, not the burn Cinders leaves. */
const FIREBALL = { all: ['main-attack', 'direct-damage'] } as const

/** Cinders' burn lasts this long, a tick a second. */
const BURN = 4

/** Banked Embers lasts this long from the start of each fight. */
const BANKED = 6

/** Bellows: mana per sec per stack, and the most stacks. */
const BELLOWS = { perStack: 2, stacks: 5 }

const tree: TreeDef = {
  id: 'fire-staff',
  reviewed: true,
  kind: 'artifact',
  role: 'damage',
  color: '#e8673a',
  columns: 4,
  pointsPerRow: 2,

  ability: {
    name: 'Fireball',
    castTime: '2 sec cast',
    range: '40 range',
    description: 'Hurl a ball of fire at the enemy nearest your crosshair, dealing damage and restoring a little mana.',
  },
  spec: {
    tags: ['main-attack', 'ranged'],
    castTime: CAST,
    range: 40,
    // 0.35 of a point: 35 mana. The hit grew with the cast (52 in 1.5 sec), so the staff deals as much a second.
    effects: [{ type: 'damage', amount: 69 }, { type: 'restore', restore: 0.35 }],
    text:
      'Hurl a ball of fire at the enemy nearest your crosshair within {yd(range)} yd for ' +
      '{int(e0.amount)} damage. Restores {int(e1.restore)} mana.',
  },

  talents: [
    // Row 1
    talent({
      id: 'kindling',
      name: 'Kindling',
      row: 0,
      col: 0,
      per: [3, 6],
      text: 'You have +{}% critical chance.',
      does: (v) => [stat('crit', v)],
    }),
    talent({
      id: 'smoulder',
      name: 'Smoulder',
      row: 0,
      col: 1,
      per: [2, 4],
      text: 'In combat, you regenerate {} more mana per sec.',
      does: (v) => [stat('resourceRegen', v)],
    }),
    talent({
      id: 'searing-heat',
      name: 'Searing Heat',
      row: 0,
      col: 3,
      per: [4, 8, 12],
      text: 'Your direct damage deals {}% more.',
      does: (v) => [more('amount', 'direct-damage', v)],
    }),

    // Row 2
    talent({
      id: 'fire-sight',
      name: 'Fire Sight',
      row: 1,
      col: 0,
      requires: 'kindling',
      per: [4, 8],
      text: 'Your direct damage has +{}% critical chance.',
      does: (v) => [plus('critChance', 'direct-damage', v)],
    }),
    talent({
      id: 'banked-embers',
      name: 'Banked Embers',
      row: 1,
      col: 1,
      requires: 'smoulder',
      per: [8, 15],
      text: `For the first ${BANKED} sec of each fight, you regenerate {} more mana per sec: a quicker start.`,
      does: (v) => [
        proc('engage', 'engage', [
          buff({ id: 'banked-embers', name: 'Banked Embers', duration: BANKED, stats: { resourceRegen: v } }),
        ]),
      ],
    }),
    talent({
      id: 'cinders',
      name: 'Cinders',
      row: 1,
      col: 3,
      requires: 'searing-heat',
      per: [20, 40],
      text: `When Fireball critically strikes, its target burns for {}% of the hit over ${BURN} sec.`,
      does: (v) => [
        proc('crit', FIREBALL, [
          apply(dot(0, BURN, 1, 'event', { name: 'Cinders', fixedDuration: true }), { pct: v / BURN, of: 'amount' }),
        ]),
      ],
    }),

    // Row 3
    talent({
      id: 'flame-cadence',
      name: 'Flame Cadence',
      row: 2,
      col: 0,
      requires: 'fire-sight',
      text: 'Every third Fireball is instant and certain to critically strike.',
      does: () => [
        // The count starts at 1: the buff comes with the 2nd Fireball and is used up by the 3rd, then every third.
        proc(
          'cast',
          'main-attack',
          [
            buff({
              id: 'flame-cadence',
              name: 'Flame Cadence',
              duration: Infinity,
              consumeOn: 'main-attack',
              mods: [more('castTime', 'main-attack', -100), plus('critChance', 'main-attack', 100)],
            }),
          ],
          { every: 3, startCount: 1 },
        ),
      ],
    }),
    talent({
      id: 'ember-siphon',
      name: 'Ember Siphon',
      row: 2,
      col: 1,
      per: [8, 15],
      text: 'Whenever your damage critically strikes, you regain {} mana, at most once a second.',
      does: (v) => [proc('crit', 'damage', [restore(v)], { cooldown: 1 })],
    }),
    talent({
      id: 'flashpoint',
      name: 'Flashpoint',
      row: 2,
      col: 3,
      requires: 'cinders',
      text: 'You have +30% critical damage: your crits land for 180% instead of 150%.',
      does: () => [stat('critDamage', 30)],
    }),

    // Row 4: the keystone
    talent({
      id: 'bellows',
      name: 'Bellows',
      row: 3,
      col: 1,
      requires: 'ember-siphon',
      text:
        `Every Fireball hit works the bellows: in combat, you regenerate ${BELLOWS.perStack} more mana per sec ` +
        `for 10 sec. It stacks up to ${BELLOWS.stacks} times (${BELLOWS.perStack * BELLOWS.stacks} more per sec), ` +
        'and each hit refreshes it.',
      does: () => [
        proc('hit', FIREBALL, [
          buff({
            id: 'bellows',
            name: 'Bellows',
            duration: 10,
            maxStacks: BELLOWS.stacks,
            stats: { resourceRegen: BELLOWS.perStack },
          }),
        ]),
      ],
    }),
  ],
}

export const fireStaff: ArtifactDef = {
  id: 'fire-staff',
  name: 'Fire Staff',
  color: '#e8673a',
  role: 'damage',
  reach: 'ranged',
  resource: 'Mana',
  resourceStart: 0,
  regenInCombat: true,
  // A point of an ability's cost is 100 mana: Ruinbolt's 3 is 300.
  unit: 100,
  traits: ['staff'],
  stats: { maxResource: 1000, resourceRegen: 27 },
  description:
    'Damage, from range. Mana starts empty and regenerates only in combat, 27 a second; Fireball, the main attack, adds 35.',
  tree,
}
