import assert from 'node:assert/strict'
import test from 'node:test'
import { featuredRooms, type Command, type Kind } from '../src/forum.ts'
import { execute, RoomError, type RoomStore } from '../server/rooms.ts'

class MemoryStore implements RoomStore {
  rows = new Map<string, {revision:number, body:string}>()
  async read(id: string) { return this.rows.get(id) ?? null }
  async write(id: string, expected: number, body: string) {
    if ((this.rows.get(id)?.revision ?? 0) !== expected) return false
    this.rows.set(id, {revision:expected + 1, body})
    return true
  }
}

const owner = 'owner-credential', guest = 'guest-credential'
const featured = featuredRooms[0]
const create = {action:'create', prompt:'Should cities fund free transport?'} as const
const read = (id:string) => ({action:'read', id} as const)
const position = (id:string, stance = 0) => ({action:'stance', id, name:'Pat', stance} as const)
function point(id:string, kind:Kind = 'point', ...parents:string[]): Extract<Command, {action:'post'}> {
  return { action:'post', id, name:'Sam', stance:1, kind, parents, text:'Keep access open.', postId:crypto.randomUUID() }
}
const fails = (status:number) => (err:unknown) => err instanceof RoomError && err.status === status

test('featured examples are readable without writes and never count as participants', async () => {
  const db = new MemoryStore()
  for (const room of featuredRooms) {
    const view = await execute(db, '', read(room.id))
    assert.deepEqual(view.posts, room.posts)
    assert.deepEqual(view.members, [])
    assert.equal(view.revision, 0)
    assert.equal(view.host, false)
  }
  assert.equal(db.rows.size, 0)
  const {id} = featured
  const reply = point(id, 'challenge', featured.posts[0].id)
  const result = await execute(db, guest, reply)
  assert.equal(result.posts.length, featured.posts.length + 1)
  assert.equal(result.members.length, 1)
  assert.equal(result.revision, 1)
  assert.equal(result.host, false)
  await assert.rejects(execute(db, guest, {action:'lock', id, locked:true}), fails(403))
  await assert.rejects(execute(db, guest, {action:'report', id, postId:featured.posts[0].id}), fails(404))
  await assert.rejects(execute(db, guest, read('missing')), fails(404))
  assert.equal(db.rows.size, 1)
})

test('two browsers see the same conversation with different permissions and no credential data', async () => {
  const db = new MemoryStore()
  const room = await execute(db, owner, create)
  const {id} = room
  assert.match(id, /^[0-9a-f]{32}$/)
  assert.deepEqual(room.posts, [])
  assert.equal(room.host, true)
  const first = point(id)
  const written = await execute(db, owner, first)
  const reply = point(id, 'question', first.postId)
  const result = await execute(db, guest, {...reply, text:'How would it work?', name:'Jo', stance:-1})
  assert.deepEqual(result.posts.map(p => p.mine), [false,true])
  assert.deepEqual(result.members.map(m => m.mine), [false,true])
  assert.equal(result.host, false)
  assert.equal(result.posts[0].author, written.members[0].author)
  assert.equal(result.posts[1].author, result.members[1].author)
  assert.notEqual(result.posts[0].author, result.posts[1].author)
  const own = await execute(db, owner, read(id))
  assert.deepEqual(own.posts.map(p => p.mine), [true,false])
  assert.deepEqual(own.posts[1].parents, [first.postId])
  assert.doesNotMatch(JSON.stringify([own, result]), /credential|reports|actor|owner/)
  const other = await execute(db, owner, create)
  const next = await execute(db, owner, position(other.id))
  assert.notEqual(next.members[0].author, own.members[0].author)
  assert.notEqual(other.id, id)
  await assert.rejects(execute(db, guest, point(other.id, 'agree', first.postId)), fails(409))
})

test('participants can move on the spectrum without rewriting an earlier stance or creating extra votes', async () => {
  const db = new MemoryStore()
  const {id} = await execute(db, owner, create)
  const initial = await execute(db, guest, position(id, -2))
  assert.equal(initial.posts.length, 0)
  assert.equal(initial.members[0].stance, -2)
  const posted = await execute(db, guest, point(id))
  assert.equal(posted.members[0].stance, 1)
  const current = await execute(db, guest, position(id, 2))
  assert.equal(current.members.length, 1)
  assert.equal(current.members[0].stance, 2)
  assert.equal(current.members[0].author, initial.members[0].author)
  assert.equal(current.posts[0].stance, 1)
  assert.equal(current.posts[0].name, 'Pat')
  assert.deepEqual(await execute(db, guest, position(id, 2)), current)
})

test('connection arity is strict and a bridge can only connect two existing distinct points', async () => {
  const db = new MemoryStore()
  const {id} = await execute(db, owner, create)
  const a = point(id), b = point(id, 'agree', a.postId)
  await execute(db, owner, a)
  await execute(db, guest, b)
  for (const invalid of [
    point(id, 'point', a.postId),
    point(id, 'agree'),
    point(id, 'question', a.postId, b.postId),
    point(id, 'challenge'),
    point(id, 'bridge', a.postId),
    point(id, 'bridge', a.postId, a.postId),
  ]) await assert.rejects(execute(db, 'tester', invalid), fails(400))
  const loop = point(id, 'agree')
  loop.parents = [loop.postId]
  await assert.rejects(execute(db, 'tester', loop), fails(409))
  const bridge = point(id, 'bridge', a.postId, b.postId)
  const result = await execute(db, 'tester', bridge)
  assert.deepEqual(result.posts[2].parents, bridge.parents)
  assert.equal(result.revision, 4)
})

test('retries of a post are safe, collisions fail and a cooldown applies between distinct posts', async () => {
  const db = new MemoryStore()
  const {id} = await execute(db, owner, create)
  const a = point(id), b = point(id)
  const first = await execute(db, guest, a, 100)
  assert.deepEqual(await execute(db, guest, a, 100), first)
  await assert.rejects(execute(db, owner, a, 100), fails(409))
  await assert.rejects(execute(db, guest, {...a, text:'Changed.'}, 100), fails(409))
  await assert.rejects(execute(db, guest, b, 2099), fails(429))
  const second = await execute(db, guest, b, 2100)
  assert.equal(second.posts.length, 2)
  const moved = await execute(db, guest, position(id, -1))
  assert.deepEqual(await execute(db, guest, a, 9000), moved)
})

test('only hosts control the lock and only hosts or authors can remove a point, even while closed', async () => {
  const db = new MemoryStore()
  const {id} = await execute(db, owner, create)
  const a = point(id), b = point(id, 'challenge', a.postId)
  await execute(db, guest, a)
  await execute(db, 'other', b)
  const lock = {action:'lock', id, locked:true} as const
  const remove = {action:'remove', id, postId:a.postId} as const
  await assert.rejects(execute(db, guest, lock), fails(403))
  await assert.rejects(execute(db, 'other', remove), fails(403))
  const closed = await execute(db, owner, lock)
  assert.equal(closed.locked, true)
  await assert.rejects(execute(db, owner, point(id)), fails(423))
  await assert.rejects(execute(db, guest, position(id)), fails(423))
  assert.deepEqual(await execute(db, guest, a), await execute(db, guest, read(id)))
  const result = await execute(db, owner, remove)
  assert.equal(result.posts[0].removed, true)
  assert.equal(result.posts[0].text, '')
  assert.deepEqual(result.posts[1].parents, [a.postId])
  await execute(db, 'other', {...remove, postId:b.postId})
  assert.ok(!db.rows.get(id)!.body.includes(a.text))
  await execute(db, owner, {...lock, locked:false})
  await assert.rejects(execute(db, owner, point(id, 'question', a.postId)), fails(409))
  assert.equal((await execute(db, owner, point(id))).locked, false)
})

test('reports are private, hide immediately for the reporter and remove after three distinct reports', async () => {
  const db = new MemoryStore()
  const {id} = await execute(db, owner, create)
  const a = point(id)
  await execute(db, guest, a)
  const report = {action:'report', id, postId:a.postId} as const
  await assert.rejects(execute(db, guest, report), fails(400))
  const first = await execute(db, 'reporter-1', report)
  assert.equal(first.posts[0].removed, true)
  assert.equal(first.posts[0].author, '')
  assert.deepEqual(first, await execute(db, 'reporter-1', report))
  await assert.rejects(execute(db, 'reporter-1', point(id, 'agree', a.postId)), fails(409))
  await execute(db, 'reporter-2', report)
  const own = await execute(db, guest, read(id))
  assert.equal(own.posts[0].text, a.text)
  assert.doesNotMatch(JSON.stringify(own), /reporter|reports/)
  await execute(db, 'reporter-3', report)
  assert.equal((await execute(db, guest, read(id))).posts[0].removed, true)
  assert.ok(!db.rows.get(id)!.body.includes(a.text))
})

test('malformed commands cannot write or set server-controlled fields', async () => {
  const db = new MemoryStore()
  const {id} = featured
  const a = point(id)
  for (const invalid of [
    null, [], 'create', {}, {action:'other', id}, {action:'read', id:'../secret'},
    {...create, prompt:5}, {...create, prompt:'short'}, {...create, prompt:'x'.repeat(181)},
    {...a, mine:true}, {...a, author:'spoofed'}, {...a, postId:'not-a-uuid'},
    {...a, name:' '}, {...a, name:'x'.repeat(25)}, {...a, name:'a\nb'},
    {...a, text:'x'.repeat(601)}, {...a, text:'\u200B'}, {...a, text:'\u202Eabc'},
    {...a, parents:{}}, {...a, kind:'question', parents:[null]}, {...a, kind:'toString'},
    {...a, stance:null}, {...a, stance:'2'}, {...a, stance:1.5}, {...a, stance:-3}, {...a, stance:3},
    {action:'lock', id, locked:'false'}, {action:'report', id, postId:{}},
  ]) await assert.rejects(execute(db, guest, invalid as Command), fails(400))
  await assert.rejects(execute(db, '', a), fails(401))
  assert.equal(db.rows.size, 0)
})

test('compare-and-set retries preserve concurrent replies and recheck host locks', async () => {
  const db = new MemoryStore()
  const {id} = await execute(db, owner, create)
  const replies = Array.from({length:5}, () => point(id))
  await Promise.all(replies.map((post, i) => execute(db, 'guest-' + i, post)))
  const room = await execute(db, owner, read(id))
  assert.equal(room.members.length, 5)
  assert.equal(room.revision, 6)
  assert.deepEqual(new Set(room.posts.map(p => p.id)), new Set(replies.map(p => p.postId)))
  const [lock, delayed] = await Promise.allSettled([
    execute(db, owner, {action:'lock', id, locked:true}),
    execute(db, guest, point(id)),
  ])
  assert.equal(lock.status, 'fulfilled')
  assert.ok(delayed.status === 'rejected' && fails(423)(delayed.reason))
  assert.equal((await execute(db, owner, read(id))).revision, 7)
})

test('full rooms retain their graph and still allow existing participants to change stance and moderate', async () => {
  const db = new MemoryStore()
  const {id} = await execute(db, owner, create)
  for (let i = 0; i < 180; i++) await execute(db, 'person-' + i, point(id))
  await assert.rejects(execute(db, guest, point(id)), fails(409))
  for (let i = 180; i < 400; i++) await execute(db, 'person-' + i, position(id))
  await assert.rejects(execute(db, guest, position(id)), fails(409))
  const result = await execute(db, 'person-0', position(id, -2))
  assert.equal(result.members.length, 400)
  assert.equal(result.members[0].stance, -2)
  assert.equal(result.posts.length, 180)
  const moderated = await execute(db, owner, {action:'remove', id, postId:result.posts[0].id})
  assert.equal(moderated.posts[0].removed, true)
  assert.equal(moderated.posts.length, 180)
})
