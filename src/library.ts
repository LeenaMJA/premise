import { MAX_IMPORT_BYTES, validateMap, parseMap, type ArgumentMap, type Decision } from './model.ts'
import { demo } from './demo.ts'
import { appeals } from './appeals.ts'
import { examples } from './examples.ts'
import type { Scenario } from './scenarios.ts'

export const LIBRARY_KEY = 'premise.library.v2'
export const LEGACY_KEY = 'premise.map.v1'
export type Project = { id: string, map: ArgumentMap, scenarios: Scenario[] }
export type Library = { current: string, projects: Project[] }

export function project(map: ArgumentMap, scenarios: Scenario[] = []): Project {
  return { id: crypto.randomUUID(), map, scenarios }
}

function asRecord(value: unknown): Record<string,unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Expected an object.')
  return value as Record<string,unknown>
}
const validKey = (id: unknown): id is string => typeof id === 'string' && /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/.test(id)
function unpack(value:unknown) {
  const raw = asRecord(value)
  const map = validateMap(raw.map)
  const ids = new Set<string>()
  if (!Array.isArray(raw.scenarios) || raw.scenarios.length > 50) throw new Error('Expected up to 50 saved scenarios.')
  const scenarios:Scenario[] = raw.scenarios.map(value => {
    const {id,name,decisions} = asRecord(value)
    if (!validKey(id) || ids.has(id)) throw new Error('Invalid or duplicate scenario ID.')
    ids.add(id)
    if (typeof name !== 'string' || !name.trim() || name.length > 80) throw new Error('Invalid scenario name.')
    const entries = Object.entries(asRecord(decisions))
    if (entries.length > 150 || entries.some(([key,d]) => !validKey(key) ||
      (d !== 'accepted' && d !== 'rejected' && d !== 'undecided'))) throw new Error('Invalid scenario decisions.')
    // References to since-deleted premises are inert and can be recovered on undo.
    return { id, name, decisions: Object.fromEntries(entries) as Record<string, Decision> }
  })
  return { map, scenarios }
}

export function portable(p:Project) {
  return { version: 2, map: p.map, scenarios: p.scenarios }
}
export async function readProjectFile(file: Pick<File, 'size' | 'text'>): Promise<Project> {
  if (file.size > MAX_IMPORT_BYTES) throw new Error('Choose a JSON file of 16 MiB or less.')
  return importProject(await file.text())
}

export function importProject(raw:string): Project {
  if (new TextEncoder().encode(raw).length > MAX_IMPORT_BYTES) throw new Error('Choose a JSON file of 16 MiB or less.')
  let data
  try { data = JSON.parse(raw) } catch { throw new Error('Invalid JSON. Choose a map or project file.') }
  if (data?.version === 2 && 'map' in data) {
    if (Object.keys(data).some(k => !['version','map','scenarios'].includes(k))) throw new Error('Unexpected project field.')
    const {map,scenarios} = unpack(data)
    return project(map,scenarios)
  }
  return project(validateMap(data))
}

export function readLibrary(storage:Pick<Storage,'getItem'>):Library {
  const saved = storage.getItem(LIBRARY_KEY)
  if (saved !== null) {
    const raw = asRecord(JSON.parse(saved))
    const seen = new Set<string>()
    if (!Array.isArray(raw.projects)) throw new Error('Invalid library.')
    const projects = raw.projects.map(value => {
      const {id} = asRecord(value)
      if (!validKey(id) || seen.has(id)) throw new Error('Invalid map ID.')
      seen.add(id)
      return { id, ...unpack(value) }
    })
    if (!validKey(raw.current) || !seen.has(raw.current)) throw new Error('Missing current map.')
    return { current:raw.current, projects }
  }
  const legacy = storage.getItem(LEGACY_KEY)
  const map = legacy === null ? appeals.map : parseMap(legacy)
  const isDemo = demo.statements.every(s => map.statements.some(n => n.id === s.id && n.kind === s.kind))
  const first = project(map, legacy === null ? appeals.scenarios : isDemo ? examples[0].scenarios : [])
  return { current:first.id, projects:[first] }
}

export function loadLibrary() {
  try {
    const raw = localStorage.getItem(LIBRARY_KEY)
    return { library: readLibrary(localStorage), raw, warning:'' }
  } catch {
    const first = project(appeals.map, appeals.scenarios)
    return { raw:null, library:{ current:first.id, projects:[first] },
      warning:'Local storage is unavailable or unreadable. Your original data was left intact. Export a project file to save changes in this session.' }
  }
}


// Refuse a stale full-library write, including one after another tab deleted a map.
export function writeLibrary(storage:Pick<Storage,'getItem'|'setItem'>, expected:string|null, next:Library) {
  if (storage.getItem(LIBRARY_KEY) !== expected) return null
  const serialized=JSON.stringify(next)
  storage.setItem(LIBRARY_KEY,serialized)
  return serialized
}
