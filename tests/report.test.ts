import assert from 'node:assert/strict'
import test from 'node:test'
import { applyFlips } from '../src/analysis.ts'
import { demo } from '../src/demo.ts'
import { validateMap } from '../src/model.ts'
import { report } from '../src/report.ts'
import type { Scenario } from '../src/scenarios.ts'

const bodyText = (html: string) => html.split('<body>')[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()

test('a standalone reading copy includes statuses, active and blocked reasons, and local links', () => {
  const html = report(demo, [])
  const text = bodyText(html)
  assert.match(html, /^<!doctype html>/i)
  assert.match(html, /@media print/)
  assert.doesNotMatch(html, /<(?:script|link|img|iframe)\b|@import|url\(/i)
  assert.doesNotMatch(html, /Saved scenarios/)
  assert.match(text, /3 Supported .*0 Contested/)
  assert.match(text, /P4 An extra trip would exceed the budget. Undecided/)
  assert.match(text, /A1 · Support Schedule mismatch Active because P1 is accepted and P2 is accepted/)
  assert.match(text, /A5 · Objection Budget limit Blocked because P4 is undecided/)
  for (const [, id] of html.matchAll(/href="#([^"]+)"/g)) assert.ok(html.includes(`id="${id}"`))
})

test('a changed premise identifies the precise blocker and preserves independent support and objection', () => {
  const map = applyFlips(demo, [
    { id: 'labs', decision: 'rejected' }, { id: 'budget', decision: 'accepted' },
  ])
  const text = bodyText(report(map, []))
  assert.match(text, /1 Supported .*1 Contested .*0 Opposed .*1 Unsupported/)
  assert.match(text, /Blocked because P1 is rejected. P2 passes/)
  assert.match(text, /Access after labs Blocked because C1 is unsupported/)
  assert.match(text, /Rider demand Active because C2 is supported/)
  assert.match(text, /Budget limit Active because P4 is accepted/)
})

test('comparison rows use current connections and only describe differences from the current map', () => {
  const scenarios: Scenario[] = [
    { id: 'a', name: 'Earlier labs', decisions: { labs: 'rejected' } },
    { id: 'b', name: 'Higher cost', decisions: { budget: 'accepted' } },
    { id: 'c', name: 'Earlier draft', decisions: { removed: 'rejected' } },
  ]
  const original = structuredClone({ map: demo, scenarios })
  const html = report(demo, scenarios)
  const text = bodyText(html).split('Saved scenarios')[1]
  assert.match(text, /Earlier labs .*P1 accepted → rejected .*C1 supported → unsupported/)
  assert.match(text, /Higher cost .*P4 undecided → accepted .*C3 supported → contested/)
  assert.match(text, /Earlier draft .*No change .*No change/)
  assert.doesNotMatch(text, /P2|C2|removed/)
  assert.deepEqual({ map: demo, scenarios }, original)
  assert.equal(html, report(demo, scenarios))
})

test('titles, evidence, argument labels and scenario names are escaped while safe source links survive', () => {
  const map = structuredClone(demo)
  map.title = '</title><script>alert("test")</script>'
  map.statements[0].text = 'Tea & <coffee>'
  map.statements[0].note = 'Premise <img src=x>\nAnother line'
  map.statements[0].source = 'https://example.org/a?x=1&y=2'
  map.statements[4].note = 'Claim evidence'
  map.statements[4].source = 'http://example.org/b'
  map.arguments[0].label = 'One & <two>'
  map.arguments[0].note = 'Argument evidence'
  map.arguments[0].source = 'https://example.org/c?q="quoted"'
  const html = report(validateMap(map), [{ id: 's', name: '</th><script>bad</script>', decisions: {} }])
  assert.doesNotMatch(html, /<(?:script|img)\b/i)
  assert.match(html, /&lt;\/title&gt;&lt;script&gt;/)
  assert.match(html, /Tea &amp; &lt;coffee&gt;/)
  assert.match(html, /Premise &lt;img src=x&gt;\nAnother line/)
  assert.match(html, /Claim evidence/)
  assert.match(html, /One &amp; &lt;two&gt;/)
  assert.match(html, /Argument evidence/)
  assert.match(html, /&lt;\/th&gt;&lt;script&gt;bad/)
  assert.ok(html.includes('href="https://example.org/a?x=1&amp;y=2"'))
  assert.ok(html.includes('href="http://example.org/b"'))
  assert.ok(html.includes('href="https://example.org/c?q=%22quoted%22"'))
})

test('even a direct call with unvalidated sources cannot emit script or credential links', () => {
  const map = structuredClone(demo)
  map.statements[0].source = 'javascript:alert(1)'
  map.statements[1].source = 'https://user:secret@example.org/'
  map.arguments[0].source = 'not a URL'
  assert.doesNotMatch(report(map, []), /javascript:|user:secret|not a URL/i)
})

test('empty maps and isolated claims have readable fallback text', () => {
  const empty = { ...demo, statements: [], arguments: [] }
  assert.match(bodyText(report(empty, [])), /No premises in this map.*No claims in this map/)
  assert.match(bodyText(report({ ...demo, arguments: [] }, [])), /No arguments address this claim/)
})
