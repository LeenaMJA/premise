import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import test, { type TestContext } from 'node:test'
import { localDatabase } from '../server/local.ts'
import { execute, RoomError } from '../server/rooms.ts'
import { repository } from '../server/worker.ts'
import type { Command } from '../src/forum.ts'

function setup(t:TestContext) {
  const db = new DatabaseSync(':memory:')
  t.after(() => db.close())
  return repository(localDatabase(db))
}

const actor = 'private-browser-digest'
const id = 'appeals'
const read = {action:'read', id} as const
const stance = (stance:number, name = 'Sam') => ({action:'stance', id, stance, name} as const)
const post = (stance:number): Extract<Command, {action:'post'}> => ({
  action:'post', id, stance, name:'Sam', postId:crypto.randomUUID(), kind:'point',
  text:'Only visible until removed.', parents:[],
})

test('only a changed position produces a move, whether saved directly or with a post', async t => {
  const db = setup(t)
  const initial = await execute(db, actor, post(-1), 100)
  const author = initial.members[0].author
  assert.deepEqual(initial.moves, [])
  const renamed = await execute(db, actor, stance(-1, 'Jo'), 200)
  assert.deepEqual(renamed.moves, [])
  const same = await execute(db, actor, post(-1), 2100)
  assert.deepEqual(same.moves, [])
  const first = await execute(db, actor, stance(0), 3000)
  const written = post(2)
  const second = await execute(db, actor, written, 4200)
  const third = await execute(db, actor, stance(1), 4300)
  assert.deepEqual(third.moves, [
    {author, from:-1, to:0, created:3000, revision:first.revision},
    {author, from:0, to:2, created:4200, revision:second.revision},
    {author, from:2, to:1, created:4300, revision:third.revision},
  ])
  assert.equal(third.posts.at(-1)?.stance, 2)
  assert.deepEqual(await execute(db, actor, written, 9000), third)
  assert.deepEqual(await execute(db, actor, stance(1), 9100), third)
  await assert.rejects(execute(db, actor, {...stance(2),moves:[]} as Command), RoomError)
  assert.deepEqual((await execute(db, 'observer', read)).moves, third.moves)
})

test('a racing update recomputes the starting position and revision exactly once', async t => {
  const db = setup(t)
  const initial = await execute(db, actor, stance(-2))
  const author = initial.members[0].author
  const written = post(1)
  await Promise.all([
    execute(db, actor, stance(0), 1200),
    execute(db, actor, written, 1200),
    execute(db, actor, written, 1200),
  ])
  const room = await execute(db, 'observer', read)
  assert.equal(room.revision, initial.revision + 2)
  assert.deepEqual(room.moves, [
    {author, from:-2, to:0, created:1200, revision:initial.revision + 1},
    {author, from:0, to:1, created:1200, revision:initial.revision + 2},
  ])
  assert.equal(room.members[0].stance, 1)
})

test('room history retains only the last 40 changes across all participants', async t => {
  const db = setup(t)
  const actors = [actor,'another-digest']
  for (const key of actors) await execute(db, key, stance(0))
  for (let i=0; i<44; i++) await execute(db, actors[i%2], stance(i%4<2 ? -1 : 1), 1000 + i)
  const room = await execute(db, 'observer', read)
  assert.equal(room.moves?.length, 40)
  room.moves?.forEach((move,i) => {
    assert.equal(move.author, room.members[i%2].author)
    assert.equal(move.revision, room.revision - 39 + i)
    assert.equal(move.created, 1004 + i)
  })
  const row = await db.read(id)
  assert.deepEqual(JSON.parse(row!.body).moves, room.moves)
})

test('a hidden post cannot be matched to a public move by its author or timestamp', async t => {
  const db = setup(t)
  const initial = await execute(db, actor, stance(-2))
  const written = post(2)
  const result = await execute(db, actor, written, 1800)
  const hidden = await execute(db, 'reporter-digest', {action:'report', id, postId:written.postId})
  assert.equal((await execute(db, actor, read)).posts.at(-1)?.created, 1800)
  const removed = await execute(db, actor, {action:'remove', id, postId:written.postId})
  for (const room of [hidden,removed]) {
    const placeholder = room.posts.at(-1)!
    assert.equal(placeholder.removed, true)
    assert.equal(placeholder.author, '')
    assert.equal(placeholder.created, 0)
    assert.equal(placeholder.text, '')
    assert.deepEqual(room.moves, [
      {author:initial.members[0].author, from:-2, to:2, created:1800, revision:result.revision},
    ])
    assert.doesNotMatch(JSON.stringify(room), /digest|actor|reports|Only visible until removed/)
    assert.ok(!JSON.stringify(room.moves).includes(written.postId))
  }
})

test('rooms saved without history start tracking changes from the current stance', async t => {
  const db = setup(t)
  const joined = await execute(db, actor, stance(2))
  const legacy = JSON.parse((await db.read(id))!.body)
  delete legacy.moves
  await db.write(id, joined.revision, JSON.stringify(legacy))
  const before = await execute(db, actor, read)
  assert.deepEqual(before.moves, [])
  const after = await execute(db, actor, stance(-1), 8000)
  assert.deepEqual(after.moves, [
    {author:joined.members[0].author, from:2, to:-1, created:8000, revision:before.revision+1},
  ])
})
