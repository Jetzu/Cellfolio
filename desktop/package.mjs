import path from 'node:path'
import fs from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { packager } from '@electron/packager'
import os from 'node:os'
const root = fileURLToPath(new URL('../', import.meta.url))
const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'cellfolio-stage-'))
const out = path.join(root, 'release')
const version = '2.1.0'
try {
  for (const entry of [
    'public',
    'scripts/common.mjs',
    'scripts/store.mjs',
    'server/api.mjs',
    'desktop/main.cjs',
    'desktop/smoke.cjs',
    'desktop/app.png',
  ]) {
    await fs.cp(path.join(root, entry), path.join(dir, entry), { recursive: true })
  }
  await fs.writeFile(
    path.join(dir, 'package.json'),
    JSON.stringify({
      name: 'cellfolio',
      productName: 'Cellfolio',
      main: 'desktop/main.cjs',
      type: 'module',
      version,
    }),
  )
  for (const pair of process.argv.slice(2)) {
    const [platform, arch] = pair.split('-')
    const result = await packager({
      dir,
      out,
      platform,
      arch,
      name: 'Cellfolio',
      electronVersion: '45.8.1',
      appVersion: version,
      electronZipDir: process.env.ELECTRON_ZIP_DIR,
      asar: true,
      overwrite: true,
      prune: false,
      appBundleId: 'studio.cellfolio.editor',
      appCategoryType: 'public.app-category.education',
      icon: path.join(root, 'desktop/app'),
      protocols: [{ name: 'Cellfolio figure', schemes: ['cellfolio'] }],
      win32metadata: { CompanyName: 'Cellfolio Studio', ProductName: 'Cellfolio' },
      extendInfo: { NSHighResolutionCapable: true },
    })
    console.log(result)
  }
} finally {
  await fs.rm(dir, { force: true, recursive: true })
}
