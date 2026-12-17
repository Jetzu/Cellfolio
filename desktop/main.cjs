'use strict'
// Cellfolio desktop. The editor runs on a private app origin and never needs a server port.
const { app, BrowserWindow, Menu, dialog, shell, protocol, session } = require('electron')
const path = require('node:path')
const fs = require('node:fs/promises')
const base = 'cellfolio://studio'
app.setName('Cellfolio')
const smoke = process.argv.includes('--smoke-test')
if (smoke)
  app.setPath(
    'userData',
    require('node:fs').mkdtempSync(path.join(require('node:os').tmpdir(), 'cellfolio-test-')),
  )
const data = path.join(app.getPath('userData'), 'Projects')
const isMac = process.platform === 'darwin'
const mcp = process.argv.includes('--mcp')
let win, pending
const link = (args) => args.find((v) => /^cellfolio:\/\/studio\/#figure=\d{13}-[a-f0-9-]{36}$/.test(v))
async function rpc() {
  const { createInterface } = require('node:readline')
  const { engine } = await import('../scripts/common.mjs')
  const { diskStore } = await import('../scripts/store.mjs')
  const { service } = await import('../server/api.mjs')
  const api = service(engine, diskStore(data), base)
  for await (const line of createInterface({ input: process.stdin, crlfDelay: Infinity })) {
    let response
    try {
      response = await api.rpc(JSON.parse(line))
    } catch {
      response = { jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Malformed request' } }
    }
    if (response) process.stdout.write(JSON.stringify(response) + '\n')
  }
  app.quit()
}
const cssPolicy =
  "default-src 'self'; connect-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; object-src 'none'; frame-src 'none'; base-uri 'none'; form-action 'none'"
async function setup() {
  const [{ engine }, { diskStore }, { handle }] = await Promise.all([
    import('../scripts/common.mjs'),
    import('../scripts/store.mjs'),
    import('../server/api.mjs'),
  ])
  const store = diskStore(data)
  await fs.mkdir(data, { recursive: true })
  protocol.handle('cellfolio', async (request) => {
    try {
      const url = new URL(request.url)
      if (url.host !== 'studio' || url.username || url.password)
        return new Response('Forbidden', { status: 403 })
      const name = url.pathname === '/' ? '/index.html' : url.pathname
      if (name === '/api/structure') {
        if (request.headers.get('origin') && request.headers.get('origin') !== base)
          return new Response('Forbidden', { status: 403 })
        return require('./structures.cjs').structures(request)
      }
      if (name === '/api/assistant') {
        if (request.headers.get('origin') && request.headers.get('origin') !== base)
          return new Response('Forbidden', { status: 403 })
        return require('./assistant.cjs')(request)
      }
      if (name === '/api/figures' || name.startsWith('/api/figures/')) {
        const origin = request.headers.get('origin')
        if (origin && origin !== base) return new Response('Forbidden', { status: 403 })
        if (!['GET', 'POST'].includes(request.method))
          return new Response('Invalid method', { status: 405 })
        const req = new Request('https://studio.local' + name + url.search, {
          method: request.method,
          headers: { 'content-type': request.headers.get('content-type') || '' },
          body: request.method === 'POST' ? await request.arrayBuffer() : undefined,
        })
        return handle(req, engine, store, base)
      }
      if (
        request.method !== 'GET' ||
        !/^\/(?:[a-zA-Z0-9.-]+\.(?:html|css|js|woff2|txt|png)|icons\/\d+\.bin)$/.test(name)
      )
        return new Response('Not found', { status: 404 })
      const bytes = await fs.readFile(path.join(__dirname, '..', 'public', name))
      const type =
        {
          js: 'application/javascript',
          css: 'text/css',
          html: 'text/html; charset=utf-8',
          woff2: 'font/woff2',
          txt: 'text/plain',
          png: 'image/png',
        }[name.split('.').pop()] || 'application/octet-stream'
      return new Response(bytes, {
        headers: {
          'Content-Type': type,
          'Content-Security-Policy': cssPolicy,
          'X-Content-Type-Options': 'nosniff',
        },
      })
    } catch {
      return new Response('Resource unavailable', { status: 404 })
    }
  })
  session.defaultSession.setPermissionRequestHandler((_contents, _permission, answer) => answer(false))
  session.defaultSession.setPermissionCheckHandler(() => false)
  const act = (name) => () => {
    if (win)
      win.webContents
        .executeJavaScript('if(!dialog.open)acts[' + JSON.stringify(name) + ']()', true)
        .catch(() => {})
  }
  Menu.setApplicationMenu(
    Menu.buildFromTemplate([
      ...(isMac ? [{ role: 'appMenu' }] : []),
      {
        label: 'File',
        submenu: [
          { label: 'Home', accelerator: 'CmdOrCtrl+Shift+H', click: act('home') },
          { label: 'New Figure', accelerator: 'CmdOrCtrl+N', click: act('new') },
          { label: 'Open Project…', accelerator: 'CmdOrCtrl+O', click: act('open') },
          { label: 'Save Project File…', accelerator: 'CmdOrCtrl+S', click: act('project') },
          { label: 'Save Copy to Projects…', accelerator: 'CmdOrCtrl+Shift+S', click: act('saveCopy') },
          { label: 'Show Projects Folder', click: () => shell.openPath(data) },
          { type: 'separator' },
          { label: 'Export…', accelerator: 'CmdOrCtrl+E', click: act('export') },
          { label: 'Print…', accelerator: 'CmdOrCtrl+P', click: act('print') },
          { type: 'separator' },
          { role: isMac ? 'close' : 'quit' },
        ],
      },
      {
        label: 'Edit',
        submenu: [
          { label: 'Undo', click: act('undo') },
          { label: 'Redo', click: act('redo') },
          { type: 'separator' },
          { role: 'cut' },
          { role: 'copy' },
          { role: 'paste' },
          { role: 'selectAll' },
        ],
      },
      {
        label: 'View',
        submenu: [
          { label: 'Fit Canvas', accelerator: 'CmdOrCtrl+0', click: act('fit') },
          { label: 'Toggle Grid', click: act('grid') },
          { role: 'togglefullscreen' },
        ],
      },
      {
        label: 'Help',
        submenu: [
          { label: 'Shortcuts', click: act('help') },
          { label: 'Artwork Credits', click: act('credits') },
          ...(!isMac ? [{ role: 'about' }] : []),
        ],
      },
    ]),
  )
  openWindow()
}
function openWindow() {
  if (win) {
    if (win.isMinimized()) win.restore()
    win.show()
    win.focus()
    if (pending) win.loadURL(pending)
    pending = null
    return
  }
  win = new BrowserWindow({
    width: 1470,
    height: 950,
    minWidth: 800,
    minHeight: 580,
    title: 'Cellfolio',
    backgroundColor: '#f6f7fb',
    icon: path.join(__dirname, 'app.png'),
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, webSecurity: true },
  })
  win.on('closed', () => {
    win = null
  })
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url === 'https://bioicons.com/') shell.openExternal(url)
    return { action: 'deny' }
  })
  win.webContents.on('will-navigate', (e) => e.preventDefault())
  win.webContents.on('did-fail-load', (_e, code, reason, _url, main) => {
    if (main && code !== -3) dialog.showErrorBox('Unable to open Cellfolio', reason)
  })
  win
    .loadURL(pending || base + '/')
    .then(async () => {
      if (smoke) {
        await require('./smoke.cjs')(win)
        app.exit(0)
      }
    })
    .catch(failed)
  pending = null
}
function failed(e) {
  if (mcp || smoke) console.error(e.message)
  else dialog.showErrorBox('Cellfolio could not start', e.message)
  app.exit(1)
}
if (mcp) {
  if (isMac) app.dock.hide()
  app.whenReady().then(rpc).catch(failed)
} else if (!smoke && !app.requestSingleInstanceLock()) {
  app.quit()
} else {
  protocol.registerSchemesAsPrivileged([
    {
      scheme: 'cellfolio',
      privileges: {
        standard: true,
        secure: true,
        supportFetchAPI: true,
        corsEnabled: true,
        stream: true,
      },
    },
  ])
  pending = link(process.argv)
  app.on('second-instance', (_e, args) => {
    pending = link(args)
    if (win) openWindow()
  })
  app.on('open-url', (event, url) => {
    event.preventDefault()
    pending = link([url])
    if (win && pending) openWindow()
  })
  app
    .whenReady()
    .then(setup)
    .then(() => app.on('activate', () => openWindow()))
    .catch(failed)
  app.on('before-quit', () => require('./structures.cjs').cleanup())
  app.on('window-all-closed', () => app.quit())
}
