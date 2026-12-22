const {chromium}=require('playwright'),assert=require('node:assert/strict')
const url=process.env.TEST_URL||require('node:url').pathToFileURL(require('node:path').resolve('docs/index.html')).href
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true})
 try{
 const host=await browser.newContext({viewport:{width:375,height:812}})
 let p=await host.newPage()
 p.setDefaultTimeout(18000)
 const click=t=>p.getByText(t,{exact:false}).first().click()
 const pick=async n=>{await p.locator('.grid button').nth(n-1).click();await p.locator('#lock').click()}
 const out=async()=>{const link=await p.locator('#out').inputValue();if(new URL(url).hostname.endsWith('.tcloudbaseapp.com'))assert.equal(new URL(link).origin+new URL(link).pathname,new URL(url).origin+'/');return link}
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
 await check('5 题中有 5 题')
 await p.waitForTimeout(1200)
 await p.screenshot({path:'pair.png',fullPage:true})
 if(process.argv.includes('--live')){
 p.on('pageerror',e=>console.log(e.message))
 p.on('requestfailed',req=>console.log(req.failure()))
 await click('回到首页');await click('真人群局');await click('1 分钟');await pick(1);await click('复制邀请链接')
 const invite=await out()
 const cloud=invite.includes("#cloud-")
 if(cloud){await p.close();assert.equal(host.pages().length,0);console.log("Host tab closed before guest entry")}
 else await p.reload()
 const guest=await browser.newPage({viewport:{width:375,height:812}})
 await guest.goto(invite)
 await guest.locator('.grid button').nth(1).click()
 await guest.locator('#lock').click()
 await guest.getByText('选择已锁定').waitFor()
 await guest.reload()
 await guest.getByText('选择已锁定').waitFor()
 console.log('Guest refreshed, waiting for reveal')
 await guest.getByText(/群局揭晓 · 2 人/).waitFor({timeout:75000})
 if(cloud){p=await host.newPage();await p.goto(invite)}
 await p.getByText(/群局揭晓 · 2 人/).waitFor()
 assert.equal(await p.locator(".badge b").innerText(),"1")
 await check('你赢了');await click('分享本局结果');assert.equal(await out(),invite);console.log('Host reopened, winner confirmed')
 assert.equal(await guest.locator('.badge b').innerText(),'2')
 assert.ok((await guest.locator('main').innerText()).includes('冠军数字是 1'))
 await guest.waitForTimeout(1000)
 await guest.screenshot({path:'group.png',fullPage:true})
 }
 console.log('PASS')
 }finally{await browser.close()}
})()
