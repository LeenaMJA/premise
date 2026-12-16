import {useLayoutEffect,useRef,useState} from 'react'
import {ArrowRight,ChevronLeft,ChevronRight,Lightbulb,Link2,Network,Quote} from 'lucide-react'
import {Person} from './Person.tsx'
import {Dialog} from './RoomDialog.tsx'
import {kindNames,stanceNames,type Move,type Post} from './forum.ts'
import {linkCurve,type Connection} from './influence.ts'
import type {Member,Placement} from './positions.ts'

export type ShowConnection=(link:Connection)=>void
export type Credit=(post:Post)=>void
const label=(m:Member)=>m.name+(m.mine?' (you)':m.author.startsWith('example-')?' (example)':'')
const shortName=(m:Member)=>m.mine?'You':m.name
const stance=(n:number)=>stanceNames[n+2]
const subject=(p:Post)=>p.kind==='question'?'question':p.kind==='challenge'?'challenge':'point'

export function Shift({move}:{move:Move}){
  return <span className="shift"><b className={'s'+move.from}>{stance(move.from)}</b><ArrowRight aria-label="to" size={15}/><b className={'s'+move.to}>{stance(move.to)}</b></span>
}

export function CreditAction({post,credit}:{post:Post,credit?:Credit}){
  if(!credit||post.mine||post.removed)return null
  return <button className="credit-action" onClick={()=>credit(post)}><Lightbulb size={16}/>This changed my mind</button>
}

function Caption({link}:{link:Connection}){
  const {mover,source,writer}=link
  return <span className="connection-caption">
    <b dir="auto">{shortName(mover)}</b> credited {writer.mine?'your':<><b dir="auto">{writer.name}</b>’s</>} {subject(source)}{source.starter&&!mover.author.startsWith('example-')?' (example)':''}
  </span>
}

type WireProps={link:Connection,people:Placement[],show:ShowConnection,delayed:boolean}
export function SpectrumLine({link,people,show,delayed}:WireProps){
  const svg=useRef<SVGSVGElement>(null)
  const [path,draw]=useState<ReturnType<typeof linkCurve>>()
  const from=people.find(p=>p.author===link.writer.author)!
  const to=people.find(p=>p.author===link.mover.author)!
  // Compute the target geometry from the final slots instead of sampling
  // intermediate animation frames. Refresh on wrapping and device rotation.
  useLayoutEffect(()=>{
    const el=svg.current!
    const floor=el.parentElement!
    const figure=floor.querySelector<HTMLElement>('.stage-person')!
    const art=figure.querySelector<HTMLElement>('.figure-art')!
    const measure=()=>{
      const width=el.clientWidth
      const inset=parseFloat(getComputedStyle(floor).getPropertyValue('--headroom'))
      const anchor=(p:Placement)=>({x:p.left*width/100,y:inset+p.row*figure.offsetHeight+art.offsetTop-6})
      draw(linkCurve(anchor(from),anchor(to),width,Math.min(art.offsetHeight*.27,width*.07)))
    }
    measure()
    const observer=new ResizeObserver(measure)
    observer.observe(floor)
    observer.observe(figure)
    return ()=>observer.disconnect()
  },[from.left,from.row,to.left,to.row])
  return <>
    <svg className={'credit-wire'+(delayed?' follow-walk':'')} ref={svg} aria-hidden="true" onClick={()=>show(link)}>
      {path&&<>
        <path className="influence-target" d={path.d}/>
        <path className="influence-halo" d={path.d} pathLength="1"/>
        <path className="influence-path" d={path.d} pathLength="1"/>
        <circle cx={path.x1} cy={path.y1} r="3.6"/>
        <path className="credit-tip" transform={'translate('+path.x2+' '+path.y2+') rotate('+path.angle+')'} d="M-7 -4 L0 0 L-7 4"/>
      </>}
    </svg>
    {path&&<button className="line-link" style={{left:path.midX,top:path.midY}}
      aria-label={'See what '+label(link.writer)+' wrote that convinced '+label(link.mover)}
      onClick={()=>show(link)}><Link2 size={17}/></button>}
  </>
}

export function SourceButton({link,show}:{link:Connection,show:ShowConnection}){
  return <button className="source-link" onClick={()=>show(link)}>
    <Link2 size={16}/><Caption link={link}/>
  </button>
}

type StoryProps={links:Connection[],link:Connection,show:ShowConnection,focus?:(revision:number)=>void,mini?:boolean,earlier?:boolean}
export function ConnectionStory({links,link,show,focus,mini,earlier}:StoryProps){
  const {source,move}=link
  const i=links.findIndex(l=>l.move.revision===move.revision)
  if(mini)return <button className="preview-link" onClick={()=>show(link)}>
    <Link2 size={16}/><Caption link={link}/><strong>See why</strong>
  </button>
  return <div className="connection-story">
    <div className="connection-row" aria-live="polite">
      {earlier&&<small>Earlier connection</small>}
      <SourceButton link={link} show={show}/>
      <Shift move={move}/>
      {links.length>1&&focus&&<div className="browse-links" role="group" aria-label="Recent connections">
        <button aria-label="Previous connection" onClick={()=>focus(links[(i+links.length-1)%links.length].move.revision)}><ChevronLeft size={17}/></button>
        {i+1} of {links.length}
        <button aria-label="Next connection" onClick={()=>focus(links[(i+1)%links.length].move.revision)}><ChevronRight size={17}/></button>
      </div>}
    </div>
    <button className="connection-words" onClick={()=>show(link)}>
      <Quote size={17}/><span dir="auto">{source.text}</span><span>See why</span>
    </button>
  </div>
}

type DetailProps={link:Connection,open:(id:string)=>void,close:()=>void,viewPoint?:(p:Post)=>void}
export function InfluenceDetail({link,close,open,viewPoint}:DetailProps){
  const {writer,mover,source,move}=link
  const speaker=(m:Member,subtitle:string)=> <button className="credit-speaker" onClick={()=>open(m.author)}>
    <Person author={m.author}/><span><b dir="auto">{label(m)}</b><small>{subtitle}</small></span>
  </button>
  return <Dialog close={close} title="What changed their mind?">
    <div className="influence-detail">
      <div className="who-credited">
        {speaker(writer,'Wrote the '+subject(source))}
        <ArrowRight size={22} aria-label="convinced"/>
        {speaker(mover,'Changed position')}
      </div>
      <div className="influence-quote">
        <span className={'kind-tag '+source.kind}>{kindNames[source.kind]}</span>
        <p className="words" dir="auto">{source.text}</p>
        <small>{stance(source.stance)} when written{source.starter?' · Example':''}</small>
      </div>
      <div className="credit-change"><strong>{shortName(mover)} moved</strong><Shift move={move}/></div>
      {move.created>0&&<small>{new Date(move.created).toLocaleString()}</small>}
      {viewPoint?<button className="plain-action" onClick={()=>viewPoint(source)}><Network size={16}/>View on map</button>:
        <a className="rose-action" href="#room/appeals" onClick={close}>Join this discussion</a>}
    </div>
  </Dialog>
}
