import fs from 'node:fs'
import { root, read, library, layout } from './common.mjs'
const staticFiles = {}
for (const name of fs.readdirSync(root + 'public')) {
  if (name === 'icons') continue
  const type = {
    html: 'text/html; charset=utf-8',
    js: 'application/javascript; charset=utf-8',
    css: 'text/css; charset=utf-8',
    woff2: 'font/woff2',
    txt: 'text/plain',
  }[name.split('.').pop()]
  if (!type) continue
  const base64 = name.endsWith('.woff2')
  staticFiles['/' + name] = {
    type,
    base64,
    data: fs.readFileSync(root + 'public/' + name, base64 ? 'base64' : 'utf8'),
  }
}
fs.mkdirSync(root + 'dist/server', { recursive: true })
fs.cpSync(root + 'public/icons', root + 'dist/client/icons', { recursive: true })
const manifest = root + '.openai/hosting.json'
if (fs.existsSync(manifest)) {
  fs.mkdirSync(root + 'dist/.openai', { recursive: true })
  fs.copyFileSync(manifest, root + 'dist/.openai/hosting.json')
} else {
  fs.rmSync(root + 'dist/.openai/hosting.json', { force: true })
}
const worker = [
  layout,
  'const engine=createEngine(' + JSON.stringify(library) + ');',
  'const staticFiles=' + JSON.stringify(staticFiles) + ';',
  read('server/api.mjs').replace(/^export /gm, ''),
  read('server/worker.mjs'),
].join('\n')
fs.writeFileSync(root + 'dist/server/index.js', worker)
await import('../dist/server/index.js')
console.log('Cellfolio built with ' + library.length + ' icons.')
