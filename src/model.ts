import { iconNames, type IconName } from './iconNames.ts'

export type Decision = 'accepted' | 'rejected' | 'undecided'
export type ClaimStatus = 'supported' | 'contested' | 'opposed' | 'unsupported'
export type Status = Decision | ClaimStatus
export type Point = { x: number, y: number }

export type Evidence = { note?: string, source?: string }
type NodeFields = Evidence & { icon?: IconName, id: string, text: string, position: Point }
export type Premise = NodeFields & { kind: 'premise', decision: Decision }
export type Claim = NodeFields & { kind: 'claim' }
export type Statement = Premise | Claim
export type Argument = Evidence & {
  id: string
  label: string
  kind: 'support' | 'objection'
  inputs: string[]
  target: string
}
export type ArgumentMap = {
  version: 1
  title: string
  statements: Statement[]
  arguments: Argument[]
}
// Iterating statuses yields inputs before their conclusions for tracing changes.
export type Evaluation = { statuses: Map<string, Status>, active: Set<string> }

export const LIMITS = {
  title: 80, text: 240, label: 60, note: 2400, source: 800, statements: 150, arguments: 300, coordinate: 50_000,
} as const
export const MAX_IMPORT_BYTES = 16 * 1024 * 1024

export function isPassing(status: Status): boolean {
  return status === 'accepted' || status === 'supported'
}

// Visit every dependency, even the blocked ones. A decision change must never
// reveal a previously hidden cycle. References have already been validated.
function dependenciesFirst(map: ArgumentMap) {
  type Entry = { statement: Statement, incoming: Argument[] }
  const entries = new Map<string, Entry>()
  for (const statement of map.statements) entries.set(statement.id, { statement, incoming: [] })
  for (const arg of map.arguments) entries.get(arg.target)!.incoming.push(arg)

  const ordered: Entry[] = []
  const complete = new Set<string>()
  const path = new Set<string>()

  function visit(id: string) {
    if (complete.has(id)) return
    if (path.has(id)) {
      // We followed arrows backwards. Report the loop in the direction of implication.
      const stack = [...path, id]
      const loop = stack.slice(stack.indexOf(id)).reverse()
      const names = loop.map(key => `“${entries.get(key)!.statement.text}”`).join(' → ')
      throw new Error(`Dependency cycle detected. ${names}. Change an input or choose another target.`)
    }
    path.add(id)
    const entry = entries.get(id)!
    for (const arg of entry.incoming) {
      for (const input of arg.inputs) visit(input)
    }
    path.delete(id)
    complete.add(id)
    ordered.push(entry)
  }

  for (const id of entries.keys()) visit(id)
  return ordered
}

export function evaluate(map: ArgumentMap): Evaluation {
  const statuses = new Map<string, Status>()
  const active = new Set<string>()
  for (const { statement, incoming } of dependenciesFirst(map)) {
    if (statement.kind === 'premise') {
      statuses.set(statement.id, statement.decision)
      continue
    }
    let support = false
    let objection = false
    for (const arg of incoming) {
      if (!arg.inputs.every(id => isPassing(statuses.get(id)!))) continue
      active.add(arg.id)
      if (arg.kind === 'support') support = true
      else objection = true
    }
    const status = support
      ? (objection ? 'contested' : 'supported')
      : (objection ? 'opposed' : 'unsupported')
    statuses.set(statement.id, status)
  }
  return { statuses, active }
}

function check(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message)
}

function record(value: unknown, name: string, fields: string[]): Record<string, unknown> {
  check(value && typeof value === 'object' && !Array.isArray(value), `${name} must be an object.`)
  const extra = Object.keys(value).find(key => !fields.includes(key))
  check(extra === undefined, `${name} has an unexpected field “${extra}”.`)
  return value as Record<string, unknown>
}

function list(value: unknown, name: string, limit: number): unknown[] {
  check(Array.isArray(value), `${name} must be an array.`)
  check(value.length <= limit, `${name} can have at most ${limit} entries.`)
  return value
}

function text(value: unknown, name: string, limit: number): string {
  check(typeof value === 'string' && value.trim(), `${name} must be nonempty text.`)
  check(value.length <= limit, `${name} must be ${limit} characters or fewer.`)
  return value
}

function coordinate(value: unknown, name: string): number {
  check(typeof value === 'number' && Math.abs(value) <= LIMITS.coordinate,
    `${name} must be a number between -${LIMITS.coordinate} and ${LIMITS.coordinate}.`)
  return value
}

function evidence(raw: Record<string, unknown>, name: string): Evidence {
  const data: Evidence = {}
  if ('note' in raw) data.note = text(raw.note, name + ' note', LIMITS.note)
  if ('source' in raw) {
    const value = text(raw.source, name + ' source', LIMITS.source)
    try {
      const url = new URL(value)
      if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) throw new Error()
      data.source = value
    } catch {
      throw new Error(name + ' needs a valid http or https source URL without credentials.')
    }
  }
  return data
}

// Reconstruct a clean model. Never read statuses or active arguments from a file.
export function validateMap(value: unknown): ArgumentMap {
  const data = record(value, 'Map', ['version', 'title', 'statements', 'arguments'])
  check(data.version === 1, 'Unsupported map format. Expected version 1.')
  const title = text(data.title, 'Map title', LIMITS.title)
  const ids = new Set<string>()
  function uniqueId(id: unknown, name: string) {
    check(typeof id === 'string' && /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/.test(id),
      `${name} needs a valid ID of up to 64 characters. Start with a letter or digit and use only letters, digits, underscores and hyphens.`)
    check(!ids.has(id), `Duplicate ID “${id}”. Every statement and argument needs a unique ID.`)
    ids.add(id)
    return id
  }

  const byId = new Map<string, Statement>()
  const nodes = list(data.statements, 'Statements', LIMITS.statements)
  for (const [i, item] of nodes.entries()) {
    const name = `Statement ${i + 1}`
    const node = record(item, name, ['id', 'text', 'kind', 'decision', 'position', 'note', 'source', 'icon'])
    const graphic: {icon?:IconName} = {}
    if ('icon' in node) {
      const icon = iconNames.find(candidate=>candidate===node.icon)
      check(icon, name+' has an unknown icon. Select an icon from the editor.')
      graphic.icon = icon
    }
    const id = uniqueId(node.id, name)
    const content = text(node.text, `${name} text`, LIMITS.text)
    const point = record(node.position, `${name} position`, ['x', 'y'])
    const position = { x: coordinate(point.x, `${name} x`), y: coordinate(point.y, `${name} y`) }
    if (node.kind === 'premise') {
      const decision = node.decision
      check(decision === 'accepted' || decision === 'rejected' || decision === 'undecided',
        `${name} needs a decision of accepted, rejected or undecided.`)
      byId.set(id, { id, kind: 'premise', text: content, position, decision, ...evidence(node, name), ...graphic })
    } else {
      check(node.kind === 'claim', `${name} must have kind premise or claim.`)
      check(!('decision' in node), `${name} is a claim. Only premises can have a decision.`)
      byId.set(id, { id, kind: 'claim', text: content, position, ...evidence(node, name), ...graphic })
    }
  }

  const args: Argument[] = []
  const seen = new Map<string, string>()
  const edges = list(data.arguments, 'Arguments', LIMITS.arguments)
  for (const [i, item] of edges.entries()) {
    const name = `Argument ${i + 1}`
    const arg = record(item, name, ['id', 'label', 'kind', 'inputs', 'target', 'note', 'source'])
    const id = uniqueId(arg.id, name)
    const label = text(arg.label, `${name} label`, LIMITS.label)
    const { kind, target } = arg
    check(kind === 'support' || kind === 'objection', `“${label}” must be a support or objection.`)
    check(typeof target === 'string' && byId.get(target)?.kind === 'claim',
      `“${label}” must target an existing claim.`)
    const sources = new Set<string>()
    for (const input of list(arg.inputs, `Inputs to “${label}”`, LIMITS.statements)) {
      check(typeof input === 'string' && byId.has(input), `“${label}” has an input that is not in this map.`)
      check(!sources.has(input), `“${label}” lists the same input twice.`)
      sources.add(input)
    }
    const inputs = [...sources]
    check(inputs.length, `“${label}” needs at least one input.`)
    const key = JSON.stringify([target, kind, [...inputs].sort()])
    const previous = seen.get(key)
    check(!previous, `“${label}” duplicates “${previous}”. Both have the same inputs, target and type.`)
    seen.set(key, label)
    args.push({ id, label, kind, inputs, target, ...evidence(arg, name) })
  }

  const map: ArgumentMap = { version: 1, title, statements: [...byId.values()], arguments: args }
  dependenciesFirst(map)
  return map
}

export function parseMap(raw: string): ArgumentMap {
  check(raw.length <= MAX_IMPORT_BYTES && new TextEncoder().encode(raw).length <= MAX_IMPORT_BYTES,
    'This map exceeds the 16 MiB import limit.')
  let value: unknown
  try {
    value = JSON.parse(raw)
  } catch {
    throw new Error('Invalid JSON. Choose a JSON file exported from the map editor.')
  }
  return validateMap(value)
}
