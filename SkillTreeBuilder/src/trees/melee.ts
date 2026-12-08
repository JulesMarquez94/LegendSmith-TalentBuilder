import type { TreeDef } from '../talents/types.ts'
import { apply, buff, damage, dot, more, plus, proc, talent } from './authoring.ts'

// The spear's set (6 Dec 2026): Heavy Strike, Cleave and Frenzy. Heavy Strike and Cleave are
// weapon strikes, kept for melee weapons (`needs: 'melee'`): the spear, the sword, the daggers and the
// tanks' weapons. Their hits are weapon attacks (`weapon`), so Poison rides them like your main attack.
// Frenzy (frenzy.ts) is a spell anyone can use.

const strike = {
  role: 'damage',
  kind: 'damage',
  madeFor: 'spear',
  needs: 'melee',
  columns: 4,
  pointsPerRow: 2,
} as const

// ---------- Heavy Strike: a big instant hit ----------

const HEAVY = { all: ['heavy-strike', 'direct-damage'] }

export const heavyStrike: TreeDef = {
  ...strike,
  id: 'heavy-strike',
  color: '#d8b26e',
  ability: {
    name: 'Heavy Strike',
    castTime: 'Instant',
    range: '6 range',
    description: 'Put your whole weight behind one blow at the enemy nearest your crosshair. Melee weapons only.',
  },
  spec: {
    tags: ['weapon'],
    cost: 3,
    range: 6,
    effects: [damage(150)],
    text:
      'Strikes the enemy nearest your crosshair within {yd(range)} yd with your whole weight for ' +
      '{int(e0.amount)} damage.{if e0.radius > 0} Every enemy within {yd(e0.radius)} yd of it is hit too.{end} ' +
      'Costs {counted(cost)}.',
  },
  talents: [
    // Row 1
    talent({
      id: 'crushing-force',
      name: 'Crushing Force',
      row: 0,
      col: 0,
      per: [4, 8, 12],
      text: 'Your direct damage deals {}% more.',
      does: (v) => [more('amount', 'direct-damage', v)],
    }),
    talent({
      id: 'iron-grip',
      name: 'Iron Grip',
      row: 0,
      col: 1,
      per: [5, 10],
      text: 'Heavy Strike has +{}% critical chance.',
      does: (v) => [plus('critChance', 'heavy-strike', v)],
    }),
    talent({
      id: 'measured-blow',
      name: 'Measured Blow',
      row: 0,
      col: 3,
      per: [10, 20],
      text: 'Heavy Strike costs {}% less.',
      does: (v) => [more('cost', 'heavy-strike', -v)],
    }),

    // Row 2
    talent({
      id: 'rending-blow',
      name: 'Rending Blow',
      row: 1,
      col: 0,
      requires: 'crushing-force',
      per: [8, 16],
      text: 'Heavy Strike leaves a bleed: {} damage every sec for 6 sec.',
      does: (v) => [proc('hit', HEAVY, [apply(dot(v, 6, 1, 'event', { name: 'Rending Blow' }))])],
    }),
    talent({
      id: 'heavy-follow-through',
      name: 'Follow-Through',
      row: 1,
      col: 1,
      requires: 'iron-grip',
      per: [25, 50],
      text: 'After Heavy Strike, your next main attack deals {}% more.',
      does: (v) => [
        proc('cast', 'heavy-strike', [
          buff({
            id: 'heavy-follow-through',
            name: 'Follow-Through',
            duration: 10,
            consumeOn: 'main-attack',
            mods: [more('amount', 'main-attack', v)],
          }),
        ]),
      ],
    }),
    talent({
      id: 'battle-tempo',
      name: 'Battle Tempo',
      row: 1,
      col: 3,
      per: [5, 10],
      text: 'After Heavy Strike, you have +{}% haste for 6 sec.',
      does: (v) => [
        proc('cast', 'heavy-strike', [buff({ id: 'battle-tempo', name: 'Battle Tempo', duration: 6, stats: { haste: v } })]),
      ],
    }),

    // Row 3
    talent({
      id: 'shattering-blow',
      name: 'Shattering Blow',
      row: 2,
      col: 1,
      per: [20, 40],
      text: "Heavy Strike's critical hits deal {}% more.",
      does: (v) => [plus('critDamage', 'heavy-strike', v)],
    }),
    talent({
      id: 'executioner',
      name: 'Executioner',
      row: 2,
      col: 3,
      text: 'Heavy Strike deals 50% more to enemies below 35% health.',
      does: () => [more('amount', 'heavy-strike', 50, { targetBelow: 35 })],
    }),

    // Row 4
    talent({
      id: 'earthshaker',
      name: 'Earthshaker',
      row: 3,
      col: 0,
      requires: 'rending-blow',
      per: [3, 6],
      text: 'Apex: Heavy Strike also hits every enemy within {} yd of its target.',
      does: (v) => [plus('radius', 'heavy-strike', v)],
    }),
  ],
}

// ---------- Cleave: a sweep in front of you ----------

const CLEAVE = { all: ['cleave', 'direct-damage'] }

export const cleave: TreeDef = {
  ...strike,
  id: 'cleave',
  color: '#c97b5a',
  ability: {
    name: 'Cleave',
    castTime: 'Instant',
    range: '6 range',
    description: 'Sweep your weapon in front of you, hitting every enemy around your target. Melee weapons only.',
  },
  spec: {
    tags: ['weapon'],
    cost: 2,
    range: 6,
    effects: [damage(48, 'target', { radius: 5 })],
    text:
      'Cleaves in front of you: hits the enemy nearest your crosshair within {yd(range)} yd and every enemy ' +
      'within {yd(e0.radius)} yd of it for {int(e0.amount)} damage. Costs {counted(cost)}.',
  },
  talents: [
    // Row 1
    talent({
      id: 'wide-arc',
      name: 'Wide Arc',
      row: 0,
      col: 0,
      per: [1, 2],
      text: 'Cleave reaches {} yd wider.',
      does: (v) => [plus('radius', 'cleave', v)],
    }),
    talent({
      id: 'brutal-sweep',
      name: 'Brutal Sweep',
      row: 0,
      col: 1,
      per: [5, 10, 15],
      text: 'Your area damage deals {}% more.',
      does: (v) => [more('amount', 'aoe', v)],
    }),
    talent({
      id: 'rending-edge',
      name: 'Rending Edge',
      row: 0,
      col: 3,
      per: [5, 10],
      text: 'Cleave has +{}% critical chance.',
      does: (v) => [plus('critChance', 'cleave', v)],
    }),

    // Row 2
    talent({
      id: 'lone-cut',
      name: 'Lone Cut',
      row: 1,
      col: 0,
      per: [20, 40],
      text: 'Cleave deals {}% more when it hits only one enemy.',
      does: (v) => [more('amount', CLEAVE, v, { single: true })],
    }),
    talent({
      id: 'bleeding-arc',
      name: 'Bleeding Arc',
      row: 1,
      col: 2,
      per: [5, 10],
      text: 'Every enemy Cleave hits bleeds for {} damage every sec for 6 sec.',
      does: (v) => [proc('hit', CLEAVE, [apply(dot(v, 6, 1, 'event', { name: 'Bleeding Arc' }))])],
    }),
    talent({
      id: 'battle-rhythm',
      name: 'Battle Rhythm',
      row: 1,
      col: 3,
      requires: 'rending-edge',
      per: [1, 2],
      text: 'Each enemy Cleave hits gives you +{}% haste for 6 sec, up to 5 times.',
      does: (v) => [
        proc('hit', CLEAVE, [
          buff({ id: 'battle-rhythm', name: 'Battle Rhythm', duration: 6, maxStacks: 5, stats: { haste: v } }),
        ]),
      ],
    }),

    // Row 3
    talent({
      id: 'echoing-cleave',
      name: 'Echoing Cleave',
      row: 2,
      col: 0,
      requires: 'wide-arc',
      text: 'Cleave has a 15% chance to cleave again, for free.',
      does: () => [plus('echo', 'cleave', 15)],
    }),
    talent({
      id: 'savage-edge',
      name: 'Savage Edge',
      row: 2,
      col: 3,
      per: [20, 40],
      text: "Cleave's critical hits deal {}% more.",
      does: (v) => [plus('critDamage', 'cleave', v)],
    }),

    // Row 4
    talent({
      id: 'deep-gashes',
      name: 'Deep Gashes',
      row: 3,
      col: 2,
      requires: 'bleeding-arc',
      per: [25, 50],
      text: "Apex: Cleave's bleeds deal {}% more.",
      does: (v) => [more('amount', { all: ['cleave', 'dot'] }, v)],
    }),
  ],
}
