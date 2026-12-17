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
    if(available.some(p=>p.id==='codex') && ${process.env.CELLFOLIO_CONNECTED_TEST === '1'}){
      const response=await (await fetch('/api/assistant',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({provider:'codex',context:'Title: Teal sample 48. A fictional example.',question:'Read the exact title using the figure tool and return only the title.',draft:false,history:''})})).json()
      if(!response.used||!response.text?.includes('Teal sample 48'))throw Error('Connected chat test failed '+JSON.stringify(response))
      console.log('Connected chat verified')
    }
    const example=assets.find(o=>o.reactome&&o.category==='Proteins')
    const rxImage=new Image()
    rxImage.src=await loadIcon(example.id)
    await rxImage.decode()
    if(!credit(example).includes('Reactome'))throw Error('Missing source')
    if(${process.env.CELLFOLIO_CONNECTED_TEST === '1'}){
      const pdb=await (await fetch('/api/structure?pdb=1UBQ')).json()
      if(!pdb.data)throw Error('PDB test failed '+pdb.error)
      const chains=parseChains(pdb.data)
      if(chains.get('A').length!==76)throw Error('Wrong residue count')
      proteinPreview(pdb.data,'Ubiquitin','1UBQ')
      if(document.querySelectorAll('.iconPreview path').length!==75)throw Error('Trace render failed')
      dialog.close()
    }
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
    if(libraryCategories.length!==20||assets.some(o=>o.collections.length!==1))throw Error('Duplicate categories')
    editText(null,240,230,26,{w:260,h:80})
    typeSession.body.textContent='Signal response'
    endType()
    if(one()?.text!=='Signal response')throw Error('Text box commit failed')
    openPanel('arrange')
    acts.freeSize()
    const width=document.querySelector('[data-field=w]'),height=one().h
    width.value=340
    width.dispatchEvent(new Event('change',{bubbles:true}))
    if(one().w!==340||one().h!==height)throw Error('Free resize failed')
    await imageIcon(art.tc,'T cell')
    if(!document.querySelector('#stylePreview svg path')||document.querySelectorAll('[data-look]').length!==5)throw Error('Style preview failed')
    document.querySelector('[data-look=outline]').click()
    if(document.querySelector('#stylePreview path')?.getAttribute('fill')!=='none')throw Error('Line art failed')
    dialog.close()
    const brush=makeStrand([[50,50],[150,125],[250,50]],brushDefaults)
    const drawing=engine.validate({...doc,things:[brush]})
    if(!exportSvg(drawing).includes('<use href="#stamp'))throw Error('Brush export failed')
    if(patterns.some(([key])=>!byId[key])||assets.filter(o=>o.simple).length<44)throw Error('Missing artwork')
    return {ai,icons:assets.length,saved:read.doc.name,objects:read.doc.things.length,decoded:samples,origin:location.href}
  })()`)
  console.log('Cellfolio desktop test', JSON.stringify(summary))
}
