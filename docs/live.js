const Live=(()=>{
 const storage='numberGame.live.'
 const token=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('')
 const read=k=>{try{return localStorage.getItem(storage+k)}catch{return null}}
 const write=(k,v)=>{try{localStorage.setItem(storage+k,v);return true}catch{return false}}
 const bytes=s=>new Uint8Array(s.match(/../g).map(h=>parseInt(h,16)))
 let active,ticker
 function stop(){ CloudRooms.stop()
  clearInterval(ticker)
  const old=active
  active=null
  old?.client?.end(true)
 }
 function parse(hash){
  const m=/^#room-([a-f0-9]{32})-([a-f0-9]{32})$/.exec(hash)
  return m&&{topic:m[1],key:m[2],hash}
 }
 function make(){
  return parse('#room-'+token()+'-'+token())
 }
 function shareRoom(r){
  copyPanel('分享群局链接',location.href.split('#')[0]+r.hash,'发到微信群，好友点开选数字。请房主保持页面在前台。')
 }
 function setup(){ if(roomConfig)return CloudRooms.setup()
  stop();reset()
  show(`<div class="hero"><span class="tag">真人群局 · 最多 50 人</span><h1>选好数字<br>就开局！</h1>${art}</div>
   <section class="card"><h2>多久后揭晓？</h2><p>你先选，再发链接。大家各选一次，倒计时结束自动统计，最小且唯一的数字赢。</p>
   ${[60,300,600].map(t=>button(t/60+' 分钟'+(t===300?' · 推荐':''),()=>{start('create');round.duration=t},t===300?'wide primary':'wide')).join('')}
   <p class="muted">请房主保持网页在前台。加密消息通过 EMQX 公共测试服务转发，持链接者可解码，仅供熟人娱乐。</p>
   ${button('回到首页',home)}</section>`)
 }
 function resume(){ if(roomConfig)return CloudRooms.resume()
  const r=parse(read('last'))
  return r?button('返回上次的自动群局',()=>enter(r)):''
 }
 const left=s=>Math.max(0,Math.ceil((s.end-Date.now())/1000))
 const valid=id=>typeof id==='string'&&/^[a-f0-9]{32}$/.test(id)
 function save(r){
  write(r.topic,JSON.stringify(r.data))
 }
 function finish(r,picks){
  const n=r.data.mine
  r.data.result=picks
  save(r)
  const tally=settle(picks)
  reset()
  show(`<section class="card">${picks.length<2?banner('群局结束','还差一位朋友','仅 1 人参加，本局不计胜负。',n||'—','warm'):outcome(tally,n,'群局揭晓 · '+picks.length+' 人')}
  ${grid(tally,n)}${picks.length>1?button('分享本局结果',()=>share('群局结果揭晓',['board',1,picks]),'wide primary'):''}${button('再开一局',setup)}${button('回到首页',home)}</section>`)
 }
 function render(r){
  const d=r.data
  if(d.result)return
  if(!d.mine&&!d.pending&&r.end&&left(r)){
   if(round?.live!==r||!$('lock')){start('join');round.live=r}
  }else{
   reset()
   show(`<section class="card">${banner('真人群局 · '+(r.count||'…')+' 人',d.mine?'选择已锁定':d.pending?'等待房主确认':'正在加入',d.votes?'请保持网页在前台':'请留在页面等待揭晓',d.mine||d.pending||'—')}
   <p id="countdown" class="clock"></p>
   <p class="muted" id="network"></p>
   ${d.votes?button('复制邀请链接',()=>shareRoom(r),'wide primary'):''}
   ${button('回到首页',home)}</section>`)
  }
  tick(r)
 }
 function tick(r){
  const t=left(r); if(r.end&&!t&&$('lock')){render(r);return}
  if($('countdown'))$('countdown').textContent=!r.end?'连接房间中…':t?Math.floor(t/60)+' 分 '+String(t%60).padStart(2,'0')+' 秒':'等待最终结果…'
  const status=$('network')
  if(status)status.textContent=!r.online?'网络连接中，正在自动重试…':!r.data.votes&&Date.now()-r.last>12000?'房主暂未响应，请提醒房主打开原链接。':'已连接 · '+(r.data.votes?'收到答案后自动统计。':'以房主收到的答案为准。')
 }
 async function send(r,obj){
  if(!r.online)return
  const iv=crypto.getRandomValues(new Uint8Array(12))
  const data=await crypto.subtle.encrypt({name:'AES-GCM',iv},r.keyObj,new TextEncoder().encode(JSON.stringify(obj)))
  if(active===r&&r.online)r.client.publish('ng/'+r.topic, btoa(String.fromCharCode(...iv,...new Uint8Array(data))),{qos:1})
 }
 function snapshot(r){
  const d=r.data
  return {end:d.end,count:Object.keys(d.votes).length,ids:Object.keys(d.votes),result:d.result}
 }
 async function receive(r,packet){
  try{
   if(packet.length>6000)return
   const data=Uint8Array.from(atob(packet.toString()),c=>c.charCodeAt(0))
   const clear=await crypto.subtle.decrypt({name:'AES-GCM',iv:data.slice(0,12)},r.keyObj,data.slice(12))
   if(active!==r)return
   const msg=JSON.parse(new TextDecoder().decode(clear)),d=r.data
   if(d.votes){
    if(!valid(msg.id))return
    if(!d.result&&left(d)&&!d.votes[msg.id]&&nums.includes(msg.n)&&r.count<50){
     d.votes[msg.id]=msg.n;r.count++;save(r);render(r)
    }
    send(r,snapshot(r))
   }else if(!d.result&&Number.isSafeInteger(msg.end)&&Array.isArray(msg.ids)&&msg.ids.length<=50&&msg.ids.every(valid)){
    r.last=Date.now()
    const changed=r.count!==msg.ids.length||r.end!==msg.end
    r.end=msg.end;r.count=msg.ids.length
    const ack=msg.ids.includes(d.id)&&d.pending
    if(ack){d.mine=d.pending;delete d.pending;save(r)}
    if(Array.isArray(msg.result)&&msg.result.length===r.count&&msg.result.every(n=>nums.includes(n)))return finish(r,msg.result)
    if(changed||ack)render(r)
   }
  }catch{}
 }
 function pulse(r){
  const d=r.data
  if(d.votes){
   if(!d.result&&(left(d)===0||r.count>=50)){
    finish(r,Object.values(d.votes))
    send(r,snapshot(r))
   }
  }else if(!d.result)send(r,{id:d.id,n:d.pending})
  tick(r)
 }
 async function enter(r){
  stop();reset()
  history.replaceState(null,'',r.hash)
  active=r
  r.data=JSON.parse(read(r.topic)||'null')||{id:token()}
  r.end=r.data.end;r.last=Date.now()
  if(r.data.votes)r.count=Object.keys(r.data.votes).length
  if(!write(r.topic,JSON.stringify(r.data)))return show('<section class="card">请允许浏览器本地存储后刷新。</section>')
  write('last',r.hash)
  if(r.data.result&&!r.data.votes)return finish(r,r.data.result)
  if(r.data.result)finish(r,r.data.result)
  else render(r)
  try{
   if(!window.mqtt)await new Promise((ok,fail)=>{
    const s=document.createElement('script')
    s.src='mqtt.min.js';s.onload=ok;s.onerror=fail;document.head.append(s)
   })
   r.keyObj=await crypto.subtle.importKey('raw',bytes(r.key),'AES-GCM',false,['encrypt','decrypt'])
   if(active!==r)return
   const client=r.client=mqtt.connect('wss://broker.emqx.io:8084/mqtt',{reconnectPeriod:3500,connectTimeout:8000})
   client.on('connect',()=>client.subscribe('ng/'+r.topic,{qos:1},err=>{
    if(active!==r||err)return
    r.online=true;pulse(r)
   }))
   client.on('error',()=>{r.online=false})
   client.on('close',()=>{r.online=false})
   client.on('message',(_,p)=>receive(r,p))
   let i=0
   ticker=setInterval(()=>{
    if(r.data.votes||++i%5===0)pulse(r)
    else tick(r)
   },1000)
  }catch{if(active===r)popup('<h2>群局连接失败</h2><p>请用支持加密的浏览器打开 HTTPS 网页，刷新重试。</p>')}
 }
 function submit(state,n){
  if(state.live){
   const r=state.live
   if(!left(r)){render(r);return pulse(r)}
   r.data.pending=n;save(r);render(r);pulse(r)
  }else{
   const r=make(),id=token()
   r.data={id,mine:n,votes:{[id]:n},end:Date.now()+state.duration*1000}
   save(r);enter(r)
  }
 }
 return {stop,setup,resume,enter,parse,submit}
})()




