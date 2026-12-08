import type { ArtifactDef, TreeDef } from '../../talents/types.ts'
import { buff, damage, dot, more, plus, proc, restore, stat, talent, apply } from '../authoring.ts'

// FIRST VERSION (6 Dec 2026): the healing archer, "a ranger, a grove keeper" who heals with magic and
// a bow. Name and numbers are a first pass. Thornshot, the main attack, shoots the enemy nearest your
// crosshair and gives sap back; the set made for it (Conduit, Grove Sprites, Healing Totem) turns those
// shots into healing. It is a bow (`traits: ['bow']`), so it shoots every heal as an arrow (`bowForm`), and
// Poison could ride its arrows like any bow's. Sap starts full and refills on its own, like the staff's
// mana. This is the bow's own tree, so it may talk in sap.

/** Thornshot's cast, and Steady Draw's longer one. */
const CAST = 1.5
const STEADY = 0.5

const tree: TreeDef = {
  id: 'grovekeeper-bow',
  kind: 'artifact',
  role: 'healer',
  color: '#8bc34a',
  columns: 4,
  pointsPerRow: 2,

  ability: {
    name: 'Thornshot',
    castTime: '1.5 sec cast',
    range: '40 range',
    description: 'Shoot the enemy nearest your crosshair with a thorned arrow, dealing damage and gaining sap.',
  },
  spec: {
    tags: ['main-attack', 'weapon'],
    castTime: CAST,
    range: 40,
    effects: [damage(70), { type: 'restore', restore: 20 }],
    text:
      'Shoot the enemy nearest your crosshair within {yd(range)} yd for {int(e0.amount)} damage. ' +
      'Gives {int(e1.restore)} sap.',
  },

  talents: [
    // Row 1
    talent({
      id: 'green-fletching',
      name: 'Green Fletching',
      row: 0,
      col: 0,
      per: [2, 4],
      text: 'Thornshot gives {} more sap.',
      does: (v) => [plus('restore', { all: ['main-attack', 'resource'] }, v)],
    }),
    talent({
      id: 'sapflow',
      name: 'Sapflow',
      row: 0,
      col: 1,
      per: [1, 2],
      text: '{} more sap per sec.',
      does: (v) => [stat('resourceRegen', v)],
    }),
    talent({
      id: 'keen-sight',
      name: 'Keen Sight',
      row: 0,
      col: 3,
      per: [2, 4, 6],
      text: 'You have +{}% critical chance.',
      does: (v) => [stat('crit', v)],
    }),

    // Row 2
    talent({
      id: 'quick-nock',
      name: 'Quick Nock',
      row: 1,
      col: 0,
      requires: 'green-fletching',
      per: [0.1, 0.2],
      text: 'Thornshot casts {} sec faster.',
      does: (v) => [plus('castTime', 'main-attack', -v)],
    }),
    talent({
      id: 'living-wood',
      name: 'Living Wood',
      row: 1,
      col: 1,
      per: [3, 6],
      text: 'Your heals heal {}% more.',
      does: (v) => [more('amount', 'healing', v)],
    }),
    talent({
      id: 'thorned-arrows',
      name: 'Thorned Arrows',
      row: 1,
      col: 3,
      requires: 'keen-sight',
      per: [6, 12],
      text: 'Thornshot leaves thorns in its target: {} damage every sec for 4 sec.',
      does: (v) => [
        proc('hit', { all: ['main-attack', 'direct-damage'] }, [
          apply(dot(v, 4, 1, 'event', { name: 'Thorns', fixedDuration: true })),
        ]),
      ],
    }),

    // Row 3
    talent({
      id: 'steady-draw',
      name: 'Steady Draw',
      row: 2,
      col: 1,
      text: `Thornshot casts ${STEADY} sec slower, and deals and gives a third more.`,
      does: () => [
        plus('castTime', 'main-attack', STEADY),
        more('amount', { all: ['main-attack', 'direct-damage'] }, (STEADY / CAST) * 100),
        more('restore', { all: ['main-attack', 'resource'] }, (STEADY / CAST) * 100),
      ],
    }),
    talent({
      id: 'seedburst',
      name: 'Seedburst',
      row: 2,
      col: 3,
      requires: 'thorned-arrows',
      per: [5, 10],
      text: 'Thornshot crits give {} more sap.',
      does: (v) => [proc('crit', { all: ['main-attack', 'direct-damage'] }, [restore(v)])],
    }),

    // Row 4
    talent({
      id: 'heartwood',
      name: 'Heartwood',
      row: 3,
      col: 1,
      requires: 'steady-draw',
      per: [0.4, 0.8],
      text: 'Keystone: every Thornshot hit gives you {} more sap per sec for 10 sec, up to 5 times.',
      does: (v) => [
        proc('hit', { all: ['main-attack', 'direct-damage'] }, [
          buff({ id: 'heartwood', name: 'Heartwood', duration: 10, maxStacks: 5, stats: { resourceRegen: v } }),
        ]),
      ],
    }),
  ],
}

export const grovekeeperBow: ArtifactDef = {
  id: 'grovekeeper-bow',
  name: 'Grovekeeper Bow',
  color: '#8bc34a',
  role: 'healer',
  reach: 'ranged',
  firstVersion: true,
  resource: 'Sap',
  traits: ['bow'],
  stats: { maxResource: 1000, resourceRegen: 8 },
  description:
    'Healer (first version): a ranger of the groves. Thornshot, the main attack, gives sap; your heals are shot as ' +
    'arrows. Sap starts full and refills slowly on its own.',
  tree,
}
