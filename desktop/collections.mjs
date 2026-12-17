// Maintainer import for already downloaded artwork. Preserve all existing IDs.
import { readFileSync as read, writeFileSync as write, existsSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { gzipSync } from 'node:zlib'
import { createHash } from 'node:crypto'
import { optimize } from 'svgo'
import { Resvg } from '@resvg/resvg-js'
import { join } from 'node:path'
const [source, proteinDir] = process.argv.slice(2)
const { bio, authors } = runInNewContext(read('public/data.js', 'utf8') + ';({bio,authors})')
const list = bio.filter((a) => !a.pdb && !a.extra)
const existing = new Set(list.map((a) => a.path))
const checks = new Set()
let pack = Math.max(...list.map((a) => a.pack)) + 1,
  chunk = {},
  size = 0
function flush() {
  if (!size) return
  write('public/icons/' + pack + '.bin', gzipSync(JSON.stringify(chunk), { level: 9 }))
  pack++
  chunk = {}
  size = 0
}
function add(o, s) {
  const svg = s.replace(/<metadata\b[\s\S]*?<\/metadata>/gi, '')
  const vb = svg
    .match(/viewBox=["']([^"']+)/i)?.[1]
    ?.trim()
    .split(/[ ,]+/)
    .map(Number)
  if (!vb?.[2] || !vb?.[3] || vb.some((v) => !Number.isFinite(v))) return
  const render = new Resvg(svg, {
    fitTo: { mode: vb[2] > vb[3] ? 'width' : 'height', value: 100 },
  }).render()
  const px = render.pixels
  let visible = 0
  for (let i = 3; i < px.length; i += 4) if (px[i] > 8) visible++
  if (visible < 30) return
  const h = createHash('sha256').update(px).digest('hex')
  if (checks.has(h)) return
  checks.add(h)
  if (size + svg.length > 680000) flush()
  list.push({ ...o, w: vb[2], h: vb[3], pack, extra: true })
  chunk[o.id] = svg
  size += svg.length
}
const items = JSON.parse(read(join(proteinDir, 'pdb.json')))
for (const o of items) add(o, read(join(proteinDir, o.pdb + '.svg'), 'utf8'))
flush()
const before = list.length
for (const { license, category, author, name } of JSON.parse(read(join(source, 'icons.json')))) {
  const path = [license, category, author, name + '.svg'].join('/')
  if (
    !['cc-by-3.0', 'cc-by-4.0', 'cc-0'].includes(license) ||
    existing.has(path) ||
    !existsSync(join(source, path))
  )
    continue
  if (
    !/Cell_|Intracellular|Immunology|Oncology|Tissues|Microbiology|Receptors|Molecular|Peptides|Genetics|Nucleic|Extracellular|Neuroscience/.test(
      category,
    ) &&
    !/cell|cyte|neuron|blast|protein|tissue|muscle|blood|nephron|lymph|trna|chromosom|alveol|mitosis/i.test(
      name,
    )
  )
    continue
  let s = read(join(source, path), 'utf8')
  if (
    s.length > 1900000 ||
    !s.includes('<svg') ||
    /<(script|foreignObject|animate|iframe|audio|video|set|a)\b|\bon\w+\s*=|href\s*=\s*["'](?!#|data:image\/(?:png|jpeg);base64,)|@import|<\!ENTITY|url\(\s*["']?https?:/i.test(
      s,
    )
  )
    continue
  const id = 'x' + createHash('sha256').update(path).digest('hex').slice(0, 12)
  try {
    s = optimize(s, { plugins: ['preset-default', { name: 'removeDimensions' }] }).data
    if (!s.includes('viewBox') || s.length > 1250000) continue
    add({ id, license, category, author, name, path, embedded: s.includes('data:image/') }, s)
  } catch {}
}
flush()
console.log(
  'Added',
  before - existing.size,
  'PDB icons and',
  list.length - before,
  'Bioicons',
  Object.entries(Object.groupBy(list.slice(before), (o) => o.category)).map(([k, a]) => [k, a.length]),
)
write('public/data.js', 'const authors=' + JSON.stringify(authors) + ',bio=' + JSON.stringify(list))
