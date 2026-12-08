import { MAX_LEVEL, pointsAt } from '../talents/levels.ts'
import type { Loadout, PointRules } from '../talents/loadout.ts'
import type { ArtifactDef, TreeDef } from '../talents/types.ts'
import { GROUP_BUFFS } from './buffs.ts'
import { ricochet, ruinbolt } from './archery.ts'
import { ashwoodLongbow } from './bow.ts'
import { carrionCurse } from './curse.ts'
import { overlord } from './overlord.ts'
import { frenzy } from './frenzy.ts'
import { volley } from './volley.ts'
import { eviscerate, fanOfKnives, poison, twinDaggers } from './daggers.ts'
import { fervor } from './fervor.ts'
import { emberFlurry } from './fire/ember-flurry.ts'
import { infernoOrb } from './fire/inferno-orb.ts'
import { rainOfFire } from './fire/rain-of-fire.ts'
import { fireStaff } from './fire/staff.ts'
import { healingAura } from './healer/aura.ts'
import { tomeOfDawn } from './healer/dawn.ts'
import { groveSprites, healingTotem } from './healer/grove.ts'
import { grovekeeperBow } from './healer/grovekeeper.ts'
import { bloom, chainHeal, conduit, mend, renew, verdantGrove } from './healer/heals.ts'
import { lifewardenStaff } from './healer/staff.ts'
import { lifetide, miracle, sanctuary } from './healer/ultimates.ts'
import { cleave, heavyStrike } from './melee.ts'
import { dash, sprint, teleport } from './mobility.ts'
import { harvest, miasma } from './necro/spells.ts'
import { tomeOfSummoning } from './necro/tome.ts'
import { plague } from './plague.ts'
import { raiseGhoul } from './ghoul.ts'
import { armyOfTheDead, shadowStep, wraithWalk } from './playtest.ts'
import { bloodFrenzy } from './blood.ts'
import { spear } from './spear.ts'
import { blightblade } from './sword.ts'
import { TANK_ABILITIES } from './tank/abilities.ts'
import { greatsword } from './tank/greatsword.ts'
import { parryingDaggers } from './tank/parrying.ts'
import { swordAndShield } from './tank/shield.ts'

/**
 * One talent point a level from level 9 (levels 1–8 open the slots), 52 at level 60, and no more than
 * 10 in any one tree. The small trees (the ultimate's, mobility's and the group buff's) take 5. This is
 * the most at level 60; `rulesAt` gives the points at a lower level.
 */
export const POINT_RULES: PointRules = { total: pointsAt(MAX_LEVEL), perTree: 10, perSmall: 5 }

/**
 * The final roster (6 Dec 2026), three for every seat, in the picker's order: tanks (Greatsword,
 * Parrying Daggers, Sword & Shield), healers (Lifewarden Staff, Tome of Dawn, Grovekeeper Bow), melee
 * damage (Spear, Blightblade, Twin Daggers) and ranged damage (Fire Staff, Tome of Summoning, Ashwood
 * Longbow). Every one has a set of three role abilities made for it (`madeFor`), listed first in its
 * picker; the tanks' sets are still to come. First versions (`firstVersion`) are improvised and tagged.
 */
export const ARTIFACTS: readonly ArtifactDef[] = [
  greatsword,
  parryingDaggers,
  swordAndShield,
  lifewardenStaff,
  tomeOfDawn,
  grovekeeperBow,
  spear,
  blightblade,
  twinDaggers,
  fireStaff,
  tomeOfSummoning,
  ashwoodLongbow,
]

/** Every tree that can be slotted, artifact trees included. Add new trees here. */
export const TREES: readonly TreeDef[] = [
  ...ARTIFACTS.flatMap((a) => (a.tree ? [a.tree] : [])),
  // Healer sets: the staff's greenery, the Tome of Dawn's light, the Grovekeeper's grove
  renew,
  bloom,
  verdantGrove,
  mend,
  chainHeal,
  healingAura,
  conduit,
  groveSprites,
  healingTotem,
  // Healer ultimates
  miracle,
  sanctuary,
  lifetide,
  // Melee sets: the spear's, the Blightblade's (the cult's spells), the daggers'
  heavyStrike,
  cleave,
  frenzy,
  plague,
  miasma,
  harvest,
  poison,
  fanOfKnives,
  eviscerate,
  // Ranged sets: the Fire Staff's, the Tome of Summoning's, the bow's
  infernoOrb,
  emberFlurry,
  rainOfFire,
  raiseGhoul,
  overlord,
  carrionCurse,
  volley,
  ruinbolt,
  ricochet,
  // Damage ultimates
  bloodFrenzy,
  armyOfTheDead,
  // Tank (first versions; the tanks' own sets are still to come)
  ...TANK_ABILITIES,
  // Ultimates for every role
  fervor,
  // Mobility, for every role
  dash,
  teleport,
  sprint,
  shadowStep,
  wraithWalk,
  // Group buffs, by role
  ...GROUP_BUFFS,
]

/** What the builder opens with: the healer kit, ready for the test arena. */
/** You start at level 1, holding the staff, with only its main attack: each level up opens the next slot. */
export const STARTING_LOADOUT: Loadout = {
  level: 1,
  artifact: lifewardenStaff.id,
  slots: [lifewardenStaff.tree!.id, null, null, null, null, null, null, null],
  ranks: {},
}

export {
  ashwoodLongbow,
  blightblade,
  fireStaff,
  greatsword,
  grovekeeperBow,
  parryingDaggers,
  spear,
  swordAndShield,
  tomeOfDawn,
  tomeOfSummoning,
  twinDaggers,
}
