import {useId,useLayoutEffect,useRef} from 'react'
import {ChevronDown,Link2,X} from 'lucide-react'
import {Person} from './Person.tsx'
import {stanceNames,type Room} from './forum.ts'
import './credit-picker.css'

const unavailable='This argument is no longer available. Choose another or clear your selection.'

function excerpt(text:string){
  const line=text.replace(/\s+/g,' ').trim()
  return line.length>76?line.slice(0,75)+'…':line
}

export function CreditPicker({room,value,onChange}:{room:Room,value:string,onChange:(id:string)=>void}){
  const id=useId()
  const select=useRef<HTMLSelectElement>(null)
  // Room order is examples first, then contributions in the order they arrived.
  const choices=room.posts.filter(p=>!p.removed&&!p.mine).reverse()
  const selected=choices.find(p=>p.id===value)
  const missing=!!value&&!selected
  useLayoutEffect(()=>{
    select.current?.setCustomValidity(missing?unavailable:'')
  },[missing])

  if(!choices.length&&!value)return null
  return <div className="credit-picker">
    <div className="credit-title">
      <label htmlFor={id}>Which argument changed your mind?</label>
      <span>Optional</span>
    </div>
    <div className="credit-field">
      <div className="credit-choice">
        <select id={id} ref={select} value={value} onChange={e=>onChange(e.target.value)}
          aria-invalid={missing} aria-describedby={id+'-note'}>
          <option value="">No argument selected</option>
          {missing&&<option value={value} disabled>Argument unavailable</option>}
          {choices.map(p=><option key={p.id} value={p.id}>
            {p.starter?'Example · ':''}{p.name} — {excerpt(p.text)}
          </option>)}
        </select>
        <ChevronDown size={17} aria-hidden="true"/>
      </div>
      {value&&<button type="button" className="credit-clear" aria-label="Clear selection"
        onClick={()=>{select.current?.focus();onChange('')}}><X size={16}/>Clear</button>}
    </div>
    {selected&&<div className="credit-preview" aria-live="polite">
      <div className="credit-writer">
        <Person author={selected.author}/>
        <b dir="auto">{selected.name}</b>
        {selected.starter&&<span>Example</span>}
        <span className={'s'+selected.stance}>{stanceNames[selected.stance+2]} when written</span>
      </div>
      <blockquote key={selected.id} className="words" dir="auto" tabIndex={0}>{selected.text}</blockquote>
    </div>}
    {missing?<p id={id+'-note'} role="alert">{unavailable}</p>:
      <p id={id+'-note'} className="credit-note"><Link2 size={16} aria-hidden="true"/>
        {room.id==='example'?'This connection is visible only in your practice copy.':selected?'Everyone in this room will see which argument changed your mind.':
          'Choose an argument to show the room who influenced your move.'}
      </p>}
  </div>
}
