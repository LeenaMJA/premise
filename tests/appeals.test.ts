import test from 'node:test'
import assert from 'node:assert/strict'
import { appeals } from '../src/appeals.ts'
import { evaluate, validateMap } from '../src/model.ts'
import { applySnapshot } from '../src/scenarios.ts'
import { compareMaps } from '../src/changes.ts'
import { readLibrary } from '../src/library.ts'

test('a fresh library opens the policy debate and its three scenarios',()=>{
  const library=readLibrary({getItem:()=>null})
  assert.deepEqual(library.projects[0].map,validateMap(appeals.map))
  assert.deepEqual(library.projects[0].scenarios,appeals.scenarios)
})

test('a perfect algorithm removes the remedy argument but leaves procedural dignity',()=>{
  const before=appeals.map
  const after=applySnapshot(before,appeals.scenarios[1])
  const changes=compareMaps(before,after).changes
  assert.deepEqual(changes.map(c=>[c.id,c.after]),[['remedy','unsupported'],['appeal','supported']])
  assert.match(changes[1].explanation,/Procedural dignity/)
})

test('the hearing can be contested while the other route survives a direct objection',()=>{
  const result=evaluate(applySnapshot(appeals.map,appeals.scenarios[2]))
  assert.equal(result.statuses.get('voice'),'contested')
  assert.equal(result.statuses.get('appeal'),'contested')
  assert.ok(result.active.has('accuracy') && result.active.has('delay') && !result.active.has('agency'))
})
