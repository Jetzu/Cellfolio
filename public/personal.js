let personalDB
function iconsDB() {
  if (!personalDB)
    personalDB = new Promise((resolve, reject) => {
      const req = indexedDB.open('CellfolioPersonalIcons', 1)
      req.onupgradeneeded = () => req.result.createObjectStore('icons', { keyPath: 'id' })
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    })
  return personalDB
}
async function personalStore(action, entry) {
  const db = await iconsDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('icons', action === 'getAll' ? 'readonly' : 'readwrite')
    const store = tx.objectStore('icons')
    const req = action === 'getAll' ? store.getAll() : store[action](entry)
    tx.oncomplete = () => resolve(req.result)
    tx.onerror = tx.onabort = () => reject(tx.error)
  })
}
function placePersonal(o, x = doc.w / 2, y = doc.h / 2) {
  const f = (Math.min(doc.w, doc.h) * 0.28) / Math.max(o.w, o.h)
  const { src, trace, pdbCode, name: iconName } = o
  inserted(
    item('image', x - (o.w * f) / 2, y - (o.h * f) / 2, o.w * f, o.h * f, {
      src,
      trace,
      pdbCode,
      iconName,
    }),
  )
}
async function personalPanel(el) {
  el.classList.add('personal')
  el.innerHTML =
    btn('createIcon', 'image-plus', 'Image to icon', '', 'border') +
    btn('proteinIcon', 'waypoints', 'Import protein', '', 'border') +
    '<div class="field">' +
    ico('search') +
    '<input type="search" aria-label="Search my icons" placeholder="Search my icons"></div><div class="personalGrid"></div>'
  const input = el.querySelector('input'),
    grid = el.querySelector('.personalGrid')
  try {
    const list = (await personalStore('getAll')).sort((a, b) => b.created - a.created)
    function show() {
      grid.replaceChildren()
      for (const entry of list.filter((o) =>
        (o.name + ' ' + (o.pdbCode || '')).toLowerCase().includes(input.value.toLowerCase().trim()),
      )) {
        const block = document.createElement('div')
        block.innerHTML =
          '<button class="myArt" title="' +
          esc(entry.name) +
          '"><img alt="" draggable="true" src="' +
          esc(entry.src) +
          '"><span class="clip">' +
          esc(entry.name) +
          '</span></button><button class="personalEdit" title="Manage icon">' +
          ico('ellipsis') +
          '</button>'
        block.querySelector('.myArt').onclick = () => placePersonal(entry)
        block.querySelector('img').ondragstart = (e) =>
          e.dataTransfer.setData('text/cellfolio-personal', entry.id)
        block.querySelector('.personalEdit').onclick = () => {
          modal(
            'Edit icon',
            '<label>Icon name<input id="myName" required maxlength="90" value="' +
              esc(entry.name) +
              '"></label><div class="row"><button id="pngCopy" type="button" class="border">Download PNG</button><button id="removeArt" type="button">Remove from library</button></div>',
            'Save',
            async () => {
              const name = $('#myName').value.trim()
              if (!name) return
              await personalStore('put', { ...entry, name })
              panelUI()
            },
          )
          $('#pngCopy').onclick = () =>
            download(
              Uint8Array.from(atob(entry.src.split(',')[1]), (c) => c.charCodeAt(0)),
              'image/png',
              'png',
              entry.name,
            )
          $('#removeArt').onclick = () => {
            dialog.close()
            modal(
              'Remove icon?',
              '<p>Existing figures will retain their own copy of this image.</p>',
              'Remove from My icons',
              async () => {
                await personalStore('delete', entry.id)
                panelUI()
              },
            )
          }
        }
        grid.append(block)
      }
      if (!grid.children.length)
        grid.innerHTML =
          '<p class="sub">' +
          (list.length
            ? 'No matching icons.'
            : 'Create a reusable icon from an image, a PDB code or the selected protein in PyMOL or ChimeraX. Your icons stay on this device.') +
          '</p>'
      icons()
    }
    input.oninput = show
    show()
  } catch {
    grid.textContent = 'Local icon storage is unavailable.'
  }
}
stage.addEventListener('drop', async (e) => {
  const key = e.dataTransfer.getData('text/cellfolio-personal')
  if (key) {
    const point = pos(e),
      record = await personalStore('get', key)
    if (record) placePersonal(record, ...point)
  }
})
function saveIconForm(build) {
  const form = dialog.querySelector('form')
  form.onsubmit = async (e) => {
    e.preventDefault()
    const name = $('#iconTitle').value.trim()
    if (!name) {
      $('#iconTitle').focus()
      return
    }
    const submit = form.querySelector('button.primary')
    submit.disabled = true
    try {
      const data = await build()
      const entry = { id: id(), name, created: Date.now(), ...data }
      await personalStore('put', entry)
      if (!form.isConnected || !dialog.open) return
      const add = $('#alsoInsert').checked
      dialog.close()
      openPanel('personal')
      if (add) placePersonal(entry)
      toast('Saved to My icons')
    } catch (error) {
      form.querySelector('.iconError').textContent = error.message
      submit.disabled = false
    }
  }
}
const iconFields =
  '<label>Icon name<input required maxlength="90" id="iconTitle" placeholder="Name your icon"></label><label class="row"><input type="checkbox" checked id="alsoInsert"> Add to this figure</label><p class="iconError" role="status"></p>'
function emptyCanvas(w, h) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c
}
function cutBackground(data, w, h, threshold) {
  // Only remove matching pixels connected to the outside edge.
  const seen = new Uint8Array(w * h),
    queue = new Int32Array(w * h)
  let tail = 0,
    head = 0
  const base = [0, w - 1, w * (h - 1), w * h - 1].map((i) => data.slice(4 * i, 4 * i + 4))
  const distance = (a, b) => Math.max(...[0, 1, 2].map((k) => Math.abs(a[k] - b[k])))
  const score = (c) => base.filter((q) => distance(c, q) <= threshold).length
  const bg = base.sort((a, b) => score(b) - score(a))[0]
  if (bg[3] < 12) return
  function push(i) {
    if (seen[i]) return
    seen[i] = 1
    const j = 4 * i
    if (
      data[j + 3] &&
      Math.max(Math.abs(data[j] - bg[0]), Math.abs(data[j + 1] - bg[1]), Math.abs(data[j + 2] - bg[2])) >
        threshold
    )
      return
    data[j + 3] = 0
    queue[tail++] = i
  }
  for (let x = 0; x < w; x++) {
    push(x)
    push(w * (h - 1) + x)
  }
  for (let y = 0; y < h; y++) {
    push(w * y)
    push(w * y + w - 1)
  }
  while (head < tail) {
    const i = queue[head++]
    if (i % w) push(i - 1)
    if (i % w < w - 1) push(i + 1)
    if (i >= w) push(i - w)
    if (i < w * (h - 1)) push(i + w)
  }
}
async function imageIcon(src, name) {
  const img = new Image()
  img.src = src
  try {
    await img.decode()
  } catch {
    return toast('Could not decode the image.')
  } finally {
    if (src.startsWith('blob:')) URL.revokeObjectURL(src)
  }
  const ratio = Math.min(1, 1400 / Math.max(img.naturalWidth, img.naturalHeight))
  const w = Math.max(1, Math.round(img.naturalWidth * ratio)),
    h = Math.max(1, Math.round(img.naturalHeight * ratio))
  const source = emptyCanvas(w, h),
    ctx = source.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(img, 0, 0, w, h)
  modal(
    'Image to icon',
    '<div class="iconPreview"></div><div class="iconSettings"><label><input id="removeBG" type="checkbox"> Remove edge background</label><label>Tolerance <input type="range" min="0" max="170" value="35" id="tolerance"></label><label><input id="trim" type="checkbox" checked> Trim transparent margins</label><label><input id="tintArt" type="checkbox"> Single color <input type="color" value="#6450c3" id="tintColor"></label></div>' +
      iconFields,
    'Save icon',
  )
  $('#iconTitle').value = name.slice(0, 90)
  let out
  function preview() {
    const im = ctx.getImageData(0, 0, w, h),
      pixels = im.data
    $('#tolerance').disabled = !$('#removeBG').checked
    if ($('#removeBG').checked) cutBackground(pixels, w, h, +$('#tolerance').value)
    let x = w,
      y = h,
      X = -1,
      Y = -1
    const tint = $('#tintArt').checked,
      hex = $('#tintColor').value
    const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
    for (let i = 0; i < w * h; i++)
      if (pixels[i * 4 + 3] > 5) {
        const u = i % w,
          v = Math.floor(i / w)
        x = Math.min(x, u)
        y = Math.min(y, v)
        X = Math.max(X, u)
        Y = Math.max(Y, v)
        if (tint) pixels.set(rgb, 4 * i)
      }
    const empty = X < 0
    $('#dialog button.primary').disabled = empty
    $('.iconError').textContent = empty
      ? 'No visible pixels. Reduce the tolerance or turn off background removal.'
      : ''
    if (!$('#trim').checked || empty) {
      x = y = 0
      X = w - 1
      Y = h - 1
    }
    out = emptyCanvas(X - x + 1, Y - y + 1)
    out.getContext('2d').putImageData(im, -x, -y)
    $('.iconPreview').replaceChildren(out)
  }
  $('.iconSettings').oninput = preview
  preview()
  saveIconForm(() => ({ src: out.toDataURL(), w: out.width, h: out.height }))
}
acts.createIcon = () => {
  const file = document.createElement('input')
  file.type = 'file'
  file.accept = 'image/png,image/jpeg,image/webp,image/svg+xml'
  file.onchange = () => {
    const f = file.files[0]
    if (!f) return
    if (f.size > 15000000) return toast('Choose an image under 15 MB.')
    imageIcon(URL.createObjectURL(f), f.name.replace(/\.[^.]+$/, ''))
  }
  file.click()
}
acts.reuseImage = () => imageIcon(one().src, one().iconName || 'My icon')
function proteinPreview(data, source, pdbCode) {
  const chains = parseChains(data)
  const entries = [...chains]
  modal(
    'Style protein',
    '<div class="iconPreview"></div><p id="traceStats" class="sub"></p><div class="iconSettings"><label>Chain<select id="traceChain"><option value="">All chains</option>' +
      entries
        .map(
          ([key, points], i) =>
            '<option value="' + i + '">' + esc(key) + ' · ' + points.length + '</option>',
        )
        .join('') +
      '</select></label><label>Palette<select id="traceStyle"><option value="classic">Cellfolio</option><option value="ocean">Ocean</option><option value="mono">Violet</option></select></label><label>Turn<input type="range" id="traceAngle" min="-180" max="180" value="0"></label><label>Tilt<input type="range" id="traceTilt" min="-180" max="180" value="0"></label><label>Width<input type="range" min=".5" max="1.8" step=".1" value="1" id="traceWidth"></label></div>' +
      iconFields,
    'Save icon',
  )
  let trace
  $('#iconTitle').value = source.slice(0, 90)
  function update() {
    const index = $('#traceChain').value
    const parts = index === '' ? [...chains.values()] : [entries[+index][1]]
    $('#traceStats').textContent =
      'First model · ' +
      parts.length +
      ' chain' +
      (parts.length === 1 ? '' : 's') +
      ' · ' +
      parts.flat().length +
      ' Cα positions'
    try {
      trace = proteinTrace(
        parts,
        +$('#traceAngle').value,
        +$('#traceTilt').value,
        $('#traceStyle').value,
        +$('#traceWidth').value,
      )
      $('.iconPreview').innerHTML =
        '<svg viewBox="0 0 256 256" xmlns="http://www.w3.org/2000/svg">' + traceDrawing(trace) + '</svg>'
      $('.iconError').textContent = ''
      $('#dialog button.primary').disabled = false
    } catch (e) {
      $('.iconError').textContent = e.message
      $('.iconPreview').replaceChildren()
      $('#dialog button.primary').disabled = true
    }
  }
  $('.iconSettings').oninput = update
  update()
  saveIconForm(async () => {
    const img = new Image()
    img.src =
      'data:image/svg+xml;charset=utf-8,' +
      encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 256 256">' +
          traceDrawing(trace) +
          '</svg>',
      )
    await img.decode()
    const c = emptyCanvas(512, 512)
    c.getContext('2d').drawImage(img, 0, 0)
    return { src: c.toDataURL(), trace, w: 512, h: 512, pdbCode }
  })
}
let transferNumber = 0
acts.proteinIcon = () => {
  const desktop = location.protocol === 'cellfolio:'
  const ticket = ++transferNumber
  modal(
    'Import protein',
    '<div class="importBox"><label>RCSB PDB code</label><div class="row"><input maxlength="4" placeholder="1UBQ" id="pdbEntry"><button class="primary" type="submit">Load</button></div><p class="sub">Only the four-character code is sent to RCSB. You can also use a local .pdb file.</p><input id="pdbFile" accept=".pdb,.ent" type="file" hidden><button type="button" id="browsePdb" class="border">' +
      ico('folder-open') +
      ' Choose PDB file</button>' +
      (desktop
        ? '<h3>From a running session</h3><div class="row"><button type="button" class="border" id="fromPy">PyMOL</button><button type="button" class="border" id="fromCx">ChimeraX</button></div><div id="handoff"></div>'
        : '') +
      '<p class="iconError" role="status"></p></div>',
  )
  const error = $('.iconError'),
    form = $('#dialog form')
  const active = () => ticket === transferNumber && dialog.open && form.isConnected
  function accept(data, label, code) {
    if (!active()) return
    try {
      parseChains(data)
      dialog.close()
      proteinPreview(data, label, code)
    } catch (e) {
      error.textContent = e.message
    }
  }
  form.onsubmit = async (e) => {
    e.preventDefault()
    const code = $('#pdbEntry').value.trim().toUpperCase()
    if (!/^[0-9][A-Z0-9]{3}$/.test(code)) {
      error.textContent = 'Enter a four-character PDB code, such as 1UBQ.'
      return
    }
    error.textContent = 'Retrieving structure…'
    try {
      const res = await fetch(
        desktop ? '/api/structure?pdb=' + code : 'https://files.rcsb.org/download/' + code + '.pdb',
        { signal: AbortSignal.timeout(24000) },
      )
      if (!res.ok) throw Error('This entry is unavailable in PDB format.')
      const result = desktop ? await res.json() : { data: await res.text() }
      if (result.error) throw Error(result.error)
      accept(result.data, 'PDB ' + code, code)
    } catch (e) {
      error.textContent = e.message + ' You can also open a local PDB file.'
    }
  }
  $('#browsePdb').onclick = () => $('#pdbFile').click()
  $('#pdbFile').onchange = async (e) => {
    const f = e.target.files[0]
    if (!f) return
    if (f.size > 24 * 1024 * 1024) {
      error.textContent = 'Choose a PDB under 24 MB.'
      return
    }
    accept(await f.text(), f.name.replace(/\.[^.]+$/, ''))
  }
  if (!desktop) return
  let key, interval
  function cancel() {
    clearInterval(interval)
    if (key) fetch('/api/structure?key=' + key + '&cancel=1').catch(() => {})
    key = null
  }
  dialog.addEventListener('close', cancel, { once: true })
  async function transfer(py) {
    cancel()
    const name = py ? 'PyMOL' : 'ChimeraX'
    try {
      const r = await (await fetch('/api/structure', { method: 'POST' })).json()
      if (!active() || !r.key) return
      key = r.key
      const file = r.file.includes(' ') ? '"' + r.file + '"' : r.file
      const command = py ? 'save ' + file + ', sele, state=1' : 'save ' + file + ' selectedOnly true'
      $('#handoff').innerHTML =
        '<p class="sub">Select protein residues in ' +
        name +
        ', then run this command there. Cellfolio will open the exported selection automatically.</p><input readonly id="transferCommand"><button type="button" class="border" id="copyCmd">Copy command</button>'
      $('#transferCommand').value = command
      $('#copyCmd').onclick = () => {
        $('#transferCommand').select()
        if (document.execCommand('copy')) $('#copyCmd').textContent = 'Copied'
      }
      error.textContent = 'Waiting for ' + name + '…'
      const thisKey = key
      interval = setInterval(async () => {
        try {
          const result = await (await fetch('/api/structure?key=' + thisKey)).json()
          if (!active() || key !== thisKey || result.waiting) return
          cancel()
          if (result.error) throw Error(result.error)
          accept(result.data, name + ' selection')
        } catch (e) {
          error.textContent = e.message
          cancel()
        }
      }, 1100)
    } catch {
      error.textContent = 'Could not start transfer. Use Choose PDB file instead.'
    }
  }
  $('#fromPy').onclick = () => transfer(true)
  $('#fromCx').onclick = () => transfer(false)
}
