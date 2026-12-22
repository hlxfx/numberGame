const {chromium}=require('playwright'),assert=require('node:assert/strict')
const url=require('node:url').pathToFileURL(require('node:path').resolve('docs/index.html')).href
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true})
 try{
 const p=await browser.newPage({viewport:{width:375,height:812}})
 p.setDefaultTimeout(3000)
 const click=t=>p.getByText(t,{exact:false}).first().click()
 const pick=async n=>{await p.locator('.grid button').nth(n-1).click();await p.locator('#lock').click()}
 const out=()=>p.locator('#out').inputValue()
 const check=async t=>assert.ok((await p.locator('main').innerText()).includes(t),t)
 await p.goto(url)
 await p.screenshot({path:'preview.png',fullPage:true})
 for(let i=0;i<2;i++){
 for(let j=1;j<=3;j++){await pick(j);if(j<3)await click('下一轮')}
 if(!i){await click('发同一套题');const link=await out();await p.reload();await p.goto(link);await check('好友同题赛')}
 else await check('平手')
 }
 await click('默契测试')
 for(let i=0;i<5;i++)await pick(12)
 await click('分享我的五题')
 const pair=await out();await p.reload();await p.goto(pair);await check('凭直觉')
 for(let i=0;i<5;i++)await pick(12)
 await check('5 题想得一样')
 await click('回到首页');await click('真人群局');await pick(1);await click('复制邀请链接')
 const invite=await out();await p.reload();await p.goto(invite);await check('好友邀你')
 await pick(2);await click('复制回执');const code=await out()
 await p.goto(url);await p.reload();await click('返回我的群局')
 await p.fill('#codes',[code,code,'U0-123-3'].join('\n'));await click('录入回执');await check('新增 1 条')
 await p.reload();await click('返回我的群局');await check('已有 2 人')
 await click('结束收集');await check('选 1 的朋友赢了')
 await click('分享战报');const board=await out();await p.reload();await p.goto(board);await check('群局战报')
 console.log('PASS')
 }finally{await browser.close()}
})()
