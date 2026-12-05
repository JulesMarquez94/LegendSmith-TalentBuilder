import type { BuffSpec,CharStats } from '../../game/types.ts'
import type { ArtifactDef,TreeDef } from '../../talents/types.ts'
import { apply,buff,damage,more,plus,proc,restore,stat,talent } from '../authoring.ts'

// The summoner's artifact. Its resource is imps: the main attack, a 1.7 sec cast, summons two, every imp
// attacks your target on its own, and the book's spells are paid for by sacrificing imps. Jules (1 Dec
// 2026): imps never leave on their own, they come two at a time, and a full bar is worth the same as
// any other weapon's: imps count in twos (`unit: 2`), so the bar is 20 imps = 10 points and a 3-point
// spell sacrifices 6. Each imp throws a firebolt for 30 every 3 sec (the old one-a-point imps: 40 every
// 1.5 sec); a new imp's first firebolt comes quickly, so this keeps the imps' damage where it was (about
// 50 a second when you spend as you go). 5 Dec 2026 squish: every number ÷6.4 and written for level 1, so 4.7 a firebolt. Summon Imp casts in 1.7 sec, so a 3-point spell comes about
// every 6 sec, like every other weapon's.

/** Dark Bargain's buffs: each sacrificed imp gives one of them at random, for this long. */
const BARGAIN_SECONDS = 10

const bargain = (id: string, name: string, stats: Partial<CharStats>): BuffSpec => ({
  id: `dark-bargain-${id}`,
  name: `Dark Bargain: ${name}`,
  duration: BARGAIN_SECONDS,
  maxStacks: Infinity,
  keepsTimer: true,
  stats,
})

const tree: TreeDef = {
  id: 'tome-of-summoning',
  reviewed: true,
  kind: 'artifact',
  role: 'damage',
  color: '#c89b4c',
  columns: 4,
  pointsPerRow: 2,

  ability: {
    name: 'Summon Imp',
    castTime: '1.7 sec cast',
    range: 'Self',
    description: 'Summon 2 imps that fight for you until your spells sacrifice them.',
  },
  spec: {
    tags: ['main-attack', 'summon'],
    castTime: 1.7,
    effects: [{ type: 'restore', restore: 1, name: 'Summon Imp' }],
    // No duration: imps stay until a spell sacrifices them.
    minion: { type: 'minion', name: 'Imp', amount: 4.7, interval: 3, target: 'target', tags: ['imp'] },
    text:
      'Summon {counted(e0.restore)}. Each imp hurls a firebolt at the enemy nearest your crosshair for ' +
      '{int(minion.amount)} damage every {sec(minion.interval)} sec, and stays until one of your spells ' +
      'sacrifices it: spells sacrifice 2 imps for each point they cost.',
  },

  talents: [
    // Row 1
    // Was Lasting Pact (imps stay longer) until imps stopped leaving on their own.
    talent({
      id: 'infernal-pact',
      name: 'Infernal Pact',
      row: 0,
      col: 0,
      per: [10, 20],
      text: 'Your imps’ firebolts deal {}% more damage.',
      does: (v) => [more('amount', 'imp', v)],
    }),
    talent({
      id: 'infernal-haste',
      name: 'Infernal Haste',
      row: 0,
      col: 1,
      per: [3, 6],
      text: 'You have +{}% haste.',
      does: (v) => [stat('haste', v)],
    }),
    talent({
      id: 'quick-summons',
      name: 'Quick Summons',
      row: 0,
      col: 3,
      per: [0.1, 0.2],
      text: 'Summon Imp casts {} sec faster.',
      does: (v) => [plus('castTime', 'main-attack', -v)],
    }),

    // Row 2
    // Was "add 1 sec to every imp" until imps stopped leaving on their own.
    talent({
      id: 'bloodbound',
      name: 'Bloodbound',
      row: 1,
      col: 0,
      requires: 'infernal-pact',
      per: [1.6, 3.1],
      text: 'Each imp you sacrifice hurls a last firebolt at the enemy nearest your crosshair for {} damage.',
      does: (v) => [proc('sacrifice', 'sacrifice', [apply(damage(v, 'target', { name: 'Bloodbound' }))])],
    }),
    talent({
      id: 'frenzied-imps',
      name: 'Frenzied Imps',
      row: 1,
      col: 1,
      per: [10, 20],
      text: 'Your minions attack {}% faster: your imps and any others.',
      does: (v) => [more('tickRate', 'minion', v)],
    }),
    talent({
      id: 'quick-invocation',
      name: 'Quick Invocation',
      row: 1,
      col: 3,
      requires: 'quick-summons',
      per: [4, 8],
      text:
        'Every second you spend moving gives you a stack of Quick Invocation: your next summon spell casts {}% ' +
        'faster for each stack, and instantly at 100%.',
      does: (v) => [
        proc('moving', 'moving', [
          buff({
            id: 'quick-invocation',
            name: 'Quick Invocation',
            duration: Infinity,
            maxStacks: Math.ceil(100 / v),
            consumeOn: 'summon',
            mods: [more('castTime', 'summon', -v)],
          }),
        ]),
      ],
    }),

    // Row 3
    talent({
      id: 'spawning',
      name: 'Spawning',
      row: 2,
      col: 1,
      requires: 'frenzied-imps',
      per: [2, 4],
      text: "Your imps' attacks have a {}% chance to summon 2 more imps, at most once every 15 sec.",
      does: (v) => [proc('hit', 'imp', [restore(2)], { chance: v, cooldown: 15 })],
    }),
    talent({
      id: 'stubborn-imps',
      name: 'Stubborn Imps',
      row: 2,
      col: 2,
      per: [2, 4],
      text: 'Each imp you sacrifice has a {}% chance to survive, and isn’t spent.',
      does: (v) => [stat('spareChance', v)],
    }),

    // Row 4
    talent({
      id: 'dark-bargain',
      name: 'Dark Bargain',
      row: 3,
      col: 2,
      requires: 'stubborn-imps',
      text:
        `Every imp you sacrifice gives you, at random, +0.5% haste, +0.5% critical chance, +1% echo or +0.25% ` +
        `minion power for ${BARGAIN_SECONDS} sec. Each stacks, but a new stack doesn’t refresh its timer.`,
      does: () => [
        proc('sacrifice', 'sacrifice', [
          {
            do: 'oneOf',
            actions: [
              // Half of what they gave when an imp was a whole point: twice as many imps go now.
              buff(bargain('haste', 'Haste', { haste: 0.5 })),
              buff(bargain('crit', 'Critical', { crit: 0.5 })),
              buff(bargain('echo', 'Echo', { echo: 1 })),
              buff(bargain('minion-power', 'Minion power', { minionPower: 0.25 })),
            ],
          },
        ]),
      ],
    }),
    talent({
      id: 'twin-summons',
      name: 'Twin Summons',
      row: 3,
      col: 3,
      requires: 'quick-invocation',
      text: 'Every sixth Summon Imp summons 4 imps instead of 2.',
      does: () => [proc('cast', 'main-attack', [restore(2)], { every: 6 })],
    }),
  ],
}

export const tomeOfSummoning: ArtifactDef = {
  id: 'tome-of-summoning',
  name: 'Tome of Summoning',
  color: '#c89b4c',
  role: 'damage',
  reach: 'ranged',
  resource: 'Imps',
  resourceStart: 0,
  // Imps count in twos: 20 imps make the same 10 points as any other weapon's full bar.
  unit: 2,
  traits: ['book'],
  stats: { maxResource: 20, resourceRegen: 0 },
  description: 'Damage. Summon imps two at a time; they fight for you until you sacrifice them to pay for your spells.',
  tree,
}
