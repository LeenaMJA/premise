import { featuredRooms, publicTopics, type Command, type Move, type Post, type PublicTopic, type Room } from '../src/forum.ts'

// A room is changed in one atomic write. A write with expected=0 must only
// insert. Otherwise update where revision=expected and advance it by one.
export interface RoomStore {
  read(id: string): Promise<{ revision: number, body: string } | null>
  write(id: string, expected: number, body: string): Promise<boolean>
}

export class RoomError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.name = 'RoomError'
    this.status = status
  }
}

// The actor is a server-side credential digest. Only random, room-specific
// author IDs are public. Ignore the client when determining authorship.
type Member = { actor: string, author: string, name: string, stance: number, joinedRevision?: number }
// Keep the submitted source ID private on the post to distinguish retries from
// ID collisions even after the corresponding move has left the history.
type Contribution = Omit<Post, 'name' | 'mine' | 'starter'> & { reports: string[], inspiredBy?: string }
type State = {
  prompt: string
  owner: string | null
  // Only explicit public creation sets these. Old link-only rooms stay unlisted.
  publicSince?: number
  topic?: string
  roomReports?: string[]
  locked: boolean
  members: Member[]
  examples: Post[]
  posts: Contribution[]
  moves?: Move[]
}
type Edit = Exclude<Command, { action: 'read' } | { action: 'create' }>

const idPattern = /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
const postLimit = 180
const memberLimit = 400
const moveLimit = 40
const cooldown = 2000
const roomReportLimit = 3

function check(value: unknown, message: string, status = 400): asserts value {
  if (!value) throw new RoomError(status, message)
}

function fields(command: Command, ...keys: string[]) {
  check(Object.keys(command).every(key => key === 'action' || keys.includes(key)), 'Unexpected field in this request.')
}

function text(value: string, label: string, limit: number, min = 1, multiline = false) {
  check(typeof value === 'string', `Enter ${label}.`)
  const result = value.trim()
  check(result.length >= min && result.length <= limit && /[^\s\p{Cf}]/u.test(result),
    `Enter ${label} between ${min} and ${limit} characters long.`)
  const line = multiline ? result.replace(/[\t\r\n\p{Zl}\p{Zp}]/gu, '') : result
  check(!/[\p{Cc}\p{Cs}\p{Zl}\p{Zp}\p{Bidi_Control}]/u.test(line), 'Remove invisible control characters and try again.')
  return result
}

function checkId(value: string) {
  check(typeof value === 'string' && idPattern.test(value), 'This link has an invalid ID.')
}

function publicTopic(value: unknown): value is PublicTopic {
  return publicTopics.some(topic => value === topic)
}

// Reconstruct inputs from the narrow public contract before any storage calls.
function validate(command: Command): Command {
  check(command && typeof command === 'object' && !Array.isArray(command), 'Send a discussion request.')
  if (command.action === 'create') {
    fields(command, 'prompt', 'visibility', 'topic')
    const prompt = text(command.prompt, 'a question', 180, 8)
    const visibility = Object.hasOwn(command, 'visibility') ? command.visibility : 'unlisted'
    check(visibility === 'public' || visibility === 'unlisted', 'Choose public or unlisted.')
    if (visibility === 'public') {
      check(publicTopic(command.topic), 'Choose a topic for this public debate.')
      return { action:'create', prompt, visibility, topic:command.topic }
    }
    check(!Object.hasOwn(command, 'topic'), 'Only public debates have a directory topic.')
    return { action:'create', prompt, visibility }
  }
  checkId(command.id)
  switch (command.action) {
    case 'reportRoom':
    case 'read':
      fields(command, 'id')
      return command
    case 'lock':
      fields(command, 'id', 'locked')
      check(typeof command.locked === 'boolean', 'Choose whether to close or reopen the room.')
      return command
    case 'remove':
    case 'report':
      fields(command, 'id', 'postId')
      checkId(command.postId)
      return command
    case 'stance':
    case 'post': {
      const name = text(command.name, 'a display name', 24)
      check(Number.isInteger(command.stance) && command.stance >= -2 && command.stance <= 2, 'Choose a position on the spectrum.')
      if (command.inspiredBy !== undefined) checkId(command.inspiredBy)
      if (command.action === 'stance') {
        fields(command, 'id', 'name', 'stance', 'inspiredBy')
        return { ...command, name }
      }
      fields(command, 'id', 'name', 'stance', 'postId', 'kind', 'text', 'parents', 'inspiredBy')
      const { kind, postId, parents } = command
      check(typeof postId === 'string' && uuidPattern.test(postId), 'This point needs a new ID. Try posting again.')
      check(['point','agree','challenge','question','bridge'].includes(kind), 'Choose a connection type.')
      const required = kind === 'point' ? 0 : kind === 'bridge' ? 2 : 1
      check(Array.isArray(parents) && parents.length === required && new Set(parents).size === required,
        required === 2 ? 'Choose two different points to connect.' :
          required ? 'Choose one point to reply to.' : 'Start a new point without a reply target.')
      for (const id of parents) checkId(id)
      return { ...command, name, text:text(command.text, 'a point', 600, 1, true), parents:[...parents] }
    }
    default: throw new RoomError(400, 'Unknown discussion action.')
  }
}

function initial(id: string): State {
  const featured = featuredRooms.find(item => item.id === id)
  check(featured, 'Room not found. Check the invitation link.', 404)
  // Pin examples on the first contribution so later edits to the homepage
  // never orphan an existing reply.
  return { prompt:featured.prompt, owner:null, locked:false, members:[], examples:featured.posts, posts:[] }
}

// The original public debate pinned seven of the twelve points. Felix's
// response used to refer to his own earlier point, before Leah's reply was
// included. Only expand that precise edition, keeping all existing point IDs.
const appeals = featuredRooms.find(room => room.id === 'appeals')!
const originalOpening = ['a','d1','b1','e','c','b','d'].map(id => {
  const point = appeals.posts.find(p => p.id === id)!
  return id === 'b' ? {...point, kind:'challenge' as const, parents:['b1']} : point
})

function matchesStarter(point: Post, expected: Post) {
  const keys = Object.keys(expected) as (keyof Post)[]
  return Object.keys(point).length === keys.length && keys.every(key =>
    key === 'parents' ? JSON.stringify(point.parents) === JSON.stringify(expected.parents) : point[key] === expected[key])
}

function restore(id: string, body: string): State {
  const state: State = JSON.parse(body)
  if (id === appeals.id && state.owner === null && state.prompt === appeals.prompt &&
    state.examples.length === originalOpening.length && state.examples.every((p,i) => matchesStarter(p,originalOpening[i])) &&
    !state.posts.some(p => appeals.posts.some(s => s.id === p.id))) {
    // Like a fresh room, reads never write. The next accepted edit persists it.
    state.examples = appeals.posts
  }
  return state
}

function visible(post: Contribution, actor: string): boolean {
  return !post.removed && !post.reports.includes(actor)
}

function communityRoom(id: string, state: State): state is State & {publicSince:number, topic:PublicTopic} {
  return /^[0-9a-f]{32}$/.test(id) && typeof state?.owner === 'string' && !!state.owner &&
    Number.isSafeInteger(state.publicSince) && state.publicSince! >= 0 && publicTopic(state.topic)
}

function listed(state: State) {
  return state.locked === false && (state.roomReports === undefined ||
    Array.isArray(state.roomReports) && state.roomReports.length < roomReportLimit)
}

// Only project the fields needed for discovery. The caller also uses this
// during lock, removal and moderation writes to withdraw outdated listings.
export function directoryEntry(id: string, body: string) {
  let state: State
  try { state = JSON.parse(body) } catch { return null }
  if (!communityRoom(id,state) || !listed(state) || typeof state.prompt !== 'string' ||
    !Array.isArray(state.members) || !Array.isArray(state.posts)) return null
  return {
    published:state.publicSince, topic:state.topic, prompt:state.prompt,
    participants:state.members.length, points:state.posts.filter(p => p?.removed === false).length,
  }
}

function present(id: string, revision: number, state: State, actor: string): Room {
  const members = state.members.map(m => ({
    author:m.author, name:m.name, stance:m.stance, mine:m.actor === actor,
    ...(m.joinedRevision === undefined ? {} : {joinedRevision:m.joinedRevision}),
  }))
  const authors = new Map(members.map(m => [m.author, m]))
  const posts = state.posts.map((p): Post => {
    const author = authors.get(p.author)!
    const structure = { id:p.id, kind:p.kind, parents:p.parents, starter:false }
    if (!visible(p, actor)) {
      // A timestamp or revision could link this placeholder to the author of a move.
      return { ...structure, created:0, removed:true, name:'', author:'', text:'', stance:0, mine:false }
    }
    return {
      ...structure, created:p.created, removed:false, text:p.text, stance:p.stance, name:author.name,
      author:p.author, mine:author.mine,
      ...(p.revision === undefined ? {} : {revision:p.revision}),
    }
  })
  const points = [...state.examples, ...posts]
  const visibleIds = new Set(points.filter(p => !p.removed).map(p => p.id))
  const moves = (state.moves ?? []).map(({inspiredBy, ...move}) =>
    inspiredBy && visibleIds.has(inspiredBy) ? {...move, inspiredBy} : move)
  const featured = featuredRooms.find(item => item.id === id)
  const community = communityRoom(id,state)
  return {
    id, revision, prompt:state.prompt, host:actor === state.owner, locked:state.locked, members,
    visibility:featured || community ? 'public' : 'unlisted',
    listed:!!featured || (community && listed(state)),
    ...(featured || community ? {topic:featured?.topic ?? state.topic} : {}),
    ...(community && state.roomReports?.includes(actor) ? {reported:true} : {}),
    posts:points, moves,
  }
}

// Returns false for no-ops, including retries of already accepted requests.
function change(state: State, actor: string, command: Edit, now: number, nextRevision: number): boolean {
  const host = actor === state.owner
  if (command.action === 'reportRoom') {
    check(communityRoom(command.id,state), 'Only public debates created by participants can be reported.', 403)
    check(!host, 'You can close your own debate instead.', 403)
    const reports = state.roomReports ??= []
    if (reports.includes(actor) || reports.length >= roomReportLimit) return false
    reports.push(actor)
    return true
  }
  if (command.action === 'lock') {
    check(host, 'Only the room host can close or reopen this discussion.', 403)
    if (state.locked === command.locked) return false
    state.locked = command.locked
    return true
  }
  const member = state.members.find(m => m.actor === actor)
  if (command.action !== 'post' && command.action !== 'stance') {
    const post = state.posts.find(p => p.id === command.postId)
    check(post, 'This point is unavailable.', 404)
    const own = post.author === member?.author
    if (command.action === 'remove') {
      check(own || host, 'Only the author or host can remove this point.', 403)
      if (post.removed) return false
    } else {
      check(!own, 'You can remove your own point instead.')
      if (!visible(post, actor)) return false
      post.reports.push(actor)
      if (post.reports.length < 3) return true
    }
    // Erase the words, keep the edges. Replies always have a parent node.
    post.removed = true
    post.reports = []
    post.text = ''
    return true
  }
  const { name, stance, inspiredBy } = command
  if (command.action === 'post') {
    const same = state.posts.find(p => p.id === command.postId)
    if (same) {
      check(same.author === member?.author && same.text === command.text && same.kind === command.kind &&
        same.stance === stance && same.inspiredBy === inspiredBy && same.parents.every((id, i) => command.parents[i] === id),
        'That point ID is already in use. Start a new point.', 409)
      return false
    }
  }
  check(!state.locked, 'The host has closed this discussion. You can still read it.', 423)
  // A reply or bridge alone never confers credit. Recheck the selected source
  // on every attempted write so a competing removal cannot create a link.
  if (inspiredBy !== undefined) {
    check(member && member.stance !== stance, 'Choose a different position to credit a point.', 409)
    const source = state.examples.find(p => p.id === inspiredBy && !p.removed)
      ?? state.posts.find(p => p.id === inspiredBy && visible(p, actor))
    check(source, 'That point is no longer available. Choose another or clear the credit.', 409)
    check(source.author !== member.author, 'Choose a point by someone else.')
  }
  if (command.action === 'post') {
    check(state.posts.length < postLimit, `This room has reached ${postLimit} points. Start a new discussion.`, 409)
    check(!state.examples.some(e => e.id === command.postId), 'This ID is already in use.', 409)
    for (const parent of command.parents) {
      check(state.examples.some(e => e.id === parent) || state.posts.some(p => p.id === parent && visible(p, actor)),
        'A point you selected is no longer available. Choose another point.', 409)
    }
    const previous = member && state.posts.findLast(p => p.author === member.author)
    check(!previous || now - previous.created >= cooldown, 'Wait two seconds between posts and try again.', 429)
  }
  if (!member) check(state.members.length < memberLimit, `This discussion has reached ${memberLimit} participants.`, 409)
  if (command.action === 'stance' && member?.name === name && member.stance === stance) return false
  const participant = member ?? { actor, author:crypto.randomUUID(), name, stance, joinedRevision:nextRevision }
  if (!member) state.members.push(participant)
  else if (member.stance !== stance) {
    // The new stance and transition commit together. A failed write discards both.
    const move = {author:member.author, from:member.stance, to:stance, created:now, revision:nextRevision, inspiredBy}
    state.moves = [...(state.moves ?? []), move].slice(-moveLimit)
  }
  participant.name = name
  participant.stance = stance
  if (command.action === 'post') {
    const { postId, kind, parents, text } = command
    state.posts.push({
      id:postId, author:participant.author, text, parents, kind, stance, created:now, revision:nextRevision,
      reports:[], removed:false, inspiredBy,
    })
  }
  return true
}

function newId() {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('')
}

export async function execute(store: RoomStore, actor: string, raw: Command, now = Date.now()): Promise<Room> {
  const command = validate(raw)
  check(typeof actor === 'string' && (actor.length || command.action === 'read'), 'Refresh to join this room.', 401)
  for (let attempt = 0; attempt < 8; attempt++) {
    if (command.action === 'create') {
      const id = newId()
      const room: State = { prompt:command.prompt, owner:actor, locked:false, members:[], examples:[], posts:[] }
      if (command.visibility === 'public') {
        room.publicSince = now
        room.topic = command.topic
      }
      if (await store.write(id, 0, JSON.stringify(room))) return present(id, 1, room, actor)
      continue
    }
    const { id } = command
    const row = await store.read(id)
    const room = row ? restore(id,row.body) : initial(id)
    const revision = row?.revision ?? 0
    if (command.action === 'read' || !change(room, actor, command, now, revision + 1)) return present(id, revision, room, actor)
    if (await store.write(id, revision, JSON.stringify(room))) return present(id, revision + 1, room, actor)
    // Another writer got here first. Re-read and check every precondition,
    // including ownership, the lock and target visibility, against that state.
  }
  throw new RoomError(409, 'The discussion changed while saving. Please try again.')
}
