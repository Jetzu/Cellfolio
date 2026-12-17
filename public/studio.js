const $ = (s) => document.querySelector(s),
  $$ = (s) => Array.from(document.querySelectorAll(s))
const ico = (n) => '<i data-lucide="' + n + '"></i>',
  sep = '<span class="sep"></span>',
  icons = () => lucide.createIcons()
function btn(a, i, label = '', title = '', cls = '') {
  return (
    '<button data-a="' +
    a +
    '" class="' +
    cls +
    '" ' +
    (title ? 'title="' + esc(title) + '" aria-label="' + esc(title) + '"' : '') +
    '>' +
    (i ? ico(i) : '') +
    label +
    '</button>'
  )
}
let timer
function toast(s) {
  clearTimeout(timer)
  $('#toast').textContent = s
  $('#toast').hidden = false
  timer = setTimeout(() => ($('#toast').hidden = true), 3200)
}
const id = () => crypto.randomUUID(),
  nameOf = (o) =>
    o.label ||
    o.name
      .replaceAll('_', ' ')
      .replaceAll('-', ' ')
      .replace(/^./, (s) => s.toUpperCase())
const priority = [
  'tc',
  'tum',
  'b357',
  'b434',
  'b366',
  'b380',
  'igg',
  'dna',
  'mito',
  'vir',
  'b1223',
  'b1604',
  'b922',
  'b838',
  'b940',
  'b468',
  'b1154',
  'b583',
  'car',
  'ag',
  'gran',
  'cargo',
]
const assets = [...own, ...bio],
  byId = Object.fromEntries(assets.map((o) => [o.id, o]))
const engine = createEngine(assets)
const categories = [...new Set(assets.map((o) => o.category))].sort(),
  ordered = [...priority.map((k) => byId[k]), ...assets.filter((o) => !priority.includes(o.id))]
let packs = {}
async function loadIcon(k) {
  if (art[k]) return art[k]
  const n = byId[k].pack
  if (!packs[n])
    packs[n] = (async () => {
      let r = await fetch('icons/' + n + '.bin')
      if (!r.ok) throw Error('Missing artwork')
      const data = await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json()
      for (const [key, svg] of Object.entries(data))
        art[key] =
          'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(framedArtwork(svg, byId[key]?.frame))
    })()
  try {
    await packs[n]
    return art[k]
  } catch (e) {
    delete packs[n]
    throw e
  }
}
const { item, pic, txt, line, template } = engine
let doc = template(0),
  sel = [],
  past = [],
  future = [],
  panel = innerWidth > 900 ? 'icons' : '',
  zoom = 1,
  scale = 1,
  dx = 0,
  dy = 0,
  mode = 'select',
  query = '',
  cat = '',
  simpleOnly = false,
  favOnly = false,
  favs = [],
  uploads = [],
  clip = [],
  drag = null,
  ready = false
try {
  doc = JSON.parse(localStorage.cellfolio_v1 || 'null') || doc
  favs = JSON.parse(localStorage.cfFav || '[]')
  uploads = JSON.parse(localStorage.cfUploads || '[]')
} catch {}
const current = () => doc.things.filter((o) => sel.includes(o.id)),
  one = () => current()[0],
  clone = structuredClone
const status = (s) => {
  $('#save').innerHTML = ico(s === 'Saved' ? 'cloud' : 'cloud-off') + s
  $('#save').title = s === 'Saved' ? 'Saved locally on this device' : 'Export a project file to save'
  icons()
}
function save() {
  if (ready) markEdited()
  try {
    localStorage.cellfolio_v1 = JSON.stringify(doc)
    status('Saved')
  } catch {
    status('Unsaved')
    toast('Storage full. Download your project to keep changes.')
  }
}
function snapshot() {
  past.push(clone(doc))
  if (past.length > 60) past.shift()
  future = []
}
function finish() {
  paint()
  save()
  if (panel === 'layers') panelUI()
  updateContext()
}
function change(fn) {
  snapshot()
  fn()
  finish()
}
function historyStep(redo) {
  let a = redo ? future : past,
    b = redo ? past : future
  if (!a.length) return
  b.push(doc)
  doc = a.pop()
  sel = []
  fit()
  finish()
}
function rename() {
  let el = $('#name')
  el.value = doc.name
  el.style.width = Math.max(100, doc.name.length * 8.6 + 25) + 'px'
}
function canvas() {
  geo.connect(doc.things)
  const { clientWidth: w, clientHeight: h } = $('#stage')
  scale =
    Math.max(0.02, Math.min((w - (w < 570 ? 28 : Math.min(124, w * 0.122))) / doc.w, (h - 176) / doc.h)) *
    zoom
  const W = doc.w * scale,
    H = doc.h * scale
  Object.assign($('#paper').style, {
    left: (w - W) / 2 + dx + 'px',
    top: (h - H) / 2 + dy + 7 + 'px',
    width: W + 'px',
    height: H + 'px',
  })
  $('#paper').style.backgroundSize = 20 * scale + 'px ' + 20 * scale + 'px'
  $('#paper').innerHTML = svgDoc(doc, true)
  if (typeSession) positionEditor()
  $('#percent').textContent = Math.round(100 * scale) + '%'
  $('#stage').style.cursor = mode === 'hand' ? 'grab' : mode === 'select' ? 'default' : 'crosshair'
  $('#stage').className = mode
}
function fit() {
  zoom = 1
  dx = dy = 0
  canvas()
}
function paint() {
  if (panel === 'brushes') brushPanel()
  if (panel === 'arrange') inspector()
  canvas()
  rename()
  $('[data-a=undo]').disabled = !past.length
  $('[data-a=redo]').disabled = !future.length
  $('#size').innerHTML = ico('scan') + doc.w + ' × ' + doc.h + ' px'
  const o = one()
  $('#options').innerHTML = !o
    ? ''
    : selectionLabel(o) +
      btn(
        'align',
        'sliders-horizontal',
        'Arrange',
        'Position, size and alignment',
        panel === 'arrange' ? 'active' : '',
      ) +
      sep +
      (sel.length > 1 || !isLine(o)
        ? btn(
            'ratio',
            lockRatio ? 'link' : 'unlink',
            lockRatio ? 'Keep ratio' : 'Free size',
            lockRatio ? 'Proportional resize · switch to free' : 'Free resize · lock proportions',
            'toolCaption ' + (lockRatio ? 'active' : ''),
          )
        : '') +
      advancedOptions(o) +
      (sel.length === 1 && ['icon', 'image'].includes(o.kind)
        ? btn('crop', 'crop', 'Crop', 'Crop or mask artwork', 'toolCaption')
        : '') +
      (sel.length === 1 && o.kind === 'icon'
        ? btn('repeatIcon', 'paintbrush', 'Brush', 'Repeat this icon on a path', 'toolCaption')
        : '') +
      (sel.length === 1 && o.kind === 'strand'
        ? btn('editBrush', 'paintbrush', 'Edit brush', 'Edit points and pattern', 'toolCaption')
        : '') +
      (sel.length === 1 && o.src && !o.trace
        ? btn(
            'reuseImage',
            'palette',
            'Restyle',
            'Change illustration style and save to My icons',
            'toolCaption',
          )
        : '') +
      (sel.length === 1
        ? (o.kind === 'text'
            ? btn('edit', 'pencil', 'Edit text', 'Edit text and formatting', 'toolCaption') +
              '<input title="Font size" id="font" type="number" min="6" max="200" value="' +
              Math.round(o.fs) +
              '">' +
              btn('bold', 'bold', '', 'Bold', o.bold ? 'active' : '')
            : '') +
          (o.color ? '<input id="color" aria-label="Color" type="color" value="' + o.color + '">' : '') +
          (o.key
            ? btn('info', 'info', '', 'Icon & license') + labeledSlider('hue', 'Hue', o.hue || 0, 360, '°')
            : '') +
          btn(
            'rotate',
            'rotate-cw',
            '<span>Rotate<br>' + Math.round(o.rot % 360) + '°</span>',
            'Rotate 15°',
            'rotateLabeled',
          ) +
          labeledSlider('opacity', 'Opacity', o.opacity * 100, 100, '%') +
          sep
        : '') +
      btn('front', 'bring-to-front', 'Front', 'Bring to front', 'toolCaption') +
      btn('back', 'send-to-back', 'Back', 'Send to back', 'toolCaption') +
      btn('duplicate', 'copy-plus', 'Copy', 'Duplicate', 'toolCaption') +
      btn('delete', 'trash-2', 'Delete', 'Delete', 'toolCaption')
  icons()
}
function selectionName(o) {
  const n = sel.length
  const name =
    n > 1
      ? o.group && current().every((v) => v.group === o.group)
        ? 'Group · ' + n
        : n + ' selected'
      : o.iconName ||
        (o.key
          ? (o.kind === 'strand' ? 'Brush · ' : '') + nameOf(byId[o.key])
          : o.text ||
            {
              rect: 'Rectangle',
              image: 'Image',
              ellipse: 'Ellipse',
              arrow: 'Arrow',
              leader: 'Callout',
              line: o.brush === 'helix' ? 'DNA helix' : o.brush === 'membrane' ? 'Lipid bilayer' : 'Line',
            }[o.kind] ||
            o.kind)
  return name
}
function selectionLabel(o) {
  const name = selectionName(o)
  return '<span class="selectionLabel" title="' + esc(name) + '">' + esc(name) + '</span>'
}
function labeledSlider(key, label, v, max, unit) {
  return (
    '<label class="toolSlider"><span>' +
    label +
    ' <output>' +
    Math.round(v) +
    unit +
    '</output></span><input id="' +
    key +
    '" aria-label="' +
    label +
    '" type="range" min="0" max="' +
    max +
    '" value="' +
    Math.round(v) +
    '" data-unit="' +
    unit +
    '"></label>'
  )
}
$('#options').oninput = (e) => {
  const field = e.target
  if (field.type === 'range')
    field.parentElement.querySelector('output').textContent = field.value + field.dataset.unit
}
const tabs = [
  ['icons', 'blocks', 'Icons'],
  ['arrange', 'sliders-horizontal', 'Arrange'],
  ['assistant', 'sparkles', 'Assistant'],
  ['templates', 'layout-template', 'Templates'],
  ['text', 'type', 'Text'],
  ['brushes', 'paintbrush', 'Brushes'],
  ['shapes', 'square-dashed', 'Shapes'],
  ['personal', 'image-plus', 'My icons'],
  ['uploads', 'upload', 'Uploads'],
  ['layers', 'layers', 'Layers'],
  ['projects', 'folder-open', 'Projects'],
]
function toolbar() {
  $('#bar').innerHTML =
    btn('mode-select', 'mouse-pointer-2', '', 'Select (V)', mode === 'select' ? 'active' : '') +
    btn('mode-hand', 'hand', '', 'Pan (H)', mode === 'hand' ? 'active' : '') +
    sep +
    [
      ['text', 'type', 'Add text (T)'],
      ['rect', 'square', 'Rectangle (R)'],
      ['ellipse', 'circle', 'Ellipse (O)'],
      ['line', 'minus', 'Line (L)'],
      ['arrow', 'move-up-right', 'Arrow (A)'],
    ]
      .map(([m, i, s]) => btn('mode-' + m, i, '', s, mode === m ? 'active' : ''))
      .join('') +
    sep +
    btn('brushTool', 'paintbrush', '', 'Draw a brush (B)', mode === 'strand' ? 'active' : '') +
    btn('upload', 'image-plus', '', 'Upload image') +
    btn('guides', 'magnet', '', 'Smart guides (hold Ctrl or ⌘ to bypass)', smart ? 'active' : '') +
    btn('grid', 'grid-3x3', '', 'Snap to grid', snap ? 'active' : '') +
    sep +
    btn('builder', 'sparkles', '<span>Build</span>', 'Build a figure', 'buildBtn')
  icons()
}
function tool(t) {
  mode = t
  sel = []
  paint()
  toolbar()
}
function panelUI() {
  if (mode === 'strand' && panel !== 'brushes') {
    mode = 'select'
    toolbar()
  }
  $('aside').hidden = !panel
  $('#nav').innerHTML = tabs
    .map(([key, i, n]) => btn('panel-' + key, i, n, n, panel === key ? 'active' : ''))
    .join('')
  let p = $('#panel')
  if (!panel) {
    p.innerHTML = ''
    icons()
    canvas()
    return
  }
  let title = panel === 'icons' ? 'Icon library' : tabs.find((a) => a[0] === panel)[2]
  p.innerHTML =
    '<div class="row"><h2>' +
    title +
    '</h2>' +
    btn('collapse', 'panel-left-close', '', 'Collapse sidebar') +
    '</div>'
  if (panel === 'arrange') {
    p.insertAdjacentHTML('beforeend', '<div id="inspector" class="scroll"></div>')
    inspector()
  } else if (panel === 'assistant') chatPanel(p)
  else if (panel === 'icons') {
    p.insertAdjacentHTML(
      'beforeend',
      '<div class="field">' +
        ico('search') +
        '<input type="search" placeholder="Search ' +
        assets.length.toLocaleString('en-US') +
        ' icons" id="search" aria-label="Search icons" value="' +
        esc(query) +
        '"></div><div class="row"><select id="category" aria-label="Filter by category"><option value="">All categories</option>' +
        libraryCategories
          .map(
            (c) =>
              '<option value="' +
              esc(c) +
              '" ' +
              (c === cat ? 'selected' : '') +
              '>' +
              esc(c.replaceAll('_', ' ')) +
              '</option>',
          )
          .join('') +
        '</select>' +
        btn('pin', 'pin', '', 'Pin category', 'border') +
        btn('favorites', 'heart', '', 'Favorites', 'border ' + (favOnly ? 'active' : '')) +
        '</div><div class="cellFilter" ' +
        (cat === 'Cells' ? '' : 'hidden') +
        '><button type="button" id="allCells">All cells</button><button type="button" id="simpleCells">Simple cells</button></div><div class="collections">' +
        pins
          .map(
            (key) =>
              '<button data-collection="' +
              esc(key) +
              '" aria-pressed="' +
              (cat === key) +
              '">' +
              esc(key.replaceAll('_', ' ')) +
              ' <small>' +
              assets.filter((a) => a.category === key).length +
              '</small></button>',
          )
          .join('') +
        '</div><div id="results"></div><div class="scroll" id="list"></div>',
    )
    $('#search').oninput = (e) => {
      query = e.target.value
      gallery()
    }
    $('#allCells').onclick = () => {
      simpleOnly = false
      gallery()
    }
    $('#simpleCells').onclick = () => {
      simpleOnly = true
      gallery()
    }
    $('#category').onchange = (e) => {
      cat = e.target.value
      gallery()
    }
    for (const b of $$('[data-collection]'))
      b.onclick = () => {
        cat = cat === b.dataset.collection ? '' : b.dataset.collection
        $('#category').value = cat
        query = ''
        $('#search').value = ''
        gallery()
      }
    gallery()
  } else {
    p.insertAdjacentHTML('beforeend', '<div class="scroll menu" style="margin-top:16px" id="list"></div>')
    const l = $('#list')
    if (panel === 'brushes') brushPanel()
    if (panel === 'templates') templatesUI(l)
    if (panel === 'projects') projectsUI(l)
    if (panel === 'layers') layerUI(l)
    if (panel === 'personal') personalPanel(l)
    if (panel === 'uploads')
      l.innerHTML =
        btn('upload', 'image-plus', 'Upload images', '', 'border') +
        btn('createIcon', 'wand-sparkles', 'Image to icon') +
        '<p class="sub">PNG, JPEG, WebP or SVG. Saved copies include placed images.</p><div class="grid">' +
        uploads
          .map(
            (v, i) =>
              '<div class="tile">' +
              btn('img-' + i, null, '<img alt="Add image" src="' + esc(v.src) + '">') +
              btn('forget-' + i, 'x', '', 'Remove upload', 'star') +
              '</div>',
          )
          .join('') +
        '</div>'
    if (panel === 'shapes')
      l.innerHTML = [
        ['rect', 'square', 'Rectangle'],
        ['ellipse', 'circle', 'Ellipse'],
        ['line', 'minus', 'Line'],
        ['arrow', 'move-up-right', 'Arrow'],
        ['leader', 'git-commit-horizontal', 'Callout line'],
        ['membrane', 'waves', 'Lipid bilayer'],
        ['helix', 'dna', 'DNA double helix'],
      ]
        .map(([a, i, n]) => btn('add-' + a, i, n))
        .join('')
    if (panel === 'text')
      l.innerHTML =
        btn(
          'mode-text',
          'text-cursor-input',
          'Draw text box',
          'Click or drag on the canvas',
          'border wide',
        ) +
        '<p class="sub">Click or drag on the canvas. Double-click text to edit it in place.</p><h3>Text styles</h3>' +
        [
          ['Heading', 46],
          ['Subheading', 34],
          ['Label', 25],
          ['Caption', 18],
        ]
          .map(([n, s]) =>
            btn(
              'word-' + s,
              null,
              '<span style="font-size:' +
                s * 0.68 +
                'px;font-weight:' +
                (s > 30 ? 650 : 400) +
                '">' +
                n +
                '</span>',
            ),
          )
          .join('')
  }
  icons()
  canvas()
}
function gallery() {
  pinControls()
  $('.cellFilter').hidden = cat !== 'Cells'
  $('#allCells').classList.toggle('active', !simpleOnly)
  $('#simpleCells').classList.toggle('active', simpleOnly)
  for (const b of $$('[data-collection]'))
    b.setAttribute('aria-pressed', String(cat === b.dataset.collection))
  let fmt = (s) => s.toLowerCase().replace(/[-_ ]+/g, ' ')
  const words = fmt(query).trim().split(' '),
    results = ordered.filter(
      (o) =>
        (!cat || o.category === cat) &&
        (cat !== 'Cells' || !simpleOnly || o.simple) &&
        (!favOnly || favs.includes(o.id)) &&
        words.every((w) =>
          fmt([o.name, o.tags, o.category, o.label, o.author, o.sourceCategory].join(' ')).includes(w),
        ),
    )
  if (cat === 'Cells' && !simpleOnly)
    results.sort((a, b) => Number(b.simple || false) - Number(a.simple || false))
  if (cat === 'Proteins' || cat === 'Cells')
    results.sort((a, b) => Number(b.sourceCategory === cat) - Number(a.sourceCategory === cat))
  if (query.trim())
    results.sort((a, b) => Number(fmt(nameOf(b)) === fmt(query)) - Number(fmt(nameOf(a)) === fmt(query)))
  let n = 0,
    l = $('#list')
  $('#results').innerHTML =
    '<div class="row"><h3>' +
    (favOnly ? 'Favorites' : query || cat ? 'Results' : 'Featured icons') +
    '</h3><span class="spacer"></span><span class="sub" style="margin-top:7px">' +
    (favOnly || query || cat ? results.length.toLocaleString('en-US') : '') +
    '</span></div>'
  l.innerHTML = results.length
    ? '<div class="grid"></div>'
    : '<p class="sub">' +
      (favOnly
        ? 'Use the heart on an icon to save it here.'
        : 'No matches. Try a different keyword or category.') +
      '</p>' +
      btn('reset', 'refresh-ccw', 'Clear filters')
  l.scrollTop = 0
  function more() {
    if (n >= results.length) return
    const batch = results.slice(n, n + 24)
    n += batch.length
    l.querySelector('.grid').insertAdjacentHTML(
      'beforeend',
      batch
        .map(
          (o) =>
            '<div class="tile">' +
            btn(
              'insert-' + o.id,
              null,
              '<img draggable="true" data-icon="' + o.id + '" alt="' + esc(nameOf(o)) + '">',
              nameOf(o) + ' · ' + o.author + ' · ' + o.license,
            ) +
            btn(
              'fav-' + o.id,
              'heart',
              '',
              'Favorite ' + nameOf(o),
              'star ' + (favs.includes(o.id) ? 'active' : ''),
            ) +
            '<span title="' +
            esc(nameOf(o)) +
            '">' +
            esc(nameOf(o)) +
            '</span></div>',
        )
        .join(''),
    )
    icons()
    batch.forEach(async (o) => {
      const el = l.querySelector('[data-icon="' + o.id + '"]')
      try {
        el.src = await loadIcon(o.id)
      } catch {
        el.alt = 'Retry'
      }
    })
  }
  more()
  l.onscroll = () => {
    if (l.scrollTop + l.clientHeight > l.scrollHeight - 240) more()
  }
}
function inserted(...items) {
  if (innerWidth <= 900) {
    panel = ''
    panelUI()
  }
  mode = 'select'
  toolbar()
  change(() => {
    doc.things.push(...items)
    sel = items.map((o) => o.id)
  })
}
async function addIcon(k, x = doc.w / 2, y = doc.h / 2) {
  const entry = byId[k]
  try {
    const img = new Image()
    img.src = await loadIcon(k)
    await img.decode()
    const view = decodeURIComponent(art[k].split(',').slice(1).join(','))
      .match(/viewBox=["']([^"']+)/i)?.[1]
      ?.trim()
      .split(/[ ,]+/)
      .map(Number)
    const r = entry.w
      ? entry.w / entry.h
      : view?.[2] / view?.[3] || img.naturalWidth / img.naturalHeight || 1
    const d = 0.22 * Math.min(doc.w, doc.h)
    inserted(pic(k, x, y, d * Math.min(1, r), d * Math.min(1, 1 / r)))
  } catch {
    toast('Could not load this icon. Try another.')
  }
}
function shape(m, x, y, u, v) {
  if (['membrane', 'helix'].includes(m))
    return { ...line(x, y, u, v, 'line', m === 'helix' ? '#6c58c5' : '#3e94ad', 3), brush: m }
  if (['line', 'arrow', 'leader'].includes(m)) return line(x, y, u, v, m, '#343857', 4)
  return item(m, Math.min(x, u), Math.min(y, v), Math.abs(u - x), Math.abs(v - y), {
    color: m === 'rect' ? '#d8dcf9' : '#8ad6d4',
  })
}
function defaultShape(m, x = doc.w / 2, y = doc.h / 2) {
  let d = Math.min(doc.w, doc.h) * 0.105,
    h = m === 'rect' ? d * 0.65 : m === 'ellipse' ? d : 0
  return shape(m, x - d, y - h, x + d, y + h)
}
function pos(e) {
  const b = $('#paper').getBoundingClientRect()
  return [(e.clientX - b.left) / scale, (e.clientY - b.top) / scale]
}
function setSelection(a) {
  sel = a
  paint()
  if (panel === 'layers') panelUI()
  updateContext()
}
const stage = $('#stage')
stage.onpointerdown = (e) => {
  if (drag || typeSession) return
  // macOS may translate Control + primary click to a secondary button event.
  if (e.button === 2) {
    const target = e.target.closest('[data-id]')
    if (e.ctrlKey && target && mode === 'select') {
      e.preventDefault()
      lastClick = null
      selectItem(target.dataset.id, true)
    }
    return
  }
  const [x, y] = pos(e),
    node = e.target.closest('[data-id]'),
    handle = e.target.dataset.h
  const d = { x, y, sx: e.clientX, sy: e.clientY, dx, dy, mode }
  if (mode === 'hand' || e.button === 1 || spaceDown) d.mode = 'pan'
  else if (mode === 'select') {
    if (handle != null) {
      d.mode = handle.startsWith('curve') ? 'curve' : handle === 'turn' ? 'turn' : 'resize'
      d.handle = d.mode === 'curve' ? handle : +handle
    } else if (node) {
      const k = node.dataset.id
      if (e.shiftKey || e.altKey || e.ctrlKey || e.metaKey) {
        lastClick = null
        d.toggle = k
        d.prior = sel.slice()
      }
      if (!sel.includes(k) && !d.toggle) selectItem(k, false)
      d.mode = 'move'
      d.copy = e.altKey
      if (
        lastClick?.id === k &&
        Date.now() - lastClick.time < 370 &&
        sel.length === 1 &&
        one()?.kind === 'text'
      ) {
        editText(one())
        lastClick = null
        return
      }
      lastClick = d.toggle ? null : { id: k, time: Date.now() }
    } else {
      d.mode = 'marquee'
      d.prior = sel.slice()
      d.add = e.shiftKey || e.ctrlKey || e.metaKey
      d.subtract = e.altKey
      if (!d.add && !d.subtract) setSelection([])
    }
  } else if (!e.target.closest('#paper')) return
  if (d.toggle && !sel.includes(d.toggle)) {
    const groupIds = friends(d.toggle)
    d.dragIds = groupIds
    d.orig = clone(doc.things.filter((o) => groupIds.includes(o.id)))
  } else d.orig = clone(current())
  if (d.orig.length) d.box = geo.box(d.orig)
  if (d.mode === 'move')
    d.targets = [
      { x: 0, y: 0, w: doc.w, h: doc.h },
      ...geo.units(doc.things.filter((o) => !(d.dragIds || sel).includes(o.id) && !o.hidden && !o.from)),
    ]

  drag = d
  stage.setPointerCapture(e.pointerId)
}
let lastClick,
  spaceDown = false
stage.onpointermove = (e) => {
  if (!drag) return
  let d = drag,
    [x, y] = pos(e),
    a = x - d.x,
    b = y - d.y
  if (d.mode === 'pan') {
    dx = d.dx + e.clientX - d.sx
    dy = d.dy + e.clientY - d.sy
    canvas()
    return
  }
  if (!d.moved && Math.hypot(a, b) * scale < 3) return
  if (d.mode === 'marquee') {
    d.moved = true
    d.end = [x, y]
    sel = geo.marquee(doc.things, [d.x, d.y], d.end, d.add || d.subtract ? d.prior : [], d.subtract)
    canvas()
    return
  }
  if (d.mode === 'text') {
    let box = $('#textDraft')
    if (!box) {
      box = document.createElement('div')
      box.id = 'textDraft'
      stage.append(box)
    }
    const page = $('#paper')
    Object.assign(box.style, {
      left: page.offsetLeft + Math.min(d.x, x) * scale + 'px',
      top: page.offsetTop + Math.min(d.y, y) * scale + 'px',
      width: Math.abs(x - d.x) * scale + 'px',
      height: Math.abs(y - d.y) * scale + 'px',
    })
    return
  }
  if (!d.moved && d.dragIds) sel = d.dragIds
  if (d.mode === 'move' && snap && !e.ctrlKey && !e.metaKey) {
    const p = d.orig[0]
    a = Math.round((p.x + a) / 20) * 20 - p.x
    b = Math.round((p.y + b) / 20) * 20 - p.y
  }
  if (!d.moved && d.mode !== 'text') {
    d.redo = future
    snapshot()
    d.moved = true
    if (d.copy) {
      const copies = duplicateItems(d.orig)
      doc.things.push(...copies)
      sel = copies.map((o) => o.id)
    }
    if (['move', 'resize', 'turn'].includes(d.mode))
      for (const o of current()) {
        if (o.from && !(sel.includes(o.from) && sel.includes(o.to))) {
          delete o.from
          delete o.to
        }
      }
  }
  if (d.mode === 'move') {
    const horizontal = Math.abs(a) > Math.abs(b)
    if (e.shiftKey) {
      if (horizontal) b = 0
      else a = 0
    }
    d.guides = []
    if (smart && !snap && !e.ctrlKey && !e.metaKey) {
      for (const axis of ['x', 'y']) {
        if (e.shiftKey && (axis === 'x') !== horizontal) continue
        const hit = geo.guide(d.box, d.targets, axis, axis === 'x' ? a : b, 5 / scale)
        if (hit) {
          if (axis === 'x') a += hit.diff
          else b += hit.diff
          d.guides.push({ axis, ...hit })
        }
      }
    }
    current().forEach((o, i) => {
      o.x = d.orig[i].x + a
      o.y = d.orig[i].y + b
    })
  } else if (d.mode === 'curve') {
    shapeBrush(d, x, y)
  } else if (d.mode === 'turn' || (d.mode === 'resize' && d.orig.length > 1)) {
    transformDrag(d, x, y, e.shiftKey)
  } else if (d.mode === 'resize') {
    const o = one(),
      p = d.orig[0]
    const proportional = d.handle < 4 && (isLine(p) ? e.shiftKey : lockRatio !== e.shiftKey)
    Object.assign(o, geo.resizedBox(p, d.handle, a, b, proportional))
    if (p.unit) o.unit = proportional ? Math.max(1, Math.min(1000, (p.unit * o.w) / p.w)) : p.unit
    if (p.fs) {
      o.fs = proportional ? (p.fs * o.w) / p.w : p.fs
      if (!proportional) reflowText(o)
      else o.lines = p.lines
    }
  } else if (d.mode !== 'text') {
    if (e.shiftKey) {
      if (['line', 'arrow', 'leader', 'membrane', 'helix'].includes(d.mode)) {
        const theta = (Math.round((Math.atan2(b, a) * 4) / Math.PI) * Math.PI) / 4
        x = d.x + Math.cos(theta) * Math.hypot(a, b)
        y = d.y + Math.sin(theta) * Math.hypot(a, b)
      } else {
        const side = Math.max(Math.abs(a), Math.abs(b))
        x = d.x + Math.sign(a || 1) * side
        y = d.y + Math.sign(b || 1) * side
      }
    }
    const tmp = shape(d.mode, d.x, d.y, x, y)
    if (d.tmp) doc.things.pop()
    d.tmp = tmp
    doc.things.push(tmp)
  }
  canvas()
}
stage.onpointercancel = stage.onpointerup = (e) => {
  const d = drag
  if (!d) return
  if (e.type === 'pointercancel') return cancelDrag()
  drag = null
  if (d.toggle && !d.moved) {
    selectItem(d.toggle, true)
    return
  }
  if (d.mode === 'marquee') {
    setSelection(sel)
    return
  }
  if (d.mode === 'pan') return
  if (d.mode === 'text') {
    tool('select')
    const [u, v] = pos(e)
    $('#textDraft')?.remove()
    if (Math.abs(u - d.x) * scale >= 10)
      editText(null, Math.min(u, d.x), Math.min(v, d.y), 28, { w: Math.abs(u - d.x), h: Math.abs(v - d.y) })
    else editText(null, d.x, d.y, 28, { w: Math.min(300, doc.w * 0.5), h: 0 })
    return
  }
  if (!['move', 'resize', 'turn', 'curve'].includes(d.mode)) {
    if (!d.tmp) {
      inserted(defaultShape(d.mode, d.x, d.y))
      return
    }
    sel = [d.tmp.id]
    mode = 'select'
    toolbar()
  }
  if (d.moved) {
    lastClick = null
    finish()
  }
}
document.addEventListener('dragstart', (e) => {
  if (e.target.dataset.icon) e.dataTransfer.setData('text/cellfolio', e.target.dataset.icon)
})
stage.ondragover = (e) => e.preventDefault()
stage.ondrop = (e) => {
  e.preventDefault()
  let k = e.dataTransfer.getData('text/cellfolio')
  if (byId[k]) addIcon(k, ...pos(e))
  else if (e.dataTransfer.files.length) upload(e.dataTransfer.files)
}
stage.onwheel = (e) => {
  e.preventDefault()
  zoom = Math.max(0.2, Math.min(5, zoom * Math.exp(-e.deltaY * 0.0015)))
  canvas()
}
const dialog = $('#dialog'),
  popup = $('#popup')
function modal(title, body, ok, fn) {
  dialog.innerHTML =
    '<form><div class="row"><h2>' +
    esc(title) +
    '</h2><button type="button" data-a="close" title="Close">' +
    ico('x') +
    '</button></div>' +
    body +
    (ok ? '<button class="primary">' + ok + '</button>' : '') +
    '</form>'
  dialog.querySelector('form').onsubmit = (e) => {
    e.preventDefault()
    fn?.()
    dialog.close()
  }
  icons()
  dialog.showModal()
}
function download(data, type, ext, name = doc.name) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type }))
  a.download = (name.replace(/[^\w -]/g, '').trim() || 'Figure') + '.' + ext
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 10000)
}
async function output(kind, ratio, bg) {
  try {
    if (kind === 'json') return download(JSON.stringify(doc), 'application/json', 'cellfolio')
    if (kind === 'credits') return download(credits(), 'text/plain', 'txt')
    await loadDoc(doc)
    const svg = exportSvg(doc, bg)
    if (kind === 'svg') return download(svg, 'image/svg+xml', 'svg')
    const image = new Image()
    image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
    await image.decode()
    const can = document.createElement('canvas')
    can.width = doc.w * ratio
    can.height = doc.h * ratio
    const ctx = can.getContext('2d')
    ctx.drawImage(image, 0, 0, can.width, can.height)
    const blob = await new Promise((r) => can.toBlob(r))
    if (!blob) throw Error()
    download(blob, 'image/png', 'png')
  } catch {
    toast('Export failed. Try SVG or a lower resolution.')
  }
}
function exportBox() {
  modal(
    'Export figure',
    '<label>File format<select id="format"><option value="png">PNG image</option><option value="svg">SVG vector</option><option value="json">Editable Cellfolio project</option><option value="credits">Artwork credits (.txt)</option></select></label><div id="res">Resolution<select id="ratio">' +
      [1, 2, 3]
        .filter((i) => i * doc.w <= 9000 && i * doc.h <= 9000)
        .map(
          (i) =>
            '<option value="' +
            i +
            '" ' +
            (i === 2 ? 'selected' : '') +
            '>' +
            i +
            '×   ·   ' +
            i * doc.w +
            ' × ' +
            i * doc.h +
            ' px</option>',
        )
        .join('') +
      '</select></div><label id="trans"><input type="checkbox" id="bg"> Transparent background</label><p class="sub">SVG includes credit metadata. For PNG, download artwork credits separately and include required attributions.</p>',
    'Download',
    () => output($('#format').value, +$('#ratio').value, $('#bg').checked),
  )
  $('#format').onchange = (e) => {
    $('#res').hidden = e.target.value !== 'png'
    $('#trans').hidden = !['png', 'svg'].includes(e.target.value)
  }
}
async function loadDoc(d) {
  await Promise.all(d.things.filter((o) => o.key).map((o) => loadIcon(o.key)))
}
async function replaceDoc(d, draftId = id()) {
  try {
    await loadDoc(d)
    if (!(await archiveCurrent())) return
    closeHome()
    past = []
    future = []
    doc = d
    resetChat()
    activeDraft = draftId
    try {
      localStorage.cfActive = activeDraft
    } catch {}
    sel = []
    mode = 'select'
    toolbar()
    if (innerWidth <= 900) panel = ''
    panelUI()
    fit()
    finish()
  } catch {
    toast('Could not load artwork. Please retry.')
  }
}
function valid(d) {
  const num = (n) => Number.isFinite(n) && Math.abs(n) < 100000
  return (
    d &&
    typeof d.name === 'string' &&
    d.name.length <= 100 &&
    [d.w, d.h].every((n) => num(n) && n >= 200 && n <= 5000) &&
    Array.isArray(d.things) &&
    d.things.length < 5000 &&
    d.things.every(
      (o) =>
        o &&
        ['strand', 'icon', 'text', 'image', 'ellipse', 'rect', 'line', 'leader', 'arrow'].includes(
          o.kind,
        ) &&
        [o.x, o.y, o.w, o.h, o.rot, o.opacity].every(num) &&
        o.w >= 0 &&
        o.h >= 0 &&
        (!o.key || Object.hasOwn(byId, o.key)) &&
        (o.kind !== 'icon' || !!o.key) &&
        (o.kind !== 'image' || /^data:image\/(?:png|webp|jpeg);base64,/.test(o.src)) &&
        (o.kind !== 'text' || (num(o.fs) && typeof o.text === 'string')) &&
        (o.hue === undefined || num(o.hue)) &&
        (o.weight === undefined || num(o.weight)) &&
        (o.color === undefined || /^#[a-fA-F0-9]{6}$/.test(o.color)),
    )
  )
}
$('#open').onchange = async (e) => {
  try {
    const d = engine.validate(JSON.parse(await e.target.files[0].text()))
    if (!valid(d)) throw Error()
    const keys = new Map(d.things.map((o) => [o.id, id()]))
    d.things.forEach((o) => {
      o.id = keys.get(o.id)
      if (o.from) {
        o.from = keys.get(o.from)
        o.to = keys.get(o.to)
      }
      if (o.kind !== 'image') delete o.src
    })
    await replaceDoc(d)
  } catch {
    toast('Choose a valid Cellfolio project file.')
  }
  e.target.value = ''
}
function placeImage(i) {
  const { src, w, h } = uploads[i],
    s = Math.min((doc.w * 0.45) / w, (doc.h * 0.45) / h)
  inserted(item('image', (doc.w - w * s) / 2, (doc.h - h * s) / 2, w * s, h * s, { src }))
}
async function upload(files) {
  for (const f of [...files]) {
    try {
      if (f.size > 10000000) throw Error()
      const im = new Image()
      im.src = URL.createObjectURL(f)
      await im.decode()
      URL.revokeObjectURL(im.src)
      const s = Math.min(1, 1800 / Math.max(im.naturalWidth, im.naturalHeight)),
        c = document.createElement('canvas')
      c.width = im.naturalWidth * s
      c.height = im.naturalHeight * s
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height)
      uploads.unshift({ src: c.toDataURL(), w: c.width, h: c.height })
      placeImage(0)
      try {
        localStorage.cfUploads = JSON.stringify(uploads)
      } catch {
        toast('Image added for this session. Save your project file.')
      }
    } catch {
      toast('Choose an image under 10 MB.')
    }
  }
  if (panel === 'uploads') panelUI()
}
$('#upload').onchange = (e) => {
  upload(e.target.files)
  e.target.value = ''
}
function pasteItems(arr) {
  if (arr.length) inserted(...duplicateItems(arr))
}
const acts = {
  file: () => {
    popup.innerHTML =
      btn('new', 'file-plus', 'New figure') +
      btn('builder', 'sparkles', 'Build a figure') +
      btn('saveCopy', 'folder-plus', 'Save copy to Projects') +
      btn('print', 'printer', 'Print / Save PDF') +
      btn('open', 'folder-open', 'Open project') +
      btn('project', 'save', 'Save project file') +
      btn('pages', 'scan', 'Canvas size') +
      btn('credits', 'book-open', 'Artwork credits') +
      btn('help', 'circle-help', 'Help and shortcuts')
    popup.style.left = $('#file').getBoundingClientRect().left + 'px'
    popup.style.top = '53px'
    popup.hidden = false
    icons()
  },
  new: () => replaceDoc(template(3)),
  open: () => $('#open').click(),
  project: () => output('json'),
  credits: () =>
    modal(
      'Artwork credits',
      '<textarea readonly>' +
        esc(credits()) +
        '</textarea><p class="sub">Illustrations from <a href="https://bioicons.com" target="_blank" rel="noopener">Bioicons</a> carry their individual licenses. Include the relevant attribution when sharing.</p>',
      'Download credits',
      () => output('credits'),
    ),
  rename: () => $('#name').select(),
  close: () => dialog.close(),
  undo: () => historyStep(false),
  redo: () => historyStep(true),
  pages: () =>
    modal(
      'Canvas size',
      '<label>Width (px)<input id="cw" type="number" min="200" max="5000" value="' +
        doc.w +
        '" required></label><label>Height (px)<input id="ch" type="number" min="200" max="5000" value="' +
        doc.h +
        '" required></label><label><input id="autoscale" type="checkbox" checked> Scale artwork to fit</label>',
      'Resize canvas',
      () =>
        change(() => {
          let w = +$('#cw').value,
            h = +$('#ch').value,
            s = $('#autoscale').checked ? Math.min(w / doc.w, h / doc.h) : 1
          doc.things.forEach((o) => {
            o.x = o.x * s + (w - doc.w * s) / 2
            o.y = o.y * s + (h - doc.h * s) / 2
            o.w *= s
            o.h *= s
            if (o.weight) o.weight *= s
            if (o.fs) o.fs *= s
          })
          doc.w = w
          doc.h = h
          fit()
        }),
    ),
  export: exportBox,
  upload: () => $('#upload').click(),
  collapse: () => {
    panel = ''
    panelUI()
  },
  reset: () => {
    simpleOnly = false
    query = cat = ''
    favOnly = false
    panelUI()
  },
  favorites: () => {
    favOnly = !favOnly
    panelUI()
  },
  fit,
  in: () => {
    zoom = Math.min(5, zoom * 1.14)
    canvas()
  },
  out: () => {
    zoom = Math.max(0.2, zoom / 1.14)
    canvas()
  },
  delete: () => {
    if (sel.length)
      change(() => {
        doc.things = doc.things.filter((o) => !sel.includes(o.id))
        sel = []
      })
  },
  duplicate: () => pasteItems(current()),
  bold: () => changeEmphasis('bold'),
  edit: () => editText(one()),
  rotate: () => change(() => (one().rot = (one().rot + 15) % 360)),
  front: () =>
    change(() => (doc.things = [...doc.things.filter((o) => !sel.includes(o.id)), ...current()])),
  back: () => change(() => (doc.things = [...current(), ...doc.things.filter((o) => !sel.includes(o.id))])),
  info: () =>
    modal(
      nameOf(byId[one().key]),
      '<p class="sub" style="overflow-wrap:anywhere">' + esc(credit(byId[one().key])) + '</p>',
      'View all credits',
      () => setTimeout(acts.credits, 1),
    ),
  help: () =>
    modal(
      'Working in Cellfolio',
      '<p class="sub">Drag right to enclose objects or left to include anything touched. Shift adds to the selection, Option / Alt subtracts. Drag the circular handle to rotate. Right-click a selection to align, distribute or group objects. Drag a side handle to change only width or height. Choose Free or Proportional in Arrange. Double-click text to edit it on the canvas. Enter adds a line, Ctrl or ⌘ + Enter confirms and Escape cancels. Open Arrange to enter dimensions or connect objects.</p><div class="kb"><span>Select / pan</span><b>V / H</b><span>Pattern brush</span><b>B</b><span>Text / arrow / line</span><b>T / A / L</b><span>Rectangle / ellipse</span><b>R / O</b><span>Duplicate while dragging</span><b>Alt / ⌥</b><span>Constrain movement or angle</span><b>Shift</b><span>Bypass snapping</span><b>Ctrl / ⌘</b><span>Copy / paste style</span><b>⌘ ⌥ C / V</b><span>Multiple selection</span><b>Shift / ⌥ / Ctrl / ⌘ + click</b><span>Group / ungroup</span><b>Ctrl / ⌘ G</b><span>Duplicate</span><b>Ctrl / ⌘ D</b><span>Undo</span><b>Ctrl / ⌘ Z</b><span>Save project</span><b>Ctrl / ⌘ S</b></div><p class="sub">Use Build for automatic layouts. Your canvas autosaves locally. Save a copy to Projects to access it via MCP. Use Layers to lock or hide objects. Uploaded images are rasterized. See File → Artwork credits for license details.</p>',
    ),
}
document.addEventListener('pointerdown', (e) => {
  if (!e.target.closest('#popup,#file')) popup.hidden = true
})
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-a]')
  if (!b) return
  const a = b.dataset.a
  if (a === 'file' && !popup.hidden) {
    popup.hidden = true
    return
  }
  if (b.closest('#popup')) popup.hidden = true
  if (acts[a]) return acts[a]()
  let k = a.slice(a.indexOf('-') + 1)
  switch (a.split('-')[0]) {
    case 'panel':
      if (k === 'brushes' && panel !== k) {
        if (activeBrush()) openPanel(k)
        else startBrush()
        break
      }
      if (mode === 'strand') {
        mode = 'select'
        toolbar()
      }
      panel = panel === k ? '' : k
      panelUI()
      break
    case 'mode':
      tool(k)
      break
    case 'tpl':
      replaceDoc(template(+k))
      break
    case 'insert':
      addIcon(k)
      break
    case 'img':
      placeImage(+k)
      break
    case 'forget':
      uploads.splice(+k, 1)
      try {
        localStorage.cfUploads = JSON.stringify(uploads)
      } catch {}
      panelUI()
      break
    case 'fav':
      favs = favs.includes(k) ? favs.filter((x) => x !== k) : [...favs, k]
      try {
        localStorage.cfFav = JSON.stringify(favs)
      } catch {}
      if (favOnly) gallery()
      else b.classList.toggle('active')
      break
    case 'pick':
      setSelection([k])
      break
    case 'add':
      if (['membrane', 'helix'].includes(k)) {
        tool(k)
        toast('Drag to draw. Hold Shift to constrain the angle.')
        break
      }
      inserted(defaultShape(k))
      break
    case 'word':
      editText(null, doc.w / 2, doc.h / 2, +k)
      break
  }
})
$('#name').onchange = (e) => change(() => (doc.name = e.target.value.trim() || 'Untitled figure'))
$('#name').onkeydown = (e) => {
  if (e.key === 'Enter') e.target.blur()
}
$('#options').onchange = (e) => {
  const el = e.target,
    o = one()
  if (!o) return
  change(() => {
    if (el.id === 'font') {
      o.fs = Math.max(6, Math.min(200, +el.value))
      reflowText(o, true)
    } else if (el.id === 'weight') o.weight = Math.max(1, Math.min(30, Number(el.value)))
    else if (el.id === 'color') o.color = el.value
    else if (el.id === 'hue') o.hue = +el.value
    else if (el.id === 'opacity') o.opacity = +el.value / 100
  })
}
document.addEventListener('keydown', (e) => {
  if (typeSession) return
  if (!home.hidden && e.key === 'Escape' && !dialog.open && e.target.tagName !== 'INPUT') {
    if (closeFigureMenu(true)) return
    closeHome()
    return
  }
  if (e.key === 'Escape' && !popup.hidden) {
    popup.hidden = true
    return
  }
  if (drag && e.key === 'Escape') {
    cancelDrag()
    return
  }
  if (!home.hidden || dialog.open || drag || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return
  const k = e.key.toLowerCase(),
    mod = e.ctrlKey || e.metaKey
  if (mod) {
    let fn = {
      x: acts.cut,
      g: toggleGroup,
      '[': e.shiftKey ? acts.back : acts.lower,
      ']': e.shiftKey ? acts.front : acts.raise,
      a: () => setSelection(doc.things.filter((o) => !o.locked && !o.hidden).map((o) => o.id)),
      c: e.altKey ? acts.copyStyle : acts.copy,
      v: e.altKey ? acts.pasteStyle : acts.paste,
      s: acts.project,
      d: acts.duplicate,
      z: e.shiftKey ? acts.redo : acts.undo,
      y: acts.redo,
    }[k]
    if (fn) {
      e.preventDefault()
      fn()
    }
    return
  }
  if (k === 'enter' && sel.length === 1 && one()?.kind === 'text') {
    e.preventDefault()
    editText(one())
    return
  }
  if (k === ' ') {
    e.preventDefault()
    spaceDown = true
  }
  if (k === 'escape') {
    popup.hidden = true
    tool('select')
  }
  if (k === 'delete' || k === 'backspace') acts.delete()
  if (k === 'b') {
    startBrush()
    return
  }
  let m = { v: 'select', h: 'hand', a: 'arrow', l: 'line', r: 'rect', o: 'ellipse', t: 'text' }[k]
  if (m) tool(m)
  if (k.startsWith('arrow') && sel.length) {
    e.preventDefault()
    const step = e.shiftKey ? 10 : 1
    change(() =>
      current().forEach((o) => {
        o.x += step * ((k === 'arrowright') - (k === 'arrowleft'))
        o.y += step * ((k === 'arrowdown') - (k === 'arrowup'))
      }),
    )
  }
})
document.addEventListener('keyup', (e) => {
  if (e.key === ' ') spaceDown = false
})
window.onblur = () => (spaceDown = false)
window.onresize = canvas
function startStudio() {
  panelUI()
  toolbar()
  paint()
  save()
  ready = true
  loadDoc(doc)
    .then(canvas)
    .catch(() => toast('Some artwork could not load. Reload to retry.'))
}
