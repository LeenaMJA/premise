import type {Command,Room} from './forum.ts'

const storageKey='premise.rooms.key.v1'
function getDevice(){
  const fresh=Array.from(crypto.getRandomValues(new Uint8Array(32)),n=>n.toString(16).padStart(2,'0')).join('')
  try {
    const saved=localStorage.getItem(storageKey)
    if(!saved || !/^[0-9a-f]{64}$/.test(saved)) localStorage.setItem(storageKey,fresh)
    const key=localStorage.getItem(storageKey)
    if(key)return {key,temporary:false}
  }catch{ /* blocked browser storage */ }
  return {key:fresh,temporary:true}
}
const device=getDevice()
export const temporary=device.temporary

type Recent=Pick<Room,'id'|'prompt'|'visibility'>&{host?:boolean}
export function recent() {
  try {
    const parsed:unknown=JSON.parse(localStorage.getItem('premise.rooms.recent')||'[]')
    if(Array.isArray(parsed)) return parsed.filter((v):v is Recent=>v&&typeof v.id==='string'&&/^[a-f0-9]{32}$/.test(v.id)&&typeof v.prompt==='string').slice(0,12)
  }catch { /* optional history */ }
  return []
}
export function remember({id,prompt,visibility,host}:Room) {
  if(!/^[a-f0-9]{32}$/.test(id))return
  try {localStorage.setItem('premise.rooms.recent',JSON.stringify([{id,prompt,visibility,host},...recent().filter(r=>r.id!==id)].slice(0,12)))}catch{ /* session only */ }
}
type Check={revision:number,live?:'1'|'join',signal?:AbortSignal}

export async function send(command:Command):Promise<Room>{
  const {room}=await request(command)
  if(!room)throw new Error('No discussion received. Please try again.')
  return room
}

export function readRoom(id:string,options:Check){
  return request({action:'read',id},options)
}

async function request(command:Command,options?:Check) {
  const headers=new Headers({'Content-Type':'application/json','X-Room-Key':device.key})
  if(options){
    headers.set('X-Room-Revision',String(options.revision))
    if(options.live)headers.set('X-Room-Live',options.live)
  }
  const timeout=AbortSignal.timeout(14000)
  const signal=options?.signal?AbortSignal.any([timeout,options.signal]):timeout
  let response:Response
  try {
    response=await fetch('/api/room',{method:'POST',headers,body:JSON.stringify(command),credentials:'omit',
      cache:'no-store',signal})
  }catch{throw new Error('Could not reach the room. Check your connection and try again.')}
  const raw=response.headers.get('X-Room-Here')
  let here:string[]=[]
  if(raw){
    try{
      const values:unknown=JSON.parse(raw)
      if(Array.isArray(values))here=values.filter((v):v is string=>typeof v==='string')
    }catch{ /* presence never blocks the conversation */ }
  }
  if(response.status===204 && options)return {room:null,here}
  const body=await response.json().catch(()=>null)
  if(!response.ok || !body?.id) throw new Error(body?.error || 'The discussion service is unavailable. Try again shortly.')
  return {room:body as Room,here}
}
