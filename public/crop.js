function uncropped(o) {
  const c = o.crop || { x: 0, y: 0, w: 1, h: 1 },
    w = o.w / c.w,
    h = o.h / c.h
  const a = (o.rot * Math.PI) / 180,
    u = (c.x + c.w / 2 - 0.5) * w,
    v = (c.y + c.h / 2 - 0.5) * h
  return {
    ...o,
    crop: undefined,
    x: o.x + o.w / 2 - w / 2 - u * Math.cos(a) + v * Math.sin(a),
    y: o.y + o.h / 2 - h / 2 - v * Math.cos(a) - u * Math.sin(a),
    w,
    h,
  }
}
function cropResult(full, c) {
  const { w, h } = full,
    a = (full.rot * Math.PI) / 180,
    u = (c.x + c.w / 2 - 0.5) * w,
    v = (c.y + c.h / 2 - 0.5) * h
  const x = full.x + w / 2 + u * Math.cos(a) - v * Math.sin(a) - (w * c.w) / 2
  const y = full.y + h / 2 + u * Math.sin(a) + v * Math.cos(a) - (h * c.h) / 2
  return {
    x,
    y,
    w: w * c.w,
    h: h * c.h,
    crop: c.shape === 'rect' && c.w === 1 && c.h === 1 ? undefined : clone(c),
  }
}
acts.crop = () => {
  const o = one(),
    full = uncropped(o)
  const reset = () => ({ shape: 'rect', x: 0, y: 0, w: 1, h: 1 })
  let c = clone(o.crop || reset()),
    drawing = false,
    gesture = null
  const shapes = [
    ['rect', 'square', 'Rectangle'],
    ['oval', 'circle', 'Ellipse'],
    ['round', 'square-round-corner', 'Rounded'],
    ['hex', 'hexagon', 'Hexagon'],
    ['diamond', 'diamond', 'Diamond'],
    ['polygon', 'pentagon', 'Polygon'],
  ]
  modal(
    'Crop icon',
    '<div class="cropStudio"><div class="cropFrame"><svg id="cropCanvas" xmlns="http://www.w3.org/2000/svg"></svg></div><div class="cropControls"><h3>Mask</h3><div class="cropChoice">' +
      shapes
        .map(
          ([k, i, label]) => '<button type="button" data-mask="' + k + '">' + ico(i) + label + '</button>',
        )
        .join('') +
      '</div><h3>Frame</h3><div class="cropPreset">' +
      ['Full', 'Square', 'Left half', 'Right half', 'Top half', 'Bottom half']
        .map((k, i) => '<button type="button" data-framing="' + i + '">' + k + '</button>')
        .join('') +
      '</div><p class="sub" id="cropHint"></p><button type="button" id="resetCrop" class="border">' +
      ico('rotate-ccw') +
      'Reset crop</button></div></div>',
    'Apply crop',
    () => change(() => Object.assign(o, cropResult(full, c))),
  )
  const canvas = $('#cropCanvas'),
    size = Math.max(full.w, full.h),
    w = (full.w * 360) / size,
    h = (full.h * 360) / size
  canvas.setAttribute('viewBox', '-20 -20 ' + (w + 40) + ' ' + (h + 40))
  const body = svgThing({ ...full, x: 0, y: 0, w, h, rot: 0, opacity: 1, skew: 0 }, false)
  const clamp = (v, l = 0, r = 1) => Math.min(r, Math.max(l, v))
  function render() {
    const X = c.x * w,
      Y = c.y * h,
      W = c.w * w,
      H = c.h * h
    const p = c.shape === 'polygon' ? c.points : null
    const handle = (x, y, k) =>
      '<circle data-grip="' +
      k +
      '" cx="' +
      x +
      '" cy="' +
      y +
      '" r="5.6" stroke="#6747d8" stroke-width="1.8" fill="white" style="cursor:move"/>'
    const contour = cropContour(c, W, H)
    const grips = p
      ? p.map(([u, v], i) => handle(u * W, v * H, 'p' + i)).join('')
      : [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
          [0.5, 0],
          [0.5, 1],
          [0, 0.5],
          [1, 0.5],
        ]
          .map(([u, v], i) => handle(u * W, v * H, i))
          .join('')
    canvas.innerHTML =
      '<defs><clipPath id="cropView" transform="translate(' +
      X +
      ' ' +
      Y +
      ')">' +
      contour +
      '</clipPath><g id="cropSource">' +
      body +
      '</g></defs><use href="#cropSource" opacity=".19"/><g clip-path="url(#cropView)"><use href="#cropSource"/></g>' +
      group(
        'translate(' + X + ' ' + Y + ')',
        '<g data-grip="move" style="cursor:move" fill="transparent" stroke="#6446d8" vector-effect="non-scaling-stroke" stroke-width="1.5">' +
          contour +
          '</g>' +
          grips,
      )
    for (const btn of $$('[data-mask]')) btn.classList.toggle('active', btn.dataset.mask === c.shape)
    $('#cropHint').textContent = p
      ? 'Drag a point to reshape. Click an edge to add a point. Option-click a point to remove it.'
      : 'Drag a handle to crop. Move the frame to reposition it. The original stays available.'
  }
  for (const b of $$('[data-mask]'))
    b.onclick = () => {
      c.shape = b.dataset.mask
      if (c.shape === 'polygon')
        c.points ??= [
          [0.1, 0.12],
          [0.78, 0],
          [1, 0.45],
          [0.8, 0.97],
          [0.12, 0.87],
          [0, 0.46],
        ]
      render()
    }
  for (const b of $$('[data-framing]'))
    b.onclick = () => {
      const s = Math.min(w, h)
      const [x, y, a, d] = [
        [0, 0, 1, 1],
        [(w - s) / 2 / w, (h - s) / 2 / h, s / w, s / h],
        [0, 0, 0.5, 1],
        [0.5, 0, 0.5, 1],
        [0, 0, 1, 0.5],
        [0, 0.5, 1, 0.5],
      ][+b.dataset.framing]
      Object.assign(c, { x, y, w: a, h: d })
      render()
    }
  $('#resetCrop').onclick = () => {
    c = reset()
    render()
  }
  const point = (e) => {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(canvas.getScreenCTM().inverse())
    return [p.x / w, p.y / h]
  }
  canvas.onpointerdown = (e) => {
    e.preventDefault()
    const [x, y] = point(e)
    let k = e.target.closest('[data-grip]')?.dataset.grip
    if (c.shape === 'polygon' && k?.startsWith('p') && e.altKey) {
      if (c.points.length > 3) c.points.splice(+k.slice(1), 1)
      render()
      return
    }
    if (c.shape === 'polygon' && (!k || k === 'move') && c.points.length < 48) {
      const u = (x - c.x) / c.w,
        v = (y - c.y) / c.h
      let best = 14,
        idx = -1
      c.points.forEach(([a, b], i) => {
        const [j, l] = c.points[(i + 1) % c.points.length],
          dx = (j - a) * w * c.w,
          dy = (l - b) * h * c.h
        const px = (u - a) * w * c.w,
          py = (v - b) * h * c.h,
          t = clamp((px * dx + py * dy) / (dx * dx + dy * dy || 1))
        const dist = Math.hypot(px - t * dx, py - t * dy)
        if (dist < best) {
          best = dist
          idx = i + 1
        }
      })
      if (idx >= 0) {
        c.points.splice(idx, 0, [clamp(u), clamp(v)])
        k = 'p' + idx
        render()
      }
    }
    if (!k) return
    gesture = { k, x, y, start: clone(c) }
    canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointermove = (e) => {
    if (!gesture) return
    const [x, y] = point(e),
      { k, start: s } = gesture
    if (k === 'move') {
      c.x = clamp(s.x + x - gesture.x, 0, 1 - s.w)
      c.y = clamp(s.y + y - gesture.y, 0, 1 - s.h)
    } else if (k.startsWith('p')) c.points[+k.slice(1)] = [clamp((x - c.x) / c.w), clamp((y - c.y) / c.h)]
    else {
      const i = +k
      if ([0, 2, 6].includes(i)) {
        c.x = clamp(x, 0, s.x + s.w - 0.035)
        c.w = s.w + s.x - c.x
      }
      if ([1, 3, 7].includes(i)) c.w = clamp(x - s.x, 0.035, 1 - s.x)
      if ([0, 1, 4].includes(i)) {
        c.y = clamp(y, 0, s.y + s.h - 0.035)
        c.h = s.y + s.h - c.y
      }
      if ([2, 3, 5].includes(i)) c.h = clamp(y - s.y, 0.035, 1 - s.y)
    }
    render()
  }
  canvas.onpointerup = canvas.onpointercancel = () => {
    gesture = null
  }
  render()
  icons()
}
