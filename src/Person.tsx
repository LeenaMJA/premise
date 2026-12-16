import { memo } from 'react'
import './person.css'

const ink = '#402d47'
const linen = '#fff6e3'
const gold = '#ffce69'

const complexions = [
  {skin:'#bd7156',shadow:'#944b47',blush:'#ec9275'},
  {skin:'#ffccad',shadow:'#e89883',blush:'#f88c81'},
  {skin:'#e9a375',shadow:'#c57359',blush:'#f58269'},
  {skin:'#f6bc91',shadow:'#d7886a',blush:'#ef8974'},
  {skin:'#985245',shadow:'#753f42',blush:'#da7965'},
]

const tints = [
  {base:'#78cbb3',shade:'#45968d',light:'#bef2d4'},
  {base:'#ec8395',shade:'#c35471',light:'#ffbdc1'},
  {base:'#f6be56',shade:'#d98b48',light:'#ffe299'},
  {base:'#80b5dc',shade:'#5483b2',light:'#bde3f6'},
  {base:'#b79add',shade:'#8567ab',light:'#dac3f4'},
]

const denim = [
  ['#56466c','#3d3559','#7c668b'],
  ['#6779a6','#455581','#97adce'],
  ['#49556e','#353b5c','#6986a0'],
  ['#efc6a3','#c28f7d','#ffe5bf'],
  ['#428f93','#376176','#82c8bd'],
]

const locks = [
  ['#513551','#89597b'],
  ['#de8250','#ffb46f'],
  ['#3b3047','#675578'],
  ['#914c45','#c46a54'],
  ['#815d52','#bc8870'],
]

const haircuts = ['puff','curls','scarf','quiff','bob','crop','bun','beanie'] as const
const styles = ['crew','varsity','coat','denim','overalls'] as const
const poses = ['hip','pocket','relaxed','wave'] as const
type Look = {
  hair:typeof haircuts[number], style:typeof styles[number], pose:typeof poses[number],
  tone:typeof complexions[number], shirt:typeof tints[number], detail:typeof tints[number],
  pants:string[], hairColor:string[], glasses:boolean, beard:boolean
}

const examples:Look[] = [
  {hair:'puff',style:'crew',pose:'hip',tone:complexions[0],shirt:tints[0],detail:tints[2],pants:denim[0],hairColor:locks[0],glasses:false,beard:false},
  {hair:'curls',style:'varsity',pose:'pocket',tone:complexions[1],shirt:tints[1],detail:tints[0],pants:denim[1],hairColor:locks[1],glasses:true,beard:false},
  {hair:'scarf',style:'coat',pose:'relaxed',tone:complexions[2],shirt:tints[2],detail:tints[4],pants:denim[2],hairColor:locks[2],glasses:false,beard:false},
  {hair:'quiff',style:'denim',pose:'wave',tone:complexions[0],shirt:tints[3],detail:tints[1],pants:denim[3],hairColor:locks[2],glasses:false,beard:true},
  {hair:'bob',style:'overalls',pose:'relaxed',tone:complexions[3],shirt:tints[1],detail:tints[2],pants:denim[4],hairColor:locks[3],glasses:false,beard:false},
]

// Only the room-scoped ID affects appearance. Renaming or moving keeps the same figure.
function appearance(author:string):Look {
  if (/^example-[a-e]$/.test(author)) return examples[author.charCodeAt(8)-97]
  let seed = 2166136261
  for(const c of author)seed = Math.imul(seed ^ c.charCodeAt(0),16777619)
  function pick<T>(values:readonly T[]) {
    seed = Math.imul(seed ^ (seed >>> 16),0x45d9f3b)
    return values[(seed>>>0)%values.length]
  }
  const hair=pick(haircuts)
  const shirt=pick(tints)
  return {
    hair, shirt, style:pick(styles), pose:pick(poses), tone:pick(complexions),
    detail:pick(tints.filter(t=>t!==shirt)), pants:pick(denim), hairColor:pick(locks),
    glasses:pick([false,false,true]), beard:['crop','quiff','beanie'].includes(hair)&&pick([false,true]),
  }
}

function BackHair({look}:{look:Look}){
  const {hair,hairColor:[base,shine],detail}=look
  if(hair==='scarf')return <path fill={detail.shade} d="M12 50Q19 39 18 23C17-3 54-4 54 23Q53 34 61 49L47 60 30 53Z"/>
  if(hair==='bob')return <path fill={base} d="M17 44C26 29 8 5 36 4C61 3 48 32 57 42Q52 50 38 48Q26 52 17 44Z"/>
  return <g fill={base}>
    {hair==='puff'&&<>
      <path d="M30 17C36 13 34 7 29 7C28 1 20 0 17 4C12 1 6 6 7 10C1 13 4 20 7 21C6 26 13 30 17 27Q24 31 27 23Z"/>
      <path d="M9 15Q8 11 12 11M14 8Q17 5 20 8M8 18Q8 21 12 20" fill="none" stroke={shine} strokeWidth="2"/>
      <path d="M17 21Q18 11 26 9L28 12 21 23Z" fill={gold}/>
    </>}
    {hair==='bun'&&<>
      <path d="M20 16C9 13 16 1 22 3C29-1 36 6 31 12Z"/>
      <path d="M19 8Q19 5 24 6M27 5 29 7" stroke={shine} fill="none" strokeWidth="1.8"/>
      <path d="M18 17Q19 10 31 9L29 14 20 19Z" fill={detail.base}/>
    </>}
    <path d="M25 34C16 30 15 6 35 6Q55 6 51 25L46 32Z"/>
  </g>
}

function Fringe({look}:{look:Look}){
  const {hair,hairColor:[base,shine],detail}=look
  if(hair==='scarf')return <g>
    <path fill={detail.base} fillRule="evenodd" d="M19 31C16 14 24 4 35 4Q54 3 54 25L53 33Q51 45 32 48L23 40Z M27 18Q38 17 42 11Q51 17 50 25Q49 38 39 38Q27 38 26 27Z"/>
    <path fill={detail.light} d="M21 26Q18 10 34 6Q43 4 49 12C35 4 24 17 21 26Z" stroke="none"/>
    <path fill={detail.base} d="M19 31Q22 43 50 43L54 34L55 44Q50 54 32 55L22 48Z"/>
    <path stroke={detail.shade} strokeWidth="1.7" d="M23 41Q31 50 45 47M31 50Q40 53 50 46M43 9 47 13"/>
    <circle cx="28" cy="47" r="2.3" fill={gold}/>
  </g>
  return <g fill={base}>
    {hair==='puff'&&<>
      <path d="M24 24Q18 18 22 11Q26 5 33 6Q39 1 44 6Q53 6 53 15L49 19 44 13Q40 20 29 19L27 26Z"/>
      <path d="M26 13Q28 10 31 11M35 9Q38 6 41 9M45 10 48 12" fill="none" stroke={shine} strokeWidth="2.2"/>
    </>}
    {hair==='curls'&&<>
      <path d="M23 23C19 23 15 16 20 13Q18 7 25 7C25 3 32 2 35 5Q39 0 45 5Q53 4 52 11Q58 14 51 20Q47 21 45 17Q42 21 38 18Q33 22 30 18L27 24Z"/>
      <path d="M22 16Q23 12 27 13M28 9Q30 6 33 9M37 9Q40 6 43 9M46 12 49 13" stroke={shine} strokeWidth="2.1" fill="none"/>
    </>}
    {hair==='quiff'&&<>
      <path d="M22 22Q16 11 25 10Q31 8 31 5Q34 4 36 7L43 2Q45 5 43 7Q50 8 52 4Q56 12 49 16Q41 20 32 14L27 25Z"/>
      <path d="M30 11Q36 14 41 10M42 13 47 12" stroke={shine} fill="none" strokeWidth="1.9"/>
    </>}
    {hair==='bob'&&<>
      <path d="M18 33C14 18 21 3 37 4Q54 5 52 24L49 19 44 13 44 19H34L33 15 31 19H27Q30 36 23 41Z"/>
      <path d="M24 16 28 11M33 9 38 9M21 22V25" fill="none" stroke={shine} strokeWidth="2.2"/>
      <path d="M19 21 24 23" stroke={gold} strokeWidth="2.4"/>
    </>}
    {hair==='crop'&&<>
      <path d="M22 21Q17 19 20 15Q16 11 22 9Q22 4 29 6Q33 1 38 5Q44 1 47 6Q55 5 53 13Q57 17 50 20L47 15Q41 18 36 15Q32 18 28 16L26 24Z"/>
      <path d="M24 13Q25 9 29 11M35 10Q38 7 41 10M45 9 48 11" stroke={shine} fill="none" strokeWidth="2.2"/>
    </>}
    {hair==='bun'&&<>
      <path d="M22 22Q17 15 24 10C35 1 50 5 52 19L45 11Q40 17 29 17L27 25Z"/>
      <path d="M25 13Q30 10 33 11M34 14Q38 13 40 10" fill="none" stroke={shine} strokeWidth="2"/>
    </>}
    {hair==='beanie'&&<>
      <path fill={detail.base} d="M19 22Q16 5 30 5C39-2 54 7 52 16Z"/>
      <path fill={detail.light} d="M18 21 19 14Q35 9 53 13V19Q39 16 21 23Z"/>
      <path stroke={detail.shade} strokeWidth="1" d="M24 16V20M28 15V19M32 14V18M36 13V18M40 13V17"/>
      <rect x="44" y="13" width="6" height="5" rx="1.1" fill={linen}/>
    </>}
  </g>
}

function Head({look}:{look:Look}){
  const {hair,glasses,beard,tone:{skin,blush,shadow},hairColor}=look
  return <>
    <path fill={skin} d="M32 33 31 43Q36 49 42 42L41 32Z"/>
    <path fill={shadow} stroke="none" d="M32.5 37 40 34 41 40 32.5 42Z"/>
    <path fill={skin} d="M25 20C25 6 50 6 50 22L49 29Q48 38 39 38Q30 38 26 30Q20 31 20 25Q20 21 25 23Z"/>
    <path strokeWidth="1" d="M22 25Q24 24 25 28M39.5 25 41 28 39 28.5"/>
    {beard&&<path fill={hairColor[0]} d="M26 24 28 26Q30 32 36 32Q39 29 44 31L47 32 49 29Q49 39 40 39Q29 39 26 31Z"/>}
    <g stroke="none">
      <ellipse cx="31" cy="28" rx="3" ry="1.6" fill={blush}/>
      <ellipse cx="47" cy="27.5" rx="2.1" ry="1.45" fill={blush}/>
      <ellipse cx="33" cy="24" rx="1.14" ry="1.75" fill={ink}/>
      <ellipse cx="45" cy="24" rx="1.14" ry="1.75" fill={ink}/>
    </g>
    <path d="M30 20.5Q32 19 35 20M43 20 46 20"/>
    <path d={beard?'M37 33Q40 35 43 32':'M35.5 31Q39 35 43 31'} stroke={beard?linen:ink} strokeWidth="1.2"/>
    {glasses&&<g fill="none" strokeWidth="1.15">
      <circle cx="32.5" cy="24.5" r="5.6"/>
      <circle cx="45" cy="24.5" r="5.2"/>
      <path d="M26.5 24 23 23M38 24Q39 23 40 24"/>
      <path stroke={linen} d="M34.5 21 36 22.5M46 21 47.5 22.5"/>
    </g>}
    {hair==='puff'&&<ellipse cx="23.5" cy="32" rx="2.25" ry="3.9" fill="none" stroke={gold} strokeWidth="1.8"/>}
    <Fringe look={look}/>
  </>
}

function Leg({look,front}:{look:Look,front:boolean}){
  const {shirt,style,pants:[base,shade,light]}=look
  const wide=style==='coat'||style==='overalls'
  return <g className={front?'person-step-a':'person-step-b'}>
    <g transform={front?'translate(72) scale(-1 1)':undefined}>
      <path fill={linen} d="M23 104H32V114H22Z"/>
      <path fill={front?base:shade} d={wide
        ?'M36 70H22L17 105Q25 108 33 106L37 78'
        :'M37 68H23L21 87 22 106H32L37 79'}/>
      <path fill={shade} stroke="none" d="M36 76 32 104H29L32 88 29 73Z"/>
      <path d={wide?'M21 101 23 82M20 103Q24 105 31 104':'M23 90 25 75M23 89 26 90'}
        stroke={light} strokeWidth="1.2" opacity=".75"/>
      {!wide&&<path d="M21 103 33 102V107H21Z" fill={light}/>}
      <path fill={shirt.base} d="M23 110 27 112 32 110Q34 111 33 117H15Q14 113 23 110Z"/>
      <path fill={linen} d="M15 116H33V118H15Z"/>
      <path stroke={linen} strokeWidth="1" d="M21 112 23 114M24 112 26 114"/>
    </g>
  </g>
}

function Arm({look,front,walking}:{look:Look,front:boolean,walking:boolean}){
  const {style,pose,tone:{skin},shirt}=look
  const base=style==='varsity'?linen:shirt.base
  const light=style==='varsity'?shirt.base:shirt.light
  const action=walking?'relaxed':pose
  return <g className={front?'person-arm-a':'person-arm-b'}>
    <g transform={front?'translate(72) scale(-1 1)':undefined}>
      {action==='wave'&&front?<g>
        <path fill={skin} d="M6 48 5 44Q2 40 2 36Q3 34 5 38L5 32Q6 29 7 34L8 30Q10 29 10 35Q12 30 13 34L12 40Q17 36 16 40L12 47Z"/>
        <path fill={base} d="M25 42Q19 42 16 55L13 44 4 46Q7 68 15 69Q21 69 26 57"/>
        <path fill={light} d="M3 46 13 43 14 48 4 50Z"/>
        <path stroke={style==='varsity'?'#e2bcad':shirt.shade} d="M16 55 15 60M10 59Q10 63 14 65"/>
      </g>:action==='hip'&&front?<g>
        <path fill={skin} d="M17 64 14 70 20 74Q24 75 25 71L21 67Z"/>
        <path fill={base} d="M24 42Q19 41 11 55Q7 62 14 70L21 65 18 59 26 53"/>
        <path fill={light} d="M21 64 13 68 15 72 22 68Z"/>
        <path d="M17 59 15 58M18 59 19 61"/>
      </g>:action==='pocket'?<g>
        <path fill={base} d="M25 42Q18 41 13 61Q12 67 24 75L28 68 22 62 26 52"/>
        <path fill={light} d="M17 70 23 64 27 68 22 74Z"/>
        <path d="M17 60 22 62M21 62 19 64"/>
      </g>:<g>
        <path fill={skin} d="M13 72V78Q14 83 18 81L20 79 20 74 17 71Z"/>
        <path fill={base} d="M25 42Q16 42 13 59L11 72 21 74 26 53"/>
        <path d="M20 58 23 57M16 61 14 69" stroke={style==='varsity'?'#e2bcad':shirt.shade}/>
        <path fill={light} d="M11 70 21 72 20 76 11 74Z"/>
      </g>}
    </g>
  </g>
}

function Outfit({look}:{look:Look}){
  const {style,shirt:{base,light,shade},pants,detail}=look
  return <g fill={base}>
    <path d={style==='coat'
      ?'M22 51 19 82Q32 85 53 82L50 55 52 44Q48 40 41 40H31Q24 40 21 44'
      :'M22 51L21 72Q32 75 51 72L50 53 52 44Q48 40 41 40H31Q24 40 21 44'}/>
    <path stroke="none" fill={shade} d="M23 49Q25 59 30 69H22ZM49 55 50 68H46Z"/>
    {style==='crew'&&<>
      <path fill={light} d="M28 41Q37 50 44 41L46 43Q38 56 26 43ZM21 68Q35 71 51 68L51 73Q36 76 21 73Z"/>
      <path fill={linen} d="M23 52H49.4V57H23Z" stroke="none"/>
      <path d="M24 60H49" stroke={shade} strokeWidth="2"/>
      <path fill={gold} d="M43 49 45 53 49 54 46 57 47 61 43 59 39 61 40 57 37 54 41 53Z" strokeWidth="1"/>
    </>}
    {style==='varsity'&&<>
      <path fill={linen} d="M29 41Q36 48 43 41L46 43Q38 55 27 43ZM21 69Q36 71 51 69V73Q36 75 21 73Z"/>
      <path d="M36 47V70M24 63 29 68M49 63 44 68"/>
      {[53,60,67].map(y=><circle key={y} fill={linen} cx="38.5" cy={y} r="1" strokeWidth=".6"/>)}
      <path fill={linen} d="M26 52 31 51 32 56Q31 59 29 59L26 57Z" strokeWidth=".9"/>
    </>}
    {style==='coat'&&<>
      <path d="M37 49V83M24 68 30 65M49 68 43 65"/>
      {[56,64,72].map(y=><circle key={y} fill={light} cx="40" cy={y} r="1.2" strokeWidth=".8"/>)}
      <path d="M46 49 25 72" stroke={ink} strokeWidth="2.6"/>
      <path fill={detail.base} d="M20 67 33 68 32 78Q26 80 19 77Z"/>
      <path fill={detail.light} d="M20 67 33 68V72L27 74 20 71Z"/>
      <circle cx="27" cy="73.5" r="1.1" fill={gold} strokeWidth=".7"/>
    </>}
    {style==='denim'&&<>
      <path d="M32 41Q37 48 42 41L44 73H30Z" fill={linen}/>
      <path d="M31 40 32 50 25 45ZM43 40 42 50 49 45Z" fill={light}/>
      <path d="M22 55H30L29 60 25 61 23 60ZM44 55H50L49 60 46 61 44 60Z" fill={light} strokeWidth=".9"/>
      <path d="M23 68H30M45 68H50"/>
      <path d="M34 53H41M34 57H41" stroke={detail.base} strokeWidth="2.2"/>
    </>}
    {style==='overalls'&&<>
      <path d="M23 47H50M23 53H49M23 59H49" stroke={light} strokeWidth="3.4"/>
      <path d="M22 71V65L26 59 25 41 30 40 31 53H42L43 40 48 42 47 60 51 65 50 72Q36 75 22 71Z" fill={pants[0]}/>
      <path d="M31 58H42V64L37 66 31 64Z" fill={pants[2]}/>
      {[29,44].map(x=><circle key={x} cx={x} cy="54" r="1.5" fill={gold} strokeWidth=".7"/>)}
      <path d="M24 66 28 70M49 66 45 70"/>
    </>}
  </g>
}

export const Person=memo(function Person({author,walking=false,facing=1}:{author:string,walking?:boolean,facing?:number}){
  const look=appearance(author)
  return <svg viewBox="0 0 72 120" className={'person-art'+(walking?' person-walking':'')}
    aria-hidden="true" focusable="false" stroke={ink} strokeWidth="1.35" strokeLinejoin="round" strokeLinecap="round" fill="none">
    <g transform={facing<0?'translate(72) scale(-1 1)':undefined}>
      <Leg look={look} front={false}/>
      <Leg look={look} front/>
      <g className="person-body">
        <BackHair look={look}/>
        <Arm look={look} front={false} walking={walking}/>
        <Arm look={look} front walking={walking}/>
        <Outfit look={look}/>
        <Head look={look}/>
      </g>
    </g>
  </svg>
})
