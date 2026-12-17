const geo = createGeometry()
let smart = true,
  relative = 'selection',
  lockRatio = true,
  styleClip = null
const pageBox = () => ({ x: 0, y: 0, w: doc.w, h: doc.h })
const round = (n) => Math.round(n * 100) / 100
const isLine = (o) => ['arrow', 'line', 'leader'].includes(o.kind)
const libraryCategories = categories
let pins = []
try {
  lockRatio = localStorage.cfScaleMode !== 'free'
  const renamed = new Map(assets.map((o) => [o.sourceCategory, engine.categoryForSource(o.sourceCategory)]))
  for (const [old, key] of [
    ['Lab', 'Lab equipment'],
    ['Health', 'Health & medicine'],
    ['Cell_types', 'Cells'],
    ['Cell_lines', 'Cells'],
  ])
    renamed.set(old, key)
  pins = [
    ...new Set(
      JSON.parse(localStorage.cfCategoryPins || '[]')
        .map((k) => (libraryCategories.includes(k) ? k : renamed.get(k)))
        .filter((k) => libraryCategories.includes(k)),
    ),
  ]
} catch {}
function pinControls() {
  const button = $('[data-a=pin]')
  if (!button) return
  button.disabled = !cat
  button.title = button.ariaLabel = !cat
    ? 'Choose a category to pin'
    : pins.includes(cat)
      ? 'Unpin category'
      : 'Pin category'
  button.classList.toggle('active', pins.includes(cat))
  button.innerHTML = ico(pins.includes(cat) ? 'pin-off' : 'pin')
  icons()
}
function openPanel(key) {
  panel = key
  panelUI()
  paint()
}
function setScaleMode(keep) {
  lockRatio = keep
  try {
    localStorage.cfScaleMode = keep ? 'proportional' : 'free'
  } catch {}
  paint()
}
function handles() {
  if (strokeGesture?.preview) return brushHandles(strokeGesture.preview)
  if (panel === 'brushes' && activeBrush()) return brushHandles(one())
  const list = current()
  const b = list.length === 1 ? list[0] : list.length ? geo.box(list) : null
  const purple = '#714aea',
    r = 5 / scale
  const outline = (o, extra = '') =>
    group(
      'translate(' + o.x + ' ' + o.y + ') rotate(' + (o.rot || 0) + ' ' + o.w / 2 + ' ' + o.h / 2 + ')',
      '<rect width="' +
        o.w +
        '" height="' +
        o.h +
        '" fill="none" pointer-events="none" stroke="' +
        purple +
        '" stroke-width="' +
        1.35 / scale +
        '"/>' +
        extra,
    )
  let html = list.length > 1 ? list.map((o) => outline(o)).join('') : ''
  if (b) {
    const knobs = [
      [0, 0],
      [b.w, 0],
      [0, b.h],
      [b.w, b.h],
      [b.w / 2, -25 / scale],
    ]
    if (list.length > 1 || !isLine(b)) {
      if (b.h * scale > 24) knobs.push([0, b.h / 2, 5], [b.w, b.h / 2, 6])
      if (b.w * scale > 24) knobs.push([b.w / 2, 0, 7], [b.w / 2, b.h, 8])
    }
    html += outline(
      b,
      '<path pointer-events="none" d="M' +
        b.w / 2 +
        ' 0v-' +
        25 / scale +
        '" stroke="' +
        purple +
        '" stroke-width="' +
        1 / scale +
        '"/>' +
        knobs
          .map(
            ([x, y, handle], i) =>
              '<circle data-h="' +
              (i === 4 ? 'turn' : (handle ?? i)) +
              '" cx="' +
              x +
              '" cy="' +
              y +
              '" r="' +
              (i === 4 ? r * 1.16 : r) +
              '" stroke="' +
              purple +
              '" stroke-width="' +
              1.6 / scale +
              '" fill="white" style="cursor:' +
              (handle
                ? handle < 7
                  ? 'ew-resize'
                  : 'ns-resize'
                : i === 4
                  ? 'grab'
                  : i === 0 || i === 3
                    ? 'nwse-resize'
                    : 'nesw-resize') +
              '"/>',
          )
          .join(''),
    )
  }
  if (list.length === 1 && b.brush) {
    const l = Math.hypot(b.w, b.h),
      x = b.rx ? b.w : 0,
      y = b.ry ? b.h : 0
    const [a, c, u, v] = brushCurve(b).controls
    const angle = (Math.atan2(b.h - 2 * y, b.w - 2 * x) * 180) / Math.PI
    const control = (k, x, y) =>
      '<circle data-h="' +
      k +
      '" cx="' +
      x +
      '" cy="' +
      y +
      '" r="' +
      6.5 / scale +
      '" fill="#ffb448" stroke="#743e07" stroke-width="' +
      1.25 / scale +
      '" style="cursor:move"><title>Drag to shape the curve</title></circle>'
    html += group(
      'translate(' +
        b.x +
        ' ' +
        b.y +
        ') rotate(' +
        b.rot +
        ' ' +
        b.w / 2 +
        ' ' +
        b.h / 2 +
        ') translate(' +
        x +
        ' ' +
        y +
        ') rotate(' +
        angle +
        ')',
      '<path d="M0 0L' +
        a +
        ' ' +
        c +
        'M' +
        l +
        ' 0L' +
        u +
        ' ' +
        v +
        '" stroke="#8e5792" stroke-width="' +
        1.5 / scale +
        '" stroke-dasharray="' +
        4 / scale +
        '" fill="none" pointer-events="none"/>' +
        control('curve1', a, c) +
        control('curve2', u, v),
    )
  }
  if (drag?.end) {
    const [x, y] = drag.end
    html +=
      '<rect pointer-events="none" x="' +
      Math.min(drag.x, x) +
      '" y="' +
      Math.min(drag.y, y) +
      '" width="' +
      Math.abs(x - drag.x) +
      '" height="' +
      Math.abs(y - drag.y) +
      '" fill="#7950ed" fill-opacity=".09" stroke="' +
      purple +
      '" stroke-width="' +
      1 / scale +
      '" stroke-dasharray="' +
      (x < drag.x ? 5 / scale : 0) +
      '"/>'
  }
  for (const g of drag?.guides || []) {
    const d = g.axis === 'x' ? 'M' + g.at + ' 0V' + doc.h : 'M0 ' + g.at + 'H' + doc.w
    html +=
      '<path pointer-events="none" d="' +
      d +
      '" stroke="#df348c" stroke-width="' +
      1.2 / scale +
      '" stroke-dasharray="' +
      4 / scale +
      '"/>'
  }
  return html
}
function transformDrag(d, x, y, shift) {
  const b = d.box,
    cx = b.x + b.w / 2,
    cy = b.y + b.h / 2
  if (d.mode === 'turn') {
    let angle = ((Math.atan2(y - cy, x - cx) - Math.atan2(d.y - cy, d.x - cx)) * 180) / Math.PI
    const base = d.orig.length === 1 ? d.orig[0].rot : 0
    if (shift) angle = Math.round((base + angle) / 15) * 15 - base
    geo.transform(current(), d.orig, b, 1, angle, [cx, cy])
  } else {
    const proportional = d.handle < 4 && lockRatio !== shift
    const next = geo.resizedBox(b, d.handle, x - d.x, y - d.y, proportional)
    if (proportional)
      geo.transform(current(), d.orig, b, next.w / (b.w || 1), 0, [
        next.x + next.w / 2,
        next.y + next.h / 2,
      ])
    else {
      geo.stretch(current(), d.orig, b, next)
      current()
        .filter((o) => o.kind === 'text')
        .forEach((o) => reflowText(o))
    }
  }
}
function cancelDrag() {
  $('#textDraft')?.remove()
  const d = drag
  drag = null
  if (d.mode === 'marquee') sel = d.prior
  else if (d.mode === 'pan') {
    dx = d.dx
    dy = d.dy
  } else if (d.moved) {
    doc = past.pop()
    future = d.redo
    sel = d.prior || d.orig.map((o) => o.id)
  }
  setSelection(sel)
}
function moveLayer(forward) {
  if (!sel.length) return
  change(() => {
    const a = doc.things,
      step = forward ? 1 : -1
    for (let i = forward ? a.length - 2 : 1; i >= 0 && i < a.length; i -= step)
      if (sel.includes(a[i].id) && !sel.includes(a[i + step].id)) [a[i], a[i + step]] = [a[i + step], a[i]]
  })
}
const styleFields = [
  'color',
  'bold',
  'italic',
  'underline',
  'family',
  'leading',
  'opacity',
  'weight',
  'hue',
  'stroke',
  'noFill',
  'dashed',
  'radius',
  'align',
  'tip',
  'bend',
]
function applyStyle() {
  if (!styleClip || !sel.length) return
  change(() => {
    for (const v of current()) {
      const p = styleClip
      v.opacity = p.opacity
      if (v.color && p.color) v.color = p.color
      if (v.kind === p.kind || (isLine(v) && isLine(p))) {
        for (const k of styleFields)
          if (k in p) v[k] = p[k]
          else delete v[k]
        if (p.fs) {
          const ratio = p.fs / v.fs
          v.x += (v.w * (1 - ratio)) / 2
          v.y += (v.h * (1 - ratio)) / 2
          v.w *= ratio
          v.h *= ratio
          v.fs = p.fs
          reflowText(v)
        }
      }
    }
  })
}
function selectSame() {
  const o = one()
  if (o)
    setSelection([
      ...new Set(
        doc.things
          .filter((v) => !v.hidden && !v.locked && v.kind === o.kind && v.key === o.key)
          .flatMap((v) => friends(v.id)),
      ),
    ])
}
function updateContext() {
  const label = $('#selectionCount')
  if (label) label.textContent = sel.length ? sel.length + ' selected' : ''
}
function connectSelection() {
  const list = sel.map((k) => doc.things.find((o) => o.id === k))
  if (list.length !== 2 || list.some(isLine)) return
  const arrow = line(0, 0, 1, 1, 'arrow', '#6551bb', 3)
  arrow.from = list[0].id
  arrow.to = list[1].id
  inserted(arrow)
}
Object.assign(acts, {
  pin: () => {
    if (!cat) return
    pins = pins.includes(cat) ? pins.filter((k) => k !== cat) : [...pins, cat]
    try {
      localStorage.cfCategoryPins = JSON.stringify(pins)
    } catch {
      toast('Category saved for this session only')
    }
    panelUI()
  },
  guides: () => {
    smart = !smart
    toolbar()
    toast(smart ? 'Smart guides on' : 'Smart guides off')
  },
  raise: () => moveLayer(true),
  lower: () => moveLayer(false),
  copy: () => {
    if (sel.length) clip = clone(current())
  },
  cut: () => {
    acts.copy()
    acts.delete()
  },
  paste: () => pasteItems(clip),
  copyStyle: () => {
    if (one()) {
      styleClip = clone(one())
      toast('Style copied')
      inspector()
    }
  },
  pasteStyle: applyStyle,
  same: selectSame,
  connect: connectSelection,
  lockSelection: () =>
    change(() => {
      current().forEach((o) => (o.locked = true))
      sel = []
    }),
  all: () => setSelection(doc.things.filter((o) => !o.locked && !o.hidden).map((o) => o.id)),
  flipY: () => change(() => current().forEach((o) => (o.flipY = !o.flipY))),
  unlink: () =>
    change(() => {
      delete one().from
      delete one().to
    }),
  proportional: () => setScaleMode(true),
  freeSize: () => setScaleMode(false),
  ratio: () => {
    setScaleMode(!lockRatio)
  },
})
const alignmentButtons = [
  ['left', 'align-start-vertical', '', 'Align left'],
  ['center', 'align-center-vertical', '', 'Center horizontally'],
  ['right', 'align-end-vertical', '', 'Align right'],
  ['topEdge', 'align-start-horizontal', '', 'Align top'],
  ['middle', 'align-center-horizontal', '', 'Center vertically'],
  ['bottom', 'align-end-horizontal', '', 'Align bottom'],
]
function quickArrange() {
  const count = geo.units(current()).length
  const target = count === 1 ? 'page' : relative
  return (
    '<div class="quickArrange"><label>Align to <select id="quickTarget" aria-label="Align to"><option value="selection" ' +
    (count === 1 ? 'disabled' : '') +
    '>Selection</option><option value="page" ' +
    (target === 'page' ? 'selected' : '') +
    '>Canvas</option></select></label><div class="shortRow">' +
    alignmentButtons.map((a) => btn(...a)).join('') +
    '</div>' +
    (count > 1
      ? '<div class="shortRow distribute">' +
        btn('spaceX', 'move-horizontal', 'Horizontal', 'Distribute horizontally') +
        btn('spaceY', 'move-vertical', 'Vertical', 'Distribute vertically') +
        '</div>'
      : '') +
    '</div>'
  )
}
stage.oncontextmenu = (e) => {
  if (typeSession) return
  e.preventDefault()
  if (drag || e.ctrlKey) return
  const k = e.target.closest('[data-id]')?.dataset.id
  if (k && !sel.includes(k)) selectItem(k, false)
  const menu = sel.length
    ? [
        ['align', 'sliders-horizontal', 'More arrange options…'],
        ...(sel.length === 2 && !current().some(isLine)
          ? [['connect', 'move-up-right', 'Connect with arrow']]
          : []),
        ...(sel.length === 1 && ['image', 'icon'].includes(one().kind) ? [['crop', 'crop', 'Crop…']] : []),
        ...(sel.length === 1 && one().kind === 'icon'
          ? [['repeatIcon', 'paintbrush', 'Use as brush']]
          : []),
        ...(sel.length === 1 && one().kind === 'strand' ? [['editBrush', 'paintbrush', 'Edit brush']] : []),
        ['same', 'scan', 'Select same ' + (one().key ? 'icon' : 'type')],
        ['copy', 'copy', 'Copy'],
        ['cut', 'scissors', 'Cut'],
        ['duplicate', 'copy-plus', 'Duplicate'],
        ['copyStyle', 'paintbrush', 'Copy style'],
        ...(styleClip ? [['pasteStyle', 'paint-bucket', 'Paste style']] : []),
        ...(sel.length > 1
          ? [
              [
                'group',
                'group',
                one().group && current().every((o) => o.group === one().group) ? 'Ungroup' : 'Group',
              ],
            ]
          : []),
        ['raise', 'chevron-up', 'Bring forward'],
        ['lower', 'chevron-down', 'Send backward'],
        ['lockSelection', 'lock', 'Lock'],
        ['delete', 'trash-2', 'Delete'],
      ]
    : [
        ['all', 'scan', 'Select all'],
        ['grid', 'grid-3x3', 'Toggle grid'],
        ['guides', 'magnet', 'Toggle smart guides'],
        ['fit', 'maximize', 'Fit canvas'],
      ]
  if (clip.length) menu.splice(2, 0, ['paste', 'clipboard', 'Paste'])
  popup.innerHTML = (sel.length ? quickArrange() : '') + menu.map((a) => btn(...a)).join('')
  const target = $('#quickTarget')
  if (target)
    target.onchange = () => {
      relative = target.value
      if ($('#relative')) $('#relative').value = relative
    }
  popup.scrollTop = 0
  popup.hidden = false
  icons()
  popup.style.left = Math.max(4, Math.min(e.clientX, innerWidth - popup.offsetWidth - 6)) + 'px'
  popup.style.top = Math.max(4, Math.min(e.clientY, innerHeight - popup.offsetHeight - 6)) + 'px'
  popup.querySelector('button')?.focus({ preventScroll: true })
}
function inspector() {
  const el = $('#inspector')
  if (!el) return
  const top = el.scrollTop,
    items = current(),
    n = items.length,
    o = items[0]
  if (!n) {
    el.innerHTML =
      '<div class="blankHint">' +
      ico('mouse-pointer-2') +
      '<b>Select an object</b><p>Drag right around objects to select them. Drag left to include anything touched.</p><p>Hold Shift to add to your selection or Option / Alt to subtract.</p>' +
      btn('all', 'scan', 'Select all', '', 'border') +
      '</div>'
    icons()
    return
  }
  const b = n === 1 ? o : geo.box(items),
    count = geo.units(items).length
  const field = (k, name, v, min = -50000, max = 50000) =>
    '<label>' +
    name +
    '<input type="number" step="any" min="' +
    min +
    '" max="' +
    max +
    '" aria-label="' +
    name +
    '" data-field="' +
    k +
    '" value="' +
    round(v) +
    '"></label>'
  const buttons = (arr, cls = '') =>
    '<div class="tools ' + cls + '">' + arr.map((a) => btn(...a)).join('') + '</div>'
  let html =
    '<div class="selectionNote">' +
    (n === 1
      ? esc(selectionName(o))
      : n + ' objects · ' + count + ' selection' + (count === 1 ? '' : 's')) +
    '</div>' +
    '<h3>Transform <small>px</small></h3><div class="metrics">' +
    field('x', 'X', b.x) +
    field('y', 'Y', b.y) +
    field('w', 'Width', b.w, 0) +
    field('h', 'Height', b.h, 0) +
    field('rot', n === 1 ? 'Rotation °' : 'Rotate by °', n === 1 ? o.rot : 0, -3600, 3600) +
    field('opacity', 'Opacity %', o.opacity * 100, 0, 100) +
    '</div>' +
    '<h3>Resize</h3><div class="scaleModes" role="group" aria-label="Resize mode">' +
    btn('proportional', 'link', 'Proportional', 'Keep aspect ratio', lockRatio ? 'active' : '') +
    btn('freeSize', 'unlink', 'Free', 'Resize width and height independently', lockRatio ? '' : 'active') +
    '</div><p class="scaleHint">Drag a side to resize one dimension. Shift reverses the corner setting.</p>' +
    '<h3>Align to</h3><select id="relative" aria-label="Align to"><option value="selection" ' +
    (count === 1 ? 'disabled' : '') +
    '>Selection</option><option value="page">Canvas</option></select>' +
    buttons(alignmentButtons, 'six')
  if (count > 1)
    html +=
      '<h3>Distribute</h3>' +
      buttons([
        ['spaceX', 'move-horizontal', 'Horizontal'],
        ['spaceY', 'move-vertical', 'Vertical'],
      ]) +
      '<div class="gapRow">' +
      field('gap', 'Gap', 16, -5000, 5000) +
      btn('gapX', 'arrow-right-from-line', '', 'Set horizontal gap') +
      btn('gapY', 'arrow-down-from-line', '', 'Set vertical gap') +
      '</div>'
  if (n === 2 && !items.some(isLine))
    html += btn('connect', 'move-up-right', 'Connect with arrow', '', 'border wide')
  if (n === 1 && o.kind === 'line')
    html +=
      '<h3>Line style</h3><select data-field="brush" aria-label="Line style"><option value="">Plain line</option><option value="membrane">Lipid bilayer</option><option value="helix">DNA double helix</option></select>'
  if (n === 1 && o.brush)
    html +=
      '<p class="sub">Drag the two gold handles to shape the curve.</p><div class="metrics">' +
      field('spacing', 'Spacing', o.spacing || 1, 0.5, 2.5) +
      '</div>' +
      btn('straighten', 'minus', 'Straighten brush', '', 'border')
  if (n === 1 && isLine(o))
    html +=
      (o.brush ? '<h3>Brush</h3>' : '<h3>Connector</h3>') +
      '<label>Curvature<input type="range" min="-1" max="1" step=".05" data-field="bend" value="' +
      (o.bend || 0) +
      '"></label>' +
      (o.kind === 'arrow'
        ? '<select data-field="tip" aria-label="Arrow tip"><option value="">Arrow</option><option value="open">Open arrow</option><option value="double">Double arrow</option><option value="bar">Inhibition bar</option></select>'
        : '') +
      (o.from ? btn('unlink', 'unlink', 'Detach endpoints') : '')
  if (n === 1 && ['rect', 'ellipse'].includes(o.kind))
    html +=
      '<h3>Appearance</h3><div class="metrics"><label>Outline<input type="color" data-field="stroke" value="' +
      (o.stroke || '#344764') +
      '"></label>' +
      field('weight', 'Stroke width', o.stroke ? o.weight || 2 : 0, 0, 100) +
      (o.kind === 'rect' ? field('radius', 'Radius', o.radius ?? 6, 0, 5000) : '') +
      '<label><input type="checkbox" data-field="noFill" ' +
      (o.noFill ? 'checked' : '') +
      '> No fill</label></div>'
  if (n === 1 && o.kind === 'text')
    html +=
      '<h3>Text alignment</h3>' +
      buttons([
        ['textStart', 'align-left', '', 'Left'],
        ['textMiddle', 'align-center', '', 'Center'],
        ['textEnd', 'align-right', '', 'Right'],
      ])
  if (n === 1 && o.kind === 'strand')
    html += btn('editBrush', 'paintbrush', 'Edit brush', '', 'border wide')
  if (n === 1 && ['icon', 'image'].includes(o.kind))
    html +=
      '<div class="metrics">' +
      field('skew', 'Slant °', o.skew || 0, -55, 55) +
      '</div>' +
      buttons([
        ['flip', 'flip-horizontal-2', 'Flip X'],
        ['flipY', 'flip-vertical-2', 'Flip Y'],
      ])
  html +=
    '<h3>Layer order</h3>' +
    buttons([
      ['front', 'bring-to-front', '', 'Bring to front'],
      ['raise', 'chevron-up', '', 'Bring forward'],
      ['lower', 'chevron-down', '', 'Send backward'],
      ['back', 'send-to-back', '', 'Send to back'],
      ['lockSelection', 'lock', '', 'Lock selection'],
    ]) +
    '<h3>Format</h3>' +
    buttons([
      ['copyStyle', 'paintbrush', 'Copy style'],
      ['pasteStyle', 'paint-bucket', 'Paste style'],
    ])
  el.innerHTML = html
  $('#relative').value = count === 1 ? 'page' : relative
  $('#relative').onchange = (e) => (relative = e.target.value)
  if ($('[data-field=brush]')) $('[data-field=brush]').value = o.brush || ''
  if ($('[data-field=tip]')) $('[data-field=tip]').value = o.tip || ''
  el.querySelector('[data-a=pasteStyle]').disabled = !styleClip
  el.onchange = (e) => {
    const input = e.target,
      k = input.dataset.field
    if (!k || k === 'gap') return
    const v =
      input.type === 'number' || input.type === 'range'
        ? Number(input.value)
        : input.type === 'checkbox'
          ? input.checked
          : input.value
    if (!input.checkValidity() || input.value === '') {
      if (k !== 'tip' && k !== 'brush') return inspector()
    }
    change(() => {
      if (o.from && ['x', 'y', 'w', 'h', 'rot'].includes(k)) {
        delete o.from
        delete o.to
      }
      if (k === 'x' || k === 'y') {
        const diff = v - b[k]
        items.forEach((a) => (a[k] += diff))
      } else if (k === 'opacity') items.forEach((a) => (a.opacity = v / 100))
      else if (k === 'rot' && n === 1) o.rot = v
      else if (k === 'rot' || k === 'w' || k === 'h') {
        if (k !== 'rot' && (!lockRatio || !b[k])) {
          const value = Math.max(n === 1 && isLine(o) ? 0 : 1, v)
          if (n === 1) o[k] = value
          else geo.stretch(items, clone(items), b, { ...b, [k]: value })
          items.filter((a) => a.kind === 'text').forEach((a) => reflowText(a))
        } else {
          const ratio = k === 'rot' ? 1 : Math.max(0.001, v / (b[k] || 1))
          geo.transform(items, clone(items), b, ratio, k === 'rot' ? v : 0, [
            b.x + (b.w * ratio) / 2,
            b.y + (b.h * ratio) / 2,
          ])
        }
      } else if (k === 'weight' && !v) {
        delete o.stroke
        delete o.weight
      } else {
        if (k === 'weight') o.stroke ??= '#344764'
        if (k === 'stroke') o.weight ??= 2
        if (k === 'bend' || k === 'brush') delete o.controls
        o[k] = v
      }
    })
  }
  icons()
  el.scrollTop = top
}
for (const [action, axis, type] of [
  ['left', 'x', 0],
  ['center', 'x', 0.5],
  ['right', 'x', 1],
  ['topEdge', 'y', 0],
  ['middle', 'y', 0.5],
  ['bottom', 'y', 1],
  ['spaceX', 'x', 'space'],
  ['spaceY', 'y', 'space'],
  ['gapX', 'x', 'gap'],
  ['gapY', 'y', 'gap'],
]) {
  acts[action] = () => {
    const page = geo.units(current()).length === 1 || relative === 'page' ? pageBox() : null
    const gap = Number($('[data-field=gap]')?.value ?? 16)
    if (!Number.isFinite(gap) || Math.abs(gap) > 5000) return toast('Choose a gap from −5000 to 5000 px.')
    change(() => geo.arrange(current(), axis, type, page, gap))
  }
}
for (const [key, value] of [
  ['textStart', 'start'],
  ['textMiddle', 'middle'],
  ['textEnd', 'end'],
])
  acts[key] = () => change(() => (one().align = value))

acts.straighten = () =>
  change(() => {
    delete one().controls
    one().bend = 0
  })
function shapeBrush(d, x, y) {
  const p = d.orig[0],
    len = Math.hypot(p.w, p.h)
  if (!len) return
  const theta = (p.rot * Math.PI) / 180 + Math.atan2(p.ry ? -p.h : p.h, p.rx ? -p.w : p.w)
  const dx = x - p.x - p.w / 2,
    dy = y - p.y - p.h / 2
  const a = p.controls?.slice() || [1 / 3, (2 * (p.bend || 0)) / 3, 2 / 3, (2 * (p.bend || 0)) / 3]
  const i = d.handle === 'curve1' ? 0 : 2
  const clamp = (v) => Math.min(3, Math.max(-3, v))
  a[i] = clamp(0.5 + (dx * Math.cos(theta) + dy * Math.sin(theta)) / len)
  a[i + 1] = clamp((-dx * Math.sin(theta) + dy * Math.cos(theta)) / len)
  one().controls = a
}
