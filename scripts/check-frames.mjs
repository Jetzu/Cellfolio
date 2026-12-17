// Audit a source SVG by rendering beyond its declared viewport. Keep the
// original pack intact. Store a corrected viewBox only for visible overflow,
// missing dimensions or artwork occupying less than half of both axes.
import { catalog, read, root, sourceSvg } from './common.mjs'
import { Resvg } from '@resvg/resvg-js'
import { writeFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
const { bio, authors } = runInNewContext(read('public/data.js') + ';({bio,authors})')
const index = new Map(bio.map((o) => [o.id, o]))
function frame(s, box) {
  return s.replace(
    /<svg\b[^>]*>/,
    (m) =>
      m.replace(/\s(?:viewBox|width|height)\s*=\s*(?:"[^"]*"|'[^']*')/gi, '').slice(0, -1) +
      ' viewBox="' +
      box.join(' ') +
      '">',
  )
}
let corrected = 0,
  missing = 0
const warnings = []
for (const o of catalog) {
  if (!o.path) continue
  const s = sourceSvg(o)
  const head = s.match(/<svg\b[^>]*>/)?.[0] || ''
  const view = head.match(/viewBox\s*=\s*["']([^"']+)/i)?.[1]
  const [x, y, w, h] = view
    ? view.trim().split(/[ ,]+/).map(Number)
    : [
        0,
        0,
        ...['width', 'height'].map((key) =>
          parseFloat(head.match(new RegExp(key + '=["\u0027]([0-9.]+)'))?.[1]),
        ),
      ]
  if (!Number.isFinite(x + y + w + h) || w <= 0 || h <= 0) {
    warnings.push(o.id)
    continue
  }
  const draw = (box) => {
    const img = new Resvg(frame(s, box), {
      fitTo: { mode: box[2] > box[3] ? 'width' : 'height', value: 320 },
      font: { loadSystemFonts: false },
    }).render()
    const { width: W, height: H, pixels: p } = img
    let l = W,
      r = 0,
      t = H,
      b = 0
    for (let j = 0; j < H; j++)
      for (let i = 0; i < W; i++) {
        if (p[(j * W + i) * 4 + 3] < 28) continue
        l = Math.min(l, i)
        t = Math.min(t, j)
        b = Math.max(b, j + 1)
        r = Math.max(r, i + 1)
      }
    if (r <= l || b <= t) return null
    return {
      bounds: [
        box[0] + (l / W) * box[2],
        box[1] + (t / H) * box[3],
        box[0] + (r / W) * box[2],
        box[1] + (b / H) * box[3],
      ],
      edge: !l || !t || r === W || b === H,
    }
  }
  const row = index.get(o.id)
  let box
  if (!view) {
    box = [x, y, w, h]
    missing++
  } else {
    let hit = draw([x - w * 0.28, y - h * 0.28, w * 1.56, h * 1.56])
    if (!hit) {
      warnings.push(o.id)
      continue
    }
    if (hit.edge) {
      const b = new Resvg(s, { font: { loadSystemFonts: false } }).getBBox()
      if (b && b.width < 5 * w && b.height < 5 * h)
        hit = draw([b.x - 0.1 * b.width, b.y - 0.1 * b.height, b.width * 1.2, b.height * 1.2]) || hit
    }
    const [l, t, r, b] = hit.bounds,
      tol = Math.max(w, h) * 0.006
    if (
      l < x - tol ||
      t < y - tol ||
      r > x + w + tol ||
      b > y + h + tol ||
      (r - l < w * 0.5 && b - t < h * 0.5)
    ) {
      const pad = Math.max(r - l, b - t) * 0.016
      box = [l - pad, t - pad, r - l + 2 * pad, b - t + 2 * pad]
    }
  }
  if (box) {
    row.frame = box.map((v) => +v.toFixed(5))
    row.w = row.frame[2]
    row.h = row.frame[3]
    corrected++
  }
}
console.log({ corrected, missing, warnings })
if (process.argv.includes('--write'))
  writeFileSync(
    root + 'public/data.js',
    'const authors=' + JSON.stringify(authors) + ',bio=' + JSON.stringify(bio),
  )
