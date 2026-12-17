// Shared by the editor, local server and the hosted MCP worker.
function createEngine(library) {
  const index = new Map(library.map((entry) => [entry.id, entry]))
  function requireValue(ok, message) {
    if (!ok) throw new Error(message)
  }
  const clean = (s) =>
    String(s || '')
      .trim()
      .toLowerCase()
      .replace(/[-_ ]+/g, ' ')
  const uuid = () => crypto.randomUUID()
  const object = (kind, x, y, w, h, extra) => ({
    id: uuid(),
    kind,
    x,
    y,
    w,
    h,
    rot: 0,
    opacity: 1,
    ...extra,
  })
  const box = (kind, x, y, w, h, extra) => object(kind, x - w / 2, y - h / 2, w, h, extra)
  const label = (text, x, y, fs, bold = false, color = '#27324c') =>
    box('text', x, y, text.length * fs * 0.62, fs * 1.36, { text, fs, bold, color })
  const edge = (x, y, u, v, color = '#7156c9', kind = 'arrow', weight = 3) =>
    object(kind, Math.min(x, u), Math.min(y, v), Math.abs(u - x), Math.abs(v - y), {
      rx: x > u,
      ry: y > v,
      color,
      weight,
    })
  for (const [i, l] of Object.entries({
    b357: 'B cell',
    b366: 'Dendritic cell',
    b380: 'Red blood cell',
    b468: 'Neutrophil',
    b922: 'Heart',
    b838: 'Brain',
    b940: 'Kidney',
    b583: 'Flask',
    b305: 'Mouse',
  }))
    if (index.has(i)) index.get(i).label = l
  // Preserve the publisher's classification for attribution and search. Browsing
  // uses exactly one subject per item, independent of which pack supplied it.
  const subjects = {
    Cells: ['Cells', 'Cell_types', 'Cell_lines', 'Reactome · cell type'],
    Proteins: [
      'Proteins',
      'Receptors_channels',
      'Peptides',
      'Reactome · protein',
      'Reactome · receptor',
      'Reactome · transporter',
    ],
    'Cell structures': ['Intracellular_components', 'Reactome · cell element', 'Extracellular_matrix'],
    Membranes: ['Cell_membrane'],
    'DNA & RNA': ['Genetics', 'Genomics', 'Nucleic_acids'],
    'Molecules & chemistry': ['Reactome · compound', 'Chemistry', 'Amino-Acids', 'Nanotechnology'],
    'Anatomy & tissues': [
      'Human_physiology',
      'Tissues',
      'Reactome · human tissue',
      'Health · body',
      'Neuroscience',
    ],
    'Blood & immunity': ['Blood_Immunology', 'Health · blood'],
    'Lab equipment': [
      'Lab_apparatus',
      'Imaging',
      'Cell_culture',
      'Health · devices',
      'Health · diagnostics',
    ],
    'Health & medicine': [
      'Health · specialties',
      'Health · conditions',
      'Oncology',
      'Procedures',
      'Health · contraceptives',
      'Health · zoonoses',
    ],
    'Drugs & treatments': ['Reactome · therapeutic', 'Health · medications'],
    'People & activities': [
      'People-Other',
      'Health · people',
      'Health · exercise',
      'Health · emotions',
      'Health · nutrition',
    ],
    'Microbes & parasites': ['Microbiology', 'Parasites'],
    Animals: ['Animals'],
    Viruses: ['Viruses'],
    'Plants & algae': ['Plants_Algae'],
    'Safety & protection': ['Safety_symbols', 'Health · ppe'],
    'Computing & data': [
      'Molecular_modelling',
      'Computer_hardware',
      'Machine_Learning',
      'Chemo-_and_Bioinformatics',
      'Scientific_graphs',
      'Health · graphs',
    ],
    'Symbols & arrows': ['Reactome · arrow', 'Health · symbols', 'Health · shapes'],
    'Objects & scenes': [
      'Reactome · background',
      'General_items',
      'Health · places',
      'Health · objects',
      'Health · vehicles',
    ],
  }
  const lookup = new Map(Object.entries(subjects).flatMap(([key, values]) => values.map((v) => [v, key])))
  function subject(source, name) {
    const base = lookup.get(source) || source
    if (base === 'Cells' || base === 'Proteins') return base
    const n = clean(name)
    if (/cell (nucle[iu]|actine|intermediate|microtubule)|platelet dense tubular/.test(n))
      return 'Cell structures'
    if (/cell (scraper|sorter|cultu|cultiv)|cytometer/.test(n)) return 'Lab equipment'
    if (
      /\b(antibod(?:y|ies)|immunoglobulin|receptors?|proteins?|enzymes?|granzymes?|integrin|collagen|channel|histone|kinase|polymerase|tubulin|hemoglobin|insulin|antigen|fibrin|cytokine|igg|iga|igm|ige|igd)\b/.test(
        n,
      )
    )
      return 'Proteins'
    if (/^(?:emptycell|emtpycell) (?:\d|oval|squarerounded|vacuole)/.test(n)) return 'Cells'
    if (
      /\b(cells?|[a-z]*cytes?|[a-z]*blasts?|macrophages?|neutrophils?|platelets?|platetelets?|microglia|neurons?|eosinophils?|basophils?|sperm|glia|ipscs?)\b/.test(
        n,
      ) &&
      !/embryo|cell (growth|division|cycle|membrane|signaling|wall)|neuron development/.test(n)
    )
      return 'Cells'
    if (
      /\b(dna|rna|mrna|trna|rrna|chromosome|centromere|nucleotide|nucleic acid)\b/.test(n) &&
      base === 'Cell structures'
    )
      return 'DNA & RNA'
    if (/\b(membrane|phospholipid|bilayer)\b/.test(n) && base === 'Cell structures') return 'Membranes'
    return base
  }
  for (const a of library) {
    a.sourceCategory ??= a.category
    if (a.sourceCategory === 'Proteins' || a.sourceCategory === 'Cells') a.label = a.name
    a.category = subject(a.sourceCategory, a.name)
    a.collections = [a.category]
  }
  const terms = library.map((a) => ({
    a,
    title: clean(a.label || a.name),
    detail: clean([a.name, a.category, a.sourceCategory, a.tags].join(' ')),
  }))
  function search(query, limit = 12) {
    const q = clean(query),
      words = q.split(' ')
    const results = []
    for (const { a, title, detail } of terms) {
      const phrase = title + ' ' + detail + ' ' + clean(a.id)
      if (!words.every((w) => phrase.includes(w))) continue
      const score =
        title === q || clean(a.id) === q ? 0 : title.startsWith(q) ? 1 : title.includes(q) ? 2 : 3
      results.push({
        score,
        value: {
          id: a.id,
          name: a.label || a.name,
          category: a.category,
          license: a.license,
          author: a.author,
        },
      })
    }
    return results
      .sort((a, b) => a.score - b.score)
      .slice(0, Math.min(50, Math.max(1, limit)))
      .map((r) => r.value)
  }
  function text(s, max = 80) {
    requireValue(
      typeof s === 'string' && s.trim() && s.trim().length <= max,
      'Use a nonempty label up to ' + max + ' characters.',
    )
    return s.trim()
  }
  function icon(key, x, y, size) {
    const entry = index.get(key)
    requireValue(entry, 'Unknown icon. Use search_icons for valid keys.')
    const ratio = entry.w / entry.h || 1
    return box('icon', x, y, size * Math.min(1, ratio), size * Math.min(1, 1 / ratio), { key })
  }
  const palettes = {
    violet: ['#6646dc', '#f1eefd', '#453886'],
    teal: ['#167e82', '#e3f6f3', '#17656c'],
    berry: ['#be4469', '#fff0f3', '#943658'],
    ocean: ['#2866b1', '#e6f3ff', '#1e4d88'],
  }
  function compose({ name, steps, layout = 'pathway', palette = 'violet' }) {
    name = text(name)
    requireValue(
      Array.isArray(steps) && steps.length >= 2 && steps.length <= 8,
      'Choose two to eight steps.',
    )
    requireValue(['pathway', 'cycle', 'comparison', 'grid'].includes(layout), 'Unknown layout')
    requireValue(Object.hasOwn(palettes, palette), 'Unknown palette')
    const [accent, tint, ink] = palettes[palette]
    const n = steps.length,
      loop = layout === 'cycle',
      grid = layout === 'grid'
    const cols = grid ? Math.ceil(n / 2) : n,
      w = loop ? 1280 : Math.max(1120, cols * 320)
    const h = loop ? 1060 : grid ? 910 : 650,
      span = (w - 100) / cols
    const things = [label(name, w / 2, 80, Math.min(42, (w - 120) / (0.62 * name.length)), true)]
    const centers = steps.map((s, i) => {
      const theta = -Math.PI / 2 + (2 * Math.PI * i) / n
      const occupied = grid && i >= cols ? n - cols : cols
      const x = loop ? w / 2 + 435 * Math.cos(theta) : (w - occupied * span) / 2 + span * (0.5 + (i % cols))
      const y = loop ? 545 + 338 * Math.sin(theta) : grid ? 270 + 374 * Math.floor(i / cols) : 315
      return { x, y }
    })
    const size = loop ? 133 : Math.min(grid || layout === 'comparison' ? 174 : 200, span * 0.54)
    if (loop || layout === 'pathway')
      centers.forEach(({ x, y }, i) => {
        if (!loop && i === n - 1) return
        const next = centers[(i + 1) % n],
          dx = next.x - x,
          dy = next.y - y
        const dist = Math.hypot(dx, dy),
          delta = (size * 0.55 + 17) / dist
        if (loop && n === 2) {
          const left = i === 0 ? -1 : 1
          things.push(edge(x + left * 157, y, x + left * 157, next.y, accent, 'arrow', 4))
        } else if (loop) {
          const tangent = (2 * Math.PI * (i + 0.5)) / n - Math.PI / 2
          const mx = w / 2 + 435 * Math.cos(tangent),
            my = 545 + 338 * Math.sin(tangent)
          const f = Math.min(0.18, 55 / dist)
          things.push(edge(mx - f * dx, my - f * dy, mx + f * dx, my + f * dy, accent, 'arrow', 4))
        } else things.push(edge(x + dx * delta, y, next.x - dx * delta, next.y, accent, 'arrow', 4))
      })
    steps.forEach((s, i) => {
      const { x, y } = centers[i],
        caption = text(s.label, 48)
      const key = s.icon || search(caption, 1)[0]?.id
      requireValue(
        index.has(key),
        'No matching icon for “' + caption + '”. Choose an icon using search_icons.',
      )
      const radius = size * 0.55
      const panelWidth = loop ? 254 : span - 18
      if (layout === 'comparison' || grid)
        things.push(box('rect', x, y + 46, panelWidth, 352, { color: tint }))
      else things.push(box('ellipse', x, y, radius * 2, radius * 2, { color: tint }))
      things.push(icon(key, x, y, size * 0.89))
      const max = loop ? 19 : 26
      const wrap = (value, maxChars) => {
        const lines = []
        for (const word of value.split(/\s+/)) {
          if (lines.length && (lines.at(-1) + ' ' + word).length <= maxChars)
            lines[lines.length - 1] += ' ' + word
          else lines.push(word)
        }
        return lines
      }
      const lines = wrap(caption, Math.ceil(panelWidth / (max * 0.57)))
      const fs = Math.min(
        max,
        panelWidth / (Math.max(...lines.map((l) => l.length)) * 0.62),
        66 / lines.length,
      )
      lines.forEach((t, j) => things.push(label(t, x, y + radius + 26 + j * fs * 1.12, fs, true, ink)))
      if (s.detail && !loop) {
        const note = text(s.detail, 64)
        const parts = wrap(note, Math.floor(panelWidth / 10.6))
        const f = Math.min(
          17,
          panelWidth / (Math.max(...parts.map((p) => p.length)) * 0.62),
          48 / parts.length,
        )
        parts.forEach((t, j) =>
          things.push(
            label(t, x, y + radius + 33 + lines.length * fs * 1.12 + j * f * 1.1, f, false, '#51617b'),
          ),
        )
      }
    })
    return { name, w, h, things }
  }
  function validate(d) {
    const number = (n, min = -50000, max = 50000) => Number.isFinite(n) && n >= min && n <= max
    const color = (s) => typeof s === 'string' && /^#[a-fA-F0-9]{6}$/.test(s)
    requireValue(
      d &&
        number(d.w, 200, 5000) &&
        number(d.h, 200, 5000) &&
        Array.isArray(d.things) &&
        d.things.length <= 1500,
      'Invalid figure dimensions or object count',
    )
    const ids = new Set()
    const things = d.things.map((o) => {
      requireValue(
        o &&
          ['strand', 'icon', 'image', 'text', 'ellipse', 'rect', 'line', 'leader', 'arrow'].includes(
            o.kind,
          ),
        'Unsupported object',
      )
      const a = object(o.kind, o.x, o.y, o.w, o.h, {})
      requireValue(number(a.x) && number(a.y) && number(a.w, 0) && number(a.h, 0), 'Invalid coordinates')
      const key = (v) => typeof v === 'string' && /^[\w-]{1,80}$/.test(v)
      if (key(o.id)) a.id = o.id
      requireValue(!ids.has(a.id), 'Duplicate object ID')
      ids.add(a.id)
      if (key(o.group)) a.group = o.group
      if (['line', 'arrow', 'leader'].includes(o.kind)) {
        if (key(o.from) && key(o.to) && o.from !== o.to) {
          a.from = o.from
          a.to = o.to
        }
        if (o.kind === 'line' && ['membrane', 'helix'].includes(o.brush)) a.brush = o.brush
        if (
          a.brush &&
          Array.isArray(o.controls) &&
          o.controls.length === 4 &&
          o.controls.every((n) => number(n, -3, 3))
        )
          a.controls = [...o.controls]
        if (a.brush && number(o.spacing, 0.5, 2.5)) a.spacing = o.spacing
        if (number(o.bend, -1, 1)) a.bend = o.bend
        if (['bar', 'double', 'open'].includes(o.tip)) a.tip = o.tip
      }
      if (['rect', 'ellipse'].includes(o.kind)) {
        if (color(o.stroke)) a.stroke = o.stroke
        if (number(o.radius, 0, 5000)) a.radius = o.radius
        if (o.noFill === true) a.noFill = true
      }
      if (o.kind === 'text' && ['start', 'middle', 'end'].includes(o.align)) a.align = o.align
      if (o.flipY === true) a.flipY = true
      if (number(o.rot)) a.rot = o.rot
      if (number(o.opacity, 0, 1)) a.opacity = o.opacity
      if (number(o.hue, 0, 360)) a.hue = o.hue
      for (const field of ['rx', 'ry', 'bold', 'locked', 'hidden', 'dashed', 'italic', 'flip'])
        if (o[field] === true) a[field] = true
      const pointsOK = (points, min, max) =>
        Array.isArray(points) &&
        points.length >= min &&
        points.length <= max &&
        points.every((p) => Array.isArray(p) && p.length === 2 && p.every((v) => number(v, 0, 1)))
      if (['icon', 'image'].includes(o.kind)) {
        if (number(o.skew, -55, 55)) a.skew = o.skew
        if (o.crop) {
          const { x, y, w, h, shape, points } = o.crop
          requireValue(
            ['rect', 'oval', 'round', 'hex', 'diamond', 'polygon'].includes(shape) &&
              number(x, 0, 1) &&
              number(y, 0, 1) &&
              number(w, 0.00001, 1) &&
              number(h, 0.00001, 1) &&
              x + w <= 1.00001 &&
              y + h <= 1.00001,
            'Invalid crop',
          )
          a.crop = { x, y, w, h, shape }
          if (shape === 'polygon') {
            requireValue(pointsOK(points, 3, 48), 'Invalid crop polygon')
            a.crop.points = points
          }
        }
      }
      if (o.kind === 'strand') {
        const { points, unit, spacing, offset, closed, follow, smooth } = o
        requireValue(
          pointsOK(points, closed ? 3 : 2, 64) &&
            number(unit, 1, 1000) &&
            number(spacing, 0.4, 4) &&
            number(offset, -360, 360),
          'Invalid brush',
        )
        Object.assign(a, {
          points,
          unit,
          spacing,
          offset,
          closed: !!closed,
          follow: follow !== false,
          smooth: smooth !== false,
        })
      }
      if (o.kind === 'icon' || o.kind === 'strand') {
        requireValue(index.has(o.key), 'Missing library icon')
        a.key = o.key
      } else if (o.kind === 'image') {
        requireValue(
          typeof o.src === 'string' && /^data:image\/(?:png|webp|jpeg);base64,[A-Za-z0-9+/=]+$/.test(o.src),
          'Invalid image',
        )
        a.src = o.src
        if (typeof o.pdbCode === 'string' && /^[0-9][A-Z0-9]{3}$/.test(o.pdbCode)) a.pdbCode = o.pdbCode
        if (o.vector) {
          const { w, h, ink, layers, outline } = o.vector
          requireValue(
            number(w, 1, 4096) &&
              number(h, 1, 4096) &&
              color(ink) &&
              number(outline, 0, 10) &&
              Array.isArray(layers) &&
              layers.length > 0 &&
              layers.length <= 16 &&
              layers.every(
                (row) =>
                  Array.isArray(row) &&
                  row.length === 2 &&
                  (row[0] === 'none' || color(row[0])) &&
                  typeof row[1] === 'string' &&
                  row[1].length < 1500000 &&
                  /^[MLQZ0-9. ,+-]+$/i.test(row[1]),
              ),
            'Invalid icon vector',
          )
          a.vector = { w, h, ink, layers, outline }
          const boundary = o.vector.boundary
          if (boundary) {
            requireValue(
              typeof boundary === 'string' &&
                boundary.length < 1500000 &&
                /^[MLQZ0-9. ,+-]+$/i.test(boundary),
              'Invalid icon contour',
            )
            a.vector.boundary = boundary
          }
        }
        if (o.trace) {
          const { width, segments } = o.trace
          requireValue(
            number(width, 0.1, 15) &&
              Array.isArray(segments) &&
              segments.length > 0 &&
              segments.length <= 6500 &&
              segments.every(
                (s) =>
                  Array.isArray(s) &&
                  s.length === 9 &&
                  color(s[0]) &&
                  s.slice(1).every((v) => number(v, -256, 512)),
              ),
            'Invalid structure trace',
          )
          a.trace = { width, segments }
        }
        if (typeof o.iconName === 'string') a.iconName = o.iconName.slice(0, 100)
      } else {
        a.color = color(o.color) ? o.color : '#27324c'
        if (o.kind === 'text') {
          text(o.text, 4000)
          requireValue(o.text.length <= 4000, 'Use up to 4,000 characters per text box.')
          a.text = o.text
          if (
            ['Arial', 'Helvetica', 'Georgia', 'Times New Roman', 'Verdana', 'Courier New'].includes(
              o.family,
            )
          )
            a.family = o.family
          if (number(o.leading, 1, 2.5)) a.leading = o.leading
          if (o.underline === true) a.underline = true
          const length = a.text.length
          if (
            Array.isArray(o.wraps) &&
            o.wraps.length < length &&
            o.wraps.every(
              (v, i) => Number.isInteger(v) && v > 0 && v < length && (!i || v > o.wraps[i - 1]),
            )
          )
            a.wraps = o.wraps
          if (
            Array.isArray(o.runs) &&
            o.runs.length &&
            o.runs.length <= length &&
            o.runs.every(
              (r, i) =>
                Array.isArray(r) &&
                r.length === 3 &&
                r.every(Number.isInteger) &&
                r[0] === (i ? o.runs[i - 1][1] : 0) &&
                r[1] > r[0] &&
                r[2] >= 0 &&
                r[2] < 24,
            ) &&
            o.runs.at(-1)[1] === length
          )
            a.runs = o.runs
          a.fs = number(o.fs, 0.01, 5000) ? o.fs : 24
        } else if (number(o.weight, 0.1, 100)) a.weight = o.weight
      }
      return a
    })
    return { name: text(d.name, 100), w: d.w, h: d.h, things }
  }

  const id = uuid
  const item = (kind, x, y, w, h, attrs = {}) => ({
    id: id(),
    kind,
    x,
    y,
    w,
    h,
    rot: 0,
    opacity: 1,
    ...attrs,
  })
  const pic = (key, x, y, w, h = w, rot = 0) => item('icon', x - w / 2, y - h / 2, w, h, { key, rot })
  const txt = (text, x, y, fs = 26, bold = false, color = '#222b42') =>
    item('text', x - text.length * fs * 0.31, y - fs * 0.68, text.length * fs * 0.62, fs * 1.36, {
      text,
      fs,
      bold,
      color,
    })
  const line = (x, y, x2, y2, kind = 'line', color = '#35435c', weight = 2.3) =>
    item(kind, Math.min(x, x2), Math.min(y, y2), Math.abs(x2 - x), Math.abs(y2 - y), {
      rx: x > x2,
      ry: y > y2,
      color,
      weight,
    })
  function template(t) {
    const things = [],
      put = (...o) => things.push(...o)
    if (t === 0) {
      put(pic('tc', 337, 394, 424), pic('tum', 860, 394, 446))
      function ring(cx, r, angles, key, w, h) {
        for (const deg of angles) {
          let a = (deg * Math.PI) / 180
          put(pic(key, cx + Math.cos(a) * r, 394 + Math.sin(a) * r, w, h, deg + 90))
        }
      }
      ring(337, 208, [-176, -149, -126, -99, -73, -48, 23, 42, 65, 112, 131, 154], 'car', 38, 56)
      ring(860, 212, [-145, -118, -91, -67, -46, -21, 4, 26, 47, 70, 94, 119, 142, 163], 'ag', 33, 44)
      for (const y of [327]) {
        put(pic('car', 552, y, 47, 105, 90), pic('ag', 633, y, 45, 91, -90))
      }
      for (const [x, y, d] of [
        [414, 336, 35],
        [463, 371, 39],
        [415, 410, 28],
        [471, 425, 32],
        [432, 461, 39],
        [489, 395, 22],
        [455, 317, 22],
      ])
        put(pic('gran', x, y, d))
      put(pic('cargo', 573, 394, 89, 61), line(616, 393, 700, 393, 'arrow', '#4a4678', 3.3))
      const lead = (x, y, u, v) => put(line(x, y, u, v, 'leader'))
      lead(527, 178, 563, 317)
      lead(670, 178, 620, 318)
      lead(316, 660, 433, 468)
      lead(610, 660, 593, 411)
      lead(896, 660, 884, 448)
      put(
        txt('CAR-T cell', 313, 92, 36, true, '#177e8b'),
        txt('Tumor cell', 886, 92, 36, true, '#b84465'),
        txt('CAR', 525, 153, 25),
        txt('Tumor antigen', 674, 153, 25),
        txt('Cytotoxic granules', 292, 692, 25),
        txt('Perforin & granzymes', 610, 692, 25),
        txt('Nucleus', 896, 692, 25),
      )
    } else if (t === 1 || t === 2) {
      const data =
        t === 1
          ? [
              ['dna', 'DNA'],
              ['b162', 'Ribosome'],
              ['igg', 'Antibody'],
            ]
          : [
              ['b305', 'Mouse'],
              ['b838', 'Brain'],
              ['b1604', 'Neuron'],
            ]
      put(txt(t === 1 ? 'Antibody expression' : 'From organism to cell', 600, 135, 42, true))
      data.forEach(([key, label], i) => {
        let x = 235 + i * 365
        put(pic(key, x, 389, 225), txt(label, x, 590, 30, true))
        if (i < 2) put(line(x + 129, 390, x + 232, 390, 'arrow', '#6256b1', 4))
      })
    }
    return {
      name: ['CAR-T cell recognition', 'Antibody expression', 'From organism to cell', 'Untitled figure'][
        t
      ],
      w: 1200,
      h: 790,
      things,
    }
  }

  const presets = [
    [
      'Gene expression',
      'pathway',
      'violet',
      [
        ['dna', 'DNA'],
        ['b1318', 'RNA'],
        ['b1155', 'Protein'],
      ],
    ],
    [
      'Immune cells',
      'grid',
      'teal',
      [
        ['tc', 'T cell'],
        ['b357', 'B cell'],
        ['b434', 'Macrophage'],
        ['b366', 'Dendritic cell'],
      ],
    ],
    [
      'Cell culture and imaging',
      'pathway',
      'ocean',
      [
        ['b1242', 'Cell culture'],
        ['b1260', 'Sample preparation'],
        ['b1211', 'Microscopy'],
      ],
    ],
    [
      'Healthy and malignant cells',
      'comparison',
      'berry',
      [
        ['b357', 'B lymphocyte'],
        ['b1330', 'Malignant cell'],
      ],
    ],
    [
      'Organ systems',
      'grid',
      'berry',
      [
        ['b838', 'Brain'],
        ['b922', 'Heart'],
        ['b940', 'Kidney'],
        ['b951', 'Liver'],
      ],
    ],
    [
      'Study cycle',
      'cycle',
      'violet',
      [
        ['b1260', 'Prepare'],
        ['b1211', 'Observe'],
        ['b838', 'Interpret'],
        ['b1284', 'Refine'],
      ],
    ],
  ].map(([name, layout, palette, pairs]) => ({
    name,
    layout,
    palette,
    steps: pairs.map(([icon, label]) => ({ icon, label })),
  }))

  const templates = [
    'car-t',
    'gene-expression',
    'immune-cells',
    'imaging',
    'cell-comparison',
    'organs',
    'study-cycle',
    'organism-to-cell',
    'antibody-expression',
  ].map((id, i) => ({
    id,
    name:
      i === 0
        ? 'CAR-T cell recognition'
        : i === 7
          ? 'From organism to cell'
          : i === 8
            ? 'Antibody expression'
            : presets[i - 1].name,
  }))
  function fromTemplate(key, name) {
    const i = templates.findIndex((t) => t.id === key)
    requireValue(i >= 0, 'Unknown template. Use list_templates to see available IDs.')
    const d =
      i === 0
        ? template(0)
        : i === 7
          ? template(2)
          : i === 8
            ? template(1)
            : compose({ ...presets[i - 1], name: name || presets[i - 1].name })
    if (name) d.name = text(name)
    return d
  }
  return {
    categoryForSource: (category) => lookup.get(category),
    compose,
    search,
    validate,
    templates,
    fromTemplate,
    presets,
    item,
    pic,
    txt,
    line,
    template,
  }
}
