const fs=require('node:fs')
let html=fs.readFileSync('src/game.html','utf8')
for(const part of ['style.css','sprites.js','camp.js','scenery.js','outfit.js','puzzle.js','merge.js','sync.js']){
  html=html.replace('@'+part,()=>fs.readFileSync('src/'+part,'utf8'))
}
const base=process.env.SYNC_ORIGIN||''
if(base&&(!base.startsWith('https://')||new URL(base).origin!==base))throw Error('SYNC_ORIGIN must be an HTTPS origin without a path.')
const endpoint=base?JSON.stringify(base+'/api/save'):"(location.hostname.endsWith('.github.io')?'':'/api/save')"
html=html.replace("'@syncEndpoint'",()=>endpoint)
new Function(html.split('<script>')[1].split('</script>')[0])
fs.writeFileSync('docs/index.html',html)
