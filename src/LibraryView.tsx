import { useRef, useEffect, useState, type ReactNode } from 'react'
import { ArrowRight, Check, ChevronRight, Copy, Files, LibraryBig, Plus, Search, Trash2, X } from 'lucide-react'
import type { ArgumentMap } from './model.ts'
import { type Library, project, type Project } from './library.ts'
import { Illustration, exampleScene } from './Illustration.tsx'
import { examples, featuredDebates } from './examples.ts'
import { useEditor } from './editor.ts'
import { Activity, ArgLabel, IconButton, NodeLabel, StatusTag } from './common.tsx'
import { CARD_H, CARD_W } from './layout.ts'
import { routes } from './geometry.ts'

export function Thumbnail({map}:{map:ArgumentMap}) {
  if (!map.statements.length) return <Files size={25}/>
  const points = new Map(map.statements.map(s => [s.id,s.position]))
  const xs = map.statements.map(s=>s.position.x), ys = map.statements.map(s=>s.position.y)
  const l=Math.min(...xs), t=Math.min(...ys)
  return <svg aria-hidden="true" viewBox={[l-22,t-22,Math.max(...xs)-l+CARD_W+44,Math.max(...ys)-t+CARD_H+44].join(' ')}>
    {[...routes(map,points)].map(([id,r])=><path key={id} fill="none" stroke="currentColor" opacity=".55" strokeWidth={12} d={r.path}/>)}
    {map.statements.map(n=><g key={n.id} transform={'translate('+n.position.x+' '+n.position.y+')'}>
      <rect width={CARD_W} height={CARD_H} rx="28" fill="white" stroke="currentColor" strokeWidth="8" />
      <rect x="23" y="22" width="54" height="20" rx="8" fill="currentColor" opacity={n.kind==='claim' ? 1 : .4}/>
      <path d="M25 73H207M25 102H159" fill="none" strokeWidth="12" stroke="currentColor" opacity=".35"/>
    </g>)}
  </svg>
}

function Sheet({ title, children, close, kind }:{title:string, children:ReactNode, close:()=>void, kind:string}) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(()=>{
    const el=dialog.current!
    el.showModal()
    el.querySelector('input')?.focus()
    return ()=>el.close()
  },[])
  return <dialog className={'sheet ' + kind} ref={dialog} aria-label={title} onCancel={close} onClick={e=>{
    if(e.target===dialog.current)close()
  }}>
    <div>
      <div className="dialog-title"><h2>{title}</h2><IconButton label="Close dialog" onClick={close}><X/></IconButton></div>
      {children}
    </div>
  </dialog>
}

export function LibraryView({ library, close, enter, remove, create, startExamples }:{
  library:Library, close:()=>void, enter:(p:Project)=>void, remove:(id:string)=>void, create:()=>void, startExamples:boolean
}) {
  const [everyday, setEveryday] = useState(false)
  const [samples,setSamples] = useState(startExamples)
  const [deleting,del] = useState('')
  return <Sheet title="Map library" close={close} kind="library-sheet">
    <div className="library-bar">
      <button aria-pressed={!samples} onClick={()=>setSamples(false)}><Files size={16}/>Your maps <span className="count">{library.projects.length}</span></button>
      <button aria-pressed={samples} onClick={()=>setSamples(true)}><LibraryBig size={16}/>Examples</button>
      <button className="btn primary" onClick={create}><Plus/>New map</button>
    </div>
    {samples && <div className="library-kinds" role="group" aria-label="Example category">
      <button aria-pressed={!everyday} onClick={()=>setEveryday(false)}>Ethics &amp; policy</button>
      <button aria-pressed={everyday} onClick={()=>setEveryday(true)}>Everyday debates</button>
    </div>}
    {samples ? <div className="examples">
      {(everyday?examples:featuredDebates).map((e,i)=><button className={'example '+(everyday?'sample':'policy')+i} key={e.id} onClick={()=>enter(project(e.map,e.scenarios))}>
        <span className="cover"><Illustration scene={exampleScene(e.id)}/></span>
        <span className="example-name">{e.map.title}</span>
        <span className="example-info">{e.description}</span>
        <small>{e.map.statements.length} statements · {e.map.arguments.length} arguments</small>
        <b>Open a copy <ArrowRight size={15}/></b>
      </button>)}
    </div> : <div className="project-list">
      {library.projects.map(p=><div key={p.id} className="project-row">
        {deleting===p.id ? <>
          <div>Delete <b>{p.map.title}</b> and its saved scenarios? This cannot be undone.</div>
          <button className="btn" onClick={()=>del('')}>Cancel</button>
          <button className="btn danger" onClick={()=>{del('');remove(p.id)}}>Delete map</button>
        </> : <>
          <button className="project-entry" onClick={()=>enter(p)}>
            <span className="thumb"><Thumbnail map={p.map}/></span>
            <span><b>{p.map.title}</b><small>{p.map.statements.length} statements · {p.scenarios.length} scenarios</small></span>
            {p.id===library.current && <span className="current-project"><Check size={14}/>Open</span>}
          </button>
          <IconButton label={'Duplicate '+p.map.title} onClick={()=>enter(project({...p.map,title:p.map.title.slice(0,72)+' (copy)'},p.scenarios))}><Copy/></IconButton>
          <IconButton label={'Delete '+p.map.title} disabled={p.id===library.current} onClick={()=>del(p.id)}><Trash2/></IconButton>
        </>}
      </div>)}
      <button className="browse-examples" onClick={()=>setSamples(true)}><LibraryBig size={17}/>Browse example maps<ChevronRight size={16}/></button>
    </div>}
    <p className="library-hint">{samples ? 'Each fictional case opens as a new map with three scenarios. Select a statement to read its reasoning notes.' : 'Stored in this browser. Export a project to back up its map and scenarios.'}</p>
  </Sheet>
}

export function SearchView({close}:{close:()=>void}) {
  const { map, statuses, active, numbers, inspectOnMap } = useEditor()
  const [term,query]=useState('')
  const [cursor,mark]=useState(0)
  const hits=[...map.statements,...map.arguments].filter(n=>{
    const text = 'label' in n ? n.label + (active.has(n.id)? ' active':' inactive') : n.text+' '+statuses.get(n.id)
    const code = ('label' in n ? 'A' : n.kind==='claim'?'C':'P')+numbers.get(n.id)
    const line=[text,code,n.kind,n.note,n.source].join(' ').toLowerCase()
    return term.toLowerCase().trim().split(/\s+/).every(word=>line.includes(word))
  })
  const choose=(id:string)=>{close();inspectOnMap(id)}
  useEffect(()=>{document.querySelector('.hit.highlighted')?.scrollIntoView({block:'nearest'})},[cursor,term])
  return <Sheet title="Find on map" close={close} kind="search-sheet">
    <label className="find-field"><Search size={17}/><input aria-label="Search map" placeholder="Search statements, arguments, notes or IDs…" value={term}
      onChange={e=>{query(e.target.value);mark(0)}} onKeyDown={e=>{
        if (!hits.length) return
        if(e.key==='Enter'){e.preventDefault();choose(hits[cursor].id)}
        if(e.key==='ArrowDown'||e.key==='ArrowUp'){
          e.preventDefault()
          mark((cursor+(e.key==='ArrowDown'?1:-1)+hits.length)%hits.length)
        }
      }}/></label>
    <div className="hits">
      {hits.map((item,i)=><button className={'hit'+(i===cursor?' highlighted':'')} key={item.id} onClick={()=>choose(item.id)}>
        {'label' in item ? <><ArgLabel arg={item}/><b>{item.label}</b><Activity active={active.has(item.id)}/></>
          : <><NodeLabel node={item}/><b>{item.text}</b><StatusTag status={statuses.get(item.id)!}/></>}
      </button>)}
      {!hits.length && <p>No matches on this map.</p>}
    </div>
    <p className="library-hint">{hits.length} results · Use the arrow keys to navigate and Enter to inspect.</p>
  </Sheet>
}
