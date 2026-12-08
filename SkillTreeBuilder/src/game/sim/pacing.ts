import type { Ranks } from '../../talents/rules.ts'
import { canLearn, pointsSpent } from '../../talents/rules.ts'
import type { ArtifactDef, TreeDef } from '../../talents/types.ts'
import { TREES } from '../../trees/index.ts'
import { buildKit } from '../resolve.ts'
import { Arena } from './arena.ts'
import { SCENARIOS } from './scenarios.ts'

// Pacing: how long a weapon takes to afford a spell, measured in the arena rather than worked out by
// hand, so every talent that feeds the resource counts (regeneration, gains, crits, refunds, cheaper
// spells, faster casts). The rules (29 Nov 2026), for every weapon:
// - a 3-point spell (Ruinbolt's size) takes about 6 sec of combat to afford; 7 for a weapon that
//   regenerates on its own (the Fire Staff), since it keeps gaining while it does something else;
// - talents raise generation by 50% at most: the best build in a weapon's own tree gets there in no
//   less than two thirds of the time (6 sec → 4, 7 → 4.7).

const DUMMIES = SCENARIOS.find((s) => s.id === 'dummies')!
const DUNGEON = SCENARIOS.find((s) => s.id === 'dungeon')!
/**
 * Tanks gain their resource by being hit, which dummies never do: the dungeon boss, unkillable, only
 * swinging at you (1,800 every 1.5 sec), with the bot healer keeping you up.
 */
const TANK_ROOM = {
  ...DUNGEON,
  boss: { ...DUNGEON.boss, maxHp: Infinity },
  noDeaths: true,
  events: DUNGEON.events.filter((e) => e.kind === 'melee'),
}

/** A spell that costs 3 points and does nothing else: what the pacing rotation spends on. */
export const PACING_SPELL: TreeDef = {
  id: 'pacing-spell',
  kind: 'damage',
  columns: 4,
  pointsPerRow: 2,
  talents: [],
  ability: { name: 'Three-point spell', castTime: 'Instant', range: '40 range', description: 'Costs 3 points.' },
  // A restore of nothing: with no effects at all, the arena would take it for an aura.
  spec: { cost: 3, castTime: 0, range: 40, effects: [{ type: 'restore', restore: 0 }], text: 'Costs 3 points.' },
}

export interface Pacing {
  /** Seconds from your first cast until you can afford the first 3-point spell. */
  opener: number
  /**
   * Seconds per 3-point spell once the fight is going: you use your main attack and cast the spell as
   * soon as you can afford it, from the first one on.
   */
  steady: number
}

export interface PacingOptions {
  /** The spell's cost in points: 3 by default (a healer's heals cost more points of a bigger pool). */
  cost?: number
  /** How long the steady part runs. */
  seconds?: number
  dt?: number
  seed?: number
}

/** Arena with the artifact's main attack in slot 1 and the spell in slot 2, at level 60, no gear. */
function arenaFor(artifact: ArtifactDef, ranks: Ranks, seed: number, cost: number): Arena {
  const spell: TreeDef = cost === 3 ? PACING_SPELL : { ...PACING_SPELL, spec: { ...PACING_SPELL.spec!, cost } }
  const kit = buildKit({
    artifact,
    trees: [artifact.tree ?? null, spell],
    ranks: artifact.tree ? { [artifact.tree.id]: ranks } : {},
    gear: {},
    catalog: [...TREES, spell],
    level: 60,
  })
  const tank = artifact.role === 'tank'
  const arena = new Arena(kit, tank ? TANK_ROOM : DUMMIES, { seed })
  // Close enough to the big dummy for melee too (a tank stands where the group's tank would). Every
  // weapon starts empty here.
  if (!tank) arena.player.pos = { x: 30, y: 17 }
  arena.resource = 0
  return arena
}

/** How long the weapon takes to afford a 3-point spell, with these ranks in its own tree. */
export function pacing(artifact: ArtifactDef, ranks: Ranks, options: PacingOptions = {}): Pacing {
  const { cost: points = 3, seconds = 120, dt = 0.05, seed = 1 } = options

  // The opener: only the main attack, until the spell is affordable.
  const first = arenaFor(artifact, ranks, seed, points)
  const cost = first.current(1)!.cost
  while (first.resource + 1e-6 < cost && first.time < 60) {
    first.press(0)
    first.step(dt)
  }
  const opener = first.time

  // Steady: the spell whenever it's affordable, the main attack otherwise. Counted from the first spell.
  const arena = arenaFor(artifact, ranks, seed, points)
  const casts = () => arena.meter.casts.get(PACING_SPELL.ability.name) ?? 0
  let start = -1
  while (start < 0 || arena.time < start + seconds) {
    const price = arena.current(1)!.cost
    arena.press(arena.resource + 1e-6 >= price ? 1 : 0)
    arena.step(dt)
    if (start < 0 && casts() > 0) start = arena.time
    if (arena.time > 60 + seconds) break
  }
  // Spells cast after the first, plus what's saved toward the next one.
  const done = casts() - 1 + arena.resource / Math.max(1e-6, arena.current(1)!.cost)
  return { opener, steady: done > 0 ? seconds / done : Infinity }
}

/**
 * The spell a weapon's pacing spends on, in points: 3 (Ruinbolt's size) for most. A healer's heals
 * cost more of a bigger pool: Mend's 130 mana on the Lifewarden Staff and 130 sap on the Grovekeeper Bow, 100 light on
 * the Tome of Dawn.
 */
export const PACING_COST: Readonly<Record<string, number>> = { 'lifewarden-staff': 130, 'tome-of-dawn': 100, 'grovekeeper-bow': 130 }

export const pacingCost = (artifact: ArtifactDef) => PACING_COST[artifact.id] ?? 3

/**
 * The fastest build in a weapon's own tree with `points` to spend: every full build is screened on a
 * short, coarse fight, then the quickest few are measured like the base, and the best of those wins.
 * Steady and opener are searched apart (the quickest opener can be another build).
 */
export function fastestBuilds(artifact: ArtifactDef, points = 10, finalists = 6) {
  const cost = pacingCost(artifact)
  const screened = fullBuilds(artifact.tree!, points).map((ranks) => ({
    ranks,
    p: pacing(artifact, ranks, { cost, seconds: 60, dt: 0.1 }),
  }))
  const best = (key: keyof Pacing) =>
    [...screened]
      .sort((a, b) => a.p[key] - b.p[key])
      .slice(0, finalists)
      .map(({ ranks }) => ({ ranks, p: pacing(artifact, ranks, { cost }) }))
      .sort((a, b) => a.p[key] - b.p[key])[0]
  return { base: pacing(artifact, {}, { cost }), steady: best('steady'), opener: best('opener'), builds: screened.length }
}

/** Every way to spend up to `points` in a tree (each a full build: nothing left that could still be learned). */
export function fullBuilds(tree: TreeDef, points: number): Ranks[] {
  const seen = new Set<string>()
  const out: Ranks[] = []
  const key = (r: Ranks) =>
    tree.talents
      .map((t) => r[t.id] ?? 0)
      .join(',')
  const walk = (ranks: Ranks) => {
    const k = key(ranks)
    if (seen.has(k)) return
    seen.add(k)
    const left = points - pointsSpent(tree, ranks)
    const next = tree.talents.filter((t) => canLearn(tree, ranks, t, left))
    if (next.length === 0) out.push(ranks)
    for (const t of next) walk({ ...ranks, [t.id]: (ranks[t.id] ?? 0) + 1 })
  }
  walk({})
  return out
}
