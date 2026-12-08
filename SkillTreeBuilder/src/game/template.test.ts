import { describe, expect, it } from 'vitest'
import { ARTIFACTS, TREES } from '../trees/index.ts'
import { kitFor } from './testkit.ts'
import { checkTemplate, renderText } from './template.ts'
import type { ResolvedAbility, ResolvedEffect } from './types.ts'

const fx = (over: Partial<ResolvedEffect>): ResolvedEffect =>
  ({ amount: 0, radius: 0, duration: 0, interval: 0, ticks: 0, growth: 0, instantTicks: 0, stacks: 1, ...over }) as ResolvedEffect

const ability = (over: Partial<ResolvedAbility> = {}): ResolvedAbility =>
  ({
    name: 'Test',
    resource: 'imps',
    cost: 3,
    castTime: 1.5,
    cooldown: 0,
    charges: 1,
    range: 40,
    channel: 0,
    linger: 0,
    autocast: 0,
    notWhileCasting: false,
    gcd: 1,
    echo: 0,
    effects: [fx({ type: 'damage', amount: 1234.4, radius: 0 })],
    ...over,
  }) as ResolvedAbility

describe('renderText', () => {
  it('fills in numbers with the card formats', () => {
    expect(renderText('{int(e0.amount)} in {yd(range)} yd, {sec(castTime)} sec, {counted(cost)}', ability())).toBe(
      '1,234 in 40 yd, 1.5 sec, 3 imps',
    )
    expect(renderText('{counted(1)} · {single()} · {pct(12.345)}% · {charges}', ability())).toBe('1 imp · imp · 12.3% · 1')
  })

  it('writes {if} parts only when they hold, with {else} and nesting', () => {
    const t = '{if e0.radius > 0}splash {yd(e0.radius)}{if charges > 1}, {charges} charges{end}{else}single{end}.'
    expect(renderText(t, ability())).toBe('single.')
    expect(renderText(t, ability({ effects: [fx({ radius: 8 })] }))).toBe('splash 8.')
    expect(renderText(t, ability({ charges: 2, effects: [fx({ radius: 8 })] }))).toBe('splash 8, 2 charges.')
  })

  it('treats a missing effect or field as missing, and ?? gives a default', () => {
    expect(renderText('{if e1}two{else}one{end}', ability())).toBe('one')
    expect(renderText('{e0.buff.mods.targets.add ?? 2}', ability())).toBe('2')
    expect(renderText('{pct(e0.stats.haste ?? 0)}%', ability({ effects: [fx({ stats: { haste: 7.5 } })] }))).toBe('7.5%')
    expect(renderText('{-e0.growth}% less', ability({ effects: [fx({ growth: -10 })] }))).toBe('10% less')
  })

  it('does arithmetic in the order written', () => {
    expect(renderText('{int(e0.amount * (e0.duration / e0.interval))}', ability({ effects: [fx({ amount: 100, duration: 9, interval: 2 })] }))).toBe('450')
  })

  it('refuses unknown names, fields and functions', () => {
    expect(() => renderText('{rnage}', ability())).toThrow(/unknown name/)
    expect(() => renderText('{e0.amout}', ability())).toThrow(/unknown effect field/)
    expect(() => renderText('{round(cost)}', ability())).toThrow(/unknown function/)
    expect(checkTemplate('{if cost > 0}open')).toEqual([expect.stringMatching(/no \{end\}/)])
  })
})

describe('every ability template', () => {
  const specced = TREES.filter((t) => t.spec)

  it('parses', () => {
    for (const t of specced) expect(checkTemplate(t.spec!.text), t.id).toEqual([])
  })

  it('renders with every weapon, with no talents and with all of them', () => {
    for (const art of ARTIFACTS) {
      for (const t of specced) {
        const slots = art.tree?.id === t.id ? [] : [t.id]
        const all = Object.fromEntries(t.talents.map((x) => [x.id, x.maxRank]))
        for (const ranks of [{}, { [t.id]: all }]) {
          const text = kitFor(art, slots, ranks).resolve(t.id)?.text ?? ''
          expect(text, `${art.id} ${t.id}`).not.toMatch(/undefined|NaN|\{|\}/)
        }
      }
    }
  })
})
