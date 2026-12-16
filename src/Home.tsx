import { useLayoutEffect, useRef, useState } from 'react'
import { ArrowRight, ArrowUpRight, ArrowUpFromLine, ChevronDown, LockKeyhole, Menu, MessagesSquare, Moon, Plus, Share2, Sun, X } from 'lucide-react'
import { Brand } from './Brand.tsx'
import { Campus } from './Campus.tsx'
import { Illustration, exampleScene } from './Illustration.tsx'
import { Pictogram } from './Pictogram.tsx'
import { capitalize, decisions, StatusTag } from './common.tsx'
import { applyFlips } from './analysis.ts'
import { appeals } from './appeals.ts'
import { featuredDebates, type Example } from './examples.ts'
import { evaluate, type Decision } from './model.ts'
import { readProjectFile, type Project } from './library.ts'
import { discussionURL } from './discussion-link.ts'
import './home.css'

export type Launch = {type:'example'} & Pick<Example,'map'|'scenarios'> |
  {type:'library'} | {type:'new'} | {type:'import',project:Project}
type Start = (action: Launch) => void

// Condense the two independent support paths while keeping the complete
// case, including its objections, available from the conclusion card.
function TryMap({start}:{start:Start}) {
  const [mistakes, setMistakes] = useState<Decision>('accepted')
  const [dignity, setDignity] = useState<Decision>('accepted')
  const map = applyFlips(appeals.map,[{id:'mistakes',decision:mistakes},{id:'dignity',decision:dignity}])
  const {active,statuses} = evaluate(map)
  const count = Number(active.has('accuracy')) + Number(active.has('agency'))
  const conclusion = statuses.get('appeal')!
  const label = count === 2 ? '2 active reasons' : count === 1
    ? active.has('accuracy') ? 'Error correction remains' : 'Dignity still applies'
    : 'Neither reason is active'

  function assumption(id:'mistakes'|'dignity', decision:Decision, update:(value:Decision)=>void) {
    const text = map.statements.find(s=>s.id===id)!.text
    return <div className={'demo-card demo-'+id}>
      <div className="demo-kind"><Pictogram name={id==='mistakes'?'chart':'people'} size={33}/>Premise</div>
      <p>{text}</p>
      <label className={'decision '+decision}>
        <StatusTag status={decision}/><ChevronDown size={15}/>
        <select aria-label={'Decision for '+text} value={decision} onChange={e=>update(e.target.value as Decision)}>
          {decisions.map(d=><option key={d} value={d}>{capitalize(d)}</option>)}
        </select>
      </label>
    </div>
  }
  return <div className="try-map" role="group" aria-label="Interactive preview of the right to appeal an algorithm">
    <div className="hand-note" aria-hidden="true">
      <svg viewBox="0 0 90 73" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M86 5C32-1 35 47 56 34S29 5 6 66M4 52l1 16 14-8"/>
      </svg>Try changing one!
    </div>
    <svg className="demo-lines" aria-hidden="true" viewBox="0 0 600 380" preserveAspectRatio="none">
      {['accuracy','agency'].map((id,i)=><g key={id} className={active.has(id)?'on':'off'}
        transform={i ? 'translate(0 380) scale(1 -1)' : undefined}>
        <path className="branch" d="M218 84C298 84 277 169 366 169"/>
        <circle cx="218" cy="84" r="5.5"/>
        <path d="M355 162L368 169 355 176Z"/>
        <circle className="join" cx="289" cy="126" r="14"/>
        <path className="plus" d="M283 126h12M289 120v12"/>
      </g>)}
    </svg>
    {assumption('mistakes',mistakes,setMistakes)}
    {assumption('dignity',dignity,setDignity)}
    <button className="demo-card demo-result" aria-label="Open full appeal map with these decisions" title="Open the complete debate with these decisions"
      onClick={()=>start({type:'example',map,scenarios:appeals.scenarios})}>
      <span className="demo-kind"><Pictogram name="flag" size={38}/>Conclusion<ArrowUpRight size={18}/></span>
      <span className="demo-statement">AI aid denials should be open to human review.</span>
      <span className="demo-answer" aria-live="polite" aria-atomic="true"><StatusTag status={conclusion}/><small>{label}</small></span>
    </button>
  </div>
}

function Questions({start}:{start:Start}) {
  const [error,setError] = useState('')
  const input = useRef<HTMLInputElement>(null)
  async function choose(file?:File) {
    if (!file) return
    setError('')
    try {start({type:'import',project:await readProjectFile(file)})}
    catch (err) {setError(err instanceof Error ? err.message : 'Choose a Premise JSON file.')}
  }
  return <section className="site-section guide-section" id="guide" aria-labelledby="guide-title">
    <div>
      <h2 id="guide-title">How it works</h2>
      <p>Start with a claim you care about. Add the reasons behind it, then see how much depends on each one.</p>
      <button className="text-link" onClick={()=>start({type:'new'})}>Create a map <ArrowRight size={18}/></button>
    </div>
    <div>
      <details>
        <summary>Who can see my discussion points?<Plus/></summary>
        <p>Anyone can read an open discussion. You can also start an unlisted room and send the link to your group. Anyone with that link can join. Write under a nickname and keep personal details out of shared points.</p>
        <p>Private maps stay in your browser. Opening a discussion never sends your map or notes.</p>
        <a className="text-link" href={discussionURL}>Explore discussion rooms <ArrowRight size={17}/></a>
      </details>
      <details>
        <summary>What goes on a map?<Plus/></summary>
        <p>A <b>premise</b> is a starting assumption. A <b>claim</b> is a conclusion. An <b>argument</b> connects one or more assumptions or claims to the conclusion they support or challenge.</p>
        <p>Put required inputs together in one argument. Give independent reasons separate arguments so that one can stay active when another stops.</p>
      </details>
      <details>
        <summary>What happens when I change a premise?<Plus/></summary>
        <p>Reject the possibility that AI can misread a case. The argument about correcting errors drops out. A second reason remains if you believe people deserve a hearing even when the decision is correct. Reject both premises and the conclusion loses its support.</p>
        <p>Open the full map to see each step. The <b>Changes</b> panel explains why each affected conclusion changed or kept its status.</p>
      </details>
      <details>
        <summary>How do objections work?<Plus/></summary>
        <p>Accept “Appeals delay urgent aid” in the full appeal map. The conclusion now has support and an objection, making it <b>contested</b>. Only claims with active support and no active objections can support a later step. You decide what to accept. Premise follows your connections without assessing truth.</p>
      </details>
      <details>
        <summary>Where are my maps saved?<Plus/></summary>
        <p>Maps stay in this browser on this device. Use the same address each time. Choose <b>Export → Project with scenarios</b> to keep a backup or move a map to another browser.</p>
      </details>
      <details id="transfer">
        <summary>Can I move a map to my phone?<Plus/></summary>
        <p>A link to Premise shares the site. Your maps stay in the browser where you made them. To move a map, open the original workspace and choose <b>Export → Project with scenarios</b>. Send the JSON file to your other device. Open this page there, choose the file and confirm to open a copy.</p>
        <input hidden type="file" ref={input} accept=".json,application/json" onChange={e=>{void choose(e.target.files?.[0]);e.target.value=''}}/>
        <button className="text-link" onClick={()=>input.current?.click()}><ArrowUpFromLine size={17}/>Import project</button>
        {error&&<p role="alert">{error}</p>}
      </details>
    </div>
  </section>
}

function ShareSite() {
  const [copied, setCopied] = useState(false)
  const url = 'https://leenamja.github.io/premise/'
  async function share() {
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Premise · Interactive argument maps', url })
        return
      } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') return
      }
    }
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      window.setTimeout(()=>setCopied(false),3000)
    } catch {
      window.prompt('Copy the public website link. Your maps stay in this browser.',url)
    }
  }
  return <button className="share-site" title="Share the website without your saved maps" onClick={share}>
    <Share2 size={16}/><span aria-live="polite">{copied?'Copied':'Share'}</span>
  </button>
}

export function Home({start,dark,toggleTheme}:{start:Start,dark:boolean,toggleTheme:()=>void}) {
  const [menu,show] = useState(false)
  const nav = useRef<HTMLButtonElement>(null)
  const links = useRef<HTMLElement>(null)
  useLayoutEffect(()=>{
    if (menu) links.current?.querySelector('a')?.focus({preventScroll:true})
  },[menu])
  useLayoutEffect(()=>{
    document.title='Premise · Interactive argument maps'
    function visit(){
      show(false)
      const hash=location.hash.slice(1)
      if(hash==='editor')return
      const target = document.getElementById(['examples','guide','transfer'].includes(hash) ? hash : 'home')
      if(target instanceof HTMLDetailsElement) target.open=true
      target?.scrollIntoView({block:'start'})
    }
    visit()
    window.addEventListener('hashchange',visit)
    return ()=>window.removeEventListener('hashchange',visit)
  },[])
  return <div className="site" onKeyDown={e=>{if(menu&&e.key==='Escape'){show(false);nav.current?.focus()}}}
    onClick={e=>{if(!(e.target as Element).closest('.mobile-nav'))show(false)}}>
    <div id="home" className="site-intro">
      <header className="site-header site-frame">
        <Brand/>
        <nav ref={links} id="site-links" className={menu?'expanded':''} aria-label="Website">
          <a href="#examples">Examples</a>
          <a href="#guide">How it works</a>
          <button onClick={()=>start({type:'library'})}>My maps</button>
          <ShareSite/>
          <button className="theme-mobile" onClick={toggleTheme}>{dark?'Light theme':'Dark theme'}</button>
        </nav>
        <div className="site-actions">
          <button className="theme-btn" onClick={toggleTheme} aria-label={dark?'Use light theme':'Use dark theme'}>{dark?<Sun/>:<Moon/>}</button>
          <a href="#editor" className="workspace-link" aria-label="Open workspace"><span><span>Open </span>workspace</span> <ArrowUpRight size={17}/></a>
          <button ref={nav} className="mobile-nav" aria-expanded={menu} aria-controls="site-links" aria-label="Navigation" onClick={()=>show(!menu)}>{menu?<X/>:<Menu/>}</button>
        </div>
      </header>
      <main>
        <div className="hero-wrap">
          <div className="hero site-frame">
            <div className="intro-copy">
              <h1>Change a premise.<br/>See what <em>holds.<svg viewBox="0 0 197 16" preserveAspectRatio="none" aria-hidden="true">
                <path d="M2 10Q85 -5 193 6Q198 6 193 9Q88 3 5 15Q-1 15 2 10Z" fill="currentColor"/>
              </svg></em></h1>
              <p>Discuss a question with others, or build a private map and see which conclusions survive a change of premise.</p>
              <div className="hero-actions">
                <a className="site-primary" href={discussionURL}><MessagesSquare size={19}/>Join a discussion</a>
                <button className="make-map" onClick={()=>start({type:'new'})}><Plus size={18}/>Create a map</button>
              </div>
            </div>
            <TryMap start={start}/>
          </div>
          <div className="panorama"><Campus/></div>
        </div>
        <section id="examples" className="site-frame site-section" aria-labelledby="example-title">
          <h2 id="example-title">Start with a debate</h2>
          <p>Open a private copy to compare three scenarios, or join the public discussion to connect your ideas with others.</p>
          <div className="debates">
            {featuredDebates.map(sample=><article key={sample.id}><button onClick={()=>start({type:'example',...sample})}>
              <span className="scene-cover"><Illustration scene={exampleScene(sample.id)}/></span>
              <span className="example-copy">
                <strong>{sample.map.title}</strong>
                <span>{sample.description}</span>
                <b>Open map <ArrowUpRight size={17}/></b>
              </span>
            </button>
            <a href={discussionURL+'#room/'+sample.id} className="discuss-topic" aria-label={'Discuss '+sample.map.title}><MessagesSquare size={17}/>Discuss with others<ArrowUpRight size={16}/></a>
            </article>)}
          </div>
        </section>
        <div className="site-frame"><Questions start={start}/></div>
      </main>
      <footer className="site-frame">
        <Brand/>
        <small><LockKeyhole size={15}/>Saved in this browser</small>
        <a href="#editor">Open workspace <ArrowUpRight size={16}/></a>
      </footer>
    </div>
  </div>
}
