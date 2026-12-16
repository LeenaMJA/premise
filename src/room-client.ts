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

export function recent() {
  try {
    const parsed:unknown=JSON.parse(localStorage.getItem('premise.rooms.recent')||'[]')
    if(Array.isArray(parsed)) return parsed.filter((v):v is {id:string,prompt:string}=>v&&typeof v.id==='string'&&/^[a-f0-9]{32}$/.test(v.id)&&typeof v.prompt==='string').slice(0,12)
  }catch { /* optional history */ }
  return []
}
export function remember({id,prompt}:Room) {
  if(!/^[a-f0-9]{32}$/.test(id))return
  try {localStorage.setItem('premise.rooms.recent',JSON.stringify([{id,prompt},...recent().filter(r=>r.id!==id)].slice(0,12)))}catch{ /* session only */ }
}
export async function send(command:Command):Promise<Room>
export async function send(command:Command,revision:number):Promise<Room|null>
export async function send(command:Command,revision?:number) {
  const headers=new Headers({'Content-Type':'application/json','X-Room-Key':device.key})
  if(revision!==undefined)headers.set('X-Room-Revision',String(revision))
  let response:Response
  try {
    response=await fetch('/api/room',{method:'POST',headers,body:JSON.stringify(command),credentials:'omit',
      cache:'no-store',signal:AbortSignal.timeout(14000)})
  }catch{throw new Error('Could not reach the room. Check your connection and try again.')}
  if(response.status===204 && revision!==undefined)return null
  const body=await response.json().catch(()=>null)
  if(!response.ok || !body?.id) throw new Error(body?.error || 'The discussion service is unavailable. Try again shortly.')
  return body as Room
}
