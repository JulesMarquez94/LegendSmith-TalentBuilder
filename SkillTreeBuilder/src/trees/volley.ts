import { pct, sec } from '../game/format.ts'
import type { TreeDef } from '../talents/types.ts'
import { buff, cooldown, more, plus, proc, selfBuff, talent } from './authoring.ts'

// Volley (Jules, 29 Nov 2026, replacing the bow's splash buff): free, off the global cooldown, on an 8 sec
// cooldown. Your next single-target ranged spell (Jules: ranged abilities only), the main attack included, also hits the two enemies nearest its
// target, but costs twice as much. A spell, so any damage weapon can cast it. Jules's talents: a smaller
// cost increase, one to three more targets, and the apex Rapid Nock (spent by your main attack, its cooldown
// drops to 1 sec). The rest is Claude's fill. The extra hits are the spell's own, so they carry its tags.

/** Its cooldown before talents, and what's left of it with Rapid Nock when your main attack spends it. */
const COOLDOWN = 8
const NOCKED = 1

/** The spell it changes: a ranged one whose damage lands on the enemy nearest your crosshair alone. */
const SPELL = { all: ['single-target', 'ranged'] } as const

/** One stack, waiting for your next single-target ranged spell this long. */
const WAIT = 10

export const volley: TreeDef = {
  id: 'volley',
  kind: 'damage',
  role: 'damage',
  madeFor: 'ashwood-longbow',
  color: '#7fd6c2',
  columns: 4,
  pointsPerRow: 2,
  ability: {
    name: 'Volley',
    castTime: 'Instant',
    range: 'Self',
    cooldown: '8 sec cooldown',
    description: 'Free. Your next single-target ranged spell also hits the two enemies nearest its target, but costs twice as much.',
  },
  spec: {
    cooldown: COOLDOWN,
    // Off the global cooldown: it changes your next spell rather than being one.
    gcd: 0,
    effects: [
      selfBuff({
        id: 'volley',
        name: 'Volley',
        duration: WAIT,
        consumeOn: SPELL,
        mods: [plus('targets', SPELL, 2), more('cost', SPELL, 100)],
      }),
    ],
    text: (a) => {
      const e = a.effects[0]
      const extra = e.buff?.mods?.find((m) => m.key === 'targets')?.add ?? 2
      const dearer = e.buff?.mods?.find((m) => m.key === 'cost')?.pct ?? 100
      return (
        `Your next single-target ranged spell within ${sec(e.duration)} sec, your main attack included, also hits the ${extra} ` +
        `enemies nearest its target (within 8 yd of it), but costs ${pct(dearer)}% more. Free, off the global cooldown.`
      )
    },
  },
  talents: [
    // Row 1
    talent({
      id: 'light-quiver',
      name: 'Light Quiver',
      row: 0,
      col: 0,
      per: [30, 60],
      text: 'The spell Volley changes costs {}% less of its increase (100% more: 70% or 40%).',
      does: (v) => [
        proc('cast', 'volley', [
          buff({ id: 'light-quiver', name: 'Light Quiver', duration: WAIT, consumeOn: SPELL, mods: [more('cost', SPELL, -v)] }),
        ]),
      ],
    }),
    talent({
      id: 'spread-shot',
      name: 'Spread Shot',
      row: 0,
      col: 1,
      per: [1, 2, 3],
      text: 'Volley hits {} more enemies (3, 4 or 5 besides the target).',
      does: (v) => [
        proc('cast', 'volley', [
          buff({ id: 'spread-shot', name: 'Spread Shot', duration: WAIT, consumeOn: SPELL, mods: [plus('targets', SPELL, v)] }),
        ]),
      ],
    }),
    talent({
      id: 'quick-draw',
      name: 'Quick Draw',
      row: 0,
      col: 3,
      per: [1, 2],
      text: "Volley's cooldown is {} sec shorter.",
      does: (v) => [plus('cooldown', 'volley', -v)],
    }),

    // Row 2
    talent({
      id: 'ready-aim',
      name: 'Ready, Aim',
      row: 1,
      col: 0,
      requires: 'light-quiver',
      per: [15, 30],
      text: 'The spell Volley changes casts {}% faster.',
      does: (v) => [
        proc('cast', 'volley', [
          buff({ id: 'ready-aim', name: 'Ready, Aim', duration: WAIT, consumeOn: SPELL, mods: [more('castTime', SPELL, -v)] }),
        ]),
      ],
    }),
    talent({
      id: 'heavy-volley',
      name: 'Heavy Volley',
      row: 1,
      col: 1,
      requires: 'spread-shot',
      per: [5, 10, 15],
      text: 'The spell Volley changes deals {}% more damage, to every enemy it hits.',
      does: (v) => [
        proc('cast', 'volley', [
          buff({ id: 'heavy-volley', name: 'Heavy Volley', duration: WAIT, consumeOn: SPELL, mods: [more('amount', SPELL, v)] }),
        ]),
      ],
    }),
    talent({
      id: 'lasting-volley',
      name: 'Lasting Volley',
      row: 1,
      col: 3,
      requires: 'quick-draw',
      per: [5, 10],
      text: 'Volley waits {} sec longer for your next single-target ranged spell.',
      does: (v) => [plus('duration', 'volley', v)],
    }),

    // Row 3
    talent({
      id: 'swift-volley',
      name: 'Swift Volley',
      row: 2,
      col: 0,
      requires: 'ready-aim',
      per: [10, 20],
      text: 'Using Volley gives you +{}% haste for 4 sec.',
      does: (v) => [proc('cast', 'volley', [buff({ id: 'swift-volley', name: 'Swift Volley', duration: 4, stats: { haste: v } })])],
    }),
    talent({
      id: 'twin-volley',
      name: 'Twin Volley',
      row: 2,
      col: 3,
      requires: 'lasting-volley',
      text: 'Volley holds 2 charges.',
      does: () => [plus('charges', 'volley', 1)],
    }),

    // Row 4: the apex
    talent({
      id: 'rapid-nock',
      name: 'Rapid Nock',
      row: 3,
      col: 3,
      requires: 'twin-volley',
      text: `When your main attack spends Volley, it takes ${COOLDOWN - NOCKED} sec off Volley's cooldown (${COOLDOWN} sec: ${NOCKED} left).`,
      does: () => [proc('cast', 'main-attack', [cooldown('volley', COOLDOWN - NOCKED)], { when: { consumed: 'volley' } })],
    }),
  ],
}
