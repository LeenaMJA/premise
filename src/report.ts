import { evaluate, isPassing, type Argument, type ArgumentMap, type Evidence, type Statement, type Status } from './model.ts'
import { applySnapshot, type Scenario } from './scenarios.ts'

const styles = `
:root{--ink:#23243b;--muted:#565970;--indigo:#4d46ac;--line:#dedfea}
*{box-sizing:border-box}
html{background:#f1f2f8;color:var(--ink);font:16px/1.5 system-ui,sans-serif}
body{margin:0;overflow-wrap:anywhere}
main{max-width:58rem;margin:2.5rem auto;padding:3rem 4rem;background:white;box-shadow:0 6px 32px #28204c0c}
.mast{display:flex;align-items:baseline;justify-content:space-between;gap:.5rem;border-bottom:2px solid var(--indigo);padding-bottom:.6rem;color:var(--indigo)}
.mast strong{font-size:1.25rem;letter-spacing:-.05em}
.mast span,.role,th{font-size:.7rem;letter-spacing:.1em;font-weight:680;text-transform:uppercase}
h1,h2,h3{font-family:"Iowan Old Style",Georgia,serif;font-weight:500;line-height:1.13;text-wrap:balance;margin:0}
h1{font-size:clamp(2rem,5vw,3.25rem);letter-spacing:-.035em;margin:1.6rem 0 .9rem}
h2{font-size:1.65rem;margin:2rem 0 .4rem;border-bottom:1px solid var(--indigo);padding-bottom:.4rem}
h3{font-size:1.38rem;letter-spacing:-.015em}
p{margin:.4rem 0;color:var(--muted);font-size:.9rem}
a{color:var(--indigo);text-underline-offset:.14em}
a:focus-visible{outline:2px solid var(--indigo)}
:target{background:#f5f4ff;scroll-margin-top:1.5rem}
.summary{display:grid;grid-template-columns:repeat(4,1fr);gap:1rem;background:#f4f3ff;padding:1rem;margin:1rem 0;border-radius:.4rem}
.summary strong{display:block;color:var(--indigo);font-size:1.65rem;line-height:1.2;font-weight:550}
.summary b{font-size:.9rem}
.summary span{display:block;font-size:.79rem;color:var(--muted)}
article{border-bottom:1px solid var(--line);padding:1.15rem 0}
.row{display:grid;grid-template-columns:2.35rem minmax(0,1fr) auto;gap:.1rem .65rem;align-items:baseline}
.ref{color:var(--indigo);font-variant-numeric:tabular-nums;font-size:.82rem;font-weight:700}
.premise{padding:.75rem 0}
.premise b{font-weight:550}
.status{font-weight:650;font-size:.83rem;letter-spacing:.01em;color:var(--muted)}
.supported,.accepted,.active{color:#09654e}
.opposed,.rejected,.objection{color:#a12f50}
.contested,.undecided{color:#925508}
.note,.source{grid-column:2/-1;font-size:.86rem;margin:.25rem 0 0}
.note{white-space:pre-wrap}
.source{font-size:.8rem}
.argument{margin:.78rem 0 0 3rem;border-left:2px solid #cbc8f6;padding-left:.85rem;font-size:.92rem}
.argument.against{border-color:#ebbfcc}
.role{color:var(--indigo);margin-right:.65rem}
.role.objection{color:#a12f50}
.argument p{margin:.12rem 0}
.reason a,td a{font-weight:600}
.empty{margin-left:3rem}
table{width:100%;border-collapse:collapse;table-layout:fixed;margin-top:1rem}
th,td{text-align:left;vertical-align:top;border-bottom:1px solid var(--line);padding:.55rem .5rem .55rem 0}
thead th{color:var(--muted)}
th:first-child{width:23%}
tbody th,td{font-size:.85rem;letter-spacing:0;text-transform:none}
.mobile{display:none}
@media screen and (max-width:950px){main{margin:0;padding:2rem 5vw}}
@media screen and (max-width:620px){
 html{font-size:15px}
 .summary{grid-template-columns:repeat(2,1fr)}
 .status{grid-column:2}
 .argument{margin-left:1rem}
 .role{display:block}
 table,tbody,tr,th,td,.mobile{display:block;width:100%}
 thead{display:none}
 th:first-child{width:100%}
 tbody th{font-size:1rem}
 tbody th,td{border:0;padding:.25rem 0}
 tr{border-bottom:1px solid var(--line);padding:.65rem 0}
}
@page{margin:14mm 15mm}
@media print{
 html{background:white;font-size:10pt;line-height:1.38}
 main{margin:0;padding:0;max-width:none;box-shadow:none}
 h1{font-size:2.2rem;margin:1rem 0 .5rem}
 h2{margin-top:1.2rem;font-size:1.4rem}
 .summary{border:1px solid var(--line);padding:.5rem .75rem;margin:.5rem 0}
 article{padding:.7rem 0}
 .premise{padding:.45rem 0}
 .argument{margin-top:.48rem}
 h1,h2,h3,.row:not(.premise),.mast{break-after:avoid}
 .summary,article,.argument,tr{break-inside:avoid}
 p{orphans:3;widows:3}
}
`

function escape(text: string) {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;').replaceAll("'", '&#39;')
}

function evidence({ note, source }: Evidence) {
  const body = note ? `<p class="note">${escape(note)}</p>` : ''
  if (!source) return body
  let url: URL
  try {
    url = new URL(source)
  } catch {
    return body
  }
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) return body
  const href = escape(url.href)
  return body + `<p class="source">Source · <a href="${href}" rel="noreferrer noopener">${href}</a></p>`
}

function join(items: string[]) {
  if (items.length <= 2) return items.join(' and ')
  return items.slice(0, -1).join(', ') + ', and ' + items.at(-1)
}

function statusTag(status: Status) {
  return `<span class="status ${escape(status)}">${escape(status[0].toUpperCase() + status.slice(1))}</span>`
}

/** A self-contained reading copy. P, C and A numbers match the editor, and
 * every scenario uses the same current argument structure as the main report. */
export function report(map: ArgumentMap, scenarios: Scenario[]): string {
  const { statuses, active } = evaluate(map)
  const premises = map.statements.filter(s => s.kind === 'premise')
  const claims = map.statements.filter(s => s.kind === 'claim')
  const refs = new Map<string, string>()
  premises.forEach((s, i) => refs.set(s.id, 'P' + (i + 1)))
  claims.forEach((s, i) => refs.set(s.id, 'C' + (i + 1)))
  map.arguments.forEach((a, i) => refs.set(a.id, 'A' + (i + 1)))
  function link(id: string) {
    return `<a href="#${refs.get(id)}">${refs.get(id)}</a>`
  }

  function argument(arg: Argument) {
    const passing = arg.inputs.filter(id => isPassing(statuses.get(id)!))
    const blocked = arg.inputs.filter(id => !isPassing(statuses.get(id)!))
    const explain = (id: string) => link(id) + ' is ' + escape(statuses.get(id)!)
    const reason = active.has(arg.id)
      ? `<b class="active">Active</b> because ${join(passing.map(explain))}.`
      : `<b>Blocked</b> because ${join(blocked.map(explain))}.` +
        (passing.length ? ` ${join(passing.map(link))} ${passing.length === 1 ? 'passes' : 'pass'}.` : '')
    const against = arg.kind === 'objection'
    return `<div class="argument${against ? ' against' : ''}">
      <span class="role${against ? ' objection' : ''}">${refs.get(arg.id)} · ${against ? 'Objection' : 'Support'}</span>
      <b>${escape(arg.label)}</b><p class="reason">${reason}</p>${evidence(arg)}</div>`
  }

  function statement(node: Statement) {
    const ref = refs.get(node.id)
    const text = escape(node.text)
    const status = statusTag(statuses.get(node.id)!)
    const number = `<span class="ref">${ref}</span>`
    if (node.kind === 'premise') {
      return `<article class="row premise" id="${ref}">${number}<b>${text}</b>${status}${evidence(node)}</article>`
    }
    const lines = map.arguments.filter(a => a.target === node.id)
    return `<article id="${ref}"><div class="row">${number}<h3>${text}</h3>${status}${evidence(node)}</div>
      ${lines.length ? lines.map(argument).join('') : '<p class="empty">No arguments address this claim.</p>'}</article>`
  }

  function scenarioRow(scenario: Scenario) {
    const next = evaluate(applySnapshot(map, scenario)).statuses
    function differences(nodes: Statement[]) {
      const changes = nodes.filter(n => statuses.get(n.id) !== next.get(n.id))
      if (!changes.length) return nodes.length ? 'No change' : 'None'
      return changes.map(({ id }) =>
        `<div>${link(id)} ${escape(statuses.get(id)!)} → ${escape(next.get(id)!)}</div>`).join('')
    }
    return `<tr><th scope="row">${escape(scenario.name)}</th>
      <td><b class="mobile">Premise decisions</b>${differences(premises)}</td>
      <td><b class="mobile">Claim statuses</b>${differences(claims)}</td></tr>`
  }

  const summary = [
    ['Supported', 'Support only'], ['Contested', 'Both sides'],
    ['Opposed', 'Objections only'], ['Unsupported', 'Neither side'],
  ].map(([label, meaning]) => {
    const count = claims.filter(c => statuses.get(c.id) === label.toLowerCase()).length
    return `<div><strong>${count}</strong><b>${label}</b><span>${meaning}</span></div>`
  }).join('')
  const title = escape(map.title)
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<title>${title} · Premise</title><style>${styles}</style></head>
<body><main><header>
<div class="mast"><strong>Premise</strong><span>Reasoning report</span></div>
<h1>${title}</h1>
<div class="summary">${summary}</div>
<p>Claim statuses reflect the active arguments on each side. Each argument needs every input to pass.
Only accepted premises and supported claims pass. Separate arguments work independently.
Rejecting a premise blocks its use without creating an objection.</p>
</header>
<section><h2>Premises</h2>${premises.map(statement).join('') || '<p>No premises in this map.</p>'}</section>
<section><h2>Claims</h2>${claims.map(statement).join('') || '<p>No claims in this map.</p>'}</section>
${scenarios.length ? `<section><h2>Saved scenarios</h2>
<p>Each row shows changes from the current map to the saved decisions. All scenarios use the current arguments.
Premises added since saving keep their current decisions.</p>
<table><thead><tr><th scope="col">Scenario</th><th scope="col">Premise decisions</th><th scope="col">Claim statuses</th></tr></thead>
<tbody>${scenarios.map(scenarioRow).join('')}</tbody></table></section>` : ''}
</main></body></html>`
}
