import assert from 'node:assert/strict'
import test from 'node:test'
import { readLibrary, writeLibrary, LEGACY_KEY, LIBRARY_KEY, project, importProject, portable } from '../src/library.ts'
import { validateMap } from '../src/model.ts'
import { examples } from '../src/examples.ts'
import { demo } from '../src/demo.ts'

const storage = (values:Record<string,string>)=>({getItem:(k:string)=>values[k] ?? null})

test('legacy users retain their wording, decisions and positions',()=>{
  const map=structuredClone(demo)
  map.title='My private map'
  const first=map.statements[0]
  assert.ok(first.kind==='premise')
  first.decision='rejected'
  first.position.x=403
  const {projects}=readLibrary(storage({[LEGACY_KEY]:JSON.stringify(map)}))
  assert.deepEqual(projects[0].map,map)
  assert.equal(projects[0].scenarios.length,3)
})

test('library restores the current project and other maps in preference to legacy data',()=>{
  const projects=examples.map(e=>project(e.map,e.scenarios))
  const data={current:projects[1].id,projects}
  assert.deepEqual(readLibrary(storage({[LIBRARY_KEY]:JSON.stringify(data),[LEGACY_KEY]:'old value'})),data)
  assert.throws(()=>readLibrary(storage({[LIBRARY_KEY]:JSON.stringify({...data,current:'unknown'})})),/Missing/)
})

test('map and project files open as independent copies',()=>{
  const p=project(examples[1].map,examples[1].scenarios)
  const copy=importProject(JSON.stringify(portable(p)))
  assert.notEqual(p.id,copy.id)
  assert.deepEqual(portable(copy),portable(p))
  assert.deepEqual(importProject(JSON.stringify(p.map)).scenarios,[])
})

test('invalid scenarios or forged project fields are rejected',()=>{
  const p=portable(project(demo,examples[0].scenarios))
  for(const bad of [{...p,computed:true},{...p,scenarios:[p.scenarios[0],p.scenarios[0]]},
      {...p,scenarios:[{id:'x',name:'x',decisions:{labs:'supported'}}]},
      {...p,scenarios:[{id:'x',name:'',decisions:{}}]}, {...p,scenarios:null}]){
    assert.throws(()=>importProject(JSON.stringify(bad)))
  }
})

test('notes and web references round-trip. Invalid source schemes and credentials fail validation',()=>{
  const map=structuredClone(demo)
  map.arguments[0].note='Reasoning notes'
  map.statements[0].source='https://example.com/reading'
  assert.deepEqual(validateMap(map),map)
  for(const source of ['javascript:alert(1)','file:///x','https://user:password@example.com','data:text/plain,hello']){
    map.arguments[1].source=source
    assert.throws(()=>validateMap(map),/source URL/)
  }
})

test('a stale tab cannot replace the saved library with an older snapshot',()=>{
  const values: Record<string,string>={}
  const local={...storage(values),setItem:(key:string,item:string)=>{values[key]=item}}
  const first=readLibrary(local)
  const second=readLibrary(local)
  const written=writeLibrary(local,null,first)
  assert.ok(written)
  assert.equal(writeLibrary(local,null,second),null)
  assert.deepEqual(readLibrary(local),first)
  assert.ok(writeLibrary(local,written,second))
  assert.deepEqual(readLibrary(local),second)
})

test('project file picker checks size before reading and validates file contents',async()=>{
  const {readProjectFile}=await import('../src/library.ts')
  const state=portable(project(demo,examples[0].scenarios))
  const json=JSON.stringify(state)
  assert.deepEqual(portable(await readProjectFile(new Blob([json]))), state)
  await assert.rejects(readProjectFile(new Blob(['not JSON'])),/Invalid JSON/)
  await assert.rejects(readProjectFile({
    size:16*1024*1024+1, text:async()=>assert.fail('the oversized file should not be read'),
  }),/16 MiB/)
})
