import test from 'node:test'
import assert from 'node:assert/strict'
import {featuredRooms,type Move,type Post} from '../src/forum.ts'
import {beforeMoves,byAuthor,examplesFor,floorSlots,liveSteps} from '../src/positions.ts'

const member=(author:string,stance:number)=>({author,stance,name:'Alex',mine:false})

test('one actor per slot, including all 400 people in one lane',()=>{
  const visitors=Array.from({length:400},(_,i)=>member(String(i),1))
  for(const columns of [1,2,3]){
    const {people,rows,counts}=floorSlots(visitors,columns)
    assert.deepEqual(counts,[0,0,0,400,0])
    assert.equal(rows,Math.ceil(400/columns))
    assert.equal(new Set(people.map(p=>[p.left,p.row].join())).size,400)
    for(const p of people){
      assert.ok(p.left-p.width/2>=60-1e-8)
      assert.ok(p.left+p.width/2<=80+1e-8)
    }
  }
})

test('lanes independently center their last row and preserve author order across moves',()=>{
  const members=[member('a',-2),member('b',2),member('c',-2),member('d',-2)]
  const first=floorSlots(members,2)
  assert.deepEqual(first.people.map(p=>[p.left,p.row]),[[5,0],[90,0],[15,0],[10,1]])
  const next=floorSlots([member('a',2),...members.slice(1)],2)
  assert.equal(next.rows,1)
  assert.deepEqual(next.people.map(p=>p.author),['a','b','c','d'])
  assert.deepEqual(next.people.map(p=>p.left),[85,95,5,15])
  assert.equal(floorSlots([],1).rows,1)
})

test('a person can move out and back between polls and replay both changes',()=>{
  const members=[member('a',0),member('b',1),member('c',-1)]
  const moves:Move[]=[
    {author:'a',from:0,to:-2,revision:3,created:100},
    {author:'b',from:2,to:1,revision:4,created:100},
    {author:'a',from:-2,to:0,revision:6,created:101},
  ]
  const [first,next]=liveSteps(moves)
  assert.deepEqual(first,moves.slice(0,2))
  assert.deepEqual(next,moves.slice(-1))
  assert.deepEqual(beforeMoves(members,moves).map(p=>p.stance),[0,2,-1])
  assert.deepEqual(beforeMoves(members,next).map(p=>p.stance),[-2,1,-1])
  assert.deepEqual(beforeMoves(members,[]).map(p=>p.stance),[0,1,-1])
  assert.deepEqual(liveSteps([]),[])
})

test('author histories separate shared names, skip hidden points and keep original positions newest first',()=>{
  const original:Post={...featuredRooms[0].posts[0],...member('one',-2),starter:false}
  const other={...original,id:'b',author:'two'}
  const hidden={...original,id:'c',removed:true}
  const latest={...original,id:'d',stance:1}
  const posts=[original,other,hidden,latest]
  assert.deepEqual(byAuthor(posts,'one'),[latest,original])
  assert.deepEqual(byAuthor(posts,'two'),[other])
  assert.deepEqual(examplesFor(posts),[])
  assert.equal(posts[0],original)
})

test('fictional speakers use the last visible stance and never duplicate a person',()=>{
  const {posts}=featuredRooms[0]
  const cast=examplesFor([...posts,{...posts[0],removed:true,stance:0}])
  assert.equal(cast.length,5)
  assert.deepEqual(cast.map(p=>p.stance).sort((a,b)=>a-b),[-2,-1,0,1,2])
  for(const m of cast)assert.equal(byAuthor(posts,m.author)[0].stance,m.stance)
  assert.deepEqual(cast.map(m=>byAuthor(posts,m.author).length).sort(),[2,2,2,3,3])
})
