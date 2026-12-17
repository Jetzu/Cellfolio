// Project snapshots and the interactive figure builder share the MCP engine.
const { presets } = engine
const miniSvg = (d) => svgDoc(d).replace(/width="[^"]+" height="[^"]+"/, 'width="100%"')
async function templatesUI(container) {
  const figures = [...engine.templates.map((t) => engine.fromTemplate(t.id)), template(3)]
  container.innerHTML =
    btn('builder', 'sparkles', 'Build a figure', '', 'border') +
    figures
      .map(
        (d, i) =>
          '<button class="preview" type="button" aria-label="Open ' +
          esc(d.name) +
          '" id="example' +
          i +
          '"></button><b>' +
          esc(d.name) +
          '</b>',
      )
      .join('')
  await Promise.all(
    figures.map(async (d, i) => {
      const el = container.querySelector('#example' + i)
      el.onclick = () => replaceDoc(clone(d))
      try {
        await loadDoc(d)
        el.innerHTML = miniSvg(d)
      } catch {
        el.textContent = 'Preview unavailable'
      }
    }),
  )
}
let draft
function builder(plan) {
  draft = clone(plan || presets[0])
  modal(
    'Figure builder',
    '<div class="build"><div class="inputs"><label>Figure title<input id="draftTitle" required maxlength="80"></label><div class="row"><label>Layout<select id="typeLayout">' +
      ['Pathway', 'Comparison', 'Cycle', 'Grid']
        .map((n) => '<option value="' + n.toLowerCase() + '">' + n + '</option>')
        .join('') +
      '</select></label><label>Palette<select id="palette">' +
      ['Violet', 'Teal', 'Berry', 'Ocean']
        .map((n) => '<option value="' + n.toLowerCase() + '">' + n + '</option>')
        .join('') +
      '</select></label></div><h3>Objects</h3><div id="steps"></div><button id="plusStep" class="border" type="button">+ Add object</button></div><div class="buildPreview"><div id="diagram"></div><div id="finder" hidden></div></div></div>',
    'Open editable figure',
    () => {
      if (draft.steps.every((s) => s.label.trim()) && draft.name.trim()) replaceDoc(engine.compose(draft))
      else toast('Enter a title and all labels.')
    },
  )
  $('#typeLayout').value = draft.layout || 'pathway'
  $('#palette').value = draft.palette || 'violet'
  $('#draftTitle').value = draft.name
  $('#draftTitle').oninput = (e) => {
    draft.name = e.target.value
    previewDraft()
  }
  $('#typeLayout').onchange = (e) => {
    draft.layout = e.target.value
    previewDraft()
  }
  $('#palette').onchange = (e) => {
    draft.palette = e.target.value
    previewDraft()
  }
  $('#plusStep').onclick = () => {
    draft.steps.push({ icon: 'tc', label: 'T cell' })
    stepUI()
    pickIcon(draft.steps.length - 1)
  }
  stepUI()
}
let previewToken = 0
async function previewDraft() {
  const token = ++previewToken,
    target = $('#diagram')
  if (!target) return
  try {
    if (draft.steps.some((s) => !s.icon)) {
      target.textContent = 'Click each question mark to choose an icon for the unmatched label.'
      return
    }
    const figure = engine.compose(draft)
    await loadDoc(figure)
    if (token !== previewToken) return
    target.innerHTML = miniSvg(figure)
    $$('#steps img').forEach((el, i) => (el.src = art[draft.steps[i].icon]))
  } catch {
    if (token === previewToken) target.textContent = 'Choose an icon and enter a label for each step.'
  }
}
const unknownIcon =
  'data:image/svg+xml;charset=utf-8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48"><text x="12" y="36" font-size="38" fill="#6a48dd">?</text></svg>',
  )
function stepUI() {
  $('#dialog button.primary').disabled = draft.steps.some((s) => !s.icon)
  draft.steps.forEach((s, i) => {
    if (s.icon)
      loadIcon(s.icon)
        .then((data) => {
          if (draft.steps[i] === s && $$('#steps img')[i]) $$('#steps img')[i].src = data
        })
        .catch(() => {})
  })
  $('#finder').hidden = true
  $('#steps').innerHTML = draft.steps
    .map(
      ({ icon, label }, i) =>
        '<div class="row step"><button type="button" aria-label="Change icon" title="Change icon"><img alt="' +
        (icon ? esc(nameOf(byId[icon])) : 'Choose an icon') +
        '" src="' +
        (art[icon] || (icon ? '' : unknownIcon)) +
        '"></button><input required aria-label="Label ' +
        (i + 1) +
        '" maxlength="48" value="' +
        esc(label) +
        '"><button type="button" title="Move up" ' +
        (!i ? 'disabled' : '') +
        '>' +
        ico('chevron-up') +
        '</button><button type="button" title="Remove" ' +
        (draft.steps.length === 2 ? 'disabled' : '') +
        '>' +
        ico('x') +
        '</button></div>',
    )
    .join('')
  $$('.step').forEach((r, i) => {
    const [choose, up, remove] = r.querySelectorAll('button')
    choose.onclick = () => pickIcon(i)
    up.onclick = () => {
      draft.steps.splice(i - 1, 0, draft.steps.splice(i, 1)[0])
      stepUI()
    }
    remove.onclick = () => {
      draft.steps.splice(i, 1)
      stepUI()
    }
    r.querySelector('input').oninput = (e) => {
      draft.steps[i].label = e.target.value
      previewDraft()
    }
  })
  $('#plusStep').disabled = draft.steps.length >= 8
  icons()
  previewDraft()
}
function planLabel(i, a) {
  return draft.fromChat ? draft.steps[i].label : nameOf(a).slice(0, 48)
}
function pickIcon(i) {
  const finder = $('#finder')
  finder.hidden = false
  finder.innerHTML =
    '<div class="row"><input type="search" aria-label="Find icon" placeholder="Find an icon"><button type="button" title="Back to preview">' +
    ico('x') +
    '</button></div><div class="choices"></div>'
  const input = finder.querySelector('input'),
    grid = finder.querySelector('.choices')
  finder.querySelector('button').onclick = () => (finder.hidden = true)
  function results() {
    const list = input.value ? engine.search(input.value, 40).map((r) => byId[r.id]) : ordered.slice(0, 30)
    grid.innerHTML = ''
    if (!list.length) grid.textContent = 'No matches'
    for (const a of list) {
      const el = document.createElement('button')
      el.type = 'button'
      el.title = nameOf(a)
      el.innerHTML = '<img alt=""><span class="clip">' + esc(nameOf(a)) + '</span>'
      grid.append(el)
      loadIcon(a.id)
        .then((data) => (el.firstChild.src = data))
        .catch(() => (el.disabled = true))
      el.onclick = () => {
        draft.steps[i] = { icon: a.id, label: planLabel(i, a) }
        stepUI()
      }
    }
  }
  input.oninput = results
  input.onkeydown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      grid.querySelector('button')?.click()
    }
  }
  input.focus()
  results()
  icons()
}
async function requestProject(suffix = '', options = {}) {
  const response = await fetch('/api/figures' + suffix, options)
  const payload = await response.json()
  if (!response.ok) throw Error(payload.error || 'Project unavailable')
  return payload
}
function saveCopy() {
  modal(
    'Save project copy',
    '<label>Project name<input required maxlength="80" id="copyName" value="' +
      esc(doc.name) +
      '"></label><p class="sub">Save an editable snapshot, including placed images, in Projects. Your connected Cellfolio MCP can access saved figures. Canvas changes stay in this device until you save another copy.</p>',
    'Save copy',
    async () => {
      try {
        const copy = engine.validate({ ...doc, name: $('#copyName').value })
        await requestProject('', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(copy),
        })
        toast('Copy saved in Projects')
        if (panel === 'projects') panelUI()
      } catch (e) {
        toast(e.message || 'Could not save this project')
      }
    },
  )
}
async function projectsUI(l) {
  l.innerHTML =
    btn('saveCopy', 'cloud-upload', 'Save current copy', '', 'border') +
    '<div class="row"><h3>Saved figures</h3><span class="spacer"></span>' +
    btn('refreshProjects', 'refresh-cw', '', 'Refresh projects') +
    '</div><div id="records"></div>'
  const list = l.querySelector('#records')
  async function more(cursor) {
    const wait = document.createElement('p')
    wait.className = 'sub'
    wait.textContent = 'Loading projects…'
    list.append(wait)
    try {
      const page = await requestProject(cursor ? '?cursor=' + encodeURIComponent(cursor) : '')
      wait.remove()
      if (!page.figures.length && !cursor)
        list.innerHTML =
          '<p class="sub">Save your first copy or create a figure with Cellfolio MCP. Your saved figures will appear here.</p>'
      for (const r of page.figures) {
        const b = document.createElement('button')
        b.className = 'record'
        b.innerHTML =
          ico(r.source === 'MCP' ? 'sparkles' : 'file-image') +
          '<span><strong class="clip">' +
          esc(r.name) +
          '</strong><small>' +
          esc(r.source) +
          ' · ' +
          r.count +
          ' objects · ' +
          new Date(r.created).toLocaleDateString() +
          '</small></span>'
        b.onclick = () => openRecord(r.id)
        list.append(b)
      }
      if (page.cursor) {
        const b = document.createElement('button')
        b.textContent = 'Load more'
        list.append(b)
        b.onclick = () => {
          b.remove()
          more(page.cursor)
        }
      }
      icons()
    } catch {
      wait.textContent = 'Projects are unavailable. Use File to download a local copy.'
    }
  }
  more()
}
async function openRecord(key) {
  try {
    const record = await requestProject('/' + encodeURIComponent(key))
    const d = engine.validate(record.doc)
    await loadDoc(d)
    modal(
      d.name,
      '<div class="projectPreview">' +
        miniSvg(d) +
        '</div><p class="sub">Open a working copy on this canvas. Your current canvas will be replaced. Save it first if you need to keep it.</p>',
      'Open copy',
      () => replaceDoc(d),
    )
  } catch {
    toast('Unable to open the saved figure. Check your account and project link.')
  }
}
function openHash() {
  const m = location.hash.match(/^#figure=([\da-f-]+)$/)
  if (m) {
    history.replaceState(null, '', location.pathname + location.search)
    closeHome()
    openRecord(m[1])
  }
}
let snap = false
function friends(k) {
  const source = doc.things.find((o) => o.id === k)
  return doc.things
    .filter((o) => !o.locked && !o.hidden && (o.id === k || (source?.group && o.group === source.group)))
    .map((o) => o.id)
}
function selectItem(k, shift) {
  const next = friends(k)
  setSelection(
    !shift
      ? next
      : sel.includes(k)
        ? sel.filter((i) => !next.includes(i))
        : [...new Set([...sel, ...next])],
  )
}
function toggleGroup() {
  if (sel.length < 2) return
  const group = one().group
  const same = group && current().every((o) => o.group === group)
  const key = id()
  change(() =>
    current().forEach((o) => {
      if (same) delete o.group
      else o.group = key
    }),
  )
}
function duplicateItems(arr) {
  const groups = new Map()
  const keys = new Map(arr.map((o) => [o.id, id()]))
  return clone(arr).map((o) => {
    if (o.from && o.to) {
      if (keys.has(o.from) && keys.has(o.to)) {
        o.from = keys.get(o.from)
        o.to = keys.get(o.to)
      } else {
        delete o.from
        delete o.to
      }
    }
    if (o.group) {
      if (!groups.has(o.group)) groups.set(o.group, id())
      o.group = groups.get(o.group)
    }
    return { ...o, id: keys.get(o.id), x: o.x + 24, y: o.y + 24 }
  })
}
function layerUI(el) {
  const fragment = document.createDocumentFragment()
  for (const o of doc.things.slice().reverse()) {
    const row = document.createElement('div')
    row.className = 'row layer' + (sel.includes(o.id) ? ' selected' : '')
    row.innerHTML =
      '<button class="layerName" ' +
      (o.locked || o.hidden ? 'disabled' : '') +
      '>' +
      (o.key || o.src
        ? '<img alt="" src="' + esc(o.src || art[o.key] || '') + '">'
        : ico(o.kind === 'text' ? 'type' : 'shapes')) +
      '<span class="clip">' +
      esc(o.text || o.iconName || (o.key ? nameOf(byId[o.key]) : o.kind)) +
      '</span></button><button title="' +
      (o.hidden ? 'Show' : 'Hide') +
      '">' +
      ico(o.hidden ? 'eye-off' : 'eye') +
      '</button><button title="' +
      (o.locked ? 'Unlock' : 'Lock') +
      '">' +
      ico(o.locked ? 'lock' : 'lock-open') +
      '</button>'
    const [pick, show, lock] = row.querySelectorAll('button')
    pick.oncontextmenu = (e) => {
      e.preventDefault()
      if (e.ctrlKey) selectItem(o.id, true)
    }
    pick.onclick = (e) => selectItem(o.id, e.shiftKey || e.ctrlKey || e.altKey || e.metaKey)
    function flip(field) {
      const y = el.scrollTop
      change(() => {
        o[field] = !o[field]
        sel = []
      })
      $('#list').scrollTop = y
    }
    show.onclick = () => flip('hidden')
    lock.onclick = () => flip('locked')
    fragment.append(row)
  }
  if (!doc.things.length) el.textContent = 'No layers yet'
  el.append(fragment)
}
function advancedOptions(o) {
  if (sel.length > 1) {
    const same = o.group && current().every((x) => x.group === o.group)
    return btn('group', same ? 'ungroup' : 'group', '', same ? 'Ungroup' : 'Group') + sep
  }
  if (o.kind === 'strand') return ''
  if (o.key || o.src)
    return btn(
      'flip',
      'flip-horizontal-2',
      'Flip',
      'Flip horizontally',
      'toolCaption ' + (o.flip ? 'active' : ''),
    )
  if (o.kind === 'text') return btn('italic', 'italic', '', 'Italic', o.italic ? 'active' : '')
  if (['line', 'arrow', 'leader'].includes(o.kind))
    return (
      btn('dash', 'between-horizontal-start', '', 'Dashed line', o.dashed ? 'active' : '') +
      '<input id="weight" type="number" title="Stroke width" min="1" max="30" value="' +
      (o.weight || 3) +
      '">'
    )
  return ''
}
function printFigure() {
  const style = document.createElement('style')
  style.textContent = '@page{size:' + doc.w + 'px ' + doc.h + 'px;margin:0}'
  const preview = document.createElement('section')
  preview.id = 'printArea'
  preview.innerHTML = svgDoc(doc)
  document.head.append(style)
  document.body.append(preview)
  window.addEventListener(
    'afterprint',
    () => {
      style.remove()
      preview.remove()
    },
    { once: true },
  )
  setTimeout(() => window.print(), 100)
}
Object.assign(acts, {
  builder,
  saveCopy,
  refreshProjects: panelUI,
  group: toggleGroup,
  align: () => openPanel('arrange'),
  print: printFigure,
  flip: () => change(() => (one().flip = !one().flip)),
  italic: () => changeEmphasis('italic'),
  dash: () => change(() => (one().dashed = !one().dashed)),
  grid: () => {
    snap = !snap
    $('#paper').classList.toggle('gridOn', snap)
    toolbar()
    canvas()
    toast(snap ? 'Snap to 20 px grid enabled' : 'Grid off')
  },
})
