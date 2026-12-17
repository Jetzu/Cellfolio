// Optional maintenance command. Pass a local Bioicons static/icons folder.
// Preserve existing keys so old project files continue to reference the same art.
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { gzipSync, gunzipSync } from 'node:zlib'
import { runInNewContext } from 'node:vm'
import { join } from 'node:path'
const source = process.argv[2]
if (!source) throw Error('Provide the Bioicons static/icons directory')
const read = (file) => readFileSync(file, 'utf8')
const { authors, bio } = runInNewContext(read('public/data.js') + ';({authors,bio})')
const paths = new Set(bio.map((o) => o.path))
const skip = new Set(['b1744', 'b1745', 'b1746'])
const list = bio.filter((o) => !skip.has(o.id))
let start = 1 + Math.max(...bio.map((o) => Number(o.id.slice(1))))
let pack = Math.max(...bio.map((o) => o.pack)) + 1,
  chunk = {}
function flush() {
  if (!Object.keys(chunk).length) return
  writeFileSync('public/icons/' + pack + '.bin', gzipSync(JSON.stringify(chunk)))
  pack++
  chunk = {}
}
for (const { license, category, author, name } of JSON.parse(read(join(source, 'icons.json')))) {
  const path = [license, category, author, name + '.svg'].join('/')
  if (
    !['cc-0', 'cc-by-3.0', 'cc-by-4.0'].includes(license) ||
    paths.has(path) ||
    !existsSync(join(source, path))
  )
    continue
  const s = read(join(source, path))
  if (
    s.length > 250000 ||
    !s.includes('<svg') ||
    /<(script|foreignObject|image|animate|iframe)\b|\bon\w+=|href="(?!#)|@import|<\!ENTITY/i.test(s)
  )
    continue
  const id = 'b' + start++
  list.push({ id, name, category, author, license, path, pack })
  paths.add(path)
  chunk[id] = s
  if (Object.keys(chunk).length >= 8) flush()
}
flush()
const dims = new Map()
for (const o of list) {
  if (!dims.has(o.pack))
    dims.set(o.pack, JSON.parse(gunzipSync(readFileSync('public/icons/' + o.pack + '.bin'))))
  const svg = dims.get(o.pack)[o.id]
  const vb = svg
    .match(/viewBox=["']([^"']+)/i)?.[1]
    ?.trim()
    .split(/[ ,]+/)
    .map(Number)
  o.w = vb?.[2] || 1
  o.h = vb?.[3] || 1
}
writeFileSync(
  'public/data.js',
  'const authors=' +
    JSON.stringify({ ...authors, ...JSON.parse(read(join(source, 'authors.json'))) }) +
    ',bio=' +
    JSON.stringify(list),
)
console.log('Open collection:', list.length)
