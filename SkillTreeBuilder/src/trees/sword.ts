import type { ArtifactDef, TreeDef } from '../talents/types.ts'
import { buff, damage, more, plus, proc, restore, stat, talent } from './authoring.ts'

// FIRST VERSION (6 Dec 2026): the one-handed sword, "cultist oriented", melee damage. Its set is
// Plague, Miasma and Harvest: it cuts to keep the cult's sicknesses going and reaps them. Ritual Cut,
// the main attack, strikes the enemy nearest your crosshair and draws blood, its resource: empty at the
// start, 100 at most, counting in tens like focus, so a 3-point spell costs 30. A blade, so it makes the
// melee strikes (Heavy Strike, Cleave, Fan of Knives, Eviscerate) too. Name and numbers are a first pass.
// This is the sword's own tree, so it may talk in blood.

/** Ritual Cut's hit: not the main attack's resource gain. */
const CUT = { all: ['main-attack', 'direct-damage'] }

const tree: TreeDef = {
  id: 'blightblade',
  kind: 'artifact',
  role: 'damage',
  color: '#8e9a3c',
  columns: 4,
  pointsPerRow: 2,

  ability: {
    name: 'Ritual Cut',
    castTime: 'Instant',
    range: '5 range',
    description: 'Cut the enemy nearest your crosshair and draw blood. Hold the key to keep cutting.',
  },
  spec: {
    // Holding the main-attack key repeats it every global cooldown: the sword's auto attack.
    tags: ['main-attack', 'melee', 'weapon'],
    range: 5,
    gcd: 1.5,
    effects: [damage(58), { type: 'restore', restore: 1 }],
    text:
      'Cut the enemy nearest your crosshair within {yd(range)} yd for {int(e0.amount)} damage.' +
      '{if e0.radius > 0} Every enemy within {yd(e0.radius)} yd of it is cut too.{end} Gives {int(e1.restore)} blood.',
  },

  talents: [
    // Row 1
    talent({
      id: 'ritual-edge',
      name: 'Ritual Edge',
      row: 0,
      col: 0,
      per: [4, 8, 12],
      text: 'Your direct damage deals {}% more.',
      does: (v) => [more('amount', 'direct-damage', v)],
    }),
    talent({
      id: 'bloodletting',
      name: 'Bloodletting',
      row: 0,
      col: 1,
      per: [1, 2],
      text: 'Ritual Cut gives {} more blood.',
      does: (v) => [plus('restore', { all: ['main-attack', 'resource'] }, v)],
    }),
    talent({
      id: 'dark-haste',
      name: 'Dark Haste',
      row: 0,
      col: 3,
      per: [3, 6],
      text: 'You have +{}% haste.',
      does: (v) => [stat('haste', v)],
    }),

    // Row 2
    talent({
      id: 'festering-cuts',
      name: 'Festering Cuts',
      row: 1,
      col: 0,
      requires: 'ritual-edge',
      per: [0.5, 1],
      text: 'Ritual Cut makes your damage-over-time effects on its target last {} sec longer, up to twice their duration.',
      does: (v) => [proc('hit', CUT, [{ do: 'extend', match: 'dot', seconds: v, scope: 'event', capPct: 100 }])],
    }),
    talent({
      id: 'zealot',
      name: 'Zealot',
      row: 1,
      col: 2,
      per: [3, 6],
      text: 'You have +{}% critical chance.',
      does: (v) => [stat('crit', v)],
    }),
    talent({
      id: 'sanguine-pact',
      name: 'Sanguine Pact',
      row: 1,
      col: 3,
      requires: 'dark-haste',
      per: [2, 4],
      text: 'A critical tick of your damage-over-time effects gives {} blood, at most once a second.',
      does: (v) => [proc('crit', 'dot', [restore(v)], { cooldown: 1 })],
    }),

    // Row 3
    talent({
      id: 'ritual-wound',
      name: 'Ritual Wound',
      row: 2,
      col: 0,
      requires: 'festering-cuts',
      per: [8, 16],
      text: 'Ritual Cut deals {}% more for each of your damage-over-time effects on its target.',
      does: (v) => [more('amount', CUT, v, { each: 'dot' })],
    }),
    talent({
      id: 'wide-rite',
      name: 'Wide Rite',
      row: 2,
      col: 2,
      text: 'Ritual Cut also cuts every enemy within 4 yd of its target.',
      does: () => [plus('radius', CUT, 4)],
    }),

    // Row 4
    talent({
      id: 'blood-rite',
      name: 'Blood Rite',
      row: 3,
      col: 0,
      requires: 'ritual-wound',
      per: [100, 200],
      text: 'Keystone: every 4th Ritual Cut is a Blood Rite that deals {}% more.',
      does: (v) => [
        proc(
          'cast',
          'main-attack',
          [buff({ id: 'blood-rite', name: 'Blood Rite', duration: 30, consumeOn: 'main-attack', mods: [more('amount', CUT, v)] })],
          { every: 4, startCount: 1 },
        ),
      ],
    }),
  ],
}

export const blightblade: ArtifactDef = {
  id: 'blightblade',
  name: 'Blightblade',
  color: '#8e9a3c',
  role: 'damage',
  reach: 'melee',
  firstVersion: true,
  resource: 'Blood',
  resourceStart: 0,
  unit: 10,
  traits: ['blade', 'melee'],
  stats: { maxResource: 100, resourceRegen: 0 },
  description:
    'Melee damage (first version): the one-handed sword of the cult. Ritual Cut, the main attack, draws blood; Plague, ' +
    'Miasma and Harvest are its set.',
  tree,
}
