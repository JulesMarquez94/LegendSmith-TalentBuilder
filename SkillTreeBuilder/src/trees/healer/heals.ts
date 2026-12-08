import type { TreeDef } from '../../talents/types.ts'
import { apply,buff,cooldown,grant,heal,hot,more,plus,proc,restoreShare,shield,talent,zone } from '../authoring.ts'

// The healer's role abilities: three of these six go in the right trigger and bumper slots.
// Each tree's "heals more" talent aims at a family (direct heals, chain heals, zones, HoTs…), so a
// point in one tree also lifts every other ability of that family you have slotted. Costs and
// resource talents say "@resource", so any healing weapon can use these with its own resource.

const healer = { role: 'healer', kind: 'heal', columns: 4, pointsPerRow: 2 } as const

// ---------- Mend: direct heal ----------

/** Mend's heal before talents: Echoing Mend's second heal is a share of it. */
const MEND = 375

export const mend: TreeDef = {
  ...healer,
  id: 'mend',
  madeFor: 'tome-of-dawn',
  bowForm: {
    name: 'Mending Arrow',
    look: "A green-glowing arrow shot at the ally that dissolves into light on contact instead of piercing.",
  },
  reviewed: true,
  color: '#8fe3a0',
  ability: {
    name: 'Mend',
    castTime: '2 sec cast',
    range: '40 range',
    description: 'Heal the lowest-health ally in range for a large amount.',
  },
  spec: {
    cost: 130,
    castTime: 2,
    range: 40,
    effects: [heal(MEND)],
    text:
      'Heals the lowest-health ally within {yd(range)} yd for {int(e0.amount)}.{if e1} Then heals the ' +
      'next most injured ally for {int(e1.amount)}.{end}',
  },
  talents: [
    talent({
      id: 'greater-mend',
      name: 'Greater Mend',
      row: 0,
      col: 0,
      per: [8, 16, 24],
      text: 'Your direct heals heal {}% more.',
      does: (v) => [more('amount', 'direct-heal', v)],
    }),
    talent({
      id: 'swift-hands',
      name: 'Swift Hands',
      row: 0,
      col: 1,
      per: [0.25, 0.5],
      text: 'Mend casts {} sec faster.',
      does: (v) => [plus('castTime', 'mend', -v)],
    }),
    talent({
      id: 'triage',
      name: 'Triage',
      row: 0,
      col: 3,
      per: [25, 50],
      text: "Mend heals up to {}% more the lower its target's health: all of it on an ally near death.",
      does: (v) => [more('amount', 'mend', v, { missing: true })],
    }),
    talent({
      id: 'echoing-mend',
      name: 'Echoing Mend',
      row: 1,
      col: 0,
      requires: 'greater-mend',
      per: [20, 40],
      text: 'Mend also heals the next most injured ally for {}% as much.',
      does: (v) => [grant('mend', heal((MEND * v) / 100, 'next-lowest', { name: 'Echoing Mend' }))],
    }),
    talent({
      id: 'surge-of-light',
      name: 'Surge of Light',
      row: 1,
      col: 1,
      requires: 'swift-hands',
      per: [5, 10],
      text: 'Whenever you heal, a {}% chance that your next Mend is instant and free. At most once every 15 sec.',
      does: (v) => [
        proc(
          'heal',
          'healing',
          [
            buff({
              id: 'surge-of-light',
              name: 'Surge of Light',
              duration: 15,
              mods: [more('castTime', 'mend', -100), more('cost', 'mend', -100)],
              consumeOn: 'mend',
            }),
          ],
          { chance: v, cooldown: 15 },
        ),
      ],
    }),
    talent({
      id: 'nurturing-mend',
      name: 'Nurturing Mend',
      row: 1,
      col: 3,
      per: [10, 20],
      text: 'Mend heals {}% more on an ally with your heal-over-time effect or standing in your healing zone.',
      does: (v) => [more('amount', 'mend', v, { affected: true })],
    }),
    talent({
      id: 'mending-ward',
      name: 'Mending Ward',
      row: 2,
      col: 0,
      per: [50, 100],
      text: "{}% of Mend's overhealing becomes a shield on the target for 12 sec, up to 20% of their maximum health.",
      does: (v) => [
        proc('heal', 'mend', [apply(shield(0, 12, 'event', { name: 'Mending Ward', maxShare: 20 }), { pct: v, of: 'overheal' })], {
          when: { overheal: true },
        }),
      ],
    }),
    talent({
      id: 'empowered-mend',
      name: 'Empowered Mend',
      row: 2,
      col: 2,
      per: [20, 40],
      text: 'Mend costs {}% more and heals {}% more.',
      does: (v) => [more('cost', 'mend', v), more('amount', 'mend', v)],
    }),
    talent({
      id: 'lifeline',
      name: 'Lifeline',
      row: 3,
      col: 1,
      requires: 'surge-of-light',
      text:
        'When you or an ally drops below 15% health, you cast Mend on them at once: free, instant and off the global ' +
        'cooldown. Once every 45 sec.',
      does: () => [proc('lowHealth', 'low-health', [{ do: 'fire', ability: 'mend', at: 'event' }], { cooldown: 45 })],
    }),
  ],
}

// ---------- Chain Heal: direct heal that jumps ----------

export const chainHeal: TreeDef = {
  ...healer,
  id: 'chain-heal',
  madeFor: 'tome-of-dawn',
  bowForm: {
    name: 'Linking Arrow',
    look: "An arrow of light that strikes the ally and arcs on to the next ones as a ribbon of light.",
  },
  reviewed: true,
  color: '#5fd4c4',
  ability: {
    name: 'Chain Heal',
    castTime: '2 sec cast',
    range: '40 range',
    cooldown: '6 sec cooldown',
    description: 'Heal the lowest-health ally, then jump to 2 more, healing 25% less with each jump.',
  },
  spec: {
    cost: 160,
    castTime: 2,
    cooldown: 6,
    range: 40,
    effects: [{ type: 'chain', amount: 297, bounces: 2, falloff: 25, radius: 12, target: 'lowest', tags: ['chain'] }],
    text:
      'Heals the lowest-health ally within {yd(range)} yd for {int(e0.amount)}, then jumps to the next ' +
      'most injured ally within {yd(e0.radius)} yd, up to {e0.bounces} times. Each jump heals ' +
      '{pct(e0.falloff)}% less.{if e0.hotJumps > 0} Then it jumps on to every ally with your ' +
      'heal-over-time effect.{end}',
  },
  talents: [
    talent({
      id: 'potent-current',
      name: 'Potent Current',
      row: 0,
      col: 0,
      per: [8, 16, 24],
      text: 'Your direct heals heal {}% more.',
      does: (v) => [more('amount', 'direct-heal', v)],
    }),
    talent({
      id: 'swift-current',
      name: 'Swift Current',
      row: 0,
      col: 1,
      per: [0.25, 0.5],
      text: 'Chain Heal casts {} sec faster.',
      does: (v) => [plus('castTime', 'chain-heal', -v)],
    }),
    talent({
      id: 'extra-link',
      name: 'Extra Link',
      row: 0,
      col: 3,
      text: 'Chain Heal jumps to 1 more ally.',
      does: () => [plus('bounces', 'chain-heal', 1)],
    }),
    talent({
      id: 'strong-links',
      name: 'Strong Links',
      row: 1,
      col: 0,
      per: [5, 10, 15],
      text: 'Chain Heal loses {}% less healing per jump, however far it jumps.',
      does: (v) => [plus('falloff', 'chain-heal', -v)],
    }),
    talent({
      id: 'quick-tide',
      name: 'Quick Tide',
      row: 1,
      col: 1,
      per: [1, 2],
      text: "Chain Heal's cooldown is {} sec shorter.",
      does: (v) => [plus('cooldown', 'chain-heal', -v)],
    }),
    talent({
      id: 'flowing-current',
      name: 'Flowing Current',
      row: 1,
      col: 2,
      per: [1, 2, 3],
      text: 'Each Chain Heal heal that crits gives back {}% of your maximum @resource.',
      does: (v) => [proc('crit', 'chain-heal', [restoreShare(v)])],
    }),
    talent({
      id: 'twin-currents',
      name: 'Twin Currents',
      row: 2,
      col: 1,
      requires: 'quick-tide',
      text: 'Chain Heal holds 2 charges, but its cooldown is 2 sec longer.',
      does: () => [plus('charges', 'chain-heal', 1), plus('cooldown', 'chain-heal', 2)],
    }),
    talent({
      id: 'tidal-web',
      name: 'Tidal Web',
      row: 2,
      col: 3,
      requires: 'extra-link',
      text: 'After its jumps, Chain Heal keeps jumping to every ally with your heal-over-time effect.',
      does: () => [plus('hotJumps', 'chain-heal', 1)],
    }),
    talent({
      id: 'chain-reaction',
      name: 'Chain Reaction',
      row: 3,
      col: 2,
      requires: 'flowing-current',
      per: [25, 50],
      text:
        'When a Chain Heal heal crits, a {}% chance that a second chain starts out of that ally once the first is ' +
        'done. At most one more chain per cast.',
      does: (v) => [plus('rechain', 'chain-heal', v)],
    }),
  ],
}

// ---------- Verdant Grove: zone (was Healing Rain; 6 Dec 2026: reshaped into a green zone) ----------

export const verdantGrove: TreeDef = {
  ...healer,
  id: 'verdant-grove',
  madeFor: 'lifewarden-staff',
  bowForm: {
    name: 'Grove Arrow',
    look: "An arrow into the ground at the ally's feet; the grove grows out from where it lands.",
  },
  reviewed: true,
  color: '#6fd17a',
  ability: {
    name: 'Verdant Grove',
    castTime: 'Instant',
    range: '40 range',
    cooldown: '10 sec cooldown',
    description: 'Grow a patch of healing greenery around the lowest-health ally for 10 sec, healing everyone within 12 yd every second.',
  },
  spec: {
    cost: 200,
    cooldown: 10,
    range: 40,
    // Groves can overlap: an ally in two is healed by both.
    effects: [zone(34, 10, 1, 12, 'lowest')],
    text:
      'Grows a grove around the lowest-health ally within {yd(range)} yd. Every ally within ' +
      '{yd(e0.radius)} yd of it is healed for {overTime(e0)}. Groves can overlap.{if e0.follow} The ' +
      'grove follows that ally.{end}',
  },
  talents: [
    talent({
      id: 'lush-growth',
      name: 'Lush Growth',
      row: 0,
      col: 0,
      per: [8, 16, 24],
      text: 'Your zones heal {}% more.',
      does: (v) => [more('amount', 'zone', v)],
    }),
    talent({
      id: 'spreading-roots',
      name: 'Spreading Roots',
      row: 0,
      col: 1,
      per: [2, 4],
      text: 'Your zones are {} yd wider.',
      does: (v) => [plus('radius', 'zone', v)],
    }),
    talent({
      id: 'deep-roots',
      name: 'Deep Roots',
      row: 0,
      col: 3,
      per: [2, 4],
      text: 'Your zones last {} sec longer.',
      does: (v) => [plus('duration', 'zone', v)],
    }),
    talent({
      id: 'grove-blessed',
      name: 'Grove-Blessed',
      row: 1,
      col: 0,
      requires: 'lush-growth',
      text: 'Your direct heals on an ally standing in your healing zone get your zones\' healing bonus too.',
      does: () => [{ kind: 'mod', key: 'amount', match: 'direct-heal', when: { inZone: true }, pctOfTags: ['zone'] }],
    }),
    talent({
      id: 'wandering-grove',
      name: 'Wandering Grove',
      row: 1,
      col: 1,
      requires: 'spreading-roots',
      text: 'Verdant Grove follows the ally it was placed on.',
      does: () => [plus('follow', 'verdant-grove', 1)],
    }),
    talent({
      id: 'burst-of-growth',
      name: 'Burst of Growth',
      row: 1,
      col: 2,
      per: [125, 250],
      text: 'When placed, Verdant Grove heals for {} more, shared out among the injured allies inside it.',
      does: (v) => [plus('opening', 'verdant-grove', v)],
    }),
    talent({
      id: 'gardeners-hands',
      name: "Gardener's Hands",
      row: 1,
      col: 3,
      per: [0.25, 0.5],
      text: "Each of your direct heals takes {} sec off Verdant Grove's cooldown.",
      does: (v) => [proc('heal', 'direct-heal', [cooldown('verdant-grove', v)])],
    }),
    talent({
      id: 'overgrowth',
      name: 'Overgrowth',
      row: 2,
      col: 0,
      per: [50, 100],
      text:
        "{}% of Verdant Grove's overhealing becomes a shield on that ally for 10 sec. It stacks, up to 20% of " +
        'their maximum health.',
      does: (v) => [
        proc('heal', 'verdant-grove', [apply(shield(0, 10, 'event', { name: 'Overgrowth', maxShare: 20 }), { pct: v, of: 'overheal' })], {
          when: { overheal: true },
        }),
      ],
    }),
    talent({
      id: 'flourishing',
      name: 'Flourishing',
      row: 2,
      col: 2,
      per: [2.5, 5],
      text: 'Each second an ally spends in Verdant Grove, it heals them {}% more, up to 10 times.',
      does: (v) => [plus('swell', 'verdant-grove', v)],
    }),
    talent({
      id: 'taproot',
      name: 'Taproot',
      row: 3,
      col: 3,
      requires: 'gardeners-hands',
      text:
        'Every second, Verdant Grove takes 1 sec from one of your heal-over-time effects on an ally inside it and ' +
        'lasts that much longer, up to twice its duration.',
      does: () => [proc('tick', 'verdant-grove', [{ do: 'siphon', match: 'hot', seconds: 1, capPct: 100 }])],
    }),
  ],
}

// ---------- Renew: heal over time ----------

export const renew: TreeDef = {
  ...healer,
  id: 'renew',
  madeFor: 'lifewarden-staff',
  bowForm: {
    name: 'Seed Arrow',
    look: "An arrow that plants a glowing seed on the ally; a small vine sprouts and heals over time.",
  },
  reviewed: true,
  color: '#a6e65a',
  ability: {
    name: 'Renew',
    castTime: 'Instant',
    range: '40 range',
    description: 'Heal the lowest-health ally without Renew over 18 sec.',
  },
  spec: {
    cost: 120,
    range: 40,
    effects: [hot(23, 18, 1, 'lowest-missing')],
    text:
      'Heals the lowest-health ally within {yd(range)} yd {if e0.copies > 1}who has fewer than ' +
      "{e0.copies} of your Renews{else}who doesn't have Renew{end} for {overTime(e0)}.",
  },
  talents: [
    talent({
      id: 'verdant',
      name: 'Verdant',
      row: 0,
      col: 0,
      per: [8, 16, 24],
      text: 'Your heal-over-time effects heal {}% more.',
      does: (v) => [more('amount', 'hot', v)],
    }),
    talent({
      id: 'lasting-renewal',
      name: 'Lasting Renewal',
      row: 0,
      col: 1,
      per: [3, 6],
      text: 'Renew lasts {} sec longer.',
      does: (v) => [plus('duration', 'renew', v)],
    }),
    talent({
      id: 'frugal-renewal',
      name: 'Frugal Renewal',
      row: 0,
      col: 3,
      per: [10, 20],
      text: 'Renew costs {}% less.',
      does: (v) => [more('cost', 'renew', -v)],
    }),
    talent({
      id: 'evergreen',
      name: 'Evergreen',
      row: 1,
      col: 0,
      text: 'When Renew heals an ally at full health, it lasts 1 sec longer, up to 12 sec longer in all.',
      does: () => [
        proc('heal', 'renew', [{ do: 'extend', match: 'renew', seconds: 1, scope: 'source', capSec: 12 }], { when: { full: true } }),
      ],
    }),
    talent({
      id: 'wandering-seed',
      name: 'Wandering Seed',
      row: 1,
      col: 1,
      requires: 'lasting-renewal',
      per: [3, 6],
      text:
        "Each time Renew heals, a {}% chance it spreads to the most injured ally within 20 yd who doesn't have it. " +
        "A Renew that spread doesn't spread again.",
      does: (v) => [proc('heal', 'renew', [{ do: 'jump', range: 20 }], { chance: v })],
    }),
    talent({
      id: 'quickening',
      name: 'Quickening',
      row: 1,
      col: 3,
      per: [10, 20],
      text: 'Renew ticks {}% faster.',
      does: (v) => [more('tickRate', 'renew', v)],
    }),
    talent({
      id: 'renewing-burst',
      name: 'Renewing Burst',
      row: 2,
      col: 0,
      per: [2, 4],
      text: 'Renew heals for {} sec worth of its healing when it lands, and again when it runs out.',
      does: (v) => [plus('bookend', 'renew', v)],
    }),
    talent({
      id: 'thriving',
      name: 'Thriving',
      row: 2,
      col: 2,
      per: [3, 6, 9],
      text: 'Renew heals {}% more for each of your heal-over-time effects on its target, itself included.',
      does: (v) => [more('amount', 'renew', v, { each: 'hot' })],
    }),
    talent({
      id: 'twin-renewal',
      name: 'Twin Renewal',
      row: 3,
      col: 1,
      requires: 'wandering-seed',
      text: 'You can have 2 Renews on each ally.',
      does: () => [plus('copies', 'renew', 1)],
    }),
  ],
}

// ---------- Bloom: spends resource to burst everyone your HoTs and zones touch ----------

export const bloom: TreeDef = {
  ...healer,
  id: 'bloom',
  madeFor: 'lifewarden-staff',
  bowForm: {
    name: 'Blossom Arrow',
    look: "An arrow shot into the air that bursts into petals over everyone your heals touch.",
  },
  color: '#f2a7cf',
  ability: {
    name: 'Bloom',
    castTime: 'Instant',
    range: '40 range',
    cooldown: '8 sec cooldown',
    description:
      'Make your healing bloom: every ally with one of your heal-over-time effects, or standing in one of your zones, is healed. Costs more for each ally.',
  },
  spec: {
    cost: 60,
    cooldown: 8,
    range: 40,
    effects: [{ type: 'bloom', amount: 141, extraCost: 30, target: 'all' }],
    text:
      'Heals every ally within {yd(range)} yd who has one of your heal-over-time effects or stands in ' +
      'one of your zones for {int(e0.amount)}. Costs {int(e0.extraCost)} more {resource} for each ally ' +
      'healed, most injured first.',
  },
  talents: [
    talent({
      id: 'full-bloom',
      name: 'Full Bloom',
      row: 0,
      col: 0,
      per: [6, 12, 18],
      text: 'All your healing is {}% stronger on allies who have one of your heal-over-time effects or stand in one of your zones.',
      does: (v) => [more('amount', 'healing', v, { affected: true })],
    }),
    talent({
      id: 'thrifty-bloom',
      name: 'Thrifty Bloom',
      row: 0,
      col: 1,
      per: [33, 66],
      text: "Bloom's extra cost for each ally healed is {}% lower.",
      does: (v) => [more('extraCost', 'bloom', -v)],
    }),
    talent({
      id: 'nurture',
      name: 'Nurture',
      row: 1,
      col: 0,
      per: [10, 20, 30],
      text: 'Bloom heals {}% more on allies who have one of your heal-over-time effects and stand in one of your zones.',
      does: (v) => [more('amount', 'bloom', v, { targetHas: 'hot', inZone: true })],
    }),
    talent({
      id: 'rekindle',
      name: 'Rekindle',
      row: 1,
      col: 2,
      per: [1, 2],
      text: 'Bloom adds {} sec to your heal-over-time effects on each ally it heals.',
      does: (v) => [proc('heal', 'bloom', [{ do: 'extend', match: 'hot', seconds: v, scope: 'event' }])],
    }),
    talent({
      id: 'ripening',
      name: 'Ripening',
      row: 1,
      col: 3,
      per: [0.5, 1],
      text: "Each critical heal from your heal-over-time effects takes {} sec off Bloom's cooldown.",
      does: (v) => [proc('crit', 'hot', [cooldown('bloom', v)])],
    }),
    talent({
      id: 'burst-of-life',
      name: 'Burst of Life',
      row: 2,
      col: 1,
      text: 'Bloom also heals for 2 sec worth of your heal-over-time effects on each ally it heals, right away.',
      does: () => [proc('heal', 'bloom', [{ do: 'pulse', match: 'hot', seconds: 2 }])],
    }),
    talent({
      id: 'zone-surge',
      name: 'Zone Surge',
      row: 2,
      col: 3,
      text: 'Bloom makes each of your zones heal everyone inside for 2 sec worth of healing, right away.',
      does: () => [proc('cast', 'bloom', [{ do: 'pulse', match: 'zone', seconds: 2 }])],
    }),
    talent({
      id: 'everblossom',
      name: 'Everblossom',
      row: 3,
      col: 0,
      requires: 'nurture',
      per: [15, 30],
      text: 'Bloom has a {}% chance not to go on cooldown.',
      does: (v) => [proc('cast', 'bloom', [cooldown('bloom', Infinity)], { chance: v })],
    }),
    talent({
      id: 'petal-shield',
      name: 'Petal Shield',
      row: 3,
      col: 2,
      requires: 'rekindle',
      per: [20, 40],
      text: 'Bloom shields each ally it heals for {}% of the healing, for 6 sec.',
      does: (v) => [
        proc('heal', 'bloom', [apply(shield(0, 6, 'event', { name: 'Petal Shield' }), { pct: v, of: 'amount' })]),
      ],
    }),
  ],
}

// ---------- Conduit: passive, your main attack heals ----------

export const conduit: TreeDef = {
  ...healer,
  id: 'conduit',
  madeFor: 'grovekeeper-bow',
  color: '#ffd23f',
  ability: {
    name: 'Conduit',
    castTime: 'Passive',
    range: '40 range',
    description: 'Passive. Whenever your main attack hits, the lowest-health ally is healed as well.',
  },
  spec: {
    range: 40,
    passive: { on: 'hit', match: 'main-attack' },
    effects: [{ type: 'chain', amount: 39, bounces: 0, falloff: 20, radius: 10, target: 'lowest', tags: ['chain'] }],
    text:
      'Passive. Whenever your main attack hits, {if e0.targets > 1}the {e0.targets} lowest-health ' +
      'allies{else}the lowest-health ally{end} within {yd(range)} yd is healed for ' +
      '{int(e0.amount)}.{if e0.bounces > 0} It then jumps up to {e0.bounces} times to allies within ' +
      '{yd(e0.radius)} yd, {pct(e0.falloff)}% less each jump.{end}',
  },
  talents: [
    talent({
      id: 'strong-current',
      name: 'Strong Current',
      row: 0,
      col: 0,
      per: [6, 12],
      text: 'Your direct heals heal {}% more.',
      does: (v) => [more('amount', 'direct-heal', v)],
    }),
    talent({
      id: 'grounded',
      name: 'Grounded',
      row: 0,
      col: 2,
      per: [15, 30],
      text: 'Conduit heals {}% more on allies standing in your zones.',
      does: (v) => [more('amount', 'conduit', v, { inZone: true })],
    }),
    talent({
      id: 'mercy-current',
      name: 'Mercy Current',
      row: 0,
      col: 3,
      per: [15, 30],
      // Was Siphon (mana back): a shared ability's talents give no resource (29 Nov).
      text: 'Conduit heals {}% more on allies below 50% health.',
      does: (v) => [more('amount', 'conduit', v, { targetBelow: 50 })],
    }),
    talent({
      id: 'latent-charge',
      name: 'Latent Charge',
      row: 1,
      col: 0,
      requires: 'strong-current',
      per: [5, 10],
      text:
        'Each main attack hit that fires Conduit gives you a stack of Latent Charge, up to 5. The next direct heal ' +
        'you cast uses them all and heals {}% more per stack.',
      does: (v) => [
        proc('hit', 'main-attack', [
          buff({
            id: 'latent-charge',
            name: 'Latent Charge',
            duration: 15,
            maxStacks: 5,
            mods: [more('amount', 'direct-heal', v)],
            consumeOn: 'direct-heal',
          }),
        ]),
      ],
    }),
    talent({
      id: 'split-current',
      name: 'Split Current',
      row: 1,
      col: 1,
      per: [1, 2],
      text: 'Conduit heals {} more allies.',
      does: (v) => [plus('targets', 'conduit', v)],
    }),
    talent({
      id: 'quickened-bolts',
      name: 'Quickened Bolts',
      row: 2,
      col: 1,
      per: [0.1, 0.2],
      text: "Your main attack's global cooldown is {} sec shorter.",
      does: (v) => [plus('gcd', 'main-attack', -v)],
    }),
    talent({
      id: 'feedback',
      name: 'Feedback',
      row: 2,
      col: 3,
      requires: 'mercy-current',
      per: [10, 20],
      text: 'When Conduit critically heals, your next heal costs {}% less.',
      does: (v) => [
        proc('crit', 'conduit', [
          buff({
            id: 'feedback',
            name: 'Feedback',
            duration: 10,
            mods: [more('cost', 'healing', -v)],
            consumeOn: 'healing',
          }),
        ]),
      ],
    }),
    talent({
      id: 'overdrive',
      name: 'Overdrive',
      row: 3,
      col: 0,
      requires: 'latent-charge',
      text: 'Your spells cost 100% more @resource and heal 60% more.',
      does: () => [more('cost', 'spell', 100), more('amount', { all: ['spell', 'healing'] }, 60)],
    }),
    talent({
      id: 'arc-conduit',
      name: 'Arc Conduit',
      row: 3,
      col: 1,
      requires: 'quickened-bolts',
      text: "Conduit's heal jumps to 2 more allies within 10 yd, healing 20% less each jump.",
      does: () => [plus('bounces', 'conduit', 2)],
    }),
    talent({
      id: 'overload',
      name: 'Overload',
      row: 3,
      col: 2,
      per: [15, 30],
      text: 'Your main attack has a {}% chance to fire Conduit twice.',
      does: (v) => [proc('hit', 'main-attack', [{ do: 'fire', ability: 'conduit' }], { chance: v })],
    }),
  ],
}
