// The build inlines the service and the core UI files. Icon packs go in dist/client.
export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    const p = url.pathname
    if (p === '/mcp' || p.startsWith('/api/')) {
      const user = request.headers.get('oai-authenticated-user-id')
      return handle(
        request,
        engine,
        user ? bucketStore(env.BUCKET, user) : null,
        env.PUBLIC_ORIGIN || url.origin,
      )
    }
    const asset = staticFiles[p === '/' ? '/index.html' : p]
    if (asset)
      return new Response(
        asset.base64 ? Uint8Array.from(atob(asset.data), (c) => c.charCodeAt(0)) : asset.data,
        {
          headers: {
            'Content-Type': asset.type,
            'Cache-Control': 'private, max-age=0, must-revalidate',
            'X-Content-Type-Options': 'nosniff',
          },
        },
      )
    if (env.ASSETS) return env.ASSETS.fetch(request)
    return new Response('Not found', { status: 404 })
  },
}
