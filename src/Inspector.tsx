import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { Illustration, exampleScene } from './Illustration.tsx'
import { Pictogram, suggestIcon } from './Pictogram.tsx'
import { allExamples } from './examples.ts'
import { TestPanel } from './TestPanel.tsx'
import { ArrowRight, BookOpen, ExternalLink, FlaskConical, ChevronRight, CircleHelp, GitBranch, History, Minus, PanelRightClose, Pencil, Plus, MousePointer2, Trash2, X } from 'lucide-react'
import { useEditor } from './editor.ts'
import type { Argument, Statement, Status, Evidence } from './model.ts'
import { isPassing } from './model.ts'
import { Activity, ArgLabel, capitalize, DecisionButtons, IconButton, NodeLabel, statusInfo, StatusTag } from './common.tsx'

function Notes({item}:{item: Evidence}) {
  return item.note || item.source ? <div className="notes">
    <b><BookOpen size={14}/>Notes &amp; source</b>
    {item.note && <p>{item.note}</p>}
    {item.source && <a href={item.source} rel="noopener noreferrer" target="_blank">{new URL(item.source).host}<ExternalLink size={13}/></a>}
  </div> : null
}

function EditTools({ item }: { item: Statement | Argument }) {
  const { open } = useEditor()
  const name = 'label' in item ? 'argument' : item.kind
  return <div className="actions">
    <IconButton label={'Edit ' + name} onClick={() => open('label' in item ? {type:'argument', arg:item} : {type:item.kind, node:item})}><Pencil/></IconButton>
    <IconButton label={'Delete ' + name} className="delete" onClick={() => open({type:'delete', id:item.id})}><Trash2/></IconButton>
  </div>
}

function Reference({id}: {id:string}) {
  const { byId, select, statuses } = useEditor()
  const node = byId.get(id)!
  return <button className="reference" onClick={() => select(id)}>
    <span><NodeLabel node={node}/><StatusTag status={statuses.get(id)!}/></span>
    <span>{node.text}<ChevronRight size={16}/></span>
  </button>
}

function SectionTitle({children, onAdd, label}: { children:ReactNode, onAdd?:()=>void, label?:string }) {
  return <div className="section-title"><h3>{children}</h3>
    {onAdd && <IconButton label={label!} onClick={onAdd}><Plus size={17}/></IconButton>}
  </div>
}

function ArgumentRow({arg, outgoing}: { arg:Argument, outgoing:boolean }) {
  const { byId, active, select } = useEditor()
  return <button className="arg-row" onClick={() => select(arg.id)}>
    <span className="reason-top"><ArgLabel arg={arg}/><b>{arg.label}</b><Activity active={active.has(arg.id)}/><ChevronRight size={15}/></span>
    {(outgoing ? [arg.target] : arg.inputs).map((id,i)=>{
      const source = byId.get(id)!
      return <span className="reason-detail" key={id}>
        {i>0 && <small>and</small>}
        <Pictogram name={source.icon??suggestIcon(source)} size={19}/>
        <span>{source.text}</span>
      </span>
    })}
  </button>
}

function StatementPanel({ node }: {node: Statement}) {
  const { map, active, statuses, open, decide, showPanel } = useEditor()
  const outgoing = map.arguments.filter(a => a.inputs.includes(node.id))
  const status = statuses.get(node.id)!
  const supports = map.arguments.filter(a => a.target === node.id && a.kind === 'support' && active.has(a.id)).length
  const explanation = status === 'supported'
    ? (supports === 1 ? 'One argument supports' : supports + ' arguments support') + ' this claim. No objections are active.'
    : statusInfo[status].text
  const scene = node.kind==='claim' && allExamples.find(e=>e.map.statements.at(-1)?.icon===node.icon && e.map.statements.at(-1)?.id===node.id && e.map.statements.at(-1)?.text===node.text)
  return <>
    {scene && <div className="scene"><Illustration scene={exampleScene(scene.id)}/></div>}
    <div className="inspector-block statement-head">
      <div className="detail-label"><NodeLabel node={node}/>{node.kind==='claim' && <StatusTag status={status}/>}<EditTools item={node}/></div>
      <h2>{node.text}</h2>
      {node.kind==='premise' && <DecisionButtons value={node.decision} set={d => decide(node.id, d)}/>}
      <p className="detail-note">{explanation}</p>
      {node.kind==='claim' && <button className="test-next" onClick={()=>showPanel('test')}><FlaskConical size={16}/>Test this claim<ArrowRight size={15}/></button>}
      <Notes item={node}/>
    </div>
    {node.kind === 'claim' && (['support','objection'] as const).map(kind => {
      const group = map.arguments.filter(a => a.target === node.id && a.kind === kind)
      const Icon = kind === 'support' ? Plus : Minus
      const label = 'Add ' + kind
      return <section className="inspector-block" key={kind}>
        <SectionTitle label={label} onAdd={() => open({ type:'argument', target:node.id, kind })}>
          <span className={'sign ' + kind}><Icon size={14} strokeWidth={2.6}/></span>
          {kind === 'support' ? 'Support' : 'Objections'} <span className="count">{group.length}</span>
        </SectionTitle>
        {group.map(a => <ArgumentRow key={a.id} arg={a} outgoing={false}/>)}
        {!group.length && <p className="empty-group">No {kind === 'support' ? 'supporting arguments' : 'objections'} yet.</p>}
      </section>
    })}
    {(outgoing.length > 0 || node.kind === 'premise') && <section className="inspector-block">
      <SectionTitle label="Use as input" onAdd={() => open({type:'argument',input:node.id})}>
        <GitBranch size={16}/>Used in <span className="count">{outgoing.length}</span>
      </SectionTitle>
      {outgoing.map(a => <ArgumentRow key={a.id} arg={a} outgoing/>)}
      {!outgoing.length && <p className="empty-group">No argument uses this premise yet.</p>}
    </section>}
  </>
}

function ArgumentPanel({arg}: {arg: Argument}) {
  const {active, statuses, open} = useEditor()
  const on = active.has(arg.id)
  const missing = arg.inputs.filter(i => !isPassing(statuses.get(i)!)).length
  return <>
    <section className="inspector-block statement-head">
      <div className="detail-label"><div className="argument-type"><ArgLabel arg={arg}/>{capitalize(arg.kind)}</div><EditTools item={arg}/></div>
      <h2>{arg.label}</h2>
      <Activity active={on}/>
      <p className="detail-note">{on
        ? 'All requirements are met. This argument ' + (arg.kind === 'support' ? 'supports' : 'objects to') + ' its target claim.'
        : missing + (missing === 1 ? ' input is' : ' inputs are') + ' blocking this argument. It has no effect on its target.'}</p>
      <button className="btn outline" onClick={() => open({type:'argument', arg})}><Pencil/>Edit connections</button>
      <Notes item={arg}/>
    </section>
    <section className="inspector-block">
      <SectionTitle>Required inputs <span className="count">{arg.inputs.length}</span></SectionTitle>
      <p className="detail-note">Every input must be accepted or supported.</p>
      {arg.inputs.map(id => <Reference id={id} key={id}/>)}
    </section>
    <section className="inspector-block">
      <SectionTitle>{arg.kind === 'support' ? 'Supports' : 'Objects to'}</SectionTitle>
      <Reference id={arg.target}/>
    </section>
  </>
}

function Transition({before, after}:{before:Status,after:Status}) {
  return <span className="transition">{before !== after ?
    <><StatusTag status={before}/><ArrowRight size={14} aria-label="to"/></> : <b>Still</b>}<StatusTag status={after}/></span>
}

function Changes() {
  const { trace, byId, select, numbers, map, tryChanges } = useEditor()
  const first = map.statements[0]
  const original = allExamples.find(e=>e.map.statements[0].id===first?.id && e.map.statements[0].text===first.text)
  if (!trace) return <div className="inspector-block change-head">
    <h2>Why did this change?</h2>
    <p>Change a premise or a connection to compare the affected conclusions.</p>
    {original && first.kind==='premise' && first.decision==='accepted' &&
      <button className="test-next" onClick={()=>tryChanges('Reject Premise 1',[{id:first.id,decision:'rejected'}])}><FlaskConical size={16}/>Preview a change to Premise 1<ArrowRight size={16}/></button>}
  </div>
  const sources = trace.before.statements.filter(n=>n.kind==='premise' && trace.impact.changedPremises.has(n.id) && byId.get(n.id)?.kind==='premise')
  const count=trace.impact.changes.filter(c=>c.before!==c.after).length
  const kept=trace.impact.changes.length-count
  return <>
    <div className="inspector-block change-head">
      <h2>Why did this change?</h2>
      {trace.impact.changes.length>0&&<p>{count===0?'No claims changed status.':count===1?'1 claim changed status.':count+' claims changed status.'}{kept>0 && (kept===1?' 1 kept its status.':' '+kept+' kept their status.')}</p>}
      {sources.length!==1 && <p>{trace.summary}</p>}
      {sources.map(old=>{
        const current = byId.get(old.id)!
        if(old.kind!=='premise'||current.kind!=='premise')return null
        return <button key={old.id} className="change-source" onClick={() => select(current.id)}>
          <NodeLabel node={current}/><b>{current.text}</b>
          <Transition before={old.decision} after={current.decision}/>
        </button>
      })}
    </div>
    {trace.impact.changes.map(c => {
      const same = c.before === c.after
      return <button className="change-block" key={c.id} onClick={() => select(c.id)}>
        <span className="change-type">Claim {numbers.get(c.id)} · {same ? 'Unchanged' : 'Changed'}<ChevronRight size={16}/></span>
        <strong><Pictogram name={byId.get(c.id)?.icon??suggestIcon(byId.get(c.id)!)} size={26}/>{byId.get(c.id)?.text}</strong>
        <Transition before={c.before} after={c.after}/>
        <span className="detail-note">{c.explanation}</span>
      </button>
    })}
    {!trace.impact.changes.length && <div className="inspector-block"><p>No existing downstream claims were affected.</p></div>}
  </>
}

export function Inspector() {
  const { selected, byId, argumentsById, panel, showPanel, open, trace } = useEditor()
  const node = selected && byId.get(selected)
  const arg = selected && argumentsById.get(selected)
  const scroll = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => { scroll.current?.scrollTo(0, 0) }, [selected, panel, trace])
  return <>
    <button className="mobile-backdrop" aria-label="Dismiss panel" onClick={() => showPanel('closed')}/>
    <aside className="inspector" aria-label="Reasoning panel">
      <div className="panel-tabs">
        <button aria-pressed={panel === 'inspector'} onClick={() => showPanel('inspector')}><MousePointer2 size={16}/>Inspector</button>
        <button aria-pressed={panel === 'test'} onClick={() => showPanel('test')}><FlaskConical size={16}/>Test</button>
        <button aria-pressed={panel === 'changes'} onClick={() => showPanel('changes')}><History size={17}/>Changes
          {trace && <span className="change-count">{trace.impact.changes.length}</span>}
        </button>
        <IconButton label="Close panel" onClick={() => showPanel('closed')}><PanelRightClose className="wide"/><X className="small"/></IconButton>
      </div>
      <div className="panel-content" ref={scroll}>
        {panel === 'test' ? <TestPanel key={selected}/> : panel === 'changes' ? <Changes/> : node ? <StatementPanel node={node}/> : arg ? <ArgumentPanel arg={arg}/> :
          <div className="inspector-block"><p>Select a statement or argument to inspect its reasoning.</p></div>}
        <div className="panel-footer"><button onClick={() => open({type:'guide'})}><CircleHelp size={16}/>How support works</button></div>
      </div>
    </aside>
  </>
}
