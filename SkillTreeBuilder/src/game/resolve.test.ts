import { describe, expect, it } from 'vitest'
import { TREES } from '../trees/index.ts'
import { chainTotal, periodicTotal, reach } from './resolve.ts'
import { lifewardenStaff } from '../trees/healer/staff.ts'
import { Arena } from './sim/arena.ts'
import { SCENARIOS } from './sim/scenarios.ts'
import { GEAR_PRESETS } from './gear.ts'
import { GEAR_TIERS } from '../talents/levels.ts'
import { abilityIn, healerKit, kitFor } from './testkit.ts'

const SLOTS = ['mend', 'renew', 'verdant-grove', 'lifetide', 'dash']

const talentOf = (treeId: string, talentId: string) => TREES.find((t) => t.id === treeId)!.talents.find((t) => t.id === talentId)!

describe('base numbers', () => {
  const kit = healerKit(SLOTS)

  it('come from the staff and the level 1 base', () => {
    expect(kit.resource).toBe('Mana')
    expect(kit.character.stats).toMatchObject({ health: 1000, maxResource: 1000, resourceRegen: 8, crit: 5, critDamage: 50 })
  })

  it('match each ability card', () => {
    const mend = abilityIn(kit, 'mend')
    expect(mend).toMatchObject({ cost: 130, castTime: 2, range: 40, gcd: 1, charges: 1, resource: 'mana' })
    expect(mend.effects[0]).toMatchObject({ amount: 375, critChance: 5, critMultiplier: 1.5 })
    expect(mend.text).toContain('375')

    const renew = abilityIn(kit, 'renew').effects[0]
    expect(renew).toMatchObject({ amount: 23, interval: 1, duration: 18, ticks: 18 })
    expect(periodicTotal(renew)).toBe(414)
    expect(abilityIn(kit, 'renew').text).toContain('23 every 1 sec for 18 sec, for a total of 414')

    // 141 on the first tick, 15% less on each of the next nine.
    expect(periodicTotal(abilityIn(kit, 'lifetide').effects[0])).toBeCloseTo((141 * (1 - 0.85 ** 10)) / 0.15, 1)
    expect(abilityIn(kit, 'dash')).toMatchObject({ gcd: 0, charges: 2, cooldown: 8, echo: 0 })
  })

  it("add up a chain's jumps", () => {
    const chain = abilityIn(healerKit(['chain-heal']), 'chain-heal').effects[0]
    expect(chainTotal(chain)).toBeCloseTo(297 * (1 + 0.75 + 0.75 ** 2))
  })
})

describe('gear', () => {
  it('raises heals with Power and speeds casts and ticks with Haste', () => {
    const kit = healerKit(SLOTS, {}, { Ring: { slot: 'Ring', rarity: 'epic', itemLevel: 120, stats: ['haste', 'crit'] } })
    const mend = abilityIn(kit, 'mend')
    // Level 1 gives no Power; an item level 120 ring gives a twelfth of 25% × its strength (3.02): 6.3%.
    expect(kit.character.stats.power).toBe(6.3)
    expect(mend.effects[0].amount).toBeCloseTo(375 * 1.063)
    // An even epic Haste and Critical ring: 30% and 50% over 18 (12 items at 150%) each, times its 1.5… 4 / 6.
    expect(mend.castTime).toBeCloseTo(2 / (1 + 30 / 18 / 100))
    expect(mend.effects[0].critChance).toBeCloseTo(5 + 50 / 18)
  })

  it('fits more ticks into the same duration with Haste, and lengthens it with Potency', () => {
    const hasty = healerKit(SLOTS)
    const renewFor = (haste: number, potency: number) => {
      const stats = { ...hasty.character.stats, haste, potency }
      return hasty.resolve('renew', [], stats)!.effects[0]
    }
    // 20% haste: a tick every 0.83 sec, 21.6 of them in 18 sec. The last 0.6 heals 60% of a tick.
    expect(renewFor(20, 0)).toMatchObject({ duration: 18, ticks: 21 })
    expect(periodicTotal(renewFor(20, 0))).toBeCloseTo(23 * 21.6)
    expect(renewFor(0, 20).duration).toBeCloseTo(21.6)
    expect(renewFor(0, 20).ticks).toBe(21)
    expect(periodicTotal(renewFor(0, 20))).toBeCloseTo(23 * 21.6)
  })
})

describe('talents reach across trees by family', () => {
  it('boosts every HoT from a point in Renew', () => {
    const kit = healerKit(SLOTS, { renew: { verdant: 3 } })
    expect(abilityIn(kit, 'renew').effects[0].amount).toBeCloseTo(23 * 1.24)
    expect(abilityIn(kit, 'lifetide').effects[0].amount).toBeCloseTo(141 * 1.24)
    expect(abilityIn(kit, 'mend').effects[0].amount).toBe(375)
    expect(reach(talentOf('renew', 'verdant').effects!(3), kit)).toEqual(['Renew', 'Lifetide'])
  })

  it("does nothing from a tree that isn't slotted", () => {
    const kit = healerKit(['mend', null, null, 'lifetide', null], { renew: { verdant: 3 } })
    expect(abilityIn(kit, 'lifetide').effects[0].amount).toBe(141)
  })

  it("lifts a whole family from each tree's \"heals more\" talent", () => {
    const kit = healerKit(['mend', 'chain-heal', 'bloom', 'miracle', null], { mend: { 'greater-mend': 3 } })
    expect(abilityIn(kit, 'mend').effects[0].amount).toBeCloseTo(375 * 1.24)
    expect(abilityIn(kit, 'chain-heal').effects[0].amount).toBeCloseTo(297 * 1.24)
    expect(abilityIn(kit, 'bloom').effects[0].amount).toBeCloseTo(141 * 1.24)
    expect(abilityIn(kit, 'miracle').effects[0].amount).toBeCloseTo(938 * 1.24)
  })

  it('adds percentages together, and reaches granted effects by their own family', () => {
    const kit = healerKit(SLOTS, { mend: { 'greater-mend': 3, 'echoing-mend': 2, 'empowered-mend': 2 }, renew: { verdant: 3 } })
    const [heal, echo] = abilityIn(kit, 'mend').effects
    // Greater Mend's 24% and Empowered Mend's 40%, added.
    expect(heal.amount).toBeCloseTo(375 * 1.64)
    expect(echo).toMatchObject({ type: 'heal', granted: 'Echoing Mend', target: 'next-lowest' })
    // Echoing Mend is a direct heal: Greater Mend lifts it, Verdant (HoTs) doesn't.
    expect(echo.amount).toBeCloseTo(375 * 0.4 * 1.64)
  })

  it('trades cost for healing on spells only (Overdrive)', () => {
    const kit = healerKit(['mend', 'conduit', null, 'miracle', null], { conduit: { overdrive: 1 } })
    expect(abilityIn(kit, 'mend').cost).toBe(260)
    expect(abilityIn(kit, 'mend').effects[0].amount).toBeCloseTo(375 * 1.6)
    // Conduit and Miracle cost nothing, so they aren't spells.
    expect(abilityIn(kit, 'conduit').effects[0].amount).toBe(39)
    expect(abilityIn(kit, 'miracle').effects[0].amount).toBe(938)
  })

  it('reaches zones, costs, charges and cooldowns', () => {
    const kit = healerKit(['chain-heal', 'verdant-grove', null, 'sanctuary', null], {
      'verdant-grove': { 'lush-growth': 2, 'deep-roots': 2 },
      'chain-heal': { 'quick-tide': 2, 'twin-currents': 1 },
    })
    expect(abilityIn(kit, 'sanctuary').effects[0].amount).toBeCloseTo(94 * 1.16)
    expect(abilityIn(kit, 'verdant-grove').effects[0].duration).toBe(14)
    expect(abilityIn(kit, 'chain-heal')).toMatchObject({ charges: 2, cooldown: 6 })

    const empowered = healerKit(['mend', 'chain-heal', null, 'miracle', null], { mend: { 'empowered-mend': 2 } })
    expect(abilityIn(empowered, 'mend').cost).toBeCloseTo(182)
    expect(abilityIn(empowered, 'chain-heal').cost).toBe(160)
  })

  it('keeps conditional bonuses for the moment the heal lands', () => {
    const kit = healerKit(['mend', 'conduit', null, null, null], { mend: { triage: 2, 'nurturing-mend': 2 } })
    expect(abilityIn(kit, 'mend').effects[0].conditionals).toEqual([
      { pct: 50, when: { missing: true }, source: 'Triage' },
      { pct: 20, when: { affected: true }, source: 'Nurturing Mend' },
    ])
    // Both are Mend's own: Conduit's direct heal doesn't get them.
    expect(abilityIn(kit, 'conduit').effects[0].conditionals).toHaveLength(0)
  })

  it('collects stat talents into the character sheet', () => {
    const kit = healerKit(SLOTS, { 'lifewarden-staff': { 'deep-reserves': 2, meditation: 2 } })
    expect(kit.character.stats.maxResource).toBe(1200)
    expect(kit.character.lines.resourceRegen).toMatchObject({ base: 8, talents: 2, total: 10 })
  })
})

describe('levels', () => {
  const at = (level: number) => kitFor(lifewardenStaff, SLOTS, {}, {}, level)

  it('grow Health and Power from level 1 to twice that at 60, the same step every level', () => {
    expect([1, 30, 60].map((l) => at(l).character.stats.health)).toEqual([1000, 1492, 2000])
    expect([1, 30, 60].map((l) => at(l).character.stats.power)).toEqual([0, 49.2, 100])
    expect(abilityIn(at(1), 'mend').effects[0].amount).toBeCloseTo(375)
    expect(abilityIn(at(60), 'mend').effects[0].amount).toBeCloseTo(750)
  })

  it("give gear a fifth of Health and Power when you wear your tier's blue set at its level (80/20)", () => {
    for (const tier of GEAR_TIERS) {
      const gear = GEAR_PRESETS.find((p) => p.id === `tier-${tier}`)!.gear
      const bare = kitFor(lifewardenStaff, SLOTS, {}, {}, tier).character.stats
      const geared = kitFor(lifewardenStaff, SLOTS, {}, gear, tier).character.stats
      const share = (b: number, g: number) => 1 - b / g
      expect(share(bare.health, geared.health)).toBeCloseTo(0.2, 2)
      expect(share(1 + bare.power / 100, 1 + geared.power / 100)).toBeCloseTo(0.2, 2)
    }
  })

  it('scale the arena with you: the boss, the bots and every hit you take', () => {
    const scenario = SCENARIOS.find((s) => s.id === 'dungeon')!
    const low = new Arena(at(1), scenario, { seed: 1 })
    const high = new Arena(at(60), scenario, { seed: 1 })
    expect(low.boss.maxHp).toBeCloseTo(high.boss.maxHp / 2)
    const bot = (a: Arena) => a.allies.find((x) => !x.isPlayer)!.maxHp
    expect(bot(low)).toBeCloseTo(bot(high) / 2)
    expect(low.player.maxHp).toBe(1000)
  })

  it('make Hard ×1.4 on the boss and its hits, never on you or the bots', () => {
    const scenario = SCENARIOS.find((s) => s.id === 'dungeon')!
    const normal = new Arena(at(60), scenario, { seed: 1 })
    const hard = new Arena(at(60), scenario, { seed: 1, hard: true })
    expect(hard.boss.maxHp).toBeCloseTo(normal.boss.maxHp * 1.4)
    const bot = (a: Arena) => a.allies.find((x) => !x.isPlayer)!.maxHp
    expect(bot(hard)).toBe(bot(normal))
    expect(hard.player.maxHp).toBe(normal.player.maxHp)
  })
})
