import {useEffect,useLayoutEffect,useRef,useState,type CSSProperties} from 'react'
import {Check,Footprints,MessageCircle,MousePointerClick,Network,Play,Reply,RotateCcw,Square,Users} from 'lucide-react'
import {connections,focusedConnection,type Connection} from './influence.ts'
import {ConnectionStory,CreditAction,InfluenceDetail,Shift,SourceButton,SpectrumLine,type ShowConnection,type Credit} from './Influence.tsx'
import {Person} from './Person.tsx'
import {Dialog} from './RoomDialog.tsx'
import {featuredRooms,kindNames,stanceNames,type Move,type Post,type Room} from './forum.ts'
import {beforeMoves,byAuthor,examplesFor,floorSlots,liveSteps,type Member,type Placement} from './positions.ts'

const stance=(n:number)=>stanceNames[n+2]
const dateLabel=(n:number)=>!n?'Example':new Date(n).toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})
const plural=(n:number,word:string)=>n+' '+word+(n===1?'':'s')
const walkMs=1180
type PickAuthor=(id:string)=>void
type PickPost=(p:Post)=>void

function Figure({slot,open,reset,starter,live}:{live:boolean,slot:Placement,open:PickAuthor,reset:boolean,starter:boolean}){
  const {author,name,left,row,width,stance:position,mine}=slot
  const before=useRef(position)
  const [direction,turn]=useState(0)
  useLayoutEffect(()=>{
    const previous=before.current
    before.current=position
    if(reset||previous===position){turn(0);return}
    turn(Math.sign(position-previous))
    const end=setTimeout(()=>turn(0),walkMs)
    return ()=>clearTimeout(end)
  },[position,reset])
  const who=name+(mine?' (you)':'')+(live?', here live':'')
  return <button type="button" className={'stage-person s'+position+(direction?' moving':'')}
    data-live={live} data-self={mine} data-stance={position} data-author={author}
    title={who+' · '+stance(position)}
    aria-label={who+', '+stance(position)+(author.startsWith('example-')?', example':'')+'. Read arguments'}
    onClick={()=>open(author)}
    style={{left:left+'%',top:'calc(var(--headroom, 0px) + '+row+' * var(--row))',width:width+'%'}}>
    <span className="figure-art">
      <Person author={author} walking={!!direction} facing={direction||(position>0?-1:1)}/>
    </span>
    <span className="stage-name">{live&&<span className="present-dot"/>}<b dir="auto">{name}</b>{mine&&<i>You</i>}{starter&&<i>Example</i>}</span>
  </button>
}

type LinkProps={links:Connection[],show:ShowConnection,credit?:Credit}
export function Floor({members,open,here=[],example=false,choose,locked=false,reset=false,small=false,link,show,delayed=false,space=false,practice=false}:{
  practice?:boolean,here?:string[]
  link?:Connection,show:ShowConnection,delayed?:boolean,space?:boolean
  members:Member[],open:PickAuthor,example?:boolean,choose?:(position:number)=>void,
  locked?:boolean,reset?:boolean,small?:boolean
}){
  const board=useRef<HTMLDivElement>(null)
  const [columns,setColumns]=useState(1)
  useLayoutEffect(()=>{
    if(small)return
    const measure=(width:number)=>setColumns(Math.max(1,Math.min(3,Math.floor(width/470))))
    measure(board.current!.clientWidth)
    const observer=new ResizeObserver(([entry])=>measure(entry.contentRect.width))
    observer.observe(board.current!)
    return ()=>observer.disconnect()
  },[small])
  // A credited example can appear beside a real participant, but does not vote.
  // Keep the five example speakers in a stable order as they move. Felix
  // arrives ahead of Jay in the shared lane, leaving his credit line clear.
  const cast=practice||example?[...members].sort((a,b)=>a.author.localeCompare(b.author)):members
  const {people,rows}=floorSlots(cast,columns)
  const counts=stanceNames.map((_,i)=>members.filter(m=>(practice||!m.author.startsWith('example-'))&&m.stance===i-2).length)
  const current=members.find(m=>m.mine)?.stance
  const first=members.length===0
  return <div ref={board} className={'floor'+(small?' mini':'')+(reset?' rewound':'')+(rows>1?' crowded':'')+(space?' linked':'')}
    style={{'--rows':rows,'--walk':walkMs+'ms'} as CSSProperties}>
    <div className="floor-scroll">
      <div className="positions" role="group" aria-label={example?'Example speakers':'Participants by position'}>
        <div className="floor-lanes" aria-hidden="true">{stanceNames.map((label,i)=>
          <div key={label} className={'floor-lane s'+(i-2)+(current===i-2?' current':'')} />)}
        </div>
        {first&&<div className="empty-floor"><Users size={29}/><b>{locked?'No participants yet':'Take the first spot'}</b>
          {!locked&&<span>Choose where you stand below.</span>}
        </div>}
        {people.map(p=><Figure key={p.author} slot={p} open={open} live={here.includes(p.author)} reset={reset} starter={!example&&!practice&&p.author.startsWith('example-')}/>)}
        {link&&<SpectrumLine key={link.move.revision} link={link} people={people} show={show} delayed={delayed}/>}
      </div>
    </div>
    <div className="lane-strip" role="group" aria-label={choose?'Choose your position':'Example positions'}>
      {stanceNames.map((label,i)=>{
        const position=i-2
        if(!choose)return <span key={label} className={'lane-label s'+position}>{label}</span>
        return <button type="button" key={label} className={'lane-choice s'+position} data-stance={position}
          disabled={locked} aria-pressed={current===position} title={label}
          aria-label={label+(example?'':', '+plural(counts[i],'participant'))}
          onClick={()=>choose(position)}>
          {current===position&&<Check size={15} aria-hidden="true"/>}
          <b>{label}</b>{!example&&<span>{counts[i]}</span>}
        </button>
      })}
    </div>
  </div>
}

type ProfileProps=LinkProps & {
  member:Member,posts:Post[],moves:Move[],close:()=>void,
  viewPoint?:PickPost,reply?:PickPost,change?:()=>void,preview?:boolean
}
export function AuthorDialog({member,posts,moves,close,viewPoint,reply,change,preview,links,show,credit}:ProfileProps){
  const entries=byAuthor(posts,member.author)
  const changes=moves.filter(m=>m.author===member.author).reverse()
  const incoming=links.filter(c=>c.mover.author===member.author)
  const example=member.author.startsWith('example-')
  return <Dialog title={example?'Example speaker':'Participant'} close={close}>
    <div className="speaker-profile">
      <div className="profile-head">
        <Person author={member.author}/>
        <div><h3 dir="auto">{member.name}{member.mine&&' (you)'}</h3>
          <span className={'now-position s'+member.stance}>{stance(member.stance)}</span>
          {change&&<button onClick={change}>Change my position</button>}
        </div>
      </div>
      {changes.length>0&&<details className="journey" open={changes.length<3}>
        <summary>{plural(changes.length,'recent move')}</summary>
        {changes.map(m=>{
          const link=incoming.find(c=>c.move.revision===m.revision)
          return <div key={m.revision}>
            <Shift move={m}/><small>{dateLabel(m.created)}</small>
            {link&&<SourceButton link={link} show={show}/>}
          </div>
        })}
      </details>}
      {example&&!changes.length&&incoming.map(c=><SourceButton key={c.move.revision} link={c} show={show}/>)}
      <h3>Arguments <span>{entries.length}</span></h3>
      {!entries.length&&<p>{member.mine?'Add a point to explain your position.':'No visible arguments from this person yet.'}</p>}
      {entries.map(p=>{
        const parents=p.parents.map(id=>posts.find(parent=>parent.id===id)).filter(parent=>!!parent&&!parent.removed)
        return <article key={p.id} className="author-post" data-stance={p.stance}>
          <header><b className={'kind-tag '+p.kind}>{kindNames[p.kind]}</b><small>{p.starter?'Example':dateLabel(p.created)}</small></header>
          {!!parents.length&&<small>In response to {parents.map(parent=>parent!.name).join(' and ')}</small>}
          <p className="words" dir="auto">{p.text}</p>
          <div className="at-writing">When written <b className={'s'+p.stance}>{stance(p.stance)}</b></div>
          {links.filter(c=>c.source.id===p.id).map(c=><SourceButton key={c.move.revision} link={c} show={show}/>)}
          {viewPoint&&<div className="post-actions">
            <CreditAction post={p} credit={credit}/>
            <button onClick={()=>viewPoint(p)}><Network size={15}/>View on map</button>
            {reply&&<button onClick={()=>reply(p)}><Reply size={16}/>Reply</button>}
          </div>}
        </article>
      })}
      {preview&&<a className="rose-action" href="#example" onClick={close}>Try the full example</a>}
    </div>
  </Dialog>
}

// The lobby and empty featured room replay the same fictional debate. The
// animation is local and never creates a participant or a real move.
const demo=featuredRooms.find(r=>r.id==='appeals')!
const sample:Move={author:'example-d',from:-1,to:1,inspiredBy:'c',revision:0,created:0}
const sampleLinks=connections({posts:demo.posts,members:[],moves:[sample]})
export function roomConnections(room:Room){
  if(!room.members.length&&room.id===demo.id)return sampleLinks
  return connections(room)
}
// Preserve sibling order while rewinding. Re-inserting a DOM node would
// cancel the CSS transition that should follow when the replay starts.
const earlier=examplesFor(demo.posts).map(m=>({...m,stance:demo.posts.find(p=>p.author===m.author)!.stance}))
function useIllustration(){
  const [phase,change]=useState<'start'|'walking'|'done'>()
  useEffect(()=>{
    if(phase!=='start'&&phase!=='walking')return
    const timer=setTimeout(()=>change(phase==='start'?'walking':'done'),phase==='start'?700:walkMs+100)
    return ()=>clearTimeout(timer)
  },[phase])
  const busy=phase==='start'||phase==='walking'
  return {reset:phase==='start',busy,played:!!phase,begin:()=>change('start')}
}

export function SpectrumPreview(){
  const [selected,open]=useState<Member>()
  const {reset,busy,played,begin}=useIllustration()
  const members=examplesFor(demo.posts)
  const [detail,inspect]=useState(false)
  const show=()=>{open(undefined);inspect(true)}
  const pick=(id:string)=>{inspect(false);open(members.find(m=>m.author===id))}
  const link=sampleLinks[0]
  return <div className="stage-demo">
    <header><span>Example debate</span><button disabled={busy} onClick={begin}>
      {played?<RotateCcw size={15}/>:<Play size={15}/>} {busy?'Changing sides…':played?'Replay':'Watch them move'}</button></header>
    <h2>Should people denied aid by AI get a human hearing?</h2>
    <Floor members={reset?earlier:members} reset={reset} open={pick} example small
      show={show} space link={reset?undefined:link} delayed={busy}/>
    <ConnectionStory link={link} links={sampleLinks} show={show} mini/>
    {detail&&<InfluenceDetail link={link} close={()=>inspect(false)} open={pick}/>}
    {selected&&<AuthorDialog member={selected} posts={demo.posts} moves={[]} links={sampleLinks} show={show} preview close={()=>open(undefined)}/>}
  </div>
}

type StageProps = LinkProps & {
  later:boolean,here:string[]
  room:Room,choose:(position?:number)=>void,open:PickAuthor,viewPoint:PickPost,reply:PickPost
}
type Playback={replay:boolean,steps:Move[][],current:Move[],reset:boolean}
const idle:Playback={replay:false,steps:[],current:[],reset:false}
const pace=walkMs+400

function useMotion(room:Room){
  const last=useRef(room.revision)
  const [play,set]=useState<Playback>(idle)
  const moves=room.moves??[]
  useLayoutEffect(()=>{
    if(room.revision===last.current)return
    const fresh=moves.filter(m=>m.revision>last.current)
    last.current=room.revision
    if(!fresh.length)return
    // A live update always takes precedence over a historical replay.
    set(prev=>{
      const backlog=prev.replay?[]:prev.steps.flat()
      const steps=liveSteps([...backlog,...fresh].slice(-40)).slice(-5)
      return {replay:false,current:steps[0],steps:steps.slice(1),reset:false}
    })
  },[room.revision])
  useEffect(()=>{
    if(play===idle)return
    const next=setTimeout(()=>set(play.steps.length?{...play,current:play.steps[0],steps:play.steps.slice(1),reset:false}:idle),
      play.reset?700:play.steps.length?pace:2500)
    return ()=>clearTimeout(next)
  },[play])
  function replay(){
    const steps=moves.slice(-5).map(m=>[m])
    set({replay:true,steps,current:[],reset:true})
  }
  return {play,replay,stop:()=>set(idle),cast:beforeMoves(room.members,play.steps.flat())}
}

export function LiveSpectrum({room,choose,later,here,open,viewPoint,reply,links,show,credit}:StageProps){
  const {members,posts,moves=[],locked}=room
  const me=members.find(m=>m.mine)
  const {play,replay,stop,cast}=useMotion(room)
  const examples=examplesFor(posts)
  const practice=room.id==='example'
  const illustration=!members.length&&examples.length>0
  const continuation=room.id===demo.id
  const [withExamples,include]=useState(continuation&&members.length<6)
  const mixed=continuation&&!illustration&&withExamples
  const invited=room.visibility==='public'&&!me&&!locked
  const preview=useIllustration()
  const canPreview=illustration&&room.id===demo.id
  const rewind=canPreview&&preview.reset
  const [picked,pick]=useState<number>()
  const newest=links[0]?.move.revision
  useEffect(()=>pick(undefined),[newest])
  const link=focusedConnection(links,play.current,picked)
  const speakers=rewind?earlier:illustration?examples:mixed?[...cast,...examples]:!practice&&link?.source.starter?[...cast,link.writer]:cast
  const returning=play.reset||rewind
  const current=play.current[0]
  const nameFor=(id:string)=>members.find(m=>m.author===id)?.name
  const [expanded,expand]=useState(false)
  const recentPoints=posts.filter(p=>!p.removed && (practice||continuation||(illustration?p.starter:!p.starter))).reverse()
  const activity=moves.slice().reverse()
  return <section className="spectrum-view" aria-label="People on the spectrum">
    <div className="stage-frame">
      <div className="stage-title">
        <div>
          <h2>{play.replay?'Replaying recent moves':invited?'Join the debate':illustration?'Example speakers':'Where people stand'}</h2>
          <p>{invited&&illustration?'These speakers are fictional. Be the first to join.':
            illustration?'Fictional voices show how this works. Choose a position to be the first to join.':
            mixed?'Tap a person to read their arguments. Only real participants count.':
            practice?(me?'Try a reply, or select a point that changed your mind.':'Choose a position below, then select a speaker to try a reply.'):
            locked?'This room is closed. Select someone to read their arguments.':
            me?'Select a person to read their arguments or choose a new position below.':
            'Choose a position below to join. Select a person to read their arguments.'}</p>
        </div>
        <div className="stage-controls">
        {invited&&<button className="plain-action replay join-position" onClick={()=>{stop();choose()}}>
          <Users size={16}/>Take a position
        </button>}
        {!!moves.length&&<button className="plain-action replay" onClick={play.replay?stop:replay}>
          {play.replay?<Square size={15}/>:<RotateCcw size={16}/>}{play.replay?later||practice?'End replay':'Back to live':'Replay moves'}
        </button>}
        </div>
      </div>
      <Floor members={speakers} here={play.replay?[]:here} practice={practice} example={illustration} choose={n=>{stop();choose(n)}} locked={locked} open={open} reset={returning}
        space={!!links.length} link={returning?undefined:link} show={show} delayed={preview.busy||!!play.current.length}/>
      {link&&!returning&&<ConnectionStory link={link} links={links} show={show}
        earlier={!current&&!illustration&&moves.at(-1)?.revision!==link.move.revision}
        focus={rev=>{stop();pick(rev)}}/>}
      <div className="stage-foot" role="status" aria-live="polite" aria-atomic="true">
        {current&&link?<><Footprints size={17}/>Select the line to see what changed their mind.</>:current?<><Footprints size={17}/><b dir="auto">{nameFor(current.author)}</b> moved <Shift move={current}/>
          {play.current.length>1&&<span>+ {play.current.length-1} more</span>}</>:
          play.replay?'Returning to earlier positions…':canPreview&&preview.played&&!preview.reset?
          <><Footprints size={16}/>Felix moved to Disagree. Jay moved to Agree.</>:illustration?<><MousePointerClick size={16}/>Select an example speaker to read their point.</>:
          me?<><Check size={16}/>Your position <b>{stance(me.stance)}</b></>:
          practice?<><Users size={17}/>Five fictional speakers · Tap one to read their arguments.</>:
          <><Users size={17}/>{plural(members.length,'participant')} · Last shared positions</>}
      </div>
      {canPreview&&<button className="toggle-starters" onClick={preview.begin} disabled={preview.busy}>
        <Play size={15}/>{preview.busy?'Changing sides…':'Replay example moves'}
      </button>}
      {continuation&&!!members.length&&<button className="toggle-starters" aria-pressed={withExamples} onClick={()=>include(!withExamples)}>
        <Users size={16}/>{withExamples?'Hide example speakers':'Show example speakers'}
      </button>}
    </div>
    <div className="floor-stories">
      <section className="stage-arguments">
        <h2><MessageCircle size={20}/>{practice?'All arguments':illustration?'Example arguments':'Latest arguments'}</h2>
        {!recentPoints.length&&<p>No points yet. Use <b>Add a point</b> to explain your position.</p>}
        {recentPoints.slice(0,practice?undefined:4).map(p=><article key={p.id}>
          <button className="statement-author" onClick={()=>open(p.author)}>
            <Person author={p.author}/><b dir="auto">{p.name}{p.mine&&' (you)'}</b>
            <span className={'s'+p.stance}>{p.starter&&'Example · '}{stance(p.stance)} when written</span>
          </button>
          <p className="words" dir="auto">{p.text}</p>
          <div className="post-actions"><button onClick={()=>viewPoint(p)}><Network size={15}/>View on map</button>
            <CreditAction post={p} credit={credit}/>
            {!locked&&<button onClick={()=>reply(p)}><Reply size={15}/>Reply</button>}
          </div>
        </article>)}
      </section>
      <section className="stage-activity">
        <h2><Footprints size={21}/>Position changes</h2>
        {!moves.length&&<p>When someone changes their mind, you’ll see their move here. Initial positions don’t count as changes.</p>}
        {activity.slice(0,expanded?40:5).map(move=>{
          const source=links.find(c=>c.move.revision===move.revision)
          return <button key={move.revision} onClick={()=>source?show(source):open(move.author)}>
          <Person author={move.author}/>
          <span><b dir="auto">{nameFor(move.author)}</b><small>{dateLabel(move.created)}</small><Shift move={move}/>
            {source&&<span className="credit-note">Credited {source.writer.name} · See why</span>}</span>
        </button>})}
        {activity.length>5&&<button className="more-moves" onClick={()=>expand(e=>!e)}>{expanded?'Show less':'See all '+activity.length+' recent moves'}</button>}
      </section>
    </div>
  </section>
}
