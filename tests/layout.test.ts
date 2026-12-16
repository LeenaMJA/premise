import assert from 'node:assert/strict'
import test from 'node:test'
import { arrange, CARD_H, CARD_W, GAP_X, GAP_Y, newPosition } from '../src/layout.ts'
import { LIMITS, validateMap, type ArgumentMap, type Point, type Statement } from '../src/model.ts'

function claim(id: string, x = 0, y = 0): Statement {
  return { kind: 'claim', id, text: id, position: { x, y } }
}

function graph(statements: Statement[], edges: [string[], string][] = []): ArgumentMap {
  return {
    title: 'Layout', version: 1, statements,
    arguments: edges.map(([inputs, target], i) => ({
      inputs, target, kind: 'support', id: 'a' + i, label: 'Argument ' + i,
    })),
  }
}

function assertRoom(a: Point, b: Point) {
  assert.ok(Math.abs(a.x - b.x) >= CARD_W || Math.abs(a.y - b.y) >= CARD_H)
}

function assertLayout(map: ArgumentMap) {
  validateMap(map)
  const points = new Map(map.statements.map(s => [s.id, s.position]))
  for (const [i, s] of map.statements.entries()) {
    for (const other of map.statements.slice(i + 1)) assertRoom(s.position, other.position)
  }
  for (const arg of map.arguments) {
    for (const input of arg.inputs) {
      assert.ok(points.get(arg.target)!.x - points.get(input)!.x >= CARD_W + GAP_X)
    }
  }
}

test('layout groups joint inputs, aligns sinks, and preserves graph data and order', () => {
  const map = graph(
    ['out', 'x', 'y', 'z', 'mid', 'solo', 'end'].map(id => claim(id, 50, 20)),
    [[['x', 'z'], 'mid'], [['y'], 'end'], [['mid'], 'out'], [['x'], 'out']],
  )
  const copy = structuredClone(map)
  const arranged = arrange(map)
  assert.deepEqual(map, copy)
  assert.deepEqual(arrange(arranged), arranged)
  assertLayout(arranged)
  const [out, x, y, z, mid, , end] = arranged.statements.map(s => s.position)
  assert.equal(out.x, end.x)
  assert.equal(mid.y, out.y)
  assert.equal(y.y, end.y)
  assert.equal(z.y - x.y, CARD_H + GAP_Y)
  assert.deepEqual(arranged.arguments, map.arguments)
  assert.deepEqual(arranged.statements.map(s => s.id), map.statements.map(s => s.id))
})

test('empty, disconnected, maximum-depth and maximum-width graphs fit the schema', () => {
  const cards = Array.from({ length: LIMITS.statements }, (_, i) => claim(String(i)))
  const rest = cards.slice(1)
  assertLayout(arrange(graph([])))
  assertLayout(arrange(graph(cards)))
  assertLayout(arrange(graph(cards, rest.map((s, i) => [[String(i)], s.id]))))
  assertLayout(arrange(graph(cards, [[rest.map(s => s.id), '0']])))
})

test('new positions use gaps, respect manual placement and stay within coordinate bounds', () => {
  assert.deepEqual(newPosition(graph([]), 'premise'), { x: 0, y: 0 })
  const step = CARD_H + GAP_Y
  const map = graph([claim('a', 160, 0), claim('b', 150, 2 * step)])
  assert.deepEqual(newPosition(map, 'claim'), { x: 160, y: step })
  assert.deepEqual(newPosition(map, 'premise'), { x: 150 - CARD_W - GAP_X, y: step })
  const edge = LIMITS.coordinate
  const crowded = graph([claim('a', -edge, edge), claim('b', -edge + 5, edge - step)])
  for (const kind of ['premise', 'claim'] as const) {
    const point = newPosition(crowded, kind)
    assert.ok(Math.abs(point.x) <= edge && Math.abs(point.y) <= edge)
    for (const s of crowded.statements) assertRoom(point, s.position)
  }
})
