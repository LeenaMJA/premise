import {featuredRooms,publicTopics,type PublicTopic} from '../src/forum.ts'
import {pageSize,type Debate,type DebatePage} from '../src/directory.ts'
import {directoryEntry} from './rooms.ts'
import type {Database} from './worker.ts'

// SQLite's built-in lower() only folds ASCII. Fold both sides here and use
// instr() to keep percent signs, underscores and quotes literal in searches.
const fold=(text:string)=>text.trim().normalize().toLowerCase()
const searchable=(entry:{prompt:string,topic:string})=>({
  ...entry,search:fold(entry.prompt)+'\n'+fold(entry.topic),
})
const categories:Record<string,PublicTopic>={appeals:'Technology',archive:'Ethics',housing:'Society'}
const featured=JSON.stringify(featuredRooms.map(({id,prompt})=>({
  id,...searchable({prompt,topic:categories[id]}),
})))

export function listingFor(id:string,body:string){
  const entry=directoryEntry(id,body)
  return entry
    ? {published:entry.published,listing:JSON.stringify(searchable(entry))}
    : {published:null,listing:null}
}

const keys=['q','topic','sort','page','live']
const orders={
  live:'live DESC, published DESC, id ASC',
  newest:'published DESC, id ASC',
  popular:'participants DESC, points DESC, published DESC, id ASC',
}
function filters(params:URLSearchParams){
  for(const key of params.keys()){
    if(!keys.includes(key)||params.getAll(key).length!==1)return
  }
  const q=params.get('q')??''
  const topic=params.get('topic')??''
  const sort=params.get('sort')??'live'
  const page=params.get('page')||'1'
  if(q.length>180||/[\p{Cc}\p{Cs}\p{Zl}\p{Zp}\p{Bidi_Control}]/u.test(q))return
  if(topic&&!publicTopics.some(t=>t===topic))return
  if(!Object.hasOwn(orders,sort))return
  if(!/^[1-9]\d*$/.test(page)||!Number.isSafeInteger(Number(page)*pageSize))return
  if(params.has('live')&&params.get('live')!=='1')return
  return {q:fold(q),topic,order:orders[sort as keyof typeof orders],page:Number(page),minLive:params.has('live')?1:0}
}

// Only the three built-in starter rooms need to read a body. They may have
// existing participants from before the directory, or no stored row at all.
// Every other candidate comes from the indexed, opt-in public projection.
// Count and page share one snapshot, even as presence leases change.
function query(order:string){
  return `
    WITH starters AS (
      SELECT json_extract(value,'$.id') AS id, value AS listing FROM json_each(?)
    ), candidates AS (
      SELECT id, listed_at AS published, 0 AS featured,
             json_extract(listing,'$.prompt') AS prompt,
             json_extract(listing,'$.topic') AS topic,
             json_extract(listing,'$.search') AS search,
             json_extract(listing,'$.participants') AS participants,
             json_extract(listing,'$.points') AS points
      FROM rooms WHERE listed_at>=0 AND listing IS NOT NULL
      UNION ALL
      SELECT s.id, 0, 1, json_extract(s.listing,'$.prompt'),
             json_extract(s.listing,'$.topic'), json_extract(s.listing,'$.search'),
             coalesce(json_array_length(r.body,'$.members'),0),
             (SELECT count(*) FROM json_each(r.body,'$.posts')
              WHERE json_extract(value,'$.removed')=0)
      FROM starters s LEFT JOIN rooms r ON r.id=s.id
    ), active AS (
      SELECT room, count(*) AS n FROM presence INDEXED BY presence_expires WHERE expires>? GROUP BY room
    ), matches AS (
      SELECT c.*, coalesce(active.n,0) AS live
      FROM candidates c LEFT JOIN active ON c.id=active.room
      WHERE instr(search,?)>0 AND (?='' OR topic=?) AND coalesce(active.n,0)>=?
    ), windowed AS (
      SELECT * FROM matches ORDER BY ${order} LIMIT ? OFFSET ?
    )
    SELECT (SELECT count(*) FROM matches) AS total,
      json_group_array(json_object(
        'id',id,'prompt',prompt,'topic',topic,'published',published,'featured',featured,
        'participants',participants,'points',points,'live',live
      )) AS items FROM windowed
  `
}

const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}
export async function directory(request:Request,db:Database){
  if(request.method!=='GET')return Response.json({error:'Use GET to browse public debates.'},{
    status:405,headers:{...headers,Allow:'GET'},
  })
  const input=filters(new URL(request.url).searchParams)
  if(!input)return Response.json({error:'Check your search and filters.'},{status:400,headers})
  const {q,topic,order,minLive,page}=input
  try{
    const row=await db.prepare(query(order))
      .bind(featured,Date.now(),q,topic,topic,minLive,pageSize,(page-1)*pageSize)
      .first<{total:number,items:string}>()
    if(row){
      const items:Debate[]=JSON.parse(row.items)
      for(const item of items)item.featured=Boolean(item.featured)
      return Response.json({items,total:row.total,page} satisfies DebatePage,{headers})
    }
  }catch{ /* Never expose database errors to a directory visitor. */ }
  return Response.json({error:'Public debates are temporarily unavailable. Try again shortly.'},{status:503,headers})
}
