import fs from 'node:fs'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'
import { gunzipSync } from 'node:zlib'
export const root = fileURLToPath(new URL('../', import.meta.url))
export const read = (file) => fs.readFileSync(root + file, 'utf8')
export const layout = read('public/layout.js')
export const createEngine = vm.runInThisContext('(' + layout + ')')
export const catalog = vm.runInNewContext(
  read('public/data.js') + ';' + read('public/art.js') + ';[...own,...bio]',
)
const chunks = new Map()
for (const a of catalog) {
  if (!a.path) continue
  if (!chunks.has(a.pack))
    chunks.set(a.pack, JSON.parse(gunzipSync(fs.readFileSync(root + 'public/icons/' + a.pack + '.bin'))))
  const svg = chunks.get(a.pack)[a.id]
  if (!svg) throw new Error('Missing icon ' + a.id)
  const vb = svg
    .match(/viewBox=["']([^"']+)/i)?.[1]
    ?.trim()
    .split(/[ ,]+/)
    .map(Number)
  a.w = vb?.[2] || 1
  a.h = vb?.[3] || 1
}
export const library = catalog.map(({ id, name, category, tags, author, license, w, h }) => ({
  id,
  name,
  category,
  tags,
  author,
  license,
  w,
  h,
}))
export const engine = createEngine(library)
export function sourceSvg(entry) {
  return chunks.get(entry.pack)[entry.id]
}
