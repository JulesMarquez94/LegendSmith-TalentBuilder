import type { TreeDef } from '../../talents/types.ts'
import { apply,buff,damage,dot,more,plus,proc,talent } from '../authoring.ts'

// Ember Flurry (29 Nov 2026; the game's "Fire Beam"): a channel that throws a small fireball at the
// enemy nearest your crosshair every 0.25 sec. Like every channel it has no set length: it drains your
// mana every second until you run out or stop it, and haste makes the fireballs come faster. It costs
// 2.5 points a second ("the channels do not consume enough"; think of it as spending imps; then "a bit cheaper"): a
// full bar lasts about 4.5 sec, so it is a burst, not a stance. No talent of a spell gives resource back. Its
// talents: a cheaper channel, more damage, and two apex talents (stacks of damage that grow while you
// channel and go when you stop; a chance on every fireball to call down a fire meteor). It throws fire from a staff, so it needs one; its talents aim only at itself.
// 6 Dec 2026 ("consume every 2 seconds ... it takes the cost once at the start of the cast and then every
// 2 seconds"): 5 points as it starts and every 2 sec after (`channelPayEvery`), as much a second as before; Lean
// Stream now stretches that to every 2.25/2.5 sec instead of cutting the cost.

/** Its fireballs, and nothing else: the meteor and splashes don't count toward the procs. */
const FIREBALL = { all: ['ember-flurry', 'ember'] } as const

/** Rising Inferno: % more damage per fireball while you channel, and the most stacks (a full bar is about 15 fireballs). */
const RISING = { pct: 3, stacks: 15 }

/** Smouldering Wake: each fireball's burn, a tick a second, each on its own timer. */
const WAKE = 4
/** Smouldering Wake starts a burn at most once in this many seconds. */
const WAKE_EVERY = 1

/** Meteor Fall: the chance per fireball, its hit and its reach. */
const METEOR = { chance: 5, amount: 94, radius: 4 }

export const emberFlurry: TreeDef = {
  id: 'ember-flurry',
  reviewed: true,
  bowForm: {
    name: 'Ember Barrage',
    look: "Small flaming arrows, one every tick, loosed as fast as the bow can draw.",
  },
  kind: 'damage',
  role: 'damage',
  madeFor: 'fire-staff',
  color: '#ff8a3d',
  columns: 4,
  pointsPerRow: 2,

  ability: {
    name: 'Ember Flurry',
    castTime: 'Channel',
    range: '40 range',
    description:
      'Channel: throw a small fireball at the enemy nearest your crosshair every 0.25 sec, taking its mana every 2 sec, until you stop or run out of mana.',
  },
  spec: {
    tags: ['ranged'],
    // 5 points (500 mana) as it starts and every 2 sec (6 Dec 2026; was 2.5 every second, 3 at first, then "a bit cheaper" on 30 Nov).
    cost: 5,
    channel: 0.25,
    channelPayEvery: 2,
    range: 40,
    effects: [{ type: 'damage', amount: 38, tags: ['ember'] }],
    text:
      'Channel: throws a fireball at the enemy nearest your crosshair within {yd(range)} yd every ' +
      '{sec(channel)} sec, for {int(e0.amount)} damage each.{if e0.splash > 0} {pct(e0.splash)}% of ' +
      'each splashes onto every other enemy within 8 yd.{end} Takes {counted(cost)} as it starts and every {sec(payEvery)} sec, and ' +
      'runs until you stop it (press it again, move or use another ability) or run out.',
  },

  talents: [
    // Row 1
    talent({
      id: 'lean-stream',
      name: 'Lean Stream',
      row: 0,
      col: 0,
      // 6 Dec 2026: it stretches the time between payments instead of cutting the cost, so it scales with any cost.
      per: [0.25, 0.5],
      text: 'Ember Flurry takes its @resource every 2.25/2.5 sec instead of every 2 sec.',
      does: (v) => [plus('payEvery', 'ember-flurry', v)],
    }),
    talent({
      id: 'searing-embers',
      name: 'Searing Embers',
      row: 0,
      col: 1,
      per: [5, 10, 15],
      text: "Ember Flurry's fireballs deal {}% more damage.",
      does: (v) => [more('amount', 'ember-flurry', v)],
    }),
    talent({
      id: 'quick-flurry',
      name: 'Quick Flurry',
      row: 0,
      col: 3,
      per: [8, 16],
      text: "Ember Flurry's fireballs come {}% faster.",
      does: (v) => [plus('channelRate', 'ember-flurry', v)],
    }),

    // Row 2
    talent({
      id: 'hot-embers',
      name: 'Hot Embers',
      row: 1,
      col: 0,
      requires: 'lean-stream',
      per: [4, 8],
      text: "Ember Flurry's fireballs have +{}% critical chance.",
      does: (v) => [plus('critChance', 'ember-flurry', v)],
    }),
    talent({
      id: 'blazing-core',
      name: 'Blazing Core',
      row: 1,
      col: 1,
      requires: 'searing-embers',
      per: [20, 40],
      text: "Ember Flurry's critical strikes deal {}% more damage.",
      does: (v) => [plus('critDamage', 'ember-flurry', v)],
    }),
    talent({
      id: 'scattering-sparks',
      name: 'Scattering Sparks',
      row: 1,
      col: 3,
      per: [10, 20, 30],
      text: '{}% of each Ember Flurry hit splashes onto every other enemy within 8 yd of its target.',
      does: (v) => [plus('splash', 'ember-flurry', v)],
    }),

    // Row 3
    talent({
      id: 'smouldering-wake',
      name: 'Smouldering Wake',
      row: 2,
      col: 0,
      requires: 'hot-embers',
      per: [2.3, 4.7],
      // 30 Nov 2026: "make it so it cannot occur more than once every 1 second" (it started a burn with every fireball
      // and every splash: more damage than the fireballs themselves).
      text: `A fireball of Ember Flurry leaves its target burning: {} damage every sec for ${WAKE} sec, each burn on its own timer. At most once every ${WAKE_EVERY} sec.`,
      does: (v) => [
        proc('hit', FIREBALL, [apply(dot(v, WAKE, 1, 'event', { name: 'Smouldering Wake', rolling: true, fixedDuration: true }))], {
          cooldown: WAKE_EVERY,
        }),
      ],
    }),

    // Row 4: the two apex talents
    talent({
      id: 'rising-inferno',
      name: 'Rising Inferno',
      row: 3,
      col: 1,
      requires: 'blazing-core',
      text:
        `Every fireball of Ember Flurry makes the next ones deal ${RISING.pct}% more damage, up to ${RISING.stacks} times ` +
        `(${RISING.pct * RISING.stacks}%). The stacks are lost when you stop channelling.`,
      does: () => [
        proc('hit', FIREBALL, [
          buff({
            id: 'rising-inferno',
            name: 'Rising Inferno',
            duration: Infinity,
            maxStacks: RISING.stacks,
            untilChannelEnds: true,
            mods: [more('amount', 'ember-flurry', RISING.pct)],
          }),
        ]),
      ],
    }),
    talent({
      id: 'meteor-fall',
      name: 'Meteor Fall',
      row: 3,
      col: 3,
      requires: 'scattering-sparks',
      text:
        `Each fireball of Ember Flurry has a ${METEOR.chance}% chance to call a fire meteor down on its target: ` +
        `${METEOR.amount} damage to it and every enemy within ${METEOR.radius} yd.`,
      does: () => [
        proc('hit', FIREBALL, [apply(damage(METEOR.amount, 'event', { name: 'Fire Meteor', radius: METEOR.radius }))], {
          chance: METEOR.chance,
        }),
      ],
    }),
  ],
}
