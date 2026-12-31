const fs=require('node:fs')
let html=fs.readFileSync('src/game.html','utf8')
for(const part of ['style.css','lake.js','lake.css','night.css','adventure.css','realm.js','battle.js','lodge.js','armory.js','sprites.js','camp.js','scenery.js','attire.js','voyage.js','outfit.js','puzzle.js','coast.js','series.js','merge.js','sync.js','transfer.js']){
  html=html.replace('@'+part,()=>fs.readFileSync('src/'+part,'utf8'))
}
// Ship the chapter with index.html so a cached script cannot target a newer save.
const panel=name=>fs.readFileSync('src/sturm/'+name,'utf8')
const fonts='@embeddedFonts'
const shared=txt=>txt.replace(/@panorama\.(css|js)/g,(_,ext)=>panel('panorama.'+ext))
// Keep the comparison page independent of the save, game engine and network API.
const gallery=shared(panel('gallery.html')
  .replace(fonts,()=>html.split('\n').find(line=>line.startsWith('@font-face{')))
  .replace('@theme',()=>panel('welt.css').split('@panorama.css')[0]))
new Function(gallery.split('<script>')[1].split('</script>')[0])
const chapter=panel('shell.html')
  .replace('@welt.css',()=>fonts+'\n'+shared(panel('welt.css')))
  .replace('@panorama.js',()=>panel('panorama.js'))
  .replace(/@(revanche|post|welt)\.js/g,(_,name)=>panel(name+'.js'))
new Function(chapter.split('<script>')[1].split('</script>')[0])
const entry=panel('entry.js').replace('@duell.js',()=>panel('duell.js'))
 .replace('@seaWear.js',()=>panel('wardrobe.js'))
 .replace('@sturmDoc',()=>JSON.stringify(chapter).replaceAll('<','\\u003c'))
html=html.replace('@entry.js',()=>entry)
const publicHost='https://jeremias189.github.io'
const hostedSync='https://questlog-abendsee-7x4m.fuzzy-calf-8101.chatgpt.site/api/save'
const base=process.env.SYNC_ORIGIN||''
if(base&&(!base.startsWith('https://')||new URL(base).origin!==base))throw Error('SYNC_ORIGIN must be an HTTPS origin without a path.')
const endpoint=base?JSON.stringify(base+'/api/save'):`(location.origin===${JSON.stringify(publicHost)}?${JSON.stringify(hostedSync)}:location.hostname.endsWith('.github.io')?'':'/api/save')`
html=html.replace("'@syncEndpoint'",()=>endpoint)
new Function(html.split('<script>')[1].split('</script>')[0])
fs.writeFileSync('docs/index.html',html)
fs.writeFileSync('docs/sturmwacht.html',gallery)
