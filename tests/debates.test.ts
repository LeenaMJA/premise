import assert from 'node:assert/strict'
import test from 'node:test'
import { debates } from '../src/debates.ts'
import { routes } from '../src/geometry.ts'
import { CARD_H, CARD_W } from '../src/layout.ts'
import { evaluate, validateMap } from '../src/model.ts'
import { applySnapshot } from '../src/scenarios.ts'

for (const { id, map, scenarios } of debates) {
  test(`${id} has two independent supports and two distinct objections in the opening case`, () => {
    assert.deepEqual(validateMap(map), map)
    assert.ok(map.statements.every(n => n.icon && n.note))
    const conclusion = map.statements.at(-1)!
    assert.equal(conclusion.kind, 'claim')
    const { active } = evaluate(map)
    const incoming = map.arguments.filter(a => a.target === conclusion.id && active.has(a.id))
    assert.equal(incoming.filter(a => a.kind === 'objection').length, 2)
    assert.equal(incoming.filter(a => a.kind === 'support').length, 2)
    const premises = map.statements.filter(n => n.kind === 'premise')
    const decisions = Object.fromEntries(premises.map(n => [n.id, n.decision]))
    assert.deepEqual(scenarios[0].decisions, decisions)
    const results = scenarios.map(scenario => {
      assert.deepEqual(Object.keys(scenario.decisions).sort(), Object.keys(decisions).sort())
      return evaluate(validateMap(applySnapshot(map, scenario))).statuses.get(conclusion.id)
    })
    assert.deepEqual(results, ['contested', 'supported', 'opposed'])
  })

  test(`${id} cards, badges and routes have clear space`, () => {
    const points = new Map(map.statements.map(n => [n.id, n.position]))
    const paths = routes(map, points)
    const boxes = map.statements.map(n => ({ id: n.id, ...n.position, w: CARD_W, h: CARD_H }))
    for (const [arg, { junction, start, end }] of paths) {
      for (const source of start) assert.ok(source.x < junction.x && junction.x < end.x)
      boxes.push({ id: arg, x: junction.x - 33, y: junction.y - 36, w: 66, h: 53 })
    }
    for (const [i, a] of boxes.entries()) {
      for (const b of boxes.slice(i + 1)) {
        assert.ok(a.x + a.w < b.x || b.x + b.w < a.x || a.y + a.h < b.y || b.y + b.h < a.y,
          `${a.id} overlaps ${b.id}`)
      }
    }
    // Check the actual cubic curves, including the long link over the housing
    // site. Exclude a route's own endpoints and its badge.
    for (const arg of map.arguments) {
      const others = boxes.filter(b => b.id !== arg.id && b.id !== arg.target && !arg.inputs.includes(b.id))
      for (const segment of paths.get(arg.id)!.path.split('M').slice(1)) {
        const [x0, y0, x1, y1, x2, y2, x3, y3] = segment.trim().split(/[ C,]+/).map(Number)
        for (let i = 0; i <= 100; i++) {
          const t = i / 100, u = 1 - t
          const x = u**3*x0 + 3*u*u*t*x1 + 3*u*t*t*x2 + t**3*x3
          const y = u**3*y0 + 3*u*u*t*y1 + 3*u*t*t*y2 + t**3*y3
          for (const b of others) {
            assert.ok(x < b.x || x > b.x + b.w || y < b.y || y > b.y + b.h, `${arg.id} crosses ${b.id}`)
          }
        }
      }
    }
  })
}

test('archive redaction blocks one line of support while the wish to be heard remains', () => {
  const { map, scenarios } = debates.find(d => d.id === 'archive')!
  const draft = applySnapshot(map, scenarios[1])
  const { statuses, active } = evaluate(draft)
  assert.equal(statuses.get('scrutiny'), 'contested')
  assert.equal(statuses.get('accountability'), 'unsupported')
  assert.equal(statuses.get('recognition'), 'unsupported')
  assert.equal(active.has('oversight'), false)
  assert.equal(active.has('care'), false)
  assert.equal(active.has('agency'), true)
  const refused = { ...scenarios[1], decisions: { ...scenarios[1].decisions, promise: 'accepted' as const } }
  assert.equal(evaluate(applySnapshot(draft, refused)).statuses.get('open'), 'contested')
})

test('housing affordability can survive a disputed vote but depends on lasting rent caps', () => {
  const { map, scenarios } = debates.find(d => d.id === 'housing')!
  const secured = evaluate(applySnapshot(map, scenarios[1]))
  assert.equal(secured.statuses.get('mandate'), 'contested')
  assert.equal(secured.active.has('democracy'), false)
  assert.equal(secured.active.has('future'), true)
  const temporary = evaluate(applySnapshot(map, scenarios[2]))
  assert.equal(temporary.statuses.get('affordability'), 'unsupported')
  assert.equal(temporary.active.has('future'), false)
  assert.equal(temporary.active.has('opportunity'), true)
})
