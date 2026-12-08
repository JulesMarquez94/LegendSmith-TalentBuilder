import { useEffect, useMemo, useState } from 'react'
import { hasArt } from './art.ts'
import { AbilityNumbers } from './components/AbilityNumbers.tsx'
import { AbilityPicker, type PickerOption } from './components/AbilityPicker.tsx'
import { ArenaView } from './components/arena/ArenaView.tsx'
import { CharacterSkills } from './components/CharacterSkills.tsx'
import { CompendiumView } from './components/compendium/CompendiumView.tsx'
import { CharacterPanel } from './components/gear/CharacterPanel.tsx'
import { InterfaceView } from './components/interface/InterfaceView.tsx'
import { KIND_LABEL, SEATS, seatOf } from './components/labels.ts'
import { LevelControl } from './components/LevelControl.tsx'
import { ShareButton } from './components/ShareButton.tsx'
import { SlotCard } from './components/SlotCard.tsx'
import { SlotOverview } from './components/SlotOverview.tsx'
import { abilityMeta } from './game/describe.ts'
import type { Gear } from './game/gear.ts'
import { buildKit } from './game/resolve.ts'
import { save, savedGear, savedLoadout } from './saved.ts'
import { buildHash } from './share.ts'
import { isSlotOpen, rulesAt, SLOT_LEVELS, slotLevel } from './talents/levels.ts'
import { capFor, levelNeeded, pointsLeftFor, ranksIn, totalSpent } from './talents/loadout.ts'
import { pointsSpent } from './talents/rules.ts'
import { canMake, fitsKind, needsLabel, shownName, slotKinds } from './talents/slots.ts'
import type { ArtifactDef, TreeDef } from './talents/types.ts'
import { useLoadout } from './talents/useLoadout.ts'
import { validateCatalog, validateTree } from './talents/validate.ts'
import { ARTIFACTS, POINT_RULES, STARTING_LOADOUT, TREES } from './trees/index.ts'

// Checked once at load, so a typo in tree data shows up here instead of as a talent that silently never unlocks.
const PROBLEMS = [
  ...validateCatalog(TREES, ARTIFACTS, STARTING_LOADOUT),
  ...TREES.flatMap((tree) => validateTree(tree, hasArt).map((p) => `${tree.ability.name}: ${p}`)),
]

const TREE_BY_ID = new Map(TREES.map((tree) => [tree.id, tree]))

/** The builder, the test arena, a prototype of the game's own screens, and the compendium of the game's boss mechanics. */
type View = 'build' | 'arena' | 'interface' | 'compendium'

/** The overview opens the second row: it sits just before this slot (mobility), after the four tall trees. */
const OVERVIEW_BEFORE = 4

/** The build view's two tabs: the artifact's abilities, and the character's own tree. */
type SkillTab = 'artifact' | 'character'

export default function App() {
  const build = useLoadout(savedLoadout, POINT_RULES, TREES)
  const [gear, setGear] = useState<Gear>(savedGear)
  const [view, setView] = useState<View>('build')
  const [skillTab, setSkillTab] = useState<SkillTab>('artifact')
  const [picking, setPicking] = useState<number | null>(null)
  const { loadout } = build
  const spent = totalSpent(loadout)
  // The points to spend at this level; the per-tree caps stay the same.
  const rules = rulesAt(POINT_RULES, loadout.level)
  const artifact = ARTIFACTS.find((a) => a.id === loadout.artifact) ?? ARTIFACTS[0]
  const kinds = slotKinds(artifact)

  // One kit with everything applied, and one bare (no gear, no talents) to show what changed.
  const { trees, kit, bare } = useMemo(() => {
    const held = ARTIFACTS.find((a) => a.id === loadout.artifact) ?? ARTIFACTS[0]
    const trees = loadout.slots.map((id) => (id === null ? null : (TREE_BY_ID.get(id) ?? null)))
    return {
      trees,
      kit: buildKit({ artifact: held, trees, ranks: loadout.ranks, gear, catalog: TREES, level: loadout.level }),
      // The base: level 1 gives no Power, so these are the numbers Power and talents multiply.
      bare: buildKit({ artifact: held, trees, ranks: {}, gear: {}, catalog: TREES, level: 1 }),
    }
  }, [loadout, gear])

  useEffect(() => {
    save({ loadout, gear })
    // The address always holds the build, so the address bar is a link to it too.
    history.replaceState(null, '', buildHash({ loadout, gear }))
  }, [loadout, gear])

  // A build link pasted into this tab changes only the hash: load it like a fresh visit.
  useEffect(() => {
    const reload = () => location.reload()
    window.addEventListener('hashchange', reload)
    return () => window.removeEventListener('hashchange', reload)
  }, [])

  const options = (slot: number): PickerOption[] => {
    if (slot === 0) {
      // Grouped by seat, two of each: tanks, healers, melee damage, ranged damage.
      const seat = (a: ArtifactDef) => SEATS.indexOf(seatOf(a))
      return [...ARTIFACTS]
        .sort((a, b) => seat(a) - seat(b))
        .map((a) => ({
          id: a.id,
          name: a.name,
          color: a.color,
          meta: `${seatOf(a)} · ${a.resource}`,
          description: a.description,
          firstVersion: a.firstVersion,
          wip: !a.tree?.reviewed,
          group: seatOf(a),
          at: a.id === artifact.id ? 0 : -1,
        }))
    }
    const fitting = TREES.filter((tree) => fitsKind(tree, kinds[slot], artifact)).map((tree: TreeDef) => {
      const live = tree.spec ? kit.resolve(tree.id) : null
      const maker = ARTIFACTS.find((a) => a.id === tree.madeFor)
      return {
        id: tree.id,
        // A bow shoots spells as arrows: Explosive Shot (Inferno Orb).
        name: shownName(tree, artifact) === tree.ability.name ? tree.ability.name : `${shownName(tree, artifact)} (${tree.ability.name})`,
        color: tree.color,
        artFolder: tree.artFolder,
        icon: tree.ability.icon,
        meta: live ? abilityMeta(live) : [tree.ability.castTime, tree.ability.range, tree.ability.cooldown].filter(Boolean).join(' · '),
        description: live?.text ?? tree.ability.description,
        playtest: tree.playtest,
        displayOnly: !tree.spec,
        wip: !tree.reviewed,
        madeFor: maker && { name: maker.name, color: maker.color, yours: maker.id === artifact.id },
        locked: canMake(tree, artifact) ? undefined : `Needs ${needsLabel(tree)}`,
        at: loadout.slots.indexOf(tree.id),
      }
    })
    // Made for your weapon first, then everything else it can use, then strikes it can't make.
    const rank = (o: PickerOption) => (o.locked ? 2 : o.madeFor?.yours ? 0 : 1)
    return fitting.sort((a, b) => rank(a) - rank(b))
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="topbar__title">
          <span className="topbar__brand">LegendSmith</span>
          <span className="topbar__name">Talent Builder</span>
        </div>
        <nav className="tabs" aria-label="View">
          <button type="button" className="tabs__tab" aria-pressed={view === 'build'} onClick={() => setView('build')}>
            Build
          </button>
          <button type="button" className="tabs__tab" aria-pressed={view === 'arena'} onClick={() => setView('arena')}>
            Test arena
          </button>
          <button type="button" className="tabs__tab" aria-pressed={view === 'interface'} onClick={() => setView('interface')}>
            Interface
          </button>
          <button type="button" className="tabs__tab" aria-pressed={view === 'compendium'} onClick={() => setView('compendium')}>
            Ability compendium
          </button>
        </nav>
        {view === 'build' && <p className="topbar__help">Click to learn · Right-click or Shift-click to unlearn</p>}
        {/* The interface prototype and the compendium don't use the build, so its controls step aside there. */}
        {(view === 'build' || view === 'arena') && (
          <>
            <LevelControl level={loadout.level} needed={levelNeeded(loadout)} onLevel={build.level} />
            <div className="points">
              <span className="points__label">Talent points</span>
              <span className="points__left" aria-live="polite">
                {rules.total - spent}
              </span>
              <span className="points__total">
                {loadout.level <= SLOT_LEVELS
                  ? `/ ${rules.total} · the first comes at level ${SLOT_LEVELS + 1}`
                  : `/ ${rules.total} · max ${rules.perTree} per tree, ${rules.perSmall} per mobility, ultimate or group buff`}
              </span>
            </div>
            <ShareButton build={{ loadout, gear }} />
            <button type="button" className="btn btn--lg" onClick={build.resetTalents} disabled={spent === 0}>
              Reset talents
            </button>
          </>
        )}
      </header>

      {/* Every view stays mounted, so a paused fight survives a trip to the build view for new gear or talents. */}
      <main className="builder" hidden={view !== 'build'}>
        {PROBLEMS.length > 0 && (
          <div className="data-problems" role="alert">
            <strong>Tree data needs fixing</strong>
            <ul>
              {PROBLEMS.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="build">
          <CharacterPanel artifact={artifact} level={loadout.level} character={kit.character} gear={gear} onGear={setGear} />

          <div className="build__trees">
            <nav className="tabs skill-tabs" aria-label="Skill tab">
              <button
                type="button"
                className="tabs__tab"
                aria-pressed={skillTab === 'artifact'}
                onClick={() => setSkillTab('artifact')}
              >
                Artifact skills
              </button>
              <button
                type="button"
                className="tabs__tab"
                aria-pressed={skillTab === 'character'}
                onClick={() => setSkillTab('character')}
              >
                Character skills
              </button>
            </nav>

            {skillTab === 'artifact' ? (
              <>
                {/* 4 across, 2 down. First row: the artifact and the three abilities with the tall trees.
                    Second row: the overview, then mobility, ultimate and group buff, whose trees are short. */}
                <div className="slots">
                  {kinds.map((kind, index) => {
                    if (kind === 'character') return null
                    const tree = trees[index] ?? undefined
                    const card = (
                      <SlotCard
                        key={index}
                        index={index}
                        kind={kind}
                        opensAt={isSlotOpen(index, loadout.level) ? undefined : slotLevel(index)}
                        tree={tree}
                        ranks={tree ? ranksIn(loadout, tree) : {}}
                        pointsLeft={tree ? pointsLeftFor(loadout, tree, rules) : 0}
                        cap={tree ? capFor(tree, rules) : rules.perTree}
                        artifact={artifact}
                        live={kit.slots[index] ?? null}
                        kit={kit}
                        onChoose={() => setPicking(index)}
                        onRemove={() => build.slot(index, null)}
                        onLearn={build.learn}
                        onUnlearn={build.unlearn}
                        onTakeSide={build.takeSide}
                      />
                    )
                    if (index !== OVERVIEW_BEFORE) return card
                    return [
                      <SlotOverview
                        key="overview"
                        kinds={kinds}
                        trees={trees}
                        artifact={artifact}
                        level={loadout.level}
                        points={trees.map((tree) =>
                          tree ? `${pointsSpent(tree, ranksIn(loadout, tree))}/${capFor(tree, rules)}` : null,
                        )}
                        onChoose={setPicking}
                      />,
                      card,
                    ]
                  })}
                </div>
                <AbilityNumbers kinds={kinds} trees={trees} live={kit.slots} base={bare.slots} />
              </>
            ) : (
              <CharacterSkills opensAt={isSlotOpen(7, loadout.level) ? undefined : slotLevel(7)} />
            )}
          </div>
        </div>
      </main>
      <main className="builder builder--arena" hidden={view !== 'arena'}>
        <ArenaView kit={kit} trees={trees} active={view === 'arena'} />
      </main>
      <main className="builder builder--interface" hidden={view !== 'interface'}>
        <InterfaceView active={view === 'interface'} />
      </main>
      <main className="builder builder--compendium" hidden={view !== 'compendium'}>
        <CompendiumView active={view === 'compendium'} />
      </main>

      {picking !== null && (
        <AbilityPicker
          slotIndex={picking}
          title={picking === 0 ? 'Slot 1 · Artifact' : `Slot ${picking + 1} · ${KIND_LABEL[kinds[picking]]}`}
          subtitle={
            picking === 0
              ? 'Choose the weapon you hold. It sets your role and what fits the other slots; abilities that no longer fit come out.'
              : `Choose a ${KIND_LABEL[kinds[picking]].toLowerCase()} ability. Its talent tree goes into the slot. ` +
                'Spells work with any weapon; weapon strikes and shots need a weapon that can make them.'
          }
          options={options(picking)}
          slotFilled={loadout.slots[picking] !== null}
          onPick={(id) => {
            const chosen = ARTIFACTS.find((a) => a.id === id)
            if (picking === 0 && chosen) build.hold(chosen)
            else build.slot(picking, id)
          }}
          onClose={() => setPicking(null)}
        />
      )}
    </div>
  )
}
