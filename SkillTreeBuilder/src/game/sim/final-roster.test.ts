import { describe, expect, it } from 'vitest'
import type { Kit } from '../resolve.ts'
import { artifact, healerKit, kitFor } from '../testkit.ts'
import { Arena } from './arena.ts'
import { SCENARIOS, type Scenario } from './scenarios.ts'

// The final roster (6 Dec 2026): the three new artifacts (Parrying Daggers, Blightblade, Grovekeeper
// Bow) and the abilities that came with it (Healing Aura, Grove Sprites, Healing Totem, Poison, Heavy
// Strike, Cleave, the new Fan of Knives and Eviscerate are in damage.test.ts with Ricochet and Ruinbolt).

const scenario = (id: string) => SCENARIOS.find((s) => s.id === id)!
const DUMMIES = scenario('dummies')
// The practice party at half health, nothing hitting anyone.
// You (30, 27), Tank (30, 15.5), Blade (25.5, 15), Archer (37, 23).
const QUIET: Scenario = { ...scenario('practice'), events: [], startHealth: 0.5 }
/** One tank the boss hits every second. */
const HIT: Scenario = {
  ...scenario('dungeon'),
  party: [{ name: 'Tank', role: 'tank', maxHp: 4680, home: { x: 30, y: 15.5 }, dps: 0 }],
  boss: { name: 'Boss', maxHp: Infinity },
  events: [{ kind: 'melee', every: 1, amount: 156 }],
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
const ally = (arena: Arena, name: string) => arena.allies.find((a) => a.name === name)!
const healed = (arena: Arena, name: string) => arena.meter.rows.get(name)?.healing ?? 0
const damageOf = (arena: Arena, name: string) => arena.meter.damageRows.get(name)
/** No crits, so the numbers are exact. */
const noCrits = (kit: Kit): Kit => ({
  ...kit,
  slots: kit.slots.map((a) => a && { ...a, effects: a.effects.map((e) => ({ ...e, critChance: 0 })) }),
  procs: kit.procs,
  character: { ...kit.character, stats: { ...kit.character.stats, crit: 0 } },
})
const withStats = (kit: Kit, stats: Partial<Kit['character']['stats']>): Kit => ({
  ...kit,
  character: { ...kit.character, stats: { ...kit.character.stats, ...stats } },
})
const poisonOn = (arena: Arena) => arena.boss.dots.find((d) => d.name === 'Poison')

describe('Healing Aura', () => {
  it('heals every ally within 12 yd every second, you included, for nothing and without a press', () => {
    const arena = new Arena(noCrits(healerKit(['healing-aura', null, null, null, null])), QUIET, { seed: 7 })
    expect(arena.kit.slots[1]).toMatchObject({ cost: 0 })
    const blade = ally(arena, 'Blade').hp
    run(arena, 3.01)
    // You, the Tank (11.5 yd) and the Archer (8 yd): three heals a second. The Blade is 12.8 yd away.
    expect(arena.meter.rows.get('Healing Aura')?.hits).toBe(9)
    expect(healed(arena, 'Healing Aura')).toBeCloseTo(9 * 6)
    expect(ally(arena, 'Blade').hp).toBe(blade)
  })

  it('reaches farther with Wide Aura, and heals once more at once for every direct heal with Answering Light', () => {
    const kit = noCrits(healerKit(['healing-aura', 'mend', null, null, null], { 'healing-aura': { 'wide-aura': 2, 'answering-light': 1 } }))
    expect(kit.slots[1]!.range).toBe(18)
    const arena = new Arena(kit, QUIET, { seed: 7 })
    run(arena, 1.01)
    expect(arena.meter.rows.get('Healing Aura')?.hits).toBe(4)
    cast(arena, 2)
    expect(arena.meter.rows.get('Healing Aura')!.hits).toBeGreaterThanOrEqual(12)
  })
})

describe('Grove Sprites', () => {
  it('calls a sprite that stays by you and heals the lowest-health ally, up to 3 at once', () => {
    const arena = new Arena(noCrits(healerKit(['grove-sprites', null, null, null, null])), QUIET, { seed: 7 })
    cast(arena, 1)
    expect(arena.summons).toHaveLength(1)
    expect(arena.summons[0].effect.healer).toBe(true)
    run(arena, 3.1)
    // A heal of 21 every 1.5 sec.
    expect(arena.meter.rows.get('Grove Sprite')?.hits).toBe(2)
    expect(healed(arena, 'Grove Sprite')).toBeCloseTo(42)
    expect(arena.meter.damageRows.get('Grove Sprite')).toBeUndefined()
    for (let i = 0; i < 3; i++) cast(arena, 1)
    expect(arena.summons).toHaveLength(3)
  })

  it('counts as a direct heal for talents that reach them', () => {
    const kit = healerKit(['grove-sprites', 'conduit', null, null, null], { conduit: { 'strong-current': 2 } })
    expect(kit.slots[1]!.effects[0].amount).toBeCloseTo(21 * 1.12)
  })

  it('keeps every sprite longer for each heal with Fey Court', () => {
    const arena = new Arena(noCrits(healerKit(['grove-sprites', null, null, null, null], { 'grove-sprites': { 'fey-court': 2 } })), QUIET, { seed: 7 })
    cast(arena, 1)
    const ends = arena.summons[0].endsAt
    run(arena, 3.1)
    expect(arena.summons[0].endsAt).toBeCloseTo(ends + 2 * 0.1)
  })
})

describe('Healing Totem', () => {
  it('plants a totem at your feet that heals every ally within 20 yd every second for 8 sec', () => {
    const arena = new Arena(noCrits(healerKit(['healing-totem', null, null, null, null])), QUIET, { seed: 7 })
    cast(arena, 1)
    expect(arena.zones).toHaveLength(1)
    expect(arena.zones[0].pos).toEqual(arena.player.pos)
    run(arena, 1.01)
    // Everyone is within 20 yd of you: four heals a second.
    expect(arena.meter.rows.get('Healing Totem')?.hits).toBe(4)
    run(arena, 8)
    expect(arena.zones).toHaveLength(0)
    expect(arena.use(1)).not.toBe('ok')
  })

  it('wards the allies around it with Warding Totem, and pulses 3 times as it falls with Ancestral Surge', () => {
    const kit = noCrits(healerKit(['healing-totem', null, null, null, null], { 'healing-totem': { 'warding-totem': 2, 'ancestral-surge': 1 } }))
    expect(kit.slots[1]!.effects[0].damageReduction).toBe(6)
    expect(kit.slots[1]!.text).toContain('take 6% less damage')
    const arena = new Arena(kit, QUIET, { seed: 7 })
    cast(arena, 1)
    run(arena, 9)
    // Eight pulses on four allies, then three pulses' worth on all four as it falls.
    expect(arena.meter.rows.get('Healing Totem')?.hits).toBe(4 * 8)
    expect(arena.meter.rows.get('Ancestral Surge')?.hits).toBe(4)
    expect(arena.meter.rows.get('Ancestral Surge')?.healing).toBeCloseTo(4 * 22 * 3)
  })
})

describe('the Grovekeeper Bow', () => {
  const bow = artifact('grovekeeper-bow')

  it('shoots Thornshot, a 1.5 sec cast for 70 damage and 20 sap, from a full bar', () => {
    const arena = new Arena(noCrits(kitFor(bow, [null, null, null, null, null, null])), DUMMIES, { seed: 1 })
    expect(arena.resource).toBe(1000)
    arena.resource = 500
    cast(arena, 0)
    expect(damageOf(arena, 'Thornshot')).toMatchObject({ hits: 1, damage: 70 })
    expect(arena.meter.resourceGained.get('Thornshot')).toBe(20)
  })

  it('shoots every heal as an arrow', () => {
    const kit = kitFor(bow, ['mend', 'chain-heal', 'grove-sprites', null, null, null])
    expect(kit.slots.slice(1, 4).map((a) => a!.name)).toEqual(['Mending Arrow', 'Linking Arrow', 'Sprite Arrow'])
  })

  it('heals the lowest-health ally whenever Thornshot hits, with Conduit', () => {
    const arena = new Arena(noCrits(kitFor(bow, ['conduit', null, null, null, null, null])), QUIET, { seed: 7 })
    cast(arena, 0)
    expect(healed(arena, 'Conduit')).toBeGreaterThan(0)
  })
})

describe('Poison', () => {
  const daggers = artifact('twin-daggers')

  it('poisons with every weapon attack, stacking up to 5, on the daggers', () => {
    const arena = new Arena(noCrits(kitFor(daggers, ['poison', null, null, null, null, null])), DUMMIES, { seed: 1 })
    arena.player.pos = { x: 30, y: 16 }
    cast(arena, 0)
    expect(poisonOn(arena)?.count).toBe(1)
    for (let i = 0; i < 6; i++) {
      run(arena, 1.5)
      cast(arena, 0)
    }
    expect(poisonOn(arena)?.count).toBe(5)
  })

  it("rides a bow's arrows too", () => {
    const arena = new Arena(noCrits(kitFor(artifact('ashwood-longbow'), ['poison', null, null, null, null, null])), DUMMIES, { seed: 1 })
    arena.player.pos = { x: 30, y: 30 }
    cast(arena, 0)
    expect(poisonOn(arena)).toBeDefined()
  })

  it('never comes from a spell', () => {
    const arena = new Arena(noCrits(kitFor(daggers, ['poison', 'harvest', 'ruinbolt', null, null, null])), DUMMIES, { seed: 1 })
    arena.player.pos = { x: 30, y: 16 }
    arena.resource = 10
    cast(arena, 3)
    expect(damageOf(arena, 'Ruinbolt')).toBeDefined()
    expect(poisonOn(arena)).toBeUndefined()
  })

  it('goes on every enemy Fan of Knives hits', () => {
    const arena = new Arena(noCrits(kitFor(daggers, ['poison', 'fan-of-knives', null, null, null, null])), DUMMIES, { seed: 1 })
    arena.player.pos = { x: 30, y: 13 }
    arena.resource = 2
    cast(arena, 2)
    const fan = damageOf(arena, 'Fan of Knives')!
    expect(fan.hits).toBeGreaterThanOrEqual(3)
    // As hard as Quick Strike, the daggers' main attack.
    expect(fan.damage / fan.hits).toBeCloseTo(61)
    expect(arena.enemies.filter((e) => e.dots.some((d) => d.name === 'Poison')).length).toBe(fan.hits)
  })
})

describe("the spear's strikes", () => {
  const spear = artifact('spear')

  it('hits one enemy hard with Heavy Strike, and everything around the target with Cleave', () => {
    const kit = noCrits(kitFor(spear, ['heavy-strike', 'cleave', null, null, null, null]))
    // Vigor counts in tens: 3 points are 30.
    expect(kit.slots[1]).toMatchObject({ cost: 30 })
    expect(kit.slots[2]).toMatchObject({ cost: 20 })
    const arena = new Arena(kit, DUMMIES, { seed: 1 })
    arena.player.pos = { x: 30, y: 16 }
    arena.resource = 50
    cast(arena, 1)
    expect(damageOf(arena, 'Heavy Strike')).toMatchObject({ hits: 1, damage: 150 })
    run(arena, 1.5)
    cast(arena, 2)
    expect(damageOf(arena, 'Cleave')!.hits).toBeGreaterThanOrEqual(3)
  })

  it('needs you in melee range', () => {
    const arena = new Arena(kitFor(spear, ['heavy-strike', null, null, null, null, null]), DUMMIES, { seed: 1 })
    arena.player.pos = { x: 30, y: 30 }
    arena.resource = 50
    arena.press(1)
    arena.step(DT)
    expect(arena.notice?.text).toBe('Get closer to an enemy')
  })
})

describe('the Blightblade', () => {
  it('cuts for 58 and draws 10 blood a cut, from an empty bar', () => {
    const arena = new Arena(noCrits(kitFor(artifact('blightblade'), [null, null, null, null, null, null])), DUMMIES, { seed: 1 })
    arena.player.pos = { x: 30, y: 16 }
    expect(arena.resource).toBe(0)
    cast(arena, 0)
    expect(damageOf(arena, 'Ritual Cut')).toMatchObject({ hits: 1, damage: 58 })
    expect(arena.resource).toBe(10)
  })
})

describe('the Parrying Daggers', () => {
  it('parries melee swings for edge and strikes back with Riposte', () => {
    const kit = withStats(kitFor(artifact('parrying-daggers'), [null, null, null, null, null, null], { 'parrying-daggers': { riposte: 2 } }), {
      parry: 100,
    })
    const arena = new Arena(kit, HIT, { seed: 1 })
    run(arena, 3.5)
    expect(arena.player.hp).toBe(arena.player.maxHp)
    expect(arena.meter.resourceGained.get('Parry')).toBe(3 * 8)
    expect(damageOf(arena, 'Riposte')?.hits).toBe(3)
  })
})
