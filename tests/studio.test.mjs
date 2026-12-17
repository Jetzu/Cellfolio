import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import vm from 'node:vm'
import { engine, read, catalog, root, sourceSvg, library } from '../scripts/common.mjs'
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

test('Each icon has one subject and keeps searchable publisher information', () => {
  const assets = engine.search('macrophage', 50)
  assert.ok(assets.some((o) => o.category === 'Cells'))
  const { categoryForSource } = engine
  for (const category of ['Cell_types', 'Cell_lines', 'Reactome · cell type'])
    assert.equal(categoryForSource(category), 'Cells')
  for (const item of library) {
    assert.ok(item.sourceCategory)
    assert.deepEqual(item.collections, [item.category])
    if (['Cell_types', 'Cell_lines', 'Reactome · cell type', 'Cells'].includes(item.sourceCategory))
      assert.equal(item.category, 'Cells')
    assert.doesNotMatch(item.category, /Reactome|Health ·|_/)
  }
  assert.equal(library.find((o) => o.name === 'T cell receptor').category, 'Proteins')
  assert.equal(library.find((o) => o.name === 'flow-cytometer-cell-sorter').category, 'Lab equipment')
  assert.equal(library.find((o) => o.name === 'megakaryocyte').category, 'Cells')
  assert.equal(new Set(library.map((o) => o.category)).size, 20)
})
test('Free and proportional handles anchor the opposite corner, including after rotation', () => {
  const g = vm.runInThisContext('(' + read('public/geometry.js') + ')()')
  const box = { x: 20, y: 10, w: 100, h: 50 }
  assert.deepEqual(g.resizedBox(box, 3, 80, 40, true), { x: 20, y: 10, w: 180, h: 90 })
  assert.deepEqual(g.resizedBox(box, 3, 80, 0, false), { x: 20, y: 10, w: 180, h: 50 })
  assert.deepEqual(g.resizedBox(box, 5, 20, 50, false), { x: 40, y: 10, w: 80, h: 50 })
  assert.deepEqual(g.resizedBox({ ...box, rot: 90 }, 6, 0, 20, false), { x: 10, y: 20, w: 120, h: 50 })
  const src = [
    { ...box, x: 40, w: 20 },
    { ...box, x: 100, w: 20 },
  ]
  const dest = structuredClone(src)
  g.stretch(dest, src, box, { ...box, w: 200 })
  assert.deepEqual(
    dest.map((o) => [o.x, o.y, o.w, o.h]),
    [
      [60, 10, 40, 50],
      [180, 10, 40, 50],
    ],
  )
})
test('Text retains hard and soft breaks and partial emphasis through save and SVG export', () => {
  const draw = vm.runInNewContext(read('public/render.js') + ';drawTextBox')
  const t = {
    ...engine.txt('CD4+\nT cells', 130, 70),
    runs: [
      [0, 3, 0],
      [3, 4, 9],
      [4, 12, 2],
    ],
    wraps: [7],
    family: 'Georgia',
    leading: 1.5,
  }
  const validate = (o) => engine.validate({ name: 'Text', w: 500, h: 400, things: [o] }).things[0]
  const saved = validate(t)
  const svg = draw(saved)
  assert.equal((svg.match(/<text /g) || []).length, 3)
  assert.match(svg, /baseline-shift="super"/)
  assert.match(svg, /font-family="Georgia/)
  assert.match(svg, /font-style="italic"/)
  const bad = validate({ ...t, family: 'bad" script', runs: [[0, 3, 'invalid']], wraps: [-1] })
  assert.ok(!bad.runs && !bad.wraps && !bad.family)
  assert.doesNotMatch(draw(validate({ ...t, text: '<script> & hello' })), /<script>/)
})
