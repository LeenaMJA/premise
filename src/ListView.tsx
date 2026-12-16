import { useState } from 'react'
import type { Statement, Argument } from './model.ts'
import { ArrowRight, Pencil, LayoutList, CircleHelp, Ban, BookOpen, GitCompareArrows } from 'lucide-react'
import { useEditor } from './editor.ts'
import { Activity, ArgLabel, capitalize, DecisionSelect, NodeLabel, StatusTag } from './common.tsx'

export function ListView() {
  const { map, numbers, active, byId, statuses, selected, select, trace, open } = useEditor()
  const impact = trace?.impact
  const [filter, setFilter] = useState('All')
  function visible(item:Statement|Argument){
    if(filter==='All')return true
    if(filter==='Notes')return !!(item.note||item.source)
    if(filter==='Affected')return impact?.changedPremises.has(item.id)||impact?.changedArguments.has(item.id)||impact?.changes.some(change=>change.id===item.id)
    if(filter==='Objections')return item.kind==='objection'
    if('label' in item)return !active.has(item.id)
    return item.kind==='premise'?item.decision==='undecided':statuses.get(item.id)!=='supported'
  }
  const args=map.arguments.filter(visible)
  const statements=map.statements.filter(visible)
  return <div className="list-scroll">
    <div className="list-inner">
      <h1>{map.title}</h1>
      <div className="list-filters" role="group" aria-label="Filter list">
        {Object.entries({All:LayoutList,Unresolved:CircleHelp,Objections:Ban,Affected:GitCompareArrows,Notes:BookOpen}).map(([mode,Icon])=>
          <button key={mode} aria-pressed={mode===filter} onClick={()=>setFilter(mode)}><Icon size={15}/>{mode}</button>)}
      </div>
      {filter==='Unresolved'&&<p>Undecided premises, claims without unopposed support and inactive arguments.</p>}
      {filter==='Affected'&&<p>All paths touched by the last reasoning edit, including unchanged claims.</p>}
      {!args.length&&!statements.length&&filter!=='All'&&<p>No matches in this view.</p>}
      {(['premise', 'claim'] as const).map(kind => {
        const nodes = statements.filter(n => n.kind === kind)
        if(!nodes.length&&filter!=='All')return null
        return <section key={kind}>
          <h2>{capitalize(kind)}s <span className="count">{nodes.length}</span></h2>
          {nodes.map(n => {
            const change = impact?.changes.find(c => c.id === n.id)
            return <div key={n.id} className={'list-row' + (selected === n.id ? ' selected' : '') +
              (change || impact?.changedPremises.has(n.id) ? ' impacted' : '')}>
              <button className="row-main" aria-label={'Inspect ' + n.text} onClick={() => select(n.id)}>
                <NodeLabel node={n}/><span>{n.text}</span>
                {(n.note||n.source) && <small>{n.note || n.source}</small>}
                {change && <small>{change.before === change.after ? 'Still ' + change.after : 'Previously ' + change.before} · {change.explanation}</small>}
              </button>
              {n.kind === 'premise' ? <DecisionSelect node={n}/> : <StatusTag status={statuses.get(n.id)!}/>}
              <button className="icon-btn" onClick={() => open({ type: n.kind, node: n })} aria-label={'Edit ' + n.text}><Pencil/></button>
            </div>
          })}
          {!nodes.length && <button className="btn outline" onClick={() => open({type:kind})}>Add {kind}</button>}
        </section>
      })}
      {(!!args.length||filter==='All')&&<section>
        <h2>Arguments <span className="count">{args.length}</span></h2>
        {args.map(arg => <div key={arg.id} className={'list-row' + (selected === arg.id ? ' selected' : '') + (impact?.changedArguments.has(arg.id) ? ' impacted' : '')}>
          <button className="row-main" onClick={() => select(arg.id)}>
            <span className="argument-type"><ArgLabel arg={arg}/>{capitalize(arg.kind)} · {arg.label}</span>
            <span>{arg.inputs.map(id => {
              const node = byId.get(id)!
              return (node.kind === 'premise' ? 'P' : 'C') + numbers.get(id) + ' · ' + node.text
            }).join(' AND ')} <ArrowRight size={14} aria-label={arg.kind === 'support' ? 'supports' : 'objects to'}/> C{numbers.get(arg.target)} · {byId.get(arg.target)!.text}</span>
            {(arg.note||arg.source)&&<small>{arg.note || arg.source}</small>}
          </button>
          <Activity active={active.has(arg.id)}/>
          <button className="icon-btn" onClick={() => open({ type: 'argument', arg })} aria-label={'Edit ' + arg.label}><Pencil/></button>
        </div>)}
        {!args.length && <button className="btn outline" onClick={() => open({type:'argument'})}>Add argument</button>}
      </section>}
    </div>
  </div>
}
