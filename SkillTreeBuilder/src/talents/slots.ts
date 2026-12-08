import type { Loadout } from './loadout.ts'
import type { AbilityKind, ArtifactDef, Role, SlotKind, TreeDef, WeaponTrait } from './types.ts'

/**
 * What a role's three role slots hold. A tank's are typed: one damage reduction ability, one transfer
 * ability, and one damage ability it shares with damage dealers.
 */
const ROLE_SLOTS: Record<Role, readonly AbilityKind[]> = {
  damage: ['damage', 'damage', 'damage'],
  healer: ['heal', 'heal', 'heal'],
  tank: ['reduction', 'transfer', 'damage'],
}

/**
 * The eight slots: the artifact, three role abilities, mobility, the big cooldown, the group buff
 * (the artifact skill tab's grid, after its overview), and the character skill tree, on a tab of its
 * own. The artifact's role decides what the role slots hold and which group buffs fit.
 */
export const slotKinds = (artifact: ArtifactDef): readonly SlotKind[] => [
  'artifact',
  ...ROLE_SLOTS[artifact.role],
  'mobility',
  'cooldown',
  'buff',
  'character',
]

/** The slots the arena's action bar and keys use: the artifact, role abilities, mobility, ultimate. */
export const ACTION_SLOTS = 6

/** "Needs a blade": what a weapon strike asks of the weapon, in words. */
export const NEEDS_LABEL: Record<WeaponTrait, string> = {
  blade: 'a blade',
  dagger: 'daggers',
  large: 'a large weapon',
  bow: 'a bow',
  staff: 'a staff',
  book: 'a book',
  shield: 'a shield',
  melee: 'a melee weapon',
}

/** What an ability needs, in words: "a melee weapon or a bow". */
export const needsLabel = (tree: TreeDef) =>
  ([] as WeaponTrait[]).concat(tree.needs ?? []).map((t) => NEEDS_LABEL[t]).join(' or ')

/** The name it goes by on the held weapon: a bow shoots a spell as an arrow (Inferno Orb: Explosive Shot). */
export const shownName = (tree: TreeDef, artifact: ArtifactDef) =>
  tree.bowForm && artifact.traits.includes('bow') ? tree.bowForm.name : tree.ability.name

/**
 * A tree is the right kind for a slot, and belongs to the artifact's role or to every role. Damage
 * abilities are shared: a tank's damage slot takes the damage dealers' too.
 */
export const fitsKind = (tree: TreeDef, kind: SlotKind, artifact: ArtifactDef) =>
  tree.kind === kind &&
  kind !== 'artifact' &&
  kind !== 'character' &&
  (tree.role === undefined || tree.role === artifact.role || (kind === 'damage' && tree.role === 'damage'))

/**
 * The held weapon can make the ability: a spell needs nothing, a weapon strike or shot needs its weapon
 * (any one of them, when it lists several: Poison needs a melee weapon or a bow).
 */
export const canMake = (tree: TreeDef, artifact: ArtifactDef) =>
  tree.needs === undefined || ([] as WeaponTrait[]).concat(tree.needs).some((t) => artifact.traits.includes(t))

/** A tree fits a slot: the right kind and role, and something the held weapon can make. */
export const fits = (tree: TreeDef, kind: SlotKind, artifact: ArtifactDef) =>
  fitsKind(tree, kind, artifact) && canMake(tree, artifact)

/**
 * Holds a different artifact. Its tree (if it has one) goes in slot 1, abilities that no longer
 * fit leave their slots, and every tree that leaves the loadout refunds its points.
 */
export function setArtifact(loadout: Loadout, artifact: ArtifactDef, trees: readonly TreeDef[]): Loadout {
  const kinds = slotKinds(artifact)
  const slots = loadout.slots.map((id, i) => {
    if (i === 0) return artifact.tree?.id ?? null
    const tree = trees.find((t) => t.id === id)
    return tree && fits(tree, kinds[i], artifact) ? id : null
  })
  const ranks = Object.fromEntries(Object.entries(loadout.ranks).filter(([id]) => slots.includes(id)))
  return { ...loadout, artifact: artifact.id, slots, ranks }
}
