const $=id=>document.getElementById(id)
const {bots,settle,grade,pack,unpack}=Game
const seed=()=>crypto.getRandomValues(new Uint32Array(1))[0]||1
const nums=Array.from({length:12},(_,i)=>i+1)
const questions=['凭直觉，选一个数字','你的幸运数字是几？','哪个数字最容易被忽略？','选一个对方不会选的数字','猜猜对方这次会选几？']
const art=`<svg viewBox="0 0 200 175" aria-hidden="true">
<g stroke="#172031" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
<path fill="#dafa64" d="M55 175L49 93 23 103 11 65 56 38 90 34 107 178Z"/>
<path fill="#ffa57e" d="M93 175Q88 132 130 109C167 89 136 73 122 99L89 85C112 27 200 47 182 102Q177 117 148 137L190 132 196 175Z"/>
<g fill="white"><ellipse cx="56" cy="77" rx="12" ry="18"/><ellipse cx="79" cy="74" rx="12" ry="18"/><ellipse cx="133" cy="76" rx="11" ry="17"/><ellipse cx="155" cy="79" rx="11" ry="17"/></g>
<path d="M61 77v5m22-8v5m45-3v5m22-2v5" stroke-width="9"/>
<path d="M62 111l16-4M97 25l-4-14m16 16 7-16m6 26 13-7" stroke="white"/>
</g></svg>`
let actions=[],room=null,round
function button(label,fn,cls='wide'){
  return `<button class="${cls}" data-action="${actions.push(fn)-1}">${label}</button>`
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-action]')
 if(b)actions[Number(b.dataset.action)]?.()
})
function show(html){
 $('app').innerHTML=html
 window.scrollTo(0,0)
}
function reset(){actions=[]}
function popup(html){
 $('body').innerHTML=html
 $('modal').showModal()
}
$('help').onclick=()=>popup(`<h2>最小的独苗赢</h2><p>假如大家选了 1、1、2、3，两个 1 都出局，2 比 3 小，所以 2 赢。</p><p>三轮赛中，冠军得 3 分，其他唯一数字得 1 分，撞车得 0 分。好友用同一组模拟对手独立比赛。</p><p>默契测试看五题中选得一样的次数。真人群局自动统计，倒计时结束或满 50 人揭晓。</p><p class="muted">仅供朋友娱乐，链接持有者可解码答案。群局由房间链接进入，截止或满员后公开数字分布。</p>`)
function share(title,data){
 const url=location.href.split('#')[0]+'#'+pack(data)
 copyPanel(title,url,location.protocol==='file:'?'这是本机文件，部署到网站后才能跨设备分享。':'复制链接发到群里，对方打开就能玩。')
}
function copyPanel(title,value,tip){
 popup(`<h2>${title}</h2><p>${tip}</p><textarea id="out" readonly></textarea><button id="copy" class="wide primary">复制到剪贴板</button>`)
 $('out').value=value
 $('copy').onclick=async()=>{
   $('out').select()
   try{await navigator.clipboard.writeText(value);$('copy').textContent='已复制，去群里粘贴吧'}
   catch{$('copy').textContent='请长按上面的内容复制'}
 }
}
function home(){ Live.stop();
 if(location.hash)history.replaceState(null,'',location.href.split('#')[0])
 start('duel',seed(),[])
}
$('home').onclick=e=>{e.preventDefault();home()}
function start(mode,id=seed(),other=[],cloud=false){
 round={mode,id,other,picks:[],cloud}
 play()
}
function menu(){
 return `<div class="more">${button('默契测试 ↗<small>选 5 次，看有多像</small>',()=>start('pair'),'')}${button('真人群局 ↗<small>自动统计 · 到时揭晓</small>',Live.setup,'')}</div>`+
 Live.resume()+(room?button('返回我的群局 · '+room.picks.length+' 人',lobby):'')
}
function play(){
 reset()
 const {mode,id,picks,other}=round
 const pair=mode==='pair',duel=mode==='duel',i=picks.length
 const title=duel?'越小越好<br>别撞车！':pair?'我们有<br>多默契？':'全群谁<br>最特别？'
 const tag=duel?(other.length?'好友同题赛':'三轮挑战')+' · '+(i+1)+' / 3':pair?'默契测试 · '+(i+1)+' / 5':mode==='create'?'创建真人群局':'好友邀你参赛'
 const tip=duel?'和 11 名模拟对手比，最小且唯一的数字赢。':pair?(other.length?'好友已答完，提交后揭晓相同的答案。':'先答五题，再把链接发给朋友。'):(mode==='create'?'选好后开始计时，分享给好友，最小且唯一的数字赢。':mode==='join'?(round.cloud?'最小且唯一的数字赢。提交后可以关闭网页。':'最小且唯一的数字赢。选择加密后经 EMQX 转发，持链接者可解码。'):'选完把回执发给房主，等房主分享战报。')
 let chosen=0
 const submit=()=>{
  if(!chosen)return
  if(round.cloud)return CloudRooms.submit(round,chosen); if(mode==='create'||mode==='join')return Live.submit(round,chosen); picks.push(chosen)
  if(duel)return result()
  if(pair)return picks.length===5?match():play()
  if(mode==='host'){ if(room&&!room.done&&!confirm('新建房间将替换未结束的群局，确定继续？')){picks.pop();return}
   room={id,picks:[chosen],codes:[]}
   save();lobby()
  }else{
   const code='U'+id.toString(36)+'-'+(seed()*12+chosen-1).toString(36)
   reset()
   show(`<section class="card"><h2>已选 ${chosen}，还差一步</h2><p>请把回执发给房主，房主录入后才算参赛。每人只发一次。</p><p><strong>${code}</strong></p>${button('复制回执',()=>copyPanel('参赛回执',code,'复制后发给房主。'),'wide primary')}${button('我也来开一局',Live.setup)}</section>`)
  }
 }
 show(`<div class="hero"><span class="tag">${tag}</span><h1>${title}</h1>${art}</div>
 <section class="card"><div class="row"><h2>${pair?questions[i]:'选一个数字'}</h2>${duel?'<strong>'+grade(id,picks)+' 分</strong>':''}</div>
 <p class="muted">${tip}</p>
 ${mode==="join"?'<p class="clock" id="countdown"></p>':""}<div class="grid">${nums.map(n=>button(n,()=>{
 chosen=n
 document.querySelectorAll('.grid button').forEach((b,j)=>{b.classList.toggle('on',j+1===n);b.setAttribute('aria-pressed',j+1===n)})
 $('lock').disabled=false;$('lock').textContent='确定选 '+n+' →'
 },'')).join('')}</div>
 <button id="lock" class="wide primary" disabled>确认选择 →</button></section>${duel&&!i?menu():button('回到首页',home)}`)
 $('lock').onclick=submit
}
function grid(r,n){
 return '<div class="grid">'+nums.map(k=>`<div style="animation-delay:${k*.055}s" class="cell ${r.winner===k?'win':r.counts[k]>1?'hit':''} ${k===n?'mine':''}">${k===n?'<strong>我选</strong>':''}${k}<small>${r.winner===k?'冠军':r.counts[k]+' 人'}</small></div>`).join('')+'</div>'
}
function banner(label,title,detail,value,theme='',caption='我的选择'){
 const burst=theme==='gold'?Array.from({length:16},(_,i)=>`<i style="left:${(i*37)%100}%;animation-delay:${i*.035}s"></i>`).join(''):''
 return `<div class="banner ${theme}" role="status">${burst}<div><span class="tag">${label}</span><h2>${title}</h2><p>${detail}</p></div><div class="badge"><small>${caption}</small><b>${value}</b></div></div>`
}
function outcome(r,n,label){
 if(!n)return banner(label,r.winner<0?'全员撞车':'冠军诞生！','你未参加本局',r.winner<0?'—':r.winner,'','冠军数字')
 const score=r.score(n)
 return banner(label,score===3?'你赢了！':score===1?'唯一，惜败！':'撞车了！',
 score===3?'最小且唯一，冠军是你！':(score===0?'另有 '+(r.counts[n]-1)+' 人选了 '+n+'。':'')+(r.winner<0?'本局无人获胜':'冠军数字是 '+r.winner),
 n,score===3?'gold':score===0?'warm':'')
}
function compare(labels,picks,other){
 return `<div class="compare"><div class="answer"><small>题目</small><b>我</b><span></span><b>好友</b></div>${labels.map((q,i)=>{
 const same=other[i]===picks[i]
 return `<div class="answer ${same?'same':''}" style="animation-delay:${.12*i}s"><span>${q}</span><b>${picks[i]}</b><em>${same?'＝':other.length?'≠':'·'}</em><b>${other[i]||'?'}</b></div>`
 }).join('')}</div>`
}
function result(){
 reset()
 const {picks,id,other}=round,n=picks.at(-1),i=picks.length-1
 const r=settle([...bots(id+i),n]),s=r.score(n),total=grade(id,picks),their=grade(id,other)
 const verdict=other.length?(total===their?'平手':total>their?'你赢了！':'好友胜出'):'三轮完赛'
 const summary=i===2?banner('最终成绩',verdict,other.length?'你 '+total+' : '+their+' 好友':'满分 9 分',total,other.length&&total<their?'warm':total>their?'gold':'','你的总分'):''
 show(`<section class="card">${summary}${outcome(r,n,'第 '+(i+1)+' 轮 · +'+s+' 分 · 累计 '+total+' 分')}
 ${grid(r,n)}
 ${i<2?button('下一轮 →',play,'wide primary'):(other.length?compare(['第一轮','第二轮','第三轮'],picks,other):'<p>我的三轮选择　<strong>'+picks.join('　/　')+'</strong></p>')+button('发同一套题给朋友',()=>share('三轮拿了 '+total+' 分，来挑战我',['duel',id,picks]),'wide primary')+button('再来三轮',home)}</section>${menu()}`)
}
function match(){
 reset()
 const {id,picks,other}=round
 const count=picks.filter((n,i)=>n===other[i]).length
 const title=['完美错开！','一次神同步！','两次同频！','默契过半！','只差一题！','心有灵犀！'][count]
 show(`<section class="card">${other.length?banner('默契测试 · 揭晓',title,'5 题中有 '+count+' 题选得一样',count*20+'%',count>=3?'gold':'','默契度'):banner('默契测试','五题答完啦！','分享给朋友，看看能对上几题。','5/5','','已完成')}
 ${compare(questions,picks,other)}
 <p class="muted">${other.length?'绿色行是你们相同的选择。可截图发给好友。':'好友答完就能看到对比，请对方把结果截图发回来。'}</p>
 ${button('分享我的五题',()=>share('我们有多默契？',['pair',id,picks]),'wide primary')}${button('回到首页',home)}</section>`)
}
let saved=true
try{room=JSON.parse(localStorage.getItem('unique-room-v1'))}catch{saved=false}
function save(){
 try{localStorage.setItem('unique-room-v1',JSON.stringify(room));saved=true}catch{saved=false}
}
function lobby(message=''){
 reset()
 const {id,picks}=room
 if(room.done)return board(id,picks,true)
 show(`<section class="card"><span class="tag">房主 · ${id.toString(36)}</span><p></p><h2>已有 ${picks.length} 人参赛</h2>
 <p>① 发链接到群里，大家各选一次。</p>${button('复制邀请链接',()=>share('谁能选到最小的唯一数字？',['group',id,[]]),'wide primary')}
 <p>② 把群友发回的回执粘贴到下面。可以一次粘贴多条，重复回执只算一次。</p>
 <textarea id="codes" placeholder="粘贴 U 开头的回执"></textarea>
 ${button('录入回执',()=>{
 const count=picks.length
 for(const m of $('codes').value.matchAll(/U([a-z0-9]+)-([a-z0-9]{1,7})\b/g)){
 const value=parseInt(m[2],36); if(value<12||value>=4294967296*12||value.toString(36)!==m[2]||m[1]!==id.toString(36)||room.codes.includes(m[2])||picks.length>=50)continue
 room.codes.push(m[2]);picks.push(value%12+1)
 }
 save();lobby('新增 '+(picks.length-count)+' 条，已忽略重复、无效或其他房间的回执。')
 })}
 <p role="status"><strong>${message}</strong></p>
 <p>③ 收齐后揭晓，至少 2 人，最多 50 人。</p>
 ${picks.length>=2?button('结束收集并揭晓',()=>{room.done=true;save();board(id,picks,true)},'wide lime'):''}
 <p class="muted">${saved?'进度只保存在本浏览器。请用同一设备和浏览器返回。':'当前无法保存进度，请勿刷新。'} 新建房间会替换本局。</p>
 ${button('回到首页',home)}</section>`)
}
function board(id,picks,host=false){
 reset()
 const r=settle(picks)
 show(`<section class="card">${outcome(r,host?picks[0]:0,"群局战报 · "+picks.length+" 人")}
 <h2>${r.winner<0?'全员撞车，无人获胜！':'选 '+r.winner+' 的朋友赢了！'}</h2>
 <p>对照自己的数字看结果，橙色表示撞车。</p>${grid(r,host?picks[0]:0)}
 ${button('分享战报',()=>share('群局结果揭晓',['board',id,picks]),'wide primary')}
 ${button('发起新一局',Live.setup)}${button('回到首页',home)}</section>`)
}
function route(){ Live.stop();if(roomConfig&&CloudRooms.launch())return;const cloud=CloudRooms.parse(location.hash);if(cloud&&roomConfig)return CloudRooms.enter(cloud);const live=Live.parse(location.hash);if(live)return Live.enter(live);
 const data=unpack(location.hash.slice(1))
 if(!data||data[0]==='reply'){
  if(location.hash)popup('<h2>链接不完整</h2><p>请朋友重新复制完整链接，或者先玩三轮挑战。</p>')
  return home()
 }
 if(data[0]==='board')return board(data[1],data[2])
 start(...data)
}
window.onhashchange=route
route()







