import { describe, expect, it } from 'vitest'
import { lifewardenStaff } from '../trees/healer/staff.ts'
import {
  ashwoodLongbow,
  blightblade,
  fireStaff,
  greatsword,
  grovekeeperBow,
  parryingDaggers,
  spear,
  STARTING_LOADOUT,
  swordAndShield,
  tomeOfDawn,
  tomeOfSummoning,
  TREES,
  twinDaggers,
} from '../trees/index.ts'
import { fits, setArtifact, slotKinds } from './slots.ts'

const tree = (id: string) => TREES.find((t) => t.id === id)!

describe('the artifact', () => {
  it('decides what the role slots hold', () => {
    expect(slotKinds(lifewardenStaff)).toEqual(['artifact', 'heal', 'heal', 'heal', 'mobility', 'cooldown', 'buff', 'character'])
    expect(slotKinds(tomeOfSummoning)).toEqual(['artifact', 'damage', 'damage', 'damage', 'mobility', 'cooldown', 'buff', 'character'])
    // A tank's role slots are typed: damage reduction, transfer, and a damage ability shared with damage dealers.
    expect(slotKinds(swordAndShield)).toEqual(['artifact', 'reduction', 'transfer', 'damage', 'mobility', 'cooldown', 'buff', 'character'])
  })

  it('clears abilities and group buffs that no longer fit when it changes, keeping shared mobility', () => {
    const start = {
      ...STARTING_LOADOUT,
      level: 60,
      slots: ['lifewarden-staff', 'mend', 'renew', 'verdant-grove', 'dash', 'miracle', 'vitality-aura', null],
      ranks: { mend: { 'greater-mend': 2 }, dash: { 'long-stride': 1 } },
    }
    const l = setArtifact(start, tomeOfSummoning, TREES)
    expect(l).toEqual({
      level: 60,
      artifact: 'tome-of-summoning',
      slots: ['tome-of-summoning', null, null, null, 'dash', null, null, null],
      ranks: { dash: { 'long-stride': 1 } },
    })
    expect(setArtifact(l, lifewardenStaff, TREES).slots[0]).toBe('lifewarden-staff')
  })

  it("drops strikes the new weapon can't make, and keeps its spells", () => {
    const daggers = {
      level: 60,
      artifact: 'twin-daggers',
      slots: ['twin-daggers', 'eviscerate', 'harvest', 'ruinbolt', 'dash', null, null, null],
      ranks: { eviscerate: { 'precise-cuts': 1 }, harvest: { 'keen-scythe': 1 } },
    }
    expect(setArtifact(daggers, ashwoodLongbow, TREES)).toEqual({
      level: 60,
      artifact: 'ashwood-longbow',
      slots: ['ashwood-longbow', null, 'harvest', 'ruinbolt', 'dash', null, null, null],
      ranks: { harvest: { 'keen-scythe': 1 } },
    })
    // Poison rides a bow's arrows too, but never a caster's spells.
    const poisoned = { ...daggers, slots: ['twin-daggers', 'poison', null, null, null, null, null, null], ranks: {} }
    expect(setArtifact(poisoned, ashwoodLongbow, TREES).slots[1]).toBe('poison')
    expect(setArtifact(poisoned, fireStaff, TREES).slots[1]).toBe(null)
  })

  it('fits spells on any weapon of the role, but strikes and shots only on weapons that make them', () => {
    // Spells: anyone of the role.
    expect(fits(tree('plague'), 'damage', tomeOfSummoning)).toBe(true)
    expect(fits(tree('harvest'), 'damage', twinDaggers)).toBe(true)
    expect(fits(tree('plague'), 'damage', ashwoodLongbow)).toBe(true)
    expect(fits(tree('ruinbolt'), 'damage', twinDaggers)).toBe(true)
    expect(fits(tree('ricochet'), 'damage', fireStaff)).toBe(true)
    expect(fits(tree('raise-ghoul'), 'damage', ashwoodLongbow)).toBe(true)
    // Melee strikes: any melee weapon, never a bow or a caster.
    expect(fits(tree('heavy-strike'), 'damage', twinDaggers)).toBe(true)
    expect(fits(tree('cleave'), 'damage', blightblade)).toBe(true)
    expect(fits(tree('fan-of-knives'), 'damage', spear)).toBe(true)
    expect(fits(tree('eviscerate'), 'damage', tomeOfSummoning)).toBe(false)
    expect(fits(tree('fan-of-knives'), 'damage', ashwoodLongbow)).toBe(false)
    expect(fits(tree('heavy-strike'), 'damage', fireStaff)).toBe(false)
    // Poison: on a melee weapon or a bow, never on a caster.
    expect(fits(tree('poison'), 'damage', ashwoodLongbow)).toBe(true)
    expect(fits(tree('poison'), 'damage', blightblade)).toBe(true)
    expect(fits(tree('poison'), 'damage', tomeOfSummoning)).toBe(false)
    // Frenzy: anyone.
    expect(fits(tree('frenzy'), 'damage', fireStaff)).toBe(true)
    expect(fits(tree('mend'), 'damage', tomeOfSummoning)).toBe(false)
    expect(fits(tree('fervor'), 'cooldown', lifewardenStaff)).toBe(true)
    expect(fits(tree('fervor'), 'cooldown', tomeOfSummoning)).toBe(true)
    expect(fits(tree('war-cadence'), 'buff', lifewardenStaff)).toBe(false)
    expect(fits(tree('vitality-aura'), 'buff', lifewardenStaff)).toBe(true)
  })

  it('fills a tank: damage reduction, transfer, a shared damage ability, Fervor, mobility and the tank group buffs', () => {
    for (const weapon of [swordAndShield, greatsword, parryingDaggers]) {
      const fitting = (kind: 'reduction' | 'transfer' | 'cooldown' | 'buff') => TREES.filter((t) => fits(t, kind, weapon)).map((t) => t.id)
      expect(fitting('transfer')).toEqual(['shared-burden'])
      expect(fitting('cooldown')).toEqual(['fervor'])
      expect(fitting('buff')).toEqual(['stoneskin', 'evasion-drill', 'forced-march'])
      expect(fits(tree('dash'), 'mobility', weapon)).toBe(true)
      // The damage slot takes the damage dealers' spells, and the tank's own Provoke and Tremor.
      expect(fits(tree('plague'), 'damage', weapon)).toBe(true)
      expect(fits(tree('provoke'), 'damage', weapon)).toBe(true)
      expect(fits(tree('tremor'), 'damage', weapon)).toBe(true)
      // But never a healer's heal, and nothing a damage dealer couldn't slot there either.
      expect(fits(tree('mend'), 'damage', weapon)).toBe(false)
      expect(fits(tree('provoke'), 'damage', tomeOfSummoning)).toBe(false)
    }
    // Shield Block needs a shield; Retribution and Stand Firm fit any tank weapon.
    expect(TREES.filter((t) => fits(t, 'reduction', swordAndShield)).map((t) => t.id)).toEqual(['retribution', 'stand-firm', 'shield-block'])
    expect(TREES.filter((t) => fits(t, 'reduction', greatsword)).map((t) => t.id)).toEqual(['retribution', 'stand-firm'])
    expect(TREES.filter((t) => fits(t, 'reduction', parryingDaggers)).map((t) => t.id)).toEqual(['retribution', 'stand-firm'])
    // Every tank weapon is a melee weapon, so the melee strikes fit its damage slot.
    expect(fits(tree('heavy-strike'), 'damage', swordAndShield)).toBe(true)
    expect(fits(tree('fan-of-knives'), 'damage', parryingDaggers)).toBe(true)
  })

  it('gives every healer every heal, whatever its set was made for', () => {
    expect(fits(tree('mend'), 'heal', lifewardenStaff)).toBe(true)
    expect(fits(tree('verdant-grove'), 'heal', tomeOfDawn)).toBe(true)
    expect(fits(tree('healing-aura'), 'heal', grovekeeperBow)).toBe(true)
    expect(fits(tree('grove-sprites'), 'heal', lifewardenStaff)).toBe(true)
    expect(fits(tree('healing-totem'), 'heal', tomeOfDawn)).toBe(true)
    // A healer has no damage slot, so no Poison on the Grovekeeper's arrows.
    expect(slotKinds(grovekeeperBow)).not.toContain('damage')
    expect(fits(tree('ruinbolt'), 'damage', spear)).toBe(true)
  })
})
