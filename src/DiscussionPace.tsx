import {useEffect,useState} from 'react'
import {Check,Clock3,History,MessagesSquare,Network,Play,Radio,RefreshCw,Reply,Users} from 'lucide-react'
import {Dialog} from './RoomDialog.tsx'
import {Floor} from './LiveSpectrum.tsx'
import {Person} from './Person.tsx'
import {Shift,SourceButton} from './Influence.tsx'
import type {Connection} from './influence.ts'
import type {Post,Room} from './forum.ts'
import {newMoments,replayPair,roomHash,type Moment} from './room-activity.ts'

export function JoinDebate(){
  return <div className="join-debate">
    <a className="rose-action" href="#room/appeals"><Radio size={18}/>Join live</a>
    <a className="plain-action" href="#room/appeals/later"><Clock3 size={17}/>At your pace</a>
  </div>
}

type Actions={
  open:(id:string)=>void, show:(link:Connection)=>void,
  viewPoint:(p:Post)=>void,reply:(p:Post)=>void
}
type PaceProps=Actions&{
  room:Room,later:boolean,credits:Connection[],here:string[],offline:boolean,
  checked?:number,checking:boolean,refresh:()=>void,read:number,markRead:()=>void,people:()=>void
}

const time=(n:number)=>new Date(n).toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit',second:'2-digit'})
const when=(n:number)=>new Date(n).toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})

export function DiscussionPace(props:PaceProps){
  const {room,later,here,offline,refresh,checked,checking,read,people}=props
  const [review,setReview]=useState(false)
  const updates=newMoments(room,read)
  const mode=(slow:boolean)=>{if(slow!==later)location.hash=roomHash(room.id,slow)}
  return <div className={'pace-bar'+(later?' slow':'')}>
    <div role="group" aria-label="How to follow the discussion" className="pace-choice">
      <button aria-pressed={!later} onClick={()=>mode(false)}><Radio size={17}/>Live</button>
      <button aria-pressed={later} onClick={()=>mode(true)}><Clock3 size={16}/>At your pace</button>
    </div>
    {later?<div className="paced-check">
      <button onClick={refresh} disabled={checking}><RefreshCw size={15}/>{checking?'Checking…':'Check for updates'}</button>
      <span role="status">{offline?'Couldn’t update':checked?'Checked '+time(checked):''}</span>
    </div>:<button className="here-status" title="Participants active in Live within 30 seconds" onClick={people}>
      <span>{!offline&&here.length>0&&<i className="present-dot"/>}{offline?'Reconnecting…':here.length+' here live'}</span>
      <span>{offline?'':here.length?'Watch positions change as people respond.':'Leave a reply for the next person.'}</span>
    </button>}
    {!!updates.length&&<button className="catch-up" onClick={()=>setReview(true)}>
      <History size={16}/>Catch up <b>{updates.length}</b>
    </button>}
    {later&&<p className="pace-hint">Same discussion. Updates load when you check, post or return.</p>}
    {review&&<CatchUp {...props} updates={updates} close={()=>setReview(false)}/>}
  </div>
}

function CatchUp({room,credits,updates,markRead,close,open,show,viewPoint,reply}:PaceProps&{updates:Moment[],close:()=>void}){
  const [playing,play]=useState<number>()
  const actions:Actions={
    open:id=>{close();open(id)},show:c=>{close();show(c)},
    viewPoint:p=>{close();viewPoint(p)},reply:p=>{close();reply(p)}
  }
  return <Dialog title="Catch up" close={close}>
    <div className="catch-list">
      <p>New activity since your last read, newest first. The room keeps the latest 40 moves.</p>
      {updates.map(event=>{
        const {revision,member,post,move,joined}=event
        const link=credits.find(c=>c.move.revision===revision)
        const stamp=post?.created??move?.created
        const parents=post?.parents.map(id=>room.posts.find(p=>p.id===id&&!p.removed)?.name).filter(Boolean)
        return <article key={revision}>
          <button className="catch-author" onClick={()=>actions.open(member.author)}>
            <Person author={member.author}/><b dir="auto">{member.name}</b>
            {joined?'joined':move?'moved':parents?.length?'replied to '+parents.join(' and '):'added a point'}
            {stamp&&<small>{when(stamp)}</small>}
          </button>
          {move&&<div className="catch-move">
            <Shift move={move}/>
            <button aria-expanded={playing===revision} onClick={()=>play(playing===revision?undefined:revision)}>
              <Play size={15}/>{playing===revision?'Hide replay':'Replay move'}
            </button>
          </div>}
          {move&&playing===revision&&<MomentReplay event={event} room={room} link={link} {...actions}/>}
          {link&&<SourceButton link={link} show={actions.show}/>}
          {post&&<>
            <p className="words" dir="auto">{post.text}</p>
            <div className="post-actions">
              <button onClick={()=>actions.viewPoint(post)}><Network size={15}/>View on map</button>
              {!room.locked&&<button onClick={()=>actions.reply(post)}><Reply size={15}/>Reply</button>}
            </div>
          </>}
        </article>
      })}
      {!updates.length&&<p><MessagesSquare size={16}/> No new activity.</p>}
      <button className="rose-action" onClick={()=>{markRead();close()}}><Check size={17}/>Mark as read</button>
    </div>
  </Dialog>
}

function MomentReplay({room,event,link,open,show}:Actions&{room:Room,event:Moment,link?:Connection}){
  const [start,walk]=useState(false)
  useEffect(()=>{
    const timer=setTimeout(()=>walk(true),650)
    return ()=>clearTimeout(timer)
  },[])
  const pair=replayPair(room,event.move!,event.member,link?.writer)
  return <div className="catch-replay">
    <span><Users size={14}/>Recorded move{link?' and credited writer':''}</span>
    <Floor members={start?pair.after:pair.before} open={open} small reset={!start}
      link={start?link:undefined} space={!!link} delayed show={show}/>
  </div>
}
