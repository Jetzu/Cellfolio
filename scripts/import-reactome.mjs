import { execFileSync } from 'node:child_process'
import { readFileSync as read, writeFileSync as write } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { createHash } from 'node:crypto'
import { join } from 'node:path'
import { runInNewContext } from 'node:vm'
import { Resvg } from '@resvg/resvg-js'
const folder = process.argv[2]
const entries = JSON.parse(execFileSync('python3', ['scripts/reactome.py', folder], { maxBuffer: 10e6 }))
const { bio, authors } = runInNewContext(read('public/data.js', 'utf8') + ';({bio,authors})')
const existing = new Set(bio.map((a) => a.id)),
  fingerprints = new Set()
let n = Math.max(...bio.map((o) => o.pack)) + 1,
  pack = {},
  size = 0,
  count = 0
function flush() {
  if (!size) return
  write('public/icons/' + n + '.bin', gzipSync(JSON.stringify(pack), { level: 9 }))
  n++
  pack = {}
  size = 0
}
for (const o of entries) {
  const id = 'rx' + o.reactome.slice(-6)
  if (existing.has(id)) continue
  const s = read(join(folder, o.path), 'utf8')
  if (
    s.length > 1250000 ||
    /<(script|foreignObject|image|animate\w*|iframe|audio|video|set|a)\b|\bon\w+\s*=|href\s*=\s*["'](?!#)|@import|<\!ENTITY|url\(\s*["']?(?!#)[a-z]+:/i.test(
      s,
    )
  )
    continue
  try {
    const [, , w, h] = s
      .match(/viewBox="([^"]+)"/)[1]
      .trim()
      .split(/[ ,]+/)
      .map(Number)
    if (!Number.isFinite(w + h) || w <= 0 || h <= 0) continue
    const pixels = new Resvg(s, { fitTo: { mode: w > h ? 'width' : 'height', value: 128 } }).render().pixels
    let visible = 0
    for (let i = 3; i < pixels.length; i += 4) if (pixels[i] > 10) visible++
    const signature = createHash('sha256').update(pixels).digest('hex')
    if (visible < 30 || fingerprints.has(signature)) continue
    fingerprints.add(signature)
    if (size + s.length > 650000) flush()
    pack[id] = s
    size += s.length
    count++
    bio.push({ ...o, id, w, h, pack: n, extra: true })
  } catch {}
}
flush()
console.log({ candidates: entries.length, added: count })
write('public/data.js', 'const authors=' + JSON.stringify(authors) + ',bio=' + JSON.stringify(bio))
