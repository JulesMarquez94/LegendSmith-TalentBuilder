import { describe, expect, it } from 'vitest'
import type { Kit } from '../resolve.ts'
import { artifact, kitFor } from '../testkit.ts'
import { Arena } from './arena.ts'
import { SCENARIOS } from './scenarios.ts'

// The Wings (5 Dec 2026): one animation base, two artifacts. Dewlight Wings heals, Nightshade Wings poisons.
// The target dummies: a big dummy at (30, 12) and four small ones, nobody taking damage.
const DUMMIES = SCENARIOS.find((s) => s.id === 'dummies')!
// The dungeon: the boss hits the group, so there is healing to do.
const DUNGEON = SCENARIOS.find((s) => s.id === 'dungeon')!
const DT = 0.05
const still = { move: { x: 0, y: 0 }, aim: null, held: new Set<number>() }
const moving = { move: { x: 1, y: 0 }, aim: null, held: new Set<number>() }
const run = (arena: Arena, seconds: number, input = still) => {
  for (let t = 0; t < seconds - 1e-9; t += DT) arena.step(DT, input)
}
/** Presses a slot and steps until its cast is done. */
const cast = (arena: Arena, slot: number) => {
  arena.press(slot)
  arena.step(DT)
  while (arena.cast) arena.step(DT)
}
/** No crits, so numbers are exact. */
const noCrits = (kit: Kit): Kit => ({
  ...kit,
  slots: kit.slots.map((a) => a && { ...a, effects: a.effects.map((e) => ({ ...e, critChance: 0 })) }),
})
/** Every direct hit crits, for procs on crits. */
const allCrits = (kit: Kit): Kit => ({
  ...kit,
  slots: kit.slots.map((a) => a && { ...a, effects: a.effects.map((e) => ({ ...e, critChance: 100 })) }),
})
const ready = (kit: Kit, scenario = DUMMIES) => {
  const arena = new Arena(kit, scenario, { seed: 1 })
  arena.player.pos = { x: 30, y: 17 }
  return arena
}

describe('Dewlight Wings', () => {
  const dewlight = artifact('dewlight-wings')
  const kit = (ranks: Record<string, number> = {}) => noCrits(kitFor(dewlight, [], { 'dewlight-wings': ranks }))

  it('is the healer of the pair: dew starts full and refills on its own', () => {
    expect(dewlight.role).toBe('healer')
    expect(dewlight.reach).toBe('ranged')
    const arena = ready(kit())
    expect(arena.resource).toBe(800)
    expect(arena.resourceRegen()).toBe(18)
  })

  it('strikes with Moonmote and puts a mote on a different ally each cast', () => {
    const arena = ready(kit(), DUNGEON)
    cast(arena, 0)
    cast(arena, 0)
    const motes = arena.allies.filter((a) => a.hots.some((h) => h.name === 'Moonmote'))
    expect(motes).toHaveLength(2)
    expect(arena.meter.damageRows.get('Moonmote')?.hits).toBe(2)
  })

  it('sends motes to two allies at once with Twin Motes', () => {
    const arena = ready(kit({ dewdrops: 2, 'lingering-light': 2, 'twin-motes': 1 }), DUNGEON)
    cast(arena, 0)
    expect(arena.allies.filter((a) => a.hots.some((h) => h.name === 'Moonmote'))).toHaveLength(2)
  })

  it('heals the lowest ally every second you glide, with Glide Grace', () => {
    const arena = ready(kit({ 'quick-wings': 2, 'glide-grace': 2 }), DUNGEON)
    run(arena, 3, moving)
    expect(arena.meter.rows.get('Glide Grace')?.hits).toBe(3)
  })

  it('makes the next heal instant after 4 sec of gliding, with Windborne', () => {
    const k = kitFor(dewlight, ['mend'], { 'dewlight-wings': { 'quick-wings': 2, 'glide-grace': 2, windborne: 1 } })
    const arena = ready(k, DUNGEON)
    run(arena, 4, moving)
    expect(arena.buffs.find((b) => b.id === 'windborne')?.stacks).toBe(4)
    expect(arena.current(1)!.castTime).toBe(0)
    // Moonmote is no heal spell: it leaves the stacks alone.
    expect(arena.current(0)!.castTime).toBeGreaterThan(0)
  })

  it('lands 2 sec more of a mote and gives back 10 dew when it ends, with Dewfall', () => {
    const arena = ready(kit({ 'deep-dew': 2, 'morning-mist': 2, 'bright-petals': 2, dewfall: 1 }), DUNGEON)
    arena.resource = 0
    cast(arena, 0)
    const before = arena.meter.resourceGained.get('Dewfall') ?? 0
    run(arena, 6.5)
    expect((arena.meter.resourceGained.get('Dewfall') ?? 0) - before).toBe(10)
  })
})

describe('Nightshade Wings', () => {
  const nightshade = artifact('nightshade-wings')
  const kit = (ranks: Record<string, number> = {}) => noCrits(kitFor(nightshade, [], { 'nightshade-wings': ranks }))
  /** The most Nightshade stacks on any one enemy. */
  const stacksOn = (arena: Arena) =>
    Math.max(0, ...arena.enemies.flatMap((e) => e.dots.filter((d) => d.name === 'Nightshade').map((d) => d.count)))

  it('is the damage dealer of the pair: venom starts empty, a bar of 10 points', () => {
    expect(nightshade.role).toBe('damage')
    expect(nightshade.reach).toBe('ranged')
    expect(nightshade.resourceStart).toBe(0)
    expect(nightshade.stats!.maxResource! / nightshade.unit!).toBe(10)
  })

  it('adds a stack of Nightshade with every dart, up to 5, and gives 8 venom', () => {
    const arena = ready(kit())
    arena.resource = 0
    for (let i = 0; i < 7; i++) cast(arena, 0)
    expect(stacksOn(arena)).toBe(5)
    expect(arena.resource).toBeCloseTo(56)
  })

  it('stacks higher with Creeping Venom', () => {
    const arena = ready(kit({ 'deadly-nightshade': 3, 'creeping-venom': 2 }))
    for (let i = 0; i < 9; i++) cast(arena, 0)
    expect(stacksOn(arena)).toBe(7)
  })

  it('makes the next dart instant after 3 sec of gliding, with Glide Strike', () => {
    const arena = ready(kit({ 'fey-swiftness': 2, 'glide-strike': 1 }))
    run(arena, 3, moving)
    expect(arena.buffs.find((b) => b.id === 'glide-strike')?.stacks).toBe(3)
    expect(arena.current(0)!.castTime).toBe(0)
  })

  it('spreads Nightshade to a nearby enemy when a dart crits, with Virulence', () => {
    const k = allCrits(kitFor(nightshade, [], { 'nightshade-wings': { 'deadly-nightshade': 2, virulence: 1 } }))
    const arena = ready(k)
    // The first dart's crit comes before its own poison lands: the second has one to spread.
    cast(arena, 0)
    cast(arena, 0)
    expect(arena.enemies.filter((e) => e.dots.some((d) => d.name === 'Nightshade')).length).toBeGreaterThan(1)
  })

  it('makes every fifth dart instant, with 2 stacks and twice the venom, with Nightbloom', () => {
    // Creeping Venom raises the cap to 7, so the fifth dart's 2 stacks show: 4 + 2.
    const arena = ready(kit({ 'deadly-nightshade': 3, 'creeping-venom': 2, 'sharp-darts': 2, nightbloom: 1 }))
    arena.resource = 0
    for (let i = 0; i < 4; i++) cast(arena, 0)
    expect(arena.current(0)!.castTime).toBe(0)
    cast(arena, 0)
    expect(stacksOn(arena)).toBe(6)
    expect(arena.resource).toBeCloseTo(4 * 8 + 16)
  })
})
