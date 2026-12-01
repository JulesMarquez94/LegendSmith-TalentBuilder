import { describe, expect, it } from 'vitest'
import { ARTIFACTS } from '../../trees/index.ts'
import { artifact } from '../testkit.ts'
import { fastestBuilds, pacing, pacingCost } from './pacing.ts'

// Jules's pacing rules (29 Nov 2026), for every weapon and role: a 3-point spell takes about 6 sec of
// combat to afford, 7 on a weapon that regenerates on its own; talents raise generation by 50% at most,
// so no build in the weapon's own tree gets there in less than two thirds of the time. Openers count
// only for weapons that start a fight empty (a full Spear or Lifewarden Staff never opens from 0).

const CAP = 1.5

describe('pacing', () => {
  it('gives the Fire Staff a 3-point spell about every 7 sec of combat, untalented', () => {
    const base = pacing(artifact('fire-staff'), {})
    expect(base.steady).toBeGreaterThan(6.5)
    expect(base.steady).toBeLessThan(7.5)
  })

  // Jules (1 Dec 2026): "balance so that 100% of all the resource is equal and that generation roughly the
  // same in terms of speed". Every weapon's full bar is 10 points (healers pay in their own pools), and
  // every weapon affords its pacing spell in about 6 sec untalented, 7 when it refills on its own.
  const weapons = ARTIFACTS.filter((a) => a.tree?.spec)

  it.each(weapons.filter((a) => a.role !== 'healer').map((a) => [a.name, a] as const))(
    "gives %s a full bar of 10 points",
    (_, weapon) => {
      expect(weapon.stats!.maxResource! / (weapon.unit ?? 1)).toBe(10)
    },
  )

  it.each(weapons.map((a) => [a.name, a] as const))(
    'fills %s at about the same speed as every other weapon',
    (_, weapon) => {
      const { steady } = pacing(weapon, {}, { cost: pacingCost(weapon) })
      const target = (weapon.stats?.resourceRegen ?? 0) > 0 ? 7 : 6
      expect(steady).toBeGreaterThan(target - 0.5)
      expect(steady).toBeLessThan(target + 0.5)
    },
  )

  it.each(weapons.map((a) => [a.name, a] as const))(
    "never lets %s's own tree raise its generation by more than 50%",
    (_, weapon) => {
      const { base, steady, opener, builds } = fastestBuilds(weapon)
      expect(builds).toBeGreaterThan(50)
      expect(steady.p.steady, JSON.stringify(steady.ranks)).toBeGreaterThanOrEqual(base.steady / CAP)
      if (weapon.resourceStart === 0) {
        expect(opener.p.opener, JSON.stringify(opener.ranks)).toBeGreaterThanOrEqual(base.opener / CAP)
      }
    },
    60_000,
  )
})
