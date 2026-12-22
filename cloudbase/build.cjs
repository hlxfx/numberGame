// Pack the small first-screen assets into a single response for CloudBase.
// The legacy room client still loads MQTT.js on demand.
const fs=require('node:fs')
const path=require('node:path')
const dest=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'numbergame-'))
const read=name=>fs.readFileSync(path.join(__dirname,'../docs',name),'utf8')
const html=read('index.html')
 .replace(/<link rel="stylesheet" href="style.css[^"]*">/,()=>'<style>'+read('style.css')+'</style>')
 .replace(/<script src="([\w.-]+\.js)[^"]*"><\/script>/g,(_,name)=>'<script>'+read(name)+'</script>')
if(html.includes('<script src=')||html.includes('rel="stylesheet"'))throw Error('Unexpected asset references')
fs.writeFileSync(path.join(dest,'index.html'),html)
for(const name of ['mqtt.min.js','mqtt.LICENSE.md'])fs.writeFileSync(path.join(dest,name),read(name))
console.log(dest)
