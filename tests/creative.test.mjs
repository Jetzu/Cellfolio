import { test } from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import { engine, read, catalog, sourceSvg } from '../scripts/common.mjs'
import { service } from '../server/api.mjs'
const byId = Object.fromEntries(catalog.map((o) => [o.id, o]))
const graphics = vm.runInNewContext(
  [
    read('public/data.js'),
    read('public/art.js'),
    read('public/render.js'),
    read('public/crop.js'),
    '({exportSvg,strandGeometry,framedArtwork,cropResult,uncropped,art})',
  ].join('\n'),
  { byId, acts: {}, clone: structuredClone },
)
const validate = (...things) => engine.validate({ w: 800, h: 600, name: 'Example', things })
const strand = () =>
  engine.item('strand', 20, 60, 400, 200, {
    key: 'unit_bilayer',
    unit: 36,
    spacing: 1,
    points: [
      [0.1, 0.5],
      [0.5, 0.1],
      [0.9, 0.5],
      [0.5, 0.9],
    ],
    closed: true,
    offset: 20,
    flipY: true,
  })
test('Simple cells are individual drawings under Cells and clipped source frames are repaired', () => {
  const cells = catalog.filter((o) => o.simple)
  assert.equal(cells.length, 44)
  assert.ok(cells.every((o) => o.category === 'Cells' && graphics.art[o.id]))
  assert.equal(new Set(cells.map((o) => graphics.art[o.id])).size, cells.length)
  const lens = byId.b1017
  const svg = graphics.framedArtwork(sourceSvg(lens), lens.frame)
  assert.ok(svg.includes('viewBox="' + lens.frame.join(' ') + '"'))
  assert.ok(lens.frame[0] + lens.w > 80)
  assert.ok(catalog.filter((o) => o.frame).length >= 734)
})
test('Closed brushes keep their anchors and export a single reusable motif without a doubled seam', () => {
  const obj = strand(),
    d = validate(obj),
    g = graphics.strandGeometry(d.things[0])
  assert.equal(g.mids.length, 4)
  assert.ok(g.stamps.length > 50)
  assert.notEqual(g.stamps[0].x, g.stamps.at(-1).x)
  const svg = graphics.exportSvg(d)
  assert.equal(svg.match(/<use /g).length, g.stamps.length)
  assert.equal(svg.match(/<image /g).length, 1)
  assert.doesNotMatch(svg, /NaN|undefined|class="hit"/)
  assert.throws(
    () =>
      validate({
        ...obj,
        points: [
          [0, 1],
          [1, 1],
        ],
      }),
    /Invalid brush/,
  )
  assert.throws(() => validate({ ...obj, unit: 0 }), /Invalid brush/)
})
test('Cropping a rotated object can be undone after reloading the project', () => {
  const o = { ...engine.pic('flat_t', 325, 275, 200, 125, 37), skew: -15 }
  const mask = {
    x: 0.25,
    y: 0.13,
    w: 0.6,
    h: 0.5,
    shape: 'polygon',
    points: [
      [0, 0],
      [1, 0.5],
      [0.25, 1],
    ],
  }
  const d = validate({ ...o, ...graphics.cropResult(o, mask) })
  const restored = graphics.uncropped(d.things[0])
  for (const k of ['x', 'y', 'w', 'h', 'rot', 'skew']) assert.ok(Math.abs(o[k] - restored[k]) < 1e-8)
  assert.match(graphics.exportSvg(d), /<clipPath .*?<polygon points=/)
  assert.throws(() => validate({ ...o, crop: { ...mask, w: 1 } }), /Invalid crop/)
  assert.throws(
    () =>
      validate({
        ...o,
        crop: {
          ...mask,
          points: [
            [0, 1],
            ['bad', 1],
            [0, 0],
          ],
        },
      }),
    /Invalid crop polygon/,
  )
})
test('Traced icons stay vector in SVG. Invalid style data cannot become markup.', () => {
  const vector = {
    w: 50,
    h: 50,
    layers: [['#456789', 'M0 10L45 40L30 5Z']],
    ink: '#112233',
    outline: 2,
    boundary: 'M0 10L45 40L30 5Z',
  }
  const o = engine.item('image', 10, 10, 75, 75, { src: 'data:image/png;base64,QQ==', vector })
  const svg = graphics.exportSvg(validate(o))
  assert.match(svg, /fill="#456789"/)
  assert.doesNotMatch(svg, /data:image|<image/)
  assert.throws(
    () => validate({ ...o, vector: { ...vector, boundary: '<script>' } }),
    /Invalid icon contour/,
  )
  assert.throws(
    () => validate({ ...o, vector: { ...vector, layers: [['url(bad)', 'M1 1Z']] } }),
    /Invalid icon vector/,
  )
})
test('A connected assistant can create a brush and a masked icon', async () => {
  let saved
  const api = service(
    engine,
    {
      write: async ({ doc }) => {
        saved = doc
      },
    },
    '',
  )
  const { id, ...brush } = strand()
  await api.execute('create_figure', {
    name: 'Vesicle',
    objects: [
      brush,
      {
        kind: 'icon',
        key: 'tc',
        x: 10,
        y: 15,
        w: 70,
        h: 70,
        crop: { shape: 'oval', x: 0, y: 0, w: 1, h: 1 },
      },
    ],
  })
  assert.equal(saved.things[0].closed, true)
  assert.equal(saved.things[1].crop.shape, 'oval')
})
