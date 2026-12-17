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
  // The checked-in catalog includes each viewBox size. Load only packs needed for rendering.
  if (!chunks.has(entry.pack)) {
    const bytes = fs.readFileSync(root + 'public/icons/' + entry.pack + '.bin')
    chunks.set(entry.pack, JSON.parse(gunzipSync(bytes)))
  }
  const svg = chunks.get(entry.pack)[entry.id]
  if (!svg) throw new Error('Missing icon ' + entry.id)
  return svg
}
