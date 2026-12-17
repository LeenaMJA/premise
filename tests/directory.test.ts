import assert from 'node:assert/strict'
import {once} from 'node:events'
import {request,type IncomingMessage} from 'node:http'
import {DatabaseSync} from 'node:sqlite'
import {duplexPair} from 'node:stream'
import {text} from 'node:stream/consumers'
import test,{type TestContext} from 'node:test'
import {pageSize,type DebatePage} from '../src/directory.ts'
import type {Command,Room} from '../src/forum.ts'
import {createLocalServer,localDatabase} from '../server/local.ts'
import {execute} from '../server/rooms.ts'
import worker,{repository} from '../server/worker.ts'

const origin='https://example.test'
const publicRoom={action:'create',visibility:'public',topic:'Politics',prompt:'Should local elections be compulsory?'} as const
function point(id:string) {
  return {action:'post',id,stance:0,name:'Hidden nickname',postId:crypto.randomUUID(),kind:'point',
    text:'This text belongs only on the discussion page.',parents:[]} satisfies Command
}

function setup(t:TestContext){
  const db=new DatabaseSync(':memory:')
  t.after(()=>db.close())
  const env={DB:localDatabase(db)}
  const store=repository(env.DB)
  const list=(query='',method='GET')=>worker.fetch(new Request(origin+'/api/debates'+query,{method}),env)
  async function page(query=''){
    const response=await list(query)
    assert.equal(response.status,200)
    assert.equal(response.headers.get('cache-control'),'no-store')
    return await response.json() as DebatePage
  }
  // Use the same credential and lease protocol as the browser, even on reads.
  async function act(command:Command,key='a',pulse=false){
    const res=await worker.fetch(new Request(origin+'/api/room',{
      method:'POST',body:JSON.stringify(command),headers:{
        'Content-Type':'application/json','X-Room-Key':key.repeat(64),
        ...(pulse?{'X-Room-Live':'join'}:{}),
      },
    }),env)
    assert.equal(res.status,200)
    return await res.json() as Room
  }
  return {act,page,list,db,store}
}

test('browsing without credentials includes built-ins without storing them or counting fictional speakers',async t=>{
  const {db,page,act}=setup(t)
  const initial=await page()
  assert.deepEqual(initial.items.map(d=>[d.id,d.topic]),[
    ['appeals','Technology'],['archive','Ethics'],['housing','Society'],
  ])
  assert.ok(initial.items.every(d=>d.featured&&!d.participants&&!d.live&&!d.points))
  assert.equal(db.prepare('SELECT count(*) AS n FROM rooms').get()?.n,0)
  const post=point('appeals')
  await act(post)
  await act({action:'read',id:'appeals'},'a',true)
  const found=await page('?topic=Technology&live=1')
  assert.equal(found.total,1)
  assert.deepEqual(found.items[0],{...initial.items[0],points:1,participants:1,live:1})
  await act({action:'remove',id:'appeals',postId:post.postId})
  assert.equal((await page()).items[0].points,0)
})

test('public cards include only summaries and counts, never unlisted or legacy rooms, names or posts',async t=>{
  const {db,act,page,store}=setup(t)
  const hidden=await act({action:'create',prompt:'A secret room for close friends.'})
  await act(point(hidden.id))
  await act({action:'read',id:hidden.id},'a',true)
  const legacyId='f'.repeat(32)
  db.prepare('INSERT INTO rooms(id,revision,body) VALUES (?,1,?)').run(legacyId,
    JSON.stringify({owner:'private-owner',prompt:'Original private debate',members:[],posts:[],examples:[],locked:false}))
  const {id}=await act(publicRoom)
  const post=point(id)
  const saved=await act(post)
  const result=await page()
  assert.equal(result.total,4)
  assert.deepEqual(result.items[0],{id,prompt:publicRoom.prompt,topic:'Politics',participants:1,
    points:1,live:0,published:result.items[0].published,featured:false})
  assert.ok(result.items[0].published>0)
  const encoded=JSON.stringify(result)
  for(const privateValue of [hidden.id,hidden.prompt,legacyId,post.name,post.text,post.postId,saved.members[0].author]){
    assert.equal(encoded.includes(privateValue),false)
  }
  assert.equal((await page('?q=private')).total,0)
  assert.equal((await page('?live=1')).total,0)
  // A losing update must not change the projection.
  assert.equal(await store.write(id,1,'no listing'),false)
  assert.deepEqual(await page(),result)
  await act({action:'remove',id,postId:post.postId})
  assert.equal((await page()).items[0].points,0)
})

test('closing, reopening and three distinct reports atomically change discoverability',async t=>{
  const {act,page,db}=setup(t)
  const {id}=await act(publicRoom)
  const found=async()=>(await page('?topic=Politics')).total
  const lock=(locked:boolean)=>act({action:'lock',id,locked})
  await lock(true)
  assert.equal(await found(),0)
  assert.equal(db.prepare('SELECT listing FROM rooms WHERE id=?').get(id)?.listing,null)
  await lock(false)
  assert.equal(await found(),1)
  for(const key of ['b','b','c'])await act({action:'reportRoom',id},key)
  assert.equal(await found(),1)
  await act({action:'reportRoom',id},'d')
  assert.equal(await found(),0)
  await lock(true)
  await lock(false)
  assert.equal(await found(),0)
  assert.equal(db.prepare('SELECT listed_at FROM rooms WHERE id=?').get(id)?.listed_at,null)
  assert.equal((await act({action:'read',id})).id,id)
})

test('live counts expire, ignore visitors and duplicate tabs, and change order without room writes',async t=>{
  let now=50_000
  t.mock.method(Date,'now',()=>now)
  const {act,page}=setup(t)
  const {id}=await act(publicRoom)
  now++
  const newer=await act({...publicRoom,prompt:'Should the city open its records?'})
  const join=(id:string,key:string)=>act({action:'stance',id,stance:0,name:'N'},key)
  const read={action:'read',id} as const
  await join(id,'a')
  await join(id,'b')
  await join(newer.id,'a')
  const before=await act(read,'c',true)
  assert.equal((await page('?live=1')).total,0)
  await act(read,'a',true)
  await act(read,'a',true)
  assert.equal((await page()).items[0].id,id)
  assert.equal((await page()).items[0].live,1)
  now+=1_000
  await act(read,'b',true)
  await act({...read,id:newer.id},'a',true)
  assert.deepEqual((await page('?live=1')).items.map(d=>d.live),[2,1])
  assert.equal((await page('?sort=popular')).items[0].id,id)
  assert.equal((await page('?sort=newest')).items[0].id,newer.id)
  now+=29_000
  assert.equal((await page('?sort=live')).items[0].id,newer.id)
  now+=1_000
  assert.deepEqual(await page('?live=1'),{items:[],page:1,total:0})
  assert.equal((await act(read)).revision,before.revision)
})

test('search uses literal, case-insensitive text and paginates all results with stable ties',async t=>{
  const {store,page}=setup(t)
  const prompt='The city’s café is 50%_off today.'
  const single=await execute(store,'one',{...publicRoom,prompt},1)
  for(const q of ['CAFÉ','50%_','%','_','politics']){
    assert.equal((await page('?q='+encodeURIComponent(q))).items[0].id,single.id)
  }
  assert.equal((await page('?q=city&topic=Other')).total,0)
  assert.equal((await page('?q='+encodeURIComponent("' OR 1=1 --"))).total,0)
  const ids=[]
  for(let i=0;i<pageSize*2+1;i++)ids.push((await execute(store,'two',{
    ...publicRoom,prompt:'Should we pilot proposal '+i+'?',topic:'Education',
  },10)).id)
  const query='?q=Pilot&topic=Education'
  const first=await page(query),second=await page(query+'&page=2'),last=await page(query+'&page=3')
  assert.equal(first.total,ids.length)
  assert.equal(first.items.length,pageSize)
  assert.equal(second.items.length,pageSize)
  assert.equal(last.items.length,1)
  assert.equal(last.page,3)
  assert.deepEqual([...first.items,...second.items,...last.items].map(d=>d.id),ids.sort())
  assert.deepEqual(await page(query+'&page=4'),{page:4,total:ids.length,items:[]})
})

test('directory rejects unexpected filters and hides database errors',async t=>{
  const {list,db}=setup(t)
  const wrong=await list('','POST')
  assert.equal(wrong.status,405)
  assert.equal(wrong.headers.get('allow'),'GET')
  for(const query of ['?page=-1','?page=1.5','?page=0','?page=9007199254740991','?live=false','?q=%00',
    '?q='+'x'.repeat(181),'?topic=Unlisted','?sort=constructor','?sort=live&sort=popular','?id=abc']){
    assert.equal((await list(query)).status,400,query)
  }
  db.exec('DROP TABLE presence')
  const result=await list()
  assert.equal(result.status,503)
  assert.doesNotMatch(await result.text(),/SQLite|presence|SQL|table/)
})

test('local HTTP server preserves directory filters without any room key',async t=>{
  const {db,page,act}=setup(t)
  await act(publicRoom)
  const server=createLocalServer(db,5198,Buffer.alloc(0))
  const [client,socket]=duplexPair()
  server.emit('connection',socket)
  const query='?q=local&topic=Politics&page=1'
  const req=request({path:'/api/debates'+query,createConnection:()=>client,headers:{host:'localhost:5198'}})
  const ready=once(req,'response')
  req.end()
  const response=(await ready)[0] as IncomingMessage
  assert.equal(response.statusCode,200)
  assert.deepEqual(JSON.parse(await text(response)),await page(query))
})
