import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { engine, library, root } from '../scripts/common.mjs'
import { diskStore } from '../scripts/store.mjs'
import { service, bucketStore, handle } from '../server/api.mjs'

const base = 'https://cellfolio.example'
const steps = [
  { icon: 'tc', label: 'T cell' },
  { icon: 'b357', label: 'B cell' },
]
const sample = { name: 'Lymphocytes', steps, layout: 'comparison' }
const makeFolder = (t) => {
  const dir = mkdtempSync(root + '.test-')
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  return dir
}
test('artwork, aliases and starter templates resolve', () => {
  assert.equal(new Set(library.map((x) => x.id)).size, library.length)
  assert.ok(library.length >= 1900)
  assert.equal(engine.search('B cell')[0].id, 'b357')
  assert.equal(engine.search('T cell')[0].id, 'tc')
  assert.equal(engine.templates.length, 9)
  for (const entry of engine.templates) {
    const d = engine.validate(engine.fromTemplate(entry.id))
    assert.ok(d.things.length > 1)
    assert.equal(d.name, entry.name)
  }
})
test('all layouts support 2 through 8 items, stay in bounds and preserve valid object IDs', () => {
  for (const layout of ['cycle', 'pathway', 'comparison', 'grid']) {
    for (let n = 2; n <= 8; n++) {
      const d = engine.compose({
        ...sample,
        layout,
        steps: Array.from({ length: n }, (_, i) => steps[i % 2]),
      })
      assert.equal(d.things.filter((x) => x.kind === 'icon').length, n)
      assert.equal(
        d.things.filter((x) => x.kind === 'arrow').length,
        layout === 'cycle' ? n : layout === 'pathway' ? n - 1 : 0,
      )
      for (const o of d.things) assert.ok(o.x >= 0 && o.y >= 0 && o.x + o.w <= d.w && o.y + o.h <= d.h)
      assert.deepEqual(
        engine.validate(d).things.map((o) => o.id),
        d.things.map((o) => o.id),
      )
    }
  }
})
test('malformed figures, unsafe image sources, duplicate IDs and invalid fields fail safely', async (t) => {
  const api = service(engine, diskStore(makeFolder(t)), base)
  await assert.rejects(api.execute('create_figure', { ...sample, unknown: true }))
  await assert.rejects(api.execute('create_figure', { ...sample, template: 'car-t' }))
  await assert.rejects(
    api.execute('create_figure', { ...sample, steps: [...steps, { icon: 'missing', label: 'missing' }] }),
  )
  const doc = engine.compose(sample)
  doc.things.push({ ...doc.things[0] })
  assert.throws(() => engine.validate(doc), /Duplicate/)
  doc.things = [{ kind: 'image', src: 'https://example.org', x: 0, y: 0, w: 1, h: 1 }]
  assert.throws(() => engine.validate(doc), /Invalid image/)
  await assert.rejects(api.read('../../not-a-project'))
  assert.equal((await api.execute('list_figures')).figures.length, 0)
})
test('MCP edits an independent copy. The original, prior object IDs and image privacy survive.', async (t) => {
  const store = diskStore(makeFolder(t))
  const api = service(engine, store, base)
  const first = await api.execute('create_figure', sample)
  const { objects } = await api.execute('get_figure', { id: first.id })
  const next = await api.execute('revise_figure', {
    id: first.id,
    name: 'Updated',
    changes: [{ id: objects[0].id, text: 'New title' }],
    omit: [objects[1].id],
    add: [{ kind: 'arrow', x: 85, y: 91, w: 79, h: 2, dashed: true }],
  })
  assert.equal(next.parent, first.id)
  assert.equal((await api.read(first.id)).doc.things[0].text, sample.name)
  const doc = (await api.read(next.id)).doc
  assert.equal(doc.things[0].text, 'New title')
  assert.equal(doc.things[0].id, objects[0].id)
  assert.equal(doc.things.at(-1).dashed, true)
  assert(!doc.things.some((o) => o.id === objects[1].id))
  doc.things.push({ kind: 'image', x: 1, y: 1, w: 11, h: 11, src: 'data:image/png;base64,QQ==' })
  const saved = await api.save(doc, 'Studio')
  assert.equal((await api.execute('get_figure', { id: saved.id })).objects.at(-1).src, undefined)
  assert.equal((await api.execute('list_figures')).figures.length, 3)
})
function memoryBucket() {
  const data = new Map()
  return {
    async put(key, value, meta) {
      data.set(key, { ...meta, json: async () => JSON.parse(value) })
    },
    async get(key) {
      return data.get(key)
    },
    async list({ prefix }) {
      return { objects: [...data].filter(([key]) => key.startsWith(prefix)).map(([, v]) => v) }
    },
  }
}
test('Site MCP discovery, tool calls, namespace isolation and Studio API', async () => {
  const bucket = memoryBucket()
  const a = bucketStore(bucket, 'alice'),
    b = bucketStore(bucket, 'bob')
  const call = (store, path, body, origin = base) =>
    handle(
      new Request(
        base + path,
        body
          ? {
              method: 'POST',
              headers: { origin, 'content-type': 'application/json' },
              body: JSON.stringify(body),
            }
          : {},
      ),
      engine,
      store,
    )
  const rpc = (store, method, params) => call(store, '/mcp', { jsonrpc: '2.0', id: 1, method, params })
  assert.equal(
    (await (await rpc(null, 'server/discover')).json()).result.supportedVersions[0],
    '2026-07-28',
  )
  assert.equal((await (await rpc(null, 'tools/list')).json()).result.tools.length, 6)
  const params = { name: 'create_figure', arguments: { name: 'Example', template: 'car-t' } }
  assert.equal((await rpc(null, 'tools/call', params)).status, 401)
  const entry = JSON.parse((await (await rpc(a, 'tools/call', params)).json()).result.content[0].text)
  assert.equal(entry.url, base + '/#figure=' + entry.id)
  const path = '/api/figures/' + entry.id
  assert.equal((await call(a, path)).status, 200)
  assert.equal((await call(b, path)).status, 400)
  assert.equal((await (await call(b, '/api/figures')).json()).figures.length, 0)
  assert.equal(
    (await call(a, '/api/figures', engine.compose(sample), 'https://other.example')).status,
    403,
  )
  assert.equal((await call(a, '/api/figures', engine.compose(sample))).status, 201)
  assert.equal((await a.list()).figures.length, 2)
})
test('real stdio server speaks newline JSON-RPC and writes to the editor project store', async (t) => {
  const dir = makeFolder(t)
  const messages = [
    ['initialize', { protocolVersion: '2025-11-25' }],
    ['notifications/initialized'],
    ['tools/list'],
    ['tools/call', { name: 'create_figure', arguments: sample }],
    ['tools/call', { name: 'list_figures', arguments: {} }],
  ]
  const input =
    messages
      .map(([method, params], i) =>
        JSON.stringify({ jsonrpc: '2.0', method, params, id: i === 1 ? undefined : i }),
      )
      .join('\n') + '\n'
  const output = execFileSync(process.execPath, [root + 'scripts/stdio.mjs'], {
    input,
    encoding: 'utf8',
    env: { ...process.env, CELLFOLIO_DIR: dir },
  })
  const responses = output.trim().split('\n').map(JSON.parse)
  assert.equal(responses.length, 4)
  assert.equal(responses[0].result.protocolVersion, '2025-11-25')
  const meta = JSON.parse(responses[2].result.content[0].text)
  assert.equal(JSON.parse(responses[3].result.content[0].text).figures[0].id, meta.id)
  assert.equal((await diskStore(dir).read(meta.id)).doc.name, sample.name)
})
