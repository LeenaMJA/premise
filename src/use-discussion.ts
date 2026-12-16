import {useEffect,useRef,useState} from 'react'
import {exampleRoom} from './example-debate.ts'
import type {Room} from './forum.ts'
import {readRoom,remember} from './room-client.ts'
import {lastRead,rememberRead} from './room-activity.ts'

// Only Live makes repeat requests. A paused reader receives a fresh snapshot
// on entry, manual refresh and after their own successful edits.
export function useDiscussion(id:string,later:boolean,stage:boolean){
  const practice=id===exampleRoom.id
  const [room,show]=useState<Room|undefined>(practice?exampleRoom:undefined)
  const revision=useRef(practice?exampleRoom.revision:-1)
  const [error,fail]=useState('')
  const [retry,check]=useState(0)
  const [checking,spin]=useState(false)
  const [checked,stamp]=useState<number>()
  const [here,present]=useState<string[]>([])
  const [read,setRead]=useState(0)
  const joined=!!room?.members.some(m=>m.mine)
  const live=!later&&!practice

  function update(next:Room){
    if(!practice){
      fail('')
      if(later)stamp(Date.now())
    }
    if(next.revision<=revision.current)return
    if(revision.current===-1){
      remember(next)
      const seen=lastRead(next)
      setRead(seen)
      if(seen===next.revision)rememberRead(next)
    }
    revision.current=next.revision
    show(next)
  }
  function markRead(){
    if(room&&!practice){
      setRead(room.revision)
      rememberRead(room)
    }
  }
  function restorePractice(){
    if(!practice)return
    revision.current=exampleRoom.revision
    show(exampleRoom)
  }

  const interval=live?(stage?1400:2800):0
  const publishPresence=live&&joined
  useEffect(()=>{
    if(practice)return
    const controller=new AbortController()
    const {signal}=controller
    let running=false,lastPulse=0
    async function poll(){
      if(running||signal.aborted||(live&&document.hidden))return
      running=true
      if(later)spin(true)
      try{
        const pulse=publishPresence&&Date.now()-lastPulse>=12000
        const result=await readRoom(id,{revision:revision.current,signal,live:live?(pulse?'join':'1'):undefined})
        if(signal.aborted)return
        if(pulse)lastPulse=Date.now()
        if(result.room)update(result.room)
        if(live)present(old=>old.join()===result.here.join()?old:result.here)
        else stamp(Date.now())
        fail('')
      }catch(err){
        if(!signal.aborted){
          fail(err instanceof Error?err.message:'Unable to refresh the room.')
          present([])
        }
      }finally{
        running=false
        if(later&&!signal.aborted)spin(false)
      }
    }
    void poll()
    if(!live)return ()=>controller.abort()
    spin(false)
    const timer=setInterval(poll,interval)
    const resume=()=>{
      if(document.hidden){present([]);return}
      lastPulse=0
      void poll()
    }
    document.addEventListener('visibilitychange',resume)
    return ()=>{controller.abort();clearInterval(timer);document.removeEventListener('visibilitychange',resume)}
  },[id,live,later,interval,publishPresence,retry,practice])

  return {room,update,restorePractice,read,markRead,here:live?here:[],error,
    checking,checked,refresh:()=>check(n=>n+1)}
}
