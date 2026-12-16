import { Pictogram, suggestIcon } from './Pictogram.tsx'
import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { PointerEvent as ReactPointer } from 'react'
import { LayerMenu, MiniMap, useLayer, type Layer } from './GraphTools.tsx'
import { BookOpen, Map as MiniIcon, Pencil, MousePointer2, WandSparkles, Maximize, Minus, Plus } from 'lucide-react'
import { useEditor } from './editor.ts'
import { ArgLabel, DecisionSelect, IconButton, NodeLabel, StatusTag } from './common.tsx'
import { CARD_H, CARD_W } from './layout.ts'
import { fit, rescale, routes, type Camera, type Bounds } from './geometry.ts'
import { isPassing, type Point } from './model.ts'

type Drag = { pointer: number, item?: string, start: Point, origin: Point, moved: boolean }
const origin: Camera = {x: 0, y: 0, zoom: 1}

export function Graph() {
  const { map, numbers, selected, select, focusRequest, open, move, arrange, trace, statuses, active, panel } = useEditor()
  const surface = useRef<HTMLDivElement>(null)
  const [size, resize] = useState<Bounds>({w:0, h:0})
  const [camera, setCamera] = useState(origin)
  const drag = useRef<Drag | null>(null)
  // A touch generates a click after pointerup. Opening the inspector early
  // would let that click hit a control that just appeared under the finger.
  const pendingSelection = useRef<string | undefined>(undefined)
  const [preview, setPreview] = useState<{id:string, position:Point} | null>(null)
  const touches = useRef(new Map<number, Point>())
  const [panning, setPanning] = useState(false)
  const [hover, setHover] = useState('')
  const [mode, setMode] = useState<Layer>('all')
  const [mini, showMini] = useState(()=>matchMedia('(min-width: 1100px) and (min-height: 690px)').matches)
  const [link,setLink]=useState<{id:string, from:Point, to:Point, dest?:string}>()
  const relevant=useLayer(mode)
  const dim=(key:string)=>relevant&&!relevant.has(key)?' dimmed':''
  const points = useMemo(() => {
    const p = new Map(map.statements.map(n => [n.id, n.position]))
    if (preview) p.set(preview.id, preview.position)
    return p
  }, [map, preview])
  const paths = useMemo(() => routes(map, points), [map, points])
  const fitted = fit([...points.values()], size)
  const minimum = Math.min(0.25, fitted.zoom)
  const { zoom, x, y } = camera
  const overview = zoom < 0.52
  const grid = Math.round(Math.max(11, Math.min(32, zoom*20))) + 'px'
  const impact = trace?.impact
  const changed = panel === 'changes' && impact
  const hasPanel = panel !== 'closed'
  const hovered=map.arguments.find(a=>a.id===hover)
  const point=paths.get(hover)?.junction
  const blocked=hovered?.inputs.filter(id=>!isPassing(statuses.get(id)!))??[]
  useLayoutEffect(()=>{
    if (panel==='changes')setMode('all')
  },[panel,trace])
  useLayoutEffect(() => {
    const observer = new ResizeObserver(([event]) => {
      const {width:w, height:h} = event.contentRect
      resize({ w, h })
    })
    observer.observe(surface.current!)
    return () => observer.disconnect()
  }, [])

  // Preserve an intentional pan/zoom during edits. Refit on explicit fit or viewport changes.
  useLayoutEffect(() => { setCamera(fitted) }, [size])
  useLayoutEffect(() => {
    const { id } = focusRequest
    if (!id) { setCamera(fitted); return }
    const p = points.get(id)
    const center = p ? { x: p.x + CARD_W/2, y: p.y + CARD_H/2 } : paths.get(id)?.junction
    if (!center) return
    const sx = center.x * zoom + x, sy = center.y * zoom + y
    if (sx < CARD_W/2 * zoom || sy < CARD_H/2 * zoom || sx > size.w - CARD_W/2 * zoom || sy > size.h - CARD_H/2 * zoom || overview) {
      const z = Math.max(0.88, zoom)
      setCamera({zoom: z, x: size.w/2 - center.x * z, y: size.h/2 - center.y * z})
    }
  }, [focusRequest])

  useLayoutEffect(() => {
    const root = surface.current!
    const wheel = (e: WheelEvent) => {
      e.preventDefault()
      if (drag.current) return
      const rect = root.getBoundingClientRect()
      const amount = e.deltaY * (e.deltaMode === 1 ? 15 : 1)
      const factor = Math.exp(Math.min(.4, Math.max(-.4, -amount * (e.ctrlKey ? .009 : .002))))
      setCamera(c => rescale(c, factor, {x:e.clientX-rect.left, y:e.clientY-rect.top}, minimum))
    }
    root.addEventListener('wheel', wheel, {passive:false})
    return () => root.removeEventListener('wheel', wheel)
  }, [minimum])

  function begin(event: ReactPointer) {
    pendingSelection.current = undefined
    if (event.pointerType === 'touch') {
      touches.current.set(event.pointerId, {x:event.clientX,y:event.clientY})
      if (touches.current.size > 1) {
        drag.current = null
        setPreview(null)
        setLink(undefined)
        setPanning(false)
        event.currentTarget.setPointerCapture(event.pointerId)
        return
      }
    }
    if (event.button !== 0 || !event.isPrimary || drag.current) return
    const target = event.target as Element
    if (target.closest('button, select, label, .edge-hit')) return
    const item = target.closest<HTMLElement>('[data-node]')?.dataset.node
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = {pointer:event.pointerId, item, start:{x:event.clientX, y:event.clientY}, origin: item ? points.get(item)! : camera, moved:false}
  }

  function mouseMove(event: ReactPointer) {
    const fingers = touches.current
    if (fingers.has(event.pointerId)) {
      const old = fingers.get(event.pointerId)!
      const next = { x:event.clientX, y:event.clientY }
      fingers.set(event.pointerId, next)
      if(fingers.size===2) {
        const other=Array.from(fingers.values()).find(p=>p!==next)!
        const b=surface.current!.getBoundingClientRect()
        const anchor={x:(old.x+other.x)/2-b.left,y:(old.y+other.y)/2-b.top}
        const ratio=Math.hypot(next.x-other.x,next.y-other.y) / Math.max(1,Math.hypot(old.x-other.x,old.y-other.y))
        setCamera(c=>{
          const z=rescale(c,ratio,anchor,minimum)
          return {...z,x:z.x+(next.x-old.x)/2,y:z.y+(next.y-old.y)/2}
        })
        return
      }
    }
    const d = drag.current
    if (!d || d.pointer !== event.pointerId) return
    const dx = event.clientX - d.start.x, dy = event.clientY - d.start.y
    if (!d.moved && Math.hypot(dx, dy) < 4) return
    d.moved = true
    if (d.item) setPreview({id:d.item, position:{ x:d.origin.x + dx/zoom, y:d.origin.y + dy/zoom }})
    else {
      setPanning(true)
      setCamera({zoom, x:d.origin.x + dx, y:d.origin.y + dy})
    }
  }

  function end(event: ReactPointer) {
    touches.current.delete(event.pointerId)
    const d = drag.current
    if (!d || d.pointer !== event.pointerId) return
    if (event.type === 'pointerup' && d.item) {
      if (!d.moved) pendingSelection.current = d.item
      else if (preview) move(d.item, preview.position)
    }
    setPreview(null)
    setPanning(false)
    drag.current = null
  }

  function destination(clientX:number,clientY:number){
    const el=document.elementFromPoint(clientX,clientY)
    return el?.closest<HTMLElement>('[data-node].claim')?.dataset.node
  }
  function scale(factor:number) {
    setCamera(c => rescale(c, factor, {x:size.w/2, y:size.h/2}, minimum))
  }
  return <>
    <div className={'graph' + (overview ? ' overview' : '') + (panning ? ' panning' : '')} ref={surface}
      style={{backgroundPosition:x + 'px ' + y + 'px', backgroundSize:grid + ' ' + grid}}
      onClick={()=>{
        const id = pendingSelection.current
        pendingSelection.current = undefined
        if (id) select(id)
      }}
      onPointerDown={begin} onPointerMove={mouseMove} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end}>
      <div className="world" style={{transform:'translate(' + x + 'px,' + y + 'px) scale(' + zoom + ')', visibility:size.w ? 'visible' : 'hidden'}}>
        <svg className="wires" width="1" height="1" aria-hidden="true">
          {map.arguments.map(arg => {
            const { path, start, end:tip, side } = paths.get(arg.id)!
            const lit = selected === arg.id || hover === arg.id
            const affected = changed && impact.changedArguments.has(arg.id)
            return <g key={arg.id} className={'wire ' + arg.kind + (active.has(arg.id) ? '' : ' off') + (lit ? ' lit' : '') + dim(arg.id)}>
              {(lit || affected) && <path d={path} className="halo"/>}
              <path d={path} className="line"/>
              {start.map((p, i) => <circle key={i} cx={p.x + (p.x < paths.get(arg.id)!.junction.x ? 2 : -2)} cy={p.y} r={4.5}/>)}
              <path className="arrow" d={'M' + tip.x + ',' + tip.y + 'l' + (-9*side) + ' -5.5v11Z'}/>
              <path d={path} className="edge-hit" onClick={() => select(arg.id)} onPointerEnter={() => setHover(arg.id)} onPointerLeave={() => setHover('')}/>
            </g>
          })}
          {link&&<path className="link-preview" d={'M'+link.from.x+' '+link.from.y+'L'+link.to.x+' '+link.to.y}/>}
        </svg>
        {map.statements.map(node => {
          const p = points.get(node.id)!
          const change = changed && impact.changes.find(c => c.id === node.id)
          const highlight = change ? (change.before === change.after ? ' steady' : ' altered') :
            changed && impact.changedPremises.has(node.id) ? ' altered' : ''
          return <article key={node.id} data-node={node.id} className={'node ' + node.kind + (selected === node.id && panel !== 'changes' ? ' selected' : '') +
            highlight + (link?.dest===node.id && link.id!==node.id?' receiver':'') + dim(node.id) + (preview?.id === node.id ? ' dragging' : '')}
            style={{ left:p.x, top:p.y, width:CARD_W, height:CARD_H }}>
            {overview ? <div className="card-overview" title={node.text}>
              <Pictogram name={node.icon ?? suggestIcon(node)} size={108}/>
              <b>{node.kind === 'premise' ? 'P' : 'C'}{numbers.get(node.id)}</b>
              <StatusTag status={statuses.get(node.id)!}/>
            </div> : <>
              <div className="node-top"><NodeLabel node={node}/>
                <IconButton label={'Edit ' + node.text} onClick={() => open({type:node.kind, node})}><Pencil/></IconButton>
              </div>
              <div className="node-text" title={node.text}>{node.text}</div>
              <div className="node-bottom">
                {node.kind === 'premise' ? <DecisionSelect node={node}/> : <StatusTag status={statuses.get(node.id)!}/>}
                {!change && (node.note||node.source) && <span className="annotation-badge" title="Notes available"><BookOpen size={15}/></span>}
                {change && <span className="change-hint">{change.before === change.after ? 'Unchanged' : 'Changed'}</span>}
              </div>
              <button className="connector" aria-label={'Connect from '+node.text} title="Drag to a claim or click to connect"
                onPointerDown={e=>{
                  if(e.button!==0||drag.current)return
                  e.currentTarget.setPointerCapture(e.pointerId)
                  const from={x:p.x+CARD_W,y:p.y+CARD_H/2}
                  setLink({id:node.id,from,to:from})
                }}
                onPointerMove={e=>{
                  if(!link||link.id!==node.id||!e.currentTarget.hasPointerCapture(e.pointerId))return
                  const bounds=surface.current!.getBoundingClientRect()
                  const to={x:(e.clientX-bounds.left-x)/zoom,y:(e.clientY-bounds.top-y)/zoom}
                  setLink({...link,to,dest:destination(e.clientX,e.clientY)})
                }}
                onPointerUp={e=>{
                  if(link?.id!==node.id)return
                  setLink(undefined)
                  const dest=destination(e.clientX,e.clientY)
                  if(dest&&dest!==node.id)open({type:'argument',input:node.id,target:dest})
                  else if(Math.hypot(link.from.x-link.to.x,link.from.y-link.to.y)*zoom<8)open({type:'argument',input:node.id})
                }} onLostPointerCapture={()=>setLink(undefined)}
                onClick={e=>{if(e.detail===0)open({type:'argument',input:node.id})}}><Plus size={15}/></button>
            </>}
            <button className="sr-only" aria-label={'Inspect ' + node.text} onClick={() => select(node.id)}/>
          </article>
        })}
        {map.arguments.map(arg => {
          const p = paths.get(arg.id)!.junction
          const title = arg.label + ' · ' + arg.kind + (active.has(arg.id) ? ' · active' : ' · inactive')
          return <button key={arg.id} className={'junction ' + arg.kind + (active.has(arg.id) ? '' : ' off') +
            (selected === arg.id || hover === arg.id || (changed && impact.changedArguments.has(arg.id)) ? ' lit' : '')+dim(arg.id)}
            style={{left:p.x, top:p.y}} aria-label={'Inspect argument ' + title} onClick={() => select(arg.id)}
            onPointerEnter={() => setHover(arg.id)} onPointerLeave={() => setHover('')}>
            {arg.inputs.length > 1 && <span className="joint">AND</span>}<ArgLabel arg={arg}/>
          </button>
        })}
      </div>
    </div>
    {overview && size.h > 500 && y + Math.min(...Array.from(points.values(),p=>p.y)) * zoom > 145 &&
      <div className="overview-hint"><MousePointer2 size={16}/>Select a card to read it</div>}
    {hovered && point && !link && !drag.current && <div className="hover-info surface" role="tooltip"
      style={{left: Math.min(size.w-122,Math.max(122,x+point.x*zoom)),top:y+point.y*zoom+(y+point.y*zoom>170?-22:26), transform:y+point.y*zoom>170?'translate(-50%,-100%)':'translateX(-50%)'}}>
      <b>{hovered.label}</b>
      <span>{hovered.kind==='support'?'Support':'Objection'} · {active.has(hovered.id)?'Active':'Inactive'}</span>
      <small>{blocked.length? 'Blocked by '+blocked.map(id=>map.statements.find(n=>n.id===id)!.text).join(' · ') :
        hovered.inputs.length===1?'The required input passes.':'All '+hovered.inputs.length+' required inputs pass.'}</small>
    </div>}
    {map.statements.length === 0 && <div className="empty-map">
      <Pictogram name="bulb" size={56}/><h2>Start with a premise</h2><p>Add a statement whose effect you want to test.</p>
      <button className="btn primary" onClick={() => open({type:'premise'})}><Plus/>Add premise</button>
    </div>}
    <div className={'graph-actions'+(!hasPanel?' shifted':'')}>
    <LayerMenu value={mode} set={setMode}/>
    <button className="btn surface arrange" disabled={!map.statements.length} onClick={arrange} aria-label="Auto layout" title="Auto layout"><WandSparkles/><span>Auto layout</span></button>
    </div>
    {mini&&<MiniMap camera={camera} points={points} paths={paths} size={size} pan={p=>setCamera({...camera,...p})}/>}
    <div className="zoom-controls surface">
      <IconButton label="Zoom out" disabled={zoom <= minimum} onClick={() => scale(1/1.2)}><Minus/></IconButton>
      <button className="percent" title="Actual size" onClick={() => scale(1/zoom)}>{Math.round(zoom*100)}%</button>
      <IconButton label="Zoom in" disabled={zoom >= 2.2} onClick={() => scale(1.2)}><Plus/></IconButton>
      <span className="separator"/>
      <IconButton className={mini?'tinted':''} label="Toggle minimap" onClick={()=>showMini(!mini)}><MiniIcon/></IconButton>
      <button className="icon-btn fit-map" aria-label="Fit map" title="Fit map" onClick={() => setCamera(fitted)}><Maximize/>{!overview && fitted.zoom < .52 && size.w < 650 && !mini && <span>Fit map</span>}</button>
    </div>
    <div className="legend" role="group" aria-label="Highlight connections">
      {(['support','objection','inactive'] as const).map(layer=><button key={layer} title={mode===layer?'Show all connections':'Highlight '+layer+' connections'}
        aria-pressed={mode===layer} onClick={()=>setMode(mode===layer?'all':layer)}>
        <i className={layer}/>{layer==='support'?'Support':layer==='objection'?'Objection':'Inactive'}
      </button>)}
    </div>
  </>
}
