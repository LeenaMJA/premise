import assert from 'node:assert/strict'
import test from 'node:test'
import {chapters,exampleAt,exampleRoom} from '../src/example-debate.ts'
import {featuredRooms,kindNames} from '../src/forum.ts'
import {connections} from '../src/influence.ts'
import {beforeMoves,examplesFor} from '../src/positions.ts'

const opening=featuredRooms.find(r=>r.id==='appeals')!

test('the complete example matches the five lobby speakers and keeps every contribution fictional',()=>{
  assert.equal(chapters.length,5)
  assert.equal(exampleRoom.id,'example')
  assert.equal(exampleRoom.prompt,opening.prompt)
  assert.equal(exampleRoom.host,false)
  assert.equal(exampleRoom.locked,false)
  assert.equal(exampleRoom.posts.length,12)
  assert.equal(exampleRoom.members.length,5)
  assert.deepEqual(exampleRoom.members,examplesFor(opening.posts))
  assert.ok(exampleRoom.posts.every(p=>p.starter&&!p.mine&&!p.removed&&p.created===0))
  assert.deepEqual(new Set(exampleRoom.posts.map(p=>p.kind)),new Set(Object.keys(kindNames)))
  assert.deepEqual(exampleRoom.posts,opening.posts)
})

test('each chapter adds only its own arguments and every connection points to earlier posts',()=>{
  const cast=exampleRoom.members.map(m=>m.author)
  const seen=new Set<string>()
  for(const [step,chapter] of chapters.entries()){
    const room=exampleAt(step)
    assert.equal(room.revision,step+1)
    assert.deepEqual(room.members.map(m=>m.author),cast)
    assert.deepEqual(room.posts.slice(0,seen.size).map(p=>p.id),[...seen])
    const added=room.posts.slice(seen.size)
    assert.equal(added.at(-1)?.id,chapter.through)
    assert.ok(chapter.postIds.length>=1&&chapter.postIds.length<=2)
    assert.ok(chapter.postIds.every(id=>added.some(p=>p.id===id)))
    for(const post of added){
      assert.ok(!seen.has(post.id))
      assert.equal(post.parents.length,post.kind==='bridge'?2:post.kind==='point'?0:1)
      assert.equal(new Set(post.parents).size,post.parents.length)
      assert.ok(post.parents.every(parent=>seen.has(parent)))
      assert.equal(room.members.find(m=>m.author===post.author)?.stance,post.stance)
      seen.add(post.id)
    }
  }
  assert.deepEqual([...seen],exampleRoom.posts.map(p=>p.id))
})

test('Felix and Jay move in opposite directions, crediting specific earlier posts as the tour advances',()=>{
  const start=exampleAt(0)
  assert.deepEqual([0,1,2,3,4].map(step=>connections(exampleAt(step)).length),[0,0,1,1,2])
  assert.deepEqual(connections(exampleRoom).reverse().map(({mover,writer,move,source})=>
    [mover.name,move.from,move.to,writer.name,source.id,move.revision]),[
      ['Felix',1,-1,'Leah','a2',3],
      ['Jay',-1,1,'Noor','c',5],
    ])
  assert.deepEqual(exampleRoom.posts.find(p=>p.id==='b')?.parents,['a2'])
  assert.deepEqual(exampleRoom.posts.find(p=>p.id==='d')?.parents,['a','c'])
  for(const [step,{move}] of chapters.entries()){
    if(!move)continue
    const before=exampleAt(step-1),after=exampleAt(step)
    assert.ok(before.posts.some(p=>p.id===move.inspiredBy&&p.author!==move.author))
    assert.deepEqual(beforeMoves(after.members,[move]),before.members)
    assert.deepEqual(after.moves?.at(-1),move)
  }
  assert.deepEqual(beforeMoves(exampleRoom.members,exampleRoom.moves!),start.members)
})

test('revisiting a chapter restores its original snapshot and never edits the public starters',()=>{
  const last=chapters.length-1
  const copy=exampleAt(last)
  copy.posts[1].parents.push('unrelated')
  copy.members[0].stance=0
  copy.moves![0].to=2
  assert.deepEqual(exampleAt(last),exampleRoom)
  assert.deepEqual(opening.posts.map(p=>p.id),['a','d1','b1','e','c1','a2','b','e2','c','d','e3','a3'])
  assert.deepEqual(opening.posts[1].parents,['a'])
  assert.deepEqual(opening.posts.find(p=>p.id==='b')?.parents,['a2'])
  assert.deepEqual(exampleAt(0).moves,[])
  for(const invalid of [-1,1.5,NaN,chapters.length]){
    assert.throws(()=>exampleAt(invalid),RangeError)
  }
})
