import { evaluate, LIMITS, type ArgumentMap, type Point, type Statement } from './model.ts'

export const CARD_W = 232
export const CARD_H = 144
export const GAP_X = 148
export const GAP_Y = 48

const column = CARD_W + GAP_X
const row = CARD_H + GAP_Y

/** Lay out a validated map. Positions never influence the ordering. */
export function arrange(map: ArgumentMap): ArgumentMap {
  const inputs = new Map<string, string[]>()
  for (const arg of map.arguments) {
    if (!inputs.has(arg.target)) inputs.set(arg.target, [])
    inputs.get(arg.target)!.push(...arg.inputs)
  }

  // Work backwards from the conclusions. The longest path to any sink
  // places shared inputs to the left of every claim that depends on them.
  const depth = new Map<string, number>()
  for (const id of [...evaluate(map).statuses.keys()].reverse()) {
    const sources = inputs.get(id)
    if (!sources) continue
    const distance = depth.get(id) ?? 0
    depth.set(id, distance)
    for (const source of sources) {
      depth.set(source, Math.max(distance + 1, depth.get(source) ?? 0))
    }
  }

  // Keep inputs with the same target together, in argument order.
  const last = Math.max(0, ...depth.values())
  const layers = Array.from({ length: last + 1 }, () => new Set<string>())
  for (const { id } of map.statements) {
    if (depth.get(id) === 0) layers[0].add(id)
  }
  for (let i = 0; i < last; i++) {
    for (const target of layers[i]) {
      for (const source of inputs.get(target) ?? []) {
        if (depth.get(source) === i + 1) layers[i + 1].add(source)
      }
    }
  }

  const positions = new Map<string, Point>()
  const height = Math.max(...layers.map(layer => layer.size)) * row
  const left = Math.min(0, LIMITS.coordinate - last * column)
  layers.forEach((layer, i) => {
    const x = left + (last - i) * column
    let index = 0
    for (const id of layer) {
      const y = Math.round((index++ + 0.5) * height / layer.size - row / 2)
      positions.set(id, { x, y })
    }
  })

  // Pack unconnected notes underneath, including the case of an edgeless map.
  const isolated = map.statements.filter(s => !depth.has(s.id))
  const width = Math.ceil(Math.sqrt(isolated.length * row / column))
  isolated.forEach(({ id }, i) => {
    positions.set(id, { x: i % width * column, y: height + Math.floor(i / width) * row })
  })
  return {
    ...map,
    statements: map.statements.map(s => ({ ...s, position: positions.get(s.id)! })),
  }
}

/** Find a gap near similar nodes without disturbing any manually placed cards. */
export function newPosition(map: ArgumentMap, kind: Statement['kind']): Point {
  if (!map.statements.length) return { x: 0, y: 0 }
  const points = map.statements.map(s => s.position)
  const same = map.statements.filter(s => s.kind === kind)
  const edge = kind === 'premise' ? Math.min : Math.max
  const preferred = same.length
    ? edge(...same.map(s => s.position.x))
    : edge(...points.map(p => p.x)) + (kind === 'premise' ? -column : column)
  const x = Math.max(-LIMITS.coordinate, Math.min(preferred, LIMITS.coordinate))
  const occupied = points.filter(p => Math.abs(p.x - x) < CARD_W + GAP_Y)
    .map(p => p.y).sort((a, b) => a - b)
  if (!occupied.length) {
    const ys = points.map(p => p.y)
    return { x, y: Math.round((Math.min(...ys) + Math.max(...ys)) / 2) }
  }

  let y = occupied[0] + row
  for (const top of occupied) {
    if (top - y >= row) break
    y = top + row
  }
  // At most 150 cards can occupy a column, so there is always room at one
  // end if no internal gap was found within the allowed coordinate range.
  return { x, y: y <= LIMITS.coordinate ? y : occupied[0] - row }
}
