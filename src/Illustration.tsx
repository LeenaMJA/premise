import { useId } from 'react'

// A small scene for each example. Decorative, with no information encoded by color.
type Scene = 'bus'|'flower'|'calendar'|'appeals'|'archive'|'housing'

export function exampleScene(id: string): Scene {
  switch (id) {
    case 'shuttle': return 'bus'
    case 'garden': return 'flower'
    case 'workweek': return 'calendar'
    case 'appeals': return 'appeals'
    case 'archive': return 'archive'
    case 'housing': return 'housing'
    default: return 'appeals'
  }
}

function Shuttle() {
  return <g>
    <g fill="#fff9da">
      <path d="M273 12a15 15 0 1 0 15 21 17 17 0 0 1-15-21Z"/>
      {[[17,27],[83,12],[121,32],[165,17],[185,37],[240,10],[255,46],[324,21],[345,38]].map(([x,y],i)=>
        <path key={i} transform={'translate('+x+' '+y+') scale('+(i%3===0?1.15:.7)+')'} d="M-4 0Q0 0 0-6Q0 0 4 0Q0 0 0 6Q0 0-4 0"/>)}
      {[[30,35],[56,13],[101,20],[144,9],[155,37],[208,25],[175,24],[233,42],[305,14],[299,36],[353,11],[73,40]].map(([cx,cy],i)=><circle key={i} cx={cx} cy={cy} r=".95"/>)}
    </g>
    <path d="M0 70Q28 41 75 66T167 68Q205 42 254 61T360 46V115H0" fill="#927ba8"/>
    <path d="M115 87V61h19V49h17v10h11v10h55V57h13V39h5v-7h6v7h5v23h25V50h6v-4h9v4h13v20h16v-9h14v18h31v27H115" fill="#826c99"/>
    <g fill="#ffdcaa">{Array.from({length:4},(_,i)=><path key={i} transform={'translate('+(i*6)+' 0)'} d="M232 45h2v4h-2zM232 53h2v4h-2zM277 55h3v5h-3zM277 64h3v5h-3z"/>)}</g>
    <path d="M-15 71L-3 52H93L118 68l22 7v23H-10Z" fill="#88516b"/>
    <path d="M-4 68H116V99H-4Z" fill="#cc727e"/>
    <path d="M-5 69H116M0 81H116" stroke="#ef9e8c" strokeWidth="3"/>
    {Array.from({length:10},(_,i)=><path key={i} transform={'translate('+(i*12)+' 0)'} fill={i%3===0?'#704769':'#ffe3a6'} d="M2 74Q4 70 6 74V79H2ZM2 87Q4 83 6 87V92H2Z"/>)}
    <path d="M38 45H65V95H38Z" fill="#e18583"/>
    <path d="M63 45H72V95H63Z" fill="#96516a"/>
    <path d="M36 45L51 22H58L74 45Z" fill="#564567"/>
    <path d="M51 22L63 45H74L58 22Z" fill="#3f3756"/>
    <path d="M51 28V11M37 48H73M37 68H73" stroke="#503955" strokeWidth="2"/>
    <path d="M51 11Q60 7 66 13Q60 12 51 17Z" fill="#e85d7b"/>
    <circle cx="51" cy="58" r="8" fill="#fff0c5" stroke="#663d5a" strokeWidth="2"/>
    <path d="M51 53V58L55 60" stroke="#583854" strokeWidth="1.6" fill="none"/>
    <path d="M44 77A7 7 0 0 1 58 77V94H44Z" fill="#88506b"/>
    <g fill="#574564">
      <path d="M0 86Q12 68 33 86Q56 79 75 88Q103 66 139 83Q203 75 243 89Q262 70 292 84Q312 61 360 70V111H0Z"/>
      {[14,85,321,345].map((x,i)=><g key={x} transform={'translate('+x+' '+(i%2===0?0:6)+')'}>
        <ellipse cy="61" rx="13" ry={i===2?31:20} fill={i%2===1?'#75557c':'#51405f'}/>
        <path stroke="#403451" strokeWidth="2" d="M0 95V54M0 74L8 65M0 66L-6 60"/>
      </g>)}
    </g>
    <path d="M0 96H360V116H0Z" fill="#4c3e58"/>
    <path d="M0 97H360" stroke="#e4a2aa" strokeWidth="3"/>
    <path d="M-5 110H360" strokeDasharray="28 25" strokeWidth="2" stroke="#f8c3a7" opacity=".8"/>
    {[111,294].map(x=><g key={x} transform={'translate('+x+' 0)'}>
      <path stroke="#423047" strokeWidth="2.6" d="M0 96V50"/>
      <circle cy="49" r="14" fill="#ffe2a8" opacity=".16"/>
      <circle cy="49" r="6" fill="#fff2ad"/>
      <path d="M-6 45L0 41L6 45Z" fill="#423047"/>
    </g>)}
    <ellipse cx="186" cy="105" rx="73" ry="3.7" fill="#30253d" opacity=".7"/>
    <path d="M246 87L304 102H236Z" fill="#ffeeaf" opacity=".5"/>
    <g stroke="#462d48" strokeWidth="2.3" strokeLinejoin="round" strokeLinecap="round">
      <path d="M145 54V48Q145 45 150 45H171Q177 45 177 54M195 52V47H211L216 53" fill="#e58990"/>
      <path d="M120 91V58Q120 51 130 51H226Q234 51 237 58L245 81V97H125Q120 97 120 91Z" fill="#ffe1bd"/>
      <path d="M120 80H245V97H122Q120 97 120 91Z" fill="#ed7185"/>
      <path d="M122 86H243M122 91H243" stroke="#ffc49d" strokeWidth="2.4"/>
      <path d="M218 80L225 94L243 94" fill="none"/>
      <g fill="#514261">
        {[127,145,163,181].map(x=><g key={x}>
          <rect x={x} y="58" rx="2.5" width="14" height="16"/>
          <path d={'M'+(x+2)+' 60h10v4h-10z'} fill="#9081a9" stroke="none"/>
          <path d={'M'+(x+3)+' 72q2 -7 4 -3a3 3 0 1 1 4 0q2 1 2 3'} stroke="none" fill="#392e4d"/>
        </g>)}
        <path d="M219 58H234L240 75H219Z"/>
        <path d="M221 60H232L236 70Z" stroke="none" fill="#9d8cb2"/>
        <rect x="201" y="58" rx="2" width="13" height="37"/>
      </g>
      <path d="M207.5 58V94" stroke="#e79b97" strokeWidth="1.6"/>
      <rect x="119" y="93" width="12" height="5" rx="2" fill="#fff0cf"/>
      <rect x="230" y="93" width="18" height="5" rx="2" fill="#fff0cf"/>
      <rect x="239" y="83" width="7" height="6" rx="2.5" fill="#fff4ae" strokeWidth="1.5"/>
      <path d="M177 84h13M177 88h13" strokeWidth="1.3"/>
      {[143,222].map(cx=><g key={cx}><circle cx={cx} cy="96" r="10" fill="#46364c"/><circle cx={cx} cy="96" r="5.2" fill="#f1c0ac"/></g>)}
    </g>
  </g>
}

function Daytime({garden}:{garden:boolean}){
  return <g>
    <circle cx="290" cy="30" r="19" fill="#fff5b9"/>
    <path fill="#fff9ee" d="M14 30q8 -8 18 -6q14 -21 32 1q12 -4 21 5ZM201 20q7 -7 17 -4q10 -15 23 -1q10 -2 15 5Z"/>
    <path fill="#c5ccb0" d="M0 60Q41 21 100 58T220 63Q262 25 360 49V120H0Z"/>
    <path fill="#8cb5a0" d="M0 86Q59 46 109 72T223 78Q266 53 360 69V120H0Z"/>
    {garden ? <g stroke="#634550" strokeWidth="2">
      <path d="M98 55H244V99H98Z" fill="#f1ac8d"/>
      <path fill="#864961" d="M87 56L109 35H226L256 56Z"/>
      {[108,131,193,218].map(x=><path key={x} fill="#ffeec0" d={'M'+x+' 86v-16a7 7 0 0 1 14 0v16Z'}/>)}
      <path fill="#614a5a" d="M160 67H182V94H160Z"/>
      <path fill="#fff1c1" d="M146 92V56H156V92ZM186 92V56H196V92Z"/>
      <path fill="#f7d1ac" d="M134 56L171 31L209 56Z"/>
      <circle cx="171" cy="46" r="5" fill="#af6565"/>
    </g> : <g stroke="#604150" strokeWidth="2.7" strokeLinejoin="round">
      <rect x="105" y="22" width="143" height="83" rx="9" fill="#fff6dd"/>
      <path d="M105 43V31Q105 22 114 22H239Q248 22 248 31V43Z" fill="#e67887"/>
      {[127,151,175,199,223].map((x,i)=><g key={x}>
        <path d={'M'+x+' 16v13'} strokeWidth="5"/>
        {[57,78].map(y=><rect key={y} x={x-7} y={y-4} width="14" height="13" rx="3" fill={i===4?'#faba79':'#9dd3bd'}/>)}
      </g>)}
      <circle cx="249" cy="75" r="26" fill="#fff1c8"/><path d="M249 57V75L262 83" fill="none"/>
    </g>}
    <path d="M0 73Q49 52 130 94Q215 108 284 82Q313 56 360 68V120H0Z" fill="#487e71"/>
    {Array.from({length:20},(_,i)=>{
      const x=i*20-4,y=99-(i*23%28)+Math.sin(i/6)*16
      return <g key={i} transform={'translate('+x+' '+y+')'}>
        <path d="M0 34V3M0 24Q-13 22 -12 12Q0 14 0 24M0 19Q12 18 10 8Q0 9 0 19" stroke="#335d55" fill="#9dbb72" strokeWidth="1.8"/>
        <path d="M0 -3C-10 -17 -15 -1 -6 2C-15 10 -1 14 0 5C7 15 15 5 6 2C16 -5 5 -14 0 -3Z" fill={['#f6b49f','#ffe2b1','#f58084','#ffd482'][i%4]}/>
        <circle r="3" fill="#824e49"/>
      </g>
    })}
  </g>
}

function Appeals() {
  return <g strokeLinejoin="round" strokeLinecap="round">
    <circle cx="180" cy="64" r="57" fill="#f8b5ad" opacity=".14"/>
    <circle cx="180" cy="64" r="64" fill="none" stroke="#f0b9b5" strokeWidth=".8" opacity=".5"/>
    {[0,1].map(side => <g key={side} transform={side ? 'translate(360 0) scale(-1 1)' : undefined}>
      <g fill="none" stroke="#98d7d1" strokeWidth="1.4" opacity=".78">
        <path d="M0 13h32l15 15h23l12 12h22M0 24h26l17 17m15-41v12l8 8h24l9 9h16"/>
        <path d="M0 46h14l9 9h65l14-14m-102 28h20l9-9h57l7 7h10M0 93h13l13-13h31l8-8h13"/>
        <path d="M11 116v-8l15-15h64l8-8h21l12 12h17M53 116v-6l9-9h51"/>
        {[[104,40],[115,29],[103,67],[78,72],[113,101],[148,97],[66,20],[90,93],[26,24]].map(([cx,cy]) =>
          <circle key={cx} cx={cx} cy={cy} r="2.4" fill="#fff3c4" stroke="#ffd893"/>)}
      </g>
      <g transform="translate(54 55)" stroke="#3c3256" strokeWidth="2">
        {[0,90,180,270].map(r => <path key={r} transform={`rotate(${r})`} d="M-10-23v9m7-9v9m7-9v9m7-9v9" stroke="#f4cb9d" strokeWidth="3"/>)}
        <rect x="-18" y="-18" width="36" height="36" rx="5" fill="#74beb3"/>
        <rect x="-12" y="-12" width="24" height="24" rx="3" fill="#474064"/>
        {[-6,0,6].map(x=><path key={x} transform={`translate(${x} 0)`} d="M0-7V8" strokeDasharray="1 5" stroke="#ffd692" strokeWidth="2.7"/>)}
      </g>
      <path d="M124 11q0 5 5 5-5 0-5 5 0-5-5-5 5 0 5-5ZM84 51q0 5 4 5-4 0-4 5 0-5-4-5 4 0 4-5Z" fill="#ffe3a1"/>
    </g>)}
    <ellipse cx="180" cy="104" rx="69" ry="5" fill="#403557" opacity=".6"/>
    <g stroke="#422b46" strokeWidth="2.4" fill="#ffbd74">
      <path d="M175 92l2-72h6l2 72Z"/>
      <path d="M180 44v35" stroke="#ffeca7" strokeWidth="2"/>
      <path d="M164 98v-6l12-8h8l12 8v6Z"/>
      <rect x="151" y="95" width="58" height="8" rx="3" fill="#d77874"/>
      <path d="M156 98h38" stroke="#ffdb94"/>
      <path d="M127 31q13 1 27-4 26-11 52 0 14 5 27 4v6c-26-1-35-7-53-7s-27 6-53 7Z" fill="#ffd586"/>
      <path d="m180 9 8 15-8 16-8-16Z" fill="#f88b89"/>
      <circle cx="180" cy="24" r="4" fill="#ffeca8" strokeWidth="1.8"/>
      {[128,232].map(x => <g key={x} transform={`translate(${x} 0)`}>
        <path d="M-22 68 0 35l22 33M0 36v32" stroke="#ffdda2" strokeWidth="2" fill="none"/>
        <circle cy="34" r="4.5" fill="#ffbc78"/>
        <path d="M-25 67h50c-4 21-46 21-50 0Z" fill="#ffa276"/>
        <path d="M-22 69h44" stroke="#ffedb0" strokeWidth="3"/>
        <path d="M-14 74q6 5 15 4" fill="none" stroke="#ffe0a1"/>
      </g>)}
    </g>
  </g>
}

function Archive() {
  const spines = ['#c46970','#b4878a','#68aaa2','#e7a05e','#884c65','#d48472','#9588aa']
  return <g strokeLinejoin="round" strokeLinecap="round">
    {[0,1].map(side => <g key={side} transform={side ? 'translate(360 0) scale(-1 1)' : undefined}>
      <path fill="#74415b" d="M0 0h97v97H0Z"/>
      {[35,80].map((y,j) => <g key={y}>
        {Array.from({length:8},(_,i) => {
          const top = y - 25 - ((i*17+j*11+side*8)%13)
          return <g key={i} transform={`translate(${i*11} ${top})`}>
            <rect width="10" height={y-top} rx="1" fill={spines[(i+side+j*2)%spines.length]}/>
            <path d={`M2 4h6M2 8h6M2 ${y-top-4}h6`} stroke="#ffdfac" strokeWidth="1"/>
          </g>
        })}
        <path d={`M0 ${y}h96v7H0Z`} fill="#9b525f" stroke="#502c48" strokeWidth="1.5"/>
      </g>)}
      <path d="M89 0h9v90h-9Z" fill="#b6656b" stroke="#66334e" strokeWidth="2"/>
    </g>)}
    <path d="M0 83H360v33H0Z" fill="#b86a62"/>
    <path d="M0 86h360M10 103h65m174 5h111M39 110h90m175-14h40" stroke="#f4a37f" strokeWidth="2"/>
    <ellipse cx="174" cy="102" rx="138" ry="9" fill="#793650" opacity=".45"/>
    <g stroke="#53314a" strokeWidth="2.2">
      <path d="M131 0v17" fill="none"/>
      <path d="M124 17v-5q7-7 14 0v5" fill="#ecb26e"/>
      <path d="M110 26q5-11 21-11t21 11Z" fill="#43887d"/>
      <path d="M126 27a5 5 0 0 0 10 0Z" fill="#fff2bd"/>
      <path d="M110 27 66 84h130l-44-57Z" fill="#fff2bd" opacity=".27" stroke="none"/>
      {/* A closed case file behind the open stack. */}
      <path d="M177 94V29q0-5 5-5h34l8 8h49q5 0 5 5v57Z" fill="#b75365"/>
      <path d="M177 41h101v54H177Z" fill="#e87879"/>
      <rect x="199" y="47" width="39" height="18" rx="3" fill="#ffefc9"/>
      <path d="M205 53h24m-24 6h12" stroke="#a86362"/>
      <path d="M178 79h97M178 85h97" stroke="#fbad83"/>
      <path d="M49 100 65 47q1-4 5-4h32l7 6h50l13 51Z" fill="#db8858"/>
      <g transform="rotate(-9 110 78)">
        <rect x="83" y="36" width="61" height="59" rx="3" fill="#fff6d7"/>
        <path d="M94 46h29m-29 7h40m-40 6h32" stroke="#b68472"/>
      </g>
      <g transform="rotate(8 134 66)">
        <rect x="109" y="48" width="52" height="47" rx="2" fill="#ffe8bc"/>
        <path d="M116 56h30m-30 6h23" stroke="#c28674"/>
      </g>
      <path d="M62 100 49 73q-2-6 4-6h45l7 5h66q4 0 6 5l8 23Z" fill="#ffc667"/>
      <rect x="69" y="78" width="33" height="12" rx="2" fill="#fff4dc" stroke="#a75c57"/>
      <path fill="#ce5a70" d="m138 89-2 16 7-4 8 4-2-18Z"/>
      <circle cx="143" cy="83" r="10" fill="#db6678"/>
      <path d="m139 83 3 3 5-6" stroke="#ffdb9e" fill="none"/>
      {/* Brass lock on the sealed folder. */}
      <path d="M242 71V60a16 16 0 0 1 32 0v11h-7V60a9 9 0 0 0-18 0v11Z" fill="#ffefd2"/>
      <rect x="235" y="66" width="46" height="35" rx="7" fill="#ffbd56"/>
      <path d="M241 74q0-3 5-3h24" fill="none" stroke="#fff2be" strokeWidth="3"/>
      <circle cx="258" cy="82" r="4" fill="#56304a"/>
      <path d="M258 85v6" strokeWidth="5"/>
    </g>
  </g>
}

function Housing() {
  const walls = ['#e3957b','#f6c37e','#e999a3','#8ec1b2','#f8b780','#d98180']
  const roofs = ['#704762','#865674','#aa535f','#53697d','#884561','#694968']
  return <g strokeLinecap="round" strokeLinejoin="round">
    <circle cx="269" cy="25" r="17" fill="#fff8be"/>
    <path d="M28 24q7-6 17-5 11-16 29-2 10-2 18 7ZM155 17q7-6 14-5 12-13 24 0 7-1 12 5Z" fill="#fff7dc"/>
    <path fill="#a7aec0" d="M0 40h21V24h16v20h11V33h13v25h50V24h17v10h16v30h12V39h32V25h16V15h19v34h28v9h29V39h30V18h15v7h9v13h26v56H0Z"/>
    {[7,26,113,120,210,217,315,322,342].map(x=>
      <path key={x} transform={`translate(${x} 29)`} d="M0 0v20" stroke="#fbdfb8" strokeWidth="3" strokeDasharray="4 4"/>)}
    <g stroke="#5c3d55" strokeWidth="1.6">
      {walls.map((tone,i) => {
        const y = [55,43,52,34,44,50][i]
        const roof = roofs[i]
        return <g key={i} transform={`translate(${i*55+15} 0)`}>
          <path d={`M0 98V${y}h55V98Z`} fill={tone}/>
          {i%3 === 0 ? <>
            <path d={`M-2 ${y-5}h59v6H-2Zm5-4h48v4H3Z`} fill={roof}/>
            {[9,18,27,36,45].map(x=><path key={x} stroke="#ffcca3" d={`M${x} ${y-2}h2`}/>)}
          </> : <g transform={`translate(0 ${y})`}>
            <path d="M7-2v-14h7v12" fill={tone}/>
            <path fill={tone} d="M0 0 27-17 55 0"/>
            <path d="M-3 0 27-18 58 0" fill="none" stroke={roof} strokeWidth="5"/>
            <circle cx="27" cy="-6" r="4" fill="#fff2be"/>
          </g>}
          {[8,24,40].map(x=><g key={x} transform={`translate(${x} ${y+6})`}>
            <rect width="8" height="12" rx="1.2" fill={x===24 || i%2 ? '#fff2bf' : '#775570'}/>
            <path d="M-1 13H9M1 5h6" strokeWidth="1.2"/>
          </g>)}
          <path d="M1 75h53" stroke="#ffe8c0" strokeWidth="2.3"/>
          {i===3 && <>
            <path fill="#ffd89a" d="M9 66V56h10v10Zm14 0V56h10v10Zm14 0V56h10v10Z"/>
            <path d="M5 60v8h45V60Zm6 0v8m7-8v8m7-8v8m7-8v8m7-8v8m7-8v8" strokeWidth="1.4" fill="none"/>
            <path d="M3 69h49" strokeWidth="2.3"/>
          </>}
          <path fill={roof} d="M21 96V82a6.5 6.5 0 0 1 13 0v14Z"/>
          <circle cx="30" cy="88" r="1.1" fill="#ffcf89" stroke="none"/>
          <path fill="#fff3c2" d="M7 80h9v10H7Zm32 0h9v10h-9Z"/>
          <path d="M18 95h19v4H18Z" fill="#fae2bb"/>
          {i>0 && i<5 && <path d="M16 100h23" stroke="#a5706b" strokeWidth="2.1"/>}
        </g>
      })}
    </g>
    <path d="M0 99h360v17H0Z" fill="#f7ccab"/>
    <path d="M0 110h360v6H0Z" fill="#765473"/>
    <g stroke="#5b4656" strokeWidth="1.9">
      {[12,74,290,348].map((x,i)=><g key={x} transform={`translate(${x} 0)`}>
        <ellipse cy={i%3?69:59} rx={i%3?13:20} ry={i%3?21:31} fill={i%2?'#5d9b86':'#e79c72'}/>
        <path d="M0 99V60M0 80l7-8m-7 0-7-7" fill="none"/>
      </g>)}
    </g>
    {[0,49,102,159,210,265,323].map((x,i)=><g key={x} transform={`translate(${x} 100)`}>
      <path d="M0 0q0-12 9-9c4-11 19-11 19 0Q36-10 36 0Z" fill={i%2?'#588a77':'#417067'}/>
      <circle cx="12" cy="-6" r="2.2" fill="#ffb79d"/><circle cx="23" cy="-8" r="2" fill="#ffe599"/>
    </g>)}
  </g>
}

const palettes: Record<Scene, string[]> = {
  bus: ['#7965a3','#eba2b0','#ffcc9d'],
  flower: ['#9dd8d3','#ffedc8','#ffcf98'],
  calendar: ['#efafbf','#ffdcac','#ffeaba'],
  appeals: ['#393657','#79517a','#ae6783'],
  archive: ['#cf886f','#ffe2a4','#ffa078'],
  housing: ['#93d0cb','#fce5bd','#ffcb8b'],
}

export function Illustration({scene}:{scene:Scene}){
  const key = useId()
  const colors = palettes[scene]
  return <svg className="illustration" viewBox="0 0 360 116" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><linearGradient id={key} x2="0" y2="1">
      <stop stopColor={colors[0]}/><stop offset=".66" stopColor={colors[1]}/><stop offset="1" stopColor={colors[2]}/>
    </linearGradient></defs>
    <rect width="360" height="116" fill={'url(#'+key+')'}/>
    {scene==='bus' && <Shuttle/>}
    {(scene==='flower' || scene==='calendar') && <Daytime garden={scene==='flower'}/>}
    {scene==='appeals' && <Appeals/>}
    {scene==='archive' && <Archive/>}
    {scene==='housing' && <Housing/>}
  </svg>
}
