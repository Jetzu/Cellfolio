// Convert only decoded pixels to geometry. Imported markup never enters the document.
function vectorPreview(v) {
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" width="' +
    v.w +
    '" height="' +
    v.h +
    '" viewBox="0 0 ' +
    v.w +
    ' ' +
    v.h +
    '">' +
    vectorDrawing(v) +
    '</svg>'
  )
}
const stylePalettes = {
  science: ['#30415f', '#4468a4', '#649dd3', '#9edfdc', '#c3e8f3', '#ebf8ff'],
  orchid: ['#3c325f', '#6c59a0', '#997ccb', '#d8b8ec', '#f5ddee', '#fff1ed'],
  coral: ['#743556', '#b74e6d', '#da7080', '#f5a599', '#ffcfbc', '#ffeee4'],
  moss: ['#205751', '#2e817a', '#55af9e', '#96d2b7', '#cde9c6', '#eff8db'],
}
function traceIcon(canvas, detail, colors) {
  const factor = [144, 228, 340][detail] / Math.max(canvas.width, canvas.height)
  const w = Math.max(2, Math.round(canvas.width * factor)),
    h = Math.max(2, Math.round(canvas.height * factor))
  const c = emptyCanvas(w + 12, h + 12),
    ctx = c.getContext('2d', { willReadFrequently: true })
  ctx.imageSmoothingQuality = 'high'
  ctx.filter = 'blur(' + [1.25, 0.78, 0.28][detail] + 'px)'
  ctx.drawImage(canvas, 6, 6, w, h)
  const im = ctx.getImageData(0, 0, c.width, c.height),
    p = im.data
  const freq = new Map()
  for (let i = 0; i < p.length; i += 4) {
    if (p[i + 3] < 96) {
      p.fill(0, i, i + 4)
      continue
    }
    p[i + 3] = 255
    const n = (p[i] >> 4) * 256 + (p[i + 1] >> 4) * 16 + (p[i + 2] >> 4)
    if (!freq.has(n)) freq.set(n, { r: p[i], g: p[i + 1], b: p[i + 2], a: 255, count: 0 })
    freq.get(n).count++
  }
  const bins = [...freq.values()].sort((a, b) => b.count - a.count)
  if (!bins.length) throw Error('No visible shapes. Reduce the background tolerance.')
  // Deterministic, frequency-weighted seeds preserve small contrasting features.
  const seeds = [bins.shift()]
  while (bins.length && seeds.length < colors) {
    let best = -1,
      index = 0
    bins.forEach((v, i) => {
      const score =
        Math.sqrt(v.count) *
        Math.min(...seeds.map((q) => (q.r - v.r) ** 2 + (q.g - v.g) ** 2 + (q.b - v.b) ** 2))
      if (score > best) {
        best = score
        index = i
      }
    })
    seeds.push(bins.splice(index, 1)[0])
  }
  // Trace the outside separately so an outline need not surround every shade.
  const alpha = new ImageData(new Uint8ClampedArray(p), c.width, c.height)
  for (let i = 0; i < alpha.data.length; i += 4) alpha.data.fill(0, i, i + 3)
  const background = { r: 0, g: 0, b: 0, a: 0 }
  const options = ImageTracer.checkoptions({
    pal: [background, ...seeds],
    colorquantcycles: 4,
    mincolorratio: 0,
    roundcoords: 1,
    pathomit: [28, 16, 6][detail],
    ltres: 1,
    qtres: [3, 1.3, 0.55][detail],
    rightangleenhance: false,
    strokewidth: 0,
  })
  const mono = ImageTracer.checkoptions({
    ...options,
    pal: [{ ...background }, { r: 0, g: 0, b: 0, a: 255 }],
    colorquantcycles: 1,
    pathomit: 5,
  })
  const shape = ImageTracer.imagedataToTracedata(alpha, mono)
  function pathData(model, i, options) {
    const lines = []
    model.layers[i].forEach((path, j) => {
      if (path.isholepath || !path.segments.length) return
      const d = ImageTracer.svgpathstring(model, i, j, options).match(/ d="([^"]+)"/)?.[1]
      if (d && /^[MLQZ0-9. ,+-]+$/i.test(d)) lines.push(d)
    })
    return lines.join(' ')
  }
  const boundary = pathData(shape, 1, mono)
  const model = ImageTracer.imagedataToTracedata(im, options)
  const layers = []
  for (const [i, paths] of model.layers.entries()) {
    const tone = model.palette[i]
    if (tone.a < 96) continue
    const d = pathData(model, i, options)
    if (d)
      layers.push({
        d,
        color:
          '#' + [tone.r, tone.g, tone.b].map((n) => Math.round(n).toString(16).padStart(2, '0')).join(''),
        light: 0.21 * tone.r + 0.72 * tone.g + 0.07 * tone.b,
      })
  }
  if (!layers.length) throw Error('No shapes found. Increase detail or try a larger image.')
  layers.sort((a, b) => a.light - b.light)
  return { w: c.width, h: c.height, layers, boundary }
}
function iconStudio(source, name) {
  const { width: w, height: h } = source
  const original = source.getContext('2d').getImageData(0, 0, w, h)
  const opts = [
    ['science', 'Scientific'],
    ['flat', 'Flat color'],
    ['outline', 'Line art'],
    ['solid', 'Silhouette'],
    ['photo', 'Original'],
  ]
  modal(
    'Image to icon',
    '<div class="iconStudio"><div class="styleViews"><div class="iconPreview" id="stylePreview"></div><div class="beforeAfter"><button type="button" id="compareImage">Original</button><button type="button" id="compareStyle" class="active">Styled</button></div><p id="styleStatus" class="sub"></p></div><div class="styleControls"><h3>Illustration style</h3><div class="styleChoice">' +
      opts
        .map(([key, label]) => '<button type="button" data-look="' + key + '">' + label + '</button>')
        .join('') +
      '</div><div id="traceOptions"><div class="row"><label for="artPalette">Palette</label><select id="artPalette"><option value="science">Lagoon</option><option value="orchid">Orchid</option><option value="coral">Coral</option><option value="moss">Sage</option><option value="sample">From image</option></select></div><div id="artSwatches"></div><label>Colors<input id="artColors" type="range" min="2" max="10" value="6"><output>6</output></label><label>Detail<input id="artDetail" type="range" min="0" max="2" value="1"><output>Medium</output></label><label>Outline<input type="range" id="artStroke" min="0" max="4" step=".25" value="1"><output>1</output></label><label>Ink<input id="artInk" type="color" value="#314365"></label></div><div class="edgeTools"><label><input id="removeBG" type="checkbox">Remove edge background</label><label>Tolerance<input type="range" min="0" max="170" value="35" id="tolerance"><output>35</output></label><label><input id="trim" type="checkbox" checked>Trim transparent margins</label><label><input id="tintArt" type="checkbox">Single color<input type="color" value="#6450c3" id="tintColor"></label></div></div></div>' +
      iconFields,
    'Save icon',
  )
  $('#iconTitle').value = name.slice(0, 90)
  const preview = $('#stylePreview'),
    settings = $('.styleControls')
  // Generate each small preview once from the same decoded image.
  try {
    const { w, h, layers, boundary } = traceIcon(source, 0, 5)
    const originals = layers.map((o) => [o.color, o.d])
    const styled = layers.map((o, i) => [
      stylePalettes.science[Math.round((i * 5) / Math.max(1, layers.length - 1))],
      o.d,
    ])
    const thumbnail = (layers, outline, boundary) =>
      vectorPreview({ w, h, boundary, layers, ink: '#314365', outline })
    const looks = {
      science: thumbnail(styled, 1, boundary),
      flat: thumbnail(originals, 0, boundary),
      outline: thumbnail(
        layers.map((o) => ['none', o.d]),
        1.8,
      ),
      solid: thumbnail([[stylePalettes.science[0], boundary]], 0),
    }
    for (const button of $$('.styleChoice button')) {
      const look = button.dataset.look
      if (look === 'photo') {
        const canvas = emptyCanvas(w, h)
        canvas.getContext('2d').drawImage(source, 6, 6, w - 12, h - 12)
        button.prepend(canvas)
      } else button.insertAdjacentHTML('afterbegin', looks[look])
    }
  } catch {}
  let style = 'science',
    out,
    model,
    vector,
    swatches = [],
    before = false,
    pending,
    dirty = true
  function display() {
    $('#compareImage').classList.toggle('active', before)
    $('#compareStyle').classList.toggle('active', !before)
    if (before) preview.replaceChildren(source)
    else if (vector) preview.innerHTML = vectorPreview(vector)
    else if (out) preview.replaceChildren(out)
  }
  $('#compareImage').onclick = () => {
    before = true
    display()
  }
  $('#compareStyle').onclick = () => {
    before = false
    display()
  }
  function prepare() {
    const data = new Uint8ClampedArray(original.data)
    if ($('#removeBG').checked) cutBackground(data, w, h, +$('#tolerance').value)
    let x = w,
      y = h,
      X = -1,
      Y = -1
    const tint = $('#tintArt').checked,
      hex = $('#tintColor').value
    const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
    for (let i = 0; i < w * h; i++)
      if (data[i * 4 + 3] > 5) {
        const u = i % w,
          v = Math.floor(i / w)
        x = Math.min(x, u)
        y = Math.min(y, v)
        X = Math.max(X, u)
        Y = Math.max(Y, v)
        if (tint) data.set(rgb, 4 * i)
      }
    if (X < 0) throw Error('No visible pixels. Reduce background removal.')
    if (!$('#trim').checked) {
      x = 0
      y = 0
      X = w - 1
      Y = h - 1
    }
    out = emptyCanvas(X - x + 1, Y - y + 1)
    out.getContext('2d').putImageData(new ImageData(data, w, h), -x, -y)
    model = null
    if (style !== 'photo') model = traceIcon(out, +$('#artDetail').value, +$('#artColors').value)
  }
  function update() {
    clearTimeout(pending)
    if (!settings.isConnected) return
    const submit = $('#dialog button.primary')
    try {
      if (dirty) {
        prepare()
        dirty = false
        swatches = []
      }
      vector = null
      if (model) {
        const palette = stylePalettes[$('#artPalette').value]
        const single = $('#tintArt').checked
        const ink = $('#artInk').value
        if (!swatches.length)
          swatches = model.layers.map((o, i) =>
            palette
              ? palette[Math.round(((palette.length - 1) * i) / Math.max(1, model.layers.length - 1))]
              : o.color,
          )
        const outline = style === 'outline',
          solid = style === 'solid' || single
        const layers =
          solid && model.boundary
            ? [[single ? $('#tintColor').value : ink, model.boundary]]
            : model.layers.map((o, i) => [outline ? 'none' : swatches[i], o.d])
        vector = {
          w: model.w,
          h: model.h,
          ink,
          outline: Math.max(outline ? 0.45 : 0, +$('#artStroke').value),
          layers,
          boundary: !outline && !solid ? model.boundary : undefined,
        }
        const colors = $('#artSwatches')
        colors.hidden = outline || solid
        if (colors.children.length !== swatches.length)
          colors.innerHTML = swatches
            .map(
              (c, i) =>
                '<input type="color" data-swatch="' +
                i +
                '" aria-label="Region color ' +
                (i + 1) +
                '" value="' +
                c +
                '">',
            )
            .join('')
        Array.from(colors.children).forEach((el, i) => (el.value = swatches[i]))
      }
      $('#styleStatus').textContent = vector
        ? 'Scalable SVG · ' +
          (style === 'outline'
            ? 'Line art'
            : vector.layers.length + ' color' + (vector.layers.length === 1 ? '' : 's'))
        : 'Original pixels · PNG'
      $('.iconError').textContent = ''
      submit.disabled = false
      display()
    } catch (e) {
      submit.disabled = true
      $('#styleStatus').textContent = ''
      preview.replaceChildren()
      $('.iconError').textContent = e.message
    }
  }
  function refresh(e) {
    const el = e?.target
    if (el?.dataset.swatch != null) swatches[+el.dataset.swatch] = el.value
    else if (el?.id === 'artPalette') swatches = []
    else if (!['artInk', 'artStroke'].includes(el?.id)) dirty = true
    if (el?.type === 'range')
      el.nextElementSibling.textContent =
        el.id === 'artDetail' ? ['Low', 'Medium', 'High'][el.value] : el.value
    before = false
    $('#tolerance').disabled = !$('#removeBG').checked
    $('#traceOptions').hidden = style === 'photo'
    $('#artPalette').parentElement.hidden = ['outline', 'solid'].includes(style)
    $('#artColors').parentElement.hidden = style === 'solid'
    $('#artStroke').min = style === 'outline' ? 0.5 : 0
    $('#tintArt').parentElement.hidden = style === 'outline' || style === 'solid'
    $('#tintColor').disabled = !$('#tintArt').checked
    for (const b of $$('[data-look]')) b.classList.toggle('active', b.dataset.look === style)
    clearTimeout(pending)
    if (dirty && el?.type === 'range') {
      $('#dialog button.primary').disabled = true
      pending = setTimeout(update, 95)
    } else update()
  }
  settings.oninput = refresh
  for (const b of $$('[data-look]'))
    b.onclick = () => {
      style = b.dataset.look
      $('#artPalette').value = style === 'flat' ? 'sample' : 'science'
      $('#tintArt').checked = false
      $('#artStroke').value = style === 'flat' || style === 'solid' ? 0 : style === 'outline' ? 1.5 : 1
      $('#artStroke').nextElementSibling.textContent = $('#artStroke').value
      refresh()
    }
  refresh()
  saveIconForm(async () => {
    const originalImage = source.toDataURL()
    if (!vector) return { originalImage, src: out.toDataURL(), w: out.width, h: out.height }
    const im = new Image()
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(vectorPreview(vector))
    await im.decode()
    const f = 720 / Math.max(vector.w, vector.h),
      thumb = emptyCanvas(Math.round(vector.w * f), Math.round(vector.h * f))
    thumb.getContext('2d').drawImage(im, 0, 0, thumb.width, thumb.height)
    return { originalImage, src: thumb.toDataURL(), w: vector.w, h: vector.h, vector }
  })
}
