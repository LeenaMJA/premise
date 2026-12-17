import {useEffect,useRef,useState} from 'react'
import {
  BookOpen, ChevronDown, Clock3, Globe2, History, Link2, MessageCircle,
  MessagesSquare, Plus, Radio, RefreshCw, Search, Users, X,
} from 'lucide-react'
import {publicTopics,type PublicTopic} from './forum.ts'
import {pageSize,type Debate,type DebatePage} from './directory.ts'
import {Dialog} from './RoomDialog.tsx'
import {recent,remember,send,temporary} from './room-client.ts'
import {roomHash} from './room-activity.ts'
import {Illustration,exampleScene} from './Illustration.tsx'
import {CommunityCover} from './CommunityCover.tsx'

export function NewDebate({close}:{close:()=>void}){
  const [prompt,write]=useState('')
  const [listed,publish]=useState(true)
  const [topic,choose]=useState<PublicTopic>('Society')
  const [error,fail]=useState('')
  const [busy,wait]=useState(false)
  return <Dialog title="Start a debate" close={close} busy={busy}>
    <form className="new-debate" onSubmit={async e=>{
      e.preventDefault()
      if(busy||prompt.trim().length<8)return
      wait(true)
      fail('')
      try {
        const room=await send(listed?{action:'create',prompt,visibility:'public',topic}:
          {action:'create',prompt,visibility:'unlisted'})
        remember(room)
        location.hash=roomHash(room.id,false)
        close()
      }catch(err){
        fail(err instanceof Error?err.message:'Could not create your debate. Please try again.')
        wait(false)
      }
    }}>
      <label>Your statement
        <textarea autoFocus required minLength={8} maxLength={180} rows={3} value={prompt}
          aria-describedby="debate-hint" disabled={busy} onChange={e=>write(e.target.value.replace(/[\n\r]+/g,' '))}
          placeholder="Public transit should be free for everyone."/>
        <span className="statement-hint" id="debate-hint">
          <span>{prompt.length>0&&prompt.trim().length<8?'Use at least 8 characters.':'Write something people can agree or disagree with.'}</span><span>{prompt.length} / 180</span>
        </span>
      </label>
      <fieldset disabled={busy}>
        <legend>Who can find this debate?</legend>
        <div className="debate-privacy">
          <label><input type="radio" name="audience" checked={listed} onChange={()=>publish(true)}/>
            <Globe2 size={18}/>Public</label>
          <label><input type="radio" name="audience" checked={!listed} onChange={()=>publish(false)}/>
            <Link2 size={18}/>Unlisted</label>
        </div>
      </fieldset>
      {listed&&<label>Topic
        <span className="directory-select">
          <select disabled={busy} value={topic} onChange={e=>choose(e.target.value as PublicTopic)}>
            {publicTopics.map(t=><option key={t}>{t}</option>)}
          </select><ChevronDown size={17}/>
        </span>
      </label>}
      <div className="room-notice">
        {listed?<Globe2 size={19}/>:<Link2 size={19}/>}
        <p>{listed?'Your statement will appear in Public debates. Anyone can find it, join and reply. Leave out personal information.':
          'Anyone with the link can read and participate. This room won’t appear in Public debates.'}
          {' '}{temporary?'Storage is blocked. You’ll lose host controls on reload.':'This browser keeps your host controls.'}</p>
      </div>
      {error&&<p role="alert">{error}</p>}
      <button type="submit" className="rose-action" disabled={busy||prompt.trim().length<8}>
        {busy?'Creating…':listed?'Create public debate':'Create unlisted room'}
      </button>
    </form>
  </Dialog>
}

const quantity=(n:number,label:string)=>n+' '+label+(n===1?'':'s')

function DebateCard({item}:{item:Debate}){
  const {id,prompt,participants,live,points,topic,featured}=item
  return <article className="debate-card" aria-labelledby={'debate-'+id}>
    <div className="debate-cover">
      {featured?<Illustration scene={exampleScene(id)}/>:<CommunityCover topic={topic}/>}
      <span className={'live-count'+(live?' occupied':'')}><Radio size={16}/>{live} live</span>
    </div>
    <div className="debate-body">
      <div className="debate-category"><span>{topic}</span><span>{featured?'Premise':'Community'}</span></div>
      <h3 id={'debate-'+id}><a href={roomHash(id,false)} dir="auto">{prompt}</a></h3>
      <div className="debate-totals">
        <span><Users size={16}/>{quantity(participants,'participant')}</span>
        <span><MessageCircle size={15}/>{quantity(points,'point')}</span>
      </div>
      <div className="debate-join">
        <a className="rose-action" href={roomHash(id,false)} aria-describedby={'debate-'+id}><Radio size={17}/>Join live</a>
        <a className="plain-action" href={roomHash(id,true)} aria-describedby={'debate-'+id}><Clock3 size={16}/>At your pace</a>
      </div>
    </div>
  </article>
}

export function RecentRooms({close}:{close:()=>void}){
  const history=recent()
  return <Dialog title="Recent rooms" close={close}>
    <div className="history-list">
      <p>This browser remembers the last 12 community and unlisted rooms you opened.</p>
      {history.map(r=><a key={r.id} href={roomHash(r.id,false)} onClick={close}>
        {r.visibility==='public'?<Globe2 size={19}/>:<Link2 size={19}/>}
        <span><b dir="auto">{r.prompt}</b><small>{r.visibility==='public'?'Public':'Unlisted'}{r.host?' · Host':''}</small></span>
      </a>)}
      {!history.length&&<div className="nothing-here"><History size={26}/>Rooms you start or visit will appear here.</div>}
    </div>
  </Dialog>
}

type Results={key:string,data:DebatePage}
const interval=5000

// Each refresh reads only this page of public summaries. Abort on filter
// changes and navigation so an older response cannot replace a newer one.
function useDirectory(key:string){
  const [result,set]=useState<Results>()
  const [error,fail]=useState(false)
  const [retry,request]=useState(0)
  useEffect(()=>{
    let disposed=false,running=false
    let controller:AbortController|undefined
    const refresh=async()=>{
      if(disposed||document.hidden||running)return
      running=true
      controller=new AbortController()
      const timer=setTimeout(()=>controller?.abort(),12000)
      try{
        const res=await fetch('/api/debates?'+key,{cache:'no-store',credentials:'omit',signal:controller.signal})
        if(!res.ok)throw new Error()
        const data:DebatePage=await res.json()
        if(!Array.isArray(data.items)||!Number.isInteger(data.total))throw new Error()
        if(!disposed){
          set({key,data})
          fail(false)
        }
      }catch{if(!disposed)fail(true)}
      finally{clearTimeout(timer);running=false}
    }
    fail(false)
    const first=setTimeout(refresh,key.includes('q=')?220:0)
    const timer=setInterval(refresh,interval)
    document.addEventListener('visibilitychange',refresh)
    return ()=>{
      disposed=true
      controller?.abort()
      clearTimeout(first)
      clearInterval(timer)
      document.removeEventListener('visibilitychange',refresh)
    }
  },[key,retry])
  return {data:result?.key===key?result.data:undefined,error,refresh:()=>request(n=>n+1)}
}

export function DebateDirectory({full,create}:{full:boolean,create:()=>void}){
  const [search,find]=useState('')
  const [topic,filter]=useState('')
  const [live,toggle]=useState(false)
  const [sort,order]=useState('live')
  const [page,paginate]=useState(1)
  const top=useRef<HTMLElement>(null)
  const query=search.trim()
  const params=new URLSearchParams({sort,page:String(page)})
  if(query)params.set('q',query)
  if(topic)params.set('topic',topic)
  if(live)params.set('live','1')
  const {data,error,refresh}=useDirectory(params.toString())
  const pages=data?Math.max(1,Math.ceil(data.total/pageSize)):1
  const filtered=!!query||!!topic||live
  const Heading=full?'h1':'h2'
  useEffect(()=>{
    if(data&&page>pages)paginate(pages)
  },[data,page,pages])
  function go(n:number){
    paginate(n)
    top.current?.scrollIntoView({block:'start'})
    top.current?.querySelector<HTMLElement>('#debate-heading')?.focus({preventScroll:true})
  }
  function clear(){
    find('');filter('');toggle(false);paginate(1)
  }
  return <section ref={top} className={'forum-width directory'+(full?' all-debates':'')} aria-labelledby="debate-heading">
    <div className="directory-heading">
      <div>
        <Heading id="debate-heading" tabIndex={-1}>Public debates</Heading>
        <p>Join people live or leave a reply for later.</p>
      </div>
      {full?<button className="rose-action" onClick={create}><Plus size={18}/>Start a debate</button>:
        <a className="directory-guide" href="#example"><BookOpen size={17}/>Try the full example</a>}
    </div>
    <div className="debate-filters" role="search" aria-label="Public debates">
      <div className="debate-search">
        <Search size={19}/>
        <input type="search" placeholder="Search debates" aria-label="Search debates" value={search} maxLength={180}
          onChange={e=>{find(e.target.value);paginate(1)}}/>
        {!!search&&<button aria-label="Clear search" onClick={()=>{find('');paginate(1)}}><X size={17}/></button>}
      </div>
      <button className="only-live" aria-pressed={live} onClick={()=>{toggle(!live);paginate(1)}}><Radio size={17}/>Live now</button>
      <div className="directory-select">
        <select aria-label="Filter by topic" value={topic} onChange={e=>{filter(e.target.value);paginate(1)}}>
          <option value="">All topics</option>
          {publicTopics.map(t=><option key={t}>{t}</option>)}
        </select><ChevronDown size={17}/>
      </div>
      <div className="directory-select">
        <select aria-label="Sort debates" value={sort} onChange={e=>{order(e.target.value);paginate(1)}}>
          <option value="live">Most live</option><option value="newest">Newest</option><option value="popular">Most joined</option>
        </select><ChevronDown size={17}/>
      </div>
    </div>
    <div className="directory-info">
      <span role="status">{error?'Updates paused':data?quantity(data.total,'debate'):'Finding debates…'}</span>
      {filtered&&<button onClick={clear}>Clear filters</button>}
      <span className="live-help">Live counts include participants active in the last 30 seconds.</span>
    </div>
    {error?<div className="directory-empty" role="alert">
      <b>We couldn’t load public debates.</b>
      <button className="plain-action" onClick={refresh}><RefreshCw size={16}/>Try again</button>
    </div>:!data?<div className="directory-loading" aria-hidden="true"/>:data.total===0?
      <div className="directory-empty">
        {live?<Radio size={30}/>:<MessagesSquare size={30}/>}
        <b>{live?'No one is live here yet.':'No debates match your search.'}</b>
        <p>{live?'You can join a quiet debate and leave the first reply.':'Try a different topic or start your own discussion.'}</p>
        <button className="plain-action" onClick={clear}>Show all debates</button>
      </div>:<div className="debate-grid">
        {data.items.map(item=><DebateCard key={item.id} item={item}/>)}
      </div>}
    {data&&!error&&pages>1&&<nav className="directory-pages" aria-label="Debate pages">
      <button className="plain-action" disabled={page===1} onClick={()=>go(page-1)}>Previous</button>
      <span>Page {page} of {pages}</span>
      <button className="plain-action" disabled={page>=pages} onClick={()=>go(page+1)}>Next</button>
    </nav>}
  </section>
}
