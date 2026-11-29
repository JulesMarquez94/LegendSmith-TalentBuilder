import { describe, expect, it } from 'vitest'
import { artifact } from '../testkit.ts'
import { fullBuilds, pacing } from './pacing.ts'

// Jules's pacing rules (29 Nov 2026): a 3-point spell takes about 6 sec of combat to afford, 7 on a
// weapon that regenerates on its own; talents raise generation by 50% at most, so no build in the
// weapon's own tree gets there in less than two thirds of the time. Only the Fire Staff is held to it
// so far: the README's pacing table has where the other weapons stand.

describe('pacing', () => {
  const staff = artifact('fire-staff')
  const base = pacing(staff, {})
  const builds = fullBuilds(staff.tree!, 10).map((ranks) => ({ ranks, p: pacing(staff, ranks, { seconds: 60 }) }))

  it('gives the Fire Staff a 3-point spell about every 7 sec of combat, untalented', () => {
    expect(base.steady).toBeGreaterThan(6.5)
    expect(base.steady).toBeLessThan(7.5)
  })

  it("never lets the Fire Staff's own tree raise its generation by more than 50%", () => {
    const fastest = Math.min(...builds.map((b) => b.p.steady))
    const fastestOpener = Math.min(...builds.map((b) => b.p.opener))
    expect(fastest).toBeGreaterThanOrEqual(base.steady / 1.5)
    expect(fastestOpener).toBeGreaterThanOrEqual(base.opener / 1.5)
  })

  it('finds every full build: all 10 points spent where the tree allows', () => {
    expect(builds.length).toBeGreaterThan(50)
    for (const b of builds) expect(Object.values(b.ranks).reduce((n, r) => n + r, 0)).toBe(10)
  })
})
