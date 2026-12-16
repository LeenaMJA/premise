import assert from 'node:assert/strict'
import test from 'node:test'
import {featuredRooms,type Move} from '../src/forum.ts'
import {connections,focusedConnection,linkCurve} from '../src/influence.ts'

const members=['a','b'].map(author=>({author,name:'Same',stance:1,mine:false}))
const posts=['first','second','third'].map((id,i)=>({
  ...featuredRooms[0].posts[0],id,text:id,author:i===2?'b':'a',name:'Same',starter:false,stance:0,
}))
const first:Move={author:'b',from:-2,to:0,created:10,revision:3,inspiredBy:'second'}
const next:Move={author:'a',from:-1,to:1,created:12,revision:5,inspiredBy:'third'}
const plain:Move={author:'b',from:0,to:1,created:15,revision:6}

test('latest visible credits resolve by post and participant IDs, separately from current positions',()=>{
  const links=connections({members,posts,moves:[first,next,plain]})
  assert.deepEqual(links.map(l=>l.source.text),['third','second'])
  assert.equal(links[1].source,posts[1])
  assert.equal(links[1].mover,members[1])
  assert.equal(links[1].writer,members[0])
  assert.equal(links[1].mover.stance,1)
  assert.equal(links[1].move.to,0)
})

test('playback selects only the credit for that step and browsing never rewrites the live order',()=>{
  const links=connections({members,posts,moves:[first,next,plain]})
  assert.equal(focusedConnection(links,[],3)?.move,first)
  assert.equal(focusedConnection(links,[],99)?.move,next)
  assert.equal(focusedConnection(links,[first],5)?.move,first)
  assert.equal(focusedConnection(links,[plain]),undefined)
  assert.equal(focusedConnection(links,[next,plain])?.move,next)
  assert.equal(focusedConnection([],[]),undefined)
})

test('missing, hidden, self and uncredited arguments never produce a connection',()=>{
  const moves=[plain,first,{...first,inspiredBy:'absent'},{...first,inspiredBy:'third'}]
  const hidden=posts.map(p=>({...p,removed:p.id==='second'}))
  assert.deepEqual(connections({members,posts:hidden,moves}),[])
  assert.deepEqual(connections({members:[members[0]],posts,moves:[first]}),[])
  assert.deepEqual(connections({members,posts}),[])
})

test('a credited example has an illustration but is never added to room members',()=>{
  const links=connections({members,posts:featuredRooms[0].posts,moves:[{...first,inspiredBy:'c'}]})
  assert.equal(links[0].writer.name,'Noor')
  assert.equal(links[0].source.starter,true)
  assert.equal(members.length,2)
})

test('connection curves point to the mover, with a side route for two people stacked on a phone',()=>{
  const left={x:30,y:55},right={x:270,y:55}
  const arc=linkCurve(right,left,300,20)
  assert.equal(arc.x1,right.x)
  assert.equal(arc.x2,left.x)
  assert.ok(arc.midY>15&&arc.midY<left.y)
  for(const start of [left,right]){
    const end={...start,y:180}
    const side=linkCurve(start,end,300,20)
    assert.ok(Math.abs(side.midX-start.x)>25)
    assert.ok(side.midX>15&&side.midX<285)
    assert.ok(side.midY>start.y&&side.midY<end.y)
    assert.ok(!side.d.includes('NaN'))
  }
})
