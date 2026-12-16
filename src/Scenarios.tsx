import { Fragment, useEffect, useRef, useState, type FormEvent } from 'react'
import {
  ArrowDown, ArrowRight, ArrowUp, ArrowUpRight, ArrowUpToLine, Bookmark, BookmarkPlus,
  Check, CornerDownRight, Equal, FlaskConical, GitCompareArrows, Info, ListFilter,
  Pencil, PencilLine, Plus, RotateCcw, SlidersHorizontal, Trash2, X,
} from 'lucide-react'
import { compareMaps } from './changes.ts'
import { capitalize, DecisionButtons, IconButton, StatusTag } from './common.tsx'
import { useEditor } from './editor.ts'
import type { Decision, Statement } from './model.ts'
import { Pictogram, suggestIcon } from './Pictogram.tsx'
import { applySnapshot, captureScenario, SCENARIO_LIMIT, SCENARIO_NAME_LIMIT, type Scenario } from './scenarios.ts'
import './scenarios.css'

type Action = 'save' | 'delete' | 'rename'
const titles = { save: 'Save scenario', rename: 'Rename scenario', delete: 'Delete scenario' }
const testTab = '$test' // Reserved outside the allowed ID alphabet.

function ScenarioDialog({ action, source, close, submit }: {
  action: Action, source?: Scenario, close: () => void, submit: (name: string, update: boolean) => void
}) {
  const { scenarios } = useEditor()
  const dialog = useRef<HTMLDialogElement>(null)
  const saved = scenarios.some(s => s.id === source?.id)
  const [update, setUpdate] = useState(saved && action === 'save')
  const [error, setError] = useState('')
  useEffect(() => {
    const el = dialog.current!
    el.showModal()
    el.querySelector<HTMLInputElement>('input[type=text]')?.select()
    return () => el.close()
  }, [])

  function confirm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (action === 'delete') return submit('', false)
    const name = String(new FormData(event.currentTarget).get('name') ?? '').trim()
    if (!name) return setError('Enter a scenario name.')
    const existingId = update || action === 'rename' ? source?.id : undefined
    if (!existingId && scenarios.length >= SCENARIO_LIMIT) return setError('This map already has 50 scenarios. Delete one to make room.')
    if (scenarios.some(s => s.id !== existingId && s.name.toLowerCase() === name.toLowerCase())) {
      return setError('That scenario name is already in use. Choose a different name.')
    }
    submit(name, update)
  }
  return <dialog ref={dialog} aria-labelledby="scenario-dialog-title" onCancel={close}
    onClick={e => { if (e.target === dialog.current) close() }}
    onKeyDown={e => e.stopPropagation()}>
    <form onSubmit={confirm}>
      <div className="dialog-title"><h2 id="scenario-dialog-title">{titles[action]}</h2>
        <IconButton label="Close dialog" onClick={close}><X/></IconButton>
      </div>
      <div className="dialog-body">
        {action === 'delete' ? <p>Delete “{source?.name}” and its draft edits? The map will stay the same.</p> : <>
          {action === 'save' && saved && <div className="choice-row" role="group" aria-label="Save options">
            <button type="button" aria-pressed={update} onClick={() => { setUpdate(true); setError('') }}>Update saved</button>
            <button type="button" aria-pressed={!update} onClick={() => { setUpdate(false); setError('') }}>Save as new</button>
          </div>}
          <label className="field">Scenario name
            <input type="text" name="name" key={String(update)} maxLength={SCENARIO_NAME_LIMIT} required
              defaultValue={saved && action === 'save' && !update ? '' : source?.name.slice(0, SCENARIO_NAME_LIMIT)} autoFocus/>
          </label>
          {action === 'save' && <p className="hint">This saves your premise decisions in this browser and leaves the map unchanged. Choose “Project with scenarios” when exporting to keep them together.</p>}
        </>}
      </div>
      {error && <div role="alert" className="form-error">{error}</div>}
      <div className="dialog-footer">
        <button type="button" className="btn outline" onClick={close}>Cancel</button>
        <button type="submit" className={'btn ' + (action === 'delete' ? 'danger' : 'primary')}>{action === 'save' ? 'Save' : titles[action]}</button>
      </div>
    </form>
  </dialog>
}

function StatementName({ node }: { node: Statement }) {
  const { numbers } = useEditor()
  return <>
    <span className="scenario-symbol" aria-hidden="true">
      <Pictogram name={node.icon ?? suggestIcon(node)} size={26}/>
    </span>
    <span><b>{node.kind === 'premise' ? 'P' : 'C'}{numbers.get(node.id)}</b>{node.text}</span>
  </>
}

function jumpTo(target: HTMLElement | null) {
  target?.focus({ preventScroll: true })
  target?.scrollIntoView({ block: 'start' })
}

export function Scenarios({ preview }: { preview?: Scenario }) {
  const { map, numbers, statuses, scenarios, saveScenario, removeScenario, applyScenario, open, inspectOnMap } = useEditor()
  const [key, choose] = useState(preview ? testTab : '')
  const [request, setRequest] = useState(preview)
  const [action, setAction] = useState<Action>()
  const [affectedOnly, filter] = useState(false)
  const activeTab = useRef<HTMLButtonElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const decisions = useRef<HTMLElement>(null)
  const comparison = useRef<HTMLElement>(null)
  // Keep each preview's unsaved changes separate when switching between them.
  const [edits, setEdits] = useState(new Map<string, Record<string, Decision>>())
  const saved = scenarios.find(s => s.id === key)
  const source = key === testTab ? request : saved
  const tabs = [{ id: '', name: 'Draft' }, ...(request ? [{ id: testTab, name: request.name }] : []), ...scenarios]
  const proposed = {
    id: key, name: source?.name ?? 'Draft',
    decisions: { ...source?.decisions, ...edits.get(key) },
  }
  const draft = applySnapshot(map, proposed)
  const premises = draft.statements.filter(n => n.kind === 'premise')
  const claims = map.statements.filter(n => n.kind === 'claim')
  const impact = compareMaps(map, draft)
  const changes = new Map(impact.changes.map(c => [c.id, c]))
  const changed = impact.changes.filter(c => c.before !== c.after).length
  const visible = affectedOnly ? claims.filter(c => changes.has(c.id)) : claims
  const count = impact.changedPremises.size
  const canReset = edits.has(key) || key === testTab
  const outdated = saved && (Object.keys(saved.decisions).length !== premises.length ||
    premises.some(p => !Object.hasOwn(saved.decisions, p.id)))

  useEffect(() => {
    if (!preview) return
    setRequest(preview)
    setEdits(old => { const next = new Map(old); next.delete(testTab); return next })
    choose(testTab)
    filter(false)
  }, [preview])

  useEffect(() => {
    activeTab.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [key, request])

  function adjust(id: string, decision: Decision) {
    const updates = { ...edits.get(key) }
    const original = source && Object.hasOwn(source.decisions, id) ? source.decisions[id] : statuses.get(id)
    if (decision === original) delete updates[id]
    else updates[id] = decision
    const next = new Map(edits)
    if (Object.keys(updates).length) next.set(key, updates)
    else next.delete(key)
    setEdits(next)
  }

  function reset() {
    const next = new Map(edits)
    next.delete(key)
    setEdits(next)
    if (key === testTab) {
      setRequest(undefined)
      choose('')
    }
  }
  function submit(name: string, update: boolean) {
    if (action === 'rename' && saved) saveScenario({ ...saved, name })
    if (action === 'delete' && saved) {
      removeScenario(saved.id)
      reset()
      choose('')
    }
    if (action === 'save') {
      const scenario = captureScenario(draft, name)
      if (update && saved) scenario.id = saved.id
      saveScenario(scenario)
      reset()
      choose(scenario.id)
    }
    setAction(undefined)
  }

  return <div className="scenario-scroll">
    <div className="scenario-inner">
      <div className="scenario-head">
        <div><h1 ref={heading} tabIndex={-1}>Compare scenarios</h1>
          <p>Try a different set of assumptions. Your map changes only when you choose <strong>Apply to map</strong>.</p></div>
        <div className="scenario-actions">
          <button className="btn outline" disabled={!premises.length} onClick={() => setAction('save')}><BookmarkPlus/>Save scenario</button>
          <button className="btn primary" disabled={!count} onClick={() => {
            const name = source && edits.has(key) ? proposed.name + ' (edited)' : proposed.name
            applyScenario(captureScenario(draft, name))
            if (!saved) reset()
          }}><Check/>Apply to map</button>
        </div>
      </div>
      <div className="scenario-bar">
        <div className="scenario-tabs" role="group" aria-label="Scenario previews">
          {tabs.map(s => (
            <button key={s.id} ref={s.id === key ? activeTab : undefined} aria-pressed={s.id === key} title={s.name} onClick={() => choose(s.id)}>
              {s.id === testTab ? <FlaskConical/> : s.id ? <Bookmark/> : <PencilLine/>}
              <span>{s.name}</span>
              {edits.has(s.id) && <i aria-label="Unsaved changes" title="Unsaved changes"/>}
            </button>
          ))}
        </div>
        {saved && <div className="scenario-actions">
          <IconButton label="Rename scenario" onClick={() => setAction('rename')}><Pencil/></IconButton>
          <IconButton label="Delete scenario" onClick={() => setAction('delete')}><Trash2/></IconButton>
        </div>}
      </div>
      {outdated && <p className="scenario-notice"><Info size={17}/>New premises keep their current decisions. This preview skips premises you’ve removed.</p>}
      <nav className="scenario-jump" aria-label="Jump within this scenario">
        <button onClick={() => jumpTo(decisions.current)}><ArrowUp/>Premises</button>
        <button onClick={() => jumpTo(comparison.current)}><ArrowDown/>Claims{count > 0 && <span>{changed} changed</span>}</button>
        <IconButton label="Back to scenario controls" onClick={() => jumpTo(heading.current)}><ArrowUpToLine/></IconButton>
      </nav>
      <div className="scenario-grid">
        <section className="scenario-card" ref={decisions} tabIndex={-1} aria-labelledby="scenario-premises">
          <div className="scenario-section-head">
            <div className="scenario-title">
              <h2 id="scenario-premises"><SlidersHorizontal/>Premises <span className="count">{premises.length}</span></h2>
              <button className="btn" onClick={reset} disabled={!canReset}
                title={saved ? 'Restore the saved decisions' : key === testTab ? 'Return to the draft' : 'Restore current map decisions'}><RotateCcw/>Reset</button>
            </div>
            {!!premises.length && <p>A rejected or undecided premise blocks any argument that needs it.</p>}
          </div>
          {premises.map(node => <fieldset key={node.id} className={'scenario-premise' + (impact.changedPremises.has(node.id) ? ' different' : '')}>
            <legend className="sr-only">Premise {numbers.get(node.id)}. {node.text}</legend>
            <div className="scenario-statement"><StatementName node={node}/></div>
            <DecisionButtons value={node.decision} set={decision => adjust(node.id, decision)}/>
            {impact.changedPremises.has(node.id) && <small>
              <CornerDownRight size={15}/>Map <strong>{capitalize(statuses.get(node.id)!)}</strong>
              <ArrowRight size={15}/>Draft <strong>{capitalize(node.decision)}</strong>
            </small>}
          </fieldset>)}
          {!premises.length && <div className="scenario-empty"><p>Add a premise to try different decisions.</p>
            <button className="btn outline" onClick={() => open({ type: 'premise' })}><Plus/>Add premise</button></div>}
        </section>
        <section className="scenario-card" ref={comparison} tabIndex={-1} aria-labelledby="scenario-comparison">
          <div className="scenario-section-head">
            <div className="scenario-title">
              <h2 id="scenario-comparison"><GitCompareArrows/>Claim comparison <span className="count">{claims.length}</span></h2>
              <button className="btn" aria-pressed={affectedOnly} onClick={() => filter(!affectedOnly)}
                title="Show only claims that depend on a changed decision, even if their status holds."><ListFilter/>Affected only</button>
            </div>
            <p className="scenario-summary" role="status">
              {count ? <>
                <span>{count} {count === 1 ? 'decision' : 'decisions'} changed</span>
                <ArrowRight size={15}/><strong>{changed} {changed === 1 ? 'claim' : 'claims'} changed</strong>
                <span>·</span><span>{claims.length - changed} unchanged</span>
              </> : 'Your draft matches the current map.'}
            </p>
          </div>
          {!!visible.length && <table className="scenario-table" aria-label="Claim statuses on the current map and in this draft">
            <thead><tr><th scope="col">Claim</th><th scope="col">Current map</th><th scope="col">Draft</th></tr></thead>
            <tbody>{visible.map(c => {
              const change = changes.get(c.id)
              const different = change && change.before !== change.after
              return <Fragment key={c.id}>
                <tr className={(different ? 'different ' : '') + (change ? 'explained' : '')}>
                  <th scope="row"><button className="scenario-statement" onClick={() => inspectOnMap(c.id)}
                    title="Inspect on the current map" aria-label={'Inspect on current map, ' + c.text}>
                    <StatementName node={c}/><ArrowUpRight size={16}/>
                  </button></th>
                  <td><StatusTag status={statuses.get(c.id)!}/></td>
                  <td>{different ? <ArrowRight size={18}/> : <Equal size={17}/>}<StatusTag status={change?.after ?? statuses.get(c.id)!}/></td>
                </tr>
                {change && <tr className={'scenario-reason' + (different ? ' different' : '')}>
                  <td colSpan={3}><div><CornerDownRight size={17}/><p>
                    <b>{different ? 'Why it changes' : 'Still ' + change.after}</b> · {change.explanation}
                  </p></div></td>
                </tr>}
              </Fragment>
            })}</tbody>
          </table>}
          {!visible.length && <div className="scenario-empty">
            {claims.length ? <p>No affected claims. Try changing a connected premise.</p> : <>
              <p>Add a claim to compare its support.</p>
              <button className="btn outline" onClick={() => open({ type: 'claim' })}><Plus/>Add claim</button>
            </>}
          </div>}
        </section>
      </div>
    </div>
    {action && <ScenarioDialog source={source} action={action} close={() => setAction(undefined)} submit={submit}/>}
  </div>
}
