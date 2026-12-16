import type {Move,Post,Room} from './forum.ts'

export type Member = Room['members'][number]
export type Placement = Member & {left:number, row:number, width:number}

// Each lane uses its own rows. Fractional centers preserve lane alignment when
// the viewport changes. Actors remain siblings so moving never remounts them.
export function floorSlots(cast:Member[], columns:number) {
  const counts=[0,0,0,0,0]
  for(const person of cast)counts[person.stance+2]++
  const used=[0,0,0,0,0]
  const people=cast.map(person=>{
    const lane=person.stance+2
    const index=used[lane]++
    const row=Math.floor(index/columns)
    const inRow=Math.min(columns,counts[lane]-row*columns)
    const width=20/inRow
    return {...person,left:lane*20+(index%columns+.5)*width,row,width}
  })
  return {people,counts,rows:Math.max(1,Math.ceil(Math.max(...counts)/columns))}
}

// Reverse the pending changes from the authoritative current positions.
// This also reconstructs the beginning of a replay when a person moved twice.
export function beforeMoves(members:Member[],pending:Move[]):Member[] {
  if(!pending.length)return members
  const from=new Map<string,number>()
  for(const move of pending)if(!from.has(move.author))from.set(move.author,move.from)
  return members.map(m=>from.has(m.author)?{...m,stance:from.get(m.author)!}:m)
}

// A burst of changes to different people can play at the same time. Keep
// successive changes for one person separate even if the two endpoints match.
export function liveSteps(moves:Move[]) {
  const slots=new Map<string,number>()
  const steps:Move[][]=[]
  for(const move of moves) {
    const index=slots.get(move.author)??0
    ;(steps[index]??=[]).push(move)
    slots.set(move.author,index+1)
  }
  return steps
}

export function byAuthor(posts:Post[],author:string) {
  return posts.filter(p=>!p.removed && p.author===author).reverse()
}

export function examplesFor(posts:Post[]):Member[]{
  const cast=new Map<string,Member>()
  for(const {author,name,stance,starter,removed} of posts){
    if(starter&&!removed)cast.set(author,{author,name,stance,mine:false})
  }
  return [...cast.values()]
}
