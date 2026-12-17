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
    const store = await db()
    await new Promise((resolve, reject) => {
      const tx = store.transaction(['list', 'docs'], 'readwrite')
      tx.objectStore('docs').put(doc, activeDraft)
      tx.objectStore('list').put(
        { id: activeDraft, name: doc.name, created: edited, count: doc.things.length, source: 'Draft' },
        activeDraft,
      )
      tx.oncomplete = resolve
      tx.onabort = tx.onerror = () => reject(tx.error)
    })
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
    '<div class="homeControls"><div class="homeTabs"><button id="myFigures">Figures</button><button id="myTemplates">Templates</button></div><div class="spacer"></div><div class="field">' +
    ico('search') +
    '<input id="findFigure" aria-label="Search figures" type="search" placeholder="Search by name"></div><select aria-label="Sort figures" id="sortFigures"><option value="recent">Most recent</option><option value="name">Name A–Z</option><option value="oldest">Oldest first</option></select>' +
    btn('refreshHome', 'refresh-cw', '', 'Refresh gallery', 'border') +
    '</div>' +
    '<div id="galleryNotice" role="status"></div><div id="cards"></div><div id="starterRow"></div></div>'
  const records = [
    { id: activeDraft, name: doc.name, created: edited, count: doc.things.length, source: 'Current' },
  ]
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
    $('#myFigures').classList.toggle('chosen', !templates)
    $('#myTemplates').classList.toggle('chosen', templates)
    sort.hidden = templates
    const list = (templates ? starters : records).filter((r) =>
      r.name.toLowerCase().includes(searchFigures.toLowerCase().trim()),
    )
    if (!templates)
      list.sort((a, b) =>
        sortOrder === 'name'
          ? a.name.localeCompare(b.name)
          : sortOrder === 'oldest'
            ? new Date(a.created) - new Date(b.created)
            : new Date(b.created) - new Date(a.created),
      )
    grid.replaceChildren()
    if (!list.length) grid.innerHTML = '<p class="sub">No matches. Try another figure name.</p>'
    for (const r of list) {
      if (templates) {
        grid.append(makeTemplate(r))
        continue
      }
      const recent = r.source === 'Current',
        local = r.source === 'Draft'
      grid.append(
        previewCard(
          r,
          async () =>
            recent
              ? doc
              : engine.validate(
                  local
                    ? await draftRead(r.id)
                    : (await requestProject('/' + encodeURIComponent(r.id))).doc,
                ),
          async (d) => {
            if (recent) return closeHome()
            await replaceDoc(clone(d))
            if (local && home.hidden) {
              activeDraft = r.id
              markEdited()
            }
          },
          recent ? 'Current' : local ? 'Draft' : r.source === 'MCP' ? 'MCP' : 'Saved',
          r.count + ' objects · ' + dateLabel(r.created),
        ),
      )
    }
    const starter = $('#starterRow')
    starter.replaceChildren()
    if (!templates && !searchFigures && records.length < 4) {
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
  $('#myFigures').onclick = () => switchTab('figures')
  $('#myTemplates').onclick = acts.allTemplates = () => switchTab('templates')
  render()
  try {
    records.push(...(await draftRead()).filter((r) => r.id !== activeDraft))
  } catch {
    notice.textContent = 'Local drafts could not be loaded.'
  }
  try {
    let cursor
    do {
      const page = await requestProject(cursor ? '?cursor=' + encodeURIComponent(cursor) : '')
      if (token !== homeRun) return
      records.push(...page.figures)
      cursor = page.cursor
    } while (cursor)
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
