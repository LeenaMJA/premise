import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Check, ChevronDown, CircleCheck, CircleDashed, CircleHelp, CircleMinus,
  CircleX, Minus, Plus, Scale, X } from 'lucide-react'
import type { Argument, Decision, Statement, Status } from './model.ts'
import { Pictogram, suggestIcon } from './Pictogram.tsx'
import { useEditor } from './editor.ts'

export const decisions: Decision[] = ['accepted', 'rejected', 'undecided']
export const capitalize = (text: string) => text[0].toUpperCase() + text.slice(1)
export const statusInfo = {
  accepted: { icon: CircleCheck, text: 'This premise now counts toward every argument that needs it.' },
  rejected: { icon: CircleX, text: 'Arguments that need this premise are inactive. Rejecting it doesn’t create an objection.' },
  undecided: { icon: CircleHelp, text: 'You haven’t decided yet. Arguments that need this premise stay inactive until you accept it.' },
  supported: { icon: CircleCheck, text: 'At least one argument supports this claim. No objections are active, so other arguments can use the claim.' },
  contested: { icon: Scale, text: 'This claim has both support and an objection. It stays in dispute and can’t activate other arguments.' },
  opposed: { icon: CircleMinus, text: 'Only objections are active. The claim could still be true, but it can’t activate another argument.' },
  unsupported: { icon: CircleDashed, text: 'No arguments for or against this claim are active. Other arguments can’t use it yet.' },
}

export function StatusTag({ status }: { status: Status }) {
  const Icon = statusInfo[status].icon
  return <span className={'status ' + status} title={statusInfo[status].text}><Icon />{capitalize(status)}</span>
}

export function DecisionSelect({ node }: { node: Extract<Statement, {kind:'premise'}> }) {
  const { decide } = useEditor()
  return <label className={'decision ' + node.decision} title={statusInfo[node.decision].text}>
    <StatusTag status={node.decision} /><ChevronDown size={14} />
    <select aria-label={'Decision for ' + node.text} value={node.decision}
      onChange={event => decide(node.id, event.target.value as Decision)}>
      {decisions.map(value => <option key={value} value={value}>{capitalize(value)}</option>)}
    </select>
  </label>
}

export function NodeLabel({ node }: { node: Statement }) {
  const { numbers } = useEditor()
  return <span className={'node-label ' + node.kind}><Pictogram name={node.icon ?? suggestIcon(node)} size={32}/><span>{capitalize(node.kind)} {numbers.get(node.id)}</span></span>
}

export function ArgLabel({ arg }: { arg: Argument }) {
  const { numbers } = useEditor()
  const Sign = arg.kind === 'support' ? Plus : Minus
  return <span className={'arg-label ' + arg.kind}><Sign size={14} strokeWidth={2.6} />A{numbers.get(arg.id)}</span>
}

export function Activity({ active }: { active: boolean }) {
  return <span className={'activity ' + (active ? 'active' : '')}><i />{active ? 'Active' : 'Inactive'}</span>
}

export function IconButton({ label, children, onClick, disabled, className = '' }: {
  label: string, children: ReactNode, onClick: () => void, disabled?: boolean, className?: string
}) {
  return <button type="button" className={'icon-btn ' + className} title={label} aria-label={label}
    disabled={disabled} onClick={onClick}>{children}</button>
}

export function Menu({ label, button, className, children }: {
  label: string, button: ReactNode, className: string, children: ReactNode
}) {
  const [expanded, show] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!expanded) return
    const dismiss = (e: Event) => { if (!root.current?.contains(e.target as Node)) show(false) }
    document.addEventListener('pointerdown', dismiss)
    document.addEventListener('focusin', dismiss)
    return () => {
      document.removeEventListener('pointerdown', dismiss)
      document.removeEventListener('focusin', dismiss)
    }
  }, [expanded])
  return <div ref={root} className="menu-wrap" onKeyDown={e => {
    if (e.key === 'Escape') { show(false); root.current?.querySelector('button')?.focus() }
  }}>
    <button className={className} aria-label={label} aria-expanded={expanded} onClick={() => show(!expanded)}>{button}<ChevronDown size={16} /></button>
    {expanded && <div className="menu" onClick={() => {
      show(false)
      root.current?.querySelector('button')?.focus()
    }}>{children}</div>}
  </div>
}

export function DecisionButtons({ value, set }: { value: Decision, set: (value: Decision) => void }) {
  return <div className="decision-choices" role="group" aria-label="Premise decision">
    {decisions.map(d => {
      const Icon = d === 'accepted' ? Check : d === 'rejected' ? X : CircleHelp
      return <button type="button" key={d} className={d} aria-pressed={value === d} onClick={() => set(d)}>
        <Icon size={15}/>{capitalize(d)}</button>
    })}
  </div>
}
