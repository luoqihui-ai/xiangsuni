const fixedTarget=document.querySelector('meta[name="xiangsuni-custom"]')?.content||''
const fixedModel=document.querySelector('meta[name="xiangsuni-model"]')?.content||''
const provider=$('provider'), secret=$('key')
for(const [value,entry] of Object.entries(providers))provider.add(new Option(entry.label,value))
let checking=null,keep=false
function clearResult(){
  $('cfgerr').textContent='';$('feedback').textContent=''
}
function updateRoute(){
  const id=provider.value,p=providers[id],custom=id==='custom',workspace=$('workspace').value.trim()
  $('endpoint').readOnly=!custom||!!fixedTarget
  $('workspaceRow').hidden=id!=='qwen'
  if(!custom)$('endpoint').value=id==='qwen'&&workspace&&/^[a-z0-9-]{1,80}$/i.test(workspace)?'https://'+workspace+'.cn-beijing.maas.aliyuncs.com/compatible-mode/v1/chat/completions':p.endpoint
  else if(fixedTarget)$('endpoint').value=fixedTarget
  let host=''
  try{host=new URL($('endpoint').value).host}catch{}
  $('hostname').textContent=host||'请填写完整地址'
  $('keydocs').hidden=!p.docs
  $('keydocs').href=p.docs||'#'
  $('route').textContent=(hasProxy&&(!custom||fixedTarget)?'通过本机网关发送至 ':'浏览器直连 ')+(host||'指定服务')+'。'
  secret.placeholder=keep?'当前密钥已配置，留空继续使用':'粘贴自己的 API Key'
}
function switchProvider(){
  keep=false;secret.value='';$('workspace').value=''
  const p=providers[provider.value],custom=provider.value==='custom'
  $('model').value=custom?fixedModel:p.model
  $('endpoint').value=custom?fixedTarget:p.endpoint
  $('address').open=custom
  updateRoute();clearResult()
}
function showMode(){
  const offline=$('mode').value==='local'
  $('localinfo').hidden=!offline;$('api').hidden=offline
  $('apply').textContent=offline?'使用离线模式':'使用此模型'
  clearResult()
}
$('mode').onchange=showMode
provider.onchange=switchProvider
for(const k of ['workspace','endpoint'])$(k).oninput=()=>{keep=false;secret.value='';updateRoute();clearResult()}
for(const k of ['key','model'])$(k).oninput=clearResult
$('settings').onclick=()=>{
  for(const k of ['mode','provider','workspace','model','endpoint'])$(k).value=config[k]||''
  secret.value='';keep=!!config.key
  $('forget').hidden=!keep
  $('address').open=provider.value==='custom'
  updateRoute();showMode();$('config').showModal()
}
function readConfig(){
  if($('mode').value==='local')return {...config,mode:'local',key:''}
  const id=provider.value,workspace=$('workspace').value.trim(),model=$('model').value.trim()
  if(id==='qwen'&&workspace&&!/^[a-z0-9-]{1,80}$/i.test(workspace))throw Error('请检查百炼业务空间 ID。')
  updateRoute()
  const endpoint=$('endpoint').value.trim()
  let local
  try{
    const u=new URL(endpoint)
    local=['localhost','127.0.0.1','[::1]'].includes(u.hostname)
    if(u.username||u.password||u.search||u.hash||!(u.protocol==='https:'||(u.protocol==='http:'&&local))||!u.pathname.endsWith('/chat/completions'))throw Error()
  }catch{$('address').open=true;throw Error('请输入以 /chat/completions 结尾的 HTTPS 完整地址。本机可用 HTTP。')}
  const key=secret.value.trim()||(keep&&endpoint===config.endpoint&&id===config.provider?config.key:'')
  if(!model||model.length>160)throw Error('请填写模型名称。')
  if(!key&&!local)throw Error('请填写所选服务的 API Key。')
  if(key&&!/^[!-~]{1,2048}$/.test(key))throw Error('密钥不能包含空格或非英文字符。')
  if(key&&(model.includes(key)||endpoint.includes(key)))throw Error('请勿将 API Key 写入地址或模型名称。')
  return {mode:'model',provider:id,workspace,model,key,endpoint,proxy:hasProxy&&(id!=='custom'||!!fixedTarget)}
}
function testState(on){
  for(const el of $('configform').querySelectorAll('input,select,#apply,#forget'))el.disabled=on
  $('check').textContent=on?'取消测试':'测试连接'
}
$('check').onclick=async()=>{
  if(checking){checking.abort();return}
  clearResult()
  const ctrl=new AbortController()
  try{
    const cfg=readConfig()
    checking=ctrl;testState(true)
    $('feedback').textContent='正在验证指定工具调用…'
    const call=await askTool(cfg,[{role:'user',content:'请调用 plan 工具，kind 取 brand，brief 写连接测试。'}],steps.plan,ctrl.signal)
    let parsed
    try{parsed=JSON.parse(call.args)}catch{}
    if(!['leads','brand','custom'].includes(parsed?.kind)||!parsed.brief)throw Error('服务已响应，但工具参数格式不匹配。请更换模型。')
    $('feedback').textContent='✓ 已连接，模型支持指定工具调用。'
  }catch(e){
    $('feedback').textContent=''
    $('cfgerr').textContent=ctrl.signal.aborted?'已取消测试。':e.message
  }finally{checking=null;testState(false)}
}
function applyConfig(next){
  config=next;secret.value='';keep=false;$('config').close()
  const live=next.mode==='model'
  $('engine').textContent=live?next.model:'离线模式'
  $('dot').classList.toggle('live',live)
  if(!current){const copy=$('prompt').value;fresh(true);$('prompt').value=copy}
  enable();msg(live?'已启用 '+next.model+'，费用由你的账号承担。':'已启用离线模式，当前密钥已清除。')
}
$('forget').onclick=()=>applyConfig({...config,mode:'local',key:''})
$('configform').onsubmit=e=>{
  e.preventDefault()
  if(checking)return
  try{applyConfig(readConfig())}catch(err){$('cfgerr').textContent=err.message}
}
$('config').addEventListener('close',()=>{checking?.abort();secret.value='';keep=false})
window.addEventListener('pagehide',()=>{checking?.abort();active?.abort();config.key='';config.mode='local';keep=false;secret.value='';$('config').close()})
window.addEventListener('pageshow',e=>{if(e.persisted){$('engine').textContent='离线模式';$('dot').classList.remove('live');enable()}})
