import { createContext, useContext } from 'react'
import { evaluate } from './model.ts'
import type { ArgumentMap, Statement, Argument, Point, Decision } from './model.ts'
import type { Impact } from './changes.ts'
import type { Scenario } from './scenarios.ts'
import type { Project } from './library.ts'
import type { Flip } from './analysis.ts'

export function inspect(map: ArgumentMap) {
  const byId = new Map(map.statements.map(node => [node.id, node]))
  const argumentsById = new Map(map.arguments.map(arg => [arg.id, arg]))
  const counts = { premise: 0, claim: 0 }
  const numbers = new Map<string, number>()
  map.statements.forEach(node => numbers.set(node.id, ++counts[node.kind]))
  map.arguments.forEach((arg, i) => numbers.set(arg.id, i + 1))
  return { map, byId, argumentsById, numbers, ...evaluate(map) }
}

export function withoutItem(map: ArgumentMap, id: string): ArgumentMap {
  // Removing just one joint prerequisite would silently weaken an argument.
  return {
    ...map,
    statements: map.statements.filter(s => s.id !== id),
    arguments: map.arguments.filter(a => a.id !== id && a.target !== id && !a.inputs.includes(id)),
  }
}

export type Modal =
  | { type: 'premise' | 'claim', node?: Statement }
  | { type: 'argument', arg?: Argument, target?: string, input?: string, kind?: Argument['kind'] }
  | { type: 'delete', id: string }
  | { type: 'import', project: Project }
  | { type: 'rename' | 'new' | 'guide' }

export type Trace = { before: ArgumentMap, impact: Impact, summary: string }
export type Panel = 'inspector' | 'changes' | 'test' | 'closed'
export type Editor = ReturnType<typeof inspect> & {
  scenarios: Scenario[]
  saveScenario: (s:Scenario)=>void
  removeScenario: (id:string)=>void
  applyScenario: (s:Scenario)=>void
  tryChanges: (name:string, flips:Flip[])=>void
  inspectOnMap: (id:string)=>void
  selected: string | undefined
  panel: Panel
  trace: Trace | null
  showPanel: (value: Panel) => void
  select: (id: string) => void
  open: (modal: Modal) => void
  decide: (id: string, decision: Decision) => void
  move: (id: string, position: Point) => void
  arrange: () => void
  focusRequest: { id?: string }
}
export const EditorContext = createContext<Editor | null>(null)
export function useEditor() {
  return useContext(EditorContext)!
}
