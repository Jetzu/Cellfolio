let messages = [],
  chatBusy = false,
  chatMode = 'chat',
  modelId = '',
  chatInput = '',
  providers,
  modelNote = '',
  chatKey = 0
function canvasSummary() {
  const list = sel.length ? current() : doc.things.filter((o) => !o.hidden)
  return [
    doc.name +
      ' (' +
      doc.w +
      ' × ' +
      doc.h +
      ' px). ' +
      (sel.length ? 'Selection' : 'Visible objects') +
      ': ' +
      list.length,
    ...list
      .slice(0, 40)
      .map(
        (o) =>
          (o.text || byId[o.key]?.name || o.kind) +
          ' at ' +
          Math.round(o.x) +
          ',' +
          Math.round(o.y) +
          ' size ' +
          Math.round(o.w) +
          ' × ' +
          Math.round(o.h),
      ),
  ]
    .join('\n')
    .slice(0, 2200)
}
function makePlan(result, prompt) {
  if (!Array.isArray(result.stages) || result.stages.length < 2 || result.stages.length > 8)
    throw Error('Try naming two to six stages in your request.')
  let unmatched = []
  const steps = result.stages.map((s, i) => {
    const label = String(s.label || s.icon || 'Stage ' + (i + 1))
      .slice(0, 48)
      .trim()
    const term = String(s.icon || label)
      .trim()
      .slice(0, 90)
    const pick = engine.search(term, 1)[0] || engine.search(label, 1)[0]
    if (!pick) unmatched.push(label)
    return { label, icon: pick?.id || null }
  })
  return {
    name: String(result.title || 'Figure draft').slice(0, 80),
    layout: /cycle|circular/i.test(prompt)
      ? 'cycle'
      : /compar|versus/i.test(prompt)
        ? 'comparison'
        : /grid/i.test(prompt)
          ? 'grid'
          : 'pathway',
    palette: 'violet',
    steps,
    fromChat: true,
    unmatched,
  }
}
async function sendChat(prompt, asDraft) {
  if (chatBusy || !modelId || !prompt.trim()) return
  const previous = messages
    .slice(-6)
    .map((m) => (m.me ? 'You' : 'Assistant') + ': ' + m.text)
    .join('\n')
    .slice(-1700)
  const key = chatKey
  chatInput = ''
  chatBusy = true
  messages.push({ me: true, text: prompt })
  refreshChat()
  try {
    const response = await fetch('/api/assistant', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        provider: modelId,
        question: prompt,
        context: canvasSummary(),
        history: previous,
        draft: asDraft,
      }),
    })
    const r = await response.json()
    if (key !== chatKey) return
    if (r.error) throw Error(r.error)
    const source =
      r.used === true ? 'Read figure via MCP' : r.used === false ? 'Figure context was not read' : ''
    if (asDraft) {
      const plan = makePlan(r, prompt)
      messages.push({
        plan,
        source,
        text:
          plan.name +
          '\n' +
          plan.steps.map((s) => s.label).join(' → ') +
          (plan.unmatched.length
            ? '\nChoose replacement icons for these unmatched labels before opening: ' +
              plan.unmatched.join(', ') +
              '.'
            : '\nReview the suggested icons and labels before opening.'),
      })
    } else if (typeof r.text === 'string') messages.push({ text: r.text, source })
    else throw Error('Try rephrasing your request.')
  } catch (err) {
    if (key === chatKey) messages.push({ text: err.message })
  } finally {
    chatBusy = false
    refreshChat()
    $('#prompt')?.focus()
  }
}
function refreshChat() {
  if (panel === 'assistant') panelUI()
}
function resetChat() {
  chatKey++
  messages = []
  chatInput = ''
  refreshChat()
}
async function discoverModels() {
  try {
    if (location.protocol !== 'cellfolio:') throw Error()
    const r = await (await fetch('/api/assistant')).json()
    providers = r.providers
    modelNote = r.error
    modelId =
      providers.find((p) => p.id === (modelId || localStorage.cfAssistant))?.id || providers[0]?.id || ''
  } catch {
    providers = []
    modelNote = 'Open the Cellfolio desktop app to use connected chat.'
  }
  refreshChat()
}
function chatPanel(p) {
  p.insertAdjacentHTML(
    'beforeend',
    '<div id="chatPane"><div class="row modelRow"><select id="models" aria-label="Assistant provider"></select>' +
      btn('discover', 'refresh-cw', '', 'Refresh models') +
      btn('clearChat', 'message-square-plus', '', 'New chat') +
      '</div><div id="messages" class="scroll" aria-live="polite"></div><form id="composer"><textarea placeholder="Ask about this figure…" aria-label="Message" maxlength="1600" id="prompt"></textarea><div class="row"><select id="chatMode" aria-label="Assistant mode"><option value="chat">Chat</option><option value="draft">Draft figure</option></select><button class="primary" title="Send" aria-label="Send">' +
      ico('arrow-up') +
      '</button></div></form><small id="dataNotice"></small></div>',
  )
  const log = $('#messages'),
    input = $('#prompt'),
    model = $('#models')
  if (!providers) {
    providers = []
    modelNote = 'Checking assistants…'
    discoverModels()
  }
  model.innerHTML = providers.length
    ? providers.map((o) => '<option value="' + esc(o.id) + '">' + esc(o.name) + '</option>').join('')
    : '<option>Local model</option>'
  model.value = modelId
  $('#dataNotice').textContent = providers.find((p) => p.id === modelId)?.connected
    ? 'Send shares this chat and a summary of selected or visible objects with ' +
      (modelId === 'codex' ? 'Codex' : 'Claude Code') +
      ' via MCP. Image pixels stay local. Account usage applies.'
    : 'Uses figure labels and positions on this device. Check scientific details before use.'
  model.disabled = chatBusy
  model.onchange = () => {
    modelId = model.value
    try {
      localStorage.cfAssistant = modelId
    } catch {}
    resetChat()
  }
  if (!providers.length) log.textContent = modelNote
  else if (!messages.length) {
    log.innerHTML =
      '<div class="chatStart">' +
      ico('sparkles') +
      '<h2>Work on this figure</h2><p>Ask for feedback or turn an idea into an editable draft.</p></div>'
    for (const [text, make] of [
      ['Suggest a clearer layout', false],
      ['Shorten my figure labels', false],
      ['Draft DNA → RNA → protein', true],
    ]) {
      const b = document.createElement('button')
      b.textContent = text
      b.className = 'border suggestion'
      b.onclick = () => {
        chatInput = input.value = text
        $('#chatMode').value = make ? 'draft' : 'chat'
        $('#chatMode').dispatchEvent(new Event('change'))
        input.focus()
      }
      log.append(b)
    }
  }
  for (const m of messages) {
    const bubble = document.createElement('div')
    bubble.className = m.me ? 'bubble me' : 'bubble'
    bubble.textContent = m.text
    if (m.source) {
      const info = document.createElement('small')
      info.textContent = m.source
      info.className = 'contextReceipt'
      bubble.append(info)
    }
    if (m.plan) {
      const button = document.createElement('button')
      button.textContent = 'Review draft'
      button.className = 'border'
      button.onclick = () => builder(m.plan)
      bubble.append(button)
    }
    log.append(bubble)
  }
  if (chatBusy) log.insertAdjacentHTML('beforeend', '<p class="sub">Working on your figure…</p>')
  input.value = chatInput
  input.oninput = () => (chatInput = input.value)
  input.disabled = $('#composer button').disabled = chatBusy || !modelId
  $('#chatMode').value = chatMode
  $('#chatMode').onchange = (e) => {
    chatMode = e.target.value
    input.placeholder = chatMode === 'chat' ? 'Ask about this figure…' : 'Describe the figure to draft…'
  }
  $('#chatMode').onchange({ target: $('#chatMode') })
  $('#composer').onsubmit = (e) => {
    e.preventDefault()
    sendChat(input.value.trim(), chatMode === 'draft')
  }
  input.onkeydown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault()
      $('#composer').requestSubmit()
    }
  }
  requestAnimationFrame(() => (log.scrollTop = log.scrollHeight))
}
Object.assign(acts, { discover: discoverModels, clearChat: resetChat })
