import assert from 'node:assert/strict'
import test from 'node:test'
import {directoryEntry,execute,RoomError,type RoomStore} from '../server/rooms.ts'
import {featuredRooms,publicTopics,type Command} from '../src/forum.ts'

class Store implements RoomStore {
  rows=new Map<string,{revision:number,body:string}>()
  async read(id:string){return this.rows.get(id)??null}
  async write(id:string,expected:number,body:string){
    if((this.rows.get(id)?.revision??0)!==expected)return false
    this.rows.set(id,{revision:expected+1,body})
    return true
  }
  listing(id:string){return directoryEntry(id,this.rows.get(id)!.body)}
}

const create={action:'create',prompt:'Should public libraries lend out musical instruments?'} as const
const publish={...create,visibility:'public',topic:'Culture'} as const
const host='host-key', guest='guest-key'
const fails=(status:number)=>(e:unknown)=>e instanceof RoomError&&e.status===status

test('public creation requires explicit consent and an allowed topic, and the server assigns the timestamp',async()=>{
  const store=new Store()
  for(const topic of publicTopics){
    const {id}=await execute(store,host,{...publish,topic},900)
    const other=await execute(store,guest,{action:'read',id})
    assert.equal(other.visibility,'public')
    assert.equal(other.listed,true)
    assert.equal(other.topic,topic)
    assert.equal(other.host,false)
    assert.deepEqual(store.listing(id),{published:900,topic,prompt:create.prompt,participants:0,points:0})
  }
  const size=store.rows.size
  for(const bad of [
    {...publish,topic:undefined},{...publish,topic:''},{...publish,topic:'culture'},
    {...publish,topic:['Culture']},{...publish,topic:'toString'},{...publish,topic:null},
    {...create,visibility:'public'},{...create,visibility:null},{...create,visibility:1},
    {...create,visibility:'public '},{...create,visibility:'unlisted',topic:'Other'},
    {...create,topic:'Other'},{...create,listed:true},{...publish,owner:guest},
    {...publish,publicSince:1},{...publish,roomReports:[]},{...publish,reported:true},
  ])await assert.rejects(execute(store,host,bad as Command),fails(400))
  assert.equal(store.rows.size,size)
})

test('legacy and explicitly unlisted rooms stay out of discovery across edits and reopening',async()=>{
  const store=new Store()
  for(const command of [create,{...create,visibility:'unlisted'} as const]){
    const {id}=await execute(store,host,command)
    const old=JSON.parse(store.rows.get(id)!.body)
    assert.ok(!('publicSince' in old)&&!('topic' in old))
    await execute(store,guest,{action:'stance',id,name:'Ari',stance:-2})
    await execute(store,host,{action:'lock',id,locked:true})
    const open=await execute(store,host,{action:'lock',id,locked:false})
    assert.equal(open.visibility,'unlisted')
    assert.equal(open.listed,false)
    assert.equal(open.topic,undefined)
    assert.equal(store.listing(id),null)
    await assert.rejects(execute(store,guest,{action:'reportRoom',id}),fails(403))
    await assert.rejects(execute(store,host,{action:'lock',id,locked:false,visibility:'public'} as Command),fails(400))
  }
  for(const {id,topic} of featuredRooms){
    const featured=await execute(store,guest,{action:'stance',id,name:'Ari',stance:1})
    assert.equal(featured.visibility,'public')
    assert.equal(featured.listed,true)
    assert.equal(featured.topic,topic)
    assert.equal(store.listing(id),null)
    await assert.rejects(execute(store,guest,{action:'reportRoom',id}),fails(403))
  }
})

test('directory entries count participants and remaining points without leaking private state or post content',async()=>{
  const store=new Store()
  const {id}=await execute(store,host,publish,0)
  const postId=crypto.randomUUID()
  await execute(store,guest,{action:'post',id,postId,text:'A participant argument',name:'Cam',stance:1,kind:'point',parents:[]})
  await execute(store,guest,{action:'stance',id,name:'Cam',stance:2})
  await execute(store,host,{action:'stance',id,name:'Sam',stance:-1})
  await execute(store,'reporter',{action:'report',id,postId})
  const entry={published:0,topic:publish.topic,prompt:create.prompt,participants:2,points:1}
  assert.deepEqual(store.listing(id),entry)
  await execute(store,host,{action:'remove',id,postId})
  assert.deepEqual(store.listing(id),{...entry,points:0})
  const closed=await execute(store,host,{action:'lock',id,locked:true})
  assert.equal(closed.visibility,'public')
  assert.equal(closed.listed,false)
  assert.equal(store.listing(id),null)
  const reopened=await execute(store,host,{action:'lock',id,locked:false})
  assert.equal(reopened.listed,true)
  assert.deepEqual(store.listing(id),{...entry,points:0})
})

test('three distinct reports withdraw a public listing, keep the direct link usable and resist host reopening',async()=>{
  const store=new Store()
  const {id}=await execute(store,host,publish)
  const report={action:'reportRoom',id} as const
  await assert.rejects(execute(store,host,report),fails(403))
  await assert.rejects(execute(store,'',report),fails(401))
  await assert.rejects(execute(store,guest,{...report,postId:'a'} as Command),fails(400))
  const first=await execute(store,guest,report)
  assert.equal(first.reported,true)
  assert.deepEqual(await execute(store,guest,report),first)
  const observer=await execute(store,host,{action:'read',id})
  assert.ok(!('reported' in observer))
  assert.doesNotMatch(JSON.stringify([first,observer]),/guest-key|host-key|roomReports|actor|owner/)
  assert.equal((await execute(store,'second',report)).listed,true)
  assert.ok(store.listing(id))
  await Promise.all(['third','fourth','fifth'].map(actor=>execute(store,actor,report)))
  assert.equal(store.listing(id),null)
  assert.equal(store.rows.get(id)!.revision,4)
  assert.equal(JSON.parse(store.rows.get(id)!.body).roomReports.length,3)
  await execute(store,host,{action:'lock',id,locked:true})
  await execute(store,host,{action:'lock',id,locked:false})
  const later=await execute(store,guest,{action:'stance',id,name:'Jo',stance:0})
  assert.equal(later.reported,true)
  assert.equal(later.listed,false)
  assert.equal(later.locked,false)
  assert.equal(store.listing(id),null)
})

test('the directory projection ignores malformed rows and invalid public metadata',async()=>{
  const store=new Store()
  const {id}=await execute(store,host,publish)
  const state=JSON.parse(store.rows.get(id)!.body)
  for(const raw of ['first','null','[]','{}','"broken"'])assert.equal(directoryEntry(id,raw),null)
  for(const bad of [
    {owner:null},{owner:''},{locked:undefined},{publicSince:-1},{publicSince:'123'},
    {topic:'unknown'},{roomReports:null},{posts:{}},{members:null},{prompt:1},
  ])assert.equal(directoryEntry(id,JSON.stringify({...state,...bad})),null)
  assert.equal(directoryEntry('appeals',JSON.stringify(state)),null)
})
