import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import test, { type TestContext } from 'node:test'
import { localDatabase } from '../server/local.ts'
import { execute, RoomError, type RoomStore } from '../server/rooms.ts'
import { repository } from '../server/worker.ts'
import { exampleRoom } from '../src/example-debate.ts'
import type { Command } from '../src/forum.ts'
import { connections } from '../src/influence.ts'

function setup(t:TestContext) {
  const db = new DatabaseSync(':memory:')
  t.after(() => db.close())
  return repository(localDatabase(db))
}

const id = 'appeals'
const read = {action:'read', id} as const
const reply = (target:string): Extract<Command,{action:'post'}> => ({
  action:'post', id, postId:crypto.randomUUID(), name:'Ari', stance:-1,
  text:'Reserve an emergency fund for appeals.', kind:'agree', parents:[target],
})

test('two participants can continue the full tour and credit a real answer to the final question', async t => {
  const store = setup(t)
  const first = await execute(store,'reader',read)
  assert.equal(first.posts.length,12)
  assert.deepEqual(first.posts,exampleRoom.posts)
  assert.ok(first.posts.every(p => !('revision' in p)))
  assert.deepEqual(first.members,[])
  assert.deepEqual(first.moves,[])
  assert.equal(await store.read(id),null)

  const answer = reply('a3')
  const shared = await execute(store,'writer',answer,100)
  assert.equal(shared.posts.at(-1)?.revision,1)
  await execute(store,'reader',{action:'stance',id,name:'Bea',stance:-2},100)
  const followup = {...reply(answer.postId),name:'Bea',stance:1,inspiredBy:answer.postId}
  const result = await execute(store,'reader',followup,100)
  assert.equal(result.revision,3)
  assert.equal(result.posts.at(-1)?.revision,3)
  assert.equal(result.moves![0].revision,3)
  assert.deepEqual(await execute(store,'reader',followup,9000),result)
  const later = await execute(store,'writer',read)
  assert.deepEqual(later.members.map(m => [m.name,m.mine,m.joinedRevision]),[['Ari',true,1],['Bea',false,2]])
  assert.deepEqual(later.posts.slice(12).map(p => [p.parents,p.revision]),[[['a3'],1],[[answer.postId],3]])
  assert.deepEqual(connections(later).map(c => [c.writer.name,c.mover.name,c.source.id]),[['Ari','Bea',answer.postId]])
})

test('post revisions are assigned at commit and never exposed on hidden or removed posts', async t => {
  const store = setup(t)
  const answer = reply('a3')
  await assert.rejects(execute(store,'writer',{...answer,revision:21} as Command), RoomError)
  await assert.rejects(execute(store,'writer',{...answer,joinedRevision:21} as Command), RoomError)
  await execute(store,'writer',{action:'stance',id,name:answer.name,stance:2})
  const result = await execute(store,'writer',answer)
  assert.equal(result.posts.at(-1)?.revision,2)
  const report = {action:'report',id,postId:answer.postId} as const
  const hidden = await execute(store,'reader',report)
  assert.equal((await execute(store,'other',read)).posts.at(-1)?.revision,2)
  const removed = await execute(store,'writer',{...report,action:'remove'})
  for(const room of [hidden,removed,await execute(store,'other',read)]) {
    const placeholder = room.posts.at(-1)!
    assert.ok(placeholder.removed && !('revision' in placeholder))
    assert.deepEqual(placeholder.parents,['a3'])
  }
})

// Simulate a room that was pinned by the previous release with a real reply
// and a credited move already in its history, before posts carried revisions.
async function oldOpening(store:RoomStore) {
  await execute(store,'writer',reply('b'))
  const before = await execute(store,'writer',{action:'stance',id,name:'Ari',stance:1,inspiredBy:'c'})
  const row = (await store.read(id))!
  const state = JSON.parse(row.body)
  state.examples = ['a','d1','b1','e','c','b','d'].map(key => {
    const p = exampleRoom.posts.find(p => p.id === key)!
    return key === 'b' ? {...p,kind:'challenge',parents:['b1']} : p
  })
  delete state.posts[0].revision
  delete state.members[0].joinedRevision
  return {state,before}
}

test('a pinned seven-point room expands on read and saves the same graph on the next contribution', async t => {
  const store = setup(t)
  const {state,before} = await oldOpening(store)
  await store.write(id,before.revision,JSON.stringify(state))
  const pinned = await store.read(id)
  const room = await execute(store,'writer',read)
  assert.deepEqual(await store.read(id),pinned)
  assert.deepEqual(room.posts.slice(0,12),exampleRoom.posts)
  const {joinedRevision,...member} = before.members[0]
  assert.deepEqual(room.members,[member])
  assert.deepEqual(room.moves,before.moves)
  const {revision,...original} = before.posts.at(-1)!
  assert.deepEqual(room.posts[12],original)
  const added = await execute(store,'writer',{action:'stance',id,name:'Ari',stance:0,inspiredBy:'a3'})
  assert.equal(added.revision,pinned!.revision+1)
  assert.equal(added.moves!.at(-1)?.inspiredBy,'a3')
  assert.deepEqual(added.members,[{...member,stance:0}])
  assert.deepEqual(added.posts,room.posts)
  assert.deepEqual(JSON.parse((await store.read(id))!.body).examples,exampleRoom.posts)
  assert.deepEqual(await execute(store,'writer',read),added)
})

test('simultaneous replies to a pinned room expand once and each join uses its committed revision', async t => {
  const store = setup(t)
  const {state,before} = await oldOpening(store)
  await store.write(id,before.revision,JSON.stringify(state))
  const pinned = before.revision+1
  await Promise.all([
    execute(store,'first',reply('a3'),100),
    execute(store,'second',reply('a2'),100),
  ])
  const room = await execute(store,'observer',read)
  assert.equal(room.revision,pinned+2)
  assert.deepEqual(room.posts.filter(p => p.starter),exampleRoom.posts)
  assert.equal(room.posts.length,15)
  const additions = room.posts.slice(-2)
  assert.deepEqual(additions.map(p => p.revision),[pinned+1,pinned+2])
  assert.deepEqual(room.members.slice(1).map(m => m.joinedRevision),[pinned+1,pinned+2])
  assert.deepEqual(room.members.slice(1).map(m => m.author),additions.map(p => p.author))
})

test('a different pinned question, starter text or relationship is left intact', async t => {
  const store = setup(t)
  const {state,before} = await oldOpening(store)
  let revision = before.revision
  for(const change of ['prompt','text','parents']) {
    const custom = structuredClone(state)
    if(change === 'prompt')custom.prompt = 'Should emergency grants require an appeal?'
    if(change === 'text')custom.examples[0].text = 'Change who reviews each decision.'
    if(change === 'parents')custom.examples[5].parents = ['e']
    assert.ok(await store.write(id,revision++,JSON.stringify(custom)))
    const room = await execute(store,'writer',read)
    assert.deepEqual(room.posts.slice(0,-1),custom.examples)
    await assert.rejects(execute(store,'reader',reply('a3')),RoomError)
  }
})
