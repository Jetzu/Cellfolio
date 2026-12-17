// Run only with --smoke-test. The caller creates a fresh, isolated data directory.
module.exports = async function audit(win) {
  const summary = await win.webContents.executeJavaScript(`(async()=>{
    await loadDoc(doc)
    const resp=await requestProject('',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(doc)})
    const read=await requestProject('/'+resp.id)
    if(read.doc.name!==doc.name)throw Error('Project mismatch')
    const samples=['b357','cell0','p1UBQ','p4HHB','p4ZQK']
    for(const id of samples){
      const image=new Image()
      image.src=await loadIcon(id)
      await image.decode()
      if(!image.naturalWidth)throw Error('Missing artwork '+id)
    }
    const figure=engine.compose({name:'Immune signaling',steps:[{icon:'cell0',label:'NK cell'},{icon:'p1UBQ',label:'Ubiquitin'}]})
    if(!exportSvg(figure).includes('rcsb.org/structure/1UBQ'))throw Error('No structure credit')
    await showHome()
    if(!document.querySelector('#cards .figureCard')||!document.querySelector('.starters'))throw Error('Missing gallery')
    closeHome()
    panel='icons';panelUI()
    if(document.querySelector('[data-collection]'))throw Error('Unexpected default shortcut')
    cat='Proteins';acts.pin();cat='';panelUI()
    document.querySelector('[data-collection="Proteins"]').click()
    if(document.querySelector('[data-icon]').dataset.icon!=='p4HHB')throw Error('Collection filter failed')
    acts.pin()
    const health=assets.find(o=>o.health)
    const testImage=new Image()
    testImage.src=await loadIcon(health.id)
    await testImage.decode()
    if(!credit(health).includes('Health Icons'))throw Error('Missing credit')
    const {providers:available}=await (await fetch('/api/assistant')).json()
    let ai='No local model'
    if(available.some(p=>p.id==='apple')){
      panel='assistant';providers=available;modelId='apple';panelUI()
      await sendChat('Draw gene expression from DNA to RNA to protein.',true)
      const plan=messages.at(-1).plan
      if(!plan)throw Error('Draft failed: '+messages.at(-1).text)
      builder(plan)
      if(!document.querySelector('#steps .step'))throw Error('Draft preview failed')
      dialog.close()
      ai=plan.name+' '+plan.steps.map(s=>s.label).join(' → ')
    }
    await replaceDoc(template(3))
    if(!(await draftRead()).length)throw Error('Draft was not archived')
    return {ai,icons:assets.length,saved:read.doc.name,objects:read.doc.things.length,decoded:samples,origin:location.href}
  })()`)
  console.log('Cellfolio desktop test', JSON.stringify(summary))
}
