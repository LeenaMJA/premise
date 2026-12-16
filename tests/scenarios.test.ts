import assert from 'node:assert/strict'
import test from 'node:test'
import { compareMaps } from '../src/changes.ts'
import { demo } from '../src/demo.ts'
import { evaluate, validateMap, type Decision } from '../src/model.ts'
import { applySnapshot, captureScenario } from '../src/scenarios.ts'

test('capturing a scenario stores independent premise decisions without derived results', () => {
  const scenario = captureScenario(demo, '  Late labs  ')
  assert.equal(scenario.name, 'Late labs')
  assert.notEqual(scenario.id, captureScenario(demo, scenario.name).id)
  assert.deepEqual(scenario.decisions, {
    labs: 'accepted', last: 'accepted', trial: 'accepted', budget: 'undecided',
  })
  const saved = JSON.parse(JSON.stringify(scenario))
  assert.deepEqual(applySnapshot(demo, saved), demo)
})

test('multiple edits are evaluated together while the current map remains unchanged', () => {
  const scenario = captureScenario(demo, 'Early labs, high cost')
  scenario.decisions.labs = 'rejected'
  scenario.decisions.budget = 'accepted'
  const preview = applySnapshot(demo, scenario)
  const impact = compareMaps(demo, preview)
  assert.deepEqual(impact.changedPremises, new Set(['labs', 'budget']))
  assert.deepEqual(impact.changes.map(c => [c.id, c.before, c.after]), [
    ['miss', 'supported', 'unsupported'], ['later', 'supported', 'contested'],
  ])
  assert.equal(evaluate(demo).statuses.get('later'), 'supported')
  assert.deepEqual(applySnapshot(preview, captureScenario(demo, 'Original')), demo)
})

test('saved decisions follow stable premise IDs across graph edits and skip deleted premises', () => {
  const scenario = captureScenario(demo, 'Alternatives')
  scenario.decisions.labs = 'undecided'
  const updated = validateMap({
    ...demo, title: 'Revised map',
    statements: [
      { id: 'constructor', kind: 'premise', text: 'A new requirement', decision: 'accepted', position: { x: 0, y: 0 } },
      { id: 'labs', kind: 'premise', text: 'Edited premise', decision: 'accepted', position: { x: 5, y: 0 } },
      { id: 'last', kind: 'claim', text: 'A new claim', position: { x: 10, y: 0 } },
    ],
    arguments: [{ id: 'a', label: 'Both required', inputs: ['labs', 'constructor'], target: 'last', kind: 'support' }],
  })
  const preview = validateMap(applySnapshot(updated, scenario))
  assert.deepEqual([...evaluate(preview).statuses], [
    ['constructor', 'accepted'], ['labs', 'undecided'], ['last', 'unsupported'],
  ])
  assert.equal(preview.title, updated.title)
  assert.equal(preview.statements[1].text, 'Edited premise')
  assert.deepEqual(preview.arguments, updated.arguments)
})

test('an unknown decision cannot overwrite a valid one', () => {
  const scenario = captureScenario(demo, 'Bad decision')
  scenario.decisions.labs = 'bogus' as Decision
  assert.deepEqual(applySnapshot(demo, scenario), demo)
})
