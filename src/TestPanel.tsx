import { useMemo, useState } from 'react'
import { ArrowRight, ChevronLeft, ChevronRight, FlaskConical } from 'lucide-react'
import { useEditor } from './editor.ts'
import { alternatives } from './analysis.ts'
import type { ClaimStatus } from './model.ts'
import { IconButton, NodeLabel, StatusTag } from './common.tsx'

export function TestPanel() {
  const { map,selected,byId,argumentsById } = useEditor()
  const claims = map.statements.filter(n=>n.kind==='claim')
  const current = selected && (byId.get(selected)?.kind==='claim' ? selected : argumentsById.get(selected)?.target)
  const [id, choose] = useState(current || claims.at(-1)?.id)
  const item = id && byId.get(id)
  if(!claims.length) return <section className="inspector-block"><h2>Test a claim</h2><p>Add a claim to explore how its status could change.</p></section>
  const target = item && item.kind==='claim' ? item.id : claims.at(-1)!.id
  return <section className="inspector-block testing">
    <h2>What would change it?</h2>
    <label className="field">Target claim<select value={target} onChange={e=>choose(e.target.value)}>
      {claims.map(c=><option key={c.id} value={c.id}>{c.text}</option>)}
    </select></label>
    <Results key={target} id={target}/>
  </section>
}

function Results({id}:{id:string}){
  const {map,tryChanges,numbers,byId}=useEditor()
  const result=useMemo(()=>alternatives(map,id),[map,id])
  const [indices,set]=useState<Partial<Record<ClaimStatus,number>>>({})
  const outcomes=(Object.keys(result.outcomes) as ClaimStatus[])
  return <>
    <div className="testing-current"><span>Current</span><StatusTag status={result.current}/></div>
    <p>{result.relevant.length===0?'No premise feeds this claim. Add an argument to test it.':
      outcomes.length?'These are the smallest sets of premise changes that produce each result. Preview one before applying it.':
      'None of the combinations checked changed this claim.'}</p>
    {outcomes.map(status=>{
      const options = result.outcomes[status]!
      const index=Math.min(indices[status]||0, options.length-1)
      const changes=options[index]
      return <div className="test-option" key={status}>
        <div><StatusTag status={status}/><b>{changes.length} {changes.length===1?'change':'changes'}</b></div>
        {changes.map(change=>{
          const node=byId.get(change.id)!
          return <div key={node.id} className="test-input">
            <div><NodeLabel node={node}/><ArrowRight size={13}/><StatusTag status={change.decision}/></div>
            {node.text}
          </div>
        })}
        <div className="test-controls">
          <button className="btn" onClick={()=>tryChanges('C'+numbers.get(id)+' · '+status,changes)}><FlaskConical/>Preview</button>
          {options.length>1&&<div>
            <IconButton label={'Previous '+status+' option'} disabled={!index} onClick={()=>set({...indices,[status]:index-1})}><ChevronLeft/></IconButton>
            {index+1} / {options.length}
            <IconButton label={'Next '+status+' option'} disabled={index===options.length-1} onClick={()=>set({...indices,[status]:index+1})}><ChevronRight/></IconButton>
          </div>}
        </div>
      </div>
    })}
    {!!result.relevant.length && <div className="method-note">
      <b>{result.tested.toLocaleString()} combinations checked</b>
      <p>{result.exhaustive?'All combinations of passing and blocked inputs were tested.':'Checked all sets of up to '+result.depth+' changes. Larger sets may give other results.'} Each test switches accepted to rejected, or rejected and undecided to accepted. Up to five examples per result.</p>
    </div>}
  </>
}
