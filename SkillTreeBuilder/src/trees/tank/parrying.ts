import type { ArtifactDef, TreeDef } from '../../talents/types.ts'
import { apply, buff, damage, more, plus, proc, stat, talent } from '../authoring.ts'

// FIRST VERSION (6 Dec 2026): the dagger tank, on the daggers' melee animations. Name and numbers
// are a first pass. No shield and no big blade: a pair of parrying daggers that turn swings aside and
// slip the rest (parry and dodge). Guard Strike, the main attack, gives edge, its resource, and so does
// every parry; edge starts empty and counts in tens like the other tanks'. Daggers, so it can make the
// melee strikes and Fan of Knives. This is the artifact's own tree, so it may talk in edge.

/** Guard Strike's hits, not its resource gain. */
const STRIKE = { all: ['main-attack', 'direct-damage'] } as const

const tree: TreeDef = {
  id: 'parrying-daggers',
  kind: 'artifact',
  role: 'tank',
  color: '#7fb8c9',
  columns: 4,
  pointsPerRow: 2,

  ability: {
    name: 'Guard Strike',
    castTime: 'Instant',
    range: '5 range',
    description:
      'Strike the enemy nearest your crosshair with both daggers, gaining edge. Hold the key to keep striking.',
  },
  spec: {
    // Holding the main-attack key repeats it every global cooldown: the tank's auto attack.
    tags: ['main-attack', 'melee', 'weapon'],
    range: 5,
    gcd: 1.5,
    effects: [damage(40, 'target'), { type: 'restore', restore: 0.75 }],
    text:
      'Strike the enemy nearest your crosshair within {yd(range)} yd for {int(e0.amount)} damage.' +
      '{if e0.radius > 0} Every enemy within {yd(e0.radius)} yd of it is hit too.{end} Gives {counted(e1.restore)}.',
  },

  talents: [
    // Row 1
    talent({
      id: 'quick-guard',
      name: 'Quick Guard',
      row: 0,
      col: 0,
      per: [3, 6],
      text: 'You have +{}% parry.',
      does: (v) => [stat('parry', v)],
    }),
    talent({
      id: 'keen-edges',
      name: 'Keen Edges',
      row: 0,
      col: 1,
      per: [1, 2],
      text: 'Guard Strike gives {} more edge.',
      does: (v) => [plus('restore', { all: ['main-attack', 'resource'] }, v)],
    }),
    talent({
      id: 'light-feet',
      name: 'Light Feet',
      row: 0,
      col: 3,
      per: [2, 4, 6],
      text: 'You have +{}% dodge.',
      does: (v) => [stat('dodge', v)],
    }),

    // Row 2
    talent({
      id: 'riposte',
      name: 'Riposte',
      row: 1,
      col: 0,
      requires: 'quick-guard',
      per: [39, 78],
      text: 'When you parry, you strike back at the attacker for {} damage.',
      does: (v) => [proc('parry', 'parry', [apply(damage(v, 'event', { name: 'Riposte' }))])],
    }),
    talent({
      id: 'flowing-guard',
      name: 'Flowing Guard',
      row: 1,
      col: 1,
      per: [2, 4],
      text: 'Each parry gives {} more edge.',
      does: (v) => [stat('resourceOnParry', v)],
    }),
    talent({
      id: 'twin-guard',
      name: 'Twin Guard',
      row: 1,
      col: 3,
      per: [2, 4],
      text: 'You take {}% less damage.',
      does: (v) => [stat('damageReduction', v)],
    }),

    // Row 3
    talent({
      id: 'counter-rhythm',
      name: 'Counter Rhythm',
      row: 2,
      col: 0,
      requires: 'riposte',
      per: [20, 40],
      text: 'When you parry, your next Guard Strike deals {}% more.',
      does: (v) => [
        proc('parry', 'parry', [
          buff({ id: 'counter-rhythm', name: 'Counter Rhythm', duration: 10, consumeOn: 'main-attack', mods: [more('amount', STRIKE, v)] }),
        ]),
      ],
    }),
    talent({
      id: 'steel-dance',
      name: 'Steel Dance',
      row: 2,
      col: 2,
      per: [3, 6],
      text: 'Spending edge gives you +{}% parry for 6 sec.',
      does: (v) => [proc('cast', 'spell', [buff({ id: 'steel-dance', name: 'Steel Dance', duration: 6, stats: { parry: v } })])],
    }),

    // Row 4
    talent({
      id: 'whirling-guard',
      name: 'Whirling Guard',
      row: 3,
      col: 0,
      requires: 'counter-rhythm',
      text: 'Keystone: Guard Strike also hits every enemy within 4 yd of its target, so you hold the pack.',
      does: () => [plus('radius', STRIKE, 4)],
    }),
  ],
}

export const parryingDaggers: ArtifactDef = {
  id: 'parrying-daggers',
  name: 'Parrying Daggers',
  color: '#7fb8c9',
  role: 'tank',
  reach: 'melee',
  firstVersion: true,
  resource: 'Edge',
  resourceStart: 0,
  unit: 10,
  traits: ['blade', 'dagger', 'melee'],
  stats: { maxResource: 100, resourceRegen: 0, parry: 10, dodge: 10, resourceOnParry: 8 },
  description:
    'Tank (first version), on the daggers. No shield: you parry 10% of melee swings and dodge 10% of hits. Guard ' +
    'Strike and every parry build edge, and your abilities spend it.',
  tree,
}
