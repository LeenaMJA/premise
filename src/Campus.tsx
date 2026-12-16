import { useId } from 'react'

const ink = '#49334f'
const stone = '#774861'
const cream = '#fff0c9'

function ClockTower() {
  return <g transform="translate(24 1)" stroke={stone} strokeWidth="1.45">
    <path fill="#af6679" d="M52 58V45h10v13m140 5V46h11v17"/>
    <path fill="#ffcfad" d="M50 44h14v4H50zm150 0h15v4h-15z"/>
    <path fill="#8e5371" d="M15 78l27-26h193l31 26v65H15Z"/>
    <path fill="#755072" d="M15 78l27-26h181l-21 26Z"/>
    <path d="M41 57h179M33 64h179M24 71h187" stroke="#b36e86" strokeWidth="1.5"/>
    <path fill="#e69990" d="M16 78h235v71H16Z"/>
    <path fill="#b56c7b" d="M251 78h14v71h-14Z"/>
    <path fill="#ffdbb4" d="M11 76h257v5H11zm5 27h239v4H16z"/>
    <path d="M17 84h233m-233 26h233" stroke="#c8797f" strokeWidth="4"/>
    {[33,53,73,93,113,177,197,217,237].map((x,i) =>
      <g key={x} transform={`translate(${x} 0)`}>
        {[86,112].map(y => <g key={y} transform={`translate(0 ${y})`}>
          <path d="M-5 13V5a5 5 0 1 1 10 0v8Z" fill={(x+y)%3 ? '#8b516c' : '#ffe6a5'}/>
          <path d="M-4.5 5h9M0 5v8" stroke="#f2b79f" strokeWidth="1"/>
          <path d="M-6 14H6"/>
        </g>)}
        {i%3 === 1 && <path d="M-7 71V61L0 55l7 6v10Z" fill="#ffc9ab"/>}
        {i%3 === 1 && <path d="M-3 69v-7h6v7Z" fill="#7e506a"/>}
      </g>)}
    <path fill="#b96f7d" d="M132 52h38v88h-38Z"/>
    <path fill="#f7ad95" d="M121 50h41v90h-41Z"/>
    <path stroke="#ffd7ac" strokeWidth="3" d="M125 55v80m33-80v80"/>
    <path fill="#795072" d="m116 50 24-28h7l29 28Z"/>
    <path fill="#493952" d="m141 22 17 28h18l-29-28Z"/>
    <path d="m138 32-9 15m13-13 2 12" stroke="#c48497"/>
    <path fill={cream} d="M116 49h59v5h-59Zm1 32h56v5h-56Z"/>
    <path d="M141 24V4" stroke={ink} strokeWidth="2.2"/>
    <path fill="#ed6c8e" d="M141 5c8-8 18 5 27 0l-4 6 5 5c-9 5-19-9-28-1Z"/>
    <circle cx="141.5" cy="67.5" r="11.2" fill="#fff3d6" strokeWidth="2.1"/>
    <path d="M136 67.5h5.5V60" stroke={ink} fill="none" strokeWidth="1.9"/>
    <path d="M141.5 75v1m7.5-8h1m-17 0h1"/>
    <path d="M129 136v-27a12.5 12.5 0 0 1 25 0v27Z" fill="#503751" stroke="#ffe5bc" strokeWidth="3.5"/>
    <path d="M133 109a8.5 8.5 0 0 1 17 0Z" fill="#ffcb80" stroke="none"/>
    <path d="M141.5 138v-29l5-7m-5 7-5-7" stroke="#92607a"/>
    <path d="M124 137h34v6h-34Z" fill="#f4cbad"/>
  </g>
}

const foliage = {
  blush: ['#f6a6b6', '#db7e9b', '#ffd0c5'],
  mauve: ['#b9799a', '#955979', '#df95aa'],
  lilac: ['#a691b6', '#78638e', '#cab1c7'],
  gold: ['#ffcc7c', '#e89667', '#ffe7a4'],
  mint: ['#89bfaa', '#5f988d', '#c0dec0'],
}
type Leaves = keyof typeof foliage

function Tree({ x, y, h, color, slim = false }: { x: number, y: number, h: number, color: Leaves, slim?: boolean }) {
  const [base, shade, light] = foliage[color]
  return <g transform={`translate(${x} ${y}) scale(${h/120})`} stroke="#70405d" strokeWidth="1.35">
    <g transform={slim ? 'scale(.58 1)' : undefined}>
      <path fill={base} d="M-33-65c-3-18 7-36 15-39 0-17 22-22 32-7 13 1 23 27 21 42 13 19-1 42-17 42-9 10-30 10-38 1-21 0-29-28-13-39Z"/>
      <path fill={shade} stroke="none" d="M14-110q13 20 4 33c11 22-3 31-14 30q-16 18-37 14 5 6 14 6c8 10 29 10 37-1 18 0 28-25 16-41 3-14-7-38-20-41Z"/>
      <path stroke={light} strokeWidth="4" fill="none" d="M-27-74q1-17 12-23m5-8 1-1m-21 53 1-3"/>
      <path fill="none" stroke={shade} strokeWidth="2.5" d="m7-97 3 3m-25 19-3 3m9 9-4-4m30 1 4-5"/>
    </g>
    <g fill="none" stroke="#66405a" strokeWidth="2.5">
      <path d="M0 1C-2-32 2-56 0-88M0-61l-10-14M0-46l11-13"/>
      {!slim && <path d="M0-32q-13-8-22-25M-15-47l-10-3M0-68q12-6 17-18m-3 31 8-6"/>}
    </g>
  </g>
}

function Shrub({ x, y, w, color }: { x: number, y: number, w: number, color: Leaves }) {
  const [base, shade, light] = foliage[color]
  return <g transform={`translate(${x} ${y}) scale(${w/90})`}>
    <path fill={base} stroke="#70455c" strokeWidth="1.25" d="M0 0q2-21 21-17c5-24 38-26 44-5Q86-26 90 0Z"/>
    <path fill={shade} d="M1-1q19-10 30-4 24-19 33-10 8-6 17-3 6 6 8 17Z"/>
    <path fill="none" stroke={light} strokeWidth="3" d="m18-9 2-3m13-9 5-5m15 6-2-4m24 14 3-3"/>
  </g>
}

function Lamp({ x, y, scale = 1 }: { x: number, y: number, scale?: number }) {
  return <g transform={`translate(${x} ${y}) scale(${scale})`} fill={ink} stroke={ink} strokeWidth="1.8">
    <path d="M-1-55H1V0H-1ZM-4 0l2-12h4L4 0ZM-5-56H5l-3 5h-4Z"/>
    <circle cy="-64" r="17" fill="#ffe491" stroke="none" opacity=".22"/>
    <path fill="#ffdd91" d="M-8-70h16L5-56H-5Z"/>
    <path d="M-4-68h5l-1 10h-2Z" fill="#fffada" stroke="none"/>
    <path d="M0-80v6m-10 4L0-76l10 6Z"/>
    <path d="M-3-15H3M-3-48H3"/>
  </g>
}

function CivicHall() {
  return <g transform="translate(950 0)" stroke={ink} strokeWidth="1.7">
    {/* The two recessed wings flank the entrance plaza. */}
    <path fill="#f9ddbb" stroke="none" d="M-159 122H159l20 15-351 5Z"/>
    {[-1, 1].map(dir => <g key={dir} transform={`scale(${dir} 1)`}>
      <path fill="#e89e91" d="M75 63h69v60H75Z"/>
      <path fill="#b16579" d="M78 62h23v60H78Z"/>
      <path fill="#794968" d="M74 61V45h58l15 16Z"/>
      <path d="M88 46h44m-36 5h40m-37 5h42" stroke="#c8808e"/>
      <path fill="#ffe0b0" d="M78 60h70v6H78Zm12 31h56v4H90Zm0 27h58v6H90Z"/>
      <path d="M100 69h44m-44 29h44" stroke="#b56d77" strokeWidth="3.5"/>
      {[111,131].map(x => <g key={x} transform={`translate(${x} 0)`}>
        {[72,100].map(y => <g key={y} transform={`translate(0 ${y})`}>
          <path fill="#684665" d="M-6 14V6a6 6 0 1 1 12 0v8Z"/>
          <path fill={x+y === 203 ? '#ffda8c' : '#bc8294'} d="M-4 12V6a4 4 0 1 1 8 0v6Z" stroke="none"/>
          <path d="M-5 6H5M0 6v7" strokeWidth="1.2"/>
          <path d="M-7 15H7" stroke={cream} strokeWidth="2.2"/>
        </g>)}
      </g>)}
    </g>)}

    <path fill="#ab596e" d="M-88 60H88v58H-88Z"/>
    <path fill="#834760" d="M-82 60H83v13H-82Zm59 57V87a23 23 0 1 1 46 0v30Z"/>
    <path fill="#f6c69a" d="M-18 116V89a18 18 0 1 1 36 0v27Z"/>
    <path fill="#55344d" d="M-14 116V89a14 14 0 1 1 28 0v27Z"/>
    <path fill="#ffc373" d="M-12 89a12 12 0 1 1 24 0Z"/>
    <path d="M0 89v-12m-1 12-8-9m10 9 8-9" strokeWidth="1.4"/>
    <path fill="#996174" d="M-11 94h9v20h-9Zm13 0h9v20H2Z"/>
    <path d="M-4 103h.2m7.8 0h.2" stroke="#ffc47e" strokeWidth="2"/>
    {[-65,-41,41,65].map(x => <g key={x} transform={`translate(${x} 0)`}>
      <path fill="#663b59" d="M-6 106V81a6 6 0 1 1 12 0v25Z"/>
      <path d="M-5 84H5M0 84v21m-5-10H5" stroke="#e19680" strokeWidth="1.3"/>
      <path d="M-7 108H7" stroke={cream}/>
    </g>)}

    {[-77,-53,-29,29,53,77].map(x => <g key={x} transform={`translate(${x} 0)`}>
      <path fill="#ffe6b9" d="M-5 62H5l1.5 49h-13Z"/>
      <path d="M-3 67v41" stroke="#fff7d8" strokeWidth="2.6"/>
      <path d="M1 67v41m2-41 1 41" stroke="#db967f" strokeWidth="1.6"/>
      <path fill="#ffcf9b" d="M-9 58H9v4H7v4H-7v-4H-9Zm2 52H7v3h2v4H-9v-4h2Z"/>
      <path d="M-6 62H6m-12 51H6" stroke={stone} strokeWidth="1.3"/>
    </g>)}

    {/* A gold scale in the pediment, with a pair of laurel branches. */}
    <path fill="#ee9b8d" d="M-99 54 0 8l99 46Z" strokeWidth="2.4"/>
    <path fill="#864660" d="M-81 52 0 15l81 37Z"/>
    <path d="M-84 44 0 5l84 39" stroke={ink} strokeWidth="4.5"/>
    <path d="M-84 44 0 5l84 39" stroke="#ffcc98" strokeWidth="1.6"/>
    <path d="M0 24v25m-8 0H8m-24-17q9 1 16-4 7 5 16 4" stroke="#ffda84" strokeWidth="2.4"/>
    <circle cy="28" r="2.7" fill={cream} stroke="#ffda84"/>
    {[-1,1].map(dir => <g key={dir} transform={`scale(${dir} 1)`}>
      <path d="m8 43 8-11 8 11Z" stroke={cream} strokeWidth="1.3"/>
      <path fill="#ffd17b" d="M7 42q1 6 9 6t9-6Z" stroke="none"/>
      <path fill="#f1a58a" stroke="none" d="M33 48q10-2 12-10-7 0-12 10Zm6 1q6-6 17-5-4 6-17 5Z"/>
    </g>)}
    <path fill={cream} d="M-98 53H98v5H-98Zm6 5H92v4H-92Z"/>
    <path d="M-87 60H87" stroke="#c28072" strokeDasharray="3 5"/>
    {[0,1,2,3].map(i => <rect key={i} x={-87-i*4} y={116+i*4} width={174+i*8} height="4.5"
      fill={i%2 ? '#ffdbaf' : '#ffc297'} stroke={stone} strokeWidth="1.3"/>)}
    <path d="M-103 134H103" stroke="#a56570" strokeWidth="2"/>
  </g>
}

function Downtown() {
  return <g>
    {[[450,78,31],[480,52,28],[507,67,26],[525,88,29],[598,71,23],[620,87,45],[681,62,33],[706,79,22],[778,50,31],[807,69,22],[1103,55,29],[1155,73,34]].map(([x,y,w],i) =>
      <g key={x} transform={`translate(${x} ${y})`}>
        <path d={`M0 0h${w}v${120-y}H0Z`} fill={i%2 ? '#c8acc6' : '#d6bbd4'}/>
        {i%3 === 1 && <path d={`M5 0v-6h${w-10}v6M${w/2} 1v-14`} fill="#c8acc6" stroke="#c8acc6" strokeWidth="2"/>}
        <path d={`M${w-6} 0v${116-y}`} stroke="#bb9bbc" strokeWidth="7"/>
        {[7,14,w-6].map(k => <path key={k} d={`M${k} 6v${110-y}`} stroke={k===7?'#f0d6cd':'#b296b3'} strokeWidth="3" strokeDasharray="4 5"/>)}
      </g>)}
  </g>
}

function Skyline() {
  return <g stroke="none">
    <path fill="#eeddea" d="M0 92Q272 52 450 102c112 33 164-60 321-10 126 39 195-60 375-9 172-68 227 30 294 2v76H0Z"/>
    <path fill="#ddc7df" d="M90 93c214-55 283 1 418 9 172 11 240-16 337-12 160 6 238 35 403-22q93-34 192 2v76H0Z"/>
    <Downtown/>
    <g fill="#c6adca">
      <path d="M252 104V79h29V66h19v15h20V70h13v19h31v-7h21v15h19v-9h6v-8h8v8h6v8h28v30H252Z"/>
      <path d="M530 125v-21h28V93h15V80h9v-5h10v5h8v28h21v-9h33V88h52v11h19V79h4V69h8v10h5v21h21V87h32v9h28v34Z"/>
      <path d="M1048 125V93h18V78h29v8h13v16h14V77h11V64h21v11h12v11h37V70h22V60h33v37h63v37Z"/>
      <path d="M585 78V64m148 9V57m409 14V53" stroke="#c6adca" strokeWidth="2"/>
    </g>
    {[283,411,577,590,660,674,688,730,771,783,1071,1083,1137,1148,1213,1230,1245].map((x,i)=>
      <path key={x} d="M0 0h4v6H0Zm0 10h4v6H0Z" transform={`translate(${x} ${[72,90,85,85,92,92,92,83,92,92,83,83,69,69,76,66,66][i]})`} fill={i%3?'#edd9d8':'#af91b6'}/>)}
    <path fill="#ae94b3" d="M0 93Q90 75 180 99t169 6q72-22 138 1c71-20 105 14 160 0 52-14 123-11 214 8 104 21 188-31 285-8q104-38 185-16l109-23v89H0Z"/>
    <path fill="#9c7b9c" d="M0 115q92-23 177-4c64-23 158 8 240-3 73-9 121 21 226 6q84-11 140 4c141 29 206-39 353-3q89-31 304-5v56H0Z"/>
    <g fill="none" stroke="#9f6a82" strokeWidth="1.8">
      <path d="M365 29q7-1 11 5 1-6 9-8m-2 18q6-2 9 2 2-6 8-6"/>
      <path d="M1144 39q6-2 10 3 2-5 8-6m7 12q5-2 8 2 2-4 7-5"/>
    </g>
  </g>
}

function Garden() {
  return <g>
    <path fill="#95afa0" d="M0 113q220 14 300 7c240-21 345 9 499 7s411-30 641-12v85H0Z"/>
    <Tree x={18} y={138} h={129} color="lilac" slim/>
    <Tree x={308} y={131} h={80} color="lilac"/>
    <Tree x={275} y={120} h={96} color="blush" slim/>
    <Tree x={558} y={122} h={42} color="lilac" slim/>
    <Tree x={539} y={123} h={36} color="mauve"/>
    <Tree x={1172} y={123} h={57} color="lilac" slim/>
    <Tree x={1273} y={121} h={96} color="blush" slim/>
    <Tree x={1302} y={122} h={72} color="lilac"/>
    <ClockTower/>
    <path d="M0 141q234 2 336-12c174-23 399-4 560 5 143 9 323-20 544-18v89H0Z" fill="#f6cfb0"/>
    <path d="M0 151q216 12 356-15c148-22 377-7 531 5 142 11 346-17 553-19" fill="none" stroke="#ba7887" strokeWidth="2"/>
    <g stroke="#694962" strokeWidth="2.2">
      <path d="M399 134v-6q100-16 196-12v6M426 124v7m21-9v6m20-8v6m19-8v7m21-8v7m20-7v6m22-7v7m20-7v7" fill="none"/>
      <g transform="translate(451 114) rotate(-5)">
        <path d="M5 20v-9m41 9v-9M3 13V0h46v13" fill="none" strokeWidth="3"/>
        <path d="M1 0h50v7H1Zm-2 11h54v4H-1Z" fill="#da8c78"/>
      </g>
    </g>
    <CivicHall/>
    <Tree x={797} y={130} h={64} color="blush" slim/>
    <Tree x={1097} y={134} h={64} color="mint" slim/>
    <Shrub x={770} y={134} w={62} color="gold"/>
    <Shrub x={809} y={134} w={39} color="mint"/>
    <Shrub x={1055} y={135} w={65} color="blush"/>
    <Lamp x={844} y={135} scale={.61}/>
    <Lamp x={1056} y={135} scale={.61}/>
    <Tree x={38} y={149} h={128} color="mauve"/>
    <Tree x={-8} y={154} h={111} color="blush" slim/>
    <Tree x={92} y={141} h={71} color="blush"/>
    <Tree x={295} y={144} h={92} color="mint" slim/>
    <Tree x={341} y={141} h={107} color="blush"/>
    <Tree x={412} y={138} h={60} color="gold" slim/>
    <Tree x={719} y={129} h={43} color="mint" slim/>
    <Tree x={738} y={132} h={55} color="blush" slim/>
    <Tree x={755} y={131} h={41} color="mauve" slim/>
    <Tree x={1209} y={128} h={76} color="mint"/>
    <Tree x={1251} y={127} h={97} color="mauve" slim/>
    <Tree x={1325} y={132} h={114} color="blush"/>
    <Tree x={1395} y={137} h={129} color="mauve" slim/>
    <Tree x={1442} y={139} h={110} color="gold"/>
    <Lamp x={113} y={147} scale={.87}/>
    <Lamp x={383} y={138} scale={1.05}/>
    <Lamp x={642} y={127} scale={.72}/>
    <Lamp x={1119} y={140} scale={1.06}/>
    <Lamp x={1365} y={125}/>
    <Shrub x={16} y={148} w={93} color="mint"/>
    <Shrub x={73} y={155} w={69} color="gold"/>
    <Shrub x={190} y={152} w={88} color="mauve"/>
    <Shrub x={238} y={149} w={54} color="blush"/>
    <Shrub x={282} y={144} w={82} color="gold"/>
    <Shrub x={329} y={143} w={67} color="mint"/>
    <Shrub x={382} y={137} w={61} color="mauve"/>
    <Shrub x={532} y={127} w={48} color="mint"/>
    <Shrub x={560} y={127} w={68} color="gold"/>
    <Shrub x={685} y={128} w={45} color="mauve"/>
    <Shrub x={704} y={132} w={73} color="mint"/>
    <Shrub x={1139} y={137} w={88} color="blush"/>
    <Shrub x={1195} y={136} w={58} color="gold"/>
    <Shrub x={1238} y={131} w={80} color="mint"/>
    <Shrub x={1293} y={130} w={76} color="mauve"/>
    <Shrub x={1340} y={125} w={114} color="mint"/>
    <Shrub x={1411} y={126} w={60} color="blush"/>
  </g>
}

function Wildflowers({ x, y, scale = 1 }: { x: number, y: number, scale?: number }) {
  return <g transform={`translate(${x} ${y}) scale(${scale})`}>
    <path fill="#619883" stroke="#46334e" strokeWidth="1.8" d="M-8 12q-5-35-23-38Q-26-6-8 12M1 9q7-36 30-37Q25-10 1 9m-3 2q-12-30-2-47Q7-23-2 11Z"/>
    {[-24,2,28].map((p,i) => <g key={p} transform={`translate(${p} ${i===1?-43:i===2?-22:-33})`}>
      <path stroke={ink} strokeWidth="2" d={`M0 0l${-p/2} 50`}/>
      {[0,72,144,216,288].map(r => <ellipse key={r} transform={`rotate(${r})`} cy="-5" rx="3.8" ry="5.2" fill={i===1?'#ffadad':'#ffe59f'}/>)}
      <circle r="3.8" fill="#a44265"/>
    </g>)}
  </g>
}

const road = 'M-15 145C220 188 440 124 665 128C782 129 838 144 981 144C1170 144 1319 111 1455 126'

export function Campus() {
  const id = useId()
  return <svg className="campus" width="100%" height="100%" viewBox="0 0 1440 200" preserveAspectRatio="none"
    aria-hidden="true" focusable="false" fill="none" strokeLinecap="round" strokeLinejoin="round">
    <defs>
      <linearGradient id={id+'-road'} x2="0" y2="1">
        <stop stopColor="#796485"/><stop offset="1" stopColor="#493550"/>
      </linearGradient>
    </defs>
    <Skyline/>
    <Garden/>
    <path d={road} stroke={cream} strokeWidth="11"/>
    <path d={road+'V205H-15Z'} fill={`url(#${id}-road)`} stroke={ink} strokeWidth="2"/>
    <path d={road} transform="translate(0 4)" stroke="#e9adad" strokeWidth="2"/>
    <path d={road} transform="translate(0 39)" stroke="#ffe4b3" strokeDasharray={'59 39 '.repeat(8)+'59 235'} strokeWidth="4"/>
    <path fill="#392c48" d="M-8 190c206 45 492-13 633-3 85 6 191 16 300 17 236 2 413-36 526-24v31H-8Z"/>
    <g fill="#ffe3be" opacity=".9">
      {[899,915,931,947,963,979,995].map(x => <path key={x} transform={`translate(${x} 0)`}
        d="M0 154h9l-6 18H-7Zm-11 30H0l-6 17h-13Z"/>)}
    </g>
    <Shrub x={-79} y={213} w={186} color="mauve"/>
    <Shrub x={32} y={215} w={122} color="mint"/>
    <Wildflowers x={63} y={201} scale={1.23}/>
    <Wildflowers x={158} y={204} scale={.67}/>
    <Shrub x={1237} y={218} w={131} color="mint"/>
    <Shrub x={1302} y={212} w={147} color="gold"/>
    <Shrub x={1367} y={218} w={180} color="mauve"/>
    <Wildflowers x={1285} y={203} scale={.86}/>
    <Wildflowers x={1379} y={204} scale={1.32}/>
  </svg>
}
