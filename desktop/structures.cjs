// Only the public PDB accession or a short-lived, app-created local transfer can be read here.
const fs = require('node:fs/promises')
const os = require('node:os')
const path = require('node:path')
const transfers = new Map()
const limit = 24 * 1024 * 1024
async function clearTransfer(key) {
  const item = transfers.get(key)
  if (!item) return
  transfers.delete(key)
  clearTimeout(item.timer)
  await fs.unlink(item.file).catch(() => {})
  await fs.rmdir(item.folder).catch(() => {})
}
async function structures(request) {
  const response = Response.json.bind(Response)
  try {
    const url = new URL(request.url)
    if (request.method === 'GET' && url.searchParams.has('pdb')) {
      const code = url.searchParams.get('pdb').toUpperCase()
      if (!/^[0-9][A-Z0-9]{3}$/.test(code)) return response({ error: 'Enter a four-character PDB code.' })
      const result = await fetch('https://files.rcsb.org/download/' + code + '.pdb', {
        signal: AbortSignal.timeout(20000),
        redirect: 'error',
      })
      if (!result.ok)
        return response({ error: 'No legacy PDB file was found. Check the code or import a PDB file.' })
      if (Number(result.headers.get('content-length')) > limit) throw Error()
      const data = await result.text()
      if (data.length > limit) throw Error()
      return response({ data })
    }
    if (request.method === 'POST') {
      const key = crypto.randomUUID()
      const folder = await fs.mkdtemp(path.join(os.tmpdir(), 'Cellfolio-'))
      const file = path.join(folder, 'selection.pdb')
      const timer = setTimeout(() => clearTransfer(key), 10 * 60 * 1000)
      timer.unref()
      transfers.set(key, { file, folder, timer })
      return response({ key, file: file.replaceAll('\\', '/') })
    }
    const key = url.searchParams.get('key')
    const t = transfers.get(key)
    if (!t) return response({ error: 'Transfer expired. Start a new import.' })
    if (url.searchParams.has('cancel')) {
      await clearTransfer(key)
      return response({})
    }
    const stat = await fs.lstat(t.file).catch(() => null)
    if (!stat || Date.now() - stat.mtimeMs < 500) return response({ waiting: true })
    if (!stat.isFile() || stat.size > limit) throw Error()
    const data = await fs.readFile(t.file, 'utf8')
    await clearTransfer(key)
    return response({ data })
  } catch {
    return response({
      error: 'Could not read the structure. Check your connection or choose a PDB file under 24 MB.',
    })
  }
}
module.exports = { structures, cleanup: () => Promise.all([...transfers.keys()].map(clearTransfer)) }
