import {featuredRooms,type Move,type Room} from './forum.ts'
import {examplesFor} from './positions.ts'

// The guide reveals the same points visitors can reply to in the public room.
// Each chapter shows selected quotes and ends at the indicated post ID.
const opening=featuredRooms.find(r=>r.id==='appeals')!
type Chapter={title:string,body:string,postIds:string[],through:string,move?:Move}
export const chapters:Chapter[]=[
  {
    title:'Rent is due on Friday',
    body:'An algorithm turns down a rent grant. Felix wants a second look. Leah worries about everyone else waiting for help.',
    postIds:['b1','a'],through:'c1',
  },
  {
    title:'Would a reviewer open the lease?',
    body:'Leah asks Felix to picture the decision from the reviewer’s desk.',
    postIds:['a2'],through:'a2',
  },
  {
    title:'Felix changes sides',
    body:'Felix now favors an audit. Select the line to read the argument he credits.',
    postIds:['b'],through:'b',
    move:{author:'example-b',from:1,to:-1,inspiredBy:'a2',revision:3,created:0},
  },
  {
    title:'Who pays while you wait?',
    body:'Erin brings the debate back to Friday. Noor asks what a hearing would cost the family.',
    postIds:['e2','c'],through:'c',
  },
  {
    title:'Jay finds a compromise',
    body:'Noor’s question changes Jay’s mind. He connects her idea to Leah’s concern, but they still disagree about who gets help first.',
    postIds:['d','a3'],through:'a3',
    move:{author:'example-d',from:-1,to:1,inspiredBy:'c',revision:5,created:0},
  },
]

// Each chapter advances the room by one revision. Rebuild visible history from
// the beginning so stepping back also rewinds profiles and attribution.
export function exampleAt(step:number):Room{
  if(!Number.isInteger(step)||step<0||step>=chapters.length)throw new RangeError('Unknown example step.')
  const revision=step+1
  const end=opening.posts.findIndex(p=>p.id===chapters[step].through)
  const posts=opening.posts.slice(0,end+1).map(p=>({...p,parents:[...p.parents]}))
  const moves=chapters.slice(0,revision).flatMap(c=>c.move?[{...c.move}]:[])
  return {id:'example',prompt:opening.prompt,host:false,locked:false,revision,posts,members:examplesFor(posts),moves}
}

export const exampleRoom=exampleAt(chapters.length-1)
