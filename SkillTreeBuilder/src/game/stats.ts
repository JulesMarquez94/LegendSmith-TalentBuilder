import type { CharStat, CharStats } from './types.ts'

/**
 * A level 1 hero with nothing equipped: 1,000 Health. Health and Power grow with level (`levelStrength`,
 * `levelPower`): 2,000 Health and +100% Power at 60. Was 2,400 at 60 before the 5 Dec 2026 squish.
 */
export const BASE_STATS: CharStats = {
  health: 1000,
  healthPct: 0,
  power: 0,
  haste: 0,
  crit: 5,
  critDamage: 50,
  potency: 0,
  echo: 0,
  minionPower: 0,
  damageDone: 0,
  damageReduction: 0,
  dodge: 0,
  parry: 0,
  healingTaken: 0,
  speed: 0,
  maxResource: 0,
  resourceRegen: 0,
  resourceRegenPct: 0,
  resourceFromDamage: 0,
  damageResourceCap: 0,
  resourceOnParry: 0,
  spareChance: 0,
  transfer: 0,
  comboBonus: 0,
  splash: 0,
  spentToResource: 0,
  lowResourceRegen: 0,
  zoneResourceRegen: 0,
}

/** Run speed in yards per second before Speed bonuses (WoW's 7). */
export const RUN_SPEED = 7

/** Global cooldowns never drop below this, however much Haste you have. */
export const MIN_GCD = 0.5

export interface StatInfo {
  /** "@Resource" stands for the artifact's resource name ("Mana"), "@resource" for it in lower case. */
  label: string
  /** Colour from the overview's stat palette, so a stat reads the same everywhere. */
  color: string
  unit: '%' | 'flat' | 'per-sec'
  /** One line for the stat's tooltip; "@resource" works here too. */
  help: string
}

export const STAT_INFO: Record<CharStat, StatInfo> = {
  health: {
    label: 'Health',
    color: '#ffffff',
    unit: 'flat',
    help: 'Flat. From your level (1,000 at level 1, 2,000 at 60) and trinket item level.',
  },
  healthPct: {
    label: 'Max health',
    color: '#8fe3a0',
    unit: '%',
    help: 'More maximum health, on top of the flat Health. Group buffs give it to everyone in your group.',
  },
  power: {
    label: 'Power',
    color: '#ffffff',
    unit: '%',
    help:
      'Your base: from your level (+0% at 1, +100% at 60) and trinket item level, nothing else. Every heal, shield ' +
      'and damage number is its base × (1 + Power); talents and other bonuses multiply on top.',
  },
  haste: {
    label: 'Haste',
    color: '#ffd23f',
    unit: '%',
    help: 'Faster casts, global cooldown and ticks. Never shortens a duration, so HoTs and zones fit in more ticks.',
  },
  crit: { label: 'Critical', color: '#ff5c7c', unit: '%', help: 'Chance for any heal, tick or hit to critically strike.' },
  critDamage: {
    label: 'Crit damage',
    color: '#ff9f43',
    unit: '%',
    help: 'How much more a critical strike does. 50% means crits land for 150%.',
  },
  potency: {
    label: 'Potency',
    color: '#3ddcc8',
    unit: '%',
    help: 'Longer HoTs, zones, shields and buffs. Duration × (1 + Potency).',
  },
  echo: { label: 'Echo', color: '#b79cff', unit: '%', help: 'Chance for an ability to be cast a second time for free.' },
  minionPower: {
    label: 'Minion power',
    color: '#a6e65a',
    unit: '%',
    help: 'More damage per active minion. The healer kit has no minions, so it does nothing here.',
  },
  damageDone: {
    label: 'Damage',
    color: '#ff9a5c',
    unit: '%',
    help: 'More damage you deal, multiplying on top of Power. Group buffs give it; it is never Power itself.',
  },
  damageReduction: {
    label: 'Damage reduction',
    color: '#00afd7',
    unit: '%',
    help: 'Less damage taken. Never on items: only abilities, talents and buffs.',
  },
  dodge: {
    label: 'Dodge',
    color: '#9fe7ff',
    unit: '%',
    help: 'Chance to avoid a hit completely. Every hit rolls on its own.',
  },
  parry: {
    label: 'Parry',
    color: '#d39a5e',
    unit: '%',
    help: "Chance to turn aside an enemy's melee swing, so it does nothing. Never on items: weapons and talents give it.",
  },
  healingTaken: {
    label: 'Healing received',
    color: '#8fe3a0',
    unit: '%',
    help: 'More healing from every heal, HoT and zone that lands on you.',
  },
  speed: {
    label: 'Speed',
    color: '#c6d0ff',
    unit: '%',
    help: `Faster movement. ${RUN_SPEED} yd per sec at 0%. Never on items.`,
  },
  maxResource: {
    label: '@Resource',
    color: '#5aa9ff',
    unit: 'flat',
    help: 'Most @resource you can hold. Set by the artifact and talents.',
  },
  resourceRegen: {
    label: '@Resource regen',
    color: '#5aa9ff',
    unit: 'per-sec',
    help: '@Resource per second, always on.',
  },
  resourceRegenPct: {
    label: '@Resource regen bonus',
    color: '#5aa9ff',
    unit: '%',
    help: 'More @resource per second, as a share of your maximum.',
  },
  resourceFromDamage: {
    label: '@Resource from damage',
    color: '#5aa9ff',
    unit: 'flat',
    help:
      '@Resource you gain for each 1% of your maximum health that damage takes, after damage reduction, even ' +
      'what a shield soaks.',
  },
  transfer: {
    label: 'Taken for allies',
    color: '#8fb3e0',
    unit: '%',
    help: "Share of each ally's damage that comes to you instead, unless the hit is more than their maximum health.",
  },
  damageResourceCap: {
    label: 'Damage counted',
    color: '#5aa9ff',
    unit: '%',
    help: 'Most of your maximum health a second that gives @resource when you take damage.',
  },
  resourceOnParry: {
    label: '@Resource per parry',
    color: '#5aa9ff',
    unit: 'flat',
    help: '@Resource you gain each time you parry a swing.',
  },
  spareChance: {
    label: 'Spare chance',
    color: '#a6e65a',
    unit: '%',
    help: 'Chance that each minion you sacrifice to pay for an ability survives, and isn’t spent.',
  },
  splash: {
    label: 'Splash',
    color: '#8fd3ff',
    unit: '%',
    help: 'Your ranged single-target hits also hit every enemy within 8 yd of their target for this share of the damage.',
  },
  comboBonus: {
    label: 'Combo bonus',
    color: '#ff7a7a',
    unit: '%',
    help: 'Each step past the first that an ability pays for adds this much on top of its usual 100%.',
  },
  spentToResource: {
    label: 'Reservoir',
    color: '#5aa9ff',
    unit: '%',
    help: 'Share of the @resource you spend that is stored and given back by your next main attack (30% of your maximum at most).',
  },
  lowResourceRegen: {
    label: 'Low-@resource regen',
    color: '#5aa9ff',
    unit: '%',
    help: 'Stronger @resource regeneration while below 30% of your maximum.',
  },
  zoneResourceRegen: {
    label: 'Zone @resource regen',
    color: '#5aa9ff',
    unit: '%',
    help: 'Extra @resource per second while you stand in one of your zones, as a share of your maximum.',
  },
}

/** Fills "@Resource" with the artifact's resource name ("Mana") and "@resource" with it in lower case. */
export const withResource = (text: string, resource: string) =>
  text.replaceAll('@Resource', resource).replaceAll('@resource', resource.toLowerCase())

/** The stat sheet, in sections. The top block shows Power, Health and the resource. */
export const SHEET_SECTIONS: readonly { title: string; stats: readonly CharStat[] }[] = [
  { title: 'Secondary', stats: ['haste', 'crit', 'critDamage', 'potency'] },
  { title: 'Defensive', stats: ['damageReduction', 'dodge', 'parry', 'healthPct', 'healingTaken'] },
  {
    title: 'Extra',
    stats: [
      'echo',
      'minionPower',
      'damageDone',
      'speed',
      'comboBonus',
      'splash',
      'resourceRegenPct',
      'resourceFromDamage',
      'damageResourceCap',
      'resourceOnParry',
      'spareChance',
      'transfer',
      'spentToResource',
      'lowResourceRegen',
      'zoneResourceRegen',
    ],
  },
]

/** Shown only once something gives them: a talent, a group buff or the weapon (the Greatsword's parry). */
export const TALENT_ONLY: ReadonlySet<CharStat> = new Set<CharStat>([
  'parry',
  'resourceFromDamage',
  'damageResourceCap',
  'resourceOnParry',
  'spareChance',
  'transfer',
  'spentToResource',
  'lowResourceRegen',
  'zoneResourceRegen',
  'resourceRegenPct',
  'comboBonus',
  'splash',
  'healthPct',
  'healingTaken',
  'damageDone',
])
