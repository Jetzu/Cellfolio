// The editor is a temporary layer over the page. One commit = one undo step.
let typeSession = null
const typefaces = ['Arial', 'Helvetica', 'Georgia', 'Times New Roman', 'Verdana', 'Courier New']
const textTools = [
  ['bold', 'bold', 'Bold'],
  ['italic', 'italic', 'Italic'],
  ['underline', 'underline', 'Underline'],
  ['subscript', 'subscript', 'Subscript'],
  ['superscript', 'superscript', 'Superscript'],
]
function textStyle(el, o) {
  Object.assign(el.style, {
    fontFamily: (o.family || 'Arial') + ',sans-serif',
    fontSize: o.fs + 'px',
    color: o.color,
    lineHeight: String(o.leading || 1.25),
    textAlign: { start: 'left', middle: 'center', end: 'right' }[o.align] || 'center',
    width: Math.max(o.w, 1) + 'px',
    fontWeight: o.bold ? '700' : '400',
    fontStyle: o.italic ? 'italic' : 'normal',
    textDecoration: o.underline ? 'underline' : 'none',
  })
}
function fillType(el, o) {
  el.replaceChildren()
  for (const [a, b, style] of textPieces(o)) {
    let part = document.createTextNode(o.text.slice(a, b))
    if (o.runs) {
      for (const [bit, tag] of [
        [1, 'b'],
        [2, 'i'],
        [4, 'u'],
        [8, 'sup'],
        [16, 'sub'],
      ]) {
        if (!(style & bit)) continue
        const wrap = document.createElement(tag)
        wrap.append(part)
        part = wrap
      }
    }
    el.append(part)
  }
}
// Record soft wraps separately so text reflows when a side handle is dragged.
// Use the browser's own font metrics, then share the breaks with the SVG exporter.
let measureBox
function reflowText(o, fit = false) {
  if (!measureBox) {
    measureBox = document.createElement('div')
    measureBox.className = 'typeBody typeMeasure'
    measureBox.setAttribute('aria-hidden', 'true')
    document.body.append(measureBox)
  }
  o.w = Math.max(o.w, Math.min(16, o.fs))
  textStyle(measureBox, o)
  fillType(measureBox, o)
  const walker = document.createTreeWalker(measureBox, NodeFilter.SHOW_TEXT)
  const wraps = [],
    range = document.createRange(),
    pitch = o.fs * (o.leading || 1.25)
  let pos = 0,
    previous = null,
    rows = 1
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const start = pos
    for (const letter of n.data) {
      if (letter === '\n') {
        previous = null
        rows++
      } else {
        const k = pos - start
        range.setStart(n, k)
        range.setEnd(n, k + letter.length)
        const rect = range.getBoundingClientRect()
        const center = rect.top + rect.height / 2
        if (previous !== null && center - previous > pitch * 0.6) {
          wraps.push(pos)
          rows++
        }
        if (rect.height) previous = center
      }
      pos += letter.length
    }
  }
  if (wraps.length) o.wraps = wraps
  else delete o.wraps
  const height = Math.max(pitch * rows, 1)
  o.h = fit ? height : Math.max(height, o.h)
}
function changeEmphasis(key) {
  const o = one(),
    bit = key === 'bold' ? 1 : 2
  change(() => {
    if (o.runs) {
      const on = !o.runs.every((r) => r[2] & bit)
      for (const r of o.runs) r[2] = on ? r[2] | bit : r[2] & ~bit
      o[key] = on
    } else o[key] = !o[key]
    reflowText(o)
  })
}
function positionEditor() {
  if (!typeSession) return
  const { box, body, o } = typeSession
  const page = $('#paper')
  const original = page.querySelector('[data-id="' + o.id + '"]')
  if (original) original.style.visibility = 'hidden'
  textStyle(body, o)
  box.style.width = o.w + 'px'
  box.style.minHeight = o.h + 'px'
  const h = Math.max(o.h, body.offsetHeight)
  Object.assign(box.style, {
    left: parseFloat(page.style.left) + o.x * scale + 'px',
    top: parseFloat(page.style.top) + o.y * scale + 'px',
    transform: 'scale(' + scale + ') rotate(' + o.rot + 'deg)',
    transformOrigin: '0 0',
    outlineWidth: 1.75 / scale + 'px',
  })
  const angle = (o.rot * Math.PI) / 180
  box.style.translate =
    ((o.w * (1 - Math.cos(angle)) + h * Math.sin(angle)) * scale) / 2 +
    'px ' +
    ((h * (1 - Math.cos(angle)) - o.w * Math.sin(angle)) * scale) / 2 +
    'px'
}
function readTypeBody(body, o) {
  let text = '',
    runs = []
  function append(t, f) {
    if (!t) return
    const a = text.length
    text += t
    if (runs.at(-1)?.[2] === f) runs.at(-1)[1] = text.length
    else runs.push([a, text.length, f])
  }
  function visit(node, inherit = 0) {
    if (node.nodeType === 3) {
      append(node.data.replaceAll('\u00a0', ' '), inherit)
      return
    }
    if (node.nodeType !== 1) return
    if (node.tagName === 'BR') {
      if (node.nextSibling) append('\n', inherit)
      return
    }
    if (node !== body && ['DIV', 'P'].includes(node.tagName) && node.previousSibling) append('\n', inherit)
    const s = getComputedStyle(node)
    const f =
      (Number(s.fontWeight) >= 600 ? 1 : 0) |
      (s.fontStyle === 'italic' ? 2 : 0) |
      (s.textDecorationLine.includes('underline') ? 4 : inherit & 4) |
      (s.verticalAlign === 'super' ? 8 : s.verticalAlign === 'sub' ? 16 : inherit & 24)
    node.childNodes.forEach((n) => visit(n, f))
  }
  visit(body)
  o.text = text
  for (const [key, flag] of [
    ['bold', 1],
    ['italic', 2],
    ['underline', 4],
  ])
    o[key] = runs.length > 0 && runs.every((r) => r[2] & flag)
  if (runs.length > 1 || runs[0]?.[2] & 24) o.runs = runs
  else delete o.runs
}
function endType(commit = true) {
  if (!typeSession) return true
  const { body, box, bar, o, original, prior, minH } = typeSession
  if (
    original &&
    body.innerHTML === typeSession.initial &&
    ['color', 'family', 'fs', 'align', 'leading'].every((k) => o[k] === original[k])
  )
    commit = false
  if (commit) {
    readTypeBody(body, o)
    if (o.text.length > 4000) {
      toast('Use up to 4,000 characters per text box.')
      body.focus()
      return false
    }
  }
  typeSession = null
  box.remove()
  bar.remove()
  $('#options').hidden = false
  sel = prior
  if (commit && o.text.trim()) {
    o.h = minH
    reflowText(o)
    if (original) {
      if (JSON.stringify(o) !== JSON.stringify(original))
        change(() => Object.assign(original, { runs: undefined, wraps: undefined }, o))
      else paint()
    } else inserted(o)
  } else paint()
  return true
}
function editText(original, x = doc.w / 2, y = doc.h / 2, fs = 28, frame) {
  if (typeSession && !endType()) return
  const w = Math.min(doc.w, Math.max(46, frame?.w || Math.max(280, fs * 10)))
  const h = Math.max(fs * 1.25, frame?.h || 0)
  const o = original
    ? clone(original)
    : item(
        'text',
        Math.max(0, Math.min(doc.w - w, frame ? x : x - w / 2)),
        Math.max(0, Math.min(doc.h - h, frame ? y : y - h / 2)),
        w,
        h,
        { text: '', fs, bold: fs > 30, color: '#27324c', align: frame ? 'start' : 'middle' },
      )
  const box = document.createElement('div'),
    body = document.createElement('div'),
    bar = document.createElement('div')
  const prior = sel.slice()
  sel = []
  lastClick = null
  mode = 'select'
  toolbar()
  paint()
  box.id = 'typeBox'
  body.className = 'typeBody'
  body.contentEditable = 'true'
  body.spellcheck = false
  body.setAttribute('role', 'textbox')
  body.setAttribute('aria-multiline', 'true')
  body.setAttribute('aria-label', 'Edit text on canvas')
  body.dataset.hint = 'Type here'
  bar.id = 'typeRibbon'
  bar.setAttribute('role', 'toolbar')
  bar.setAttribute('aria-label', 'Text formatting')
  const button = (key, icon, label, cls = '') =>
    '<button type="button" class="' +
    cls +
    '" data-type="' +
    key +
    '" title="' +
    label +
    '" aria-label="' +
    label +
    '">' +
    ico(icon) +
    '</button>'
  const choice = (key, label, values, selected) =>
    '<select data-style="' +
    key +
    '" aria-label="' +
    label +
    '" title="' +
    label +
    '">' +
    values
      .map(
        (v) =>
          '<option value="' +
          v +
          '" ' +
          (v === selected ? 'selected' : '') +
          '>' +
          v +
          (key === 'leading' ? '×' : '') +
          '</option>',
      )
      .join('') +
    '</select>'
  bar.innerHTML =
    choice('family', 'Font family', typefaces, o.family || 'Arial') +
    '<input type="number" aria-label="Font size" title="Font size" data-style="fs" min="6" max="200" value="' +
    round(o.fs) +
    '">' +
    sep +
    textTools.map((args) => button(...args)).join('') +
    '<input type="color" aria-label="Text color" title="Text color" data-style="color" value="' +
    o.color +
    '">' +
    sep +
    [
      ['start', 'align-left', 'Align left'],
      ['middle', 'align-center', 'Center text'],
      ['end', 'align-right', 'Align right'],
    ]
      .map((args) => button(...args))
      .join('') +
    choice('leading', 'Line spacing', [1, 1.15, 1.25, 1.5, 2], o.leading || 1.25) +
    sep +
    button('cancel', 'x', 'Cancel editing (Esc)') +
    button('done', 'check', 'Done (⌘ or Ctrl + Enter)', 'primary')
  box.append(body)
  stage.append(box)
  $('#space').append(bar)
  $('#options').hidden = true
  typeSession = { box, body, bar, original, o, prior, minH: o.h }
  fillType(body, o)
  typeSession.initial = body.innerHTML
  positionEditor()
  icons()
  const refresh = () => {
    if (!typeSession) return
    for (const button of bar.querySelectorAll('button[data-type]')) {
      const k = button.dataset.type
      const pressed = ['start', 'middle', 'end'].includes(k)
        ? k === (o.align || 'middle')
        : textTools.some((t) => t[0] === k) && document.queryCommandState(k)
      if (!['done', 'cancel'].includes(k)) {
        button.classList.toggle('active', pressed)
        button.setAttribute('aria-pressed', String(pressed))
      }
    }
  }
  body.onpointerdown = (e) => e.stopPropagation()
  body.onbeforeinput = (e) => {
    if (
      e.inputType.startsWith('insert') &&
      body.innerText.length - getSelection().toString().length + (e.data?.length || 1) > 4000
    ) {
      e.preventDefault()
      toast('Use up to 4,000 characters per text box.')
    }
  }
  body.onpaste = (e) => {
    e.preventDefault()
    const text = e.clipboardData.getData('text/plain').replace(/\r\n?/g, '\n')
    if (text.length + body.innerText.length - getSelection().toString().length > 4000)
      return toast('Use up to 4,000 characters per text box.')
    document.execCommand('insertText', false, text)
  }
  body.ondrop = (e) => {
    e.preventDefault()
    e.stopPropagation()
  }
  body.oninput = () => {
    positionEditor()
    refresh()
  }
  body.onkeyup = body.onmouseup = refresh
  body.onkeydown = (e) => {
    if (e.isComposing) return
    if (e.key === 'Enter' && !e.metaKey && !e.ctrlKey) {
      e.preventDefault()
      document.execCommand('insertLineBreak')
      return
    }
    if ((e.metaKey || e.ctrlKey) && ['b', 'i', 'u'].includes(e.key.toLowerCase())) {
      e.preventDefault()
      document.execCommand({ b: 'bold', i: 'italic', u: 'underline' }[e.key.toLowerCase()])
      refresh()
    }
  }
  bar.onpointerdown = (e) => {
    if (e.target.closest('button')) e.preventDefault()
  }
  bar.onclick = (e) => {
    const action = e.target.closest('button')?.dataset.type
    if (!action) return
    if (action === 'done' || action === 'cancel') return endType(action === 'done')
    body.focus()
    if (['start', 'middle', 'end'].includes(action)) o.align = action
    else document.execCommand(action)
    positionEditor()
    refresh()
  }
  bar.oninput = (e) => {
    const key = e.target.dataset.style
    if (!key || !e.target.checkValidity() || !e.target.value) return
    o[key] = ['fs', 'leading'].includes(key) ? Number(e.target.value) : e.target.value
    positionEditor()
    refresh()
  }
  bar.onchange = () => body.focus()
  body.focus({ preventScroll: true })
  const range = document.createRange()
  range.selectNodeContents(body)
  const selection = window.getSelection()
  selection.removeAllRanges()
  selection.addRange(range)
  refresh()
}
document.addEventListener(
  'pointerdown',
  (e) => {
    if (!typeSession || e.target.closest('#typeBox,#typeRibbon')) return
    if (!endType()) {
      e.preventDefault()
      e.stopPropagation()
    }
  },
  true,
)
document.addEventListener(
  'keydown',
  (e) => {
    if (!typeSession || e.isComposing) return
    if (
      e.key === 'Escape' ||
      (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) ||
      ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's')
    ) {
      e.preventDefault()
      e.stopPropagation()
      if (endType(e.key !== 'Escape') && e.key.toLowerCase() === 's') acts.project()
    }
  },
  true,
)
window.addEventListener('pagehide', () => endType())
