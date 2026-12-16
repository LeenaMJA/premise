import test from 'node:test'
import assert from 'node:assert/strict'
import {anotherView,featuredRooms} from '../src/forum.ts'

test('another view prioritizes other participants with different positions and skips hidden points',()=>{
  const [first,second]=featuredRooms[0].posts
  const real={...first,id:'mine',starter:false}
  const other={...second,id:'them',starter:false}
  const posts=[first,second,{...real,mine:true},{...other,id:'hidden',removed:true},other]
  assert.equal(anotherView(posts,null,2),other)
  assert.equal(anotherView(posts,'them',2),undefined)
  assert.equal(anotherView(posts,null,-1),first)
  assert.equal(anotherView([other],null,-1),undefined)
})
test('exploration rotates without changing a position and works before joining',()=>{
  const points=featuredRooms[0].posts
  assert.equal(anotherView(points,null),points[0])
  assert.equal(anotherView(points,points.at(-1)!.id),points[0])
  assert.equal(anotherView(points,points[0].id,-1),points[2])
})
