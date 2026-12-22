/* Cloud rooms use the public room ID in the link and a per-room browser ID
   kept locally. Only the server decides when results are visible. */
const CloudRooms=(()=>{
 const hosted='https://numbergame-d9g2t4gzub1ec9854-1572238753.tcloudbaseapp.com/'
 const shareBase=(location.hostname===new URL(hosted).hostname||location.hostname==='hlxfx.github.io')?hosted:location.href.split(/[?#]/)[0]
 const external=location.hostname==='hlxfx.github.io'
 const token=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('')
 const prefix='numberGame.cloud.'
 const read=k=>{try{return localStorage.getItem(prefix+k)}catch{return null}}
 const store=(k,v)=>localStorage.setItem(prefix+k,v)
 let active,clock,next
 function stop(){
  active=null
  clearInterval(clock)
  clearTimeout(next)
 }
 const parse=hash=>/^#cloud-[0-9a-f]{32}$/.test(hash)?{id:hash.slice(7),hash}:null
 function resume(){
  const room=parse(read('last'))
  return room?button('返回上次的云端群局',()=>enter(room)):''
 }
 function setup(){
  if(external)return location.assign(hosted+'?play=create')
  Live.stop();reset();history.replaceState(null,'',location.pathname)
  show(`<div class="hero"><span class="tag">云端群局 · 最多 50 人</span><h1>一起选<br>到点见！</h1>${art}</div>
   <section class="card"><h2>给朋友多久选数字？</h2>
   <p>你提交后开始计时。分享链接就能关掉网页，截止或满员后用原链接看战报。</p>
   ${[60,300,600].map(t=>button(t/60+' 分钟'+(t===300?' · 推荐':''),()=>{start('create');round.duration=t;round.cloud=true},t===300?'wide primary':'wide')).join('')}
   <p class="muted">每个浏览器限选一次。战报可查看 7 天。匿名选择保存在腾讯云，揭晓前只显示人数和自己的选择。</p>
   ${button('回到首页',home)}</section>`)
 }
 function enter(r){
  if(external)return location.replace(hosted+'?play='+r.id)
  Live.stop()
  active=r
  history.replaceState(null,'',location.pathname+r.hash)
  reset();show('<section class="card"><h2>正在同步群局…</h2></section>')
  sync(r)
 }
 function submit(state,n){
  if(state.live)return sync(state.live,n)
  const id=token()
  active={id,hash:'#cloud-'+id,duration:state.duration}
  sync(active,n)
 }
 function shareLink(r,label){
  copyPanel(label,shareBase+r.hash,'复制到微信群。大家通过同一链接参赛和查看战报。')
 }
 function render(r,s){
  if(s.picks){
   stop();reset()
   const tally=settle(s.picks)
   show(`<section class="card">${s.picks.length<2?banner('群局结束','还差一位朋友','仅 1 人参加，本局不计胜负。',s.mine||'—','warm'):outcome(tally,s.mine,'群局揭晓 · '+s.count+' 人')}
    ${grid(tally,s.mine)}${button('分享本局结果',()=>shareLink(r,'群局结果揭晓'),'wide primary')}${button('再开一局',setup)}${button('回到首页',home)}</section>`)
   return
  }
  if(!s.mine){
   if(round?.live!==r||!$('lock')){start('join',seed(),[],true);round.live=r;round.cloud=true}
  }else if(!$('members')||round?.live===r){
   reset();round=null
   show(`<section class="card">${banner('云端群局','选择已锁定','可以关闭网页，稍后用原链接查看战报。',s.mine)}
    <p class="clock" id="countdown"></p><p id="members"></p>
    ${button('复制邀请链接',()=>shareLink(r,'邀请好友参赛'),'wide primary')}${button('回到首页',home)}</section>`)
  }
  if($('members'))$('members').textContent='已有 '+s.count+' 人提交 · 满 50 人提前揭晓'
  const left=()=>Math.max(0,Math.ceil((r.deadline-Date.now())/1000))
  function tick(){
   const t=left()
   if($('countdown'))$('countdown').textContent=t?Math.floor(t/60)+' 分 '+String(t%60).padStart(2,'0')+' 秒':'正在揭晓…'
   if(!t&&$('lock'))$('lock').disabled=true
  }
  tick();clock=setInterval(tick,500)
  next=setTimeout(()=>sync(r),Math.min(15000,Math.max(300,r.deadline-Date.now()+150)))
 }
 async function sync(r,n){
  if(active!==r||r.busy)return
  clearTimeout(next);clearInterval(clock)
  r.busy=true
  if(n&&$('lock')){
   $('lock').disabled=true;$('lock').textContent='正在提交…'
   document.querySelectorAll('.grid button').forEach(b=>b.disabled=true)
  }
  const abort=new AbortController(),timeout=setTimeout(()=>abort.abort(),15000)
  try{
   const player=read(r.id)||token()
   store(r.id,player)
   const s=await roomRequest({id:r.id,player,n:n||0,duration:r.duration||0},abort.signal)
   if(active!==r)return
   if(s.error==='missing'){
    reset();show('<section class="card"><h2>房间不存在或已过期</h2>'+button('回到首页',home)+'</section>')
    return
   }
   if(!Number.isFinite(s.remaining)||!Number.isInteger(s.count)||s.count<1||s.count>50||
      (s.mine&&!nums.includes(s.mine))||(s.picks&&(!Array.isArray(s.picks)||s.picks.length!==s.count||!s.picks.every(v=>nums.includes(v)))))throw Error('invalid response')
   r.deadline=Date.now()+s.remaining
   delete r.duration
   store('last',r.hash)
   history.replaceState(null,'',location.pathname+r.hash)
   render(r,s)
  }catch(e){
   if(active!==r)return
   reset();show(`<section class="card"><h2>暂时无法确认群局状态</h2><p>请检查网络和浏览器存储权限。重试保留原选择，不会重复计票。</p>
   ${button('重试',()=>sync(r,n),'wide primary')}${button('回到首页',home)}</section>`)
  }finally{clearTimeout(timeout);r.busy=false}
 }
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden)clearTimeout(next)
  else if(active&&!active.duration&&$('countdown'))sync(active)
 })
 function launch(){
  const mode=new URLSearchParams(location.search).get('play')
  if(mode==='create'){setup();return true}
  const room=parse('#cloud-'+mode)
  if(room){enter(room);return true}
  return false
 }
 return {stop,parse,enter,setup,submit,resume,launch,shareBase}
})()
