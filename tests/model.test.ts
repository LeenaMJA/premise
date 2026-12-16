import assert from 'node:assert/strict'
import test from 'node:test'
import { evaluate, isPassing, LIMITS, MAX_IMPORT_BYTES, parseMap, validateMap } from '../src/model.ts'
import type { Argument, ArgumentMap, Claim, Decision, Premise, Statement } from '../src/model.ts'

function premise(id: string, decision: Decision = 'accepted'): Premise {
  return { id, text: id, position: { x: 0, y: 0 }, kind: 'premise', decision }
}

function claim(id: string): Claim {
  return { id, text: id, position: { x: 1, y: 1 }, kind: 'claim' }
}

function line(id: string, inputs: string[], target: string, kind: Argument['kind'] = 'support'): Argument {
  return { id, label: id, inputs, target, kind }
}

function map(statements: Statement[], args: Argument[] = []): ArgumentMap {
  return { title: 'Example', version: 1, statements, arguments: args }
}

test('a joint argument requires every input to pass', () => {
  const evaluateJoint = (decision: Decision) => evaluate(map(
    [premise('a'), premise('b', decision), claim('c')],
    [line('joint', ['a', 'b'], 'c')],
  ))
  const yes = evaluateJoint('accepted')
  assert.equal(yes.statuses.get('c'), 'supported')
  assert.ok(yes.active.has('joint'))
  const no = evaluateJoint('rejected')
  assert.equal(no.statuses.get('c'), 'unsupported')
  assert.equal(no.active.size, 0)
})

test('an undecided premise activates neither a support nor an objection', () => {
  const result = evaluate(map([premise('p', 'undecided'), claim('c')], [
    line('pro', ['p'], 'c'),
    line('con', ['p'], 'c', 'objection'),
  ]))
  assert.equal(result.statuses.get('p'), 'undecided')
  assert.equal(result.statuses.get('c'), 'unsupported')
  assert.equal(result.active.size, 0)
})

test('independent support survives the loss of one route, even several claims downstream', () => {
  const run = (decision: Decision) => evaluate(map(
    [claim('end'), claim('shared'), claim('first'), premise('a', decision), premise('b')],
    [
      line('final', ['shared'], 'end'),
      line('route1', ['first'], 'shared'),
      line('route2', ['b'], 'shared'),
      line('start', ['a'], 'first'),
    ],
  ))
  assert.equal(run('accepted').active.size, 4)
  const after = run('rejected')
  assert.deepEqual(after.active, new Set(['route2', 'final']))
  assert.equal(after.statuses.get('first'), 'unsupported')
  assert.equal(after.statuses.get('shared'), 'supported')
  assert.equal(after.statuses.get('end'), 'supported')
  const ordered = [...after.statuses.keys()]
  assert.ok(ordered.indexOf('a') < ordered.indexOf('first'))
  assert.ok(ordered.indexOf('first') < ordered.indexOf('shared'))
  assert.ok(ordered.indexOf('shared') < ordered.indexOf('end'))
})

test('support and objection remain separate and only unopposed support passes onward', () => {
  for (const [support, objection, expected] of [
    ['accepted', 'accepted', 'contested'],
    ['accepted', 'rejected', 'supported'],
    ['rejected', 'accepted', 'opposed'],
    ['rejected', 'rejected', 'unsupported'],
  ] as const) {
    const result = evaluate(map(
      [claim('end'), claim('mid'), premise('p', support), premise('q', objection)],
      [line('pro', ['p'], 'mid'), line('con', ['q'], 'mid', 'objection'), line('next', ['mid'], 'end')],
    ))
    assert.equal(result.active.has('pro'), support === 'accepted')
    assert.equal(result.active.has('con'), objection === 'accepted')
    assert.equal(result.statuses.get('mid'), expected)
    assert.equal(isPassing(expected), expected === 'supported')
    assert.equal(result.statuses.get('end'), expected === 'supported' ? 'supported' : 'unsupported')
  }
})

test('JSON round-trips the model, including empty maps', () => {
  const graph = map([premise('a'), claim('b')], [line('arg', ['a'], 'b')])
  assert.deepEqual(parseMap(JSON.stringify(graph, null, 2)), graph)
  assert.deepEqual(parseMap(JSON.stringify(map([]))), map([]))
})

test('imports reject malformed JSON, unsupported schemas, forged statuses and oversize inputs', () => {
  assert.throws(() => parseMap('{'), /Invalid JSON/)
  assert.throws(() => parseMap('é'.repeat(MAX_IMPORT_BYTES / 2 + 1)), /16 MiB/)
  const base = map([])
  for (const invalid of [
    null, [], {}, { ...base, version: 2 }, { ...base, arguments: {} },
    { ...base, active: [] }, { ...base, title: ' ' }, { ...base, title: 'x'.repeat(LIMITS.title + 1) },
    { ...base, statements: Array(LIMITS.statements + 1).fill(null) },
    { ...base, arguments: Array(LIMITS.arguments + 1).fill(null) },
  ]) assert.throws(() => parseMap(JSON.stringify(invalid)))
})

test('imports reject invalid node fields, locations and IDs', () => {
  const node = premise('a')
  for (const invalid of [
    { ...node, decision: 'maybe' }, { ...node, kind: 'claim' }, { ...node, kind: 'input' },
    { ...node, text: ' ' }, { ...node, status: 'accepted' }, { ...node, id: 'bad id' },
    { ...node, position: { x: 0, y: LIMITS.coordinate + 1 } }, { ...node, position: { x: 0 } },
  ]) assert.throws(() => parseMap(JSON.stringify({ ...map([]), statements: [invalid] })))
  assert.throws(() => validateMap(map([{ ...node, position: { x: Infinity, y: 0 } }])), /number/)
  assert.throws(() => validateMap(map([node, claim('a')])), /Duplicate ID/)
})

test('imports reject invalid edges and duplicate lines regardless of label or input order', () => {
  const base = map([premise('a'), premise('b'), claim('c')])
  const arg = line('one', ['a', 'b'], 'c')
  for (const invalid of [
    { ...arg, inputs: [] }, { ...arg, inputs: ['a', 'a'] }, { ...arg, inputs: ['missing'] },
    { ...arg, id: 'a' }, { ...arg, label: '' }, { ...arg, kind: 'neutral' },
    { ...arg, target: 'missing' }, { ...arg, target: 'b' },
  ]) assert.throws(() => parseMap(JSON.stringify({ ...base, arguments: [invalid] })))
  const duplicate = line('two', ['b', 'a'], 'c')
  assert.throws(() => validateMap({ ...base, arguments: [arg, duplicate] }), /“two” duplicates “one”/)
})

test('direct cycles fail validation before a map can be saved', () => {
  const graph = map([claim('A')], [line('loop', ['A'], 'A')])
  assert.throws(() => validateMap(graph), /cycle.*“A” → “A”/)
})

test('a blocked objection cannot hide a cycle and errors trace it in arrow order', () => {
  const graph = map([claim('A'), claim('B'), claim('C'), premise('off', 'rejected')], [
    line('one', ['A'], 'B'),
    line('two', ['B'], 'C'),
    line('three', ['off', 'C'], 'A', 'objection'),
  ])
  const path = /cycle.*“A” → “B” → “C” → “A”/
  assert.throws(() => parseMap(JSON.stringify(graph)), path)
  assert.throws(() => evaluate(graph), path)
})
