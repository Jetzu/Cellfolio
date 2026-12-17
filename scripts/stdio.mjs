import { createInterface } from 'node:readline'
import { engine } from './common.mjs'
import { diskStore, origin } from './store.mjs'
import { service } from '../server/api.mjs'
const api = service(engine, diskStore(), origin)
for await (const line of createInterface({ input: process.stdin, crlfDelay: Infinity })) {
  try {
    const result = await api.rpc(JSON.parse(line))
    if (result) console.log(JSON.stringify(result))
  } catch {
    console.log(
      JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Malformed request' } }),
    )
  }
}
