import { counted, int, pct, sec, single, yd } from './format.ts'
import { periodicTotal } from './resolve.ts'
import type { ResolvedAbility, ResolvedEffect } from './types.ts'

/*
 * Ability card text as a template, so the game can write the same card with its own live numbers (haste, gear,
 * talents). The game has the same renderer in C# (Abilities/Rules/Kits/KitText.cs): a word this file learns, it must
 * learn too.
 *
 *   Plain text with tags in braces:
 *     {EXPR}               the value: a number as it is ("3"), a string as it is
 *     {if EXPR} … {end}    the text only when EXPR is true (not 0, '', missing or false); {else} inside is allowed
 *
 *   EXPR: numbers, 'strings', ( ), + - * /, > < >= <= == !=, && || !, and `a ?? b` (b when a is missing).
 *   Names:
 *     the ability's        range cost castTime cooldown charges channel linger payEvery autocast notWhileCasting gcd echo resource
 *                          critCharge.crits critCharge.max   spendsAll.surplus spendsAll.atFull (missing when it has none)
 *     its effects          e0, e1, … (in order; a talent's granted effects come after), minion,
 *                          zone (the first zone effect), auto (the first effect that goes off on its own)
 *     an effect's          amount radius duration interval ticks bounces falloff targets growth stacks maxStacks max copies
 *                          distance speed restore extraCost taunt lifesteal splash empower hasten burst burstSplash follow
 *                          hotJumps returnWindow critChance critMultiplier name inflicts (an effect)
 *                          stats.<stat> (an aura's)  buff.stats.<stat>  buff.mods.<key>.add / .pct (missing when absent)
 *   Functions (format.ts): int(n) "1,234" · sec(n) "1.5" · pct(n) "12.5" · yd(n) "8" · counted(n) "3 imps" / "100 mana"
 *     single() "imp" · total(effect) every tick added up · overTime(effect, ' damage') "150 damage every 1 sec for 18 sec,
 *     for a total of 2,700".
 *
 *   Example: 'Shoots the enemy within {yd(range)} yd for {int(e0.amount)} damage.{if e0.radius > 0} Every enemy within
 *   {yd(e0.radius)} yd of it is hit too.{end} Costs {counted(cost)}.'
 */

export const ABILITY_NAMES = [
  'range', 'cost', 'castTime', 'cooldown', 'charges', 'channel', 'linger', 'payEvery', 'autocast', 'notWhileCasting', 'gcd', 'echo',
  'resource', 'critCharge', 'spendsAll',
] as const
export const EFFECT_NAMES = [
  'amount', 'radius', 'duration', 'interval', 'ticks', 'bounces', 'falloff', 'targets', 'growth', 'stacks', 'maxStacks',
  'max', 'copies', 'distance', 'speed', 'restore', 'extraCost', 'taunt', 'lifesteal', 'splash', 'empower', 'hasten', 'burst',
  'burstSplash', 'follow', 'hotJumps', 'returnWindow', 'critChance', 'critMultiplier', 'name', 'inflicts', 'stats', 'buff',
  'damageReduction',
] as const
export const FUNCTIONS = ['int', 'sec', 'pct', 'yd', 'counted', 'single', 'total', 'overTime'] as const

// ---- Parsing ----

type Expr =
  | { k: 'num'; v: number }
  | { k: 'str'; v: string }
  | { k: 'name'; v: string }
  | { k: 'field'; of: Expr; v: string }
  | { k: 'call'; fn: string; args: Expr[] }
  | { k: 'unary'; op: '-' | '!'; a: Expr }
  | { k: 'binary'; op: string; a: Expr; b: Expr }

type Part = { k: 'text'; v: string } | { k: 'value'; e: Expr } | { k: 'if'; e: Expr; then: Part[]; else: Part[] }

export class TemplateError extends Error {}

const TOKEN = /\s*(\d+(?:\.\d+)?|'[^']*'|[A-Za-z_][A-Za-z0-9_]*|\?\?|&&|\|\||[<>=!]=|[-+*/()<>!.,])/y

function tokens(src: string): string[] {
  const out: string[] = []
  TOKEN.lastIndex = 0
  while (TOKEN.lastIndex < src.length) {
    const start = TOKEN.lastIndex
    if (/^\s*$/.test(src.slice(start))) break
    const m = TOKEN.exec(src)
    if (!m) throw new TemplateError(`can't read "${src.slice(start)}" in {${src}}`)
    out.push(m[1])
  }
  return out
}

function parseExpr(src: string): Expr {
  const t = tokens(src)
  let i = 0
  const peek = () => t[i]
  const take = (want?: string) => {
    const tok = t[i++]
    if (tok === undefined || (want !== undefined && tok !== want))
      throw new TemplateError(`expected ${want ?? 'more'} in {${src}}, found ${tok ?? 'the end'}`)
    return tok
  }
  const binary = (ops: readonly string[], next: () => Expr, once = false) => (): Expr => {
    let a = next()
    while (ops.includes(peek())) {
      const op = take()
      a = { k: 'binary', op, a, b: next() }
      if (once) break
    }
    return a
  }
  const primary = (): Expr => {
    const tok = take()
    if (tok === '(') {
      const e = coalesce()
      take(')')
      return e
    }
    if (/^\d/.test(tok)) return { k: 'num', v: Number(tok) }
    if (tok.startsWith("'")) return { k: 'str', v: tok.slice(1, -1) }
    if (!/^[A-Za-z_]/.test(tok)) throw new TemplateError(`unexpected "${tok}" in {${src}}`)
    if (peek() === '(') {
      if (!(FUNCTIONS as readonly string[]).includes(tok)) throw new TemplateError(`unknown function ${tok}() in {${src}}`)
      take('(')
      const args: Expr[] = []
      while (peek() !== ')') {
        args.push(coalesce())
        if (peek() !== ')') take(',')
      }
      take(')')
      return { k: 'call', fn: tok, args }
    }
    return { k: 'name', v: tok }
  }
  const postfix = (): Expr => {
    let e = primary()
    while (peek() === '.') {
      take('.')
      e = { k: 'field', of: e, v: take() }
    }
    return e
  }
  const unary = (): Expr => (peek() === '-' || peek() === '!' ? { k: 'unary', op: take() as '-' | '!', a: unary() } : postfix())
  const mul = binary(['*', '/'], unary)
  const add = binary(['+', '-'], mul)
  const cmp = binary(['>', '<', '>=', '<=', '==', '!='], add, true)
  const and = binary(['&&'], cmp)
  const or = binary(['||'], and)
  const coalesce = binary(['??'], or)
  const e = coalesce()
  if (i < t.length) throw new TemplateError(`unexpected "${t[i]}" in {${src}}`)
  return e
}

function parse(template: string): Part[] {
  const root: Part[] = []
  const stack: { parts: Part[]; node?: Extract<Part, { k: 'if' }>; inElse: boolean }[] = [{ parts: root, inElse: false }]
  const top = () => stack[stack.length - 1]
  let at = 0
  while (at < template.length) {
    const open = template.indexOf('{', at)
    if (open < 0) {
      top().parts.push({ k: 'text', v: template.slice(at) })
      break
    }
    if (open > at) top().parts.push({ k: 'text', v: template.slice(at, open) })
    const close = template.indexOf('}', open)
    if (close < 0) throw new TemplateError(`a { with no } in "${template}"`)
    const tag = template.slice(open + 1, close).trim()
    at = close + 1
    if (tag.startsWith('if ')) {
      const node: Extract<Part, { k: 'if' }> = { k: 'if', e: parseExpr(tag.slice(3)), then: [], else: [] }
      top().parts.push(node)
      stack.push({ parts: node.then, node, inElse: false })
    } else if (tag === 'else') {
      const frame = top()
      if (!frame.node || frame.inElse) throw new TemplateError(`{else} without {if} in "${template}"`)
      frame.parts = frame.node.else
      frame.inElse = true
    } else if (tag === 'end') {
      if (stack.length === 1) throw new TemplateError(`{end} without {if} in "${template}"`)
      stack.pop()
    } else {
      top().parts.push({ k: 'value', e: parseExpr(tag) })
    }
  }
  if (stack.length > 1) throw new TemplateError(`an {if} with no {end} in "${template}"`)
  return root
}

const parsed = new Map<string, Part[]>()
function compiled(template: string): Part[] {
  let parts = parsed.get(template)
  if (!parts) parsed.set(template, (parts = parse(template)))
  return parts
}

// ---- Evaluating ----

type Value = number | string | boolean | null | { effect: ResolvedEffect } | { bag: Record<string, unknown>; what: string }

const ABILITY_SET = new Set<string>(ABILITY_NAMES)
const EFFECT_SET = new Set<string>(EFFECT_NAMES)

const effect = (e: ResolvedEffect | undefined): Value => (e ? { effect: e } : null)

function nameOf(a: ResolvedAbility, name: string): Value {
  const indexed = /^e(\d+)$/.exec(name)
  if (indexed) return effect(a.effects[Number(indexed[1])])
  if (name === 'minion') return effect(a.minion)
  if (name === 'zone') return effect(a.effects.find((e) => e.type === 'zone'))
  if (name === 'auto') return effect(a.effects.find((e) => e.auto))
  if (!ABILITY_SET.has(name)) throw new TemplateError(`unknown name "${name}"`)
  if (name === 'critCharge') return a.critCharge ? { bag: a.critCharge, what: 'critCharge' } : null
  if (name === 'spendsAll') return a.spendsAll ? { bag: a.spendsAll, what: 'spendsAll' } : null
  return a[name as keyof ResolvedAbility] as Value
}

// What a bag may hold: critCharge, spendsAll, stats, buff, buff.stats, buff.mods, one mod.
const BAG_FIELDS: Record<string, readonly string[] | null> = {
  critCharge: ['crits', 'max'],
  spendsAll: ['surplus', 'atFull'],
  stats: null, // any stat
  buff: ['stats', 'mods'],
  'buff.stats': null,
  'buff.mods': null, // any key: the mod with that key
  mod: ['add', 'pct'],
}

function fieldOf(of: Value, name: string): Value {
  if (of === null) return null // like ?. : a missing thing has missing fields
  if (typeof of !== 'object') throw new TemplateError(`"${name}" of a ${typeof of}`)
  if ('effect' in of) {
    if (!EFFECT_SET.has(name)) throw new TemplateError(`unknown effect field "${name}"`)
    const e = of.effect
    if (name === 'inflicts') return effect(e.inflicts)
    if (name === 'stats') return { bag: (e.stats ?? {}) as Record<string, unknown>, what: 'stats' }
    if (name === 'buff') return e.buff ? { bag: e.buff as unknown as Record<string, unknown>, what: 'buff' } : null
    const v = e[name as keyof ResolvedEffect]
    return v === undefined ? null : (v as Value)
  }
  const allowed = BAG_FIELDS[of.what]
  if (allowed && !allowed.includes(name)) throw new TemplateError(`unknown field "${name}" of ${of.what}`)
  if (of.what === 'buff') {
    if (name === 'stats') return { bag: (of.bag.stats ?? {}) as Record<string, unknown>, what: 'buff.stats' }
    const mods = (of.bag.mods ?? []) as { key: string }[]
    return { bag: Object.fromEntries(mods.map((m) => [m.key, m])), what: 'buff.mods' }
  }
  const v = of.bag[name]
  if (v === undefined) return null
  if (of.what === 'buff.mods') return { bag: v as Record<string, unknown>, what: 'mod' }
  return v as Value
}

const truthy = (v: Value) => v !== null && v !== false && v !== 0 && v !== ''

function num(v: Value, what: string): number {
  if (typeof v === 'number') return v
  if (typeof v === 'boolean') return v ? 1 : 0
  throw new TemplateError(`${what} needs a number, got ${v === null ? 'nothing' : typeof v}`)
}

function effectArg(v: Value, fn: string): ResolvedEffect {
  if (v && typeof v === 'object' && 'effect' in v) return v.effect
  throw new TemplateError(`${fn}() needs an effect`)
}

function evaluate(e: Expr, a: ResolvedAbility): Value {
  switch (e.k) {
    case 'num':
    case 'str':
      return e.v
    case 'name':
      return nameOf(a, e.v)
    case 'field':
      return fieldOf(evaluate(e.of, a), e.v)
    case 'unary': {
      const v = evaluate(e.a, a)
      return e.op === '!' ? !truthy(v) : -num(v, '-')
    }
    case 'binary': {
      if (e.op === '??') {
        const l = evaluate(e.a, a)
        return l === null ? evaluate(e.b, a) : l
      }
      if (e.op === '&&') return truthy(evaluate(e.a, a)) ? evaluate(e.b, a) : false
      if (e.op === '||') {
        const l = evaluate(e.a, a)
        return truthy(l) ? l : evaluate(e.b, a)
      }
      const l = evaluate(e.a, a)
      const r = evaluate(e.b, a)
      if (e.op === '==') return l === r
      if (e.op === '!=') return l !== r
      const x = num(l, e.op)
      const y = num(r, e.op)
      switch (e.op) {
        case '+': return x + y
        case '-': return x - y
        case '*': return x * y
        case '/': return x / y
        case '>': return x > y
        case '<': return x < y
        case '>=': return x >= y
        case '<=': return x <= y
      }
      throw new TemplateError(`unknown operator ${e.op}`)
    }
    case 'call': {
      const arg = (i: number) => evaluate(e.args[i], a)
      switch (e.fn) {
        case 'int': return int(num(arg(0), 'int()'))
        case 'sec': return sec(num(arg(0), 'sec()'))
        case 'pct': return pct(num(arg(0), 'pct()'))
        case 'yd': return yd(num(arg(0), 'yd()'))
        case 'counted': return counted(num(arg(0), 'counted()'), a.resource)
        case 'single': return single(a.resource)
        case 'total': return periodicTotal(effectArg(arg(0), 'total'))
        case 'overTime': {
          const fx = effectArg(arg(0), 'overTime')
          const what = e.args.length > 1 ? String(arg(1)) : ''
          return `${int(fx.amount)}${what} every ${sec(fx.interval)} sec for ${sec(fx.duration)} sec, for a total of ${int(periodicTotal(fx))}`
        }
      }
      throw new TemplateError(`unknown function ${e.fn}()`)
    }
  }
}

function write(parts: Part[], a: ResolvedAbility, out: string[]) {
  for (const p of parts) {
    if (p.k === 'text') out.push(p.v)
    else if (p.k === 'if') write(truthy(evaluate(p.e, a)) ? p.then : p.else, a, out)
    else {
      const v = evaluate(p.e, a)
      if (typeof v === 'number') out.push(String(v))
      else if (typeof v === 'string') out.push(v)
      else throw new TemplateError(`a {value} must be a number or text, got ${v === null ? 'nothing' : typeof v}`)
    }
  }
}

/** The card text of `a`, written from its template with its live numbers. */
export function renderText(template: string, a: ResolvedAbility): string {
  const out: string[] = []
  try {
    write(compiled(template), a, out)
  } catch (error) {
    if (error instanceof TemplateError) throw new TemplateError(`${a.name}: ${error.message}`)
    throw error
  }
  return out.join('')
}

/** Parses a template without filling it in: the problems, or none. */
export function checkTemplate(template: string): string[] {
  try {
    parse(template)
    return []
  } catch (error) {
    return [(error as Error).message]
  }
}
