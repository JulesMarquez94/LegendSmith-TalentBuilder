import type { PointRules } from './loadout.ts'

// You start at level 1 with only slot 1 (the artifact, on the left mouse button). Levels 2 to 8 each
// open the next slot, the character skill tree last; every level after that gives a talent point.

export const MAX_LEVEL = 60

/** Levels that open slots, one each: slot 1 at level 1 … slot 8 at level 8. */
export const SLOT_LEVELS = 8

/** The level that opens a slot (0-based index). */
export const slotLevel = (index: number) => index + 1

export const isSlotOpen = (index: number, level: number) => level >= slotLevel(index)

/** Talent points at a level: none up to 8, then one a level, 52 at 60. */
export const pointsAt = (level: number) => Math.max(0, Math.min(level, MAX_LEVEL) - SLOT_LEVELS)

/**
 * How much stronger a level 60 hero is than a level 1: twice the Health and twice the damage, healing
 * and shields (Jules, 5 Dec 2026: "not that much of a gap between a level 1 and a level 60"; it was 3).
 * Ability numbers, Health and enemies are written for level 1 with no gear.
 */
export const LEVEL_GROWTH = 2

/** Strength at a level, not capped: 1 at level 1, 2 at level 60, the same step every level, and on past 60 for item levels. */
export const strengthAt = (level: number) => 1 + ((LEVEL_GROWTH - 1) * (Math.max(level, 1) - 1)) / (MAX_LEVEL - 1)

/** A level's strength: 1 at level 1, growing evenly to 2 at level 60. Health, Power and enemies all grow by it. */
export const levelStrength = (level: number) => strengthAt(Math.min(level, MAX_LEVEL))

/** The Power a level gives on its own: +0% at level 1, +100% at level 60. */
export const levelPower = (level: number) => Math.round((levelStrength(level) - 1) * 1000) / 10

/** The levels gear comes at: an item works from its tier's level on. Past 60, item level keeps counting. */
export const GEAR_TIERS = [1, 20, 40, 60] as const

/** The gear tier a level wears: 1 up to 19, 20 up to 39, 40 up to 59, then 60. */
export const tierOf = (level: number) => GEAR_TIERS.filter((t) => t <= Math.max(level, 1)).at(-1) ?? 1

/**
 * Hard mode: enemies' Health and damage times this. Normal is written so a character at the content's
 * level with no gear is even with it, which makes it easy in the tier's blue set; Hard is hard in that
 * set, and better gear helps (Jules, 5 Dec 2026).
 */
export const HARD = 1.4

/** The point rules at a level: its points to spend, the same per-tree caps. */
export const rulesAt = (rules: PointRules, level: number): PointRules => ({
  ...rules,
  total: Math.min(rules.total, pointsAt(level)),
})
