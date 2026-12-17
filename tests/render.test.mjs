import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
const root = fileURLToPath(new URL('../', import.meta.url))
test('command-line renderer exports SVG, editable project and credits', (t) => {
  const dir = mkdtempSync(root + '.test-')
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const prefix = dir + '/immune'
  execFileSync(process.execPath, [
    root + 'scripts/render.mjs',
    root + 'examples/immune-cells.json',
    prefix,
  ])
  const file = (ext) => readFileSync(prefix + ext, 'utf8')
  const svg = file('.svg')
  assert.match(svg, /^<svg/)
  assert.match(svg, /<desc>.*Cellfolio/)
  assert.match(svg, /data:image\/svg\+xml/)
  assert.equal(JSON.parse(file('.cellfolio')).things.filter((o) => o.key).length, 4)
  assert.match(file('.credits.txt'), /Servier/)
})
