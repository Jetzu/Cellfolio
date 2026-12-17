import test from 'node:test'
import assert from 'node:assert/strict'
import { library, engine, catalog, sourceSvg } from '../scripts/common.mjs'

test('cell and protein collections include the new art and preserve existing identifiers', () => {
  assert.equal(new Set(library.map((x) => x.id)).size, library.length)
  assert.ok(library.filter((a) => a.collections.includes('Cells')).length >= 250)
  assert.ok(library.filter((a) => a.collections.includes('Proteins')).length >= 320)
  const structures = catalog.filter((a) => a.pdb)
  assert.ok(structures.length >= 169)
  for (const a of structures) assert.match(sourceSvg(a), /<path stroke=/)
  assert.equal(engine.search('4HHB')[0].name, 'Hemoglobin')
  assert.equal(engine.search('natural killer cell')[0].id, 'cell0')
  assert.ok(engine.search('NK cell', 2).some((a) => a.id === 'cell0'))
  assert.equal(engine.search('B cell')[0].id, 'b357')
  assert.equal(engine.search('PD-1')[0].id, 'p4ZQK')
})
