// Shared by the browser editor and command-line vector renderer.
const esc = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c],
  )

function svgThing(o, edit) {
  if (o.hidden) return ''
  const { w, h, color: c, weight: sw = 3 } = o
  let b = ''
  if (o.kind === 'icon' || o.kind === 'image')
    b =
      '<image preserveAspectRatio="none" ' +
      (o.hue ? 'style="filter:hue-rotate(' + o.hue + 'deg)" ' : '') +
      'width="' +
      w +
      '" height="' +
      h +
      '" href="' +
      esc(o.src || art[o.key] || '') +
      '"/>'
  if (o.flip && (o.key || o.src)) b = group('translate(' + w + ' 0) scale(-1 1)', b)
  if (o.kind === 'text')
    b =
      '<text x="' +
      w / 2 +
      '" y="' +
      (h / 2 + o.fs * 0.345) +
      '" text-anchor="middle" fill="' +
      c +
      '" font-style="' +
      (o.italic ? 'italic' : 'normal') +
      '" font-family="Arial,sans-serif" font-weight="' +
      (o.bold ? 700 : 400) +
      '" font-size="' +
      o.fs +
      '">' +
      esc(o.text) +
      '</text>'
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
      '" fill="' +
      c +
      '"/>'
  if (o.kind === 'rect') b = '<rect width="' + w + '" height="' + h + '" rx="6" fill="' + c + '"/>'
  if (['arrow', 'line', 'leader'].includes(o.kind)) {
    let x = o.rx ? w : 0,
      y = o.ry ? h : 0,
      u = w - x,
      v = h - y,
      l = Math.hypot(w, h),
      a = (Math.atan2(v - y, u - x) * 180) / Math.PI
    b = group(
      'translate(' + x + ' ' + y + ') rotate(' + a + ')',
      path('M0 0H' + Math.max(0, l - (o.kind === 'arrow' ? sw * 3 : 0)), 'none', c, sw) +
        (o.kind === 'arrow'
          ? path('M' + l + ' 0l-' + sw * 5 + ' -' + sw * 2.35 + 'v' + sw * 4.7 + 'Z', c)
          : o.kind === 'leader'
            ? cir(l, 0, 4, c)
            : '') +
        (edit ? '<path d="M0 0H' + l + '" fill="none" stroke="transparent" stroke-width="14"/>' : ''),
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
    [...new Set(figure.things.filter((o) => o.key).map((o) => credit(byId[o.key])))].join('\n\n') ||
    'No library icons in this figure.'
  )
}

function exportSvg(figure, transparent = false) {
  return svgDoc(figure, false, transparent).replace(
    '</svg>',
    () => '<desc>' + esc(credits(figure)) + '</desc></svg>',
  )
}
