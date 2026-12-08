import { describe, expect, it } from 'vitest'
import type { Kit } from '../resolve.ts'
import { artifact, kitFor } from '../testkit.ts'
import { Arena } from './arena.ts'
import { SCENARIOS, type Scenario } from './scenarios.ts'

// The first versions of the Sword & Shield, Greatsword, Tome of Dawn and Spear, and the arena's
// tank rules they lean on: you take the tank's place, fervor from damage, parries and taunts.

const scenario = (id: string) => SCENARIOS.find((s) => s.id === id)!
const DUMMIES = scenario('dummies')
/** Two tanks the boss swaps between every 5 sec, and nothing else hitting anyone. */
const SWAP: Scenario = {
  ...scenario('dungeon'),
  party: [
    { name: 'Tank', role: 'tank', maxHp: 4680, home: { x: 30, y: 15.5 }, dps: 0 },
    { name: 'Off tank', role: 'tank', maxHp: 4680, home: { x: 31.2, y: 15.5 }, dps: 0 },
  ],
  boss: { name: 'Boss', maxHp: Infinity },
  events: [{ kind: 'melee', every: 1, amount: 156, swap: 5 }],
  botHealer: undefined,
  noDeaths: true,
}

const DT = 0.05
const run = (arena: Arena, seconds: number) => {
  for (let t = 0; t < seconds - 1e-9; t += DT) arena.step(DT)
}
const cast = (arena: Arena, slot: number) => {
  arena.press(slot)
  arena.step(DT)
  while (arena.cast) arena.step(DT)
}
const withStats = (kit: Kit, stats: Partial<Kit['character']['stats']>): Kit => ({
  ...kit,
  character: { ...kit.character, stats: { ...kit.character.stats, ...stats } },
})

const sword = artifact('sword-and-shield')
const greatsword = artifact('greatsword')
const dawn = artifact('tome-of-dawn')
const spear = artifact('spear')

describe('a tank', () => {
  it("takes the tank's place, and a bot heals from your usual spot", () => {
    const arena = new Arena(kitFor(sword, [null, null, null, null, null, null]), scenario('dungeon'), { seed: 1 })
    expect(arena.allies.map((a) => [a.name, a.role])).toEqual([
      ['You', 'tank'],
      ['Bot healer', 'healer'],
      ['Blade', 'damage'],
      ['Archer', 'damage'],
    ])
    expect(arena.player.pos).toEqual({ x: 30, y: 15.5 })
    expect(arena.allies[1].pos).toEqual(scenario('dungeon').playerHome)
  })

  it('takes the boss hits', () => {
    const arena = new Arena(kitFor(sword, [null, null, null, null, null, null]), SWAP, { seed: 1 })
    expect(arena.allies.map((a) => a.name)).toEqual(['You', 'Off tank'])
    expect(arena.player.role).toBe('tank')
    expect(arena.player.pos).toEqual({ x: 30, y: 15.5 })
    run(arena, 3)
    expect(arena.player.hp).toBeLessThan(arena.player.maxHp)
  })

  it('pulls the boss off the other tank with Provoke', () => {
    const kit = withStats(kitFor(sword, ['provoke', null, null, null, null, null]), { health: 4680 })
    const arena = new Arena(kit, SWAP, { seed: 1 })
    // From 5 sec the boss swings at the off tank.
    run(arena, 5.5)
    const hp = arena.player.hp
    run(arena, 1.5)
    expect(arena.player.hp).toBe(hp)
    cast(arena, 1)
    expect(arena.boss.tauntedUntil).toBeCloseTo(arena.time + 6, 0)
    run(arena, 1.5)
    expect(arena.player.hp).toBeLessThan(hp)
  })

  it('taunts every enemy around you with Tremor', () => {
    const kit = kitFor(greatsword, ['tremor', null, null, null, null, null])
    const arena = new Arena(kit, DUMMIES, { seed: 1 })
    arena.resource = 20
    cast(arena, 1)
    expect(arena.resource).toBe(0)
    // The boss and the two near dummies are within 8 yd of the tank's spot; the far two aren't.
    expect(arena.enemies.filter((e) => e.tauntedUntil > arena.time)).toHaveLength(3)
  })
})

describe('the tank role abilities', () => {
  /** The dungeon group with you as the tank, no healer, and only this hitting anyone. */
  const only = (events: Scenario['events']): Scenario => ({ ...scenario('dungeon'), events, botHealer: undefined, noDeaths: true })
  const pulses = (every: number, amount: number): Scenario => only([{ kind: 'pulse', name: 'Test pulse', every, amount, first: every }])
  const dealt = (arena: Arena, name: string) => arena.meter.damageRows.get(name)
  const healed = (arena: Arena, name: string) => arena.meter.rows.get(name)?.healing ?? 0

  it('strikes the enemies around you with Retribution when you take damage, healing you for half of it', () => {
    // Enough health that no swing is a killing blow.
    const arena = new Arena(withStats(kitFor(sword, ['retribution', null, null, null, null, null]), { health: 1560 }), SWAP, { seed: 1 })
    expect(arena.use(1)).toBe('Retribution is passive')
    run(arena, 3.1)
    // Three swings, three strikes on the boss beside you.
    const row = dealt(arena, 'Retribution')!
    expect(row.hits).toBe(3)
    expect(healed(arena, 'Retribution')).toBeCloseTo(row.damage / 2)
  })

  it('goes off at most once a second, however many hits land', () => {
    const arena = new Arena(kitFor(sword, ['retribution', null, null, null, null, null]), pulses(0.25, 50), { seed: 1 })
    run(arena, 0.3)
    const each = dealt(arena, 'Retribution')!.hits
    expect(each).toBeGreaterThan(0)
    // Eight hits by 2 sec, but only the ones at 0.25 and 1.25 sec set it off.
    run(arena, 1.8)
    expect(dealt(arena, 'Retribution')!.hits).toBe(2 * each)
  })

  it("moves 15% of each ally's damage to you with Shared Burden, through your own damage reduction", () => {
    const lost = (burden: boolean) => {
      const kit = kitFor(sword, [null, burden ? 'shared-burden' : null, null, null, null, null])
      const arena = new Arena(kit, pulses(1, 500), { seed: 1 })
      run(arena, 1.1)
      const blade = arena.allies.find((a) => a.name === 'Blade')!
      const allies = arena.allies.filter((a) => !a.isPlayer).length
      return { blade: blade.maxHp - blade.hp, you: arena.player.maxHp - arena.player.hp, allies }
    }
    const without = lost(false)
    const shared = lost(true)
    expect(without).toMatchObject({ blade: 500, you: 500 })
    expect(shared.blade).toBeCloseTo(425)
    expect(shared.you).toBeCloseTo(500 + 75 * shared.allies)
  })

  it("leaves a hit bigger than an ally's whole health to them alone", () => {
    const arena = new Arena(withStats(kitFor(sword, [null, 'shared-burden', null, null, null, null]), { health: 100000 }), pulses(1, 20000), { seed: 1 })
    run(arena, 1.1)
    // 20,000 on 1,244 health: nothing comes to you but your own 20,000.
    expect(arena.player.maxHp - arena.player.hp).toBeCloseTo(20000)
  })
})

describe('the Sword & Shield', () => {
  it('gains fervor from Shield Bash and from the damage you take, up to 10% of your health a second', () => {
    const arena = new Arena(kitFor(sword, [null, null, null, null, null, null]), SWAP, { seed: 1 })
    expect(arena.resource).toBe(0)
    cast(arena, 0)
    expect(arena.meter.resourceGained.get('Shield Bash')).toBe(5)
    run(arena, 3)
    // One swing a second for 156: 15.6% of your 1,000 health, but only 10% a second counts, at 0.4 a 1%.
    expect(arena.meter.resourceGained.get('Taking damage')).toBeCloseTo(12)
  })

  it('gives 0.4 fervor for each 1% of your health a hit takes, under the cap', () => {
    const arena = new Arena(withStats(kitFor(sword, [null, null, null, null, null, null]), { health: 3900 }), SWAP, { seed: 1 })
    run(arena, 3.1)
    // Swings of about 156 on 3,900 health: about 4% each, all of it counted.
    const lost = (100 * (3900 - arena.player.hp)) / 3900
    expect(lost).toBeGreaterThan(11)
    expect(arena.meter.resourceGained.get('Taking damage')).toBeCloseTo(0.4 * lost)
  })

  it('counts what a shield soaks, and one big hit only up to the cap', () => {
    const kit = withStats(kitFor(sword, ['shield-block', null, null, null, null, null]), { health: 1560 })
    const arena = new Arena(kit, SWAP, { seed: 1 })
    arena.resource = 30
    cast(arena, 1)
    const before = arena.meter.resourceGained.get('Taking damage') ?? 0
    run(arena, 1)
    // Shield Block soaks the 156 (10% of 1,560): it still counts, all 10% (4 fervor).
    expect(arena.player.hp).toBe(1560)
    expect((arena.meter.resourceGained.get('Taking damage') ?? 0) - before).toBeCloseTo(4)
  })

  it('spends fervor on Shield Block, a shield on you', () => {
    const kit = withStats(kitFor(sword, ['shield-block', null, null, null, null, null]), { health: 1560 })
    const arena = new Arena(kit, DUMMIES, { seed: 1 })
    arena.resource = 30
    cast(arena, 1)
    expect(arena.resource).toBe(0)
    expect(arena.player.shields).toEqual([expect.objectContaining({ name: 'Shield Block', amount: 313 })])
  })

  it('caps Shield Block, like every shield, at half your health', () => {
    // A bare kit's 1,000 health no longer caps the 313: the old bare 2,400 health, ÷ 6.4 like the shield.
    const arena = new Arena(withStats(kitFor(sword, ['shield-block', null, null, null, null, null]), { health: 375 }), DUMMIES, { seed: 1 })
    arena.resource = 30
    cast(arena, 1)
    expect(arena.player.shields[0].amount).toBe(375 / 2)
  })
})

describe('the Greatsword', () => {
  it('parries melee swings, gaining momentum and striking back with Riposte', () => {
    const kit = withStats(kitFor(greatsword, [null, null, null, null, null, null], { greatsword: { riposte: 2 } }), { parry: 100 })
    const arena = new Arena(kit, SWAP, { seed: 1 })
    run(arena, 3.5)
    expect(arena.player.hp).toBe(arena.player.maxHp)
    expect(arena.meter.resourceGained.get('Parry')).toBe(30)
    expect(arena.meter.damageRows.get('Riposte')?.hits).toBe(3)
  })

  it('hits every enemy close to its target with Wide Swing', () => {
    const arena = new Arena(kitFor(greatsword, [null, null, null, null, null, null]), DUMMIES, { seed: 1 })
    cast(arena, 0)
    expect(arena.meter.damageRows.get('Wide Swing')?.hits).toBe(3)
    expect(arena.resource).toBe(7)
  })
})

describe('the Tome of Dawn', () => {
  it('wards the lowest-health ally with Dawn Bolt', () => {
    const quiet: Scenario = { ...scenario('practice'), events: [], startHealth: 0.5 }
    const arena = new Arena(kitFor(dawn, [null, null, null, null, null, null]), quiet, { seed: 1 })
    cast(arena, 0)
    const warded = arena.allies.filter((a) => a.shields.length > 0)
    expect(warded).toHaveLength(1)
    expect(warded[0].shields[0]).toMatchObject({ name: 'Dawn Ward', amount: 55 })
  })

  it('counts what the ward soaks as healing on the meter', () => {
    // The practice party loses health all the time, so the ward is used up within a few seconds.
    const arena = new Arena(kitFor(dawn, [null, null, null, null, null, null]), scenario('practice'), { seed: 1 })
    cast(arena, 0)
    run(arena, 5)
    expect(arena.meter.rows.get('Dawn Ward')?.healing).toBeCloseTo(55)
  })

  it('pays for the shared heals with light', () => {
    const arena = new Arena(kitFor(dawn, ['mend', null, null, null, null, null]), DUMMIES, { seed: 1 })
    expect(arena.resource).toBe(600)
    cast(arena, 1)
    expect(arena.meter.resourceSpent.get('Mend')).toBe(130)
  })
})

describe('the Spear', () => {
  it('alternates a thrust at one enemy and a sweep around it, from 8 yd', () => {
    const arena = new Arena(kitFor(spear, [null, null, null, null, null, null]), DUMMIES, { seed: 1 })
    arena.player.pos = { x: 30, y: 21 }
    cast(arena, 0)
    run(arena, 1)
    cast(arena, 0)
    expect(arena.meter.damageRows.get('Thrust')?.hits).toBe(1)
    // The boss and all four dummies are within 6 yd of the boss.
    expect(arena.meter.damageRows.get('Sweep')?.hits).toBe(5)
  })
})
