// The same service is used by the Site Worker, local HTTP and local MCP.
const str = (description, maxLength = 80) => ({ type: 'string', description, maxLength, minLength: 1 })
const schema = (properties, required = []) => ({
  type: 'object',
  properties,
  required,
  additionalProperties: false,
})
const num = { type: 'number' }
const title = str('Figure title')
const figureId = str('The id returned by create_figure or list_figures')
const step = schema(
  {
    label: str('Label under the icon', 48),
    icon: str('Exact id from search_icons, e.g. tc for a T cell'),
    detail: str('Optional short explanation, omitted in cycle layouts', 64),
  },
  ['label', 'icon'],
)
const normalized = { type: 'number', minimum: 0, maximum: 1 }
const pointList = (minItems, maxItems) => ({
  type: 'array',
  minItems,
  maxItems,
  items: { type: 'array', minItems: 2, maxItems: 2, items: normalized },
  description: 'Pairs of [x, y] fractions within the box, from 0 to 1.',
})
const properties = {
  kind: { type: 'string', enum: ['text', 'rect', 'ellipse', 'icon', 'strand', 'line', 'leader', 'arrow'] },
  x: num,
  y: num,
  w: num,
  h: num,
  key: str('Library icon ID'),
  text: str('Text box contents', 4000),
  family: {
    type: 'string',
    enum: ['Arial', 'Helvetica', 'Georgia', 'Times New Roman', 'Verdana', 'Courier New'],
  },
  leading: { type: 'number', minimum: 1, maximum: 2.5 },
  underline: { type: 'boolean' },
  fs: num,
  color: str('Hex color, e.g. #285467'),
  weight: num,
  rot: num,
  skew: {
    type: 'number',
    minimum: -55,
    maximum: 55,
    description: 'Horizontal slant in degrees for icons and images.',
  },
  crop: schema(
    {
      shape: { type: 'string', enum: ['rect', 'oval', 'round', 'hex', 'diamond', 'polygon'] },
      x: normalized,
      y: normalized,
      w: normalized,
      h: normalized,
      points: pointList(3, 48),
    },
    ['shape', 'x', 'y', 'w', 'h'],
  ),
  points: pointList(2, 64),
  unit: { type: 'number', minimum: 1, maximum: 1000, description: 'Size in pixels of each repeated icon.' },
  offset: {
    type: 'number',
    minimum: -360,
    maximum: 360,
    description: 'Angle in degrees relative to the brush path.',
  },
  spacing: { type: 'number', minimum: 0.4, maximum: 4 },
  closed: { type: 'boolean' },
  follow: { type: 'boolean' },
  smooth: { type: 'boolean' },
  opacity: num,
  hue: num,
  rx: { type: 'boolean' },
  ry: { type: 'boolean' },
  dashed: { type: 'boolean' },
  bold: { type: 'boolean' },
  italic: { type: 'boolean' },
  hidden: { type: 'boolean' },
  locked: { type: 'boolean' },
  flip: { type: 'boolean' },
  group: str('Shared group ID'),
  stroke: str('Outline hex color'),
  radius: num,
  noFill: { type: 'boolean' },
  flipY: { type: 'boolean' },
  align: { type: 'string', enum: ['start', 'middle', 'end'] },
  bend: { type: 'number', minimum: -1, maximum: 1 },
  tip: { type: 'string', enum: ['open', 'bar', 'double'] },
  brush: { type: 'string', enum: ['helix', 'membrane'] },
}
const objectSpec = schema(properties, ['kind', 'x', 'y', 'w', 'h'])
const objects = {
  type: 'array',
  maxItems: 150,
  items: objectSpec,
  description:
    'Object coordinates start at the box top left. For lines use rx or ry to reverse each axis. Text uses the box center. For a repeating brush use kind strand, a library key (e.g. unit_bilayer), points, unit, spacing (1 for touching icons) and offset (normally 0). Closed paths require at least three points.',
}
const tool = (name, description, inputSchema, readOnlyHint = true) => ({
  name,
  description,
  inputSchema,
  annotations: {
    readOnlyHint,
    destructiveHint: false,
    openWorldHint: false,
    idempotentHint: readOnlyHint,
  },
})
const tools = [
  tool(
    'search_icons',
    'Search Cellfolio science artwork. Use the returned ids to build a figure.',
    schema(
      {
        query: str('Biological object, organ, apparatus or category'),
        limit: { type: 'integer', minimum: 1, maximum: 50 },
      },
      ['query'],
    ),
  ),
  tool(
    'list_templates',
    'List editable figure templates with their exact IDs for use in create_figure.',
    schema({}),
  ),
  tool(
    'create_figure',
    'Create a new editable project and return its editor link. Choose a template ID, use 2–8 steps with icon IDs for automatic layout, or supply canvas dimensions and objects for a custom diagram. Objects can also overlay steps. Never replaces existing work.',
    schema(
      {
        name: title,
        template: str('ID from list_templates, e.g. car-t. Use instead of steps.'),
        steps: { type: 'array', items: step, minItems: 2, maxItems: 8 },
        layout: { type: 'string', enum: ['pathway', 'cycle', 'comparison', 'grid'] },
        palette: { type: 'string', enum: ['violet', 'teal', 'berry', 'ocean'] },
        width: num,
        height: num,
        objects,
      },
      ['name'],
    ),
    false,
  ),
  tool(
    'list_figures',
    'List the signed-in user’s saved project snapshots, newest first. Does not read the open browser canvas.',
    schema({ cursor: str('Continuation token from previous list', 2048) }),
  ),
  tool(
    'get_figure',
    'Read the editable objects in one saved project. Uploaded image bytes are omitted.',
    schema({ id: figureId }, ['id']),
  ),
  tool(
    'revise_figure',
    'Save a separate revised copy. Use get_figure first for object IDs. Supports adding objects, changing individual properties and omitting objects from the copy.',
    schema(
      {
        id: figureId,
        name: title,
        add: objects,
        omit: { type: 'array', items: str('Object ID') },
        changes: {
          type: 'array',
          maxItems: 150,
          items: schema({ id: str('Object ID'), ...properties }, ['id']),
        },
      },
      ['id', 'name'],
    ),
    false,
  ),
]
const keyPattern = /^[0-9]{13}-[a-f0-9-]{36}$/
const ensure = (value, message) => {
  if (!value) throw Error(message)
}
const maxBytes = 8 * 1024 * 1024
export function service(engine, store, origin) {
  const summary = (record) => ({
    id: record.id,
    name: record.doc.name,
    created: record.created,
    source: record.source,
    ...(record.trashedAt ? { trashedAt: record.trashedAt } : {}),
    parent: record.parent,
    count: record.doc.things.length,
    url: origin + '/#figure=' + record.id,
  })
  async function save(doc, source, parent) {
    doc = engine.validate(doc)
    const record = {
      id: String(9999999999999 - Date.now()).padStart(13, '0') + '-' + crypto.randomUUID(),
      created: new Date().toISOString(),
      source,
      parent,
      doc,
    }
    const meta = summary(record)
    ensure(
      new TextEncoder().encode(JSON.stringify(record)).length <= maxBytes,
      'Project exceeds 8 MB. Download a local copy instead.',
    )
    await store.write(record, meta)
    return meta
  }
  async function read(id, includeTrash = false) {
    ensure(typeof id === 'string' && keyPattern.test(id), 'Invalid figure ID')
    const record = await store.read(id)
    ensure(record && (includeTrash || !record.trashedAt), 'Figure not found in your projects')
    return record
  }
  async function list(cursor, trash = false) {
    // A page can contain only discarded items. Continue until a match or the end.
    let page
    do {
      page = await store.list(cursor)
      page.figures = page.figures.filter((r) => Boolean(r.trashedAt) === trash)
      cursor = page.cursor
    } while (!page.figures.length && cursor)
    return page
  }
  async function manage(id, input) {
    const { action, name } = input || {}
    ensure(['rename', 'duplicate', 'trash', 'restore'].includes(action), 'Unknown figure action')
    const record = await read(id, action === 'restore')
    if (action === 'restore') {
      ensure(record.trashedAt, 'This figure is already in your workspace')
      delete record.trashedAt
    } else if (action === 'trash') {
      record.trashedAt = new Date().toISOString()
    } else {
      ensure(
        typeof name === 'string' && name.trim() && name.trim().length <= 100,
        'Enter a name of 1–100 characters',
      )
      record.doc.name = name.trim()
      if (action === 'duplicate') return save(record.doc, 'Studio', id)
    }
    const meta = summary(record)
    await store.update(record, meta)
    return meta
  }
  async function execute(name, args = {}) {
    const definition = tools.find((t) => t.name === name)
    ensure(definition, 'Unknown tool')
    ensure(
      args &&
        typeof args === 'object' &&
        Object.keys(args).every((k) => Object.hasOwn(definition.inputSchema.properties, k)),
      'Unexpected field',
    )
    ensure(
      definition.inputSchema.required.every((k) => args[k] !== undefined),
      'Required field missing',
    )
    if (name === 'search_icons') {
      ensure(typeof args.query === 'string' && args.query.trim(), 'A query is required')
      return { icons: engine.search(args.query, args.limit) }
    }
    if (name === 'list_templates') return { templates: engine.templates }
    if (name === 'list_figures') return list(args.cursor)
    if (name === 'get_figure') {
      const r = await read(args.id)
      return {
        ...summary(r),
        width: r.doc.w,
        height: r.doc.h,
        objects: r.doc.things.map(({ src, trace, vector, ...o }) => o),
      }
    }
    const cleanAdd = (arr) => {
      ensure(Array.isArray(arr) && arr.length <= 150, 'Supply up to 150 objects')
      return arr.map((o) => {
        ensure(
          o && o.kind !== 'image' && Object.keys(o).every((k) => Object.hasOwn(properties, k)),
          'Unknown object field or unsupported image',
        )
        return { ...o, id: crypto.randomUUID() }
      })
    }
    if (name === 'create_figure') {
      ensure(args.template || args.steps || args.objects?.length, 'Supply a template, steps or objects')
      ensure(!(args.template && args.steps), 'Choose either a template or steps')
      const d = args.template
        ? engine.fromTemplate(args.template, args.name)
        : args.steps
          ? engine.compose(args)
          : { name: args.name, w: args.width ?? 1200, h: args.height ?? 790, things: [] }
      d.things.push(...cleanAdd(args.objects || []))
      return save(d, 'MCP')
    }
    if (name === 'revise_figure') {
      const r = await read(args.id),
        d = structuredClone(r.doc)
      d.name = args.name
      const ids = new Map(d.things.map((o) => [o.id, o]))
      for (const { id, ...fields } of args.changes || []) {
        const o = ids.get(id)
        ensure(
          o && Object.keys(fields).every((k) => Object.hasOwn(properties, k)),
          'Unknown object or property',
        )
        ensure(!fields.kind || fields.kind === o.kind, 'To change kind, omit and add a replacement')
        if ('text' in fields && fields.text !== o.text) {
          delete o.wraps
          delete o.runs
        }
        Object.assign(o, fields)
      }
      const omit = new Set(args.omit || [])
      for (const id of omit) ensure(ids.has(id), 'Unknown object to omit')
      d.things = d.things.filter((o) => !omit.has(o.id)).concat(cleanAdd(args.add || []))
      return save(d, 'MCP', args.id)
    }
  }
  async function rpc(message) {
    const { method, id, params } = message
    const base = { jsonrpc: '2.0', id: id ?? null }
    if (method?.startsWith('notifications/')) return null
    const info = { name: 'cellfolio', version: '2.5.0' },
      capabilities = { tools: {} }
    if (method === 'server/discover')
      return { ...base, result: { supportedVersions: ['2026-07-28'], capabilities, serverInfo: info } }
    if (method === 'initialize')
      return {
        ...base,
        result: {
          protocolVersion: ['2024-11-05', '2025-03-26', '2025-06-18', '2025-11-25', '2026-07-28'].includes(
            params?.protocolVersion,
          )
            ? params.protocolVersion
            : '2025-11-25',
          serverInfo: info,
          capabilities,
        },
      }
    if (method === 'ping') return { ...base, result: {} }
    if (method === 'tools/list') return { ...base, result: { tools } }
    if (method !== 'tools/call') return { ...base, error: { code: -32601, message: 'Method not found' } }
    try {
      const data = await execute(params.name, params.arguments)
      return { ...base, result: { content: [{ type: 'text', text: JSON.stringify(data) }] } }
    } catch (e) {
      return { ...base, result: { isError: true, content: [{ type: 'text', text: e.message }] } }
    }
  }
  return { save, read, list, manage, execute, rpc }
}
export function bucketStore(bucket, user) {
  const prefix = 'figures/' + encodeURIComponent(user) + '/'
  async function put(r, meta) {
    const summary = encodeURIComponent(JSON.stringify({ ...meta, url: undefined }))
    await bucket.put(prefix + r.id, JSON.stringify(r), { customMetadata: { summary } })
  }
  return {
    write: put,
    update: put,
    async read(key) {
      const obj = await bucket.get(prefix + key)
      return obj ? obj.json() : null
    },
    async list(cursor) {
      let page = await bucket.list({
        prefix,
        cursor: cursor || undefined,
        limit: 40,
        include: ['customMetadata'],
      })
      return {
        figures: page.objects.map((o) => JSON.parse(decodeURIComponent(o.customMetadata.summary))),
        cursor: page.truncated ? page.cursor : null,
      }
    },
  }
}
export async function handle(request, engine, store, base) {
  const url = new URL(request.url),
    p = url.pathname
  const json = (data, status = 200) =>
    Response.json(data, { status, headers: { 'Cache-Control': 'private, no-store' } })
  const api = service(engine, store, base || url.origin)
  const post = request.method === 'POST'
  const requireUser = () => ensure(store, 'Sign in to access your figures')
  if (post && request.headers.get('origin') && request.headers.get('origin') !== url.origin)
    return json({ error: 'Origin mismatch' }, 403)
  try {
    if (post && p === '/mcp') {
      const msg = await request.json()
      if (msg.method === 'tools/call' && !['search_icons', 'list_templates'].includes(msg.params?.name))
        requireUser()
      const answer = await api.rpc(msg)
      return answer ? json(answer) : new Response(null, { status: 202 })
    }
    requireUser()
    if (p === '/api/figures' && post) {
      ensure(request.headers.get('content-type')?.includes('application/json'), 'Expected JSON')
      ensure(Number(request.headers.get('content-length')) <= maxBytes, 'Project too large')
      return json(await api.save(await request.json(), 'Studio'), 201)
    }
    if (p === '/api/figures' && request.method === 'GET')
      return json(
        await api.list(url.searchParams.get('cursor') || undefined, url.searchParams.get('trash') === '1'),
      )
    if (post && /^\/api\/figures\/[^/]+$/.test(p)) {
      ensure(request.headers.get('content-type')?.includes('application/json'), 'Expected JSON')
      return json(await api.manage(p.split('/').pop(), await request.json()))
    }
    if (p.startsWith('/api/figures/') && request.method === 'GET')
      return json(await api.read(p.split('/').pop(), url.searchParams.get('trash') === '1'))
    return json({ error: 'Not found' }, 404)
  } catch (e) {
    return json({ error: e.message }, store ? 400 : 401)
  }
}
