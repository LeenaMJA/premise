import type {Move,Post,Room} from './forum.ts'
import {beforeMoves,type Member} from './positions.ts'

export type Moment={
  revision:number
  member:Member
  joined?:boolean
  post?:Post
  move?:Move
}

// A position change and a post made together are one event. Reconstruct from
// the latest, viewer-specific snapshot so removed and reported words go away.
export function newMoments({members,posts,moves=[]}:Room,after:number){
  const events=new Map<number,Moment>()
  const authors=new Map(members.map(member=>[member.author,member]))
  function record(revision:number|undefined,author:string,data:Partial<Moment>){
    if(revision===undefined||revision<=after)return
    const member=authors.get(author)
    if(!member||member.mine||author.startsWith('example-'))return
    events.set(revision,{revision,member,...events.get(revision),...data})
  }
  for(const m of members)record(m.joinedRevision,m.author,{joined:true})
  for(const post of posts)if(!post.starter&&!post.removed&&!post.mine)record(post.revision,post.author,{post})
  for(const move of moves)record(move.revision,move.author,{move})
  return [...events.values()].sort((a,b)=>b.revision-a.revision)
}

// For an individual replay, rewind later moves by the two people involved.
// The recorded move must still be in history, so its entire suffix is available.
export function replayPair(room:Room,move:Move,mover:Member,writer?:Member){
  const cast=writer?[writer,mover]:[mover]
  const after=beforeMoves(cast,(room.moves??[]).filter(m=>m.revision>move.revision))
  return {before:beforeMoves(after,[move]),after}
}

export function roomHash(id:string,later:boolean){
  return '#room/'+id+(later?'/later':'')
}
export function readRoute(hash:string){
  if(hash==='#example')return {id:'example',later:false}
  const match=/^#room\/([a-zA-Z0-9][a-zA-Z0-9_-]{0,63})(\/later)?$/.exec(hash)
  return {id:match?.[1]??'',later:!!match?.[2]&&match[1]!=='example'}
}

const key='premise.rooms.read.v1'
// Keep only revision numbers. Never cache names, stances or quotations.
function markers():[string,number][] {
  try{
    const data:unknown=JSON.parse(localStorage.getItem(key)||'[]')
    if(Array.isArray(data))return data.filter(v=>Array.isArray(v)&&v.length===2&&
      typeof v[0]==='string'&&Number.isSafeInteger(v[1])&&v[1]>=0).slice(0,15)
  }catch{ /* blocked storage */ }
  return []
}
export function lastRead({id,revision}:Room){
  const saved=markers().find(([name])=>name===id)?.[1]
  return saved!==undefined&&saved<=revision?saved:revision
}
export function rememberRead({id,revision}:Room){
  if(id==='example')return
  const saved=markers()
  if(saved.some(([name,value])=>name===id&&value>=revision))return
  const next=[[id,revision],...saved.filter(([name])=>name!==id)].slice(0,15)
  try{localStorage.setItem(key,JSON.stringify(next))}catch{ /* memory only */ }
}
