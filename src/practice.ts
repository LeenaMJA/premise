import {kindNames,type Command,type Room} from './forum.ts'

const visitor='practice-you'

function clean(value:string,label:string,limit:number,multiline=false){
  const result=typeof value==='string'?value.trim():''
  if(!/[^\s\p{Cf}]/u.test(result)||result.length>limit)
    throw new Error('Enter '+label+' between 1 and '+limit+' characters long.')
  const line=multiline?result.replace(/[\t\r\n\p{Zl}\p{Zp}]/gu,''):result
  if(/[\p{Cc}\p{Cs}\p{Zl}\p{Zp}\p{Bidi_Control}]/u.test(line))
    throw new Error('Remove invisible control characters and try again.')
  return result
}

// This reducer has no transport or storage. Each accepted edit returns a new
// snapshot so resetting the practice room can reuse the original fixture.
export function practiceUpdate(room:Room,cmd:Command,now=Date.now()):Room {
  if(room.id!=='example'||!cmd||cmd.action==='create'||cmd.id!==room.id)
    throw new Error('This action is unavailable in the example.')
  const revision=room.revision+1
  if(cmd.action==='remove'){
    const target=room.posts.find(p=>p.id===cmd.postId)
    if(!target?.mine||target.author!==visitor||target.starter)
      throw new Error('Only your own practice points can be removed.')
    // Keep the node and edges so any replies still have a parent.
    const posts=room.posts.map(p=>p!==target?p:{
      ...p,removed:true,text:'',name:'',author:'',mine:false,stance:0,created:0,
    })
    return {...room,revision,posts}
  }
  if(cmd.action!=='stance'&&cmd.action!=='post')throw new Error('This action is unavailable in the example.')

  const name=clean(cmd.name,'a display name',24)
  const {stance,inspiredBy}=cmd
  if(!Number.isInteger(stance)||stance < -2||stance>2)throw new Error('Choose a position on the spectrum.')
  const me=room.members.find(m=>m.author===visitor)
  const visible=(id:string)=>room.posts.find(p=>p.id===id&&!p.removed)
  if(inspiredBy!==undefined){
    if(!me||me.stance===stance)throw new Error('Choose a different position to credit a point.')
    const source=visible(inspiredBy)
    if(!source||source.mine||source.author===visitor)throw new Error('Choose a visible point by someone else.')
  }
  if(cmd.action==='stance'&&me?.name===name&&me.stance===stance)return room
  const posts=room.posts.map(p=>p.author===visitor?{...p,name}:p)
  if(cmd.action==='post'){
    const {postId,kind,parents}=cmd
    if(typeof postId!=='string'||!/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/.test(postId)||posts.some(p=>p.id===postId))
      throw new Error('Start a new point to try again.')
    if(typeof kind!=='string'||!Object.hasOwn(kindNames,kind))throw new Error('Choose a connection type.')
    const required=kind==='bridge'?2:kind==='point'?0:1
    if(!Array.isArray(parents)||parents.length!==required||new Set(parents).size!==required||
       ![...parents].every(id=>visible(id)))
      throw new Error(required===2?'Choose two different visible points to connect.':
        required?'Choose one visible point to reply to.':'Start a new point without a reply target.')
    posts.push({id:postId,name,author:visitor,text:clean(cmd.text,'a point',600,true),kind,parents:[...parents],
      stance,created:now,mine:true,starter:false,removed:false})
  }
  const member={author:visitor,name,stance,mine:true}
  const members=me?room.members.map(m=>m===me?member:m):[...room.members,member]
  const moves=me&&me.stance!==stance
    ? [...(room.moves??[]),{author:visitor,from:me.stance,to:stance,created:now,revision,...(inspiredBy?{inspiredBy}:{})}].slice(-40)
    : room.moves
  return {...room,revision,posts,members,moves}
}
