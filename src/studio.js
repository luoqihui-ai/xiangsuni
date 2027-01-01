const paths={
 pick:'M3 8V4a1 1 0 0 1 1-1h4m5 0h5a1 1 0 0 1 1 1v4M3 13v5a1 1 0 0 0 1 1h4m2-9 11 4-5 2-2 5-4-11Zm6 6 5 5',
 image:'M4 3h16a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Zm-1 14 5-5 4 4 4-5 5 6M10 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0',
 versions:'M6 8h14a1 1 0 0 1 1 1v11H6zM3 16V4h14M10 12h7m-7 4h4',
 undo:'M9 4 4 9l5 5M4 9h10a6 6 0 0 1 0 12h-3',
 redo:'m15 4 5 5-5 5M20 9H10a6 6 0 0 0 0 12h3',
 chat:'M5 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-6 4V6a2 2 0 0 1 2-2ZM8 9h8m-8 4h5',
 copy:'M8 8h12v13H8zM15 5V3H4v13h1',arrow:'m6 18 12-12M7 6h11v11',
 swatch:'M3 4h6v14a3 3 0 1 1-6 0ZM9 10l6-6 4 4L8 20M14 15h7v6H6M6 18h.01',
 chart:'M4 4v16h16M8 15v-4m5 4V5m5 10V8',layers:'M2 8 12 3l10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5',
 down:'m6 9 6 6 6-6',up:'M12 19V5m-7 7 7-7 7 7',plus:'M5 12h14M12 5v14',stop:'M6 6h12v12H6z',x:'M6 6l12 12M6 18 18 6',
 history:'M3 4v6h6M3.3 10a9 9 0 1 1 1.4 7M12 7v5l3 2',eye:'M2 12S6 4 12 4s10 8 10 8-4 8-10 8S2 12 2 12Zm13 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
 code:'m7 6-6 6 6 6m10 0 6-6-6-6M14 4l-4 16',monitor:'M3 4h18v13H3zM12 17v3M8 20h8',
 phone:'M6 2h12v20H6ZM11 19h2',expand:'M8 4H4v4m12-4h4v4M4 16v4h4m8 0h4v-4',
 close:'M4 8h4V4m8 0v4h4M4 16h4v4m8 0v-4h4',download:'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',check:'m5 12 4 4 10-10',
 file:'M5 3h9l5 5v13H5zM14 3v6h5M9 13h6M9 17h4',trash:'M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7',
 mini:'m12 2 2.6 7.4L22 12l-7.4 2.6L12 22l-2.6-7.4L2 12l7.4-2.6z'
}
const icon=(n,w=16)=>'<svg width="'+w+'" height="'+w+'" viewBox="0 0 24 24" fill="'+(n==='stop'?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[n]+'"/></svg>'
document.querySelectorAll('[data-i]').forEach(e=>e.innerHTML=icon(e.dataset.i))
const storageKey='folio.studio.1'
const past=[],future=[]
let hasLeadDraft=false
let historyItems=[],current=null,session=null,active=null,asCode=false,mobile=false,toastTimer
const hasProxy=document.querySelector('meta[name="xiangsuni-proxy"]')?.content==='on'
let config={mode:'local',provider:'qwen',workspace:'',endpoint:providers.qwen.endpoint,model:providers.qwen.model,key:'',proxy:hasProxy}
function msg(t){clearTimeout(toastTimer);$('toast').textContent=t;$('toast').hidden=false;toastTimer=setTimeout(()=>$('toast').hidden=true,3200)}
// The rendered page is derived from the specification. Avoid storing a second
// copy of every contact and note in the HTML. Old entries still load as before.
function persistHistory(){
  const compact=historyItems.map(({html,...task})=>task)
  localStorage.setItem(storageKey,JSON.stringify(compact))
}
function saveState(){
  if(!current)return
  historyItems=[current,...historyItems.filter(h=>h.id!==current.id)].slice(0,12)
  try{persistHistory();return true}
  catch{msg('本地存储不足，请下载网页保留当前内容。');return false}
}
function protect(html){
  return html.replace('<head>','<head><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; script-src \'unsafe-inline\'; img-src data:; form-action \'none\'; base-uri \'none\'">')
}
function probe(size,kind,ticket,attempt=0){
  if(attempt<14 && (document.readyState!=='complete' || !document.querySelector('h1')?.getBoundingClientRect().height)){
    setTimeout(()=>probe(size,kind,ticket,attempt+1),40);return
  }
  let error=''
  try{
    if(!document.querySelector('h1')?.getBoundingClientRect().height)throw Error('未显示 h1')
    if(document.documentElement.scrollWidth>size+2)throw Error(size+'px 宽度下出现页面横向溢出')
    if(kind==='leads'){
      const first=document.querySelector('#body .name')
      if(!first||!document.querySelector('#metrics strong'))throw Error('线索列表或指标未渲染')
      first.click()
      if(!document.querySelector('#drawer[open]'))throw Error('详情抽屉无法打开')
      document.getElementById('drawer').close()
      const before=document.querySelectorAll('#body tr[data-id]').length
      document.getElementById('add').click()
      document.getElementById('name').value='试填'
      document.getElementById('company').value='验收用例'
      document.getElementById('amount').value='1'
      document.getElementById('commit').click()
      if(document.querySelectorAll('#body tr[data-id]').length!==before+1)throw Error('新增线索测试未通过')
    }
  }catch(e){error=e.message}
  parent.postMessage({kind:'checked',ticket,error},'*')
}
async function checkPreview(html,spec,signal){
  for(const width of [1100,390]){
    signal.throwIfAborted()
    await new Promise((resolve,reject)=>{
      const f=document.createElement('iframe'),ticket=uid()
      const done=err=>{
        clearTimeout(timer);window.removeEventListener('message',receive)
        signal.removeEventListener('abort',cancel)
        f.remove();err?reject(Error(err)):resolve()
      }
      const receive=e=>{if(e.source===f.contentWindow&&e.data?.ticket===ticket)done(e.data.error)}
      const cancel=()=>done('任务已停止')
      const timer=setTimeout(()=>done('页面检查超时'),6000)
      window.addEventListener('message',receive);signal.addEventListener('abort',cancel)
      f.style.cssText='width:'+width+'px;height:840px;position:fixed;left:0;top:0;opacity:0;pointer-events:none;z-index:-2;border:none'
      f.setAttribute('aria-hidden','true');f.setAttribute('sandbox','allow-scripts allow-forms')
      const js='('+probe.toString()+')('+width+',"'+spec.kind+'","'+ticket+'")'
      const test=html.replace(/<meta http-equiv="Content-Security-Policy"[^>]+>/g,'')
      f.srcdoc=protect(test).replace('</body>','<script>'+js+'</script></body>')
      document.body.append(f)
    })
  }
}
const stepNames=['梳理页面需求','生成网页文件','检查桌面和手机布局','准备下载文件']
const toolNames=['plan','write_page','check_page','deliver']
function scrollChat(){$('chat').scrollTop=$('chat').scrollHeight}
const compact=matchMedia('(max-width:820px)')
function pane(preview){
  const returning=!preview&&document.body.classList.contains('viewing')
  document.body.classList.toggle('viewing',!!preview)
  $('taskTab').setAttribute('aria-pressed',String(!preview))
  $('viewTab').setAttribute('aria-pressed',String(!!preview))
  if(returning)requestAnimationFrame(scrollChat)
  resize()
}
$('taskTab').onclick=()=>pane(false)
$('viewTab').onclick=()=>pane(true)
function collapseSteps(hide){
  $('chat').classList.toggle('collapsed',hide)
  $('toggleLog').setAttribute('aria-expanded',String(!hide))
  $('toggleLog').textContent=hide?'展开步骤':'收起步骤'
  $('toggleLog').title=hide?'展示执行步骤':'隐藏执行步骤'
}
$('toggleLog').onclick=()=>collapseSteps(!$('chat').classList.contains('collapsed'))
$('copy').onclick=async()=>{
  if(!current)return
  try{await navigator.clipboard.writeText(current.html);msg('网页代码已复制。')}
  catch{
    const range=document.createRange()
    range.selectNodeContents($('codeview'));const selection=window.getSelection()
    selection.removeAllRanges();selection.addRange(range);msg('已选中代码，请使用系统复制。')
  }
}
function draft(text){
  $('prompt').value=text;enable();$('prompt').focus()
}
function addLog(text,mode,example=false){
  collapseSteps(false)
  const block=document.createElement('div')
  block.className='run'
  block.innerHTML='<div class="user">'+esc(text)+'</div><div class="byline"><span class="mini">'+brandIcon+'</span>像素泥<span class="tag">'+(example?'内置示例':mode==='model'?'模型生成':'离线生成')+'</span><span class="progressLabel"></span></div><div class="steps"></div><div class="result"></div>'
  $('chat').append(block)
  const lines=stepNames.map((name,i)=>{
    const item=document.createElement('details')
    item.innerHTML='<summary><span class="stepicon"></span><span>'+name+'</span><span class="trail icon">'+icon('down',13)+'</span></summary><div class="trace"><span>'+toolNames[i]+'</span><div></div></div>'
    block.querySelector('.steps').append(item);return item
  })
  const details=[]
  function trace(i,state,detail){
    details[i]=detail
    const el=lines[i];el.className=state
    el.querySelector('.stepicon').innerHTML=state==='done'?icon('check',13):state==='bad'?icon('x',13):''
    el.querySelector('.trace div').textContent=detail||({pending:'等待上一阶段完成',running:'正在执行…'})[state]||''
    const finished=lines.filter(el=>el.classList.contains('done')).length
    const progress=block.querySelector('.progressLabel')
    progress.textContent=state==='bad'?'已停止':finished===4?'已完成 4/4':finished+' / 4'
    progress.classList.toggle('complete',finished===4)
    if(state==='running')$('busytext').textContent=detail||stepNames[i]+'…'
    scrollChat()
  }
  lines.forEach((_,i)=>trace(i,'pending',''))
  return {trace,details,lines,output:block.querySelector('.result')}
}
function filename(item){return (item.spec.name.replace(/[^\p{L}\p{N} _-]/gu,'').trim().slice(0,50)||'index')+'.html'}
function bindFile(log,item){
  const what=item.editLabel?'已修改'+esc(item.editLabel)+'，其他区域保持不变。':item.spec.kind==='leads'
    ? '已生成销售看板。'+(item.rows.some(r=>r.id<=24)?'内含示例线索，可在预览中编辑。':'可在预览中编辑线索。')
    :item.spec.kind==='brand'?'品牌首页已生成。下载前请确认联系邮箱。':'静态网页已生成。可以继续调整布局和文案。'
  log.output.innerHTML='<p>'+what+'</p><div class="file"><button class="fileOpen" aria-label="查看网页"><span class="fileicon">'+icon('file',20)+'</span><span class="fileText"><strong>'+esc(filename(item))+'</strong><small>HTML 网页 · <span class="byteSize"></span></small></span></button><button class="fileDown" title="下载当前文件" aria-label="下载当前文件">'+icon('download',17)+'</button></div>'
  log.output.querySelector('.byteSize').textContent=Math.ceil(new Blob([item.html]).size/1024)+' KB'
  log.output.querySelector('.fileDown').onclick=download
  log.output.querySelector('.fileOpen').onclick=()=>{pane(true);asCode=false;setLayout();if(!compact.matches){$('page').focus();$('canvas').animate([{opacity:.65},{opacity:1}],{duration:180})}}
}
function enable(){
  const busy=!!active
  $('busybar').hidden=!busy
  $('space').setAttribute('aria-busy',String(busy))
  $('toggleLog').hidden=!$('chat').querySelector('.steps')
  $('viewTab').disabled=!current
  $('go').classList.toggle('stopping',busy)
  $('compose').classList.toggle('composing',!!$('prompt').value)
  $('prompt').style.height='auto'
  if($('prompt').value)$('prompt').style.height=Math.min(155,$('prompt').scrollHeight)+'px'
  for(const id of ['history','new','settings','prompt'])$(id).disabled=busy
  const home=document.body.classList.contains('welcome')
  $('home').disabled=busy
  $('go').innerHTML=home?'<span>生成网页</span>'+icon('arrow',17):icon(busy?'stop':'up',20);$('go').disabled=!busy&&(readingImage||!$('prompt').value.trim()&&!reference)
  $('go').setAttribute('aria-label',home?'生成网页':busy?'停止任务':'执行任务')
  $('go').title=home?'生成网页':busy?'停止任务':'发送需求'
  $('idle').querySelector('h2').textContent=busy?'正在生成网页':'等待生成网页'
  $('idle').querySelector('p').textContent=busy?'检查通过后将在这里显示预览。':'提交修改后的需求，或新建任务。'
  $('hint').textContent=busy?'执行中，可随时停止':config.mode==='model'?'发送后由你的模型账号计费':compact.matches?'轻触箭头发送':'Enter 发送 · Shift + Enter 换行'
  if(home)$('hint').textContent=config.mode==='model'?'由你的模型账号计费':''
  $('prompt').placeholder=busy?'正在处理你的需求…':current?'描述你想修改的地方…':config.mode==='model'?'描述你需要的网页、功能和视觉风格…':'例如，为「青禾设计」做一个品牌首页，介绍设计服务和联系方式…'
  for(const id of ['save','source','expand','phone','wide','preview'])$(id).disabled=!current||busy
  $('versions').hidden=!current
  $('versions').disabled=busy
  $('versionNumber').textContent=current?'V'+(current.number||1):''
  $('pick').disabled=busy||!current
  $('unpick').disabled=busy
  inputContext()
  $('edits').hidden=!past.length&&!future.length
  $('undo').disabled=busy||!past.length
  $('redo').disabled=busy||!future.length
  $('page').inert=busy
  $('page').style.pointerEvents=busy?'none':''
  $('chips').replaceChildren()
  if(current&&!busy&&picked){
    const choices=picked.canText?['修改文案','字号大一点','文字加粗']:['背景改成浅蓝色','圆角 16px']
    for(const c of choices){
      const b=document.createElement('button')
      b.type='button';b.textContent=c
      b.onclick=()=>{
        if(c==='修改文案'){
          draft('改为「'+picked.text+'」')
          $('prompt').setSelectionRange(3,$('prompt').value.length-1)
        }else draft(($('prompt').value.trim()+' '+c).trim())
      }
      $('chips').append(b)
    }
  }else if(current&&!busy&&!picking){
    const s=current.spec
    for(const [kind,label] of [['leads','销售看板'],['brand','品牌首页'],['custom','定制网页']]){
      if(!current.archived?.[kind])continue
      const button=document.createElement('button')
      button.dataset.restore=kind
      button.innerHTML=icon('history',14)+'切回'+label
      button.title='恢复本任务的上次版本，不调用模型'
      button.onclick=()=>reopenTemplate(kind)
      $('chips').append(button)
    }
    const choices=config.mode==='model'?['优化移动端布局','主色改成深蓝色']:s.kind==='custom'?[]:[s.color==='#245fb2'?'改成青绿色':'改成蓝色',s.kind==='leads'?(s.funnel?'隐藏漏斗':'显示漏斗'):(s.faq?'隐藏常见问题':'显示常见问题')]
    for(const c of choices){
      const b=document.createElement('button');b.innerHTML=icon(c.includes('色')?'swatch':'layers',14)+esc(c);b.onclick=()=>{if(!active){if(config.mode==='model'||reference||$('prompt').value.trim())draft(($('prompt').value.trim()+' '+c).trim());else run(c)}};$('chips').append(b)
    }
  }
}
function setLayout(){
  const file=current?filename(current):''
  $('documentName').textContent=file
  $('documentTitle').title=file
  $('documentTitle').hidden=!current
  $('mobileName').textContent=file||'网页预览'
  $('viewTab').setAttribute('aria-label','网页预览 '+file)
  $('page').title=file?'生成的网页预览 · '+file:'生成的网页预览'
  $('space').setAttribute('aria-label',file?'网页预览与代码 · '+file:'网页预览与代码')
  $('idle').hidden=!!current
  $('canvas').hidden=!current||asCode
  $('codeview').hidden=!current||!asCode
  $('copy').hidden=!asCode
  $('size').hidden=asCode
  $('pick').hidden=asCode||!current
  $('toolbar').classList.toggle('codeMode',asCode)
  $('canvas').classList.toggle('narrow',mobile)
  for(const [id,value] of Object.entries({preview:!asCode,source:asCode,wide:!mobile,phone:mobile}))$(id).setAttribute('aria-pressed',String(value))
  if(asCode&&current)$('codeview').textContent=current.html
  resize()
}
function resize(){
  const w=$('canvas').clientWidth,h=$('canvas').clientHeight
  if(!w||!h)return
  const k=!mobile&&!compact.matches?Math.min(1,Math.max(.9,w/895)):1
  const f=$('page')
  f.style.width=(w/k)+'px';f.style.height=(h/k)+'px';f.style.transform='scale('+k+')'
}
new ResizeObserver(resize).observe($('canvas'))
compact.addEventListener('change',()=>{enable();resize()})
function requireSaved(){
  if(!hasLeadDraft)return true
  asCode=false
  setLayout()
  pane(true)
  msg('请先保存或取消当前线索编辑')
  return false
}
// Keep only page specifications for undo. Sales records always come from the latest save.
function remember(item){
  const {html,rows,archived,versions,number,caption,versionTime,...version}=item
  return version
}
// One last good version per inactive template, never a chain of snapshots.
function archiveFor(previous,kind){
  const archived={...previous?.archived}
  if(previous&&previous.spec.kind!==kind)archived[previous.spec.kind]=remember(previous)
  delete archived[kind]
  return archived
}
function reopenTemplate(kind){
  const target=current?.archived?.[kind]
  if(!target||target.id!==current.id||target.spec.kind!==kind||!abandonDraft())return
  $('prompt').value='';clearReference()
  future.length=0
  navigateEdit([target],past,'已切回模板')
  if(compact.matches)pane(true)
}
function navigateEdit(from,to,caption){
  if(active||!current||!from.length||!requireSaved())return
  if(picked&&$('prompt').value.trim()){
    if(!confirm('切换版本将取消本次点选并清空未发送的修改，继续吗？'))return
    $('prompt').value=''
  }
  const prev=from.at(-1)
  const html=render(prev.spec,prev.spec.kind==='leads'?current.rows:null,current.docKey)
  const archived=archiveFor(current,prev.spec.kind)
  from.pop()
  to.push(remember(current))
  if(to.length>12)to.shift()
  current=recordVersion({...remember(prev),html,archived,rows:current.rows,time:Date.now()},current,caption+' · '+prev.spec.title)
  for(const file of $('chat').querySelectorAll('.file'))file.remove()
  session.output.closest('.run').classList.add('earlier')
  session=addLog(prev.request,prev.mode,prev.example)
  const restored=session.output.closest('.run').querySelector('.user')
  restored.textContent=caption+' · '+prev.spec.title
  restored.classList.add('restored')
  prev.details.forEach((detail,i)=>session.trace(i,'done',detail))
  bindFile(session,current)
  show()
  const saved=saveState()
  scrollChat()
  if(saved)msg(caption+(current.rows?'，已保留最新数据':''))
}
$('undo').onclick=()=>navigateEdit(past,future,'已撤销网页修改')
$('redo').onclick=()=>navigateEdit(future,past,'已重做网页修改')
function show(focusSelector){
  resetPick()
  hasLeadDraft=false
  asCode=false
  setLayout();enable()
  const frame=$('page').cloneNode(false)
  frame.removeAttribute('srcdoc')
  $('canvas').classList.toggle('loading',!!current)
  if(current){
    frame.onload=()=>{if(frame===$('page')){$('canvas').classList.remove('loading');syncPick()}}
    frame.srcdoc=editorHTML(current.html,current.spec.kind,focusSelector)
  }
  $('page').replaceWith(frame)
  resize()
}
function download(){
  if(!current||!requireSaved())return
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([current.html],{type:'text/html;charset=utf-8'}));a.download=filename(current)
  document.body.append(a);a.click();a.remove();msg('已请求下载 '+filename(current));setTimeout(()=>URL.revokeObjectURL(a.href),20000)
}
window.addEventListener('message',e=>{
  const d=e.data
  if(e.source!==$('page').contentWindow||!current||current.spec.kind!=='leads'||d?.key!==current.docKey)return
  if(d.kind==='lead-draft'){hasLeadDraft=!!d.dirty;return}
  if(d.kind!=='lead-change'||!Array.isArray(d.rows))return
  hasLeadDraft=false
  current.rows=d.rows;current.html=render(current.spec,d.rows,current.docKey);current.time=Date.now()
  const saved=saveState();const bytes=session?.output.querySelector('.byteSize');if(bytes)bytes.textContent=Math.ceil(new Blob([current.html]).size/1024)+' KB';if(asCode)$('codeview').textContent=current.html
  if(saved)msg('线索已保存，下载时会包含最新数据。')
})
async function run(text,example=false){
  text=text.trim()
  if(active||readingImage||!requireSaved())return
  const target=picked,ref=reference
  if(picking){resetPick();enable()}
  if(!text&&ref)text=target?'参考截图调整选中元素的配色':current?'参考截图调整当前页面的视觉风格':config.mode==='model'?'参考截图的布局和视觉风格，设计一个符合其用途的原创网页':'参考截图设计一个原创品牌首页'
  if(!text)return
  const cfg=example?{mode:'local'}:{...config}
  if(document.body.classList.contains('welcome')&&accent){
    text=text.replace(/#[a-f0-9]{6}\b/ig,'').replace(/[。\s]+$/,'')+'。主色为 '+accent+'。'
  }
  if(cfg.key&&text.includes(cfg.key)){msg('请从需求中移除密钥。');return}
  const prev=current,id=prev?.id||uid()
  const controller=new AbortController()
  active=controller
  if(!prev){
    accent='';$('tones').replaceChildren()
    document.body.classList.remove('welcome')
    $('gallery').replaceChildren();$('chat').replaceChildren()
  }
  if(session)session.output.closest('.run').classList.add('earlier')
  $('prompt').value=''
  const caption=(target?target.label+' · ':'')+(ref?'参考图 · ':'')+text
  const log=addLog(caption,cfg.mode,example)
  if(target){
    log.lines[0].querySelector('summary span:nth-child(2)').textContent='定位'+target.label
    log.lines[1].querySelector('summary span:nth-child(2)').textContent='修改选中元素'
    log.lines[1].querySelector('.trace span').textContent='edit_element'
  }
  if(document.activeElement===$('prompt'))$('prompt').blur()
  enable()
  log.trace(0,'running','')
  try{
    const result=await execute(text,prev,id,cfg,controller.signal,log.trace,target,ref)
    controller.signal.throwIfAborted()
    log.trace(3,'running','')
    const obj={...result,id,time:Date.now(),mode:cfg.mode,example,request:text,first:prev?.first||text}
    log.trace(3,'done',filename(obj)+' · 可独立打开，无需安装依赖。')
    if(target)obj.editLabel=target.label
    obj.details=log.details
    obj.archived=archiveFor(prev,obj.spec.kind)
    if(prev){
      past.push(remember(prev))
      if(past.length>12)past.shift()
    }else past.length=0
    future.length=0
    current=recordVersion(obj,prev,caption);session=log
    clearReference()
    for(const card of $('chat').querySelectorAll('.file'))card.remove()
    show(target?.selector);saveState();bindFile(log,current)
    if(compact.matches)pane(true)
  }catch(e){
    const i=Math.max(0,log.lines.findIndex(v=>v.className==='running'))
    const reason=controller.signal.aborted?'任务已停止。':e.message
    log.trace(i,'bad',reason)
    log.output.innerHTML='<div class="warn">'+esc(reason)+'</div>'
    if(prev&&session)session.output.closest('.run').classList.remove('earlier')
    const retry=document.createElement('button')
    retry.className='outline';retry.textContent='修改需求';retry.onclick=()=>draft(text);log.output.append(retry)
    $('prompt').value=text
  }finally{active=null;enable();scrollChat()}
}
let accent=''
function drawTones(){
  const set=$('tones')
  set.innerHTML='<span class="swatchTitle">主色</span>'
  const colors=[['自动',''],['靛蓝','#4055df'],['海蓝','#1263bd'],['青绿','#087a63'],['赤陶','#b84c27'],['石墨','#242e40']]
  for(const [name,value] of colors){
    const b=document.createElement('button')
    b.type='button';b.title=name;b.setAttribute('aria-label',value?name+'色':'自动配色')
    b.setAttribute('aria-pressed',String(accent===value))
    b.style.setProperty('--pick',value||'#fff')
    b.innerHTML=value?'<i>'+icon('check',13)+'</i>':'<span>自动</span>'
    b.onclick=()=>{
      accent=accent===value?'':value
      inputContext()
      document.querySelectorAll('.thumb iframe').forEach((frame,i)=>paintThumb(frame,i))
      for(const [index,btn] of [...set.querySelectorAll('button')].entries())btn.setAttribute('aria-pressed',String(colors[index][1]===accent))
    }
    set.append(b)
  }
}
function paintThumb(frame,index){
  const spec=localPlan(examples[index],null)
  if(accent)spec.color=accent
  frame.srcdoc=protect(render(spec,index?null:sampleRows(),uid())).replace('</head>','<style>html{scrollbar-width:none;overflow:hidden}</style></head>')
  const wrap=frame.closest('.thumb')
  if(wrap)wrap.style.background=accent?'linear-gradient(120deg,color-mix(in srgb,'+accent+' 23%,white),color-mix(in srgb,'+accent+' 9%,white))':''
}
function refreshResume(){
  const button=$('resume'),recent=historyItems[0]
  button.hidden=!recent?.spec?.name
  button.replaceChildren()
  if(button.hidden)return
  button.innerHTML=icon('history',15)+'继续上次任务<span>'+esc(filename(recent))+'</span>'+icon('arrow',14)
  button.onclick=()=>{if(abandonDraft())restore(recent)}
}
function fresh(keepReference=false){
  if(!keepReference)clearReference()
  refreshResume()
  past.length=future.length=0
  pane(false)
  current=null;session=null;mobile=false;$('prompt').value=''
  document.body.classList.add('welcome')
  $('chat').innerHTML='<div class="intro"><h1>把想法<em>捏成网页</em></h1><p>'+(config.mode==='local'?'用模板离线体验，或<button id="connect">接入自己的模型</button>。':'说说你的想法，或给一张参考图。想改哪里，点哪里。')+'</p></div>'
  if(!document.getElementById('tones').childElementCount)drawTones()
  if($('connect'))$('connect').onclick=()=>{$('settings').click();$('mode').value='model';showMode();provider.focus()}
  const gallery=$('gallery')
  gallery.innerHTML='<div class="galleryTitle"><h2>从模板开始</h2><span>'+(config.mode==='model'?'选择后可编辑需求':'点击模板直接生成')+'</span></div>'
  examples.forEach((ex,i)=>{
    const spec=localPlan(ex,null)
    const b=document.createElement('button')
    b.className='example'
    const thumb=document.createElement('div')
    thumb.className='thumb'
    thumb.setAttribute('aria-hidden','true')
    const frame=document.createElement('iframe')
    frame.tabIndex=-1;frame.setAttribute('inert','')
    frame.setAttribute('sandbox',i?'':'allow-scripts')
    frame.title=spec.name+' 模板缩略图'
    thumb.append(frame)
    paintThumb(frame,i)
    b.append(thumb)
    b.insertAdjacentHTML('beforeend','<span class="caption"><span><strong>'+(i?'品牌首页':'销售看板')+'</strong><small>'+esc(spec.name)+(i?' · 产品与品牌介绍':' · 含 24 条示例线索')+'</small></span>'+icon('arrow',18)+'</span>')
    b.onclick=()=>{
      const brief=accent||reference?ex.replace(/青绿色的|棕色/,''):ex
      if(config.mode==='model'||reference){if(!$('prompt').value.trim()||confirm('用模板需求替换当前输入？'))draft(brief)}
      else if(abandonDraft())run(brief,true)
    }
    gallery.append(b)
  })
  show()
}
function restore(item){
  clearReference()
  past.length=future.length=0
  pane(false)
  document.body.classList.remove('welcome');$('gallery').replaceChildren()
  try{
    if(!/^[a-f0-9]+$/.test(item.docKey))throw Error('无效标识')
    const html=render(item.spec,item.spec.kind==='leads'?item.rows:null,item.docKey)
    current={number:1,versions:[],...item,html}
    $('chat').replaceChildren()
    if(item.first!==item.request){
      const el=document.createElement('p');el.className='small';el.textContent='最初需求 · '+item.first;$('chat').append(el)
    }
    session=addLog(item.caption||item.request,item.mode,item.example)
    item.details.forEach((d,i)=>session.trace(i,'done',d))
    bindFile(session,current);$('prompt').value='';show();scrollChat()
    if(compact.matches)pane(true)
  }catch{msg('本地记录无法读取，请新建任务。');fresh()}
}
function abandonDraft(){
  return requireSaved()&&(!($('prompt').value.trim()||reference||readingImage)||confirm('离开会清除尚未发送的内容。继续吗？'))
}
window.addEventListener('beforeunload',e=>{if(hasLeadDraft){e.preventDefault();e.returnValue=true}})
$('new').onclick=()=>{if(abandonDraft()){accent='';$('tones').replaceChildren();fresh();$('prompt').focus()}}
$('home').onclick=()=>{if(document.body.classList.contains('welcome'))$('prompt').focus();else $('new').click()}
$('prompt').oninput=enable
$('prompt').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&!compact.matches){e.preventDefault();if(!active)run($('prompt').value)}}
$('compose').onsubmit=e=>{e.preventDefault();if(active)active.abort();else run($('prompt').value)}
$('save').onclick=download
$('source').onclick=()=>{if(requireSaved()){if(picking){resetPick();enable()}asCode=true;setLayout()}}
$('preview').onclick=()=>{asCode=false;setLayout()}
$('phone').onclick=()=>{mobile=true;setLayout()}
$('wide').onclick=()=>{mobile=false;setLayout()}
function enlarge(){
  const expanded=document.body.classList.toggle('enlarged')
  $('expand').innerHTML=icon(expanded?'close':'expand')
  $('expand').title=expanded?'退出全屏':'全屏预览'
  $('expand').setAttribute('aria-label',$('expand').title)
}
$('expand').onclick=enlarge
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('enlarged'))enlarge()})
for(const b of document.querySelectorAll('[data-close]'))b.onclick=()=>b.closest('dialog').close()
$('history').onclick=()=>{
  if(!requireSaved())return
  function update(){
    $('list').replaceChildren()
    if(!historyItems.length)$('list').textContent='暂无任务'
    historyItems.forEach(h=>{
      const row=document.createElement('div');row.className='saved'
      row.innerHTML='<button>'+esc(h.spec.name)+' · '+esc(h.spec.title)+'<small>'+new Date(h.time).toLocaleString('zh-CN')+'</small></button><button aria-label="删除任务">'+icon('trash')+'</button>'
      row.firstChild.onclick=()=>{if(abandonDraft()){$('records').close();restore(h)}}
      row.lastChild.onclick=()=>{
        if(!confirm('删除此任务和本地数据？已下载的文件不受影响。'))return
        historyItems=historyItems.filter(i=>i.id!==h.id)
        if(current?.id===h.id)fresh()
        else if(!current)refreshResume()
        try{persistHistory()}catch{msg('本地存储不可用')}
        update()
      }
      $('list').append(row)
    })
  }
  update();$('records').showModal()
}
try{const old=JSON.parse(localStorage.getItem(storageKey));if(Array.isArray(old))historyItems=old.slice(0,12)}catch{}
setupReference()
setupPicker()
setupVersions()
fresh()
