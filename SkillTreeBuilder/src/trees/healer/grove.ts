import type { TreeDef } from '../../talents/types.ts'
import { apply, more, plus, proc, shield, summon, talent, zone } from '../authoring.ts'

// The Grovekeeper's set (6 Dec 2026), with Conduit (heals.ts): Grove Sprites, "a summoning spell
// which summons little green helpers that spam healings on your ally, like a weak version of Mend", and
// Healing Totem, "you put the totem for a few seconds, it pulses healing on all your allies". Both fit
// any healing weapon and cost "@resource".

const healer = { role: 'healer', kind: 'heal', madeFor: 'grovekeeper-bow', columns: 4, pointsPerRow: 2 } as const

// ---------- Grove Sprites: little green helpers that heal ----------

/** The sprites' heals. */
const SPRITE = { all: ['grove-sprites', 'healing'] }

export const groveSprites: TreeDef = {
  ...healer,
  id: 'grove-sprites',
  color: '#9be37b',
  ability: {
    name: 'Grove Sprites',
    castTime: '1.5 sec cast',
    range: '40 range',
    description:
      'Call a little green sprite that stays by you and keeps healing the most injured ally, like a small Mend. Up to 3 at once.',
  },
  bowForm: {
    name: 'Sprite Arrow',
    look: 'An arrow shot into the air that bursts into a green sprite, which flutters down to your side.',
  },
  spec: {
    cost: 80,
    castTime: 1.5,
    range: 40,
    effects: [summon(21, 1.5, 15, 3, { name: 'Grove Sprite', healer: true, tags: ['sprite'] })],
    text:
      'Calls a grove sprite for {sec(e0.duration)} sec. It stays by you and heals the lowest-health ally ' +
      'within 40 yd for {int(e0.amount)} every {sec(e0.interval)} sec. Up to {e0.max} at once; another one ' +
      'replaces the oldest.',
  },
  talents: [
    // Row 1
    talent({
      id: 'lush-sprites',
      name: 'Lush Sprites',
      row: 0,
      col: 0,
      per: [6, 12, 18],
      text: 'Your sprites heal {}% more.',
      does: (v) => [more('amount', SPRITE, v)],
    }),
    talent({
      id: 'long-lived',
      name: 'Long-Lived',
      row: 0,
      col: 1,
      per: [3, 6],
      text: 'Your sprites stay {} sec longer.',
      does: (v) => [plus('duration', 'grove-sprites', v)],
    }),
    talent({
      id: 'quick-call',
      name: 'Quick Call',
      row: 0,
      col: 3,
      per: [0.25, 0.5],
      text: 'Grove Sprites casts {} sec faster.',
      does: (v) => [plus('castTime', 'grove-sprites', -v)],
    }),

    // Row 2
    talent({
      id: 'swarm',
      name: 'Swarm',
      row: 1,
      col: 1,
      requires: 'long-lived',
      per: [1, 2],
      text: 'You can have {} more sprites at once.',
      does: (v) => [plus('max', 'grove-sprites', v)],
    }),
    talent({
      id: 'eager-sprites',
      name: 'Eager Sprites',
      row: 1,
      col: 2,
      per: [10, 20],
      text: 'Your sprites heal {}% more often.',
      does: (v) => [more('tickRate', 'grove-sprites', v)],
    }),
    talent({
      id: 'dewdrop',
      name: 'Dewdrop',
      row: 1,
      col: 3,
      per: [15, 30],
      text: 'Your sprites heal {}% more on allies below 50% health.',
      does: (v) => [more('amount', SPRITE, v, { targetBelow: 50 })],
    }),

    // Row 3
    talent({
      id: 'thicket-bond',
      name: 'Thicket Bond',
      row: 2,
      col: 0,
      requires: 'lush-sprites',
      text: 'Your sprites heal 20% more on allies with one of your heal-over-time effects or standing in one of your zones.',
      does: () => [more('amount', SPRITE, 20, { affected: true })],
    }),
    talent({
      id: 'sprite-shield',
      name: 'Sprite Shield',
      row: 2,
      col: 3,
      requires: 'dewdrop',
      per: [30, 60],
      text: "{}% of your sprites' overhealing becomes a shield on that ally for 8 sec, up to 10% of their maximum health.",
      does: (v) => [
        proc('heal', SPRITE, [apply(shield(0, 8, 'event', { name: 'Sprite Shield', maxShare: 10 }), { pct: v, of: 'overheal' })], {
          when: { overheal: true },
        }),
      ],
    }),

    // Row 4
    talent({
      id: 'fey-court',
      name: 'Fey Court',
      row: 3,
      col: 1,
      requires: 'swarm',
      per: [0.05, 0.1],
      text: 'Apex: every heal of a sprite keeps all your sprites {} sec longer.',
      does: (v) => [proc('heal', SPRITE, [{ do: 'extendSummons', match: 'grove-sprites', seconds: v }])],
    }),
  ],
}

// ---------- Healing Totem: planted, it pulses heals on everyone ----------

export const healingTotem: TreeDef = {
  ...healer,
  id: 'healing-totem',
  color: '#c9a36a',
  ability: {
    name: 'Healing Totem',
    castTime: 'Instant',
    range: '20 yd around it',
    cooldown: '25 sec cooldown',
    description: 'Plant a totem at your feet for a few seconds. Every second it pulses healing on every ally around it.',
  },
  bowForm: {
    name: 'Totem Arrow',
    look: 'A heavy arrow driven into the ground at your feet that grows into the totem.',
  },
  spec: {
    cost: 150,
    cooldown: 25,
    range: 20,
    effects: [zone(22, 8, 1, 20, 'self', { name: 'Healing Totem', tags: ['totem'] })],
    text:
      'Plants a totem at your feet for {sec(e0.duration)} sec. Every {sec(e0.interval)} sec it heals every ally ' +
      'within {yd(e0.radius)} yd of it for {int(e0.amount)}.{if e0.damageReduction > 0} Allies that close take ' +
      '{pct(e0.damageReduction)}% less damage.{end}',
  },
  talents: [
    // Row 1
    talent({
      id: 'carved-ward',
      name: 'Carved Ward',
      row: 0,
      col: 0,
      per: [6, 12, 18],
      text: 'Your zones heal {}% more.',
      does: (v) => [more('amount', 'zone', v)],
    }),
    talent({
      id: 'tall-totem',
      name: 'Tall Totem',
      row: 0,
      col: 1,
      per: [3, 6],
      text: 'Healing Totem reaches {} yd farther.',
      does: (v) => [plus('radius', 'healing-totem', v)],
    }),
    talent({
      id: 'lasting-totem',
      name: 'Lasting Totem',
      row: 0,
      col: 3,
      per: [2, 4],
      text: 'Healing Totem stands {} sec longer.',
      does: (v) => [plus('duration', 'healing-totem', v)],
    }),

    // Row 2
    talent({
      id: 'spirit-pulse',
      name: 'Spirit Pulse',
      row: 1,
      col: 0,
      requires: 'carved-ward',
      per: [150, 300],
      text: 'When planted, Healing Totem heals for {} more, shared out among the injured allies around it.',
      does: (v) => [plus('opening', 'healing-totem', v)],
    }),
    talent({
      id: 'warding-totem',
      name: 'Warding Totem',
      row: 1,
      col: 1,
      per: [3, 6],
      text: 'Allies around Healing Totem take {}% less damage.',
      does: (v) => [plus('damageReduction', 'healing-totem', v)],
    }),
    talent({
      id: 'quick-carving',
      name: 'Quick Carving',
      row: 1,
      col: 3,
      per: [2, 4],
      text: "Healing Totem's cooldown is {} sec shorter.",
      does: (v) => [plus('cooldown', 'healing-totem', -v)],
    }),

    // Row 3
    talent({
      id: 'mending-rhythm',
      name: 'Mending Rhythm',
      row: 2,
      col: 0,
      requires: 'spirit-pulse',
      per: [2.5, 5],
      text: 'Each pulse an ally takes from Healing Totem heals them {}% more, up to 10 times.',
      does: (v) => [plus('swell', 'healing-totem', v)],
    }),
    talent({
      id: 'totemic-bond',
      name: 'Totemic Bond',
      row: 2,
      col: 2,
      text: 'Every direct heal you pay for makes Healing Totem pulse once more at once.',
      does: () => [proc('cast', { all: ['direct-heal', 'spell'] }, [{ do: 'pulse', match: 'healing-totem', seconds: 1 }])],
    }),

    // Row 4
    talent({
      id: 'twin-totems',
      name: 'Twin Totems',
      row: 3,
      col: 3,
      requires: 'quick-carving',
      text: 'Healing Totem holds 2 charges.',
      does: () => [plus('charges', 'healing-totem', 1)],
    }),
    talent({
      id: 'ancestral-surge',
      name: 'Ancestral Surge',
      row: 3,
      col: 0,
      requires: 'mending-rhythm',
      text: 'Apex: when Healing Totem falls, it pulses 3 times at once.',
      does: () => [proc('expire', 'healing-totem', [{ do: 'burst', seconds: 3 }])],
    }),
  ],
}
