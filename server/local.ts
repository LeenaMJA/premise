import { readFileSync } from 'node:fs'
import { createServer, type IncomingMessage } from 'node:http'
import { DatabaseSync, type SQLInputValue } from 'node:sqlite'
import { pathToFileURL } from 'node:url'
import { api } from './api.ts'
import { directory } from './directory.ts'
import { repository } from './worker.ts'

type Database = Parameters<typeof repository>[0]

// Use the same ordered SQL files as the deployed D1 database, once per local file.
function migrate(db:DatabaseSync) {
  const dir = new URL('../drizzle/', import.meta.url)
  const journal:{entries:{idx:number,tag:string}[]} = JSON.parse(readFileSync(new URL('meta/_journal.json', dir), 'utf8'))
  const applied = Number(db.prepare('PRAGMA user_version').get()?.user_version)
  for (const migration of journal.entries.slice(applied)) {
    const sql = readFileSync(new URL(migration.tag + '.sql', dir), 'utf8')
    db.exec('BEGIN IMMEDIATE')
    try {
      db.exec(sql)
      db.exec('PRAGMA user_version = ' + (migration.idx + 1))
      db.exec('COMMIT')
    } catch (err) {
      db.exec('ROLLBACK')
      throw err
    }
  }
}

// Minimal D1 adapter. SQL and compare-and-set logic stay in the Worker repository.
export function localDatabase(db:DatabaseSync): Database {
  migrate(db)
  return {
    prepare(sql) {
      const statement = db.prepare(sql)
      let params:SQLInputValue[] = []
      return {
        bind(...values) {
          params = values as SQLInputValue[]
          return this
        },
        async first<T>() {
          return (statement.get(...params) as T | undefined) ?? null
        },
        run() {
          const changes = Number(statement.run(...params).changes)
          return Promise.resolve({ meta:{changes} })
        },
      }
    },
    batch(statements) {
      // run() executes synchronously before its resolved promise is returned.
      db.exec('BEGIN IMMEDIATE')
      try {
        const results = statements.map(s => s.run())
        db.exec('COMMIT')
        return Promise.all(results)
      } catch (err) {
        db.exec('ROLLBACK')
        throw err
      }
    },
  }
}

async function requestBody(req:IncomingMessage) {
  // Keep one byte past the API's limit so the API can return its normal 413.
  const buffer = Buffer.alloc(8193)
  let used = 0
  for await (const chunk of req.iterator({destroyOnReturn:false})) {
    used += chunk.copy(buffer, used)
    if (used === buffer.length) {
      req.resume()
      break
    }
  }
  return buffer.subarray(0, used)
}

export function createLocalServer(db:DatabaseSync, port:number, html:Buffer) {
  const database = localDatabase(db)
  const store = repository(database)
  return createServer(async (req, res) => {
    try {
      const host = req.headers.host
      if (host !== '127.0.0.1:' + port && host !== 'localhost:' + port) return res.writeHead(403).end()
      const path = req.url?.split('?',1)[0]
      if (path === '/' || path === '/index.html') {
        if (req.method !== 'GET' && req.method !== 'HEAD') return res.writeHead(405).end()
        res.writeHead(200, {
          'Content-Type':'text/html; charset=utf-8', 'Content-Length':html.length,
          'Cache-Control':'no-cache', 'Referrer-Policy':'no-referrer', 'X-Content-Type-Options':'nosniff',
        })
        return res.end(req.method === 'GET' ? html : undefined)
      }
      if (path !== '/api/room' && path !== '/api/debates') return res.writeHead(404).end()
      const headers = new Headers()
      for (const name of ['origin','content-type','x-room-key','x-room-revision','x-room-live']) {
        const value = req.headers[name]
        if (typeof value === 'string') headers.set(name,value)
      }
      const request = new Request('http://' + host + req.url, {
        method:req.method, headers, body:req.method === 'POST' ? await requestBody(req) : undefined,
      })
      const result = path === '/api/debates' ? await directory(request,database) : await api(request,store)
      res.writeHead(result.status, Object.fromEntries(result.headers))
      res.end(Buffer.from(await result.arrayBuffer()))
    } catch {
      res.writeHead(400).end()
    }
  })
}

if (import.meta.main ?? (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url)) {
  const port = process.env.PORT ?? '5198'
  if (!/^\d+$/.test(port) || +port < 1 || +port > 65535) throw new Error('Set PORT to a number from 1 through 65535.')
  const html = readFileSync(new URL('../dist/rooms.html', import.meta.url))
  const db = new DatabaseSync(new URL('../.rooms.sqlite', import.meta.url))
  const server = createLocalServer(db,+port,html)
  server.once('close', () => db.close())
  server.listen(+port, '127.0.0.1', () => console.log('Premise rooms at http://127.0.0.1:' + +port + '/'))
}
