import type {Move,Post,Room} from './forum.ts'
import {examplesFor,type Member} from './positions.ts'

export type Connection={move:Move,source:Post,writer:Member,mover:Member}

// Resolve IDs against this viewer's latest snapshot. Never retain a second
// copy of an argument or infer a cause from proximity, agreement or a reply.
export function connections({posts,members,moves=[]}:Pick<Room,'posts'|'members'|'moves'>):Connection[]{
  const authors=new Map([...members,...examplesFor(posts)].map(m=>[m.author,m]))
  const visible=new Map(posts.filter(p=>!p.removed).map(p=>[p.id,p]))
  const result:Connection[]=[]
  for(const move of moves){
    if(!move.inspiredBy||move.from===move.to)continue
    const source=visible.get(move.inspiredBy)
    const writer=source&&authors.get(source.author)
    const mover=authors.get(move.author)
    if(source&&writer&&mover&&writer.author!==mover.author)result.push({move,source,writer,mover})
  }
  return result.reverse()
}

// During replay the arc belongs only to the move being shown. Outside
// playback, keep the most recent credit in focus until another is selected.
export function focusedConnection(links:Connection[],current:Move[],picked?:number){
  if(current.length)return links.find(c=>current.some(m=>m.revision===c.move.revision))
  return links.find(c=>c.move.revision===picked)??links[0]
}

type Anchor={x:number,y:number}
// Two speakers may end up in the same lane and even have the same name.
// Use a side arc for stacked figures, otherwise lead over their heads.
export function linkCurve(a:Anchor,b:Anchor,width:number,sideOffset:number){
  const stacked=Math.abs(a.x-b.x)<1
  const sign=a.x>width/2?-1:1
  const offset=sign*sideOffset
  const x1=a.x+(stacked?offset:0),x2=b.x+(stacked?offset:0)
  const y1=a.y+(stacked?50:0),y2=b.y+(stacked?50:0)
  const peak=Math.min(y1,y2)-39
  const xControl=stacked?x1+sign*24:0
  const cx1=stacked?xControl:x1,cx2=stacked?xControl:x2
  const cy1=stacked?y1:peak,cy2=stacked?y2:peak
  const midX=(x1+3*cx1+3*cx2+x2)/8,midY=(y1+3*cy1+3*cy2+y2)/8
  const d='M '+x1+' '+y1+' C '+[cx1,cy1,cx2,cy2,x2,y2].join(' ')
  const angle=Math.atan2(y2-cy2,x2-cx2)*180/Math.PI
  return {d,x1,y1,x2,y2,midX,midY,angle}
}
