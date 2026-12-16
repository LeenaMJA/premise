import {featuredRooms,type Move,type Post,type Room} from './forum.ts'
import {examplesFor} from './positions.ts'

// The tour borrows the lobby's voices and adds context only in this local debate.
const opening=featuredRooms.find(r=>r.id==='appeals')!
const point=(id:string)=>opening.posts.find(p=>p.id===id)!

const rounds:Post[][]=[
  [
    point('a'),point('d1'),point('b1'),point('e'),
    {...point('c'),id:'c1',parents:['e'],
      text:'My rent is due Friday. If I ask for a hearing today, when would someone actually get to my file?'},
  ],
  [
    {...point('a'),id:'a2',kind:'challenge',parents:['b1'],
      text:'Felix, imagine the reviewer has three minutes per appeal and sees the algorithm’s verdict first. Would they even open the lease?'},
  ],
  [
    {...point('b'),kind:'agree',parents:['a2']},
  ],
  [
    {...point('e'),id:'e2',kind:'challenge',parents:['b'],
      text:'An audit might catch the mistake for next year’s applicants. Who can reverse my denial in time to keep my apartment?'},
    point('c'),
  ],
  [
    point('d'),
    {...point('e'),id:'e3',kind:'bridge',parents:['d','b'],
      text:'I’d take Jay’s temporary payment and still want Felix’s audit. One keeps me housed this month. The other could stop my neighbors getting the same bad decision.'},
    {...point('a'),id:'a3',kind:'challenge',parents:['d'],
      text:'Suppose the city has one grant left. Does it go to a family waiting for a hearing or to the next family in line?'},
  ],
]

type Chapter={title:string,body:string,postIds:string[],move?:Move}
export const chapters:Chapter[]=[
  {
    title:'Rent is due on Friday',
    body:'An algorithm turns down a rent grant. Felix wants a second look. Leah worries about everyone else waiting for help.',
    postIds:['b1','a'],
  },
  {
    title:'Would a reviewer open the lease?',
    body:'Leah asks Felix to picture the decision from the reviewer’s desk.',
    postIds:['a2'],
  },
  {
    title:'Felix changes sides',
    body:'Felix now favors an audit. Select the line to read the argument he credits.',
    postIds:['b'],
    move:{author:'example-b',from:1,to:-1,inspiredBy:'a2',revision:3,created:0},
  },
  {
    title:'Who pays while you wait?',
    body:'Erin brings the debate back to Friday. Noor asks what a hearing would cost the family.',
    postIds:['e2','c'],
  },
  {
    title:'Jay finds a compromise',
    body:'Noor’s question changes Jay’s mind. He connects her idea to Leah’s concern, but they still disagree about who gets help first.',
    postIds:['d','a3'],
    move:{author:'example-d',from:-1,to:1,inspiredBy:'c',revision:5,created:0},
  },
]

// Each chapter advances the room by one revision. Rebuild visible history from
// the beginning so stepping back also rewinds profiles and attribution.
export function exampleAt(step:number):Room{
  if(!Number.isInteger(step)||step<0||step>=chapters.length)throw new RangeError('Unknown example step.')
  const revision=step+1
  const posts=rounds.slice(0,revision).flat().map(p=>({...p,parents:[...p.parents]}))
  const moves=chapters.slice(0,revision).flatMap(c=>c.move?[{...c.move}]:[])
  return {id:'example',prompt:opening.prompt,host:false,locked:false,revision,posts,members:examplesFor(posts),moves}
}

export const exampleRoom=exampleAt(chapters.length-1)
