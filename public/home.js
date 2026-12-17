const home = $('#home'),
  openingLink = !!location.hash
let activeDraft = localStorage.cfActive || id(),
  edited = Number(localStorage.cfEdited) || Date.now()
let homeRun = 0,
  watcher,
  homeMode = 'figures',
  sortOrder = 'recent',
  searchFigures = '',
  archiveDB
function markEdited() {
  edited = Date.now()
  try {
    localStorage.removeItem('cfVacant')
    localStorage.cfActive = activeDraft
    localStorage.cfEdited = String(edited)
  } catch {}
}
function db() {
  if (!archiveDB)
    archiveDB = new Promise((resolve, reject) => {
      const req = indexedDB.open('CellfolioDrafts', 1)
      req.onupgradeneeded = () => {
        req.result.createObjectStore('docs')
        req.result.createObjectStore('list')
      }
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    })
  return archiveDB
}
async function archiveCurrent() {
  if (!doc.things.length && doc.name === 'Untitled figure') return true
  try {
    await putDraft(activeDraft, doc, edited)
    return true
  } catch {
    toast('Could not preserve this draft. Check available disk space before switching figures.')
    return false
  }
}
async function draftRead(key) {
  const store = await db()
  return new Promise((resolve, reject) => {
    const req = key
      ? store.transaction('docs').objectStore('docs').get(key)
      : store.transaction('list').objectStore('list').getAll()
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}
function closeHome() {
  closeFigureMenu()
  homeRun++
  watcher?.disconnect()
  home.hidden = true
  home.innerHTML = ''
  document.querySelector('main').inert = false
  $('header').inert = false
  canvas()
}
function dateLabel(value) {
  return new Date(value).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}
function previewCard(record, fetchDoc, open, tag, detail) {
  const card = document.createElement('button')
  card.className = 'figureCard'
  card.setAttribute('aria-label', 'Open ' + record.name)
  card.innerHTML =
    '<div class="thumb"><span class="loadingArt">Loading preview…</span></div><div class="cardLabel"><strong class="clip">' +
    esc(record.name) +
    '</strong><span>' +
    esc(detail) +
    '</span></div>' +
    (tag ? '<div class="badge">' + esc(tag) + '</div>' : '')
  let pending
  const fetchOnce = () =>
    (pending ??= fetchDoc().catch((e) => {
      pending = null
      throw e
    }))
  card.preview = async () => {
    const thumb = card.querySelector('.thumb')
    try {
      const figure = await fetchOnce()
      await loadDoc(figure)
      if (card.isConnected) thumb.innerHTML = miniSvg(figure)
    } catch {
      thumb.textContent = 'Preview unavailable'
    }
  }
  card.onclick = async () => {
    try {
      card.disabled = true
      const figure = await fetchOnce()
      if (card.isConnected) await open(figure)
    } catch {
      toast('Unable to open this figure. Try refreshing the gallery.')
    } finally {
      card.disabled = false
    }
  }
  watcher.observe(card)
  return card
}
async function showHome() {
  if (drag || dialog.open) return
  closeFigureMenu()
  const token = ++homeRun
  popup.hidden = true
  home.hidden = false
  $('main').inert = true
  $('header').inert = true
  home.innerHTML =
    '<div class="homeHeader"><div class="homeInner"><div class="brand">' +
    $('.brand').innerHTML +
    '</div><div class="spacer"></div>' +
    btn('resume', 'arrow-right', 'Back to editor') +
    '</div></div>' +
    '<div class="homeBody"><div class="homeTitle"><h1>My workspace</h1><div class="spacer"></div>' +
    btn('open', 'folder-open', 'Open file', '', 'border') +
    btn('new', 'plus', 'New figure', '', 'primary') +
    '</div>' +
    '<div class="homeControls"><div class="homeTabs"><button id="myFigures">Figures</button><button id="myTemplates">Templates</button><button id="myTrash">Trash</button></div><div class="spacer"></div><div class="field">' +
    ico('search') +
    '<input id="findFigure" aria-label="Search figures" type="search" placeholder="Search by name"></div><select aria-label="Sort figures" id="sortFigures"><option value="recent">Most recent</option><option value="name">Name A–Z</option><option value="oldest">Oldest first</option></select>' +
    btn('refreshHome', 'refresh-cw', '', 'Refresh gallery', 'border') +
    '</div>' +
    '<div id="galleryNotice" role="status"></div><div id="cards"></div><div id="starterRow"></div></div>'
  const records =
    localStorage.cfVacant === activeDraft && !doc.things.length
      ? []
      : [{ id: activeDraft, name: doc.name, created: edited, count: doc.things.length, source: 'Current' }]
  const starters = engine.templates.map((t) => ({
    ...t,
    source: 'Template',
    name: engine.fromTemplate(t.id).name,
  }))
  const grid = $('#cards'),
    notice = $('#galleryNotice')
  const filter = $('#findFigure'),
    sort = $('#sortFigures')
  filter.value = searchFigures
  sort.value = sortOrder
  const makeTemplate = (t) =>
    previewCard(
      t,
      async () => engine.fromTemplate(t.id),
      (d) => replaceDoc(clone(d)),
      '',
      'Editable template',
    )
  function render() {
    if (token !== homeRun) return
    closeFigureMenu()
    watcher?.disconnect()
    watcher = new IntersectionObserver(
      (entries) => {
        for (const e of entries)
          if (e.isIntersecting) {
            watcher.unobserve(e.target)
            e.target.preview()
          }
      },
      { root: home, rootMargin: '250px' },
    )
    const templates = homeMode === 'templates'
    const trash = homeMode === 'trash'
    $('#myFigures').classList.toggle('chosen', !templates && !trash)
    $('#myTrash').classList.toggle('chosen', trash)
    $('#myTrash').textContent =
      'Trash' +
      (records.some((r) => r.trashedAt) ? ' (' + records.filter((r) => r.trashedAt).length + ')' : '')
    filter.placeholder = trash ? 'Search trash' : 'Search by name'
    $('#myTemplates').classList.toggle('chosen', templates)
    sort.hidden = templates
    const list = (templates ? starters : records.filter((r) => Boolean(r.trashedAt) === trash)).filter(
      (r) => r.name.toLowerCase().includes(searchFigures.toLowerCase().trim()),
    )
    if (!templates)
      list.sort((a, b) =>
        sortOrder === 'name'
          ? a.name.localeCompare(b.name)
          : sortOrder === 'oldest'
            ? new Date(a.trashedAt || a.created) - new Date(b.trashedAt || b.created)
            : new Date(b.trashedAt || b.created) - new Date(a.trashedAt || a.created),
      )
    grid.replaceChildren()
    if (!list.length)
      grid.innerHTML =
        '<div class="galleryEmpty">' +
        ico(trash ? 'trash-2' : 'folder-open') +
        '<strong>' +
        (searchFigures ? 'No matching figures' : trash ? 'Trash is empty' : 'No figures yet') +
        '</strong><span>' +
        (searchFigures
          ? 'Try another name.'
          : trash
            ? 'Figures you move here can be restored.'
            : 'Create a figure or open a project file.') +
        '</span></div>'
    for (const r of list) {
      if (templates) {
        grid.append(makeTemplate(r))
        continue
      }
      const recent = r.source === 'Current',
        local = r.source === 'Draft'
      const card = previewCard(
        r,
        () => getFigure(r),
        async (d) => {
          if (recent) return closeHome()
          await replaceDoc(clone(d), local ? r.id : undefined)
        },
        recent ? 'Current' : local ? 'Draft' : r.source === 'MCP' ? 'MCP' : 'Saved',
        trash ? 'Trashed ' + dateLabel(r.trashedAt) : r.count + ' objects · ' + dateLabel(r.created),
      )
      grid.append(withActions(card, r, records))
    }
    const starter = $('#starterRow')
    starter.replaceChildren()
    if (!templates && !trash && !searchFigures && list.length < 4) {
      starter.innerHTML =
        '<div class="row"><h2>Start from a template</h2><div class="spacer"></div>' +
        btn('allTemplates', 'arrow-right', 'All templates') +
        '</div><div class="starters"></div>'
      for (const t of starters.slice(0, 4)) starter.lastChild.append(makeTemplate(t))
    }
    icons()
  }
  filter.oninput = () => {
    searchFigures = filter.value
    render()
  }
  sort.onchange = () => {
    sortOrder = sort.value
    render()
  }
  function switchTab(tab) {
    homeMode = tab
    searchFigures = filter.value = ''
    render()
  }
  $('#myTrash').onclick = () => switchTab('trash')
  $('#myFigures').onclick = () => switchTab('figures')
  $('#myTemplates').onclick = acts.allTemplates = () => switchTab('templates')
  notice.textContent = 'Loading figures…'
  try {
    records.push(...(await draftRead()).filter((r) => r.id !== activeDraft))
  } catch {
    notice.textContent = 'Local drafts could not be loaded.'
  }
  if (token !== homeRun) return
  if (notice.textContent === 'Loading figures…') notice.textContent = ''
  try {
    for (const trash of [false, true]) {
      let cursor
      do {
        const params = new URLSearchParams()
        if (trash) params.set('trash', '1')
        if (cursor) params.set('cursor', cursor)
        const page = await requestProject('?' + params)
        if (token !== homeRun) return
        records.push(...page.figures)
        cursor = page.cursor
      } while (cursor)
    }
  } catch {
    notice.textContent += ' Saved projects are unavailable. Refresh to retry.'
  }
  render()
}
Object.assign(acts, {
  home: () => {
    homeMode = 'figures'
    searchFigures = ''
    showHome()
  },
  resume: closeHome,
  refreshHome: showHome,
})

async function putDraft(key, figure, created, trashedAt) {
  const store = await db()
  return new Promise((resolve, reject) => {
    const tx = store.transaction(['list', 'docs'], 'readwrite')
    tx.objectStore('docs').put(figure, key)
    tx.objectStore('list').put(
      { id: key, name: figure.name, created, count: figure.things.length, source: 'Draft', trashedAt },
      key,
    )
    tx.oncomplete = resolve
    tx.onabort = tx.onerror = () => reject(tx.error)
  })
}
function isDraft(r) {
  return r.source === 'Current' || r.source === 'Draft'
}
async function getFigure(r) {
  if (r.source === 'Current') {
    if (r.id !== activeDraft) throw Error('The active figure changed. Refresh and retry.')
    return doc
  }
  if (isDraft(r)) return await draftRead(r.id)
  return engine.validate(
    (await requestProject('/' + encodeURIComponent(r.id) + (r.trashedAt ? '?trash=1' : ''))).doc,
  )
}
async function manageFigure(r, action, name) {
  if (!isDraft(r)) {
    await requestProject('/' + encodeURIComponent(r.id), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, name }),
    })
    return
  }
  const figure = await getFigure(r)
  if (!figure) throw Error('Draft unavailable. Refresh and retry.')
  if (action === 'duplicate') return putDraft(id(), { ...figure, name }, Date.now())
  if (action === 'rename') {
    if (r.source === 'Current') {
      localStorage.cellfolio_v1 = JSON.stringify({ ...doc, name })
      change(() => (doc.name = name))
    } else await putDraft(r.id, { ...figure, name }, Date.now())
    return
  }
  if (action === 'restore') return putDraft(r.id, figure, r.created)
  if (action !== 'trash') throw Error('Unknown figure action')
  await putDraft(r.id, figure, r.created, new Date().toISOString())
  if (r.source === 'Current') {
    // Save the restorable copy first. A blank editor stays out of the gallery until used.
    const blank = template(3)
    try {
      localStorage.cellfolio_v1 = JSON.stringify(blank)
    } catch (error) {
      await putDraft(r.id, figure, r.created)
      throw error
    }
    doc = blank
    activeDraft = id()
    sel = []
    past = []
    future = []
    mode = 'select'
    resetChat()
    toolbar()
    fit()
    finish()
    try {
      localStorage.cfVacant = activeDraft
    } catch {}
  }
}
function nextCopyName(name, records) {
  const names = new Set(records.map((r) => r.name.toLowerCase()))
  for (let i = 1; ; i++) {
    const suffix = i === 1 ? ' copy' : ' copy ' + i
    const proposed = name.slice(0, 100 - suffix.length).trimEnd() + suffix
    if (!names.has(proposed.toLowerCase())) return proposed
  }
}
let figureMenuButton = null,
  workingOnFigure = false
function closeFigureMenu(focus = false) {
  const el = $('#figureMenu')
  if (!el) return false
  el.remove()
  figureMenuButton?.setAttribute('aria-expanded', 'false')
  if (focus) figureMenuButton?.focus({ preventScroll: true })
  figureMenuButton = null
  return true
}
document.addEventListener('pointerdown', (e) => {
  if (!e.target.closest('#figureMenu,.moreFigure')) closeFigureMenu()
})
window.addEventListener('resize', () => closeFigureMenu())
home.addEventListener('scroll', () => closeFigureMenu())
document.addEventListener('focusin', (e) => {
  if (!e.target.closest('#figureMenu,.moreFigure')) closeFigureMenu()
})
function openFigureMenu(trigger, r, records, open) {
  const same = trigger === figureMenuButton
  closeFigureMenu()
  if (same || workingOnFigure) return
  const menu = document.createElement('div')
  menu.id = 'figureMenu'
  menu.setAttribute('role', 'menu')
  menu.setAttribute('aria-label', 'Actions for ' + r.name)
  figureMenuButton = trigger
  trigger.setAttribute('aria-expanded', 'true')
  const actions = r.trashedAt
    ? [
        ['restore', 'rotate-ccw', 'Restore'],
        ['download', 'download', 'Download project'],
      ]
    : [
        ['open', 'folder-open', 'Open'],
        ['rename', 'pencil', 'Rename'],
        ['duplicate', 'copy', 'Duplicate'],
        ['download', 'download', 'Download project'],
        ['svg', 'image', 'Export SVG'],
        ['trash', 'trash-2', 'Move to Trash'],
      ]
  for (const [key, icon, label] of actions) {
    const b = document.createElement('button')
    b.dataset.figureAction = key
    b.setAttribute('role', 'menuitem')
    b.innerHTML = ico(icon) + '<span>' + label + '</span>'
    b.onclick = () => {
      closeFigureMenu(true)
      if (key === 'open') return open()
      if (key === 'rename' || key === 'trash') return confirmFigure(r, key)
      runFigureAction(r, key, key === 'duplicate' ? nextCopyName(r.name, records) : undefined)
    }
    menu.append(b)
  }
  home.append(menu)
  icons()
  const rect = trigger.getBoundingClientRect()
  const top =
    rect.bottom + 5 + menu.offsetHeight < innerHeight - 8
      ? rect.bottom + 5
      : rect.top - menu.offsetHeight - 5
  menu.style.top = Math.max(8, top) + 'px'
  menu.style.left =
    Math.max(8, Math.min(innerWidth - menu.offsetWidth - 8, rect.right - menu.offsetWidth)) + 'px'
  menu.onkeydown = (e) => {
    const buttons = [...menu.children],
      i = buttons.indexOf(document.activeElement)
    if (e.key === 'Tab') {
      closeFigureMenu(true)
      return
    }
    const index = {
      ArrowUp: (i + buttons.length - 1) % buttons.length,
      ArrowDown: (i + 1) % buttons.length,
      Home: 0,
      End: buttons.length - 1,
    }[e.key]
    if (index !== undefined) {
      e.preventDefault()
      buttons[index].focus()
    }
  }
  menu.firstChild.focus({ preventScroll: true })
}
function confirmFigure(r, key) {
  const trash = key === 'trash'
  modal(
    trash ? 'Move figure to Trash?' : 'Rename figure',
    (trash
      ? '<p class="figureConfirm">You can restore <strong>' +
        esc(r.name) +
        '</strong> from Trash at any time.</p>'
      : '<label>Figure name<input id="figureName" autocomplete="off" required maxlength="100" value="' +
        esc(r.name) +
        '" autofocus></label>') +
      '<div class="confirmButtons"><button type="button" class="border" data-a="close">Cancel</button><button type="submit" class="primary ' +
      (trash ? 'danger' : '') +
      '">' +
      (trash ? 'Move to Trash' : 'Rename') +
      '</button></div>',
  )
  const input = $('#figureName')
  if (input) {
    input.select()
    input.oninput = () => input.setCustomValidity('')
  } else $('.confirmButtons button').focus()
  dialog.querySelector('form').onsubmit = (e) => {
    e.preventDefault()
    const name = input?.value.trim()
    if (input && !name) {
      input.setCustomValidity('Enter a figure name.')
      input.reportValidity()
      return
    }
    dialog.close()
    if (!trash && name === r.name) return
    runFigureAction(r, key, name)
  }
}
async function runFigureAction(r, key, name) {
  if (workingOnFigure) return
  workingOnFigure = true
  const token = homeRun
  home.inert = true
  try {
    if (key === 'download' || key === 'svg') {
      const d = await getFigure(r)
      if (key === 'download') download(JSON.stringify(d), 'application/json', 'cellfolio', d.name)
      else {
        await loadDoc(d)
        download(exportSvg(d), 'image/svg+xml', 'svg', d.name)
      }
      return
    }
    await manageFigure(r, key, name)
    if (token !== homeRun) return
    if (panel === 'projects') panelUI()
    if (name && !name.toLowerCase().includes(searchFigures.toLowerCase().trim())) searchFigures = ''
    await showHome()
    toast(
      {
        rename: 'Figure renamed',
        duplicate: 'Created “' + name + '”',
        trash: 'Moved to Trash',
        restore: 'Restored to Figures',
      }[key],
    )
  } catch (error) {
    toast(error.message || 'Unable to update this figure. Try refreshing the gallery.')
  } finally {
    home.inert = false
    workingOnFigure = false
  }
}
function withActions(card, r, records) {
  const wrap = document.createElement('article')
  wrap.className = 'figureTile'
  wrap.dataset.figureId = r.id
  const trigger = document.createElement('button')
  trigger.className = 'moreFigure'
  trigger.innerHTML = ico('ellipsis')
  trigger.setAttribute('aria-label', 'More actions for ' + r.name)
  trigger.title = 'More actions'
  trigger.setAttribute('aria-expanded', 'false')
  trigger.setAttribute('aria-haspopup', 'menu')
  trigger.onclick = () => openFigureMenu(trigger, r, records, () => card.click())
  wrap.oncontextmenu = (e) => {
    e.preventDefault()
    if (trigger !== figureMenuButton) trigger.click()
  }
  wrap.append(card, trigger)
  if (r.trashedAt) {
    card.setAttribute('aria-label', 'Preview ' + r.name)
    card.onclick = async () => {
      try {
        const d = await getFigure(r)
        await loadDoc(d)
        if (!card.isConnected) return
        modal(r.name, '<div class="projectPreview">' + miniSvg(d) + '</div>', 'Restore figure', () =>
          runFigureAction(r, 'restore'),
        )
      } catch {
        toast('Unable to preview this figure.')
      }
    }
    const restore = document.createElement('button')
    restore.className = 'restoreFigure'
    restore.innerHTML = ico('rotate-ccw') + 'Restore'
    restore.onclick = () => runFigureAction(r, 'restore')
    wrap.append(restore)
  }
  return wrap
}
