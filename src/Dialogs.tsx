import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import {
  AlertCircle, BookOpen, Check, ChevronDown, CircleCheck, CircleDashed, FlaskConical,
  GitFork, Keyboard, Layers2, Minus, Plus, Search, Sparkles, Target, X,
} from 'lucide-react'
import { useEditor, withoutItem, type Modal } from './editor.ts'
import {
  evaluate, isPassing, LIMITS, validateMap, type ArgumentMap, type Decision,
  type Argument, type Statement, type Status, type Evidence,
} from './model.ts'
import { newPosition } from './layout.ts'
import { capitalize, DecisionButtons, IconButton, statusInfo, StatusTag } from './common.tsx'
import { Pictogram, suggestIcon } from './Pictogram.tsx'
import { iconNames, type IconName } from './iconNames.ts'
import type { Project } from './library.ts'
import './forms.css'

export type Edit = { map: ArgumentMap, summary: string, selected?: string, replace?: true | Project, fit?: boolean, presentationOnly?: boolean }

const labels = {
  guide: 'How support works', rename: 'Rename map', new: 'New map',
  import: 'Import map', delete: 'Delete', premise: 'premise', claim: 'claim', argument: 'argument',
}
function heading(modal: Modal) {
  if (modal.type === 'premise' || modal.type === 'claim') return (modal.node ? 'Edit ' : 'Add ') + modal.type
  if (modal.type === 'argument') return modal.arg ? 'Edit argument' : 'Add argument'
  return labels[modal.type]
}

function Guide() {
  return <div className="guide">
    <p className="editor-tip"><GitFork size={21}/><span>Premise follows the connections you draw. You decide which assumptions to accept. The map never checks facts or rates an argument’s strength.</span></p>
    <h3><Layers2/>Start with an assumption</h3>
    <p>Open <b>Add</b> and choose <b>Premise</b> for a starting point or <b>Claim</b> for a conclusion. Add an <b>Argument</b> to connect them.</p>
    <p>A plus gives a reason for the target claim. A minus raises an objection. A dashed line means the argument is inactive.</p>
    <p>All inputs to one argument must be <b>accepted</b> or <b>supported</b>. For example, if AI can misread a case and reviewers can reverse errors, human review could correct a wrongful denial.</p>
    <p>Use separate arguments for independent reasons. If one stops working, another can still support the claim. A claim can feed another argument, but no chain can lead back to itself.</p>
    <h3><Target/>Read the result</h3>
    {(Object.keys(statusInfo) as Status[]).map(status => <div className="guide-row" key={status}>
      <StatusTag status={status}/><p>{statusInfo[status].text}</p>
    </div>)}
    <h3><FlaskConical/>Try a different assumption</h3>
    <p>In <b>Examples</b>, open the algorithm appeal map and reject Premise 1. In <b>Changes</b>, see why one claim loses support while another keeps it.</p>
    <p>Choose a claim and open <b>Test</b> to find the smallest changes among the combinations checked. Preview a result in <b>Scenarios</b> before applying it. Saved scenarios reuse your current connections.</p>
    <h3><Keyboard/>Find your way around</h3>
    <p>In <b>Map</b>, drag a card to move it or the background to pan. <b>Auto layout</b> arranges the cards. Select a card or connection to edit it in <b>Inspector</b>.</p>
    <p>When zoomed out, cards show a short label and a status icon. Select one to read it. Use <b>Fit map</b> to see the whole debate again.</p>
    <p>Use a card’s pencil and open <b>Card icon</b> to pick your own symbol. Icons are visual cues only.</p>
    <p>Use <b>List</b> to navigate with Tab. Open <b>Find on map</b> with <kbd>/</kbd>. Press Ctrl or ⌘ with <kbd>Z</kbd> to undo. Add Shift to redo.</p>
    <p>Open the map name menu to rename or start a map. <b>Library</b> holds your maps in this browser. Export a project to keep a copy with its scenarios.</p>
  </div>
}

function EvidenceFields({ item }: { item?: Evidence }) {
  return <details className="evidence-fields" open={!!(item?.note || item?.source)}>
    <summary><BookOpen size={16}/> Notes &amp; source <small>Optional</small></summary>
    <label className="field">Reasoning notes
      <textarea name="note" rows={3} maxLength={LIMITS.note} defaultValue={item?.note} placeholder="What makes this plausible? What would you check?"/>
    </label>
    <label className="field">Source URL
      <input name="source" type="url" maxLength={LIMITS.source} defaultValue={item?.source} placeholder="https://…" autoCapitalize="none"/>
    </label>
  </details>
}

function IconPicker({ current, automatic }: { current?: IconName, automatic: IconName }) {
  const [icon, choose] = useState(current)
  const [expanded, show] = useState(false)
  const picker = useRef<HTMLDivElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  useLayoutEffect(() => {
    if (expanded) picker.current?.querySelector<HTMLInputElement>('input:checked')?.focus()
  }, [expanded])
  function close() {
    show(false)
    toggle.current?.focus()
  }
  const name = icon ?? automatic
  return <div className="icon-picker" ref={picker} onKeyDown={event => {
    if (expanded && (event.key === 'Escape' || (event.key === 'Enter' && event.target !== toggle.current))) {
      event.preventDefault()
      event.stopPropagation()
      close()
    }
  }}>
    <input type="hidden" name="icon" value={icon ?? ''}/>
    <button type="button" className="icon-toggle" ref={toggle} aria-expanded={expanded} onClick={() => show(!expanded)}>
      <Pictogram name={name} size={30}/>Card icon
      <span>{icon ? capitalize(icon) : 'Automatic · ' + capitalize(automatic)}</span><ChevronDown size={15}/>
    </button>
    {expanded && <div className="icon-options" role="radiogroup" aria-label="Card icon">
      <label className="auto-icon">
        <input type="radio" name="symbol" checked={!icon} onChange={() => choose(undefined)}/>
        <Sparkles size={16}/>Automatic{!icon && <Check size={16}/>}
      </label>
      {iconNames.map(option => <label key={option} title={capitalize(option)}>
        <input type="radio" name="symbol" value={option} aria-label={capitalize(option)}
          checked={icon === option} onChange={() => choose(option)}/>
        <Pictogram name={option} size={29}/>
      </label>)}
    </div>}
  </div>
}

function StatementFields({ modal, decision, decide }: {
  modal: Extract<Modal, {type:'premise' | 'claim'}>, decision: Decision, decide: (value: Decision) => void
}) {
  const premise = modal.type === 'premise'
  const [text, setText] = useState(modal.node?.text ?? '')
  const automatic = suggestIcon({ kind: modal.type, text: text.trim(), id: modal.node?.id })
  return <>
    <p className="editor-tip" id="statement-tip">
      {premise ? <Layers2 size={20}/> : <Target size={20}/>}
      {premise ? 'A premise is a starting assumption. You can change your decision at any time.'
        : 'A claim is a conclusion you want to test. Its status depends on the arguments for and against it.'}
    </p>
    <label className="field">Statement
      <textarea data-initial name="text" rows={3} required maxLength={LIMITS.text} value={text}
        aria-describedby="statement-tip" onChange={e => setText(e.target.value)}
        placeholder={premise ? 'AI can misread a case.' : 'People should be able to appeal a denial.'}/>
    </label>
    {premise && <div className="field">Decision
      <DecisionButtons value={decision} set={decide}/>
      <p className="editor-hint" aria-live="polite">{statusInfo[decision].text}</p>
    </div>}
    <IconPicker current={modal.node?.icon} automatic={automatic}/>
  </>
}

function withArgument(map: ArgumentMap, candidate: Argument, editing: boolean): ArgumentMap {
  return { ...map, arguments: editing
    ? map.arguments.map(a => a.id === candidate.id ? candidate : a)
    : [...map.arguments, candidate] }
}

function ArgumentFields({ modal }: { modal: Extract<Modal, {type:'argument'}> }) {
  const { map, numbers, statuses } = useEditor()
  const { arg } = modal
  const [kind, setKind] = useState(arg?.kind ?? modal.kind ?? 'support')
  const [target, setTarget] = useState(arg?.target ?? modal.target ?? '')
  const [inputs, setInputs] = useState(arg?.inputs ?? (modal.input ? [modal.input] : []))
  const [query, filter] = useState('')
  const claims = map.statements.filter(s => s.kind === 'claim')
  const choices = map.statements.filter(n => n.id !== target)
  const code = (node: Statement) => (node.kind === 'premise' ? 'P' : 'C') + numbers.get(node.id)
  const matches = (node: Statement) => (code(node) + ' ' + node.text).toLowerCase().includes(query.trim().toLowerCase())

  // Re-evaluate the proposed graph, since retargeting can also change an input.
  const preview = useMemo(() => {
    if (!target || !inputs.length) return null
    const candidate = { id: arg?.id ?? ':preview', kind, target, inputs, label: '' }
    try {
      const result = evaluate(withArgument(map, candidate, !!arg))
      const blocked = inputs.filter(id => !isPassing(result.statuses.get(id)!)).length
      return { blocked, status: result.statuses.get(target)! }
    } catch {
      // Save still runs full validation and reports the exact cycle path.
      return 'cycle'
    }
  }, [map, arg, inputs, target, kind])

  return <>
    <label className="field">Argument name
      <input data-initial name="label" defaultValue={arg?.label} maxLength={LIMITS.label} placeholder="A short name, like “Schedule mismatch”" required/>
    </label>
    <div className="argument-kind" role="group" aria-label="Argument type">
      <input type="hidden" name="kind" value={kind}/>
      <button type="button" className="support" aria-label="Support" aria-describedby="support-hint"
        aria-pressed={kind === 'support'} onClick={() => setKind('support')}>
        <Plus size={17}/>Support<small id="support-hint">Gives a reason for the claim</small>
      </button>
      <button type="button" className="objection" aria-label="Objection" aria-describedby="objection-hint"
        aria-pressed={kind === 'objection'} onClick={() => setKind('objection')}>
        <Minus size={17}/>Objection<small id="objection-hint">Gives a reason against the claim</small>
      </button>
    </div>
    <label className="field">
      <span className="target-heading">Target claim
        {target && <span id="target-status">Now <StatusTag status={statuses.get(target)!}/></span>}
      </span>
      <select name="target" aria-label="Target claim" aria-describedby={target ? 'target-status' : undefined} value={target} onChange={e => {
        const id = e.target.value
        setTarget(id)
        setInputs(inputs.filter(input => input !== id))
      }} required>
        <option value="">Choose a claim</option>
        {claims.map(c => <option key={c.id} value={c.id}>{code(c)} · {c.text}</option>)}
      </select>
    </label>
    <fieldset className="field argument-inputs">
      <legend>Required inputs ({inputs.length})</legend>
      <p className="editor-hint">Choose one or more. The argument activates when all are accepted or supported. Use separate arguments for independent reasons.</p>
      {map.statements.length > 9 && <label className="input-search">
        <Search size={16}/><input type="search" aria-label="Filter inputs" value={query}
          onChange={e => filter(e.target.value)} placeholder="Find by number or text"
          onKeyDown={e => {
            if (e.key === 'Enter') {
              e.preventDefault()
              e.currentTarget.form?.querySelector<HTMLInputElement>('.input-list label:not([hidden]) input')?.focus()
            } else if (e.key === 'Escape' && query) {
              e.preventDefault()
              filter('')
            }
          }}/>
      </label>}
      <div className="input-list">
        {choices.map(node => <label key={node.id} hidden={!matches(node)}>
          <input type="checkbox" name="input" value={node.id} checked={inputs.includes(node.id)}
            onChange={e => setInputs(e.target.checked ? [...inputs, node.id] : inputs.filter(i => i !== node.id))}/>
          <span className="short-label">{code(node)}</span>
          <span>{node.text}</span><StatusTag status={statuses.get(node.id)!}/>
        </label>)}
        {!choices.some(matches) && <p className="editor-hint">No matches. Try another number or phrase.</p>}
      </div>
      <div aria-live="polite">
        {preview === 'cycle' ? <p className="draft-loop"><AlertCircle size={16}/>This would create a cycle. Change the target or inputs.</p> :
          preview && <div className="argument-preview">
            <span>{preview.blocked ? <CircleDashed size={16}/> : <CircleCheck size={16}/>}
              {preview.blocked ? 'Inactive · ' + preview.blocked + ' blocked' : 'Active · All inputs pass'}</span>
            <span>C{numbers.get(target)} after saving <StatusTag status={preview.status}/></span>
          </div>}
      </div>
    </fieldset>
  </>
}

type Issue = { message: string, field?: 'title' | 'text' | 'label' | 'target' | 'input' | 'source' }

export function Dialog({ modal, close, commit }: { modal: Modal, close: () => void, commit: (edit: Edit) => void }) {
  const { map, open, byId, argumentsById } = useEditor()
  const [error, setError] = useState<Issue>()
  const [decision, setDecision] = useState<Decision>('node' in modal && modal.node?.kind === 'premise' ? modal.node.decision : 'undecided')
  const dialog = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const el = dialog.current!
    el.showModal()
    const first = el.querySelector<HTMLElement>('[data-initial], .dialog-footer .outline, #guide-start')
    first?.focus({ preventScroll: true })
    if (first instanceof HTMLInputElement) first.select()
    return () => el.close()
  }, [])

  useLayoutEffect(() => {
    if (!error?.field) return
    const root = dialog.current!
    const field = error.field === 'input'
      ? root.querySelector<HTMLInputElement>('.input-list label:not([hidden]) input:checked') ??
        root.querySelector<HTMLInputElement>('.input-list label:not([hidden]) input') ??
        root.querySelector<HTMLInputElement>('input[type=search]')
      : root.querySelector<HTMLElement>('[name="' + error.field + '"]')
    if (!field) return
    const details = field.closest('details')
    if (details) details.open = true
    field.setAttribute('aria-invalid', 'true')
    field.setAttribute('aria-errormessage', 'form-error')
    field.focus()
    return () => {
      field.removeAttribute('aria-invalid')
      field.removeAttribute('aria-errormessage')
    }
  }, [error])

  const headingText = heading(modal)
  const { type } = modal
  const del = modal.type === 'delete' ? withoutItem(map, modal.id) : null
  const removed = del ? map.arguments.length - del.arguments.length : 0
  const hasClaim = map.statements.some(n => n.kind === 'claim')
  const missing = type === 'argument' && (!hasClaim || map.statements.length < 2)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (missing) return
    const form = new FormData(event.currentTarget)
    const get = (key: string) => String(form.get(key) ?? '').trim()
    const evidence: Evidence = {}
    if (get('note')) evidence.note = get('note')
    if (get('source')) evidence.source = get('source')
    function save(edit: Edit) {
      commit({ ...edit, map: validateMap(edit.map) })
    }
    if ((type === 'new' || type === 'rename') && !get('title')) {
      setError({ field: 'title', message: 'Give your map a name so you can find it in Library.' })
      return
    }
    try {
      switch (modal.type) {
        case 'guide': close(); return
        case 'delete': save({ map: del!, summary: 'Removed “' + (byId.get(modal.id)?.text ?? argumentsById.get(modal.id)?.label) + '”' }); return
        case 'import': save({ map: modal.project.map, replace: modal.project, summary: 'Imported a map' }); return
        case 'new': save({ map: { ...map, title: get('title'), statements: [], arguments: [] }, replace: true, summary: 'Created a new map' }); return
        case 'rename': save({ map: { ...map, title: get('title') }, presentationOnly: true, summary: 'Renamed the map' }); return
        case 'premise':
        case 'claim': {
          if (!get('text')) {
            setError({ field: 'text', message: modal.type === 'premise' ? 'Write the assumption you want to test.' : 'Write the conclusion you want to examine.' })
            return
          }
          const old = modal.node
          const id = old?.id ?? crypto.randomUUID()
          const icon = iconNames.find(name => name === get('icon'))
          const shared = { ...evidence, ...(icon ? { icon } : {}), id, text: get('text'), position: old?.position ?? newPosition(map, modal.type) }
          const node: Statement = modal.type === 'premise' ? { ...shared, kind: 'premise', decision } : { ...shared, kind: 'claim' }
          const statements = old ? map.statements.map(n => n.id === id ? node : n) : [...map.statements, node]
          // Keep the last explanation visible when just the artwork or notes change.
          const presentationOnly = old?.text === node.text && (old.kind === 'claim' || old.decision === decision)
          save({ map: { ...map, statements }, selected: id, fit: !old, presentationOnly, summary: (old ? 'Edited ' : 'Added ') + node.kind })
          return
        }
        case 'argument': {
          if (!get('label')) return setError({ field: 'label', message: 'Name this line of reasoning.' })
          if (!get('target')) return setError({ field: 'target', message: 'Choose the claim this argument addresses.' })
          if (!form.has('input')) return setError({ field: 'input', message: 'Select at least one premise or claim as an input.' })
          const id = modal.arg?.id ?? crypto.randomUUID()
          const arg: Argument = {
            ...evidence, id, label: get('label'), target: get('target'), kind: get('kind') as Argument['kind'],
            inputs: form.getAll('input').map(String),
          }
          save({ map: withArgument(map, arg, !!modal.arg), selected: id, summary: (modal.arg ? 'Edited “' : 'Added “') + arg.label + '”' })
          return
        }
      }
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Could not apply your edit.'
      if (message.endsWith('source URL without credentials.')) {
        setError({ field: 'source', message: 'Enter an http or https source URL without a username or password.' })
      } else {
        setError({ message, field: type === 'argument' ? 'input' : undefined })
      }
    }
  }

  return <dialog className={'edit-dialog edit-' + type} ref={dialog} aria-labelledby="dialog-title" onCancel={close}
    onClick={e => { if (e.target === dialog.current) close() }}>
    <form noValidate onSubmit={submit} onChange={() => setError(undefined)}>
      <div className="dialog-title"><h2 id="dialog-title">{headingText}</h2>
        <IconButton label="Close dialog" onClick={close}><X size={20}/></IconButton>
      </div>
      <div className="dialog-body" id={type === 'guide' ? 'guide-start' : undefined} tabIndex={type === 'guide' ? 0 : undefined}>
        {type === 'guide' && <Guide/>}
        {(type === 'rename' || type === 'new') && <label className="field">Map name
          <input data-initial name="title" required maxLength={LIMITS.title} defaultValue={type === 'rename' ? map.title : ''} placeholder="What are you exploring?"/>
        </label>}
        {type === 'delete' && <><p>Delete “{byId.get(modal.id)?.text ?? argumentsById.get(modal.id)?.label}”?</p>
          {byId.has(modal.id) && removed > 0 && <p>This also removes {removed} connected {removed === 1 ? 'argument' : 'arguments'}. All other statements stay on the map.</p>}</>}
        {type === 'import' && <p>Open “{modal.project.map.title}” with {modal.project.map.statements.length} statements and {modal.project.map.arguments.length} arguments?</p>}
        {(type === 'new' || type === 'import') && <p>This opens a separate map. The current one stays in your library.</p>}
        {(modal.type === 'premise' || modal.type === 'claim') && <StatementFields modal={modal} decision={decision} decide={setDecision}/>}
        {modal.type === 'argument' && (missing ?
          <p className="editor-tip"><GitFork size={20}/>An argument connects at least one input to a claim. {hasClaim ? 'Add a premise to use as an input.' : 'Add the claim you want to test first.'}</p>
          : <ArgumentFields modal={modal}/>)}
        {!missing && (modal.type === 'argument' || modal.type === 'claim' || modal.type === 'premise') && <EvidenceFields item={modal.type === 'argument' ? modal.arg : modal.node}/>}
      </div>
      {error && <div role="alert" id="form-error" className="form-error"><AlertCircle size={18}/>{error.message}</div>}
      <div className="dialog-footer">
        {type !== 'guide' && <button type="button" className="btn outline" onClick={close}>Cancel</button>}
        {missing ? <button className="btn primary" type="button" onClick={() => open({type: hasClaim ? 'premise' : 'claim'})}>Add {hasClaim ? 'premise' : 'claim'}</button>
          : <button className={'btn ' + (type === 'delete' ? 'danger' : 'primary')} type="submit">
            {type === 'guide' ? 'Done' : type === 'new' ? 'Create map' : type === 'rename' || headingText.startsWith('Edit') ? 'Save changes' : headingText}
          </button>}
      </div>
    </form>
  </dialog>
}
