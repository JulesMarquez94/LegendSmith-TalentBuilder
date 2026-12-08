import type { TreeDef } from '../talents/types.ts'
import { buff, more, plus, proc, selfBuff, talent } from './authoring.ts'

// Part of the spear's set, but a spell anyone can use (6 Dec 2026): "a very short cooldown where
// you can press and give yourself a momentary haste bonus". Free and off the global cooldown, so it
// never costs you an attack; its talents make the burst bigger, longer, more often, or shared.

/** How long the burst lasts, and the talents' buffs that come with it. */
const BURST = 5

export const frenzy: TreeDef = {
  id: 'frenzy',
  kind: 'damage',
  role: 'damage',
  madeFor: 'spear',
  color: '#ff5d5d',
  columns: 4,
  pointsPerRow: 2,
  ability: {
    name: 'Frenzy',
    castTime: 'Instant',
    range: 'Self',
    cooldown: '12 sec cooldown',
    description: 'A burst of speed: more haste for a few seconds. Free, off the global cooldown, any weapon.',
  },
  spec: {
    gcd: 0,
    cooldown: 12,
    effects: [selfBuff({ id: 'frenzy', name: 'Frenzy', duration: BURST, stats: { haste: 25 } })],
    text:
      'You have +{pct(e0.buff.stats.haste ?? 0)}% haste for {sec(e0.duration)} sec. Free and off the global ' +
      'cooldown.{if charges > 1} Holds {charges} charges.{end}',
  },
  talents: [
    // Row 1
    talent({
      id: 'bloodrush',
      name: 'Bloodrush',
      row: 0,
      col: 0,
      per: [3, 6],
      text: 'Frenzy gives +{}% more haste.',
      does: (v) => [plus('strength', 'frenzy', v)],
    }),
    talent({
      id: 'lasting-frenzy',
      name: 'Lasting Frenzy',
      row: 0,
      col: 1,
      per: [1, 2],
      text: 'Frenzy lasts {} sec longer.',
      does: (v) => [plus('duration', 'frenzy', v)],
    }),
    talent({
      id: 'quick-temper',
      name: 'Quick Temper',
      row: 0,
      col: 3,
      per: [1, 2, 3],
      text: "Frenzy's cooldown is {} sec shorter.",
      does: (v) => [plus('cooldown', 'frenzy', -v)],
    }),

    // Row 2
    talent({
      id: 'feeding-frenzy',
      name: 'Feeding Frenzy',
      row: 1,
      col: 0,
      requires: 'bloodrush',
      per: [0.5, 1],
      text: 'Every ability you spend @resource on while Frenzy is up makes it last {} sec longer.',
      does: (v) => [proc('cast', 'spell', [{ do: 'extendBuff', buff: 'frenzy', seconds: v }])],
    }),
    talent({
      id: 'savage-pace',
      name: 'Savage Pace',
      row: 1,
      col: 1,
      per: [4, 8],
      text: `For ${BURST} sec after Frenzy, you have +{}% critical chance.`,
      does: (v) => [
        proc('cast', 'frenzy', [buff({ id: 'savage-pace', name: 'Savage Pace', duration: BURST, stats: { crit: v } })]),
      ],
    }),
    talent({
      id: 'twin-frenzy',
      name: 'Twin Frenzy',
      row: 1,
      col: 3,
      requires: 'quick-temper',
      text: 'Frenzy holds 2 charges.',
      does: () => [plus('charges', 'frenzy', 1)],
    }),

    // Row 3
    talent({
      id: 'building-frenzy',
      name: 'Building Frenzy',
      row: 2,
      col: 1,
      per: [1, 2],
      text: 'Each Frenzy also gives +{}% haste for 12 sec, stacking up to 5 times.',
      does: (v) => [
        proc('cast', 'frenzy', [
          buff({ id: 'building-frenzy', name: 'Building Frenzy', duration: 12, maxStacks: 5, stats: { haste: v } }),
        ]),
      ],
    }),
    talent({
      id: 'racing-blood',
      name: 'Racing Blood',
      row: 2,
      col: 3,
      per: [10, 20],
      text: `For ${BURST} sec after Frenzy, your damage-over-time effects tick {}% faster.`,
      does: (v) => [
        proc('cast', 'frenzy', [
          buff({ id: 'racing-blood', name: 'Racing Blood', duration: BURST, mods: [more('tickRate', 'dot', v)] }),
        ]),
      ],
    }),

    // Row 4
    talent({
      id: 'shared-frenzy',
      name: 'Shared Frenzy',
      row: 3,
      col: 1,
      requires: 'building-frenzy',
      text: `For ${BURST} sec after Frenzy, your group has +10% haste.`,
      does: () => [
        proc('cast', 'frenzy', [
          buff({ id: 'shared-frenzy', name: 'Shared Frenzy', duration: BURST, group: true, stats: { haste: 10 } }),
        ]),
      ],
    }),
    talent({
      id: 'frenzied-strikes',
      name: 'Frenzied Strikes',
      row: 3,
      col: 3,
      requires: 'twin-frenzy',
      text: `For ${BURST} sec after Frenzy, your main attack deals 20% more.`,
      does: () => [
        proc('cast', 'frenzy', [
          buff({ id: 'frenzied-strikes', name: 'Frenzied Strikes', duration: BURST, mods: [more('amount', 'main-attack', 20)] }),
        ]),
      ],
    }),
  ],
}
