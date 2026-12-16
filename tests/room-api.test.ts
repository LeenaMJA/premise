import assert from 'node:assert/strict'
import { once } from 'node:events'
import { request, type IncomingMessage } from 'node:http'
import { DatabaseSync } from 'node:sqlite'
import { duplexPair } from 'node:stream'
import { text } from 'node:stream/consumers'
import test, { type TestContext } from 'node:test'
import { hash } from '../server/api.ts'
import { createLocalServer, localDatabase } from '../server/local.ts'
import worker, { repository } from '../server/worker.ts'
import type { Command, Room } from '../src/forum.ts'

const keyA = 'a'.repeat(64)
const keyB = 'b'.repeat(64)
const origin = 'https://example.test'
const url = origin + '/api/room'
const read = {action:'read',id:'appeals'} as const
const roomPrompt = 'Should hearings be available to everyone?'

function database(t:TestContext) {
  const db = new DatabaseSync(':memory:')
  t.after(() => db.close())
  return db
}

function endpoint(t:TestContext) {
  const db = database(t)
  const env = {DB:localDatabase(db)}
  const send = (input:Command|string, key = keyA, headers:Record<string,string> = {}) =>
    worker.fetch(new Request(url,{
      method:'POST', headers:{origin,'content-type':'application/json','x-room-key':key,...headers},
      body:typeof input === 'string' ? input : JSON.stringify(input),
    }),env)
  return {send,db,env}
}

test('Worker API isolates keys, rejects foreign origins and invalid bodies, and leaves no conversation behind', async t => {
  const {send,db,env} = endpoint(t)
  assert.equal((await worker.fetch(new Request(url),env)).status,405)
  assert.equal((await worker.fetch(new Request(origin + '/.rooms.sqlite'),env)).status,404)
  assert.equal((await send(read,'')).status,401)
  assert.equal((await send(read,keyA,{origin:'https://another.test'})).status,403)
  assert.equal((await send(read,keyA,{'content-type':'text/plain'})).status,400)
  assert.equal((await send('{')).status,400)
  assert.equal((await send('界'.repeat(3000))).status,413)
  assert.equal((await send('null')).status,400)
  const example = await send(read)
  assert.equal(example.status,200)
  assert.equal(example.headers.get('cache-control'),'private, no-store')
  assert.equal(example.headers.get('x-content-type-options'),'nosniff')
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM rooms').get()?.n,0)
})

test('two browser keys can post and reply in one persistent room and poll only changed revisions', async t => {
  const {send,db} = endpoint(t)
  const created = await send({action:'create',prompt:roomPrompt})
  assert.equal(created.status,200)
  const {id,revision,host} = await created.json() as Room
  assert.equal(host,true)
  const check = {action:'read',id} as const
  const stale = {'x-room-revision':String(revision)}
  const unchanged = await send(check,keyB,stale)
  assert.equal(unchanged.status,204)
  assert.equal(await unchanged.text(),'')
  const first:Command = {action:'post',id,name:'Pat',stance:1,postId:crypto.randomUUID(),kind:'point',parents:[],text:'A denial deserves an explanation.'}
  assert.equal((await send(first)).status,200)
  const update = await send(check,keyB,stale)
  assert.equal(update.status,200)
  const guest = await update.json() as Room
  assert.equal(guest.host,false)
  assert.equal(guest.posts[0].mine,false)
  assert.equal((await send({action:'remove',id,postId:first.postId},keyB)).status,403)
  const answer:Command = {...first,name:'Jo',stance:0,postId:crypto.randomUUID(),kind:'question',parents:[first.postId],text:'Would a written response be enough?'}
  assert.equal((await send(answer,keyB)).status,200)
  const result = await (await send(check)).json() as Room
  assert.deepEqual(result.posts.map(p=>p.mine),[true,false])
  assert.deepEqual(result.posts[1].parents,[first.postId])
  const visible = JSON.stringify(result)
  assert.ok(!visible.includes(keyA) && !visible.includes(await hash('member:'+keyA)))
  // Re-opening the database must neither repeat CREATE TABLE nor lose previous records.
  const stored = await repository(localDatabase(db)).read(id)
  assert.equal(stored?.revision,revision+2)
  assert.ok(!stored.body.includes(keyA))
})

test('SQLite repository rejects stale writes and expires rate-limit windows atomically', async t => {
  const db = database(t)
  const store = repository(localDatabase(db))
  assert.equal(await store.write('one',0,'first'),true)
  assert.equal(await store.write('one',0,'overwrite'),false)
  assert.equal(await store.write('one',1,'second'),true)
  assert.equal(await store.write('one',1,'stale'),false)
  const row = await store.read('one')
  assert.equal(row?.revision,2)
  assert.equal(row?.body,'second')
  assert.equal(await store.permit('bucket',2,10,0),true)
  assert.equal(await store.permit('bucket',2,10,1),true)
  assert.equal(await store.permit('bucket',2,10,2),false)
  assert.equal(await store.permit('next',2,20,10),true)
  assert.equal(db.prepare('SELECT key FROM quotas').get()?.key,'next')
})

test('rate limits survive changing the browser key and do not block reading', async t => {
  t.mock.method(Date,'now',()=>1_800_000)
  const {send} = endpoint(t)
  const headers = {'cf-connecting-ip':'192.0.2.1'}
  const create = {action:'create',prompt:roomPrompt} as const
  for(let n=0;n<16;n++)assert.equal((await send(create,keyA,headers)).status,200)
  assert.equal((await send(create,keyB,headers)).status,429)
  assert.equal((await send(read,keyB,headers)).status,200)
  assert.equal((await send(create,keyB,{'cf-connecting-ip':'192.0.2.2'})).status,200)
})

test('database failures return a retryable JSON message without internal database details', async t => {
  const {send,db} = endpoint(t)
  db.exec('DROP TABLE rooms')
  const failed = await send(read)
  assert.equal(failed.status,503)
  assert.match((await failed.json() as {error:string}).error,/temporarily unavailable/)
})

// Pair the Node HTTP parsers in memory. No socket, listener or build is needed.
test('local room server serves the fixed page and forwards JSON, revisions and origin checks', async t => {
  const host = '127.0.0.1:5198'
  const page = '<title>Premise · Rooms</title>'
  const server = createLocalServer(database(t),5198,Buffer.from(page))
  async function send(path:string,body?:string,headers:Record<string,string>={}) {
    const [client,socket] = duplexPair()
    server.emit('connection',socket)
    const req = request({
      method:body===undefined?'GET':'POST',path,createConnection:()=>client,
      headers:{host,origin:'http://'+host,'content-type':'application/json','x-room-key':keyA,...headers},
    })
    const ready = once(req,'response')
    req.end(body)
    const res = (await ready)[0] as IncomingMessage
    return {status:res.statusCode,body:await text(res)}
  }
  for(const path of ['/','/index.html?room=1'])assert.deepEqual(await send(path),{status:200,body:page})
  assert.equal((await send('/.rooms.sqlite')).status,404)
  assert.equal((await send('/api/room')).status,405)
  const body = JSON.stringify(read)
  assert.equal((await send('/api/room',body,{origin:'https://another.test'})).status,403)
  assert.equal((await send('/api/room','界'.repeat(4000))).status,413)
  const received = await send('/api/room',body)
  assert.equal(received.status,200)
  assert.equal(JSON.parse(received.body).id,'appeals')
  assert.deepEqual(await send('/api/room',body,{'x-room-revision':'0'}),{status:204,body:''})
})
