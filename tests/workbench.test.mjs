import test from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import { read, engine, catalog, sourceSvg } from '../scripts/common.mjs'
const g = vm.runInThisContext('(' + read('public/geometry.js') + ')()')
const object = (id, x, y, w = 20, h = 10, group) => ({
  id,
  x,
  y,
  w,
  h,
  group,
  kind: 'rect',
  rot: 0,
  opacity: 1,
})
test('Directional marquee respects groups, locks, hidden objects and modifiers', () => {
  const list = [
    object('a', 20, 10),
    { ...object('b', 50, 10), locked: true },
    { ...object('c', 30, 10), hidden: true },
    object('d', 80, 10, 20, 10, 'grp'),
    object('e', 120, 10, 20, 10, 'grp'),
  ]
  assert.deepEqual(g.marquee(list, [0, 0], [110, 50]), ['a'])
  assert.deepEqual(g.marquee(list, [88, 0], [75, 30], ['a']), ['a', 'd', 'e'])
  assert.deepEqual(g.marquee(list, [0, 0], [60, 30], ['a', 'd', 'e'], true), ['d', 'e'])
})
test('Rotated bounds, page alignment, even and fixed spacing preserve group offsets', () => {
  const v = [
    object('a', 5, 0, 20, 10, 'grp'),
    object('b', 30, 5, 20, 10, 'grp'),
    object('c', 60, 25),
    object('d', 150, 10),
  ]
  g.arrange(v, 'x', 'space')
  assert.equal(v[2].x, 90)
  g.arrange(v, 'x', 'gap', null, 10)
  assert.equal(v[2].x, 60)
  assert.equal(v[3].x, 90)
  g.arrange(v, 'y', 0.5, { x: 0, y: 0, w: 200, h: 100 })
  assert.equal(v[1].y - v[0].y, 5)
  assert.equal(v[3].y, 45)
  v[3].rot = 90
  assert.ok(Math.abs(g.bounds(v[3]).w - 10) < 1e-6)
  assert.equal(g.guide({ x: 0, w: 10 }, [{ x: 50, w: 10 }], 'x', 38, 4).diff, 2)
})
test('Rotation and resizing transform the selection as one object', () => {
  const originals = [object('a', 0, 0), object('b', 100, 0)],
    out = structuredClone(originals)
  g.transform(out, originals, g.box(originals), 2, 90, [60, 5])
  assert.equal(out[1].y - out[0].y, 200)
  assert.equal(out[1].w, 40)
  assert.equal(out[0].rot, 90)
})
test('Connectors follow both endpoints and survive project validation', () => {
  const a = object('a', 0, 0),
    b = object('b', 100, 0),
    edge = { ...engine.line(0, 0, 1, 1, 'arrow'), from: 'a', to: 'b', tip: 'bar', bend: 0.35 }
  const things = [a, b, edge]
  g.connect(things)
  assert.equal(edge.w, 70)
  b.x = 200
  g.connect(things)
  assert.ok(Math.abs(edge.w - 170) < 1e-8)
  const v = engine.validate({ name: 'Interaction', w: 500, h: 300, things })
  assert.equal(v.things[2].from, 'a')
  assert.equal(v.things[2].tip, 'bar')
  assert.equal(v.things[2].bend, 0.35)
  g.connect([a, edge])
  assert.equal(edge.from, undefined)
})
test('Additional library artwork is self-contained with matching credit metadata', () => {
  const additions = catalog.filter((o) => o.id.startsWith('lib'))
  assert.ok(additions.length >= 1000)
  const render = vm.runInNewContext(read('public/data.js') + ';' + read('public/render.js') + ';credit')
  for (const o of additions) {
    assert.ok(o.w > 0 && o.h > 0 && o.author && o.license)
    const svg = sourceSvg(o)
    assert.doesNotMatch(
      svg,
      /<script|<foreignObject|<iframe|\bon\w+\s*=|href\s*=\s*["'](?!#|data:image\/)|@import|<\!ENTITY/i,
    )
    assert.ok(render(o).includes(o.author))
  }
})
test('Membrane and DNA brushes round-trip and export as editable paths', () => {
  const render = vm.runInNewContext(read('public/art.js') + ';' + read('public/render.js') + ';exportSvg')
  const things = ['membrane', 'helix'].map((brush, i) => ({
    ...engine.line(20, 50 + i * 100, 300, 50 + i * 100),
    brush,
    bend: 0.1,
  }))
  const d = engine.validate({ name: 'Brushes', w: 400, h: 300, things })
  assert.equal(d.things[0].brush, 'membrane')
  const svg = render(d)
  assert.ok(svg.includes('<circle') && svg.includes('#279eaa'))
  assert.doesNotMatch(svg, /NaN|undefined/)
})
