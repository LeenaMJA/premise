// Shared wire format. Private browser keys and moderation records never enter a Room.
export const kindNames = {point:'Point',agree:'Build on',challenge:'Challenge',question:'Question',bridge:'Bridge'} as const
export const stanceNames = ['Strongly disagree','Disagree','Unsure','Agree','Strongly agree'] as const
export type Kind = keyof typeof kindNames
export type Post = {
  id:string, name:string, author:string, text:string, parents:string[], kind:Kind,
  stance:number, created:number, removed:boolean, mine:boolean, starter:boolean
}
export type Room = {
  id:string, prompt:string, posts:Post[], host:boolean, locked:boolean, revision:number,
  members:{author:string,name:string,stance:number,mine:boolean}[]
}
type Voice = {name:string,stance:number}
export type Command =
  | {action:'read',id:string}
  | {action:'create',prompt:string}
  | ({action:'stance',id:string} & Voice)
  | ({action:'post',id:string,postId:string,kind:Kind,parents:string[],text:string} & Voice)
  | {action:'remove'|'report',id:string,postId:string}
  | {action:'lock',id:string,locked:boolean}

function opening(id:string, stance:number, text:string, kind:Kind='point', ...parents:string[]):Post {
  return {id,author:'example-'+id,name:'Voice '+id.toUpperCase(),stance,text,kind,parents,created:0,removed:false,mine:false,starter:true}
}

// These are editorial starting points, never participants or votes.
export const featuredRooms = [
  {id:'appeals',topic:'AI & justice',prompt:'People denied aid by an algorithm deserve a human hearing.',posts:[
    opening('a',2,'Imagine a rent deposit flagged as income. A reviewer could look at the lease and catch the mistake before someone loses their home.'),
    opening('b',-1,'If the same team handles appeals and new applications, a second hearing for me could delay your emergency grant.'),
    opening('c',1,'Even a perfectly accurate system owes me a chance to be heard. I want someone to answer for a decision that changes my life.'),
    opening('d',0,'What if reviewers have the power to reverse a decision but almost always defer to the software?','question','a'),
    opening('e',1,'Could we guarantee a hearing and give applicants temporary support while they wait? That puts the cost of delay on the city.','bridge','b','c'),
  ]},
  {id:'archive',topic:'Memory & consent',prompt:'A truth commission should open its archives even if some witnesses object.',posts:[
    opening('a',-2,'Testimony offered in confidence should stay confidential. Who would come forward next time if we broke that promise?'),
    opening('b',1,'A closed archive gives institutions a monopoly on the story. Families may have no other way to find out what happened.'),
    opening('c',0,'Removing names might protect a witness in a large city. In a small village, a single detail can identify a family.'),
    opening('d',-1,'A witness can consent to disclosing their own experience. Can they consent for everyone else named in it?','question','a'),
    opening('e',1,'Release records of official decisions now, then let witnesses choose when their own words become public.','bridge','a','b'),
  ]},
  {id:'housing',topic:'Housing & power',prompt:'Cities should transfer surplus public land to community trusts for permanently affordable homes.',posts:[
    opening('a',2,'A city can sell a plot only once. A trust can keep the next buyer and the buyer after them from being priced out.'),
    opening('b',-1,'Our winter shelter needs funding this year. A land sale could keep it open now. Future affordability will not house people tonight.'),
    opening('c',0,'Who gets a seat on the trust? Owners, renters and people waiting for housing may all want different things.'),
    opening('d',1,'Does the trust protect the tenants already living there while the site is redeveloped?','question','a'),
    opening('e',1,'Lease part of the site commercially to fund the shelter and keep the residential land in the trust. Would the rent cover both?','bridge','a','b'),
  ]},
]

// Rotate among other positions without treating popularity as evidence.
// Real contributions take priority. Example points only fill an empty queue.
export function anotherView(posts:Post[], selected:string|null, stance?:number) {
  const candidates=posts.filter(p=>!p.removed&&!p.mine&&(stance===undefined||p.stance!==stance))
  const real=candidates.filter(p=>!p.starter)
  const queue=real.length?real:candidates
  if(!queue.length)return undefined
  const current=queue.findIndex(p=>p.id===selected)
  const next=queue[(current+1)%queue.length]
  return next.id===selected?undefined:next
}
