import { evaluate, isPassing, type Argument, type ArgumentMap, type ClaimStatus, type Status } from './model.ts'

export type ClaimChange = {
  id: string
  before: ClaimStatus
  after: ClaimStatus
  explanation: string
}

export interface Impact {
  changes: ClaimChange[]
  changedArguments: Set<string>
  changedPremises: Set<string>
}

function quote(text: string) {
  return `“${text.trim().replace(/\.$/, '')}”`
}

function action(kind: Argument['kind'], plural = false) {
  if (kind === 'support') return plural ? 'support this claim' : 'supports this claim'
  return plural ? 'object to this claim' : 'objects to this claim'
}

function isClaimStatus(status: Status | undefined): status is ClaimStatus {
  return status === 'supported' || status === 'unsupported' || status === 'contested' || status === 'opposed'
}

// Compare two validated maps. Use stable IDs, so renames and layout changes
// never appear as a change to the reasoning.
export function compareMaps(before: ArgumentMap, after: ArgumentMap): Impact {
  const previous = evaluate(before)
  const current = evaluate(after)
  const oldArgs = new Map(before.arguments.map(arg => [arg.id, arg]))
  const newArgs = new Map(after.arguments.map(arg => [arg.id, arg]))
  const labels = new Map(after.statements.map(node => [node.id, node.text]))
  const statusChanged = (id: string) => previous.statuses.get(id) !== current.statuses.get(id)
  const changedPremises = new Set<string>()
  const changedArguments = new Set<string>()
  for (const node of [...before.statements, ...after.statements]) {
    if (node.kind === 'premise' && statusChanged(node.id)) changedPremises.add(node.id)
  }
  for (const arg of before.arguments) {
    if (!newArgs.has(arg.id)) changedArguments.add(arg.id)
  }
  for (const arg of after.arguments) {
    const old = oldArgs.get(arg.id)
    if (!old || old.target !== arg.target || old.kind !== arg.kind ||
        old.inputs.length !== arg.inputs.length ||
        arg.inputs.some(id => !old.inputs.includes(id) || statusChanged(id))) {
      changedArguments.add(arg.id)
    }
  }

  function reason(arg: Argument) {
    const old = oldArgs.get(arg.id)
    const active = current.active.has(arg.id)
    const retained = old?.target === arg.target && old.kind === arg.kind && previous.active.has(arg.id) === active
    const when = retained ? 'still' : 'now'
    const name = quote(arg.label)
    if (active && arg.inputs.length > 1) {
      const count = arg.inputs.length === 2 ? 'both' : `all ${arg.inputs.length}`
      return `${name} ${when} ${action(arg.kind)} because ${count} requirements are met.`
    }
    // Prefer the input that just stopped passing if several are blocking.
    const candidates = arg.inputs.filter(id => isPassing(current.statuses.get(id)!) === active)
    const id = candidates.find(statusChanged) ?? candidates[0]
    const why = `${quote(labels.get(id)!)} is ${current.statuses.get(id)}`
    return active
      ? `${name} ${when} ${action(arg.kind)} because ${why}.`
      : `${name} is ${when} inactive because ${why}.`
  }

  // Statuses are in dependency order. Keep tracing through unchanged claims
  // so we can show where a second line of support absorbed a change.
  const touched = new Set(changedPremises)
  const changed: ClaimChange[] = []
  const steady: ClaimChange[] = []
  for (const [id, status] of current.statuses) {
    if (!isClaimStatus(status)) continue
    const removed = before.arguments.filter(arg => arg.target === id && newArgs.get(arg.id)?.target !== id)
    const incoming = after.arguments.filter(arg => arg.target === id)
    const affected = incoming.filter(arg => changedArguments.has(arg.id) || arg.inputs.some(input => touched.has(input)))
    if (!removed.length && !affected.length) continue
    touched.add(id)
    const prior = previous.statuses.get(id)
    if (!isClaimStatus(prior)) continue

    const parts = removed.map(arg => newArgs.has(arg.id)
      ? `${quote(arg.label)} now targets another claim.`
      : `${quote(arg.label)} was removed.`)
    parts.push(...affected.map(reason))
    for (const kind of ['support', 'objection'] as const) {
      const remaining = incoming.filter(a => a.kind === kind && current.active.has(a.id) && !affected.includes(a))
      if (!remaining.length) continue
      const names = remaining.length > 2
        ? `${remaining.length} other arguments`
        : remaining.map(arg => quote(arg.label)).join(' and ')
      parts.push(`${names} still ${action(kind, remaining.length > 1)}.`)
    }
    const group = prior === status ? steady : changed
    group.push({ id, before: prior, after: status, explanation: parts.join(' ') })
  }
  return { changes: [...changed, ...steady], changedArguments, changedPremises }
}
