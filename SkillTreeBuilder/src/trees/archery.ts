import type { TreeDef } from '../talents/types.ts'
import { apply, cooldown, damage, dot, more, plus, proc, talent } from './authoring.ts'

// The bow's set (6 Dec 2026): Volley, Ruinbolt and Ricochet. Ruinbolt is Aimed Shot and Doom Bolt
// made one spell under a new name; Ricochet is new. Both are spells, so any damage weapon can cast them,
// and a bow shoots them as arrows (`bowForm`). Their talents aim only at themselves or at families.

/** "Devour"-style talents: when Ruinbolt hits, it absorbs your effects of one kind for more damage. */
const absorb = (id: string, name: string, row: number, col: number, what: string, match: string) =>
  talent({
    id,
    name,
    row,
    col,
    per: [1, 2],
    text: `When Ruinbolt hits, it absorbs ${what}: they end, and it deals {}% more for every second each had left.`,
    does: (v) => [proc('hit', BOLT, [{ do: 'absorb', match, pct: v }])],
  })

// ---------- Ruinbolt: Aimed Shot and Doom Bolt in one ----------

/** Ruinbolt's own hit, not the blast or the wound its talents add. */
const BOLT = { all: ['ruinbolt', 'direct-damage'] }

export const ruinbolt: TreeDef = {
  id: 'ruinbolt',
  kind: 'damage',
  role: 'damage',
  madeFor: 'ashwood-longbow',
  color: '#b04cff',
  columns: 4,
  pointsPerRow: 2,
  ability: {
    name: 'Ruinbolt',
    castTime: '2.5 sec cast',
    range: '40 range',
    cooldown: '15 sec cooldown',
    description:
      'Take careful aim and pour everything you have into one bolt that hits a single enemy harder the more you spend.',
  },
  bowForm: {
    name: 'Ruin Shot',
    look:
      'A long, slow draw while dark power gathers on the arrowhead; the arrow leaves a trail of shadow and bursts on its target.',
  },
  spec: {
    cost: 3,
    spendsAll: true,
    castTime: 2.5,
    cooldown: 15,
    range: 40,
    effects: [damage(313)],
    text:
      'Takes careful aim, then hurls a bolt of ruin at the enemy nearest your crosshair within {yd(range)} yd ' +
      'for {int(e0.amount)} damage, after a {sec(castTime)} sec cast.{if e0.radius > 0} Every enemy within ' +
      '{yd(e0.radius)} yd of it is hit too.{end} Costs at least {counted(cost)} and spends all your ' +
      '{resource}: every {single()} past that adds {pct((100 / cost) * (1 + (spendsAll.surplus ?? 0) / 100))}% ' +
      'more ({pct(spendsAll.atFull ?? 1)}× with a full bar).',
  },
  talents: [
    // Row 1: what it spends and how true it flies
    talent({
      id: 'hunger',
      name: 'Hunger',
      row: 0,
      col: 0,
      per: [20, 40, 60],
      text: 'What Ruinbolt spends past its cost counts {}% more.',
      does: (v) => [plus('surplus', 'ruinbolt', v)],
    }),
    talent({
      id: 'sharpshooter',
      name: 'Sharpshooter',
      row: 0,
      col: 1,
      per: [10, 20],
      text: 'Ruinbolt has +{}% critical chance.',
      does: (v) => [plus('critChance', 'ruinbolt', v)],
    }),
    talent({
      id: 'gathering-dark',
      name: 'Gathering Dark',
      row: 0,
      col: 3,
      per: [15, 30],
      text: "Each time you gain @resource, there's a {}% chance to take 1 sec off Ruinbolt's cooldown.",
      does: (v) => [proc('gain', 'resource', [cooldown('ruinbolt', 1)], { chance: v })],
    }),

    // Row 2
    absorb('devour', 'Devour', 1, 0, 'your damage-over-time effects on its target', 'dot'),
    talent({
      id: 'lethal-aim',
      name: 'Lethal Aim',
      row: 1,
      col: 1,
      requires: 'sharpshooter',
      per: [25, 50],
      text: "Ruinbolt's critical hits deal {}% more.",
      does: (v) => [plus('critDamage', 'ruinbolt', v)],
    }),
    talent({
      id: 'trick-shot',
      name: 'Trick Shot',
      row: 1,
      col: 3,
      per: [3, 6],
      text: 'Ruinbolt also hits every enemy within {} yd of its target.',
      does: (v) => [plus('radius', 'ruinbolt', v)],
    }),

    // Row 3
    talent({
      id: 'final-word',
      name: 'Final Word',
      row: 2,
      col: 0,
      requires: 'devour',
      per: [8, 16],
      text: 'Ruinbolt deals {}% more for each of your damage-over-time effects on its target.',
      does: (v) => [more('amount', 'ruinbolt', v, { each: 'dot' })],
    }),
    talent({
      id: 'deep-wound',
      name: 'Deep Wound',
      row: 2,
      col: 2,
      text: 'Ruinbolt leaves a wound on every enemy it hits: 7.8 damage every sec for 8 sec.',
      does: () => [proc('hit', BOLT, [apply(dot(7.8, 8, 1, 'event', { name: 'Deep Wound' }))])],
    }),

    // Row 4
    talent({
      id: 'cataclysm',
      name: 'Cataclysm',
      row: 3,
      col: 0,
      requires: 'final-word',
      text: 'When Ruinbolt spends 3 times its cost or more, it also blasts its target and every enemy within 8 yd for 234 damage.',
      does: () => [
        proc('cast', 'ruinbolt', [apply(damage(234, 'target', { radius: 8, name: 'Cataclysm' }))], {
          when: { paidAtLeast: 3 },
        }),
      ],
    }),
    talent({
      id: 'exposed',
      name: 'Exposed',
      row: 3,
      col: 2,
      requires: 'deep-wound',
      text: "Your direct damage deals 15% more to enemies with Ruinbolt's wound.",
      does: () => [more('amount', 'direct-damage', 15, { targetHas: { all: ['ruinbolt', 'dot'] } })],
    }),
  ],
}

// ---------- Ricochet: one shot that bounces through a group ----------

/** Ricochet's hits, its bounces included, but not the bleed its talent adds. */
const RICOCHET = { all: ['ricochet', 'direct-damage'] }

export const ricochet: TreeDef = {
  id: 'ricochet',
  kind: 'damage',
  role: 'damage',
  madeFor: 'ashwood-longbow',
  color: '#e0c96f',
  columns: 4,
  pointsPerRow: 2,
  ability: {
    name: 'Ricochet',
    castTime: '1.5 sec cast',
    range: '40 range',
    cooldown: '6 sec cooldown',
    description:
      'Hit the enemy nearest your crosshair, then bounce to 3 more enemies, a little weaker each time. A single-target spell.',
  },
  bowForm: {
    name: 'Ricochet Shot',
    look: 'An arrow that glances off its target and skips from enemy to enemy, with a spark at every hit.',
  },
  spec: {
    cost: 2,
    castTime: 1.5,
    cooldown: 6,
    range: 40,
    effects: [damage(90, 'target', { bounces: 3, falloff: 15 })],
    text:
      'Hits the enemy nearest your crosshair within {yd(range)} yd for {int(e0.amount)} damage, then bounces to ' +
      'the nearest enemy within 10 yd that it has not hit yet, up to {e0.bounces} times, {pct(e0.falloff)}% less each ' +
      'bounce. Counts as a single-target spell. Costs {counted(cost)}.',
  },
  talents: [
    // Row 1
    talent({
      id: 'hard-rebound',
      name: 'Hard Rebound',
      row: 0,
      col: 0,
      per: [5, 10, 15],
      text: 'Ricochet loses {}% less with each bounce.',
      does: (v) => [plus('falloff', 'ricochet', -v)],
    }),
    talent({
      id: 'extra-bounce',
      name: 'Extra Bounce',
      row: 0,
      col: 1,
      text: 'Ricochet bounces 1 more time.',
      does: () => [plus('bounces', 'ricochet', 1)],
    }),
    talent({
      id: 'quick-release',
      name: 'Quick Release',
      row: 0,
      col: 3,
      per: [0.25, 0.5],
      text: 'Ricochet casts {} sec faster.',
      does: (v) => [plus('castTime', 'ricochet', -v)],
    }),

    // Row 2
    talent({
      id: 'deadly-angles',
      name: 'Deadly Angles',
      row: 1,
      col: 0,
      requires: 'hard-rebound',
      per: [20, 40],
      text: "Ricochet's critical hits deal {}% more.",
      does: (v) => [plus('critDamage', 'ricochet', v)],
    }),
    talent({
      id: 'splitting-point',
      name: 'Splitting Point',
      row: 1,
      col: 1,
      requires: 'extra-bounce',
      per: [10, 20],
      text: 'Ricochet has +{}% critical chance.',
      does: (v) => [plus('critChance', 'ricochet', v)],
    }),
    talent({
      id: 'ricochet-rhythm',
      name: 'Ricochet Rhythm',
      row: 1,
      col: 3,
      per: [1, 2],
      text: "Ricochet's cooldown is {} sec shorter.",
      does: (v) => [plus('cooldown', 'ricochet', -v)],
    }),

    // Row 3
    talent({
      id: 'shrapnel',
      name: 'Shrapnel',
      row: 2,
      col: 1,
      per: [6, 12],
      text: 'Every enemy Ricochet hits bleeds for {} damage every sec for 4 sec.',
      does: (v) => [proc('hit', RICOCHET, [apply(dot(v, 4, 1, 'event', { name: 'Shrapnel' }))])],
    }),
    talent({
      id: 'twin-ricochet',
      name: 'Twin Ricochet',
      row: 2,
      col: 3,
      requires: 'ricochet-rhythm',
      text: 'Ricochet holds 2 charges.',
      does: () => [plus('charges', 'ricochet', 1)],
    }),

    // Row 4
    talent({
      id: 'lingering-echo',
      name: 'Lingering Echo',
      row: 3,
      col: 1,
      requires: 'shrapnel',
      per: [10, 20],
      text: 'Ricochet has a {}% chance to fire again, for free.',
      does: (v) => [plus('echo', 'ricochet', v)],
    }),
    talent({
      id: 'rebound-rhythm',
      name: 'Rebound Rhythm',
      row: 3,
      col: 3,
      requires: 'twin-ricochet',
      text: "Apex: every bounce takes 0.5 sec off Ricochet's cooldown.",
      does: () => [proc('hit', { all: ['ricochet', 'bounce'] }, [cooldown('ricochet', 0.5)])],
    }),
  ],
}
