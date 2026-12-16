import {useEffect,useState,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import {
  ArrowLeft, ArrowRight, ArrowUpRight, Check, CircleHelp, Copy, Flag, GitMerge, Globe2, Link2,
  BookOpen, GraduationCap, RotateCcw, List, LockKeyhole, MessageCircle, MessageCircleQuestion, MessagesSquare, Moon, Network,
  PencilLine, Plus, RefreshCw, Reply, Send, Split, Sun, Trash2, UnlockKeyhole, Users, X,
} from 'lucide-react'
import {ExampleTour} from './ExampleTour.tsx'
import {exampleRoom} from './example-debate.ts'
import {practiceUpdate} from './practice.ts'
import {Brand} from './Brand.tsx'
import {Illustration,exampleScene} from './Illustration.tsx'
import {Dialog} from './RoomDialog.tsx'
import {CreditPicker} from './CreditPicker.tsx'
import {CreditAction,InfluenceDetail,SourceButton} from './Influence.tsx'
import type {Connection} from './influence.ts'
import {LiveSpectrum,AuthorDialog,SpectrumPreview,roomConnections} from './LiveSpectrum.tsx'
import {examplesFor} from './positions.ts'
import {Person} from './Person.tsx'
import {ConversationGraph} from './ConversationGraph.tsx'
import {anotherView,kindNames,stanceNames,featuredRooms,type Post,type Room,type Command,type Kind} from './forum.ts'
import {recent,remember,send,temporary} from './room-client.ts'
import {readRoute,roomHash} from './room-activity.ts'
import {DiscussionPace,JoinDebate} from './DiscussionPace.tsx'
import {useDiscussion} from './use-discussion.ts'
import './styles.css'
import './home.css'
import './forum.css'
import './live-spectrum.css'
import './influence.css'
import './example-tour.css'
import './discussion-pace.css'

const icons={point:MessageCircle,agree:Plus,question:MessageCircleQuestion,challenge:Split,bridge:GitMerge}
const hints={
  point:'What do you think, and why?',
  agree:'What can you add to this idea?',
  question:'What would you like to understand better?',
  challenge:'Which part do you see differently? Explain why.',
  bridge:'What do these points have in common? How might they fit together?',
}
const privateMaps='https://leenamja.github.io/premise/'
const message=(error:unknown)=>error instanceof Error?error.message:'Something went wrong. Try again.'
const short=(text:string,n=100)=>text.length>n?text.slice(0,n-1)+'…':text
const featured=(id:string)=>featuredRooms.find(r=>r.id===id)
const count=(n:number,what:string)=>n+' '+what+(n===1?'':'s')
const stats=(room:Room)=>count(room.members.length,'participant')+' · '+count(room.posts.filter(p=>!p.starter&&!p.removed).length,'point')
const stamp=(p:Post)=>p.starter?'Example':new Date(p.created).toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})

function NewRoom({close}:{close:()=>void}){
  const [prompt,setPrompt]=useState('')
  const [error,fail]=useState('')
  const [busy,wait]=useState(false)
  return <Dialog title="Start a room" close={close} busy={busy}>
    <form onSubmit={async e=>{
      e.preventDefault()
      wait(true)
      try {
        const room=await send({action:'create',prompt})
        remember(room)
        location.hash='room/'+room.id
        close()
      }catch(err){fail(message(err));wait(false)}
    }}>
      <label>What should people take a position on?
        <textarea required minLength={8} maxLength={180} rows={3} value={prompt} onChange={e=>setPrompt(e.target.value)}
          placeholder="Universities should stop using grades in first year."/>
      </label>
      <p>Write a statement that people can agree or disagree with.</p>
      <div className="room-notice"><Link2 size={19}/><p><b>Unlisted.</b> Anyone with the link can read and write. This browser keeps your host controls, including closing the room and removing points.</p></div>
      {error&&<p role="alert">{error}</p>}
      <button className="rose-action" disabled={busy||prompt.trim().length<8}>{busy?'Creating…':'Create room'}<ArrowRight size={17}/></button>
    </form>
  </Dialog>
}

function Lobby({create}:{create:()=>void}){
  const [rooms,setRooms]=useState<Record<string,Room>>({})
  const history=recent()
  useEffect(()=>{
    let mounted=true
    for(const item of featuredRooms)send({action:'read',id:item.id}).then(room=>{
      if(mounted)setRooms(prev=>({...prev,[item.id]:room}))
    }).catch(()=>{})
    return ()=>{mounted=false}
  },[])
  return <main className="lobby">
    <section className="lobby-cover">
      <div className="forum-width cover-text">
        <div>
          <div className="eyebrow"><MessagesSquare size={18}/> Discussion rooms</div>
          <h1>Where do you <em>stand?</em></h1>
          <p>Follow five speakers through a debate, then take a position of your own. Join others live or reply whenever you like.</p>
          <div className="lobby-actions">
            <a className="rose-action" href="#example"><BookOpen size={18}/>Try the full example</a>
            <button className="plain-action" onClick={create}><Plus size={18}/>Start a room</button>
          </div>
        </div>
        <div className="lobby-debate">
          <SpectrumPreview/>
          <div className="lobby-join"><span>Continue with real people</span><JoinDebate/></div>
        </div>
      </div>
    </section>
    <section className="forum-width lobby-grid">
      <h2>Open discussions</h2>
      <div className="room-cards">
        {featuredRooms.map(item=><a className="room-card" key={item.id} href={'#room/'+item.id}>
          <span className="scene-cover"><Illustration scene={exampleScene(item.id)}/></span>
          <div className="room-body">
            <span className="eyebrow">{item.topic}</span>
            <h3>{rooms[item.id]?.prompt??item.prompt}</h3>
            <span className="room-count"><Users size={16}/>{rooms[item.id]?stats(rooms[item.id]):'Public room'}</span>
            <b>Join discussion <ArrowRight size={18}/></b>
          </div>
        </a>)}
      </div>
      {!!history.length&&<section className="recents"><h2>Recently visited</h2><p>Unlisted rooms you’ve opened in this browser</p>
        {history.map(r=><a key={r.id} href={'#room/'+r.id}><Link2 size={18}/>{r.prompt}<ArrowRight size={18}/></a>)}
      </section>}
      <p className="lobby-note"><Globe2 size={18}/> Open discussions are public. Points marked “Example” illustrate the debate and never count as participants.</p>
    </section>
  </main>
}

function Identity({post}:{post:Post}){
  const Icon=icons[post.kind]
  if(post.removed)return <div className="post-by">Point unavailable</div>
  return <div className="post-by">
    <span className={'face s'+post.stance} aria-hidden>{Array.from(post.name)[0]?.toUpperCase()}</span>
    <strong>{post.name}{post.mine&&' (you)'}</strong>
    <span className={'kind-tag '+post.kind}><Icon size={14}/>{kindNames[post.kind]}</span>
    <small>{stamp(post)}</small>
  </div>
}

function Spectrum({value,room,onChoose,form=false}:{value?:number,room:Room,onChoose:(n:number)=>void,form?:boolean}){
  return <div className={'spectrum'+(form?' in-form':'')} role="group" aria-label="Position on the room statement">
    {stanceNames.map((label,i)=>{
      const number=room.members.filter(m=>m.stance===i-2).length
      return <button type="button" key={label} className={'s'+(i-2)} disabled={room.locked}
        aria-pressed={value===i-2} onClick={()=>onChoose(i-2)} title={label}>
        {!form&&<span>{number}{value===i-2&&<Check size={15} aria-label="Your position"/>}</span>}
        {label}
      </button>
    })}
  </div>
}

type Compose = {target?:Post,position?:number,onlyStance?:boolean,bridge?:boolean,inspiredBy?:string}
function ComposeDialog({room,later,config,close,submit}:{room:Room,later:boolean,config:Compose,close:()=>void,submit:(cmd:Command)=>Promise<void>}){
  const me=room.members.find(m=>m.mine)
  const target=config.target
  const practice=room.id===exampleRoom.id
  const [name,rename]=useState(me?.name||(practice?'Guest':''))
  const [position,place]=useState(config.position??me?.stance)
  const [inspiredBy,pickSource]=useState(config.inspiredBy??'')
  const changing=!!me&&position!==undefined&&position!==me.stance
  const needMove=!!inspiredBy&&!changing
  const [text,write]=useState('')
  const [kind,choose]=useState<Kind>(config.bridge?'bridge':target?'agree':'point')
  const [second,connect]=useState('')
  const [busy,wait]=useState(false)
  const [error,fail]=useState('')
  const [id]=useState(()=>crypto.randomUUID())
  const choices=room.posts.filter(p=>!p.removed&&p.id!==target?.id)
  const stanceOnly=config.onlyStance
  const title=stanceOnly&&config.inspiredBy?'Change your position':stanceOnly?'Where do you stand?':target?'Reply to '+target.name:'Add a point'
  return <Dialog title={title} close={close} busy={busy}>
    <form onSubmit={async e=>{
      e.preventDefault()
      if(position===undefined||needMove)return
      const voice={id:room.id,name:name.trim(),stance:position,...(changing&&inspiredBy?{inspiredBy}:{})}
      const parents=target?[target.id]:[]
      if(kind==='bridge')parents.push(second)
      wait(true)
      try {
        await submit(stanceOnly?{...voice,action:'stance'}:{...voice,action:'post',kind,text,postId:id,parents})
        close()
      }catch(err){fail(message(err));wait(false)}
    }}>
      <p className="quote">{room.prompt}</p>
      <label>Display name<input required autoComplete="off" value={name} placeholder="Choose a nickname" maxLength={24} onChange={e=>rename(e.target.value)}/></label>
      {me&&me.name!==name&&<p>Your new name applies to all your points in this discussion.</p>}
      <fieldset><legend>Your position on the statement</legend><Spectrum room={room} value={position} onChoose={place} form/></fieldset>
      {needMove&&<p className="need-move">Choose a different position to credit this argument.</p>}
      {(changing||inspiredBy)&&<CreditPicker room={room} value={inspiredBy} onChange={pickSource}/>}
      {!stanceOnly&&<>
        {target&&<>
          <blockquote>{target.text}</blockquote>
          <fieldset><legend>How does your reply connect?</legend>
            <div className="reply-kinds">
              {(['agree','challenge','question','bridge'] as const).map(k=>{
                const Icon=icons[k]
                return <button key={k} type="button" aria-pressed={k===kind} onClick={()=>choose(k)} disabled={k==='bridge'&&!choices.length}><Icon size={16}/>{kindNames[k]}</button>
              })}
            </div>
          </fieldset>
          {kind==='bridge'&&<label>Connect a second point
            <select required value={second} onChange={e=>connect(e.target.value)}>
              <option value="">Choose another point…</option>
              {choices.map(p=><option key={p.id} value={p.id}>{p.name} — {short(p.text,90)}</option>)}
            </select>
          </label>}
          {kind==='bridge'&&second&&<blockquote>{choices.find(p=>p.id===second)?.text??'That point is no longer available.'}</blockquote>}
        </>}
        <label>{hints[kind]}
          <textarea required rows={3} maxLength={600} value={text} onChange={e=>write(e.target.value)} placeholder="Write in your own words…"/>
          <small>{text.length} / 600</small>
        </label>
      </>}
      {practice?<p>Only you can see your practice changes. Leaving or reloading clears them.</p>:<p>{featured(room.id)?'Anyone can see this.':'Everyone with the link can see this.'} Your name, positions and replies stay in the room. {!later&&'Live participants can see when you’re here. '}Avoid personal information.</p>}
      {error&&<p role="alert">{error}</p>}
      <button className="rose-action" disabled={busy||needMove||room.locked||!name.trim()||position===undefined||(!stanceOnly&&!text.trim())||(kind==='bridge'&&!second)}>
        {busy?'Saving…':room.locked?'Room closed':stanceOnly?'Save position':target?'Post reply':'Post point'} <Send size={16}/>
      </button>
    </form>
  </Dialog>
}

function CopyInvite({room,later}:{room:Room,later:boolean}){
  const [copied,set]=useState(false)
  async function copy(){
    const address=location.origin+'/'+roomHash(room.id,later)
    try {
      await navigator.clipboard.writeText(address)
      set(true)
      setTimeout(()=>set(false),2800)
    }catch{window.prompt('Share this room link. Anyone with the link can join.',address)}
  }
  return <button className="plain-action" onClick={copy}>{copied?<Check size={17}/>:<Copy size={16}/>}{copied?'Copied':'Copy link'}</button>
}

type Approval={title:string,body:string,cmd:Command}
function Thread({id,later}:{id:string,later:boolean}) {
  const practice=id===exampleRoom.id
  const [tour,guide]=useState(practice)
  const [resetting,reset]=useState(false)
  const [view,setView]=useState<'spectrum'|'map'|'list'>('spectrum')
  const list=view==='list'
  const stage=view==='spectrum'
  const [profile,selectAuthor]=useState<string>()
  const [connection,showLink]=useState<number>()
  const [selected,select]=useState<string|null>(null)
  const [composer,compose]=useState<Compose>()
  const [approval,confirm]=useState<Approval>()
  const [busy,wait]=useState(false)
  const [problem,inform]=useState('')
  const [participants,people]=useState(false)
  const [filter,filterBy]=useState('')
  const [notice,announce]=useState('')
  const panel=useRef<HTMLElement>(null)

  const {room,update,restorePractice,error,refresh,here,checked,checking,read,markRead}=useDiscussion(id,later,stage)

  useEffect(()=>{
    if(room)document.title=(practice?'Example debate':short(room.prompt,74))+' · Premise'
  },[room?.prompt,practice])
  useEffect(()=>{
    if(!selected || !panel.current)return
    panel.current.scrollTop=0
    if(matchMedia('(max-width:850px)').matches)panel.current.scrollIntoView({block:'nearest'})
  },[selected,view,tour])
  useEffect(()=>{
    if(!notice)return
    const timer=setTimeout(()=>announce(''),3500)
    return ()=>clearTimeout(timer)
  },[notice])
  function inspect(key:string) {
    select(key)
    if(list) {
      const row=document.getElementById('point-'+key)
      if(row)row.scrollIntoView({block:'nearest'})
    }
  }
  async function submit(cmd:Command){
    // Example sessions are self-contained. A failed local edit never falls
    // through to a real room or writes to the browser's room history.
    const next=practice?practiceUpdate(room!,cmd):await send(cmd)
    update(next)
    if(cmd.action==='post'){
      filterBy('')
      select(cmd.postId)
      announce(practice?'Added to this practice copy.':'Posted to the discussion.')
      document.querySelector('.point-feed')?.scrollTo(0,0)
    }
    if((cmd.action==='post'||cmd.action==='stance')&&cmd.inspiredBy){
      setView('spectrum')
      document.querySelector('.forum')?.scrollTo(0,0)
    }
    if(cmd.action==='stance')announce('Position saved.')
    if(cmd.action==='remove'||cmd.action==='report'){
      select(null)
      announce(cmd.action==='report'?'Reported and hidden for you.':'Point removed.')
    }
  }

  const warning=error&&<div className="sync-error" role="alert">{error}<button className="plain-action" onClick={refresh}><RefreshCw size={16}/>Retry</button></div>
  if(!room)return <main className="waiting"><a href="#home"><ArrowLeft size={16}/> All rooms</a>{warning||<p role="status">Opening discussion…</p>}</main>
  function switchExample(guided:boolean){
    guide(guided)
    filterBy('')
    select(null)
    setView('spectrum')
    announce('')
    document.querySelector('.forum')?.scrollTo(0,0)
  }
  if(tour)return <ExampleTour explore={(target,point)=>{
    switchExample(false)
    setView(target)
    if(point)select(point.id)
  }}/>
  const {posts,locked,host,prompt,members}=room
  const me=members.find(m=>m.mine)
  const credits=roomConnections(room)
  const detail=credits.find(c=>c.move.revision===connection)
  function inspectCredit(link:Connection){
    selectAuthor(undefined)
    showLink(link.move.revision)
  }
  const credit=me&&!locked?(post:Post)=>{
    selectAuthor(undefined)
    compose({onlyStance:true,inspiredBy:post.id})
  }:undefined
  const person=[...members,...examplesFor(posts)].find(m=>m.author===profile)
  function onMap(post:Post) {
    selectAuthor(undefined)
    showLink(undefined)
    select(post.id)
    setView('map')
  }
  function showAuthor(author:string){
    people(false)
    showLink(undefined)
    selectAuthor(author)
  }
  const chosen=posts.find(p=>p.id===selected)
  const replies=chosen?posts.filter(p=>p.parents.includes(chosen.id)):[]
  const parents=chosen?posts.filter(p=>chosen.parents.includes(p.id)):[]
  const alternative=anotherView(posts,selected,me?.stance)
  const invitation=(practice||room.id==='appeals')&&!locked&&!posts.some(p=>p.mine)?posts.find(p=>p.id==='a3'):undefined
  const visible=[...posts].reverse().filter(p=>!filter || filter==='mine'&&p.mine ||
    !p.removed&&(p.kind===filter||filter==='position'+p.stance))
  function explore(){
    if(!alternative)return
    filterBy('')
    if(stage){showAuthor(alternative.author);select(alternative.id);return}
    inspect(alternative.id)
    if(list)requestAnimationFrame(()=>document.getElementById('point-'+alternative.id)?.scrollIntoView({block:'nearest'}))
  }
  const starter=featured(id)
  const ask=(action:Approval)=>{inform('');confirm(action)}
  const startReply=(target:Post,bridge=false)=>{if(!locked&&!target.removed)compose({target,bridge})}
  const openReply=(key:string)=>{
    const target=posts.find(p=>p.id===key)
    if(target)startReply(target)
  }
  const links=(heading:string,items:Post[])=>!!items.length&&<div className="links-group">
    <h3>{heading} · {items.length}</h3>
    {items.map(p=><button key={p.id} onClick={()=>inspect(p.id)}><span><b>{p.removed?'Point unavailable':p.name}</b>{short(p.text,96)}</span><ArrowRight size={16}/></button>)}
  </div>
  return <main className={practice?'thread practice':'thread'}>
    <div className="room-head">
      <div className="thread-info">
        <a href="#home" aria-label="All rooms"><ArrowLeft size={16}/>All rooms</a>
        {practice?<div className="practice-actions">
          <button onClick={()=>switchExample(true)}><BookOpen size={16}/>Replay guide</button>
          <button onClick={()=>reset(true)}><RotateCcw size={15}/>Reset example</button>
        </div>:<>
        <span>{starter?<Globe2 size={15}/>:<Link2 size={15}/>}{starter?'Public':'Unlisted'}{host?' · Host':''}</span>
        <button onClick={()=>people(true)}><Users size={16}/>{count(members.length,'participant')}</button>
        <div className="thread-tools">
          {host&&<button className="plain-action" onClick={()=>ask({
            title:locked?'Reopen room':'Close room',body:locked?'People with the link can participate again.':'Everyone can still read. New points and position changes will pause until you reopen the room.',
            cmd:{action:'lock',id,locked:!locked}})}>{locked?<UnlockKeyhole size={16}/>:<LockKeyhole size={16}/>}{locked?'Reopen':'Close room'}</button>}
          {id==='appeals'&&<a className="back-to-guide" href="#example"><BookOpen size={16}/>Guide</a>}
          <CopyInvite room={room} later={later}/>
        </div></>}
      </div>
      {practice&&<div className="practice-note">
        <span><GraduationCap size={19}/><strong>Private practice</strong></span>
        <p>Your edits stay private and clear when you leave or reload.</p>
        <JoinDebate/>
      </div>}
      <h1 dir="auto">{prompt}</h1>
      {!practice&&<DiscussionPace room={room} later={later} credits={credits} here={here}
        offline={!!error} checking={checking} checked={checked} refresh={refresh}
        open={showAuthor} show={inspectCredit} viewPoint={onMap} reply={startReply}
        people={()=>people(true)} read={read} markRead={markRead}/>}
      {!stage&&<div className="stance-row">
        <div><strong>{me?'Your position':'Where do you stand?'}</strong>
          <small>{locked?'Room closed':me?stanceNames[me.stance+2]+' · Change anytime':'Choose to join the spectrum'}</small>
        </div>
        <Spectrum value={me?.stance} room={room} onChoose={position=>compose({onlyStance:true,position})}/>
      </div>}
    </div>
    {warning}
    <div className="room-tools">
      <div role="group" aria-label="Discussion view" className="room-views">
        <button aria-pressed={stage} onClick={()=>setView('spectrum')}><Users size={17}/>Spectrum</button>
        <button aria-pressed={view==='map'} onClick={()=>setView('map')}><Network size={16}/>Map</button>
        <button aria-pressed={list} onClick={()=>setView('list')}><List size={17}/>List</button>
      </div>
      {invitation?<button className="another-view" onClick={()=>startReply(invitation)}><Reply size={16}/>Answer Leah’s question</button>:
        alternative&&<button className="another-view" onClick={explore} title={me?'Find a position different from yours':'Read another perspective'}><Split size={16}/>{me?'Different position':'Next perspective'}</button>}
      <span className={'refresh-state'+(error?' paused':'')} role="status">{notice|| (practice?count(posts.filter(p=>!p.removed).length,'point')+' · Only you can see your edits':error?'Reconnecting':locked?'Read only':count(posts.filter(p=>!p.starter&&!p.removed).length,'point')+(later?'':' · Updates automatically'))}</span>
      <button className="rose-action" disabled={locked} onClick={()=>compose({})}><PencilLine size={17}/>{locked?'Room closed':'Add a point'}</button>
    </div>
    {stage?<LiveSpectrum room={room} later={later} here={here} links={credits} credit={credit} show={inspectCredit} choose={position=>compose({onlyStance:true,position})}
      open={showAuthor} viewPoint={onMap} reply={startReply}/>:<div className="conversation">
      <div className="room-stage">
        {!list?<ConversationGraph locked={locked} prompt={prompt} posts={posts} selected={selected} onSelect={inspect} onReply={openReply}/>
          :<div className="feed">
            <div><b>Newest first</b><select aria-label="Filter points" value={filter} onChange={e=>filterBy(e.target.value)}>
              <option value="">All connections</option><option value="mine">My points</option>
              <optgroup label="Position when posted">
                {stanceNames.map((name,i)=><option key={name} value={'position'+(i-2)}>{name}</option>)}
              </optgroup>
              {Object.entries(kindNames).map(([k,v])=><option key={k} value={k}>{v}</option>)}
            </select></div>
            <div className="point-feed">
              {!visible.length&&<p>{posts.length?'No points match this filter.':'Be the first to add a point.'}</p>}
              {visible.map(p=><article className={selected===p.id?'focused':''} id={'point-'+p.id} key={p.id}>
                <button className="read-post" onClick={()=>inspect(p.id)} aria-pressed={selected===p.id}>
                  <Identity post={p}/>
                  <span dir="auto" className="words">{p.text}</span>
                </button>
                {!p.removed&&<div className="feed-meta"><span>{stanceNames[p.stance+2]}</span>
                  {p.parents.length>0&&<button onClick={()=>inspect(p.id)}><Link2 size={15}/>{count(p.parents.length,'connection')}</button>}
                  <CreditAction post={p} credit={credit}/>
                  <button disabled={locked} onClick={()=>startReply(p)}><Reply size={15}/>Reply</button></div>}
              </article>)}
            </div>
          </div>}
      </div>
      <aside className="room-aside" ref={panel} aria-label="Point details" aria-live="polite">
        {chosen?<div className="point-detail" key={chosen.id}>
          <header><h2>Point details</h2><button className="round" aria-label="Close details" onClick={()=>select(null)}><X size={18}/></button></header>
          <Identity post={chosen}/>
          {!chosen.removed&&<button className="author-jump" onClick={()=>showAuthor(chosen.author)}><Users size={15}/>View their arguments</button>}
          {!chosen.removed&&<>
            <p className="words" dir="auto">{chosen.text}</p>
            <p className="subtle">{stanceNames[chosen.stance+2]} at the time of writing</p>
            {credits.filter(c=>c.source.id===chosen.id).map(c=><SourceButton link={c} key={c.move.revision} show={inspectCredit}/>)}
            <CreditAction post={chosen} credit={credit}/>
            {!locked&&<div className="detail-tools">
              <button className="rose-action" onClick={()=>startReply(chosen)}><Reply size={16}/>Reply</button>
              {posts.some(p=>p.id!==chosen.id&&!p.removed)&&<button className="plain-action" onClick={()=>startReply(chosen,true)}><GitMerge size={16}/>Bridge</button>}
            </div>}
            {!chosen.starter&&<div className="mod-tools">
              {(chosen.mine||host)&&<button onClick={()=>ask({title:'Remove point',body:practice?'This removes the text from your practice copy. Replies stay connected.':'This erases the text for everyone. Existing replies stay connected to a placeholder.',cmd:{action:'remove',id,postId:chosen.id}})}><Trash2 size={15}/>Remove</button>}
              {!chosen.mine&&<button onClick={()=>ask({title:'Report point',body:'Report harassment, spam or personal information. This hides the point for you. After three separate reports its text is removed for everyone.',cmd:{action:'report',id,postId:chosen.id}})}><Flag size={15}/>Report</button>}
            </div>}
          </>}
          {links('Responds to',parents)}{links('Replies',replies)}
        </div>:<div className="intro-aside">
          <div className="eyebrow"><MessagesSquare size={19}/>Joining in</div>
          <h2>{!posts.length?'Start the conversation':'Follow a connection'}</h2>
          <p>{!posts.length?'Copy the room link to invite people. Add the first point to get the discussion started.':'Select a point to read it and see its replies. Choose Reply to add your own connected point.'}</p>
          <div className="legend">
            {(['agree','challenge','question','bridge'] as const).map((k,i)=>{
              const Icon=icons[k]
              return <div className={k} key={k}><i><Icon size={19}/></i><span><b>{kindNames[k]}</b>{['Add a supporting reason','Offer a different view','Ask for clarification','Connect two points'][i]}</span></div>
            })}
          </div>
          <small>{practice?'Explore freely. Only you can see your changes.':starter?'Example voices are fictional. Only participants count on the spectrum.':'Anyone with the room link can read this conversation.'}</small>
        </div>}
      </aside>
    </div>}
    {detail&&<InfluenceDetail link={detail} close={()=>showLink(undefined)} open={showAuthor} viewPoint={onMap}/>}
    {person&&<AuthorDialog key={person.author} links={credits} credit={credit} show={inspectCredit} member={person} posts={posts} moves={room.moves??[]} close={()=>selectAuthor(undefined)}
      viewPoint={onMap} reply={locked?undefined:post=>{selectAuthor(undefined);startReply(post)}}
      change={person.mine&&!locked?()=>{selectAuthor(undefined);compose({onlyStance:true})}:undefined}/>}
    {composer&&<ComposeDialog config={composer} room={room} later={later} close={()=>compose(undefined)} submit={submit}/>}
    {resetting&&<Dialog title="Reset this example?" close={()=>reset(false)}>
      <div className="dialog-copy">
        <p>This clears your practice points and position and starts the guide again. The original debate stays intact.</p>
        <button className="rose-action" onClick={()=>{
          restorePractice()
          reset(false)
          switchExample(true)
        }}>Reset example</button>
        <button className="plain-action" onClick={()=>reset(false)}>Keep exploring</button>
      </div>
    </Dialog>}
    {approval&&<Dialog title={approval.title} close={()=>confirm(undefined)} busy={busy}>
      <div className="dialog-copy"><p>{approval.body}</p>
        {problem&&<p role="alert">{problem}</p>}
        <button disabled={busy} className="rose-action" onClick={async()=>{
          wait(true)
          try{await submit(approval.cmd);confirm(undefined)}catch(err){inform(message(err))}finally{wait(false)}
        }}>{approval.title}</button>
      </div>
    </Dialog>}
    {participants&&<Dialog title="Participants" close={()=>people(false)}>
      <div className="dialog-copy"><p>These are the last positions people shared. {!later&&'A green dot means they had this room open in Live within the last 30 seconds. '}Nicknames are unverified.</p>
        {members.map(m=><button className="person member-link" key={m.author} onClick={()=>showAuthor(m.author)}><Person author={m.author}/>{here.includes(m.author)&&<i className="present-dot" aria-label="Here live"/>}<b>{m.name}{m.mine&&' (you)'}</b><span>{stanceNames[m.stance+2]}</span><ArrowRight size={15}/></button>)}
        {!members.length&&<p>No one has taken a position yet.</p>}
      </div>
    </Dialog>}
  </main>
}

function App(){
  const route=()=>readRoute(location.hash)
  const [{id,later},go]=useState(route)
  const [dark,theme]=useState(()=>{try{return localStorage.getItem('premise.theme')==='dark'}catch{return false}})
  const [modal,set]=useState<'new'|'help'|null>(null)
  const view=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    const change=()=>{
      const next=route()
      go(next)
      set(null)
      if(id!==next.id){
        view.current?.scrollTo(0,0)
        document.title='Premise · Discussion rooms'
      }
    }
    window.addEventListener('hashchange',change)
    return ()=>window.removeEventListener('hashchange',change)
  },[id])
  useEffect(()=>{
    document.documentElement.dataset.theme=dark?'dark':'light'
    try{localStorage.setItem('premise.theme',dark?'dark':'light')}catch{ /* optional */ }
  },[dark])
  return <div className={'forum'+(id?' reading':'')} ref={view}>
    <header className="forum-top"><div className="forum-width">
      <Brand/>
      <a className="to-maps" href={privateMaps}>Private maps <ArrowUpRight size={16}/></a>
      <button className="round" aria-label="How it works" title="How it works" onClick={()=>set('help')}><CircleHelp size={20}/></button>
      <button className="round" aria-label={dark?'Use light theme':'Use dark theme'} onClick={()=>theme(!dark)}>{dark?<Sun size={20}/>:<Moon size={20}/>}</button>
    </div></header>
    {temporary&&id!==exampleRoom.id&&<div className="sync-error">This browser blocks storage. You’ll lose author and host controls when you reload.</div>}
    {id?<Thread key={id} id={id} later={later}/>:<Lobby create={()=>set('new')}/>}
    {modal==='new'&&<NewRoom close={()=>set(null)}/>}
    {modal==='help'&&id===exampleRoom.id&&<Dialog title="Join the example debate" close={()=>set(null)}>
      <div className="dialog-copy">
        <p>Use Next step to see how the discussion unfolds. Select a speaker or a connection to read the argument behind a move.</p>
        <p>Choose Join live to see people move as they respond, or At your pace to check in later. Both open the same public discussion with all 12 starting arguments.</p>
        <JoinDebate/>
        <p>Choose private practice to pick a position, write a reply or connect two points. Once you have a position, try This changed my mind on another speaker’s argument.</p>
        <p>Practice changes are visible only to you and disappear when you leave or reload. Your practice edits never carry over into the public discussion.</p>
      </div>
    </Dialog>}
    {modal==='help'&&id!==exampleRoom.id&&<Dialog title="How discussion rooms work" close={()=>set(null)}>
      <div className="dialog-copy">
        <a className="help-example" href="#example"><BookOpen size={17}/>Try the full example</a>
        <h3>One conversation, two speeds</h3>
        <p>Live checks for moves every few seconds. A green dot marks a participant active in Live within 30 seconds. At your pace waits for you to check for updates, save an edit or reopen the room. Either way, your points and position stay in the same discussion.</p>
        <p>Catch up lists other people’s new contributions and moves in this browser. Replay a move, follow a credit, or reply. Mark as read clears the list for this room.</p>
        <h3>Read first or pick a position</h3>
        <p>Choose a spot, then a nickname. Select a person to read their arguments and see what they thought when they wrote each one. Switch spots whenever you like. The spectrum shows everyone who took a position, including people who have since left.</p>
        <h3>Show what changed your mind</h3>
        <p>Once you have a position, select This changed my mind on someone else’s argument, or choose an argument when moving. Credit is optional and visible to the room. The line runs from the writer to the person who moved. Select it to read the exact point. Use the controls below the spectrum to revisit earlier connections.</p>
        <h3>Write in connected points</h3>
        <p>Add a point to the main statement, or reply to a point. Use Bridge to connect two ideas with your own explanation. After you choose a position, use Different position to find another viewpoint. If no other participant has shared one, it shows a labeled example when available.</p>
        <h3>Know who can read it</h3>
        <p>Open discussions are public. Unlisted rooms are accessible to anyone with the link. Nicknames, positions, points and the last 40 position changes are shared in the room. Replay shows up to five recent moves. Examples are fictional. Private maps stay in your browser.</p>
        <h3>Keep it respectful</h3>
        <p>Select a point to report it or remove your own. Three separate browser reports remove the text for everyone. The creator of an unlisted room can remove points and close or reopen the room. Browser data holds these controls. Clearing it or switching devices loses them.</p>
      </div>
    </Dialog>}
  </div>
}
createRoot(document.getElementById('root')!).render(<App/>)
