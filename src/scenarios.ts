import type { ArgumentMap, Decision } from './model.ts'

export type Scenario = {
  id: string
  name: string
  decisions: Record<string, Decision>
}

export const SCENARIO_NAME_LIMIT = 80
export const SCENARIO_LIMIT = 50

// A scenario stores the assumptions only. Every preview uses the current graph.
export function captureScenario(map: ArgumentMap, name: string): Scenario {
  const premises = map.statements.filter(node => node.kind === 'premise')
  return {
    id: crypto.randomUUID(),
    name: name.trim(),
    decisions: Object.fromEntries(premises.map(p => [p.id, p.decision])),
  }
}

export function applySnapshot(map: ArgumentMap, scenario: Scenario): ArgumentMap {
  const { decisions } = scenario
  const statements = map.statements.map(node => {
    // A valid ID such as "constructor" can also be an inherited property.
    if (node.kind !== 'premise' || !Object.hasOwn(decisions, node.id)) return node
    const decision = decisions[node.id]
    if (decision !== 'accepted' && decision !== 'rejected' && decision !== 'undecided') return node
    return decision === node.decision ? node : { ...node, decision }
  })
  return { ...map, statements }
}
