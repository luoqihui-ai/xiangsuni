function sampleRows(){
  const names=['松间设计','北辰科技','云帆智造','栖木家居','象限文化','青岚科技','远山工作室','知行教育','木白空间','飞鸟传媒','海盐咖啡','如一咨询','漫游科技','清禾食品','星桥影像','初光创意','纸间文化','山谷艺术','一叶数字','霁月网络','繁星出行','知路科技','竹里书店','鲸落影业']
  const people='陈思远 林小雨 方知夏 李想 何清 吴恬 宁泽 蔡言 周舟 徐峥 王宁 白露 夏雨 刘嘉 唐可 叶晨 刘新 王琪 刘静 云哲 乐琪 张源 牛青 梁悦'.split(' ')
  return names.map((company,i)=>{
    const at=Date.now()-[0,0,0,1,1,2,3,3,3,3,4,5,5,5,6,7,8,9,10,10,11,12,13,14][i]*86400000-i*60000
    return {company,name:people[i],id:i+1,owner:['林晓薇','赵启明','苏雨桐','何俊杰','待分配'][i%5],stage:[2,0,1,3,0,1,4,0,2,3,4,0,1,2,1,3,2,1,4,3,1,2,0,4][i],amount:[68000,24000,36000,88000,9600,55300,26000,25200][i%8],at,notes:[{at,body:['官网表单提交，等待销售跟进。','通过线上活动登记。','客户推荐，已录入系统。'][i%3]}]}
  })
}
function leadApp(){
  const $=id=>document.getElementById(id), stages=['新线索','已联系','已确认','方案中','已成交']
  const safe=v=>String(v).replace(/[&<>"']/g,a=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[a]))
  const money=n=>'¥'+n.toLocaleString('zh-CN',{maximumFractionDigits:2})
  const day=d=>(d.getMonth()+1)+'/'+d.getDate()
  const seed=$('seed'),key='folio.leads.'+seed.dataset.key,preview=parent!==window
  let rows=JSON.parse(seed.textContent)
  if(!preview)try{const saved=JSON.parse(localStorage.getItem(key));if(Array.isArray(saved)&&saved.length)rows=saved}catch{}
  let order='at',dir=-1,chosen=null,baseline,notifyTimer,changed=false
  const options=stages.map((s,i)=>'<option value="'+i+'">'+s+'</option>').join('')
  $('filter').innerHTML='<option value="">全部状态</option>'+options+
    '<option value="active">跟进中</option><option value="vacant">待分配</option>'+
    stages.slice(1,4).map((v,i)=>'<option value="reach'+(i+1)+'">'+v+'及后续</option>').join('')
  $('status').innerHTML=options
  function notify(text){
    clearTimeout(notifyTimer)
    $('notice').textContent=text
    $('notice').hidden=false
    notifyTimer=setTimeout(()=>$('notice').hidden=true,2700)
  }
  function save(){
    if(preview)parent.postMessage({kind:'lead-change',key:seed.dataset.key,rows},'*')
    else try{localStorage.setItem(key,JSON.stringify(rows));notify('线索已保存，概览已更新')}catch{notify('浏览器存储不可用，本次编辑仅在当前页面生效')}
    paint()
  }
  function dates(length){
    const now=new Date()
    return Array.from({length},(_,i)=>new Date(now.getFullYear(),now.getMonth(),now.getDate()+i-length+1))
  }
  function totals(days){
    const counts=new Map()
    for(const r of rows){
      const d=new Date(r.at).toDateString()
      counts.set(d,(counts.get(d)||0)+1)
    }
    return days.map(d=>counts.get(d.toDateString())||0)
  }

  // Lay the axes out in CSS pixels to keep labels sharp in the preview and on phones.
  const graph=$('graph')
  function plot(){
    if(!graph||!graph.clientWidth)return
    const length=Number($('range').value),days=dates(length),vals=totals(days)
    const width=graph.clientWidth,height=graph.clientHeight,top=16,bottom=height-28
    const max=4*Math.ceil(Math.max(4,...vals)/4),start=16+String(max).length*8,end=width-20
    const step=(end-start)/(length-1),pts=vals.map((v,i)=>[start+i*step,bottom-(bottom-top)*v/max])
    const count=Math.min(length,Math.max(3,Math.floor((end-start)/44)+1))
    const ticks=Array.from({length:count},(_,i)=>Math.round(i*(length-1)/(count-1)))
    let line='M'+pts[0].join(' ')
    for(let i=1;i<pts.length;i++){
      const [x,y]=pts[i], [prevX,prevY]=pts[i-1]
      line+=` C${prevX+step*.46} ${prevY} ${x-step*.46} ${y} ${x} ${y}`
    }
    graph.setAttribute('viewBox',`0 0 ${width} ${height}`)
    const grid=Array.from({length:5},(_,i)=>{
      const y=bottom-(bottom-top)*i/4
      return `<path d="M${start} ${y}H${end}" stroke="#e3ebe8" stroke-dasharray="4 4"/><text text-anchor="end" x="${start-13}" y="${y+4}">${max*i/4}</text>`
    }).join('')
    const labels=ticks.map(i=>`<text text-anchor="middle" x="${pts[i][0]}" y="${height-5}">${day(days[i])}</text>`).join('')
    const points=pts.map(([x,y],i)=>{
      if(length>14&&i<length-1)return ''
      const last=i===length-1
      return `${last?`<circle cx="${x}" cy="${y}" r="8.5" fill="var(--p)" opacity=".12"/>`:''}<circle cx="${x}" cy="${y}" r="${last?4:length===7?3.6:2.9}" fill="${last?'var(--p)':'white'}" stroke="var(--p)" stroke-width="2"/>`
    }).join('')
    graph.innerHTML=`<defs><linearGradient id="wash" x2="0" y2="1"><stop stop-color="var(--p)" stop-opacity=".20"/><stop offset="1" stop-color="var(--p)" stop-opacity=".015"/></linearGradient></defs>
      ${grid}<path d="${line} L${end} ${bottom}H${start}Z" fill="url(#wash)"/><path d="${line}" fill="none" stroke="var(--p)" stroke-linecap="round" stroke-width="2.65"/>${labels}${points}
      <g id="cross" visibility="hidden" pointer-events="none"><path stroke="var(--p)" stroke-opacity=".54" stroke-dasharray="3 4" d="M0 ${top}V${bottom}"/><circle r="5" fill="var(--p)" stroke="white" stroke-width="2"/></g>`
    let index=length-1
    const tip=$('tip'),focus=$('cross')
    function show(i,visible=true){
      index=Math.min(length-1,Math.max(0,i))
      const [x,y]=pts[index]
      focus.setAttribute('visibility',visible?'visible':'hidden')
      focus.setAttribute('transform','translate('+x+' 0)')
      focus.lastElementChild.setAttribute('cy',y)
      tip.hidden=!visible
      tip.textContent=day(days[index])+'  新增 '+vals[index]+' 条'
      tip.style.left=Math.min(width-61,Math.max(61,x))+'px'
      tip.style.top=(y<46?y+14:y-42)+'px'
      graph.setAttribute('aria-valuenow',index+1)
      graph.setAttribute('aria-valuetext',tip.textContent)
    }
    graph.setAttribute('aria-valuemax',length)
    show(index,false)
    graph.onfocus=()=>show(index)
    graph.onpointermove=graph.onpointerdown=e=>{
      const x=(e.clientX-graph.getBoundingClientRect().left)*width/graph.getBoundingClientRect().width
      show(Math.round((x-start)/step))
    }
    graph.onpointerleave=e=>{if(e.pointerType!=='touch')show(index,false)}
    graph.onblur=()=>show(index,false)
    graph.onkeydown=e=>{
      const target={ArrowLeft:index-1,ArrowRight:index+1,ArrowDown:index-1,ArrowUp:index+1,Home:0,End:length-1}
      if(e.key==='Escape')show(index,false)
      if(Object.hasOwn(target,e.key)){e.preventDefault();show(target[e.key])}
    }
  }
  if(graph){
    $('range').onchange=plot
    new ResizeObserver(plot).observe(graph)
    document.addEventListener('pointerdown',e=>{if(!graph.contains(e.target))graph.onblur?.()})
  }
  const symbols=[
    'M14 20v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2M12 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0Zm4-3.6a4 4 0 0 1 0 7.2m1 3a5 5 0 0 1 4 4.9V20',
    'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0Zm-9-5v5l3 2',
    'M19 8V5a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H5a2 2 0 0 1-2-2V6m18 6h-4a2 2 0 1 0 0 4h4',
    'm3 17 6.5-6.5 4.5 4.5L21 7m-6 0h6v6'
  ]
  function paint(){
    $('today').textContent=new Date().toLocaleDateString('zh-CN',{year:'numeric',month:'long',day:'numeric'})
    $('sampleBadge').hidden=!rows.some(r=>r.id<=24)
    const n=rows.length,won=rows.filter(r=>r.stage===4).length,open=rows.filter(r=>r.stage!==4)
    const sum=open.reduce((v,r)=>v+r.amount,0),vacant=open.filter(r=>r.owner==='待分配').length
    const daily=totals(dates(7)),series=daily.map((_,i)=>daily.slice(0,i+1).reduce((a,b)=>a+b,0))
    const total=series.at(-1),max=Math.max(total,4)
    const value=sum>=100000000?(sum/100000000).toFixed(2)+'<em> 亿</em>':sum>=10000?(sum/10000).toFixed(1)+'<em> 万</em>':sum.toLocaleString('zh-CN',{maximumFractionDigits:2})
    const spark=series.map((v,i)=>i*15+','+(36-v/max*30)).join(' ')
    const metrics=[
      ['全部线索',n,'近 7 天 <b>+'+total+'</b>','','查看全部线索'],
      ['跟进中',open.length,'待分配 '+vacant+' 条','active','查看所有跟进中的线索'],
      ['商机金额','¥'+value,'未成交商机合计','active',money(sum)+'，查看未成交商机'],
      ['成交转化率',(100*won/n).toFixed(1)+'<em>%</em>','已成交 '+won+' 条','4','查看已成交线索']
    ]
    const mini=`<svg class="spark" viewBox="-3 0 100 46" aria-hidden="true"><defs><linearGradient id="shade" x2="0" y2="1"><stop stop-color="#b5ffda" stop-opacity=".36"/><stop offset="1" stop-color="#b5ffda" stop-opacity="0"/></linearGradient></defs><polygon points="0,45 ${spark} 90,45" fill="url(#shade)"/><polyline stroke-linecap="round" stroke-linejoin="round" fill="none" stroke="#a7f2cf" stroke-width="2.4" points="${spark}"/><circle cx="90" cy="${36-total/max*30}" r="3.3" fill="white"/></svg>`
    $('metrics').innerHTML=metrics.map(([title,num,note,scope,help],i)=>`<button class="metric box" data-scope="${scope}" title="${help}"><span>${title}</span><svg class="metricIcon" viewBox="0 0 24 24" width="17" height="17" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7"><path d="${symbols[i]}"/></svg><strong>${num}</strong><small>${note}</small>${i===0?mini:''}</button>`).join('')
    if($('funnel'))$('funnel').innerHTML=stages.map((label,i)=>{
      const num=rows.filter(r=>r.stage>=i).length
      const scope=i===0?'':i===4?'4':'reach'+i
      const hint=i===0?'查看全部线索':i===4?'查看已成交线索':'查看'+label+'及后续阶段的线索'
      return `<button class="frow" data-scope="${scope}" title="${hint}" aria-label="${hint}，${num} 条，${(num/n*100).toFixed(1)}%"><span>${label}</span><span class="track"><i style="width:${num/n*100}%;background:color-mix(in srgb,var(--p) ${100-i*13}%,white)"></i></span><b>${num}</b><small>${Math.round(num/n*100)}%</small></button>`
    }).join('')
    plot()
    table()
  }
  const palette=[['#305f9b','#edf4fd'],['#664b9d','#f3effc'],['#146b54','#e5f6ed'],['#805314','#fff3df'],['#075846','#d6f2e8']]
  function table(){
    const word=$('q').value.toLowerCase().trim(),status=$('filter').value
    const result=rows.filter(r=>{
      if(![r.name,r.company,r.owner].join(' ').toLowerCase().includes(word))return false
      if(status==='active')return r.stage<4
      if(status==='vacant')return r.stage<4&&r.owner==='待分配'
      if(status.startsWith('reach'))return r.stage>=Number(status.slice(5))
      return !status||r.stage===Number(status)
    })
    result.sort((a,b)=>dir*(typeof a[order]==='string'?a[order].localeCompare(b[order],'zh-CN'):a[order]-b[order]))
    $('count').textContent=result.length+' 条'
    $('reset').hidden=!status&&!word
    $('filter').classList.toggle('filtered',!!status)
    $('sortMobile').value=order+(dir>0?'+':'-')
    document.querySelectorAll('[data-sort]').forEach(b=>{
      const active=b.dataset.sort===order
      b.parentElement.setAttribute('aria-sort',active?(dir>0?'ascending':'descending'):'none')
      b.lastElementChild.textContent=active?(dir>0?'↑':'↓'):'↕'
    })
    $('body').innerHTML=result.map(r=>{
      const [ink,bg]=palette[r.stage]
      return `<tr data-id="${r.id}"><td><button class="name" aria-label="查看 ${safe(r.company)} 的线索"><span class="avatar">${safe(Array.from(r.company)[0])}</span><span><b>${safe(r.company)}</b><small>${safe(r.name)}<span class="mobileDate"> · ${day(new Date(r.at))} 创建</span></small></span></button></td><td><span class="chip" style="color:${ink};background:${bg}">${stages[r.stage]}</span></td><td class="owner">${safe(r.owner)}</td><td class="amount">${money(r.amount)}</td><td class="date">${day(new Date(r.at))}</td><td aria-hidden="true">›</td></tr>`
    }).join('')||'<tr><td class="none" colspan="6">没有匹配的线索<button id="clearEmpty">清除筛选</button></td></tr>'
  }
  function filter(value,scroll){
    $('q').value=''
    $('filter').value=value
    table()
    if(scroll){
      $('leads').scrollIntoView({block:'start'})
      $('leads').focus({preventScroll:true})
    }else $('q').focus({preventScroll:true})
  }
  $('q').oninput=table
  $('filter').onchange=table
  $('reset').onclick=()=>filter('',false)
  document.addEventListener('click',e=>{
    const trigger=e.target.closest('[data-scope]')
    if(trigger)filter(trigger.dataset.scope,true)
  })
  $('sortMobile').onchange=e=>{
    order=e.target.value.slice(0,-1)
    dir=e.target.value.endsWith('+')?1:-1
    table()
  }
  document.querySelectorAll('[data-sort]').forEach(b=>b.onclick=()=>{
    dir=order===b.dataset.sort?-dir:1
    order=b.dataset.sort
    table()
  })
  const links=[...document.querySelectorAll('nav a')]
  function highlight(){
    const limit=$('bar').offsetHeight+26
    let part='top'
    if(scrollY>1){
      const atEnd=scrollY+innerHeight>=document.documentElement.scrollHeight-2
      if(atEnd||$('leads').getBoundingClientRect().top<=limit)part='leads'
      else if($('funnel')&&$('charts').getBoundingClientRect().top<=limit)part='funnel'
    }
    links.forEach(a=>{
      if(a.hash==='#'+part)a.setAttribute('aria-current','location')
      else a.removeAttribute('aria-current')
    })
  }
  addEventListener('scroll',highlight,{passive:true})
  addEventListener('resize',highlight)
  for(const a of links)a.onclick=e=>{
    e.preventDefault()
    const id=a.hash.slice(1)
    if(id==='top')window.scrollTo({top:0})
    else $(id==='funnel'?'charts':id).scrollIntoView({block:'start'})
  }

  const fields=['company','name','owner','status','amount','note']
  const snapshot=()=>JSON.stringify(fields.map(k=>$(k).value))
  function dirty(){
    const next=$('drawer').open&&snapshot()!==baseline
    if(next===changed)return
    changed=next
    if(preview)parent.postMessage({kind:'lead-draft',key:seed.dataset.key,dirty:next},'*')
  }
  if(!preview)window.addEventListener('beforeunload',e=>{if(changed){e.preventDefault();e.returnValue=true}})
  $('edit').oninput=dirty
  $('edit').onchange=dirty
  function open(row){
    chosen=row
    $('edit').reset()
    for(const k of ['company','name'])$(k).setCustomValidity('')
    $('title').textContent=row?'线索详情':'新增线索'
    for(const k of ['company','name','amount','owner'])$(k).value=row?.[k]??''
    if($('owner').value==='待分配')$('owner').value=''
    $('status').value=row?.stage??0
    $('activity').hidden=!row
    $('log').innerHTML=row?row.notes.map(n=>'<p>'+safe(n.body)+'<small>'+new Date(n.at).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})+'</small></p>').join(''):''
    baseline=snapshot()
    $('drawer').showModal()
    $('fields').scrollTop=0
    if(!row)$('company').focus({preventScroll:true})
  }
  $('add').onclick=()=>open(null)
  $('body').onclick=e=>{
    if(e.target.id==='clearEmpty')return filter('',false)
    const tr=e.target.closest('tr[data-id]')
    if(tr)open(rows.find(r=>r.id===Number(tr.dataset.id)))
  }
  function close(){
    if(snapshot()!==baseline)$('discard').showModal()
    else $('drawer').close()
  }
  $('discardNow').onclick=()=>{$('discard').close();$('drawer').close()}
  $('keep').onclick=()=>$('discard').close()
  $('drawer').oncancel=e=>{e.preventDefault();close()}
  $('drawer').onclose=dirty
  $('close').onclick=$('cancel').onclick=close
  let outside=false
  $('drawer').onpointerdown=e=>{outside=e.target===$('drawer')&&e.clientX<$('drawer').getBoundingClientRect().left}
  $('drawer').onclick=e=>{if(outside&&e.target===$('drawer'))close();outside=false}
  for(const id of ['company','name'])$(id).oninput=e=>e.target.setCustomValidity('')
  $('edit').onsubmit=e=>{
    e.preventDefault()
    for(const id of ['company','name'])if(!$(id).value.trim()){
      $(id).setCustomValidity('请填写'+(id==='name'?'联系人':'公司名称'))
      $(id).reportValidity()
      return
    }
    const at=Date.now(),row=chosen||{id:at,at,notes:[]}
    const changes=[],stage=Number($('status').value),owner=$('owner').value.trim()||'待分配'
    if(!chosen)changes.push('创建线索')
    else{
      if(row.stage!==stage)changes.push('更新为'+stages[stage])
      if(row.owner!==owner)changes.push('负责人改为'+owner)
      if(row.amount!==Number($('amount').value))changes.push('预计金额改为 '+money(Number($('amount').value)))
    }
    if($('note').value.trim())changes.push($('note').value.trim())
    if(changes.length)row.notes.unshift({at,body:changes.join(' · ')})
    Object.assign(row,{company:$('company').value.trim(),name:$('name').value.trim(),owner,amount:Number($('amount').value),stage})
    if(!chosen){rows.unshift(row);$('q').value='';$('filter').value='';order='at';dir=-1}
    $('drawer').close()
    dirty()
    save()
    if(chosen){
      const activeRow=document.querySelector('tr[data-id="'+row.id+'"] .name')
      if(activeRow)activeRow.focus({preventScroll:true})
      else $('filter').focus({preventScroll:true})
    }
  }
  paint()
  highlight()
}
function leadHTML(b,rows,key){
  // Preserve chosen hue but keep white action labels readable.
  const rgb=b.color.slice(1).match(/../g).map(x=>parseInt(x,16))
  const linear=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4
  let tint=rgb
  for(let scale=99;scale>=0;scale--){
    const [r,g,blue]=tint.map(v=>linear(v/255))
    if(1.05/(.2126*r+.7152*g+.0722*blue+.05)>=4.55)break
    tint=rgb.map(v=>Math.round(v*scale/100))
  }
  const color='#'+tint.map(v=>v.toString(16).padStart(2,'0')).join('')
  const fields=['公司 / 联系人','线索状态','负责人','预计金额','创建时间']
  const names=['company','stage','owner','amount','at']
  const icon=path=>`<svg width="16" height="16" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true"><path d="${path}"/></svg>`
  const down=icon('m6 9 6 6 6-6')
  return `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(b.name)} · 销售看板</title>
<style>:root{--p:${color}}
${leadCSS}</style></head>
<body>
<header id="bar"><div class="inner">
  <div class="logo"><svg viewBox="0 0 32 32" width="29" height="29" fill="var(--p)" aria-hidden="true"><path d="M1 4H31L27 11H5Z M7 14H25L21 21H11Z M12.5 24H19.5L16 30Z"/></svg><span>${esc(b.name)}</span></div>
  <nav><a href="#top" aria-current="location">概览</a><a href="#leads">销售线索</a>${b.funnel?'<a href="#funnel">漏斗分析</a>':''}</nav>
  <button id="add" class="plus">${icon('M12 4v16M4 12h16')}新增线索</button>
</div></header>
<main id="top">
  <div class="row pageTitle"><div class="overviewName"><h1>${esc(b.title)}</h1><span id="sampleBadge" hidden title="内置线索为虚构示例，金额与转化率根据当前列表计算">含示例数据</span></div><div class="today">${icon('M7 3v4m10-4v4M3 10h18M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z')}<span id="today"></span></div></div>
  <div class="metrics" id="metrics"></div>
  ${b.graph||b.funnel?`<div id="charts" class="charts ${b.graph&&b.funnel?'':'single'}">
    ${b.graph?`<section class="box trend">
      <div class="row"><h2>新增线索趋势</h2><div class="select"><select id="range" aria-label="趋势时间范围"><option value="7">近 7 天</option><option value="14">近 14 天</option><option value="30">近 30 天</option></select>${down}</div></div>
      <div class="chartArea"><svg id="graph" role="slider" tabindex="0" aria-valuemin="1" aria-label="每日新增线索，左右方向键查看日期"></svg><div id="tip" hidden></div></div>
    </section>`:''}
    ${b.funnel?`<section class="box">
      <div class="row"><h2>转化漏斗</h2><small title="含当前阶段及所有后续阶段的线索">累计到达占比</small></div>
      <div class="funnel" id="funnel"></div>
    </section>`:''}
  </div>`:''}
  <section class="box" id="leads" tabindex="-1">
    <div class="row listHead">
      <div class="listName"><h2>销售线索</h2><small id="count" role="status"></small><button id="reset" hidden>清除筛选</button>
        <div class="select mobileSort">${icon('M8 4v16m-4-4 4 4 4-4M16 20V4l-4 4m4-4 4 4')}<select id="sortMobile" aria-label="线索排序">${fields.map((s,i)=>['-','+'].map(sign=>`<option value="${names[i]}${sign}">${s.split(' ')[0]} ${sign==='-'?'↓':'↑'}</option>`).join('')).join('')}</select></div>
      </div>
      <div class="tools">
        <div class="search">${icon('M17.5 10.5a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM16 16l5 5')}<input type="search" placeholder="搜索线索、负责人" aria-label="搜索线索、联系人或负责人" id="q"></div>
        <div class="select"><select id="filter" aria-label="筛选线索状态"></select>${down}</div>
      </div>
    </div>
    <div class="scroll"><table aria-label="销售线索"><thead><tr>
      ${fields.map((s,i)=>`<th scope="col"><button data-sort="${names[i]}">${s}<span aria-hidden="true"></span></button></th>`).join('')}
      <th aria-label="查看详情"></th></tr></thead><tbody id="body"></tbody></table></div>
  </section>
  ${b.footer?`<footer>集成网站 ${['Salesforce','HubSpot','Slack','Zapier'].map(x=>`<a rel="noreferrer noopener" target="_blank" href="https://www.${x.toLowerCase()}.com">${x} ↗</a>`).join('')}</footer>`:''}
</main>
<dialog id="drawer" aria-labelledby="title">
  <form id="edit">
    <div class="row drawerHead"><h2 id="title"></h2><button type="button" class="close" id="close" aria-label="关闭">${icon('M5 5l14 14M5 19 19 5')}</button></div>
    <div id="fields">
      <label>公司名称 <i>*</i><input id="company" maxlength="45" required placeholder="输入公司名称"></label>
      <label>联系人 <i>*</i><input id="name" maxlength="30" required placeholder="输入联系人姓名"></label>
      <div class="pair">
        <label>负责人<input id="owner" list="owners" maxlength="30" placeholder="待分配"><datalist id="owners"><option>林晓薇</option><option>赵启明</option><option>苏雨桐</option><option>何俊杰</option></datalist></label>
        <label>线索状态<select id="status"></select></label>
      </div>
      <label>预计金额（元）<i>*</i><input type="number" id="amount" inputmode="decimal" placeholder="0.00" min="0" max="999999999" step=".01" required></label>
      <label>跟进备注<textarea id="note" maxlength="1200" rows="3" placeholder="记录沟通内容和下一步计划"></textarea></label>
      <section id="activity"><h3>活动记录</h3><div id="log"></div></section>
    </div>
    <div class="actions"><button id="cancel" type="button" class="secondary">取消</button><button class="plus" id="commit" type="submit">保存线索</button></div>
  </form>
</dialog>
<dialog id="discard" aria-labelledby="discardTitle">
  <h2 id="discardTitle">放弃未保存的修改？</h2><p>关闭后，本次填写的内容会丢失。</p>
  <div class="actions"><button class="secondary" id="discardNow">放弃修改</button><button class="plus" id="keep" autofocus>继续编辑</button></div>
</dialog>
<div id="notice" role="status" hidden></div>
<script id="seed" data-key="${key}" type="application/json">${jsonText(rows)}</script>
<script>(${leadApp.toString()})()</script>
</body></html>`
}
