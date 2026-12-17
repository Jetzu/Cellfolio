import { mkdir, readFile, writeFile, readdir, rename, unlink } from 'node:fs/promises'
import path from 'node:path'
import { root } from './common.mjs'
export function diskStore(folder = process.env.CELLFOLIO_DIR || path.join(root, '.figures')) {
  const target = (id) => {
    if (!/^[0-9]{13}-[a-f0-9-]{36}$/.test(id)) throw Error('Invalid project id')
    return path.join(folder, id + '.json')
  }
  return {
    async write(record) {
      await mkdir(folder, { recursive: true })
      await writeFile(target(record.id), JSON.stringify(record), { flag: 'wx', mode: 0o600 })
    },
    async update(record) {
      // Only publish fully written edits. Readers see either the old or the new file.
      const file = target(record.id)
      const temp = file + '.' + crypto.randomUUID() + '.tmp'
      try {
        await writeFile(temp, JSON.stringify(record), { flag: 'wx', mode: 0o600 })
        await rename(temp, file)
      } finally {
        await unlink(temp).catch(() => {})
      }
    },
    async read(id) {
      try {
        return JSON.parse(await readFile(target(id), 'utf8'))
      } catch (e) {
        if (e.code === 'ENOENT') return null
        throw e
      }
    },
    async list(cursor) {
      await mkdir(folder, { recursive: true })
      const ids = (await readdir(folder)).filter((f) => /^[0-9]{13}-[a-f0-9-]{36}\.json$/.test(f)).sort()
      const offset = Math.max(0, Number(cursor) || 0)
      const figures = []
      for (const f of ids.slice(offset, offset + 40)) {
        const { doc, ...meta } = await this.read(f.slice(0, -5))
        figures.push({ ...meta, name: doc.name, count: doc.things.length })
      }
      return { figures, cursor: ids.length > offset + 40 ? String(offset + 40) : null }
    },
  }
}
export const port = Number(process.env.PORT || 4173)
export const origin = 'http://127.0.0.1:' + port
