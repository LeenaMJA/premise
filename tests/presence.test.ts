import assert from 'node:assert/strict'
import {once} from 'node:events'
import {request,type IncomingMessage} from 'node:http'
import {DatabaseSync} from 'node:sqlite'
import {duplexPair} from 'node:stream'
import test,{type TestContext} from 'node:test'
import {createLocalServer,localDatabase} from '../server/local.ts'
import worker from '../server/worker.ts'
import type {Command,Room} from '../src/forum.ts'

const keyA='a'.repeat(64), keyB='b'.repeat(64), visitor='c'.repeat(64)
const read={action:'read',id:'appeals'} as const
const position={action:'stance',id:read.id,name:'Sam',stance:1} as const
const here=(response:Response)=>JSON.parse(response.headers.get('X-Room-Here')??'null') as string[]|null
const body=async(response:Response)=>await response.json() as Room

function setup(t:TestContext) {
  const db=new DatabaseSync(':memory:')
  t.after(()=>db.close())
  const env={DB:localDatabase(db)}
  function send(command:Command,key:string,live?:string,revision?:number) {
    const headers=new Headers({'content-type':'application/json','X-Room-Key':key})
    if(live)headers.set('X-Room-Live',live)
    if(revision!==undefined)headers.set('X-Room-Revision',String(revision))
    return worker.fetch(new Request('https://example.test/api/room',{
      method:'POST',headers,body:JSON.stringify(command),
    }),env)
  }
  const changes=()=>db.prepare('SELECT total_changes() AS n').get()!.n
  return {db,send,changes}
}

test('watching a live room never registers a reader, example speaker or participant who has not opted in',async t=>{
  const {changes,send}=setup(t)
  const start=changes()
  assert.deepEqual(here(await send(read,visitor,'join')),[])
  assert.equal(changes(),start)
  const written=await send(position,keyA,'join')
  assert.equal(here(written),null)
  const first=await body(written)
  const after=changes()
  assert.equal(here(await send(read,keyA)),null)
  assert.equal(here(await send(read,keyA,'unknown')),null)
  assert.deepEqual(here(await send(read,keyA,'1')),[])
  assert.deepEqual(here(await send(read,visitor,'join',first.revision)),[])
  assert.deepEqual(await body(await send(read,visitor,'join')),await body(await send(read,visitor)))
  assert.equal(changes(),after)
})

test('live reads return only room-specific public participants, even on 204, without editing the conversation',async t=>{
  const {db,send}=setup(t)
  const a=await body(await send(position,keyA))
  const b=await body(await send(position,keyB))
  const ids=b.members.map(m=>m.author)
  const joined=await send(read,keyA,'join',a.revision)
  assert.equal(joined.status,200)
  assert.deepEqual(here(joined),[ids[0]])
  const same=await send(read,keyB,'join',b.revision)
  assert.equal(same.status,204)
  assert.equal(await same.text(),'')
  assert.deepEqual(here(same),ids)
  assert.deepEqual(here(await send(read,visitor,'1',b.revision)),ids)
  assert.deepEqual(await body(await send(read,keyB,'1')),b)
  const other=await body(await send({...position,id:'housing'},keyA))
  const elsewhere=await send({action:'read',id:other.id},keyA,'join')
  assert.deepEqual(here(elsewhere),[other.members[0].author])
  // A simultaneous join that the current snapshot does not contain is
  // ineligible until its participant has arrived in the room response.
  db.prepare('INSERT INTO presence(room,author,expires) VALUES (?,?,?)')
    .run(read.id,crypto.randomUUID(),Date.now()+30_000)
  assert.deepEqual(here(await send(read,keyB,'1')),ids)
})

test('leases renew at most once per ten seconds, expire independently, and disappear even before cleanup',async t=>{
  let now=1_800_000
  t.mock.method(Date,'now',()=>now)
  const {db,send,changes}=setup(t)
  const first=await body(await send(position,keyA))
  const {revision}=await body(await send(position,keyB))
  const current=[first.members[0].author]
  await send(read,keyA,'join',revision)
  await send(read,keyB,'join',revision)
  const before=changes()
  now+=9_999
  await send(read,keyA,'join',revision)
  assert.equal(changes(),before)
  now+=2_001
  await send(read,keyA,'join',revision)
  assert.equal(changes(),Number(before)+1)
  const renewed=changes()
  now+=18_000
  const partial=await send(read,visitor,'1',revision)
  assert.equal(partial.status,204)
  assert.deepEqual(here(partial),current)
  now+=12_000
  assert.deepEqual(here(await send(read,keyA,'1',revision)),[])
  assert.equal(changes(),renewed)
  assert.deepEqual(here(await send(read,keyA,'join',revision)),current)
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM presence').get()!.n,1)
})

test('the local HTTP adapter forwards live headers and can return a full room of 400 public IDs on a 204',async t=>{
  const {db,send}=setup(t)
  const server=createLocalServer(db,5198,Buffer.alloc(0))
  const room=await body(await send(position,keyA))
  const ids=[room.members[0].author]
  const raw=JSON.parse(String(db.prepare('SELECT body FROM rooms WHERE id=?').get(read.id)!.body))
  const add=db.prepare('INSERT INTO presence(room,author,expires) VALUES (?,?,?)')
  for(let i=1;i<400;i++){
    const author=crypto.randomUUID()
    ids.push(author)
    raw.members.push({actor:String(i),author,name:'Jo',stance:0})
    add.run(read.id,author,Date.now()+30_000)
  }
  db.prepare('UPDATE rooms SET body=? WHERE id=?').run(JSON.stringify(raw),read.id)
  const [client,socket]=duplexPair()
  server.emit('connection',socket)
  const req=request({method:'POST',path:'/api/room',createConnection:()=>client,headers:{
    host:'127.0.0.1:5198','content-type':'application/json','x-room-key':keyA,
    'x-room-live':'join','x-room-revision':String(room.revision),
  }})
  const response=once(req,'response')
  req.end(JSON.stringify(read))
  const res=(await response)[0] as IncomingMessage
  res.resume()
  assert.equal(res.statusCode,204)
  assert.deepEqual(JSON.parse(String(res.headers['x-room-here'])),ids)
})
