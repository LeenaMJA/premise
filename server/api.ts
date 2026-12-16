import {execute,RoomError,type RoomStore} from './rooms.ts'
import type {Command} from '../src/forum.ts'

export type Repository = RoomStore & {
  permit(key:string,max:number,expires:number,now:number):Promise<boolean>
  here(id:string,now:number,author?:string):Promise<string[]>
}
const enc = new TextEncoder()
export async function hash(text:string) {
  const digest = await crypto.subtle.digest('SHA-256',enc.encode(text))
  return Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('')
}

async function parse(req:Request) {
  const reader=req.body?.getReader()
  if (!reader || !req.headers.get('content-type')?.startsWith('application/json'))
    throw new RoomError(400,'Expected a JSON request.')
  let body=''
  const decode=new TextDecoder()
  let size=0
  for(;;) {
    const {done,value}=await reader.read()
    if (done) break
    size+=value.length
    if(size>8192) {
      await reader.cancel()
      throw new RoomError(413,'Message too long.')
    }
    body+=decode.decode(value,{stream:true})
  }
  try {return JSON.parse(body+decode.decode()) as Command}
  catch {throw new RoomError(400,'Invalid JSON.')}
}

export async function api(req:Request,store:Repository) {
  const headers:Record<string,string>={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}
  try {
    if(req.method!=='POST') throw new RoomError(405,'A POST request is required.')
    const origin=req.headers.get('origin')
    if(origin && origin!==new URL(req.url).origin) throw new RoomError(403,'Open this room directly to participate.')
    const key=req.headers.get('x-room-key')
    if (!key || !/^[0-9a-f]{64}$/.test(key)) throw new RoomError(401,'A browser key is required. Reload this page.')
    const actor=await hash('member:'+key)
    const command=await parse(req)
    if(command?.action!=='read') {
      const now=Date.now()
      const creating=command?.action==='create'
      const period=creating ? 3600000 : 60000
      const window=Math.floor(now/period)
      // A per-window pseudonym limits bursts even if a visitor resets their browser key.
      const client=req.headers.get('cf-connecting-ip') || actor
      const bucket=await hash([creating,window,client].join('/'))
      const allowed=await store.permit(bucket,creating ? 16 : 100,(window+1)*period,now)
      if(!allowed) throw new RoomError(429,creating?'Room creation limit reached. Try again next hour.':'Too many updates. Try again in a minute.')
    }
    const room=await execute(store,actor,command)
    // Presence is opt-in, separate from the room revision, and can change
    // even when there is no new conversation body to return.
    const live=req.headers.get('x-room-live')
    if(command.action==='read' && (live==='1'||live==='join')) {
      const self=live==='join'?room.members.find(m=>m.mine)?.author:undefined
      const here=new Set(room.members.length?await store.here(room.id,Date.now(),self):[])
      // Return only public IDs already in the caller's snapshot. This also
      // caps the compact JSON header at 400 UUIDs (15,601 bytes).
      headers['X-Room-Here']=JSON.stringify(room.members.filter(m=>here.has(m.author)).map(m=>m.author))
    }
    const known=req.headers.get('x-room-revision')
    if(command.action==='read' && known===String(room.revision))
      return new Response(null,{status:204,headers})
    return Response.json(room,{headers})
  } catch(e) {
    if(e instanceof RoomError)return Response.json({error:e.message},{status:e.status,headers})
    return Response.json({error:'The room service is temporarily unavailable. Please try again.'},{status:503,headers})
  }
}
