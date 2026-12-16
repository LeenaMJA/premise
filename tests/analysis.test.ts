import assert from 'node:assert/strict'
import test from 'node:test'
import { alternatives, applyFlips, traceIds, type Flip } from '../src/analysis.ts'
import { demo } from '../src/demo.ts'
import { evaluate, validateMap, type Argument, type ArgumentMap, type Claim, type Decision, type Premise } from '../src/model.ts'

const position = { x: 0, y: 0 }
const claim = (id: string): Claim => ({ id, text: id, kind: 'claim', position })
const premise = (id: string, decision: Decision = 'accepted'): Premise =>
  ({ id, text: id, kind: 'premise', decision, position })
const rule = (id: string, inputs: string[], target: string, kind: Argument['kind'] = 'support'): Argument =>
  ({ id, label: id, inputs, target, kind })
const accept = (id: string): Flip => ({ id, decision: 'accepted' })
const reject = (id: string): Flip => ({ id, decision: 'rejected' })

// The same input controls two lines. One objection targets both an intermediate
// and a final claim. A disconnected premise must never appear in the search.
const shared: ArgumentMap = {
  version: 1, title: 'Shared inputs',
  statements: [
    claim('end'), claim('x'), claim('y'),
    premise('p'), premise('q', 'undecided'), premise('other'), premise('r'),
  ],
  arguments: [
    rule('a', ['x'], 'end'), rule('b', ['y'], 'end'), rule('c', ['q'], 'end', 'objection'),
    rule('d', ['p'], 'x'), rule('e', ['q'], 'x', 'objection'), rule('f', ['p', 'r'], 'y'),
  ],
}

test('statement traces honor direction, include blocked arguments and exclude siblings', () => {
  assert.deepEqual(traceIds(shared, 'x', 'upstream'), new Set(['x', 'd', 'e', 'p', 'q']))
  assert.deepEqual(traceIds(shared, 'x', 'downstream'), new Set(['x', 'a', 'end']))
  assert.deepEqual(traceIds(shared, 'x', 'both'), new Set(['x', 'd', 'e', 'p', 'q', 'a', 'end']))
  assert.deepEqual(traceIds(shared, 'other', 'both'), new Set(['other']))
  assert.deepEqual(traceIds(shared, 'p', 'downstream'),
    new Set(['p', 'd', 'x', 'a', 'f', 'y', 'b', 'end']))
})

test('a trace can start at a joint argument or objection', () => {
  assert.deepEqual(traceIds(shared, 'f', 'upstream'), new Set(['f', 'p', 'r']))
  assert.deepEqual(traceIds(shared, 'f', 'downstream'), new Set(['f', 'y', 'b', 'end']))
  assert.deepEqual(traceIds(shared, 'e', 'both'), new Set(['e', 'q', 'x', 'a', 'end']))
})

test('applying decisions updates only matching premises without mutating the original', () => {
  const before = structuredClone(shared)
  const after = applyFlips(shared, [reject('p'), reject('end'), accept('deleted'), accept('q')])
  assert.deepEqual(before, shared)
  assert.equal(after.arguments, shared.arguments)
  assert.equal(after.statements[0], shared.statements[0])
  assert.equal(after.statements.length, shared.statements.length)
  assert.equal(evaluate(after).statuses.get('end'), 'opposed')
})

test('shortest alternatives include shared dependencies and contested inputs, excluding unrelated premises', () => {
  const result = alternatives(shared, 'end')
  assert.deepEqual(result, {
    current: 'supported', relevant: ['p', 'q', 'r'], tested: 7, depth: 3, exhaustive: true,
    outcomes: {
      unsupported: [[reject('p')]],
      contested: [[accept('q')]],
      opposed: [[reject('p'), accept('q')], [accept('q'), reject('r')]],
    },
  })
})

test('the shuttle example requires cutting both support lines before only the objection remains', () => {
  const result = alternatives(demo, 'later')
  assert.deepEqual(result.outcomes.contested, [[accept('budget')]])
  assert.deepEqual(result.outcomes.unsupported, [
    [reject('labs'), reject('trial')], [reject('last'), reject('trial')],
  ])
  assert.deepEqual(result.outcomes.opposed, [
    [reject('labs'), reject('trial'), accept('budget')],
    [reject('last'), reject('trial'), accept('budget')],
  ])
  assert.equal(result.outcomes.supported, undefined)
  assert.equal(result.tested, 14)
  assert.equal(result.exhaustive, false)
})

test('indexed trials agree with direct model evaluation for all 27 initial decision assignments', () => {
  const ids = ['p', 'q', 'r']
  const choices: Decision[] = ['accepted', 'undecided', 'rejected']
  for (const p of choices) for (const q of choices) for (const r of choices) {
    const initial = ids.map((id, i) => ({ id, decision: [p, q, r][i] }))
    const map = applyFlips(shared, initial)
    const current = evaluate(map).statuses.get('end')
    const expected: Record<string, Flip[][]> = {}
    for (const mask of [1, 2, 4, 3, 5, 6, 7]) {
      const flips = initial.filter((_, i) => mask & (1 << i))
        .map(({ id, decision }) => decision === 'accepted' ? reject(id) : accept(id))
      const status = evaluate(applyFlips(map, flips)).statuses.get('end')!
      if (status === current) continue
      const best = expected[status] ??= []
      if (!best.length || flips.length === best[0].length) best.push(flips)
    }
    assert.deepEqual(alternatives(map, 'end').outcomes, expected)
  }
})

test('an isolated claim has no trials and a premise cannot be a target', () => {
  const isolated = { ...shared, arguments: [] }
  assert.deepEqual(alternatives(isolated, 'end'), {
    current: 'unsupported', relevant: [], tested: 0, depth: 0, exhaustive: true, outcomes: {},
  })
  assert.throws(() => alternatives(shared, 'p'), /claim/)
})

test('only the first five equally short examples are shown in statement order', () => {
  const inputs = ['f', 'e', 'd', 'c', 'b', 'a']
  const map = { ...shared, statements: [claim('end'), ...inputs.map(id => premise(id))],
    arguments: [rule('joint', inputs, 'end')] }
  const result = alternatives(map, 'end')
  assert.deepEqual(result.outcomes.unsupported, inputs.slice(0, 5).map(id => [reject(id)]))
  assert.equal(result.depth, 3)
  assert.equal(result.tested, 6 + 15 + 20)
  assert.equal(result.exhaustive, false)
})

test('a dense 150-node map checks all singles and no partial layer of pairs', () => {
  const nodes = Array.from({ length: 149 }, (_, i) => premise('p' + i))
  const inputs = nodes.map(n => n.id)
  const rules: Argument[] = []
  for (let i = 0; rules.length < 300; i++) {
    for (let j = i + 1; j < inputs.length && rules.length < 300; j++) {
      rules.push(rule('a' + rules.length, inputs.filter((_, k) => i !== k && j !== k), 'end'))
    }
  }
  const map = validateMap({ ...shared, statements: [...nodes, claim('end')], arguments: rules })
  const result = alternatives(map, 'end')
  assert.equal(result.depth, 1)
  assert.equal(result.tested, inputs.length)
  assert.equal(result.exhaustive, false)
  assert.deepEqual(result.outcomes, {})
})
