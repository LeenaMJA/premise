import assert from 'node:assert/strict'
import test from 'node:test'
import { allExamples as examples } from '../src/examples.ts'
import { routes } from '../src/geometry.ts'
import { CARD_H, CARD_W } from '../src/layout.ts'
import { evaluate, validateMap } from '../src/model.ts'
import { applySnapshot } from '../src/scenarios.ts'

const expected = new Map([
  ['appeals', ['supported','supported','contested']],
  ['archive', ['contested','supported','opposed']],
  ['housing', ['contested','supported','opposed']],
  ['shuttle', ['supported', 'supported', 'contested']],
  ['garden', ['contested', 'supported', 'opposed']],
  ['workweek', ['supported', 'contested', 'unsupported']],
])

for (const { id, map, scenarios } of examples) {
  test(`${id} presets cover every premise and give the intended outcomes`, () => {
    assert.deepEqual(validateMap(map), map)
    const premises = map.statements.filter(s => s.kind === 'premise')
    const baseline = Object.fromEntries(premises.map(p => [p.id, p.decision]))
    const conclusion = map.statements.at(-1)!
    assert.equal(conclusion.kind, 'claim')
    assert.deepEqual(scenarios[0].decisions, baseline)
    assert.equal(new Set(scenarios.map(s => s.id)).size, scenarios.length)
    const outcomes = scenarios.map(scenario => {
      assert.deepEqual(Object.keys(scenario.decisions).sort(), Object.keys(baseline).sort())
      const { statuses } = evaluate(validateMap(applySnapshot(map, scenario)))
      for (const p of premises) assert.equal(statuses.get(p.id), scenario.decisions[p.id])
      return statuses.get(conclusion.id)
    })
    assert.deepEqual(outcomes, expected.get(id))
  })

  test(`${id} cards and argument badges have space and flow left to right`, () => {
    const points = new Map(map.statements.map(s => [s.id, s.position]))
    const paths = routes(map, points)
    const boxes = Array.from(points.values(), p => ({ ...p, w: CARD_W, h: CARD_H }))
    for (const { junction, start, end } of paths.values()) {
      for (const source of start) assert.ok(source.x < junction.x && junction.x < end.x)
      boxes.push({ x: junction.x - 31, y: junction.y - 30, w: 62, h: 46 })
    }
    for (const [i, a] of boxes.entries()) {
      for (const b of boxes.slice(i + 1)) {
        assert.ok(a.x + a.w < b.x || b.x + b.w < a.x || a.y + a.h < b.y || b.y + b.h < a.y)
      }
    }
  })
}

test('garden volunteers affect two branches and an objection can itself be contested', () => {
  const { map, scenarios } = examples.find(e => e.id === 'garden')!
  const initial = evaluate(map)
  assert.equal(initial.statuses.get('coverage'), 'contested')
  assert.equal(initial.statuses.get('water'), 'unsupported')
  assert.equal(initial.active.has('displacement'), true)

  const summer = evaluate(applySnapshot(map, scenarios[1]))
  assert.equal(summer.statuses.get('loss'), 'contested')
  assert.equal(summer.active.has('displacement'), false)
  assert.equal(summer.active.has('upkeep'), true)

  const withdrawal = evaluate(applySnapshot(map, scenarios[2]))
  assert.equal(withdrawal.active.has('school'), false)
  assert.equal(withdrawal.active.has('faculty'), false)
  assert.equal(withdrawal.active.has('members'), true)
})
