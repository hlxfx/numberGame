const { PGlite }=require('@electric-sql/pglite')
const fs=require('node:fs'),http=require('node:http'),assert=require('node:assert/strict')
const {spawn}=require('node:child_process')
;(async()=>{
 const db=new PGlite()
 await db.exec('create role anon; create role authenticated;')
 await db.exec(fs.readFileSync('cloudbase/rooms.sql','utf8'))
 const rpc=async input=>(await db.query('select public.numbergame_play_v1($1::jsonb) as s',[JSON.stringify(input)])).rows[0].s
 const id='a'.repeat(32),player='b'.repeat(32)
 await db.exec('set role anon')
 await assert.rejects(db.query('select * from public.numbergame_rooms_v1'))
 const vote=(n,duration=0,p=player)=>rpc({id,player:p,n,duration})
 assert.equal((await vote(1)).error,'missing')
 assert.equal((await vote(13,60)).error,'invalid')
 assert.equal((await vote(1,60)).mine,1)
 assert.equal((await vote(2,600)).mine,1)
 assert.equal((await vote(0,0,id)).picks,null)
 assert.equal((await vote(0,0,id)).mine,null)
 for(let i=1;i<50;i++)await vote(2,0,i.toString(16).padStart(32,'0'))
 assert.equal((await vote(3,0,id)).picks.length,50)
 assert.equal((await vote(3,0,id)).mine,null)
 await db.exec("reset role; update public.numbergame_rooms_v1 set deadline=now()-interval '1 second',votes='{}',participants=0;set role anon")
 assert.equal((await vote(4)).mine,null)
 console.log('PASS permissions, duplicate, hidden votes, capacity, deadline')
 if(!process.argv.includes('--browser'))return db.close()
 const server=http.createServer(async(req,res)=>{
  const path=req.url.split('?')[0]
  if(path==='/rpc'){
   let body=''
   for await(const chunk of req)body+=chunk
   res.end(JSON.stringify(await rpc(JSON.parse(body))))
  }else if(path==='/cloud-config.js'){
   res.setHeader('Content-Type','application/javascript')
   res.end("const roomConfig={};async function roomRequest(input){return (await fetch('/rpc',{method:'POST',body:JSON.stringify(input)})).json()}")
  }else{
   const file=path==='/'?'index.html':path.slice(1)
   if(!/^[a-z.-]+$/.test(file)||!fs.existsSync('docs/'+file)){res.writeHead(404);return res.end()}
   res.setHeader('Content-Type',file.endsWith('js')?'application/javascript':file.endsWith('css')?'text/css':'text/html; charset=utf-8')
   res.end(fs.readFileSync('docs/'+file))
  }
 })
 server.listen(0,'127.0.0.1',()=>{
  const child=spawn(process.execPath,['smoke.cjs','--live'],{stdio:'inherit',env:{...process.env,TEST_URL:'http://127.0.0.1:'+server.address().port+'/'}})
  child.on('exit',async code=>{server.close();await db.close();process.exitCode=code||0})
 })
})()
