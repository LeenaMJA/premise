import { readFileSync } from 'node:fs'
import { createServer as httpServer } from 'node:http'
import { pathToFileURL } from 'node:url'

const host = '127.0.0.1'

export function parsePort(raw = '5173') {
  if (!/^[0-9]+$/.test(raw) || Number(raw) < 1 || Number(raw) > 65535) {
    throw new Error('Set PORT to a number from 1 through 65535, or unset it to use 5173.')
  }
  return Number(raw)
}

// Read once at startup. Request paths never select a file on disk.
export function createServer(page = readFileSync(new URL('./dist/index.html', import.meta.url))) {
  return httpServer((request, response) => {
    function send(status, body) {
      response.writeHead(status, {
        'Content-Type': (status === 200 ? 'text/html' : 'text/plain') + '; charset=utf-8',
        'Content-Length': Buffer.byteLength(body),
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        'X-Premise-App': 'argument-map',
      })
      response.end(request.method === 'HEAD' ? undefined : body)
    }

    const path = request.url.split('?', 1)[0]
    if (path !== '/' && path !== '/index.html') return send(404, 'Not found.\n')
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      response.setHeader('Allow', 'GET, HEAD')
      return send(405, 'Method not allowed.\n')
    }
    send(200, page)
  })
}

function start() {
  const port = parsePort(process.env.PORT)
  const server = createServer()
  const url = `http://${host}:${port}/`
  server.once('error', error => {
    console.error(error.code === 'EADDRINUSE'
      ? `Port ${port} is already in use. Stop the other server or set PORT to another number. If Premise is already running, open ${url}`
      : `Could not start Premise at ${url} ${error.message}`)
    process.exitCode = 1
  })
  server.listen(port, host, () => console.log(`Premise at ${url}\nPress Ctrl+C to stop.`))
}

// Node 23 predates the import.meta.main backport in 22.18.
if (import.meta.main ?? (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url)) {
  try {
    start()
  } catch (error) {
    console.error(error.code === 'ENOENT'
      ? 'Missing dist/index.html. Run npm run build in the project folder, then start Premise again.'
      : error.message)
    process.exitCode = 1
  }
}
