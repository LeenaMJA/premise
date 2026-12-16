import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import test, { type TestContext } from 'node:test'
import { localDatabase } from '../server/local.ts'
import { execute, RoomError, type RoomStore } from '../server/rooms.ts'
import { repository } from '../server/worker.ts'
import type { Command } from '../src/forum.ts'

function setup(t:TestContext) {
  const db = new DatabaseSync(':memory:')
  t.after(() => db.close())
  return repository(localDatabase(db))
}

const id = 'appeals'
const read = {action:'read', id} as const
const stance = (stance:number, inspiredBy?:string) =>
  ({action:'stance', id, name:'Alex', stance, inspiredBy} as const)
const point = (stance:number, inspiredBy?:string): Extract<Command, {action:'post'}> => ({
  action:'post', id, postId:crypto.randomUUID(), name:'Alex', text:'Denials can delay rent payments.',
  kind:'point', parents:[], stance, inspiredBy,
})
const fails = (status:number) => (e:unknown) => e instanceof RoomError && e.status === status

test('a credited move references exactly one point, even with identical display names and text', async t => {
  const db = setup(t)
  const first = point(2), selected = point(2)
  await execute(db, 'speaker', first, 1000)
  await execute(db, 'speaker', selected, 3100)
  const initial = await execute(db, 'reader', stance(-1))
  const changed = await execute(db, 'reader', stance(1, selected.postId), 5000)
  assert.deepEqual(changed.moves, [{
    author:initial.members[1].author, from:-1, to:1, inspiredBy:selected.postId,
    created:5000, revision:initial.revision+1,
  }])
  const seen = await execute(db, 'observer', read)
  assert.deepEqual(seen.moves, changed.moves)
  assert.equal(seen.posts.find(p => p.id === seen.moves![0].inspiredBy)?.author, seen.members[0].author)
  assert.deepEqual(seen.posts.filter(p => !p.starter).map(p => p.parents), [[],[]])
  const next = await execute(db, 'reader', stance(0))
  assert.ok(!('inspiredBy' in next.moves![1]))
})

test('a reply never infers credit and an explicit choice can differ from the reply target', async t => {
  const db = setup(t)
  await execute(db, 'reader', stance(2))
  const early = {...point(-1), kind:'challenge' as const, parents:['a']}
  const result = await execute(db, 'reader', early, 10)
  assert.ok(!('inspiredBy' in result.moves![0]))
  const reply = {...point(1,'c'), kind:'agree' as const, parents:['a']}
  const room = await execute(db, 'reader', reply, 3000)
  assert.equal(room.moves![1].inspiredBy, 'c')
  assert.deepEqual(room.posts.at(-1)?.parents, ['a'])
  assert.ok(!('inspiredBy' in room.posts.at(-1)!))
})

test('invalid, self, cross-room, initial and unchanged credits cause no writes', async t => {
  const db = setup(t)
  const own = point(1)
  await assert.rejects(execute(db, 'reader', stance(-1,'a')), fails(409))
  await assert.rejects(execute(db, 'reader', point(-1,'a')), fails(409))
  const before = await execute(db, 'reader', own, 0)
  const otherRoom = await execute(db, 'author', {action:'create', prompt:'Should libraries charge late fees?'})
  const other = {...point(0), id:otherRoom.id}
  await execute(db, 'author', other)
  for (const bad of ['',null,42,{},['c'],'a b','a'.repeat(65)]) {
    for (const cmd of [point(-1),stance(-1)]) {
      await assert.rejects(execute(db, 'reader', {...cmd, inspiredBy:bad} as Command), fails(400))
    }
  }
  await assert.rejects(execute(db, 'reader', {...stance(2,'a'), sourceAuthor:'example-a'} as Command), fails(400))
  await assert.rejects(execute(db, 'reader', stance(-1, own.postId)), fails(400))
  await assert.rejects(execute(db, 'reader', stance(-1, other.postId)), fails(409))
  await assert.rejects(execute(db, 'reader', stance(1,'a')), fails(409))
  await assert.rejects(execute(db, 'reader', point(1,'a')), fails(409))
  assert.deepEqual(await execute(db, 'reader', read), before)
})

test('hiding a credited point removes just the reference for the reporter, then for everyone upon removal', async t => {
  const db = setup(t)
  const written = point(2)
  await execute(db, 'speaker', written)
  await execute(db, 'reader', stance(-1))
  await execute(db, 'reader', point(1, written.postId))
  const report = {action:'report', id, postId:written.postId} as const
  const hidden = await execute(db, 'reader', report)
  assert.equal(hidden.moves!.length, 1)
  assert.doesNotMatch(JSON.stringify(hidden), /inspiredBy/)
  await assert.rejects(execute(db, 'reader', stance(2, written.postId)), fails(409))
  const visible = await execute(db, 'observer', read)
  assert.equal(visible.moves![0].inspiredBy, written.postId)
  const removed = await execute(db, 'speaker', {...report, action:'remove'})
  assert.deepEqual(removed.moves, hidden.moves)
  assert.doesNotMatch(JSON.stringify(await execute(db, 'observer', read)), /inspiredBy/)
})

test('concurrent retries produce one credited post and move, with credit checked even after history expires', async t => {
  const db = setup(t)
  await execute(db, 'reader', stance(-1))
  const written = point(1, 'b')
  await Promise.all([execute(db, 'reader', written), execute(db, 'reader', written)])
  const once = await execute(db, 'reader', read)
  assert.equal(once.posts.filter(p => !p.starter).length, 1)
  assert.equal(once.moves!.length, 1)
  assert.equal(once.moves![0].inspiredBy, 'b')
  for (let i=0; i<41; i++) await execute(db, 'reader', stance(i%2))
  const latest = await execute(db, 'reader', read)
  assert.doesNotMatch(JSON.stringify(latest), /inspiredBy/)
  assert.deepEqual(await execute(db, 'reader', written), latest)
  await assert.rejects(execute(db, 'reader', {...written, inspiredBy:'a'}), fails(409))
  await assert.rejects(execute(db, 'reader', {...written, inspiredBy:undefined}), fails(409))
})

test('a concurrent removal invalidates the pending credit and its entire write', async t => {
  const db = setup(t)
  const written = point(-1)
  await execute(db, 'speaker', written)
  const before = await execute(db, 'reader', stance(1))
  const racing:RoomStore = {
    read:db.read,
    async write(key, revision, body) {
      await execute(db, 'speaker', {action:'remove', id, postId:written.postId})
      return db.write(key, revision, body)
    }
  }
  await assert.rejects(execute(racing, 'reader', point(-2, written.postId)), fails(409))
  const after = await execute(db, 'reader', read)
  assert.deepEqual(after.members, before.members)
  assert.deepEqual(after.moves, [])
  assert.equal(after.posts.length, before.posts.length)
  assert.equal(after.revision, before.revision+1)
})
