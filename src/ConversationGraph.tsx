import { memo, useCallback, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { ChevronLeft, ChevronRight, GitMerge, Maximize, MessageCircle, MessageCircleQuestion, MessagesSquare, Minus, Plus, Reply, Sparkles, Split } from 'lucide-react'
import { rescale, type Bounds, type Camera } from './geometry.ts'
import { kindNames, stanceNames, type Post } from './forum.ts'
import './conversation-graph.css'

type Props = {
  prompt: string
  posts: Post[]
  selected: string | null
  locked?: boolean
  onSelect: (id: string) => void
  onReply: (id: string) => void
}
type Point = { x:number, y:number }
type Link = { from:string, to:string, kind:Post['kind'], path:string, start:Point, end:Point }
const width = 244, height = 172, stepX = width + 60, stepY = height + 24
const icons = {point: MessageCircle, agree: Plus, challenge: Split, question: MessageCircleQuestion, bridge: GitMerge}
const origin = {x:0,y:0,zoom:1}
const root = ''

// Parents precede replies. Place new responses in the closest available row to
// their parents. Occupied rows never move while a person is reading a thread.
function arrange(posts:Post[], prompt:string) {
  const positions = new Map<string,Point>()
  const edges:Link[] = []
  const columns: Set<number>[] = []
  const direct = posts.filter(post=>!post.parents.length)
  const promptHeight = prompt.length > 98 ? 258 : 200
  positions.set(root,{x:0,y:Math.min(1,Math.max(0,(direct.length-1)/2))*stepY})
  for (const post of posts) {
    const parents = post.parents.map(id=>positions.get(id)!)
    const x = Math.max(0,...parents.map(p=>p.x)) + stepX
    const rows = columns[x/stepX] ??= new Set<number>()
    const aim = parents.length ? Math.round(parents.reduce((y,p)=>y+p.y,0)/parents.length/stepY) : rows.size
    let row = aim
    for(let d=1; rows.has(row); d++) {
      row = aim >= d && !rows.has(aim-d) ? aim-d : aim+d
    }
    rows.add(row)
    positions.set(post.id,{x,y:row*stepY})
  }
  const outgoing = new Map<string,string[]>()
  const inputs = (p:Post) => p.parents.length ? p.parents : [root]
  const byY = (a:string,b:string)=>positions.get(a)!.y-positions.get(b)!.y
  for(const post of posts) for(const id of inputs(post)) {
    const group = outgoing.get(id) ?? []
    group.push(post.id)
    outgoing.set(id,group)
  }
  for (const group of outgoing.values()) group.sort(byY)
  for (const post of posts) {
    const parents = [...inputs(post)].sort(byY)
    parents.forEach((id,index)=>{
      const p=positions.get(id)!, q=positions.get(post.id)!
      const group=outgoing.get(id)!
      const x=p.x+width, y=p.y+(group.indexOf(post.id)-(group.length-1)/2)*Math.min(28,116/group.length)
      const end={x:q.x-2,y:q.y+(index-(parents.length-1)/2)*30}
      const tip=end.x-8
      // A bridge may skip entire generations. Cross through a gutter between
      // rows, with rounded bends in the vacant space either side of the cards.
      const lane=p.y+(p.y>q.y ? -1 : 1)*stepY/2
      const path = q.x-p.x===stepX
        ? `M${x} ${y} C${x+29} ${y} ${tip-29} ${end.y} ${tip} ${end.y}`
        : `M${x} ${y} C${x+40} ${y} ${x+14} ${lane} ${x+50} ${lane} H${tip-40} C${tip-6} ${lane} ${tip-36} ${end.y} ${tip} ${end.y}`
      edges.push({from:id,to:post.id,kind:post.kind,path,start:{x,y},end})
    })
  }
  const points=[...positions.values()]
  const top=Math.min(-height/2,positions.get(root)!.y-promptHeight/2)
  const bottom=Math.max(positions.get(root)!.y+promptHeight/2,...points.map(p=>p.y+stepY/2))
  return { positions, edges, top, bottom, promptHeight, right:Math.max(...points.map(p=>p.x))+width }
}

type Layout = ReturnType<typeof arrange>
function fitAll({top,bottom,right}:Layout,{w,h}:Bounds):Camera {
  const zoom=Math.max(0.001,Math.min(1.08,(w-28)/right,(h-24)/(bottom-top)))
  return {x:(w-right*zoom)/2,y:(h-(bottom+top)*zoom)/2,zoom}
}
function center(point:Point, size:Bounds, zoom:number) {
  return {x:size.w/2-(point.x+width/2)*zoom,y:size.h/2-point.y*zoom,zoom}
}
function reveal(camera:Camera, point:Point, size:Bounds, cardHeight=height) {
  const {x,y,zoom}=camera
  const top=y+(point.y-cardHeight/2)*zoom, left=x+point.x*zoom
  if(zoom>=.76 && left>=6 && left+width*zoom<=size.w-6 && top>=6 && top+cardHeight*zoom<=size.h-6) return camera
  return center(point,size,Math.min(Math.max(.96,zoom),(size.w-20)/width,(size.h-20)/cardHeight))
}

const Card = memo(function Card({post,point,selected,linked,locked,onSelect,onReply}:Pick<Props,'onSelect'|'onReply'|'locked'> & {
  post:Post,point:Point,selected:boolean,linked:boolean
}) {
  const Icon=icons[post.kind]
  const name=post.removed ? 'Removed' : post.name
  const initial=post.removed ? '–' : Array.from(post.starter ? name.slice(-1) : name)[0]?.toUpperCase()
  return <article className={'cg-card cg-'+post.kind+(selected?' cg-picked':linked?' cg-near':'')+(post.removed?' cg-gone':'')}
    data-post={post.id} style={{left:point.x,top:point.y-height/2,width,height}}>
    <button type="button" className="cg-read" onClick={()=>onSelect(post.id)} aria-pressed={selected}
      aria-label={post.removed ? 'Removed contribution' : [name,post.starter?'Example':post.mine?'You':'',stanceNames[post.stance+2],kindNames[post.kind],post.text].filter(Boolean).join(', ')}>
      <span className="cg-person">
        <span className="cg-face">{initial}</span>
        <span className="cg-byline">
          <b dir="auto">{name}</b>
          {!post.removed && <span className={'cg-stance '+(post.stance<0?'cg-against':post.stance>0?'cg-for':'')}>{stanceNames[post.stance+2]}</span>}
        </span>
        {!post.removed && (post.starter || post.mine) && <small>{post.starter?'Example':'You'}</small>}
      </span>
      <span dir="auto" className="cg-excerpt">{post.removed?'This contribution was removed.':post.text}</span>
      <span className="cg-label"><Icon size={15}/>{kindNames[post.kind]}</span>
    </button>
    {!post.removed && !locked && <button type="button" className="cg-reply" aria-label={'Reply to '+name} onClick={()=>onReply(post.id)}><Reply size={16}/>Reply</button>}
  </article>
})

export function ConversationGraph({prompt,posts,selected,locked,onSelect,onReply}:Props) {
  const graph=useMemo(()=>arrange(posts,prompt),[posts,prompt])
  const surface=useRef<HTMLDivElement>(null)
  const [size,setSize]=useState<Bounds>({w:0,h:0})
  const [camera,setCamera]=useState(origin)
  const [panning,setPanning]=useState(false)
  const [hover,setHover]=useState('')
  const [unseen,setUnseen]=useState(0)
  const previous=useRef(posts.length)
  const pointers=useRef(new Map<number,Point>())
  const moved=useRef(false)
  const fit=fitAll(graph,size)
  const minimum=Math.min(.4,fit.zoom)
  const {x,y,zoom}=camera
  const active = selected || hover
  const related = new Set(graph.edges.flatMap(edge=>active && (edge.to===active||edge.from===active)?[edge.to,edge.from]:[]))
  const midpoint={x:size.w/2,y:size.h/2}
  const grid=Math.max(12,22*zoom)

  useLayoutEffect(()=>{
    const observer=new ResizeObserver(([entry])=>{
      const {width:w,height:h}=entry.contentRect
      if(w && h) setSize({w,h})
    })
    observer.observe(surface.current!)
    return ()=>observer.disconnect()
  },[])

  // Keep the current camera when polling brings in new posts. Fit on first
  // render or resize, unless doing so would make the cards too small to read.
  useLayoutEffect(()=>{
    if(!size.w)return
    const target=graph.positions.get(selected??'') ?? graph.positions.get(root)!
    const first=graph.positions.get(posts[0]?.id) ?? target
    setCamera(fit.zoom>=.8 ? fit : center(selected?target:first,size,Math.min(1,(size.w-20)/width)))
  },[size,prompt,posts.length===0])

  const inspect=useCallback((id:string)=>{
    const point=graph.positions.get(id)
    if(point && size.w) setCamera(c=>reveal(c,point,size))
    onSelect(id)
  },[graph,size,onSelect])

  useLayoutEffect(()=>{
    const point=selected && graph.positions.get(selected)
    if(point && size.w) setCamera(c=>reveal(c,point,size))
  },[selected])

  useLayoutEffect(()=>{
    const added=posts.length-previous.current
    previous.current=posts.length
    if(added>0 && added<posts.length && !posts.at(-1)?.mine) {
      const outside=posts.slice(-added).some(post=>reveal(camera,graph.positions.get(post.id)!,size)!==camera)
      setUnseen(n=>outside || n ? n+added : 0)
    } else if(added) setUnseen(0)
  },[posts.length])

  useLayoutEffect(()=>{
    const element=surface.current!
    function wheel(e:WheelEvent) {
      e.preventDefault()
      const rect=element.getBoundingClientRect()
      const amount=e.deltaY*(e.deltaMode===1?16:1)
      const factor=Math.exp(Math.min(.45,Math.max(-.45,-amount*(e.ctrlKey ? .009 : .002))))
      setCamera(c=>rescale(c,factor,{x:e.clientX-rect.left,y:e.clientY-rect.top},minimum))
    }
    element.addEventListener('wheel',wheel,{passive:false})
    return ()=>element.removeEventListener('wheel',wheel)
  },[minimum])

  function begin(e:PointerEvent<HTMLDivElement>){
    if(e.button!==0)return
    const fingers=pointers.current
    fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
    moved.current=fingers.size>1
    // Retain button clicks for taps, even when a card also serves as a drag handle.
    const target=(e.target as Element).closest('button') ?? e.currentTarget
    target.setPointerCapture(e.pointerId)
  }
  function move(e:PointerEvent<HTMLDivElement>){
    const fingers=pointers.current
    const prev=fingers.get(e.pointerId)
    if(!prev)return
    const next={x:e.clientX,y:e.clientY}
    const dx=next.x-prev.x, dy=next.y-prev.y
    if(!moved.current && Math.hypot(dx,dy)<5)return
    moved.current=true
    setPanning(true)
    fingers.set(e.pointerId,next)
    if(fingers.size===2){
      const other=[...fingers.values()].find(p=>p!==next)!
      const rect=e.currentTarget.getBoundingClientRect()
      const anchor={x:(prev.x+other.x)/2-rect.left,y:(prev.y+other.y)/2-rect.top}
      const factor=Math.hypot(next.x-other.x,next.y-other.y)/Math.max(1,Math.hypot(prev.x-other.x,prev.y-other.y))
      setCamera(c=>{
        const z=rescale(c,factor,anchor,minimum)
        return {...z,x:z.x+dx/2,y:z.y+dy/2}
      })
    } else setCamera(c=>({...c,x:c.x+dx,y:c.y+dy}))
  }
  function end(e:PointerEvent){
    pointers.current.delete(e.pointerId)
    if(!pointers.current.size)setPanning(false)
  }
  function scale(factor:number){ setCamera(c=>rescale(c,factor,midpoint,minimum)) }
  function visit(id:string){
    const point=graph.positions.get(id)
    if(point) setCamera(center(point,size,Math.min(1,(size.w-20)/width)))
    if(id===posts.at(-1)?.id) setUnseen(0)
  }
  function keys(e:KeyboardEvent){
    if(e.metaKey||e.ctrlKey||e.altKey)return
    switch(e.key){
      case 'ArrowLeft': setCamera({...camera,x:x+96}); break
      case 'ArrowRight': setCamera({...camera,x:x-96}); break
      case 'ArrowUp': setCamera({...camera,y:y+96}); break
      case 'ArrowDown': setCamera({...camera,y:y-96}); break
      case '+': case '=': scale(1.22); break
      case '-': scale(1/1.22); break
      case '0': setCamera(fit); break
      case 'Home': visit(root); break
      case 'End': visit(posts.at(-1)?.id ?? root); break
      default: return
    }
    e.preventDefault()
    e.stopPropagation()
  }
  // The closest card anchors the previous/next buttons after manual panning.
  let nearest=-1, distance=Infinity
  for(const [index,post] of posts.entries()){
    const p=graph.positions.get(post.id)!
    const d=Math.hypot(x+(p.x+width/2)*zoom-midpoint.x,y+p.y*zoom-midpoint.y)
    if(d<distance){distance=d;nearest=index}
  }
  const q=graph.positions.get(root)!
  if(Math.hypot(x+width/2*zoom-midpoint.x,y+q.y*zoom-midpoint.y)<distance)nearest=-1

  return <div className="cg-wrap" onKeyDown={keys}>
    <div ref={surface} tabIndex={0} role="group" aria-label="Conversation map. Drag or use arrow keys to pan. Plus and minus zoom. Zero fits the map. Home goes to the prompt and End goes to the latest post."
      className={'cg-surface'+(panning?' cg-moving':'')+(zoom<.55?' cg-overview':'')}
      style={{backgroundPosition:x+'px '+y+'px',backgroundSize:grid+'px '+grid+'px'}}
      onPointerDown={begin} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end}
      onClickCapture={e=>{if(moved.current && e.detail>0){e.stopPropagation();e.preventDefault()}}}
      onMouseOver={e=>setHover((e.target as Element).closest<HTMLElement>('[data-post]')?.dataset.post??'')}
      onMouseLeave={()=>setHover('')}
      onFocus={e=>{
        if(!e.target.matches(':focus-visible'))return
        const id=e.target.closest<HTMLElement>('[data-post]')?.dataset.post
        const point=id!==undefined && graph.positions.get(id)
        if(point)setCamera(c=>reveal(c,point,size,id===root?graph.promptHeight:height))
      }}>
      <div className="cg-world" style={{transform:`translate(${x}px,${y}px) scale(${zoom})`,visibility:size.w?'visible':'hidden'}}>
        <svg className="cg-links" width="1" height="1" aria-hidden="true">
          {graph.edges.map(({from,to,kind,start,end,path})=>{
            const strong=active && (to===active||from===active)
            return <g key={from+'-'+to} className={'cg-'+kind+(strong?' cg-lit':active?' cg-dim':'')}>
              {strong && <path className="cg-halo" d={path}/>}
              <path className="cg-path" d={path}/>
              <circle cx={start.x} cy={start.y} r={4}/>
              <path d={`M${end.x} ${end.y}l-10 -6v12Z`}/>
            </g>
          })}
        </svg>
        <section className={'cg-prompt'+(related.has(root)?' cg-near':'')} style={{top:q.y-graph.promptHeight/2,width,height:graph.promptHeight}}
          data-post={root} tabIndex={0} aria-label={'Room prompt. '+prompt} title={prompt}>
          <span><MessagesSquare size={19}/>Room prompt</span>
          <p dir="auto" className={prompt.length>85?'cg-long':''}>{prompt}</p>
        </section>
        {posts.map(post=><Card key={post.id} post={post} point={graph.positions.get(post.id)!} selected={selected===post.id}
          linked={related.has(post.id)} locked={locked} onSelect={inspect} onReply={onReply}/>)}
      </div>
    </div>
    {unseen>0 && <button type="button" className="cg-new" onClick={()=>{visit(posts[Math.max(0,posts.length-unseen)].id);setUnseen(0)}}>
      <Sparkles size={15}/>{unseen} new
    </button>}
    <div className="cg-tools" role="group" aria-label="Map controls">
      <button type="button" aria-label="Zoom out" title="Zoom out (−)" onClick={()=>scale(1/1.22)} disabled={zoom<=minimum}><Minus/></button>
      <button type="button" className="cg-percent" aria-label="Actual size" title="Actual size" onClick={()=>scale(1/zoom)}>{Math.max(1,Math.round(zoom*100))}%</button>
      <button type="button" aria-label="Zoom in" title="Zoom in (+)" onClick={()=>scale(1.22)} disabled={zoom>=2.2}><Plus/></button>
      <button type="button" aria-label="Fit conversation" title="Fit conversation (0)" onClick={()=>setCamera(fit)}><Maximize/></button>
      {posts.length>0 && <>
        <i aria-hidden="true"/>
        <button type="button" aria-label="Previous card" title="Previous card" disabled={nearest===-1} onClick={()=>visit(posts[nearest-1]?.id??root)}><ChevronLeft/></button>
        <button type="button" aria-label="Next card" title="Next card" disabled={nearest===posts.length-1} onClick={()=>visit(posts[nearest+1].id)}><ChevronRight/></button>
      </>}
    </div>
  </div>
}
