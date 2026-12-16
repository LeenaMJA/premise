import assert from 'node:assert/strict'
import test from 'node:test'
import { compareMaps } from '../src/changes.ts'
import { demo } from '../src/demo.ts'
import { examples } from '../src/examples.ts'
import { iconNames } from '../src/iconNames.ts'
import { importProject, portable, project } from '../src/library.ts'
import { evaluate, validateMap } from '../src/model.ts'
import { applySnapshot } from '../src/scenarios.ts'

test('automatic icons require no change to older maps', () => {
  assert.deepEqual(validateMap(demo), demo)
  assert.deepEqual(importProject(JSON.stringify(demo)).map, demo)
  assert.ok(demo.statements.every(node => !('icon' in node)))
})

test('each custom icon round-trips through both map and project JSON', () => {
  assert.equal(new Set(iconNames).size, 20)
  for (const icon of iconNames) {
    const map = structuredClone(demo)
    for (const node of map.statements) node.icon = icon
    assert.deepEqual(importProject(JSON.stringify(map)).map, map)
    const file = portable(project(map, examples[0].scenarios))
    assert.deepEqual(portable(importProject(JSON.stringify(file))), file)
  }
})

test('an icon edit leaves active paths, statuses and the change trace alone', () => {
  const map = structuredClone(demo)
  map.statements[0].icon = 'star'
  assert.deepEqual(evaluate(map), evaluate(demo))
  assert.deepEqual(compareMaps(demo, map), compareMaps(demo, demo))
})

test('applying a saved scenario leaves the current icons in place', () => {
  const map = structuredClone(demo)
  map.statements[0].icon = 'heart'
  const applied = applySnapshot(map, examples[0].scenarios[1])
  assert.equal(applied.statements[0].icon, 'heart')
  assert.notDeepEqual(evaluate(applied), evaluate(map))
})

test('imports reject unknown icons, non-text icons and icons on arguments', () => {
  for (const icon of ['bad', 'Star', 'https://example.org/image', '<svg>', '', 1, {}, null, ['bus']]) {
    const map = structuredClone(demo)
    Object.assign(map.statements[0], { icon })
    assert.throws(() => importProject(JSON.stringify(map)), /unknown icon/)
  }
  const map = structuredClone(demo)
  Object.assign(map.arguments[0], { icon: 'bus' })
  assert.throws(() => validateMap(map), /unexpected field/)
})
