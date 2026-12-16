import test from 'node:test'
import assert from 'node:assert/strict'
import { demo } from '../src/demo.ts'
import { inspect, withoutItem } from '../src/editor.ts'
import { parseMap, validateMap } from '../src/model.ts'
import { fit, routes, rescale } from '../src/geometry.ts'
import { CARD_H, CARD_W } from '../src/layout.ts'

test('removing a joint input removes the whole argument without deleting its other inputs', () => {
  const next = inspect(validateMap(withoutItem(demo, 'labs')))
  assert.ok(!next.argumentsById.has('timing'))
  assert.ok(next.byId.has('last'))
  assert.equal(next.statuses.get('miss'), 'unsupported')
  assert.equal(next.statuses.get('later'), 'supported')
  assert.equal(demo.arguments.length, 5)
})

test('deleting an intermediate claim removes both incoming and outgoing dependencies', () => {
  const edited = withoutItem(demo, 'miss')
  const next = inspect(parseMap(JSON.stringify(edited)))
  assert.deepEqual([...next.argumentsById.keys()], ['ridership', 'usage', 'cost'])
  assert.deepEqual([...next.active], ['ridership', 'usage'])
})

test('the full shuttle debate behaves consistently across all 81 combinations of decisions', () => {
  const decisions = ['accepted', 'rejected', 'undecided'] as const
  for (const labs of decisions) for (const last of decisions)
    for (const trial of decisions) for (const budget of decisions) {
      const map = structuredClone(demo)
      const values = new Map([['labs', labs], ['last', last], ['trial', trial], ['budget', budget]])
      for (const n of map.statements) if (n.kind === 'premise') n.decision = values.get(n.id)!
      const { statuses, active } = inspect(map)
      const access = labs === 'accepted' && last === 'accepted'
      const demand = trial === 'accepted'
      assert.equal(active.has('access'), access)
      assert.equal(active.has('usage'), demand)
      const claims = budget === 'accepted' ? ['opposed', 'contested'] : ['unsupported', 'supported']
      assert.equal(statuses.get('later'), claims[Number(access || demand)])
    }
})

test('map fit shows every card and zoom keeps the cursor anchored', () => {
  const positions = demo.statements.map(n => n.position)
  const bounds = { w: 1024, h: 720 }
  const c = fit(positions, bounds)
  for (const p of positions) {
    assert.ok(c.x + p.x * c.zoom >= 0 && c.x + (p.x + CARD_W) * c.zoom <= bounds.w)
    assert.ok(c.y + p.y * c.zoom >= 0 && c.y + (p.y + CARD_H) * c.zoom <= bounds.h)
  }
  const anchor = { x: 520, y: 227 }
  const z = rescale(c, 1.2, anchor, 0.25)
  for (const key of ['x', 'y'] as const) {
    assert.ok(Math.abs((anchor[key] - c[key]) / c.zoom - (anchor[key] - z[key]) / z.zoom) < 1e-8)
  }
})

test('joint prerequisites converge at one junction and independent routes use distinct ports', () => {
  const lines = routes(demo, new Map(demo.statements.map(n => [n.id, n.position])))
  assert.equal(lines.size, demo.arguments.length)
  assert.equal(lines.get('timing')!.start.length, 2)
  const ends = ['access', 'usage', 'cost'].map(id => lines.get(id)!.end.y)
  assert.equal(new Set(ends).size, 3)
})
