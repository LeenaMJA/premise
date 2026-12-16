import { Activity, useEffect, useLayoutEffect, useRef, useState, useMemo } from 'react'
import { createRoot } from 'react-dom/client'
import { AlertCircle, ArrowDownToLine, ArrowUpFromLine, House, MessagesSquare, BookOpen, HardDrive, CircleHelp, FilePlus2, GitFork, Lightbulb, List, Workflow, PanelRightOpen, Pencil, Plus, Redo2, Target, Undo2, X, FolderOpen, SlidersHorizontal, Files, FileJson, FileText, Package, Search, Moon, Sun, LibraryBig } from 'lucide-react'
import { LIMITS, type ArgumentMap, type Decision, type Point } from './model.ts'
import { EditorContext, inspect, type Modal, type Panel, type Trace } from './editor.ts'
import { compareMaps } from './changes.ts'
import { IconButton, Menu } from './common.tsx'
import { Dialog, type Edit } from './Dialogs.tsx'
import { arrange } from './layout.ts'
import { Inspector } from './Inspector.tsx'
import { ListView } from './ListView.tsx'
import { Graph } from './Graph.tsx'
import { readProjectFile, loadLibrary, writeLibrary, portable, project, type Library, type Project } from './library.ts'
import { LibraryView, SearchView } from './LibraryView.tsx'
import { Scenarios } from './Scenarios.tsx'
import { applySnapshot, captureScenario, type Scenario } from './scenarios.ts'
import { applyFlips, type Flip } from './analysis.ts'
import { report } from './report.ts'
import './styles.css'
import './workspace.css'
import './canvas.css'
import './panels.css'
import { Brand } from './Brand.tsx'
import { appeals } from './appeals.ts'
import { discussionURL } from './discussion-link.ts'
import { Home, type Launch } from './Home.tsx'

type Entry = Edit & { before: ArgumentMap }

function defaultId(map: ArgumentMap) {
  return map.statements.findLast(s => s.kind === 'claim')?.id ?? map.statements[0]?.id
}

function download(p:Project, format:'map'|'project'|'report') {
  const {map,scenarios}=p
  const reading = format === 'report'
  const data=format === 'map' ? map : portable(p)
  let value=reading ? report(map,scenarios) : JSON.stringify(data,null,2)
  if (!reading && new TextEncoder().encode(value).length > 1024*1024) value=JSON.stringify(data)
  const blob = new Blob([value], { type: reading ? 'text/html;charset=utf-8' : 'application/json' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = (map.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'map') + (reading ? '-report.html' : format === 'project' ? '-project.json' : '.json')
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 30000)
}

function App() {
  const [initial] = useState(loadLibrary)
  const [inEditor, setInEditor] = useState(location.hash === '#editor')
  const [launch, request] = useState<Launch | null>(null)
  useLayoutEffect(() => {
    function navigate() {
      setInEditor(location.hash === '#editor')
    }
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [])
  const raw = useRef(initial.raw)
  const [library, setLibrary] = useState(initial.library)
  const [saved,setSaved] = useState(!initial.warning)
  const [warning,warn]=useState(initial.warning)
  const [dark,setDark] = useState(()=>{
    try {return localStorage.getItem('premise.theme')==='dark'} catch {return false}
  })
  useLayoutEffect(()=>{
    document.documentElement.dataset.theme=dark?'dark':'light'
    try {localStorage.setItem('premise.theme',dark?'dark':'light')} catch { /* session only */ }
  },[dark])
  function store(next:Library){
    setLibrary(next)
    if(initial.warning) return
    try {
      const stored=writeLibrary(localStorage,raw.current,next)
      if (stored===null) {
        setSaved(false)
        warn('This library changed in another tab. Edits here are unsaved. Export your projects here before reloading to see the newer library.')
        return
      }
      raw.current=stored
      setSaved(true)
      warn('')
    } catch {
      setSaved(false)
      warn('Could not save your library in this browser. Export your projects before closing.')
    }
  }
  function start(action: Launch) {
    if (action.type === 'example') {
      const next = project(action.map, action.scenarios)
      // Do not add a second copy of the starting map on first visit.
      const first = library.projects[0]
      const replaceStarter = raw.current === null && saved && first.map === appeals.map && action.map.title === appeals.map.title
      store({current: next.id, projects: replaceStarter ? [next] : [next, ...library.projects]})
    } else request(action)
    location.hash = 'editor'
  }

  const toggleTheme = () => setDark(!dark)
  // Keep the draft and undo stack across site navigation. Activity suspends
  // shortcuts, observers and open dialogs when the editor is not on screen.
  return <>
    <Activity mode={inEditor ? 'hidden' : 'visible'}>
      <Home {...{start,dark,toggleTheme}}/>
    </Activity>
    <Activity mode={inEditor ? 'visible' : 'hidden'}>
      <div className="editor-shell">
        <Workspace key={library.current} {...{library,store,saved,warning,warn,dark,toggleTheme,launch}}
          consumed={()=>request(null)}/>
      </div>
    </Activity>
  </>
}

type WorkspaceProps = {
  launch:Launch | null, consumed:()=>void,
  library:Library, store:(l:Library)=>void, saved:boolean,
  warning:string, warn:(s:string)=>void, dark:boolean, toggleTheme:()=>void
}
type View = 'map' | 'list' | 'scenarios'

function Workspace({library,store,saved,warning,warn,dark,toggleTheme,launch,consumed}: WorkspaceProps) {
  const current = library.projects.find(p=>p.id===library.current)!
  const {map,scenarios} = current
  const [sheet,show] = useState<'library'|'examples'|'search'|null>(null)
  const [preview,setPreview] = useState<Scenario>()
  const [view,switchView] = useState<View>(() => matchMedia('(max-width: 620px)').matches ? 'list' : 'map')
  const [visited,markVisited] = useState(false)
  const list = view==='list'
  const scenariosOpen = view==='scenarios'
  function go(next:View) {
    if (next==='scenarios') markVisited(true)
    switchView(next)
    if (matchMedia('(max-width: 820px)').matches) showPanel('closed')
  }
  function update(next:Project) {
    store({...library,projects:library.projects.map(p=>p.id===current.id?next:p)})
  }
  function enter(next:Project) {
    show(null)
    if(next.id===current.id)return
    const projects=library.projects.some(p=>p.id===next.id)?library.projects:[next,...library.projects]
    store({current:next.id,projects})
  }
  function saveScenario(s:Scenario){
    const exists=scenarios.some(old=>old.id===s.id)
    update({...current,scenarios:exists?scenarios.map(old=>old.id===s.id?s:old):[...scenarios,s]})
  }
  function removeScenario(id:string) {
    update({...current,scenarios:scenarios.filter(old=>old.id!==id)})
  }
  function applyScenario(s:Scenario){
    switchView('map')
    commit({map:applySnapshot(map,s),summary:'Applied “'+s.name+'”',fit:true})
  }
  function tryChanges(name:string,flips:Flip[]){
    setPreview(captureScenario(applyFlips(map,flips),name))
    go('scenarios')
  }
  function inspectOnMap(id:string){
    switchView('map')
    select(id)
  }
  const [undo, setUndo] = useState<Entry[]>([])
  const [redo, setRedo] = useState<Entry[]>([])
  const [trace, setTrace] = useState<Trace | null>(null)
  const [selected, setSelection] = useState(defaultId(map))
  const [panel, showPanel] = useState<Panel>(() => matchMedia('(max-width: 1060px)').matches ? 'closed' : 'inspector')
  const [modal, open] = useState<Modal | null>(null)
  useLayoutEffect(()=>{
    if(!launch) return
    show(null)
    open(null)
    if (launch.type==='library') show('library')
    else if (launch.type!=='example') open(launch)
    consumed()
  },[launch])
  const [focusRequest, focus] = useState<{id?:string}>({})
  const [announcement, announce] = useState('')
  const file = useRef<HTMLInputElement>(null)
  const area = useRef<HTMLElement>(null)
  const isOpen = !scenariosOpen && panel !== 'closed'
  useLayoutEffect(() => {
    if (!isOpen) return
    const narrow = matchMedia('(max-width: 820px)')
    const work = area.current!
    let previous: HTMLElement | null = null
    const sync = () => {
      if (narrow.matches) {
        previous = document.activeElement as HTMLElement
        work.inert = true
        document.querySelector<HTMLElement>('.panel-tabs [aria-pressed=true]')?.focus()
      } else {
        work.inert = false
      }
    }
    sync()
    narrow.addEventListener('change', sync)
    return () => {
      narrow.removeEventListener('change', sync)
      work.inert = false
      if (narrow.matches) {
        const fallback = document.querySelector<HTMLElement>('.view-switch [aria-pressed=true]')
        ;(previous?.isConnected && previous !== document.body ? previous : fallback)?.focus()
      }
    }
  }, [isOpen])
  const details = useMemo(() => inspect(map), [map])
  useEffect(() => { document.title = map.title + ' · Premise' }, [map.title])

  function select(id: string) {
    setSelection(id)
    showPanel('inspector')
    focus({ id })
  }

  function apply(edit: Edit) {
    const next = edit.map
    const chosen = edit.selected ?? selected
    const id = chosen && [...next.statements, ...next.arguments].some(item => item.id === chosen)
      ? chosen : defaultId(next)
    update({...current,map:next})
    open(null)
    setSelection(id)
    let message = edit.summary
    if (!edit.presentationOnly) {
      const impact = compareMaps(map, next)
      if (impact.changedArguments.size || impact.changedPremises.size) {
        setTrace({ before: map, impact, summary: edit.summary })
        if (impact.changes.length || [...impact.changedPremises].some(key =>
          details.byId.has(key) && next.statements.some(n => n.id === key))) {
          showPanel('changes')
          for (const change of impact.changes) {
            message += '. ' + next.statements.find(n => n.id === change.id)?.text +
              (change.before === change.after ? ' Still ' : ' Now ') + change.after
          }
        } else if (edit.selected) showPanel('inspector')
      } else {
        // A text change or the deletion of an isolated claim can invalidate an old explanation.
        setTrace(null)
        if (edit.selected || panel === 'changes') showPanel('inspector')
      }
    }
    if (edit.fit) focus({})
    announce(message)
  }

  function commit(edit: Edit) {
    if (edit.replace) {
      enter(edit.replace === true ? project(edit.map) : edit.replace)
      return
    }
    if (JSON.stringify(map) === JSON.stringify(edit.map)) {open(null);return}
    setUndo([...undo.slice(-49), { ...edit, before: map }])
    setRedo([])
    apply(edit)
  }

  function step(back: boolean) {
    const from = back ? undo : redo
    const edit = from.at(-1)
    if (!edit || modal) return
    if (back) {
      setUndo(undo.slice(0, -1))
      setRedo([...redo, edit])
    } else {
      setRedo(redo.slice(0, -1))
      setUndo([...undo, edit])
    }
    apply({ ...edit, map: back ? edit.before : edit.map, summary: (back ? 'Undo · ' : 'Redo · ') + edit.summary })
  }

  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (modal || sheet || event.defaultPrevented) return
      const el = event.target as HTMLElement
      if (el.matches('input,textarea,select,[contenteditable]')) return
      if (event.key === '/' || ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k')) {
        event.preventDefault()
        show('search')
      } else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
        event.preventDefault()
        step(!event.shiftKey)
      } else if (event.key === 'Escape' && matchMedia('(max-width: 820px)').matches) {
        showPanel('closed')
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })

  async function importFile(input: File | undefined) {
    if (!input) return
    try {
      open({ type: 'import', project: await readProjectFile(input) })
      warn('')
    } catch (e) {
      warn('Import failed. ' + (e instanceof Error ? e.message : 'Could not open file.'))
    }
  }

  function decide(id: string, decision: Decision) {
    const node = details.byId.get(id)!
    if (node.kind !== 'premise' || node.decision === decision) return
    const statements = map.statements.map(n => n.id === id && n.kind === 'premise' ? { ...n, decision } : n)
    commit({ map: { ...map, statements }, summary: 'Premise ' + details.numbers.get(id) + ' changed to ' + decision, selected: id })
  }

  function move(id: string, p: Point) {
    const bound = (v: number) => Math.max(-LIMITS.coordinate, Math.min(LIMITS.coordinate, Math.round(v)))
    const position = { x: bound(p.x), y: bound(p.y) }
    const statements = map.statements.map(n => n.id === id ? { ...n, position } : n)
    commit({ map: { ...map, statements }, presentationOnly: true, summary: 'Moved a card' })
  }
  return <EditorContext.Provider value={{ ...details, scenarios, saveScenario, removeScenario, applyScenario, tryChanges, inspectOnMap, selected, select, panel, showPanel, trace, open, move, decide,
      focusRequest, arrange: () => { commit({ map: arrange(map), presentationOnly: true, summary: 'Rearranged the map', fit: true }); focus({}) } }}>
    <header className="topbar">
      <div className="identity">
        <Brand/><span className="separator"/>
        <div className="map-title">
          <Menu className="title-btn" label={map.title + ', map options'} button={<span>{map.title}</span>}>
            <button onClick={()=>{location.hash='home'}}><House/>Back to home</button>
            <button onClick={()=>show('library')}><Files/>Map library</button>
            <button onClick={()=>window.open(discussionURL,'_blank','noopener,noreferrer')}><MessagesSquare/>Discussion rooms</button>
            <button onClick={()=>show('examples')}><LibraryBig/>Example maps</button>
            <button onClick={() => open({ type: 'new' })}><FilePlus2/>New map</button>
            <button onClick={() => open({ type: 'rename' })}><Pencil/>Rename map</button>
            <button onClick={toggleTheme}>{dark?<Sun/>:<Moon/>}{dark?'Light theme':'Dark theme'}</button>
            <button onClick={() => open({ type: 'guide' })}><BookOpen/>How support works</button>
          </Menu>
        </div>
        <span role="status" title={saved?'Saved locally':'Export to save'} className={'save-state' + (saved ? '' : ' unsaved')}>
          {saved ? <HardDrive size={17}/> : <AlertCircle size={17}/>}<span>{saved?'Saved locally':'Export to save'}</span>
        </span>
      </div>
      <div className="main-actions">
      <div className="history">
        <IconButton label="Undo" onClick={() => step(true)} disabled={!undo.length}><Undo2/></IconButton>
        <IconButton label="Redo" onClick={() => step(false)} disabled={!redo.length}><Redo2/></IconButton>
      </div>
      <span className="separator"/>
      <input hidden type="file" accept=".json,application/json" ref={file} onChange={e => {
        void importFile(e.target.files?.[0]); e.target.value = ''
      }}/>
      <button className="btn import-action" aria-label="Import JSON" title="Import JSON" onClick={() => file.current?.click()}><ArrowUpFromLine/><span>Import</span></button>
      <Menu label="Export" className="btn export-action" button={<><ArrowDownToLine/><span>Export</span></>}>
        <button aria-label="Map JSON" onClick={()=>download(current,'map')}><FileJson/><span>Map JSON<small>Statements and arguments</small></span></button>
        <button aria-label="Project with scenarios" onClick={()=>download(current,'project')}><Package/><span>Project with scenarios<small>Back up the entire project</small></span></button>
        <button aria-label="Printable report" onClick={()=>download(current,'report')}><FileText/><span>Printable report<small>Read or print the reasoning</small></span></button>
      </Menu>
      <Menu label="Add" className="btn primary add-btn" button={<><Plus size={18}/>Add</>}>
        <button aria-label="Premise" onClick={() => open({ type: 'premise' })}><Lightbulb/><span>Premise<small>An assumption you can change</small></span></button>
        <button aria-label="Claim" onClick={() => open({ type: 'claim' })}><Target/><span>Claim<small>A conclusion you want to test</small></span></button>
        <button aria-label="Argument" onClick={() => open({ type: 'argument' })}><GitFork/><span>Argument<small>Connect reasons to a claim</small></span></button>
      </Menu>
      </div>
    </header>
    <nav className="view-switch" aria-label="Main navigation">
      <button aria-pressed={view==='map'} onClick={() => go('map')}><Workflow/><span>Map</span></button>
      <button aria-pressed={list} onClick={() => go('list')}><List/><span>List</span></button>
      <button aria-pressed={scenariosOpen} onClick={() => go('scenarios')}><SlidersHorizontal/><span>Scenarios</span></button>
      <hr/>
      <button className={'library-toggle'+(saved?'':' storage-alert')} aria-label="Map library" onClick={()=>show('library')}><FolderOpen/><span>Library</span></button>
      <button className="examples-btn" aria-label="Example maps" onClick={()=>show('examples')}><LibraryBig/><span>Examples</span></button>
      <div className="nav-space"/>
      <button className="theme-toggle" aria-label={dark?'Use light theme':'Use dark theme'} onClick={toggleTheme}>{dark?<Sun/>:<Moon/>}<span>{dark?'Light':'Dark'}</span></button>
      <button className="help-btn" onClick={()=>open({type:'guide'})}><CircleHelp/><span>Help</span></button>
    </nav>
    <main className={'workspace ' + (list ? 'listing' : '')}>
      <section ref={area} className="workarea" aria-label="Argument editor">
        {!scenariosOpen && <>
          <div className="view-tools">
            <div className="graph-start">
              <button className="btn surface find-btn" onClick={()=>show('search')} aria-label="Find on map"><Search/><span>Find on map</span><kbd>/</kbd></button>
            </div>
            {panel === 'closed' && <button className="btn surface open-panel" aria-label="Open inspector" onClick={() => showPanel('inspector')}><PanelRightOpen/></button>}
          </div>
          {list ? <ListView/> : <Graph/>}
        </>}
        {visited && <div className="scenario-wrapper" hidden={!scenariosOpen}>
          <Scenarios preview={preview}/>
        </div>}
      </section>
      {isOpen && <Inspector/>}
    </main>
    {sheet === 'search' ? <SearchView close={()=>show(null)}/> :
      sheet && <LibraryView library={library} close={()=>show(null)} startExamples={sheet==='examples'} enter={enter}
        create={()=>{show(null);open({type:'new'})}}
        remove={id=>store({...library,projects:library.projects.filter(p=>p.id!==id||p.id===current.id)})}/>}
    <div role="status" className="sr-only">{announcement}</div>
    {warning && <div role="alert" className="toast"><AlertCircle size={18}/><span>{warning}</span>
      <IconButton label="Dismiss error" onClick={() => warn('')}><X/></IconButton>
    </div>}
    {modal && <Dialog key={modal.type} modal={modal} close={() => open(null)} commit={commit}/>}
  </EditorContext.Provider>
}

createRoot(document.getElementById('root')!).render(<App/>)
