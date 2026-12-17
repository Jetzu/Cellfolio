// Import additional CC0 and CC BY artwork without renumbering existing projects.
// Arguments: extracted healthicons npm public/icons and Bioicons static/icons.
import { readFileSync as read, writeFileSync as write, existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
import { createHash } from 'node:crypto'
import { runInNewContext } from 'node:vm'
import { Resvg } from '@resvg/resvg-js'
import { optimize } from 'svgo'
const [health, source] = process.argv.slice(2)
const { bio, authors } = runInNewContext(read('public/data.js', 'utf8') + ';({bio,authors})')
const seen = new Set(bio.map((x) => x.path)),
  hash = (s) => createHash('sha256').update(s).digest('hex').slice(0, 16)
let n = Math.max(...bio.map((o) => o.pack)) + 1,
  pack = {},
  size = 0
const rendered = new Set()
function flush() {
  if (!size) return
  write('public/icons/' + n + '.bin', gzipSync(JSON.stringify(pack), { level: 9 }))
  n++
  pack = {}
  size = 0
}
function add(entry, raw) {
  // Some Illustrator exports declare fixed Adobe XML namespace aliases in
  // a DTD. Drop the whole header, then expand only known namespace literals.
  if (raw.includes('<!ENTITY ns_extend') && raw.includes('<svg ')) {
    raw = raw
      .slice(raw.indexOf('<svg '))
      .replace(
        /xmlns:(\w+)="&ns_(extend|ai|graphs|vars|imrep|sfw|custom|adobe_xpath);"/g,
        'xmlns:$1="urn:adobe:$2"',
      )
  }
  if (
    seen.has(entry.path) ||
    raw.length > 4500000 ||
    !raw.includes('<svg') ||
    /<(script|foreignObject|animate\w*|iframe|audio|video|set|a)\b|\bon\w+\s*=|href\s*=\s*["'](?!#|data:image\/(?:png|jpeg);base64,)|@import|<\!ENTITY|url\(\s*["']?(?!#)[a-z]+:/i.test(
      raw,
    )
  )
    return
  try {
    let s = optimize(raw, { plugins: ['preset-default', { name: 'removeDimensions' }] }).data
    const vb = s
      .match(/viewBox="([^"]+)"/)?.[1]
      .trim()
      .split(/[ ,]+/)
      .map(Number)
    if (
      !vb ||
      vb.length !== 4 ||
      !vb.every(Number.isFinite) ||
      vb[2] <= 0 ||
      vb[3] <= 0 ||
      s.length > 1450000
    )
      return
    const img = new Resvg(s, { fitTo: { mode: vb[2] > vb[3] ? 'width' : 'height', value: 96 } }).render()
    const pixels = img.pixels,
      h = hash(pixels)
    let visible = 0
    for (let i = 3; i < pixels.length; i += 4) if (pixels[i] > 10) visible++
    if (visible < 30 || rendered.has(h)) return
    rendered.add(h)
    if (size + s.length > 650000) flush()
    const id = 'lib' + hash(entry.path)
    pack[id] = s
    size += s.length
    seen.add(entry.path)
    bio.push({
      ...entry,
      id,
      w: vb[2],
      h: vb[3],
      pack: n,
      embedded: s.includes('data:image/'),
      extra: true,
    })
  } catch {}
}
const first = bio.length
for (const o of health === '-' ? [] : JSON.parse(read(join(health, 'meta-data.json')))) {
  if (o.category === 'typography') continue
  const path = 'svg/outline/' + o.path + '.svg'
  if (!existsSync(join(health, path))) continue
  add(
    {
      name: o.title,
      category: 'Health · ' + o.category,
      author: 'Health Icons',
      license: 'cc-0',
      tags: o.tags.filter((t) => !t.startsWith('dhis2:')).join(' '),
      path,
      health: true,
    },
    read(join(health, path), 'utf8').replaceAll('currentColor', '#304865'),
  )
}
flush()
const before = bio.length
console.log('Health Icons', before - first)
if (existsSync(join(source, 'authors.json')))
  Object.assign(authors, JSON.parse(read(join(source, 'authors.json'))))
const aliases = new Map(
  Object.keys(authors).map((name) => [name.toLowerCase().replace(/[-_ ]/g, ''), name]),
)
// Walk the actual filenames. Several source paths differ from the index in
// punctuation, Unicode normalization and the spelling of contributor names.
for (const filename of readdirSync(source, { recursive: true }).sort()) {
  const path = filename.replaceAll('\\', '/')
  const [license, category, folder, file] = path.split('/')
  if (!['cc-0', 'cc-by-3.0', 'cc-by-4.0'].includes(license) || !file?.endsWith('.svg') || seen.has(path))
    continue
  const author = aliases.get(folder.toLowerCase().replace(/[-_ ]/g, '')) || folder
  const name = file.slice(0, -4).replace(/\.drawio$/, '')
  add({ license, category, author, name, path }, read(join(source, filename), 'utf8'))
}
flush()
console.log('Bioicons', bio.length - before)
write('public/data.js', 'const authors=' + JSON.stringify(authors) + ',bio=' + JSON.stringify(bio))
