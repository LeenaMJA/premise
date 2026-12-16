import { evaluate, isPassing } from './model.ts'
import type { ArgumentMap, ClaimStatus, Decision, Premise, Status } from './model.ts'

export type Flip = { id: string, decision: Decision }
export type Alternatives = {
  current: ClaimStatus
  relevant: string[]
  tested: number
  exhaustive: boolean
  depth: number
  outcomes: Partial<Record<ClaimStatus, Flip[][]>>
}

/** Trace both kinds of node, including inactive paths. "Both" is the union
 * of two directed walks, so it never follows a sibling back up a branch. */
export function traceIds(map: ArgumentMap, id: string, direction: 'upstream' | 'downstream' | 'both'): Set<string> {
  const found = new Set([id])
  function walk(upstream: boolean) {
    const next = new Map<string, string[]>()
    function connect(from: string, to: string) {
      const source = upstream ? to : from
      if (!next.has(source)) next.set(source, [])
      next.get(source)!.push(upstream ? from : to)
    }
    for (const arg of map.arguments) {
      for (const input of arg.inputs) connect(input, arg.id)
      connect(arg.id, arg.target)
    }
    const pending = [id]
    while (pending.length) {
      for (const neighbor of next.get(pending.pop()!) ?? []) {
        if (found.has(neighbor)) continue
        found.add(neighbor)
        pending.push(neighbor)
      }
    }
  }
  if (direction !== 'downstream') walk(true)
  if (direction !== 'upstream') walk(false)
  return found
}

/** Ignore deleted nodes and claims. The last decision for a premise wins. */
export function applyFlips(map: ArgumentMap, flips: Flip[]): ArgumentMap {
  const updates = new Map(flips.map(({ id, decision }) => [id, decision]))
  const statements = map.statements.map(node => {
    const decision = updates.get(node.id)
    if (node.kind !== 'premise' || !decision || decision === node.decision) return node
    return { ...node, decision }
  })
  return { ...map, statements }
}

// Reuse evaluate's topological order. Resolve string IDs once so even a dense
// map can be checked for every one-premise change without cloning each map.
function compileTrials(map: ArgumentMap, upstream: Set<string>, statuses: Map<string, Status>) {
  const order = [...statuses.keys()].filter(id => upstream.has(id))
  const index = new Map(order.map((id, i) => [id, i]))
  const initial = Uint8Array.from(order, id => Number(isPassing(statuses.get(id)!)))
  const passing = new Uint8Array(order.length)
  type Rule = { inputs: number[], objection: boolean }
  const rules: Rule[][] = order.map(() => [])
  let cost = order.length
  for (const arg of map.arguments) {
    if (!upstream.has(arg.id)) continue
    rules[index.get(arg.target)!].push({
      inputs: arg.inputs.map(id => index.get(id)!),
      objection: arg.kind === 'objection',
    })
    cost += 1 + arg.inputs.length
  }
  // Premises and claims without arguments retain their initial passing bit.
  // The target is last because we kept only its ancestors.
  const steps = rules.map((incoming, i) => ({ incoming, i })).filter(step => step.incoming.length)
  function trial(slots: number[]): ClaimStatus {
    passing.set(initial)
    for (const i of slots) passing[i] ^= 1
    let support = false
    let objection = false
    for (const { incoming, i } of steps) {
      support = objection = false
      argument: for (const rule of incoming) {
        for (const input of rule.inputs) if (!passing[input]) continue argument
        if (rule.objection) objection = true
        else support = true
      }
      passing[i] = Number(support && !objection)
    }
    return support
      ? (objection ? 'contested' : 'supported')
      : (objection ? 'opposed' : 'unsupported')
  }
  return { index, cost, trial }
}

/** Check complete layers of 1, 2, then 3 changes. The budget counts reachable
 * statements, arguments and input links per trial, independent of clock speed.
 * It fits at least all singles at the model limits. Exhaustive means every
 * nonempty combination of the upstream premises was checked. */
export function alternatives(map: ArgumentMap, target: string): Alternatives {
  if (!map.statements.some(node => node.id === target && node.kind === 'claim')) {
    throw new Error('Choose an existing claim to explore alternatives.')
  }
  const { statuses } = evaluate(map)
  const current = statuses.get(target) as ClaimStatus
  const upstream = traceIds(map, target, 'upstream')
  const premises = map.statements.filter((n): n is Premise => n.kind === 'premise' && upstream.has(n.id))
  const relevant = premises.map(p => p.id)
  const { index, cost, trial } = compileTrials(map, upstream, statuses)
  const slots = relevant.map(id => index.get(id)!)
  const outcomes: Alternatives['outcomes'] = {}
  let tested = 0
  let depth = 0
  const choices: number[] = []

  function search(start: number, remaining: number) {
    if (remaining) {
      for (let i = start; i <= premises.length - remaining; i++) {
        choices.push(i)
        search(i + 1, remaining - 1)
        choices.pop()
      }
      return
    }
    const status = trial(choices.map(i => slots[i]))
    tested++
    if (status === current) return
    const examples = outcomes[status] ??= []
    if (examples.length >= 5 || (examples.length && examples[0].length < choices.length)) return
    examples.push(choices.map(i => ({
      id: premises[i].id,
      decision: premises[i].decision === 'accepted' ? 'rejected' : 'accepted',
    })))
  }

  let count = 1
  for (let size = 1; size <= Math.min(3, premises.length); size++) {
    count = count * (premises.length - size + 1) / size // n choose size
    if ((tested + count) * cost > 8_000_000) break
    search(0, size)
    depth = size
  }
  return { current, relevant, tested, depth, exhaustive: depth === premises.length, outcomes }
}
