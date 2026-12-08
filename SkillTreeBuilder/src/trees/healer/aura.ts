import type { TreeDef } from '../../talents/types.ts'
import { apply, heal, more, plus, proc, shield, talent } from '../authoring.ts'

// Healing Aura (6 Dec 2026): "some passive healing that happens all the time". With Mend and
// Chain Heal, the Tome of Dawn's set. It costs nothing and never needs a press: every second it heals
// every ally near you a little. Its talents grow it, aim it at the injured, and tie it to your direct
// heals (Answering Light). It's tagged `pulse` so talents can tell its heals from the direct heals you cast.

/** Healing Aura's own heals. */
const PULSE = { all: ['healing-aura', 'healing'] }

export const healingAura: TreeDef = {
  id: 'healing-aura',
  kind: 'heal',
  role: 'healer',
  madeFor: 'tome-of-dawn',
  color: '#ffe38a',
  columns: 4,
  pointsPerRow: 2,
  ability: {
    name: 'Healing Aura',
    castTime: 'Passive',
    range: '12 yd around you',
    description: 'Passive. Every second, every ally near you is healed a little. Nothing to press, nothing to pay.',
  },
  spec: {
    range: 12,
    tags: ['pulse'],
    passive: { on: 'second', match: 'second' },
    effects: [heal(6, 'all')],
    text:
      'Passive. Every second, every ally within {yd(range)} yd of you, you included, is healed for ' +
      '{int(e0.amount)}. It costs nothing.',
  },
  talents: [
    // Row 1
    talent({
      id: 'radiant-presence',
      name: 'Radiant Presence',
      row: 0,
      col: 0,
      per: [10, 20, 30],
      text: 'Healing Aura heals {}% more.',
      does: (v) => [more('amount', PULSE, v)],
    }),
    talent({
      id: 'wide-aura',
      name: 'Wide Aura',
      row: 0,
      col: 1,
      per: [3, 6],
      text: 'Healing Aura reaches {} yd farther.',
      does: (v) => [plus('range', 'healing-aura', v)],
    }),
    talent({
      id: 'steady-glow',
      name: 'Steady Glow',
      row: 0,
      col: 3,
      per: [15, 30],
      text: 'Healing Aura heals {}% more on allies below 50% health.',
      does: (v) => [more('amount', PULSE, v, { targetBelow: 50 })],
    }),

    // Row 2
    talent({
      id: 'mercy',
      name: 'Mercy',
      row: 1,
      col: 0,
      requires: 'radiant-presence',
      per: [25, 50],
      text: "Healing Aura heals up to {}% more the lower its target's health (all of it near death).",
      does: (v) => [more('amount', PULSE, v, { missing: true })],
    }),
    talent({
      id: 'warm-light',
      name: 'Warm Light',
      row: 1,
      col: 1,
      per: [30, 60],
      text: "{}% of Healing Aura's overhealing becomes a shield on that ally for 6 sec, up to 10% of their maximum health.",
      does: (v) => [
        proc('heal', PULSE, [apply(shield(0, 6, 'event', { name: 'Warm Light', maxShare: 10 }), { pct: v, of: 'overheal' })], {
          when: { overheal: true },
        }),
      ],
    }),
    talent({
      id: 'kindled-faith',
      name: 'Kindled Faith',
      row: 1,
      col: 3,
      per: [4, 8],
      text: 'Your direct heals heal {}% more.',
      does: (v) => [more('amount', 'direct-heal', v)],
    }),

    // Row 3
    talent({
      id: 'answering-light',
      name: 'Answering Light',
      row: 2,
      col: 1,
      requires: 'warm-light',
      text: 'Every direct heal you pay for makes Healing Aura heal once more at once.',
      does: () => [proc('cast', { all: ['direct-heal', 'spell'] }, [{ do: 'fire', ability: 'healing-aura' }])],
    }),
    talent({
      id: 'sanctified-ground',
      name: 'Sanctified Ground',
      row: 2,
      col: 3,
      per: [20, 40],
      text: 'Healing Aura heals {}% more on allies standing in your zones.',
      does: (v) => [more('amount', PULSE, v, { inZone: true })],
    }),

    // Row 4
    talent({
      id: 'dawnward',
      name: 'Dawnward',
      row: 3,
      col: 0,
      requires: 'mercy',
      per: [50, 100],
      text: "Apex: Healing Aura's critical heals also shield the ally for {}% of the heal, for 6 sec.",
      does: (v) => [proc('crit', PULSE, [apply(shield(0, 6, 'event', { name: 'Dawnward' }), { pct: v, of: 'amount' })])],
    }),
  ],
}
