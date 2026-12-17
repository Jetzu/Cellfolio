import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import vm from 'node:vm'
import { engine, read, catalog, root, sourceSvg } from '../scripts/common.mjs'
import { diskStore } from '../scripts/store.mjs'
import { service } from '../server/api.mjs'

test('A copy is independent and an archived figure is hidden from MCP until restored', async (t) => {
  const folder = mkdtempSync(root + '.test-')
  t.after(() => rmSync(folder, { recursive: true, force: true }))
  const api = service(engine, diskStore(folder), 'http://127.0.0.1:4173')
  const { id } = await api.save(engine.fromTemplate('car-t'), 'Studio')
  const copy = await api.manage(id, { action: 'duplicate', name: 'Copy' })
  assert.notEqual(copy.id, id)
  assert.equal(copy.parent, id)
  await api.manage(id, { action: 'rename', name: 'Original' })
  assert.equal((await api.read(copy.id)).doc.name, 'Copy')
  await assert.rejects(api.manage(id, { action: 'rename', name: '  ' }))
  await api.manage(id, { action: 'trash' })
  assert.deepEqual(
    (await api.execute('list_figures')).figures.map((x) => x.id),
    [copy.id],
  )
  await assert.rejects(api.execute('get_figure', { id }), /not found/)
  assert.equal((await api.list(undefined, true)).figures[0].id, id)
  await api.manage(id, { action: 'restore' })
  assert.equal((await api.read(id)).doc.name, 'Original')
  assert.equal((await api.list(undefined, true)).figures.length, 0)
})
const graphics = vm.runInNewContext(
  read('public/structure.js') +
    ';' +
    read('public/render.js') +
    ';({parseChains,proteinTrace,traceDrawing,brushCurve,credit})',
)
test('Backbone import ignores alternate coordinates, chain breaks and later models', () => {
  const atom = (i, x) =>
    'ATOM      2  CA  ALA A' +
    String(i).padStart(4) +
    '    ' +
    [x, 1, 2].map((n) => n.toFixed(3).padStart(8)).join('')
  const chains = graphics.parseChains(
    [atom(1, 1), atom(1, 2), atom(2, 4.8), atom(7, 25), 'ENDMDL', atom(8, 28.8)].join('\n'),
  )
  assert.equal(chains.get('A').length, 3)
  const trace = graphics.proteinTrace([...chains.values()], 15, 20, 'classic', 1)
  assert.equal(trace.segments.length, 1)
  assert.match(graphics.traceDrawing(trace), /<path/)
  const item = engine.item('image', 10, 10, 150, 150, {
    trace,
    src: 'data:image/png;base64,QQ==',
    iconName: 'Example',
  })
  const doc = { w: 500, h: 400, name: 'Protein', things: [item] }
  assert.equal(engine.validate(doc).things[0].trace.segments.length, 1)
  trace.segments[0][0] = 'url(invalid)'
  assert.throws(() => engine.validate(doc), /Invalid structure trace/)
})
test('Membranes and DNA retain independent curve handles, spacing and exact endpoints', () => {
  for (const brush of ['membrane', 'helix']) {
    const item = {
      ...engine.line(0, 0, 500, 0, 'line', '#445566', 4),
      brush,
      controls: [0.3, -0.4, 0.7, 0.4],
      spacing: 1.6,
    }
    const saved = engine.validate({ w: 550, h: 350, name: 'Brush', things: [item] }).things[0]
    assert.equal(saved.spacing, 1.6)
    const curve = graphics.brushCurve(saved)
    assert.equal(curve.sample(0)[0], 0)
    assert.equal(curve.sample(1)[0], 500)
    assert.ok(curve.sample(0.25)[1] < 0 && curve.sample(0.75)[1] > 0)
  }
})
test('Reactome entries include original illustration and attribution links', () => {
  const items = catalog.filter((o) => o.reactome)
  assert.ok(items.length >= 2569)
  for (const o of items) {
    assert.match(sourceSvg(o), /<svg/)
    assert.equal(o.license, 'cc-by-4.0')
    assert.ok(o.author && graphics.credit(o).includes(o.reactome + '.svg'))
  }
})
