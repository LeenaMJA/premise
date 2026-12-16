import test from 'node:test'
import assert from 'node:assert/strict'
import {exampleRoom} from '../src/example-debate.ts'
import {lastRead,newMoments,readRoute,rememberRead,replayPair,roomHash} from '../src/room-activity.ts'
import type {Room,Post,Move} from '../src/forum.ts'

const maya={name:'Maya',mine:false,author:'m',stance:-1,joinedRevision:1}
const sam={name:'Sam',mine:true,author:'s',stance:2,joinedRevision:2}
const answer:Post={
  id:'answer',author:'m',name:'Maya',mine:false,stance:1,revision:3,created:10,kind:'agree',parents:['a3'],
  text:'Save the last grant for the family facing eviction.',starter:false,removed:false,
}
const credited:Move={revision:3,author:'m',created:10,from:-2,to:1,inspiredBy:'a3'}
const room:Room={
  id:'appeals',revision:6,host:false,locked:false,prompt:exampleRoom.prompt,
  members:[maya,sam],posts:[...exampleRoom.posts,answer,{...answer,author:'s',id:'two',revision:4,mine:true}],
  moves:[credited,{author:'s',created:10,revision:5,from:0,to:2},{author:'m',created:10,revision:6,from:1,to:-1}]
}

test('paced and live links always address the same room and never point to practice',()=>{
  for(const id of ['appeals','archive','housing','21a6f3a68b27f6a719578a1fa97be6bd']){
    for(const later of [true,false]){
      assert.deepEqual(readRoute(roomHash(id,later)),{id,later})
    }
  }
  assert.deepEqual(readRoute('#example'),{id:'example',later:false})
  assert.deepEqual(readRoute('#room/appeals/later/more'),{id:'',later:false})
})

test('catch-up groups an argument and a move even at identical timestamps, skipping self and examples',()=>{
  const updates=newMoments(room,0)
  assert.deepEqual(updates.map(m=>m.revision),[6,3,1])
  assert.equal(updates[1].post,answer)
  assert.equal(updates[1].move,credited)
  assert.equal(updates[2].joined,true)
  assert.deepEqual(newMoments(room,3),updates.slice(0,1))
  assert.deepEqual(newMoments(room,6),[])
  assert.deepEqual(newMoments(exampleRoom,0),[])
})

test('catch-up consults the current view rather than storing quotes or guessing when older posts arrived',()=>{
  const changed={...room,posts:[{...answer,removed:true},{...answer,revision:undefined}]}
  const updates=newMoments(changed,2)
  assert.deepEqual(updates.map(m=>m.revision),[6,3])
  assert.equal(updates[1].post,undefined)
  assert.ok(!JSON.stringify(updates).includes(answer.text))
  const first=newMoments({...room,posts:[{...answer,revision:1}]},0).at(-1)!
  assert.equal(first.joined,true)
  assert.equal(first.post?.id,'answer')
})

test('individual replay reconstructs both participants when they have moved again',()=>{
  const {before,after}=replayPair(room,credited,maya,sam)
  assert.deepEqual(before.map(m=>m.stance),[0,-2])
  assert.deepEqual(after.map(m=>m.stance),[0,1])
  assert.deepEqual(room.members.map(m=>m.stance),[-1,2])
  assert.deepEqual(replayPair(room,credited,maya).after.map(m=>m.stance),[1])
})

test('reading progress is browser-local, per room, bounded and survives invalid storage',()=>{
  let value='bad data'
  const storage={getItem:()=>value,setItem:(_:string,body:string)=>{value=body}}
  const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:storage})
  try{
    assert.equal(lastRead(room),6)
    rememberRead(room)
    rememberRead({...room,revision:3})
    rememberRead(exampleRoom)
    assert.deepEqual(JSON.parse(value),[['appeals',6]])
    assert.equal(lastRead({...room,revision:10}),6)
    assert.equal(lastRead({...room,id:'housing',revision:10}),10)
    for(let i=0;i<20;i++)rememberRead({...room,id:String(i)})
    assert.equal(JSON.parse(value).length,15)
    storage.getItem=()=>{throw new Error('blocked')}
    storage.setItem=()=>{throw new Error('blocked')}
    assert.equal(lastRead(room),6)
    rememberRead(room)
  }finally{
    if(original)Object.defineProperty(globalThis,'localStorage',original)
    else Reflect.deleteProperty(globalThis,'localStorage')
  }
})
