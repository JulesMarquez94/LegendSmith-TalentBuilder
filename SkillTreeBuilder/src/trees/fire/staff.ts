import { int, yd } from '../../game/format.ts'
import type { ArtifactDef, TreeDef } from '../../talents/types.ts'
import { apply, buff, dot, more, plus, proc, restore, stat, talent } from '../authoring.ts'

// The Fire Staff: the ranged caster's artifact, on mana. Mana starts empty and regenerates only in
// combat, so every fight opens with Fireballs. Most of the mana comes from that regeneration; each
// Fireball adds a little. The staff's tree pulls three ways: crits (up to a guaranteed crit on every
// third Fireball), mana (more regeneration, mana back from crits, and Bellows at the end: every Fireball
// hit stokes your regeneration) and fire damage (a burn after crits, bigger crits).
//
// Pacing, as for every weapon: a 3-point spell (Aimed Shot's size) takes about 5 to 6 sec of combat to
// afford. A point is 100 mana (`unit`), so 3 points are 300: 40 a second plus 20 per Fireball (one
// every 1.5 sec) is about 53 a second, 5.6 sec. This is the staff's own tree, so it talks in mana.

/** Fireball's cast before talents. */
const CAST = 1.5

/** Fireball's hit, not the burn Cinders leaves. */
const FIREBALL = { all: ['main-attack', 'direct-damage'] } as const

/** Cinders' burn lasts this long, a tick a second. */
const BURN = 4

const tree: TreeDef = {
  id: 'fire-staff',
  kind: 'artifact',
  role: 'damage',
  color: '#e8673a',
  columns: 4,
  pointsPerRow: 2,

  ability: {
    name: 'Fireball',
    castTime: '1.5 sec cast',
    range: '40 range',
    description: 'Hurl a ball of fire at the enemy nearest your crosshair, dealing damage and restoring a little mana.',
  },
  spec: {
    tags: ['main-attack', 'ranged'],
    castTime: CAST,
    range: 40,
    // 0.2 of a point: 20 mana.
    effects: [{ type: 'damage', amount: 330 }, { type: 'restore', restore: 0.2 }],
    text: (a) =>
      `Hurl a ball of fire at the enemy nearest your crosshair within ${yd(a.range)} yd for ` +
      `${int(a.effects[0].amount)} damage. Restores ${int(a.effects[1].restore)} mana.`,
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
      per: [5, 10],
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
      per: [25, 50],
      text: 'While below 30% mana, you regenerate {}% faster: a quicker start to every fight.',
      does: (v) => [stat('lowResourceRegen', v)],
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
      per: [15, 30],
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
        'Every Fireball hit works the bellows: in combat, you regenerate 5 more mana per sec for 10 sec. ' +
        'It stacks up to 6 times (30 more per sec), and each hit refreshes it.',
      does: () => [
        proc('hit', FIREBALL, [
          buff({ id: 'bellows', name: 'Bellows', duration: 10, maxStacks: 6, stats: { resourceRegen: 5 } }),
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
  // A point of an ability's cost is 100 mana: Doom Bolt's 3 is 300.
  unit: 100,
  traits: ['staff'],
  stats: { maxResource: 1000, resourceRegen: 40 },
  description:
    'Damage, from range. Mana starts empty and regenerates only in combat, 40 a second; Fireball, the main attack, adds 20.',
  tree,
}
