// Shared by the browser editor and command-line vector renderer.
const esc = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c],
  )

// Two independent control points support arcs and S-shaped bilayers.
function brushCurve(o) {
  const length = Math.hypot(o.w, o.h)
  const [a, b, c, d] = (o.controls || [1 / 3, (2 * (o.bend || 0)) / 3, 2 / 3, (2 * (o.bend || 0)) / 3]).map(
    (v) => v * length,
  )
  const sample = (t) => {
    const u = 1 - t
    return [
      3 * u * u * t * a + 3 * u * t * t * c + t * t * t * length,
      3 * u * u * t * b + 3 * u * t * t * d,
      Math.atan2(
        u * u * b + 2 * u * t * (d - b) - t * t * d,
        u * u * a + 2 * u * t * (c - a) + t * t * (length - c),
      ),
    ]
  }
  return { sample, controls: [a, b, c, d], trace: 'M0 0C' + [a, b, c, d, length, 0].join(' ') }
}
function brushPath(o, stroke, color) {
  const type = o.brush
  const curve = brushCurve(o)
  // Sample by arc length so the repeats do not bunch up on bends.
  const steps = 160,
    dist = [0]
  let prev = curve.sample(0)
  for (let i = 1; i <= steps; i++) {
    const q = curve.sample(i / steps)
    dist.push(dist.at(-1) + Math.hypot(q[0] - prev[0], q[1] - prev[1]))
    prev = q
  }
  const length = dist.at(-1)
  const count = Math.max(
    2,
    Math.min(600, Math.round(length / (stroke * (type === 'helix' ? 1.5 : 3.3) * (o.spacing || 1)))),
  )
  let result = '',
    first = '',
    second = '',
    idx = 1
  const point = (t, offset) => {
    const [x, y, angle] = curve.sample(t)
    return [x - offset * Math.sin(angle), y + offset * Math.cos(angle)].map(
      (x) => Math.round(x * 100) / 100,
    )
  }
  for (let i = 0; i <= count; i++) {
    const at = (i / count) * length
    while (idx < steps && dist[idx] < at) idx++
    const t = (idx - 1 + (at - dist[idx - 1]) / (dist[idx] - dist[idx - 1] || 1)) / steps
    if (type === 'membrane') {
      const [x, y] = point(t, 0)
      const angle = (curve.sample(t)[2] * 180) / Math.PI
      const lipid = path('M-.65 -3.4V-.45M.65 -3.4V-.45', 'none', color, 0.48) + cir(0, -4.7, 1.3, color)
      result += group(
        'translate(' + x + ' ' + y + ') rotate(' + angle + ') scale(' + stroke + ')',
        lipid + group('rotate(180)', lipid),
      )
    } else {
      const d = Math.sin((i * Math.PI) / 7) * 4.2 * stroke
      const a = point(t, d),
        b = point(t, -d)
      first += (i ? 'L' : 'M') + a.join(' ')
      second += (i ? 'L' : 'M') + b.join(' ')
      if (i % 2 === 0)
        result += path('M' + a.join(' ') + 'L' + b.join(' '), 'none', '#91b7ce', stroke * 0.55)
    }
  }
  if (type === 'helix')
    result += path(first, 'none', color, stroke) + path(second, 'none', '#279eaa', stroke)
  return result
}
function traceDrawing(trace) {
  return (
    '<g fill="none" stroke-linecap="round" stroke-width="' +
    trace.width +
    '">' +
    trace.segments
      .map(
        ([color, x, y, ...p]) =>
          '<path stroke="' + color + '" d="M' + x + ' ' + y + 'C' + p.join(' ') + '"/>',
      )
      .join('') +
    '</g>'
  )
}
// Runs cover UTF-16 offsets, matching DOM selection offsets. Store only numeric
// emphasis flags, never HTML or the clipboard's markup.
function baseFlags(o) {
  return (o.bold ? 1 : 0) | (o.italic ? 2 : 0) | (o.underline ? 4 : 0)
}
function textPieces(o) {
  return o.runs?.length ? o.runs : [[0, o.text.length, baseFlags(o)]]
}
function drawTextBox(o) {
  const align = o.align || 'middle',
    x = align === 'start' ? 0 : align === 'end' ? o.w : o.w / 2
  const lines = [[]],
    soft = new Set(o.wraps || [])
  for (const [a, b, style] of textPieces(o)) {
    let chunk = ''
    const flush = () => {
      if (chunk) lines.at(-1).push([chunk, style])
      chunk = ''
    }
    for (let i = a; i < b; i++) {
      if (o.text[i] === '\n') {
        flush()
        lines.push([])
        continue
      }
      if (soft.has(i)) {
        flush()
        lines.push([])
      }
      chunk += o.text[i]
    }
    flush()
  }
  const pitch = o.fs * (o.leading || 1.25)
  const y = (o.h - (lines.length - 1) * pitch) / 2 + o.fs * 0.345
  const family = esc(o.family || 'Arial')
  return lines
    .map((row, i) => {
      const content = row
        .map(([t, f]) => {
          const shift = f & 8 ? 'super' : f & 16 ? 'sub' : 'baseline'
          return (
            '<tspan font-weight="' +
            (f & 1 ? 700 : 400) +
            '" font-style="' +
            (f & 2 ? 'italic' : 'normal') +
            '"' +
            (f & 4 ? ' text-decoration="underline"' : '') +
            (f & 24 ? ' baseline-shift="' + shift + '" font-size="' + o.fs * 0.7 + '"' : '') +
            '>' +
            esc(t) +
            '</tspan>'
          )
        })
        .join('')
      return (
        '<text xml:space="preserve" x="' +
        x +
        '" y="' +
        (y + i * pitch) +
        '" text-anchor="' +
        align +
        '" fill="' +
        o.color +
        '" font-family="' +
        family +
        ',sans-serif" font-size="' +
        o.fs +
        '">' +
        content +
        '</text>'
      )
    })
    .join('')
}
function svgThing(o, edit) {
  if (o.hidden) return ''
  const { w, h, color: c, weight: sw = 3 } = o
  let b = ''
  if (o.kind === 'icon' || o.kind === 'image') {
    // Stretch the whole SVG viewport, including artwork with its own viewBox ratio.
    const intrinsic = o.key && typeof byId !== 'undefined' ? byId[o.key] : null
    const iw = intrinsic?.w || w,
      ih = intrinsic?.h || h
    b =
      '<image preserveAspectRatio="none" ' +
      (o.hue ? 'style="filter:hue-rotate(' + o.hue + 'deg)" ' : '') +
      'width="' +
      iw +
      '" height="' +
      ih +
      '" href="' +
      esc(o.src || art[o.key] || '') +
      '"/>'
    if (intrinsic && iw && ih) b = group('scale(' + w / iw + ' ' + h / ih + ')', b)
  }
  if (o.trace) b = group('scale(' + w / 256 + ' ' + h / 256 + ')', traceDrawing(o.trace))
  if (o.flip && (o.key || o.src)) b = group('translate(' + w + ' 0) scale(-1 1)', b)
  if (o.flipY && (o.key || o.src)) b = group('translate(0 ' + h + ') scale(1 -1)', b)
  if (o.kind === 'text') b = drawTextBox(o)
  const appearance =
    ' fill="' +
    (o.noFill ? 'none' : c) +
    '" stroke="' +
    (o.stroke || 'none') +
    '" stroke-width="' +
    sw +
    '"'
  if (o.kind === 'ellipse')
    b =
      '<ellipse cx="' +
      w / 2 +
      '" cy="' +
      h / 2 +
      '" rx="' +
      w / 2 +
      '" ry="' +
      h / 2 +
      '"' +
      appearance +
      '/>'
  if (o.kind === 'rect')
    b = '<rect width="' + w + '" height="' + h + '" rx="' + (o.radius ?? 6) + '"' + appearance + '/>'
  if (['arrow', 'line', 'leader'].includes(o.kind)) {
    let x = o.rx ? w : 0,
      y = o.ry ? h : 0,
      u = w - x,
      v = h - y,
      l = Math.hypot(w, h),
      a = (Math.atan2(v - y, u - x) * 180) / Math.PI
    const curve = (o.bend || 0) * l,
      angle = (Math.atan2(2 * curve, l) * 180) / Math.PI
    const trace = o.brush ? brushCurve(o).trace : 'M0 0Q' + l / 2 + ' ' + curve + ' ' + l + ' 0'
    const tip =
      o.tip === 'bar'
        ? path('M0 ' + -sw * 3 + 'V' + sw * 3, 'none', c, sw)
        : o.tip === 'open'
          ? path('M' + -sw * 4 + ' ' + -sw * 2 + 'L0 0L' + -sw * 4 + ' ' + sw * 2, 'none', c, sw)
          : path('M0 0l-' + sw * 5 + ' -' + sw * 2.35 + 'v' + sw * 4.7 + 'Z', c)
    b = group(
      'translate(' + x + ' ' + y + ') rotate(' + a + ')',
      (o.brush ? brushPath(o, sw, c) : path(trace, 'none', c, sw)) +
        (o.kind === 'arrow'
          ? group('translate(' + l + ' 0) rotate(' + -angle + ')', tip) +
            (o.tip === 'double' ? group('rotate(' + (180 + angle) + ')', tip) : '')
          : o.kind === 'leader'
            ? cir(l, 0, 4, c)
            : '') +
        (edit ? path(trace, 'none', 'transparent', Math.max(14, o.brush ? sw * 10 : sw)) : ''),
    )
  }
  if (o.dashed) b = b.replace('<path ', '<path stroke-dasharray="' + sw * 3 + ' ' + sw * 2 + '" ')
  const hit =
    edit && !['line', 'leader', 'arrow'].includes(o.kind)
      ? '<rect class="hit" width="' + w + '" height="' + h + '"/>'
      : ''
  return (
    '<g transform="translate(' +
    o.x +
    ' ' +
    o.y +
    ') rotate(' +
    o.rot +
    ' ' +
    w / 2 +
    ' ' +
    h / 2 +
    ')" ' +
    (edit ? (o.locked ? 'pointer-events="none" ' : 'class="obj" data-id="' + o.id + '" ') : '') +
    'opacity="' +
    o.opacity +
    '">' +
    b +
    hit +
    '</g>'
  )
}
function svgDoc(d, edit = false, transparent = false) {
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" width="' +
    d.w +
    '" height="' +
    d.h +
    '" viewBox="0 0 ' +
    d.w +
    ' ' +
    d.h +
    '">' +
    (!edit && !transparent ? '<rect width="100%" height="100%" fill="white"/>' : '') +
    d.things.map((o) => svgThing(o, edit)).join('') +
    (edit ? handles() : '') +
    '</svg>'
  )
}

function credit(o) {
  if (o?.reactome)
    return (
      o.name +
      ' · ' +
      o.author +
      ' · Reactome (' +
      o.reactome +
      '), CSHL, OICR and EBI · https://reactome.org/icon-lib · https://github.com/reactome/reactome_illustrations/blob/main/icons/' +
      o.reactome +
      '.svg · CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ · scaled for the figure, may be rotated, flipped or recolored.'
    )
  if (o?.health)
    return (
      o.name +
      ' · Health Icons (CC0), recolored · https://healthicons.org/ · https://creativecommons.org/publicdomain/zero/1.0/'
    )
  if (o?.pdb)
    return (
      o.name +
      ' · Cellfolio schematic of protein Cα traces, from PDB ' +
      o.pdb +
      ' (CC0). Selected chains, domains or complexes may be shown. Original structure and citation at https://www.rcsb.org/structure/' +
      o.pdb
    )
  if (!o?.path) return 'Cellfolio original artwork'
  const link =
    o.license === 'cc-0'
      ? 'https://creativecommons.org/publicdomain/zero/1.0/'
      : 'https://creativecommons.org/licenses/by/' + o.license.slice(-3) + '/'
  return (
    o.name +
    ' by ' +
    o.author +
    ' ' +
    (authors[o.author] || '') +
    ' · ' +
    o.license.toUpperCase() +
    ' ' +
    link +
    ' · via Bioicons https://github.com/duerrsimon/bioicons/blob/main/static/icons/' +
    o.path.split('/').map(encodeURIComponent).join('/') +
    ' · placed in figure, may be scaled, rotated or adjusted for color or opacity.'
  )
}
function credits(figure = doc) {
  return (
    [
      ...new Set(
        figure.things
          .filter((o) => o.key || o.iconName)
          .map((o) =>
            o.key
              ? credit(byId[o.key])
              : o.iconName +
                (o.pdbCode
                  ? ' · Cellfolio Cα trace from https://www.rcsb.org/structure/' +
                    o.pdbCode +
                    ' (CC0), first model, selected chains.'
                  : o.trace
                    ? ' · Cα trace from user-provided coordinates.'
                    : ' · User-supplied image. Check source permissions.'),
          ),
      ),
    ].join('\n\n') || 'No library icons in this figure.'
  )
}

function exportSvg(figure, transparent = false) {
  return svgDoc(figure, false, transparent).replace(
    '</svg>',
    () => '<desc>' + esc(credits(figure)) + '</desc></svg>',
  )
}
