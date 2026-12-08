import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { abilityLines } from '../game/describe.ts'
import { reach, type Kit } from '../game/resolve.ts'
import { withResource } from '../game/stats.ts'
import type { ResolvedAbility } from '../game/types.ts'
import { describeRank } from '../talents/description.ts'
import {
  canLearn,
  canUnlearn,
  isPrerequisiteMet,
  isRowUnlocked,
  pointsSpent,
  prerequisite,
  rival,
  isRivalTaken,
  rankOf,
  rowRequirement,
  type Ranks,
} from '../talents/rules.ts'
import type { TalentDef, TreeDef } from '../talents/types.ts'
import { ArtIcon } from './ArtIcon.tsx'
import { placeBeside } from './place.ts'

/** A hover card, placed by `placeBeside`. */
export function Tooltip({ id, anchor, children }: { id: string; anchor: HTMLElement; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)

  // Placed after every render (before paint), since the content grows and shrinks as ranks change.
  useLayoutEffect(() => placeBeside(ref.current!, anchor))

  return createPortal(
    <div ref={ref} id={id} role="tooltip" className="tooltip">
      {children}
    </div>,
    document.body,
  )
}

export function TipCard({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <div className="tip">
      {icon}
      <div className="tip__card">
        <div className="tip__title">{title}</div>
        {children}
      </div>
    </div>
  )
}

const points = (n: number) => `${n} point${n === 1 ? '' : 's'}`

interface TalentTooltipProps {
  tree: TreeDef
  talent: TalentDef
  ranks: Ranks
  pointsLeft: number
  /** Most points the tree can hold. */
  cap: number
  /** The build's live kit, to show which slotted abilities the talent reaches. */
  kit?: Kit
}

export function TalentTooltip({ tree, talent, ranks, pointsLeft, cap, kit }: TalentTooltipProps) {
  const rank = rankOf(ranks, talent)
  const pre = prerequisite(tree, talent)
  const other = rival(tree, talent)
  const learnable = canLearn(tree, ranks, talent, pointsLeft)
  const unlearnable = canUnlearn(tree, ranks, talent)
  const atCap = pointsSpent(tree, ranks) >= cap && rank < talent.maxRank
  const reaches = kit && talent.effects ? reach(talent.effects(Math.max(rank, 1)), kit) : []
  // Shared trees say "@resource"; show the held artifact's (mana for the staff).
  const text = (r: number) => withResource(describeRank(talent.description, r), kit?.resource ?? 'Resource')
  const icon = (
    <ArtIcon folder={tree.artFolder} icon={talent.icon} label={talent.name} tint={tree.color} className="tip__icon" />
  )

  return (
    <TipCard icon={icon} title={talent.name}>
      <div className="tip__meta">
        Rank {rank}/{talent.maxRank}
      </div>
      {!isRowUnlocked(tree, ranks, talent.row) && (
        <div className="tip__req">
          Requires {points(rowRequirement(tree, talent.row))} in {tree.ability.name} Talents
        </div>
      )}
      {pre && !isPrerequisiteMet(tree, ranks, talent) && (
        <div className="tip__req">
          Requires {points(pre.maxRank)} in {pre.name}
        </div>
      )}
      {other &&
        (isRivalTaken(tree, ranks, talent) ? (
          <div className="tip__req">You took {other.name}: it's one or the other</div>
        ) : (
          <div className="tip__meta">A choice: this or {other.name}, not both</div>
        ))}
      {atCap && (
        <div className="tip__req">
          {tree.ability.name} is at its {cap}-point limit
        </div>
      )}
      <p className="tip__desc">{text(Math.max(rank, 1))}</p>
      {rank > 0 && rank < talent.maxRank && (
        <>
          <div className="tip__next">Next rank:</div>
          <p className="tip__desc">{text(rank + 1)}</p>
        </>
      )}
      {kit && talent.effects && (
        <div className="tip__reach">
          {reaches.length > 0 ? `Affects: ${reaches.join(', ')}` : 'Affects nothing you have slotted'}
        </div>
      )}
      {(learnable || unlearnable) && (
        <div className="tip__hints">
          {learnable && <div>Click to learn</div>}
          {unlearnable && <div>Right-click to unlearn</div>}
        </div>
      )}
    </TipCard>
  )
}

/** The tree's ability card, with any abilities it applies listed underneath. */
export function AbilityTooltip({ tree, live }: { tree: TreeDef; live?: ResolvedAbility | null }) {
  const { ability, effects = [], bowForm } = tree
  const icon = (
    <ArtIcon folder={tree.artFolder} icon={ability.icon} label={ability.name} tint={tree.color} className="tip__icon" />
  )
  if (live) {
    // On a bow the spell is shot as its arrow (6 Dec 2026): the live ability already has the arrow's name.
    const shot = bowForm && live.name === bowForm.name
    return (
      <TipCard icon={icon} title={live.name}>
        {shot && <div className="tip__meta">{ability.name}, shot from your bow</div>}
        <LiveAbility ability={live} />
        {shot && <p className="tip__bow">{bowForm.look}</p>}
      </TipCard>
    )
  }

  return (
    <TipCard icon={icon} title={ability.name}>
      <div className="tip__meta tip__meta--split">
        <span>{ability.castTime}</span>
        <span>{ability.range}</span>
      </div>
      {ability.cooldown && <div className="tip__meta tip__meta--end">{ability.cooldown}</div>}
      <p className="tip__desc">{ability.description}</p>
      {bowForm && (
        <p className="tip__bow">
          With a bow: {bowForm.name}. {bowForm.look}
        </p>
      )}
      {effects.length > 0 && (
        <ul className="tip__effects">
          {effects.map((effect) => (
            <li key={effect.name} className="tip__effect">
              <ArtIcon
                folder={tree.artFolder}
                icon={effect.icon}
                label={effect.name}
                tint={tree.color}
                className="tip__effect-icon"
              />
              <div>
                <div className="tip__effect-name">{effect.name}</div>
                <div className="tip__effect-desc">{effect.description}</div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </TipCard>
  )
}

/** A playable ability's card with its live numbers: gear and talents already applied. */
export function LiveAbility({ ability }: { ability: ResolvedAbility }) {
  return (
    <>
      <p className="tip__desc">{ability.text}</p>
      <dl className="tip__lines">
        {abilityLines(ability).map((line) => (
          <div key={line.key} className="tip__line">
            <dt>{line.label}</dt>
            <dd>
              {line.format(line.value)}
              {line.detail && <small> · {line.detail}</small>}
            </dd>
          </div>
        ))}
      </dl>
    </>
  )
}
