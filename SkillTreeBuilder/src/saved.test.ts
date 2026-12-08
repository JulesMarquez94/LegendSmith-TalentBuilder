import { afterEach, describe, expect, it, vi } from 'vitest'
import { renameTrees, RENAMED, savedLoadout } from './saved.ts'
import { buildHash } from './share.ts'
import { TREES } from './trees/index.ts'

const tree = (id: string) => TREES.find((t) => t.id === id)

describe('renamed trees in old builds and links', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('point at trees and talents that exist, from ids that no longer do', () => {
    for (const [old, { to, talents = {} }] of Object.entries(RENAMED)) {
      expect(tree(old), old).toBeUndefined()
      const target = tree(to)!
      expect(target, to).toBeDefined()
      for (const [was, now] of Object.entries(talents)) {
        expect(target.talents.some((t) => t.id === now), `${was} → ${now}`).toBe(true)
      }
    }
  })

  it('keep Healing Rain as Verdant Grove, with its talents under their new names', () => {
    const renamed = renameTrees({
      slots: ['lifewarden-staff', 'mend', 'healing-rain', null],
      ranks: { mend: { 'greater-mend': 2 }, 'healing-rain': { downpour: 2, 'swelling-rain': 1 } },
    })
    expect(renamed.slots).toEqual(['lifewarden-staff', 'mend', 'verdant-grove', null])
    expect(renamed.ranks).toEqual({ mend: { 'greater-mend': 2 }, 'verdant-grove': { 'lush-growth': 2, flourishing: 1 } })
  })

  it('give Aimed Shot and Doom Bolt one Ruinbolt: the first slot keeps it, with its ranks', () => {
    const renamed = renameTrees({
      slots: ['ashwood-longbow', 'aimed-shot', 'doom-bolt', 'volley'],
      ranks: { 'aimed-shot': { sharpshooter: 2 }, 'doom-bolt': { hunger: 3 } },
    })
    expect(renamed.slots).toEqual(['ashwood-longbow', 'ruinbolt', null, 'volley'])
    expect(renamed.ranks).toEqual({ ruinbolt: { sharpshooter: 2 } })
  })

  it('open an old link with its picks, dropping only the talents that are gone', () => {
    const old = {
      level: 60,
      artifact: 'lifewarden-staff',
      slots: ['lifewarden-staff', 'mend', 'renew', 'healing-rain', 'dash', 'miracle', 'vitality-aura', null],
      ranks: { 'healing-rain': { downpour: 2, 'lasting-storm': 2 } },
    }
    vi.stubGlobal('location', { hash: buildHash({ loadout: old, gear: {} }) })
    const loadout = savedLoadout()
    expect(loadout.slots[3]).toBe('verdant-grove')
    expect(loadout.ranks['verdant-grove']).toEqual({ 'lush-growth': 2, 'deep-roots': 2 })

    const bow = {
      level: 60,
      artifact: 'ashwood-longbow',
      slots: ['ashwood-longbow', 'doom-bolt', 'volley', null, 'dash', null, null, null],
      // Heavy Draw was Aimed Shot's and went with it; Hunger is Ruinbolt's too.
      ranks: { 'doom-bolt': { hunger: 3, 'residual-power': 2 } },
    }
    vi.stubGlobal('location', { hash: buildHash({ loadout: bow, gear: {} }) })
    const shot = savedLoadout()
    expect(shot.slots.slice(0, 3)).toEqual(['ashwood-longbow', 'ruinbolt', 'volley'])
    expect(shot.ranks.ruinbolt).toEqual({ hunger: 3 })
  })
})
