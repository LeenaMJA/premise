import assert from 'node:assert/strict'
import { once } from 'node:events'
import { request } from 'node:http'
import { duplexPair } from 'node:stream'
import { text } from 'node:stream/consumers'
import test from 'node:test'
import { createServer, parsePort } from '../serve.mjs'

const page = '<!doctype html><title>Premise · Café</title>'
const server = createServer(Buffer.from(page))

// Run both Node HTTP parsers over paired streams. No build, open port or
// network access is needed to test request routing and response headers.
async function send(method, path) {
  const [client, socket] = duplexPair()
  server.emit('connection', socket)
  const req = request({ method, path, createConnection: () => client })
  const ready = once(req, 'response')
  req.end()
  const [res] = await ready
  return { status: res.statusCode, headers: res.headers, body: await text(res) }
}

test('both document URLs accept query strings and return the UTF-8 page without caching', async () => {
  for (const path of ['/', '/index.html', '/?q=/other', '/index.html?version=2']) {
    const { status, headers, body } = await send('GET', path)
    assert.equal(status, 200)
    assert.equal(body, page)
    assert.equal(headers['content-type'], 'text/html; charset=utf-8')
    assert.equal(Number(headers['content-length']), Buffer.byteLength(page))
    assert.equal(headers['cache-control'], 'no-store')
    assert.equal(headers['x-content-type-options'], 'nosniff')
    assert.equal(headers['x-premise-app'], 'argument-map')
  }
})

test('HEAD gives the same status and body metadata as GET with no body', async () => {
  for (const path of ['/', '/index.html?open=1', '/missing']) {
    const get = await send('GET', path)
    const head = await send('HEAD', path)
    assert.equal(head.status, get.status)
    assert.equal(head.body, '')
    assert.equal(head.headers['content-type'], get.headers['content-type'])
    assert.equal(head.headers['content-length'], get.headers['content-length'])
  }
})

test('unrecognized paths cannot select other files', async () => {
  for (const path of ['/serve.mjs', '/dist/index.html', '/index.html/', '/other?/', '/x/../index.html']) {
    const { status, headers, body } = await send('GET', path)
    assert.equal(status, 404)
    assert.equal(headers['cache-control'], 'no-store')
    assert.equal(headers['content-type'], 'text/plain; charset=utf-8')
    assert.doesNotMatch(body, /<html|doctype/i)
  }
})

test('unsupported methods return 405 with the permitted methods', async () => {
  for (const method of ['POST', 'PUT', 'DELETE', 'OPTIONS']) {
    const { status, headers } = await send(method, '/')
    assert.equal(status, 405)
    assert.equal(headers.allow, 'GET, HEAD')
    assert.equal(headers['cache-control'], 'no-store')
  }
})

test('the CLI uses a stable port and rejects invalid overrides', () => {
  assert.equal(parsePort(), 5173)
  assert.equal(parsePort('8080'), 8080)
  assert.equal(parsePort('65535'), 65535)
  for (const bad of ['', '0', '-1', '65536', '8.1', '8e3', 'http', ' /tmp/server']) {
    assert.throws(() => parsePort(bad), /PORT/)
  }
})
