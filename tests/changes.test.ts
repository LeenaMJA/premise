import assert from 'node:assert/strict'
import test from 'node:test'
import { compareMaps } from '../src/changes.ts'
import { demo } from '../src/demo.ts'
import { validateMap } from '../src/model.ts'
import type { ArgumentMap, Decision, Premise, Claim } from '../src/model.ts'

const position = { x: 0, y: 0 }
const premise = (id: string, decision: Decision): Premise => ({ id, kind: 'premise', text: id, decision, position })
const claim = (id: string): Claim => ({ id, kind: 'claim', text: id, position })

function example(light: Decision = 'accepted', frost: Decision = 'undecided'): ArgumentMap {
  return {
    title: 'Planting a garden', version: 1,
    statements: [
      claim('plant'), claim('viable'), claim('outdoors'), claim('unrelated'),
      premise('sunshine', light), premise('water', 'accepted'), premise('greenhouse', 'accepted'),
      premise('frost', frost),
    ],
    arguments: [
      { id: 'a', kind: 'support', label: 'Garden bed', inputs: ['sunshine', 'water'], target: 'outdoors' },
      { id: 'b', kind: 'support', label: 'Outdoor option', inputs: ['outdoors'], target: 'viable' },
      { id: 'c', kind: 'support', label: 'Indoor option', inputs: ['greenhouse'], target: 'viable' },
      { id: 'd', kind: 'objection', label: 'Cold snap', inputs: ['frost'], target: 'viable' },
      { id: 'e', kind: 'support', label: 'Growing conditions', inputs: ['viable'], target: 'plant' },
    ],
  }
}

test('the shuttle demo names the reason that fails and the independent one that remains', () => {
  const map = validateMap(demo)
  const labs = map.statements.find(node => node.id === 'labs')
  assert.ok(labs?.kind === 'premise')
  labs.decision = 'rejected'
  const { changes } = compareMaps(demo, map)
  assert.deepEqual(changes.map(c => [c.id, c.before, c.after]), [
    ['miss', 'supported', 'unsupported'],
    ['later', 'supported', 'supported'],
  ])
  assert.match(changes[0].explanation, /Schedule mismatch.*rejected/)
  assert.match(changes[1].explanation, /Access after labs.*inactive.*Rider demand.*still supports/)
})

test('a blocked joint argument is traced through a claim with independent support', () => {
  const impact = compareMaps(example(), example('rejected'))
  assert.deepEqual([...impact.changedPremises], ['sunshine'])
  assert.deepEqual([...impact.changedArguments], ['a', 'b'])
  assert.deepEqual(impact.changes.map(c => [c.id, c.before, c.after]), [
    ['outdoors', 'supported', 'unsupported'],
    ['viable', 'supported', 'supported'],
    ['plant', 'supported', 'supported'],
  ])
  assert.match(impact.changes[0].explanation, /Garden bed.*inactive.*sunshine.*rejected/)
  assert.match(impact.changes[1].explanation, /Outdoor option.*unsupported.*Indoor option.*still supports/)
  assert.match(impact.changes[2].explanation, /viable.*supported/)
  const restored = compareMaps(example('rejected'), example())
  assert.match(restored.changes[0].explanation, /Garden bed.*now supports.*both requirements/)
})

test('a newly active objection leaves support in place and stops the next step', () => {
  const { changes } = compareMaps(example(), example('accepted', 'accepted'))
  assert.deepEqual(changes.map(c => [c.id, c.after]), [['viable', 'contested'], ['plant', 'unsupported']])
  assert.match(changes[0].explanation, /Cold snap.*objects.*Outdoor option.*Indoor option.*still support/)
  assert.match(changes[1].explanation, /inactive.*viable.*contested/)
})

test('an undecided input can change the reason an argument is blocked without changing its result', () => {
  const impact = compareMaps(example('rejected'), example('undecided'))
  assert.deepEqual([...impact.changedArguments], ['a'])
  assert.ok(impact.changes.every(c => c.before === c.after))
  assert.match(impact.changes[0].explanation, /still inactive.*undecided/)
})

test('retargeting, reversing polarity, removing and adding arguments all affect the right claims', () => {
  const edited = example()
  edited.arguments[2].target = 'unrelated'
  edited.arguments[1].kind = 'objection'
  const impact = compareMaps(example(), edited)
  assert.deepEqual(impact.changedArguments, new Set(['b', 'c', 'e']))
  assert.match(impact.changes.find(c => c.id === 'viable')!.explanation, /targets another claim.*objects/)
  assert.equal(impact.changes.find(c => c.id === 'unrelated')!.after, 'supported')

  const removed = example()
  removed.arguments.shift()
  assert.match(compareMaps(example(), removed).changes[0].explanation, /Garden bed.*removed/)
  assert.match(compareMaps(removed, example()).changes[0].explanation, /Garden bed.*supports/)
})

test('moving, renaming or reordering does not imply changes in support', () => {
  const edited = example()
  edited.title = 'New title'
  edited.statements[0].position = { x: 9, y: 10 }
  edited.statements[1].text = 'New text'
  edited.arguments[0].label = 'New label'
  edited.arguments[0].inputs.reverse()
  edited.arguments.reverse()
  edited.statements.reverse()
  assert.deepEqual(compareMaps(example(), edited), {
    changes: [], changedArguments: new Set(), changedPremises: new Set(),
  })
})
