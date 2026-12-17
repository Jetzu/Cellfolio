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
    panel='icons';panelUI()
    document.querySelector('[data-collection="Proteins"]').click()
    if(document.querySelector('[data-icon]').dataset.icon!=='p4HHB')throw Error('Collection filter failed')
    return {icons:assets.length,saved:read.doc.name,objects:read.doc.things.length,decoded:samples,origin:location.href}
  })()`)
  console.log('Cellfolio desktop test', JSON.stringify(summary))
}
