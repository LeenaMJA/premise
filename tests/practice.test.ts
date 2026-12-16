import assert from 'node:assert/strict'
import test from 'node:test'
import {type Command,type Post,type Room} from '../src/forum.ts'
import {practiceUpdate} from '../src/practice.ts'

function fixture():Room {
  const posts:Post[]=['Alia','Ken'].map((name,i)=>({
    id:'p'+i,author:'example-'+i,name,text:'Point '+i,parents:[],kind:'point',stance:i,
    mine:false,starter:true,removed:false,created:0,
  }))
  return {id:'example',revision:3,prompt:'Should an appeal always be available?',host:false,locked:false,
    posts,members:posts.map(({author,name,stance,mine})=>({author,name,stance,mine})),
    moves:[{author:'example-0',revision:3,from:-1,to:0,inspiredBy:'p1',created:0}]}
}
const stance={action:'stance',id:'example',name:'Alia',stance:0} as const
const post:Extract<Command,{action:'post'}>={...stance,action:'post',text:' Check the decision. ',
  parents:[],kind:'point',postId:'mine'}

test('practice preserves fictional participants, credited history and the original fixture',()=>{
  const room=fixture()
  const start=practiceUpdate(room,stance,100)
  assert.equal(start.members.length,3)
  assert.equal(start.moves?.length,1)
  assert.equal(practiceUpdate(start,stance),start)
  const first=practiceUpdate(start,post,101)
  const next=practiceUpdate(first,{...stance,name:' Jo ',stance:2,inspiredBy:'p0'},102)
  assert.deepEqual(next.members.slice(0,2),room.members)
  assert.deepEqual(next.members.at(-1),{author:'practice-you',mine:true,name:'Jo',stance:2})
  assert.deepEqual(next.moves,[...room.moves!,{
    author:'practice-you',from:0,to:2,created:102,revision:6,inspiredBy:'p0',
  }])
  assert.equal(next.posts.at(-1)?.name,'Jo')
  assert.equal(next.posts.at(-1)?.stance,0)
  assert.equal(first.posts.at(-1)?.name,'Alia')
  assert.equal(first.posts.at(-1)?.text,'Check the decision.')
  assert.deepEqual(room,fixture())
})

test('practice replies and bridges accept consecutive edits, preserve edges and separate credit from replies',()=>{
  const one=practiceUpdate(fixture(),{...post,kind:'challenge',parents:['p1']},1)
  const parents=['mine','p1']
  const two=practiceUpdate(one,{...post,kind:'bridge',parents,postId:'bridge',stance:-1,inspiredBy:'p0'},1)
  parents[0]='edited'
  assert.equal(two.moves?.at(-1)?.inspiredBy,'p0')
  const removed=practiceUpdate(two,{action:'remove',id:'example',postId:'mine'})
  assert.deepEqual(removed.posts.at(-1)?.parents,['mine','p1'])
  assert.equal(removed.posts[2].text,'')
  assert.equal(removed.posts[2].removed,true)
  assert.equal(two.posts[2].removed,false)
  assert.throws(()=>practiceUpdate(removed,{...post,postId:'late',kind:'question',parents:['mine']}),/visible/)
  assert.throws(()=>practiceUpdate(removed,{...stance,inspiredBy:'mine'}),/visible/)
})

test('practice rejects public commands, moderation, false credit and malformed entries without edits',()=>{
  const room=fixture()
  assert.throws(()=>practiceUpdate(room,{...stance,inspiredBy:'p1'}),/different position/)
  assert.throws(()=>practiceUpdate({...room,id:'appeals'},stance),/unavailable/)
  const current=practiceUpdate(room,post,10)
  const before=structuredClone(current)
  const invalid:Command[]=[
    {action:'create',prompt:'Some other room'},{action:'lock',id:'example',locked:true},
    {action:'report',id:'example',postId:'p1'},{action:'remove',id:'example',postId:'p0'},
    {...stance,id:'appeals'},{...stance,name:'  '},{...stance,name:'a'.repeat(25)},{...stance,stance:3},
    {...stance,stance:1.4},{...stance,inspiredBy:'p1'},{...stance,stance:1,inspiredBy:'mine'},
    {...stance,stance:-1,inspiredBy:'absent'},post,
    {...post,postId:'other',text:' '},{...post,postId:'other',text:'x'.repeat(601)},
    {...post,postId:'other',kind:'agree',parents:['other']},
    {...post,postId:'other',kind:'bridge',parents:['p0','p0']},
  ]
  for(const cmd of invalid)assert.throws(()=>practiceUpdate(current,cmd))
  assert.deepEqual(current,before)
})
