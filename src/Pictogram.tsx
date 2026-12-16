import type { ReactNode } from 'react'
import { examples } from './examples.ts'
import type { IconName } from './iconNames.ts'
import type { Statement } from './model.ts'

const ink = '#45324c'
const cream = '#fff9ec'
const gold = '#ffcf6d'
const rose = '#ffa4be'
const coral = '#ff968a'
const mint = '#95e1c9'
const sky = '#a6dfff'
const lilac = '#c5b4ff'

const artwork: Record<IconName, ReactNode> = {
  flask: <>
    <g transform="rotate(7 24 24)">
      <path fill="#ddf6ff" d="M18 10h12v9l11 17q4 7-4 7H11q-8 0-4-7l11-17Z"/>
      <path fill={rose} d="M12.6 27.4c9-5.9 14.5 5.3 22.8 0L41 36q4 7-4 7H11q-8 0-4-7Z"/>
      <path fill="#f479a8" stroke="none" d="M7.6 40c14.2.5 26.4-1.4 31-5l2 3q1 4-4 4H11q-2 0-3.4-2Z"/>
      <rect x="15.5" y="4.5" width="17" height="6.5" rx="3.1" fill={lilac}/>
      <path d="M22 15v4m-8 16 2-3" stroke="white" strokeWidth="3"/>
      <circle cx="25" cy="34" r="1.8" fill="white" stroke="none"/>
      <circle cx="30" cy="37" r="1" fill="white" stroke="none"/>
    </g>
    <circle cx="9" cy="10" r="3" fill={rose} strokeWidth="2"/>
    <circle cx="40" cy="17" r="3.5" fill={mint} strokeWidth="2"/>
    <circle cx="13" cy="18" r="1.8" fill={ink} stroke="none"/>
  </>,

  clock: <>
    <path d="m14 37-4 6m24-6 4 6M12 12l3 3m21-3-3 3" strokeWidth="3.5"/>
    <path fill={coral} d="M4 17C.7 8 12 0 18 6L5.5 17.5Zm40 0C47.3 8 36 0 30 6l12.5 11.5Z"/>
    <circle cx="24" cy="25" r="17.5" fill={gold}/>
    <circle cx="24" cy="25" r="13.25" fill={cream} strokeWidth="1.7"/>
    <path d="M24 16.5V25h-6.5" strokeWidth="3"/>
    <circle cx="24" cy="25" r="2.25" fill={ink} stroke="none"/>
    <path d="M33 25h.1M24 34v.1" strokeWidth="2.7"/>
  </>,

  people: <>
    <path fill={mint} d="M19 35q0-11 11-12c9-1 14 4 15 12q0 4-4 4H19Z"/>
    <circle cx="31.5" cy="15.5" r="9.5" fill="#ffddbf"/>
    <path fill={lilac} d="M22 15C21 4 37 1 40 11l1 5q-6-1-8-5-4 5-11 4Z" strokeWidth="2"/>
    <path d="M30 18v.6m6-1v.6"/>
    <path fill={rose} d="M3 39q.6-11 13-12 12 0 14 12c.3 2-1 4-4 4H7q-4 0-4-4Z"/>
    <circle cx="16" cy="19" r="10" fill="#f4ba90"/>
    <path fill="#92615c" d="M6 19C2 8 22 2 25 15q-5 1-8-3-3 5-11 7Z" strokeWidth="2"/>
    <path d="M13 21v.6m7-1v.6"/>
  </>,

  wallet: <>
    <path d="M5 18q0-6 6-6h24q5 0 5 6v16H5Z" fill="#9384ef"/>
    <path fill={mint} d="m8 13 22-9 6 16-22 8Z"/>
    <path d="m14 15 12-5" stroke="#419f8b" strokeWidth="2.6"/>
    <circle cx="35" cy="14" r="9" fill={gold}/>
    <path d="M30 13q0-3 4-4" stroke={cream} strokeWidth="2.8"/>
    <path d="M35 12v4.5" strokeWidth="3"/>
    <path fill={lilac} d="M5 15c0 3 2 4 6 4h26q5 0 5 5v13q0 6-6 6H11q-6 0-6-6Z"/>
    <path d="M10 24h11" stroke="#f0eaff" strokeWidth="2.7"/>
    <rect x="27" y="26" width="18" height="10" rx="4" fill={cream}/>
    <circle cx="33" cy="31" r="2" fill={ink} stroke="none"/>
  </>,

  moon: <>
    <path fill={gold} d="M22 5C2 7-3 34 16 42c11 5 24-1 27-14C26 35 13 19 22 5Z"/>
    <path fill="#ffe8a1" stroke="none" d="M19.3 7c-9.5 13 1.2 30 21.3 23.5C26 52-8 21 19.3 7Z"/>
    <path stroke={cream} strokeWidth="3.2" d="M14 13q-4 4-4 10"/>
    <path fill={rose} d="M33 3q1.2 7.6 8 9-6.8 1.4-8 9-1.2-7.6-8-9 6.8-1.4 8-9Z" strokeWidth="2.2"/>
    <path d="M43 18v6m-3-3h6" strokeWidth="2.1"/>
  </>,

  chart: <>
    <path d="M7 42V32q0-3 3-3h3q3 0 3 3v10" fill={rose}/>
    <path d="M20 42V28q0-3 3-3h3q3 0 3 3v14" fill={lilac}/>
    <path d="M33 42V23q0-3 3-3h3q3 0 3 3v19" fill={gold}/>
    <path d="M4 42h41" strokeWidth="3"/>
    <path d="M5 23c8-10 17-3 27-14l-4-3 15-2-5 12-3.4-3.2C24 25 14 18 5 23Z" fill={mint} strokeWidth="2.1"/>
  </>,

  bus: <>
    <path fill={ink} d="M10 36h7v6a2 2 0 0 1-2 2h-3a2 2 0 0 1-2-2Zm21 0h7v6a2 2 0 0 1-2 2h-3a2 2 0 0 1-2-2Z"/>
    <rect x="2.5" y="16" width="43" height="9.5" rx="3" fill={rose} strokeWidth="2.2"/>
    <path fill={coral} d="M7.5 12c0-6 4-8.5 16.5-8.5S40.5 6 40.5 12v22q0 6-6 6h-21q-6 0-6-6Z"/>
    <path stroke={cream} strokeWidth="3" d="M19 8.3h10"/>
    <rect x="11.5" y="12.5" width="25" height="15" rx="3" fill={sky} strokeWidth="2.3"/>
    <path stroke="white" strokeWidth="3" d="m21 14-7 10m12-10-7 10" opacity=".8"/>
    <path d="M21 34h6"/>
    <g fill="#fff6ba" strokeWidth="1.8">
      <circle cx="14.5" cy="33.5" r="3"/>
      <circle cx="33.5" cy="33.5" r="3"/>
    </g>
  </>,

  note: <g transform="rotate(-7 24 24)">
    <path fill="#ffe8a7" d="M7 12q0-4 4-4h26q4 0 4 4v18L29 43H11q-4 0-4-4Z"/>
    <path fill={gold} d="M29 43V34q0-4 4-4h8Z"/>
    <path d="M14 20h19m-19 7h12" strokeWidth="2.8"/>
    <rect x="16" y="3.5" width="16" height="9" rx="2" fill={rose} strokeWidth="2.2"/>
  </g>,

  target: <>
    <circle cx="21.5" cy="26.5" r="18.5" fill={rose}/>
    <circle cx="21.5" cy="26.5" r="12" fill={cream} strokeWidth="2.2"/>
    <circle cx="21.5" cy="26.5" r="5" fill={coral} strokeWidth="2"/>
    <path d="M21.5 26.5 38 10" strokeWidth="3.2"/>
    <path fill={mint} d="m32 16 1-7 7-6v5l5 1-6 7Z"/>
  </>,

  bulb: <>
    <path d="M20 39q0 6 4 6t4-6Z" fill={ink}/>
    <rect x="17" y="30" width="14" height="11" rx="4" fill={lilac}/>
    <path fill="#ffdc78" d="M10 19C10 .2 38 .2 38 19c0 9-7 9-7 15H17c0-6-7-6-7-15Z"/>
    <path d="M24 34v-9l-4-4m4 4 4-4" strokeWidth="2.2"/>
    <path d="M15 17q.5-4 5-6" stroke={cream} strokeWidth="3.3"/>
    <path d="M3 20h2m2-11 1 1M45 20h-2M41 9l-1 1" strokeWidth="3"/>
  </>,

  flag: <>
    <path d="M4 42q6-9 15-4 6-2 9 4Z" fill={mint}/>
    <path fill={coral} d="M12 9q7-6 16 0 8 4 15-1l-5 9 5 9q-6 5-15 1-8-6-16 0Z"/>
    <path d="M12 6v30" strokeWidth="3.4"/>
    <circle cx="12" cy="6" r="3.5" fill={gold} strokeWidth="2"/>
    <path d="M18 12q3-1 7 1" stroke="#ffe6d3" strokeWidth="3"/>
  </>,

  flower: <>
    <path d="M24 24q-1 11 2 20" strokeWidth="3"/>
    <path fill={mint} d="M25 42Q12 44 9 32q12-1 16 10Zm1-3Q27 27 42 28q-4 12-16 11Z" strokeWidth="2.2"/>
    <path fill={rose} d="M17 11C14 1 31-1 30 10c10-5 15 11 4 12 7 10-9 16-11 6-7 9-19-2-10-8C2 16 10 4 17 11Z"/>
    <circle cx="23" cy="17.5" r="5.6" fill={gold} strokeWidth="2.2"/>
    <circle cx="21" cy="16" r="1.4" fill={cream} stroke="none"/>
  </>,

  leaf: <>
    <path fill={mint} d="M11 36C0 5 30 12 41 4c4 23-3 43-30 32Z"/>
    <path d="M12 35c13 7 29 1 28-25C34 26 25 34 12 35Z" fill="#66c2a8" stroke="none"/>
    <path d="M4 44 33 15M23 25v-7m-5 13 9-1"/>
    <path d="M13 24q1-5 6-7" stroke="#edfff5" strokeWidth="3.5"/>
  </>,

  drop: <>
    <path fill={sky} d="M22 4C19 10 6 21 6 29a16 15 0 0 0 32 0C38 20 26 11 22 4Z"/>
    <path fill="#73beff" stroke="none" d="M35 24c-1 13-12 19-24 13 10 13 32 0 24-13Z"/>
    <path d="M13 31q-1-4 3-9" stroke="white" strokeWidth="4"/>
    <path fill={gold} strokeWidth="2.2" d="M38 5q1 6 7 7-6 1-7 7-1-6-7-7 6-1 7-7Z"/>
  </>,

  calendar: <>
    <rect x="5" y="8" width="38" height="35" rx="6" fill={cream}/>
    <path d="M5 19v-5q0-6 6-6h26q6 0 6 6v5Z" fill={rose}/>
    <path d="M15 4v8m18-8v8" strokeWidth="3.5"/>
    <path fill={mint} d="M24 37c-5-3-10-6-8-10 1-3 6-4 8 0 2-4 7-3 8 0 2 4-3 7-8 10Z" strokeWidth="2.1"/>
  </>,

  book: <>
    <path fill={lilac} d="M3 12h42v28c-7-2-15-1-21 2-6-3-14-4-21-2Z"/>
    <path fill={cream} d="M7 7q11-2 17 4 6-6 17-4v27q-10-2-17 4-7-6-17-4Z"/>
    <path d="M24 11v27M12 16q4 0 7 2m-7 5q4 0 7 2" strokeWidth="2.3"/>
    <path fill={rose} d="M30 7.6Q33 6 37 6.5V24l-3.5-3-3.5 3Z" strokeWidth="2"/>
  </>,

  star: <>
    <path fill={gold} d="M20 7q4-8 8 0l5 9 9 1q6 1 1 7l-7 7 1 9q1 7-6 3l-7-4-9 4q-6 3-5-4l2-9-7-7q-5-6 3-7l9-1Z"/>
    <path fill="#ffe894" stroke="none" d="m24 5 6 12 12 2C37 31 25 36 12 38l2-8-9-11 13-2Z"/>
    <path d="m21 17 3-7" stroke={cream} strokeWidth="3.6"/>
  </>,

  film: <>
    <path fill={lilac} d="M6 19h36v19q0 5-5 5H11q-5 0-5-5Z"/>
    <path fill={cream} d="m20 25 11 6-11 6Z" strokeWidth="2.1"/>
    <path fill={cream} d="M6 20 4 12l36-9 2 8Z"/>
    <path fill={ink} stroke="none" d="m8 11 4-1 6 7-4 1Zm11-3 5-1 6 7-5 1Zm12-3 4-1 6 7-4.5 1Z"/>
  </>,

  heart: <>
    <path fill={rose} d="M24 43C14 36 3 28 3 17 3 5 17 1 24 13 31 1 45 5 45 17c0 11-11 19-21 26Z"/>
    <path fill="#f0799b" stroke="none" d="M24 41 13 32c10 3 25-3 30-18 2 10-9 20-19 27Z"/>
    <path d="M10 18q0-5 5-6" stroke="#ffedf1" strokeWidth="3.5"/>
  </>,

  phone: <>
    <path fill={lilac} d="M5 11q-2 2 0 8c4 12 13 21 25 25q5 1 8-2l5-6q2-3-2-5l-8-4q-2-1-4 1l-3 4q-7-3-11-11l4-3q2-2 1-4l-5-9q-2-3-5 0Z"/>
    <path d="M29 5q12 2 14 14M28 12q6 1 8 8" strokeWidth="3.3"/>
    <path d="M13 29q3.5 5 10 8" stroke="#f6ecff" strokeWidth="3"/>
  </>,
}

export function Pictogram({ name, size = 36 }: { name: string, size?: number }) {
  return <svg className="pictogram" viewBox="0 0 48 48" width={size} height={size} aria-hidden="true" focusable="false">
    <g fill="none" stroke={ink} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
      {Object.hasOwn(artwork, name) ? artwork[name as IconName] : artwork.note}
    </g>
  </svg>
}

const presets: Record<string, IconName> = {
  labs: 'flask', last: 'clock', trial: 'people', budget: 'wallet', miss: 'moon', demand: 'chart', later: 'bus',
  classes: 'book', teachers: 'note', club: 'leaf', july: 'calendar', tap: 'drop', films: 'film', court: 'flag',
  lessons: 'leaf', coverage: 'people', water: 'drop', loss: 'film', garden: 'flower',
  calls: 'phone', rotation: 'people', preference: 'heart', pay: 'wallet', past: 'chart', launch: 'flag',
  service: 'clock', retention: 'star', pilot: 'calendar',
}
const originals = new Map(examples.flatMap(({ map }) => map.statements.map(s => [s.id, s] as const)))

// An imported map can use the same IDs as an example. Match its wording too.
export function suggestIcon(node: Pick<Statement, 'kind' | 'text'> & { id?: string }): IconName {
  const original = node.id && originals.get(node.id)
  if (original && Object.hasOwn(presets, original.id) && original.kind === node.kind && original.text === node.text) {
    return presets[original.id]
  }
  if (/\b(shuttle|bus|buses|transit)\b/i.test(node.text)) return 'bus'
  if (/\b(lab|labs|experiment)\b/i.test(node.text)) return 'flask'
  if (/\b(garden|flower|flowers)\b/i.test(node.text)) return 'flower'
  if (/\b(book|books|library)\b/i.test(node.text)) return 'book'
  if (/\b(budget|cost|money|funding)\b/i.test(node.text)) return 'wallet'
  if (/\b(water|rain)\b/i.test(node.text)) return 'drop'
  if (/\b(calendar|schedule|deadline)\b/i.test(node.text)) return 'calendar'
  return node.kind === 'premise' ? 'note' : 'target'
}
