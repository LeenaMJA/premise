import {useEffect,useRef,useState} from 'react'
import {ArrowLeft,BookOpen,Check,ChevronLeft,ChevronRight,Copy,Eye,Link2,Network,Users} from 'lucide-react'
import {chapters,exampleAt,exampleRoom} from './example-debate.ts'
import {kindNames,stanceNames,type Post} from './forum.ts'
import {connections,type Connection} from './influence.ts'
import {AuthorDialog,Floor} from './LiveSpectrum.tsx'
import {InfluenceDetail,Shift} from './Influence.tsx'
import {Person} from './Person.tsx'
import {JoinDebate} from './DiscussionPace.tsx'

function CopyExample(){
  const [copied,set]=useState(false)
  useEffect(()=>{
    if(!copied)return
    const timer=setTimeout(()=>set(false),2400)
    return ()=>clearTimeout(timer)
  },[copied])
  async function copy(){
    const url=location.origin+location.pathname+'#example'
    try{await navigator.clipboard.writeText(url);set(true)}
    catch{window.prompt('Copy this link to the guided example.',url)}
  }
  return <button className="copy-example-link" onClick={copy}>
    {copied?<Check size={16}/>:<Copy size={16}/>}{copied?'Copied':'Copy example link'}
  </button>
}

type OpenDebate=(view:'spectrum'|'map'|'list',post?:Post)=>void
export function ExampleTour({explore}:{explore:OpenDebate}){
  const [step,setStep]=useState(0)
  const [profile,select]=useState<string>()
  const [detail,inspect]=useState<Connection>()
  const top=useRef<HTMLElement>(null)
  const chapter=chapters[step]
  const room=exampleAt(step)
  const credits=connections(room)
  const link=credits.find(c=>c.move.revision===chapter.move?.revision)
  const speaker=room.members.find(m=>m.author===profile)
  const last=step===chapters.length-1
  const open=(id:string)=>{inspect(undefined);select(id)}
  const show=(c:Connection)=>{select(undefined);inspect(c)}
  const viewPoint=(p:Post)=>explore('map',p)
  function go(index:number){
    setStep(index)
    // Keep the people visible as they walk, including on short phones.
    const el=top.current
    if(el&&(el.getBoundingClientRect().top<0||matchMedia('(max-width:850px)').matches)){
      el.scrollIntoView({block:'start'})
    }
  }
  return <main className="example-tour">
    <nav aria-label="Example navigation" className="tour-nav">
      <a href="#home"><ArrowLeft size={16}/>All rooms</a>
      <CopyExample/>
    </nav>
    <header className="tour-heading">
      <div className="eyebrow"><BookOpen size={16}/>Guided example <span>·</span> AI &amp; justice</div>
      <h1>{exampleRoom.prompt}</h1>
      <div className={last?"tour-invite final-step":"tour-invite"}>
        <p>Five fictional speakers start the debate. <strong>Continue it with real people.</strong></p>
        <JoinDebate/>
      </div>
    </header>
    <section ref={top} className="tour-content" aria-label="Guided debate">
      <div className="tour-progress">
        <strong>Step {step+1} of {chapters.length}</strong>
        <div className="tour-track" role="group" aria-label="Go to a step">
          {chapters.map((c,i)=><button key={c.title} className={i<=step?'filled':''}
            onClick={()=>go(i)} aria-label={'Step '+(i+1)+', '+c.title} aria-current={i===step?'step':undefined} title={c.title}/>)}
        </div>
        <button onClick={()=>explore('spectrum')} className="skip-tour"><Eye size={16}/>Private practice</button>
      </div>
      <div className="tour-stage">
        <Floor members={room.members} example open={open} link={link} show={show} delayed={!!link} space={step>=2}/>
        {link?<button className="tour-link" onClick={()=>show(link)}>
          <Link2 size={17}/><span>{link.mover.name} credited {link.writer.name}</span>
          <Shift move={link.move}/><b>See why</b>
        </button>:<p className="tour-hint"><Users size={17}/>Select a speaker to read their arguments so far.</p>}
      </div>
      <div className="chapter" aria-live="polite" aria-atomic="true">
        <h2>{chapter.title}</h2>
        <p>{chapter.body}</p>
        <div className="tour-quotes">
          {chapter.postIds.map(id=>{
            const post=room.posts.find(p=>p.id===id)!
            return <button key={id} className="tour-quote" onClick={()=>open(post.author)}>
              <span className="tour-by"><Person author={post.author}/><b>{post.name}</b>
                <span className={'s'+post.stance}>{stanceNames[post.stance+2]}</span>
                <span className={'kind-tag '+post.kind}>{kindNames[post.kind]}</span>
              </span>
              <span className="words">{post.text}</span>
            </button>
          })}
        </div>
      </div>
      <div className={'tour-buttons'+(last?' final-step':'')}>
        {last&&<JoinDebate/>}
        <button className="prev-step plain-action" disabled={step===0} onClick={()=>go(step-1)}><ChevronLeft size={16}/>Back</button>
        <button className="next-step rose-action" onClick={()=>last?explore('spectrum'):go(step+1)}>
          {last?'Practice privately':'Next step'}<ChevronRight size={16}/>
        </button>
      </div>
    </section>
    <div className="tour-more">
      <button onClick={()=>explore('map')}><Network size={17}/>See the full map</button>
      <button onClick={()=>explore('list')}><BookOpen size={16}/>Read all {exampleRoom.posts.length} arguments</button>
    </div>
    {speaker&&<AuthorDialog member={speaker} posts={room.posts} moves={room.moves??[]} links={credits} show={show}
      viewPoint={viewPoint} close={()=>select(undefined)}/>}
    {detail&&<InfluenceDetail link={detail} close={()=>inspect(undefined)} open={open} viewPoint={viewPoint}/>}
  </main>
}
