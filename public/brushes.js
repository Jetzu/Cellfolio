const patterns = [
  ['unit_bilayer', 'Lipid bilayer'],
  ['unit_mono', 'Monolayer'],
  ['unit_dna', 'DNA'],
  ['unit_rna', 'RNA'],
  ['unit_actin', 'Actin'],
  ['unit_tubule', 'Microtubule'],
  ['unit_vessel', 'Vessel wall'],
  ['unit_matrix', 'Collagen'],
  ['flat_epithelial', 'Epithelium'],
  ['flat_ery', 'Red cells'],
  ['igg', 'Antibodies'],
  ['flat_t', 'T cells'],
]
const brushDefaults = {
  key: 'unit_bilayer',
  unit: 36,
  spacing: 1,
  offset: 0,
  follow: true,
  flipY: false,
  smooth: true,
  hue: 0,
}
let brushForm = 'curve',
  strokeGesture
const activeBrush = () => (sel.length === 1 && one()?.kind === 'strand' ? one() : null)
function brushPanel() {
  const el = $('#list')
  if (!el || panel !== 'brushes') return
  const target = activeBrush(),
    prefs = target || brushDefaults
  const old = el.scrollTop
  const list = patterns.some((a) => a[0] === prefs.key)
    ? patterns
    : [[prefs.key, nameOf(byId[prefs.key])], ...patterns]
  const range = (key, name, min, max, step, unit = '') =>
    '<label class="brushRange">' +
    name +
    '<output>' +
    round(prefs[key]) +
    unit +
    '</output><input type="range" min="' +
    min +
    '" max="' +
    max +
    '" step="' +
    step +
    '" value="' +
    prefs[key] +
    '" data-tune="' +
    key +
    '" aria-label="' +
    name +
    '"></label>'
  const button = (k, label, icon, on = false) =>
    '<button data-brush-action="' +
    k +
    '" class="' +
    (on ? 'active' : '') +
    '">' +
    ico(icon) +
    label +
    '</button>'
  el.className = 'scroll brushPanel'
  el.innerHTML =
    '<div class="brushModes">' +
    [
      ['line', 'Line', 'minus'],
      ['curve', 'Arc', 'spline'],
      ['ring', 'Ring', 'circle'],
      ['pen', 'Draw', 'pencil'],
    ]
      .map(([k, label, i]) => button(k, label, i, !target && brushForm === k))
      .join('') +
    '</div><p class="sub">' +
    (target
      ? 'Drag blue points to reshape. Click a white dot to add a point. Option-click a blue point to remove it.'
      : 'Drag on the canvas to draw. Select any library icon and choose Brush to repeat it along a path.') +
    '</p>' +
    '<h3>Pattern</h3><div class="patternList">' +
    list
      .map(
        ([k, label]) =>
          '<button data-pattern="' +
          k +
          '" class="' +
          (prefs.key === k ? 'active' : '') +
          '" title="' +
          esc(label) +
          '"><svg viewBox="0 0 84 34">' +
          drawStrand(
            {
              key: k,
              w: 84,
              h: 34,
              points: [
                [0.16, 0.5],
                [0.84, 0.5],
              ],
              unit: 24,
              spacing: 1,
            },
            false,
          ) +
          '</svg><span>' +
          esc(label) +
          '</span></button>',
      )
      .join('') +
    '</div>' +
    '<h3>Pattern settings</h3>' +
    range('unit', 'Size', 8, 128, 1, ' px') +
    range('spacing', 'Spacing', 0.5, 3, 0.05, '×') +
    range('offset', 'Angle', -180, 180, 1, '°') +
    '<div class="brushSwitches">' +
    button('smooth', prefs.smooth ? 'Smooth' : 'Straight', 'spline', prefs.smooth) +
    button('follow', 'Follow path', 'route', prefs.follow) +
    button('flipY', 'Flip side', 'flip-vertical-2', prefs.flipY) +
    (target
      ? button('closed', target.closed ? 'Open ring' : 'Close path', 'circle-dashed', target.closed)
      : '') +
    '</div>' +
    (target
      ? button('split', 'Separate into icons', 'ungroup') + button('new', 'Draw another', 'plus')
      : '')
  const modify = (fn) => {
    if (target) change(() => fn(target))
    else {
      fn(brushDefaults)
      mode = 'strand'
      brushPanel()
      toolbar()
      canvas()
    }
  }
  el.onclick = (e) => {
    const b = e.target.closest('button')
    if (!b) return
    const k = b.dataset.brushAction
    if (b.dataset.pattern) {
      modify((o) => {
        o.key = b.dataset.pattern
        o.hue = 0
      })
      return
    }
    if (k === 'split') return splitBrush(target)
    if (['new', 'line', 'curve', 'ring', 'pen'].includes(k)) {
      if (target)
        for (const key of Object.keys(brushDefaults))
          brushDefaults[key] = target[key] ?? (key === 'flipY' ? false : 0)
      if (k !== 'new') brushForm = k
      tool('strand')
      return
    }
    if (k === 'closed' && target.points.length < 3)
      return toast('Add a third point before closing this path.')
    if (['smooth', 'follow', 'flipY', 'closed'].includes(k)) modify((o) => (o[k] = !o[k]))
  }
  el.oninput = (e) => {
    const k = e.target.dataset.tune
    if (!k) return
    if (target && !e.target.dataset.started) {
      snapshot()
      e.target.dataset.started = '1'
    }
    prefs[k] = +e.target.value
    e.target.previousElementSibling.textContent =
      round(prefs[k]) + { unit: ' px', spacing: '×', offset: '°' }[k]
    canvas()
  }
  el.onchange = (e) => {
    if (e.target.dataset.tune && target) finish()
  }
  icons()
  el.scrollTop = old
}
function startBrush(key) {
  if (key) {
    brushDefaults.key = key
    brushDefaults.hue = one()?.hue || 0
  }
  panel = 'brushes'
  panelUI()
  tool('strand')
}
acts.brushTool = () => startBrush()
acts.repeatIcon = () => startBrush(one().key)
acts.editBrush = () => openPanel('brushes')
function worldPoint(o, x, y) {
  const a = (o.rot * Math.PI) / 180,
    u = x - o.w / 2,
    v = y - o.h / 2
  return [
    o.x + o.w / 2 + u * Math.cos(a) - v * Math.sin(a),
    o.y + o.h / 2 + u * Math.sin(a) + v * Math.cos(a),
  ]
}
function makeStrand(points, style) {
  const xs = points.map((p) => p[0]),
    ys = points.map((p) => p[1]),
    pad = style.unit / 2
  const x = Math.min(...xs) - pad,
    y = Math.min(...ys) - pad,
    w = Math.max(...xs) + pad - x,
    h = Math.max(...ys) + pad - y
  return {
    ...item('strand', x, y, w, h),
    ...style,
    x,
    y,
    w,
    h,
    rot: 0,
    points: points.map((p) => [(p[0] - x) / w, (p[1] - y) / h]),
  }
}
function splitBrush(o) {
  const { w, h, stamps } = strandGeometry(o)
  if (doc.things.length + stamps.length - 1 > 1500)
    return toast('Too many icons. Increase spacing or shorten the brush.')
  const items = stamps.map((s) => ({
    ...pic(o.key, ...worldPoint(o, s.x, s.y), w, h, o.rot + s.angle),
    hue: o.hue,
    flipY: o.flipY,
    opacity: o.opacity,
  }))
  change(() => {
    doc.things.splice(doc.things.indexOf(o), 1, ...items)
    sel = items.map((o) => o.id)
  })
  toast('Separated into ' + items.length + ' editable icons. Undo restores the brush.')
}
function brushHandles(o) {
  const { points, mids, trace } = strandGeometry(o)
  const dot = ([x, y], i, mid) =>
    '<circle cx="' +
    x +
    '" cy="' +
    y +
    '" data-anchor="' +
    (mid ? 'mid' : 'node') +
    '" data-index="' +
    i +
    '" r="' +
    (mid ? 4.7 : 6) / scale +
    '" fill="' +
    (mid ? 'white' : '#297ee5') +
    '" stroke="' +
    (mid ? '#297ee5' : 'white') +
    '" stroke-width="' +
    1.7 / scale +
    '" style="cursor:' +
    (mid ? 'copy' : 'move') +
    '"><title>' +
    (mid ? 'Add a point' : 'Drag to reshape · Option-click to remove') +
    '</title></circle>'
  return group(
    'translate(' + o.x + ' ' + o.y + ') rotate(' + o.rot + ' ' + o.w / 2 + ' ' + o.h / 2 + ')',
    path(trace, 'none', '#236bc280', 1.25 / scale) +
      mids.map((p, i) => dot(p, i, true)).join('') +
      points.map((p, i) => dot(p, i, false)).join(''),
  )
}
function beginStroke(e) {
  if (e.button !== 0 || spaceDown || drag || typeSession) return
  const target = activeBrush(),
    anchor = e.target.dataset.anchor
  if (!anchor && mode !== 'strand') return
  if (!anchor && panel !== 'brushes') return
  if (!anchor && !e.target.closest('#paper')) return
  e.preventDefault()
  e.stopImmediatePropagation()
  const start = pos(e)
  if (anchor && target) {
    const g = strandGeometry(target),
      points = g.points.map((p) => worldPoint(target, ...p))
    let i = +e.target.dataset.index
    if (anchor === 'node' && e.altKey) {
      if (points.length > (target.closed ? 3 : 2)) {
        points.splice(i, 1)
        change(() => Object.assign(target, makeStrand(points, target)))
      } else toast('Keep at least ' + (target.closed ? 3 : 2) + ' points.')
      return
    }
    if (anchor === 'mid') {
      if (points.length >= 64) return toast('This brush has reached 64 points.')
      points.splice(i + 1, 0, worldPoint(target, ...g.mids[i]))
      i++
    }
    strokeGesture = { target, points, i, start, style: clone(target), added: anchor === 'mid' }
  } else {
    strokeGesture = { start, points: [start], style: { ...brushDefaults, closed: brushForm === 'ring' } }
  }
  stage.setPointerCapture(e.pointerId)
}
function updateStroke(e) {
  const s = strokeGesture
  if (!s) return
  e.preventDefault()
  e.stopImmediatePropagation()
  const [x, y] = pos(e),
    [a, b] = s.start,
    dx = x - a,
    dy = y - b
  if (!s.target && Math.hypot(dx, dy) * scale < 3 && brushForm !== 'pen') return
  if (s.target) s.points[s.i] = [x, y]
  else if (brushForm === 'ring') {
    const r = e.shiftKey ? Math.sign(dy || 1) * Math.abs(dx) : dy
    s.points = Array.from({ length: 8 }, (_, i) => [
      a + dx / 2 + (Math.cos((i * Math.PI) / 4) * dx) / 2,
      b + r / 2 + (Math.sin((i * Math.PI) / 4) * r) / 2,
    ])
  } else if (brushForm === 'pen') {
    const p = s.points.at(-1)
    if (s.points.length < 64 && Math.hypot(x - p[0], y - p[1]) * scale >= 22) s.points.push([x, y])
    if (s.points.length < 2) return
  } else if (brushForm === 'curve')
    s.points = [
      [a, b],
      [a + dx * 0.5 + dy * 0.2, b + dy * 0.5 - dx * 0.2],
      [x, y],
    ]
  else
    s.points = [
      [a, b],
      [x, y],
    ]
  s.preview = makeStrand(s.points, s.style)
  canvas()
}
function finishStroke(e) {
  const s = strokeGesture
  if (!s) return
  e.stopImmediatePropagation()
  strokeGesture = null
  if (e.type === 'pointercancel') return canvas()
  if (!s.preview && s.target && !s.added) return canvas()
  if (!s.preview && !s.target) {
    const [x, y] = s.start
    s.points =
      brushForm === 'ring'
        ? Array.from({ length: 8 }, (_, i) => [
            x + 92 * Math.cos((i * Math.PI) / 4),
            y + 92 * Math.sin((i * Math.PI) / 4),
          ])
        : [
            [x - 120, y],
            [x, y - (brushForm === 'curve' ? 50 : 0)],
            [x + 120, y],
          ]
  }
  const value = makeStrand(s.points, s.style)
  if (s.target) change(() => Object.assign(s.target, value))
  else inserted(value)
}
stage.addEventListener('pointerdown', beginStroke, true)
stage.addEventListener('pointermove', updateStroke, true)
stage.addEventListener('pointerup', finishStroke, true)
stage.addEventListener('pointercancel', finishStroke, true)
document.addEventListener(
  'keydown',
  (e) => {
    if (e.key === 'Escape' && strokeGesture) {
      e.stopImmediatePropagation()
      strokeGesture = null
      canvas()
    }
  },
  true,
)
