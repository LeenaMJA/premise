// Shared wire format. Private browser keys and moderation records never enter a Room.
export const kindNames = {point:'Point',agree:'Build on',challenge:'Challenge',question:'Question',bridge:'Bridge'} as const
export const stanceNames = ['Strongly disagree','Disagree','Unsure','Agree','Strongly agree'] as const
export const publicTopics = ['Society','Politics','Technology','Ethics','Education','Culture','Environment','Other'] as const
export type PublicTopic = typeof publicTopics[number]
export type Kind = keyof typeof kindNames
export type Post = {
  id:string, name:string, author:string, text:string, parents:string[], kind:Kind,
  stance:number, created:number, removed:boolean, mine:boolean, starter:boolean
  // New contributions share the revision of any move made while posting.
  // Starters, older records and hidden points don't have this field.
  revision?:number
}
// Revisions order movement even when two writes have the same timestamp.
// inspiredBy is the ID of the specific point the participant chose to credit.
export type Move = {author:string,from:number,to:number,created:number,revision:number,inspiredBy?:string}
export type Room = {
  id:string, prompt:string, posts:Post[], host:boolean, locked:boolean, revision:number,
  visibility?:'public'|'unlisted', topic?:string, listed?:boolean, reported?:boolean,
  members:{author:string,name:string,stance:number,mine:boolean,joinedRevision?:number}[]
  moves?:Move[]
}
type Voice = {name:string,stance:number,inspiredBy?:string}
export type Command =
  | {action:'read',id:string}
  | {action:'create',prompt:string,visibility?:'public'|'unlisted',topic?:string}
  | {action:'reportRoom',id:string}
  | ({action:'stance',id:string} & Voice)
  | ({action:'post',id:string,postId:string,kind:Kind,parents:string[],text:string} & Voice)
  | {action:'remove'|'report',id:string,postId:string}
  | {action:'lock',id:string,locked:boolean}

// Posts such as b1 and b belong to the same fictional speaker.
const names:Record<string,string>={a:'Leah',b:'Felix',c:'Noor',d:'Jay',e:'Erin'}
function opening(id:string, stance:number, text:string, kind:Kind='point', ...parents:string[]):Post {
  const voice=id[0]
  return {id,author:'example-'+voice,name:names[voice],stance,text,kind,parents,created:0,removed:false,mine:false,starter:true}
}

// These are editorial starting points, never participants or votes.
export const featuredRooms = [
  {id:'appeals',topic:'AI & justice',prompt:'People denied aid by an algorithm deserve a human hearing.',posts:[
    opening('a',-2,'A hearing for every denial could tie up the same staff who deliver urgent support. I would fund immediate grants first.'),
    opening('d1',-1,'I worry that hearings will delay emergency grants.','agree','a'),
    opening('b1',1,'A rent deposit could be mistaken for income. I think a second look at the lease would catch errors like that.'),
    opening('e',2,'Even when an algorithm gets the facts right, I deserve a chance to explain my situation to somebody who can change the outcome.'),
    opening('c1',0,'My rent is due Friday. If I ask for a hearing today, when would someone actually get to my file?','question','e'),
    opening('a2',-2,'Felix, imagine the reviewer has three minutes per appeal and sees the algorithm’s verdict first. Would they even open the lease?','challenge','b1'),
    opening('b',-1,'I used to favor hearings. But if reviewers just approve the software’s decisions, an independent audit could help more people.','agree','a2'),
    opening('e2',2,'An audit might catch the mistake for next year’s applicants. Who can reverse my denial in time to keep my apartment?','challenge','b'),
    opening('c',0,'Would the hearing be free, and could I get help while I wait for a decision? Both would change my answer.','question','a'),
    opening('d',1,'Noor’s question changed my mind. If the city pays temporary benefits during the appeal, we could guarantee a hearing without risking a family’s rent.','bridge','a','c'),
    opening('e3',2,'I’d take Jay’s temporary payment and still want Felix’s audit. One keeps me housed this month. The other could stop my neighbors getting the same bad decision.','bridge','d','b'),
    opening('a3',-2,'Suppose the city has one grant left. Does it go to a family waiting for a hearing or to the next family in line?','challenge','d'),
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
