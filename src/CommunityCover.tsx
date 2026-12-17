import {useId} from 'react'
import {BookOpen, Landmark, Leaf, MessagesSquare, Palette, Scale, Cpu, Users} from 'lucide-react'
import type {PublicTopic} from './forum.ts'

// A different illustrated conversation for each public topic. These decorations
// use no participant or presence data.
const themes={
  Society:[Users,'#91ccc5','#fce3b0','#5a9b93','#2e6a6c'],
  Politics:[Landmark,'#9da4d1','#ffe2b9','#7b79ad','#4a466e'],
  Technology:[Cpu,'#6464a1','#f2b7bf','#705785','#443659'],
  Ethics:[Scale,'#f5b18b','#ffedb9','#ca816e','#8c504e'],
  Education:[BookOpen,'#aacee2','#ffe8ca','#759abb','#44527b'],
  Culture:[Palette,'#d89bae','#ffd9ad','#c17488','#863f65'],
  Environment:[Leaf,'#8ccec0','#fff3bc','#75ad78','#35685d'],
  Other:[MessagesSquare,'#bfabd6','#ffe2c0','#9f80ac','#654c79'],
} as const

export function CommunityCover({topic}:{topic:string}){
  const sky=useId()
  const [Icon,top,light,hill,ink]=themes[topic as PublicTopic]??themes.Other
  return <svg className="illustration" viewBox="0 0 360 116" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
    <defs><linearGradient id={sky} x2="0" y2="1">
      <stop stopColor={top}/><stop offset="1" stopColor={light}/>
    </linearGradient></defs>
    <rect width="360" height="116" fill={'url(#'+sky+')'}/>
    <circle cx="94" cy="51" r="29" fill="#ffedb6"/>
    <path fill="#fff4d9" opacity=".8" d="M6 38q5-9 17-8c4-19 36-13 34 1q18-4 21 7zm211-14q3-6 10-6c7-14 23-10 25-1q14-1 17 7z"/>
    <path d="M0 61Q35 48 93 79T231 75T360 60V116H0" fill={hill} opacity=".7"/>
    <path d="M0 68Q65 103 176 83T360 76V116H0" fill={hill}/>
    <path d="M0 80Q86 118 193 94T360 103V116H0" fill={ink} opacity=".63"/>
    <g stroke={ink} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {[16,48,281,328,348].map((x,i)=><g key={x} transform={'translate('+x+' '+[86,95,91,101,88][i]+')'}>
        <ellipse cy="-14" rx={i%2?9:13} ry={i%2?17:23} fill={i%2?'#f4ac8c':hill}/>
        <path d="M0 3V-23m0 12l6-6m-6 2l-5-6" fill="none"/>
      </g>)}
      <path d="M173 58q0-19 19-19h38q19 0 19 19v6q0 10-9 16l5 14-23-10h-30q-19 0-19-18Z" fill={light}/>
      {[204,216,228].map(x=><circle key={x} cx={x} cy="61" fill={ink} r="2.5"/>)}
      <path d="M114 43q0-24 25-24h31q25 0 25 24v8q0 23-25 23h-17l-24 15 4-16q-19-4-19-23Z" fill="#fff9eb"/>
      <Icon x={138} y={29} size={34} color={ink} strokeWidth={1.7}/>
    </g>
  </svg>
}
