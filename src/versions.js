// A task stores the current page once plus up to eleven previous design states.
// Contact edits deliberately don't produce versions or roll back with a page.
const versionLimit=12
function snapshot(item){
  return {...remember(item),time:item.versionTime||item.time,number:item.number||1,caption:item.caption||item.request}
}
function recordVersion(next,previous,caption){
  next.number=(previous?(previous.number||1):0)+1
  next.versionTime=next.time
  next.caption=caption
  next.versions=previous?[...(previous.versions||[]),snapshot(previous)].slice(1-versionLimit):[]
  return next
}
function versionEntries(item){
  return [snapshot(item),...(item.versions||[]).slice().reverse()]
}
function compareFrame(host,entry){
  const f=document.createElement('iframe')
  f.title='只读预览 · V'+entry.number+' '+entry.spec.title
  f.tabIndex=-1
  f.setAttribute('sandbox',entry.spec.kind==='leads'?'allow-scripts':'')
  // Prevent editing, following links and keyboard focus. Keep native scrolling.
  const content=render(entry.spec,entry.spec.kind==='leads'?current.rows:null,current.docKey)
  f.srcdoc=protect(content).replace('<body>','<body inert>').replace('</head>','<style>html{scrollbar-width:thin}body *{pointer-events:none!important;animation:none!important;transition:none!important}</style></head>')
  host.replaceChildren(f)
}
function scaleFrames(){
  for(const view of document.querySelectorAll('.snapshot')){
    const f=view.firstElementChild
    if(!f||!view.clientWidth)continue
    const scale=Math.min(1,view.clientWidth/(compact.matches?390:960))
    f.style.width=view.clientWidth/scale+'px'
    f.style.height=view.clientHeight/scale+'px'
    f.style.transform='scale('+scale+')'
  }
}
function setupVersions(){
  const dialog=$('timeline')
  let entries=[],left,right
  function visibleTarget(){
    return compact.matches&&right&&$('panels').classList.contains('showBase')?right:left
  }
  function updateRestore(){
    if(!dialog.open||!left)return
    const target=visibleTarget()
    $('restoreVersion').disabled=target===entries[0]
    $('restoreVersion').querySelector('span').textContent=target===entries[0]?'当前版本':'恢复 V'+target.number+' 为新版本'
  }
  compact.addEventListener('change',updateRestore)
  function showSide(base){
    $('panels').classList.toggle('showBase',base)
    $('seeLeft').setAttribute('aria-pressed',String(!base))
    $('seeRight').setAttribute('aria-pressed',String(base))
    updateRestore()
    scaleFrames()
  }
  const observer=new ResizeObserver(scaleFrames)
  for(const view of document.querySelectorAll('.snapshot'))observer.observe(view)
  $('seeLeft').onclick=()=>showSide(false)
  $('seeRight').onclick=()=>showSide(true)
  const label=e=>'V'+e.number+(e.number===entries[0].number?' · 当前':'')
  function renderComparison(){
    const single=!right
    $('compare').classList.toggle('single',single)
    $('compareTitle').textContent=single?'版本预览':'版本对比'
    $('baseline').replaceChildren()
    for(const entry of entries){
      if(entry===left)continue
      $('baseline').add(new Option(label(entry),String(entry.number),false,entry===right))
    }
    $('versionList').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.number)===left.number)))
    $('oldLabel').textContent=label(left)+'　'+left.spec.title
    compareFrame($('oldView'),left)
    if(right){
      $('baseLabel').textContent=label(right)+'　'+right.spec.title
      compareFrame($('baseView'),right)
    }
    $('versionNote').textContent=single?'下次修改后，可在这里对比两个版本。':current.rows?'仅恢复网页设计，保留最新线索和备注。':'恢复会新增版本，保留当前设计。'
    showSide(false)
  }
  $('baseline').onchange=()=>{
    right=entries.find(e=>String(e.number)===$('baseline').value)
    renderComparison();if(compact.matches)showSide(true)
  }
  $('versions').onclick=()=>{
    if(!current||active||!requireSaved())return
    if(picking){resetPick();enable()}
    entries=versionEntries(current)
    left=entries[1]||entries[0]
    right=entries.length>1?entries[0]:null
    $('versionCount').textContent=entries.length+' / '+versionLimit
    $('versionList').replaceChildren()
    for(const entry of entries){
      const b=document.createElement('button')
      b.dataset.number=entry.number
      const time=new Date(entry.time).toLocaleString('zh-CN',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false})
      b.innerHTML='<span><strong>'+esc(label(entry))+'</strong><time>'+esc(time)+'</time></span><span>'+esc(entry.caption)+'</span>'
      b.title=entry.caption
      b.onclick=()=>{
        if(left===entry)return showSide(false)
        if(right===entry)right=left
        left=entry
        renderComparison()
      }
      $('versionList').append(b)
    }
    $('toast').hidden=true
    dialog.showModal()
    renderComparison()
    $('versionList').scrollTop=0;$('versionList').scrollLeft=0
  }
  $('restoreVersion').onclick=()=>{
    const target=visibleTarget()
    if(!target||target===entries[0]||!abandonDraft())return
    dialog.close()
    clearReference();$('prompt').value=''
    future.length=0
    navigateEdit([target],past,'已恢复 V'+target.number)
    if(compact.matches)pane(true)
  }
  dialog.onclose=()=>{
    if(dialog.open)return
    $('oldView').replaceChildren();$('baseView').replaceChildren()
    entries=[];left=right=null
  }
}
