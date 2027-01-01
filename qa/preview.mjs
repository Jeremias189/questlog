// Create an isolated static demo for the owner's private preview. No backend required.
import {readFileSync,writeFileSync,mkdirSync,readdirSync,existsSync} from 'node:fs'
import {resolve,join} from 'node:path'
import assert from 'node:assert/strict'
const dir=resolve(process.argv[2]||'test/output/demo')
assert.notEqual(dir,resolve('docs'))
mkdirSync(dir,{recursive:true})
const inject=`
const demo=new URLSearchParams(location.search).get('profil')
const qaData=new Map()
const qaStorage={getItem:k=>qaData.get(k)??null,setItem:(k,v)=>qaData.set(k,v)}
function fixture(){
 if(demo==='neu')return
 s.name='Waldläufer';s.build=[3,3,2,2,3,2];s.skills=[1,1,1,0,1];s.money=1260;s.xp=1560
 s.worn=[1,7,13];s.owned=[0,5,10,1,7,13];s.forge[1]=2;s.forge[7]=3
 s.realm.wins=[1,1,0,0];s.realm.room=[1,1,0,2,0,0]
 for(let i=0;i<3;i++)s.days[date(-i)]={...emptyDay(),done:{am:23,suppAM:20},steps:{am:[0,1]}}
 if(demo==='schaetze'){
   s.money=2900;s.realm.secrets=[0,1,2,4];s.realm.awards=[1,4,5,7,8]
   s.realm.wins=[2,4,6,8];s.realm.room=[1,1,0,1,0,1]
   for(let i=1;i<=60;i++)s.days[date(-i)]={...emptyDay(),pages:20,done:{read:40}}
 }
 if(demo==='insel'){
   s.build.fill(6);s.money=1800;s.coast.start=0
   s.owned=Array.from({length:15},(_,i)=>i)
   s.forge.fill(2);s.forge[7]=3
   s.coast.built[1]=1
   s.realm.wins.fill(1)
 }
}
`
const built=readFileSync('docs/index.html','utf8')
const check=built.slice(built.indexOf('function checkSave(x)'),built.indexOf('async function restore(el)'))
let html=built
 .replace(/<link rel="manifest".*?>/,'')
 .replace('<head>',`<head><meta http-equiv="Content-Security-Policy" content="default-src 'self' data: blob: 'unsafe-inline'; connect-src 'none'; form-action 'none'; object-src 'none'">`)
 .replace(/const syncEndpoint=.*\n/,"const syncEndpoint=''\n")
 .replace(/const notionHost=.*\n/,"const notionHost=''\n")
 .replaceAll("localStorage","qaStorage")
 .replaceAll('questlog-v1','questlog-sandbox')
 .replace("const key='questlog-sandbox'",inject+"\nconst key='questlog-sandbox'")
 .replace('try{normalize();checkSave(s)}','try{normalize();fixture();checkSave(s)}')
 .replace('setupSync();render();receiveTransfer()',`render();if(demo==='insel')openCoast();if(demo==='schaetze'){travel('home');roomSlot=5;render()}`)
 .replace(/function settings\(\)\{[^]*?async function restore\(el\)\{[^]*?(?=document.addEventListener\('click',e=>\{if\(date)/,`
${check}
function settings(){
 show('Private Testwelt','<p>Alle Daten sind erfunden und bleiben nur bis zum Neuladen erhalten. Geräteabgleich, Sicherungen und Notion sind hier ausgeschaltet.</p><div class="stack">'+
 btn("location.search='?profil=neu'",'Von vorn anfangen','soft wide')+
 btn("location.search='?profil=see'",'Lager am See · 15 / 36','soft wide')+
 btn("location.search='?profil=schaetze'",'Schätze · Waldhütte und Rüstkammer','soft wide')+
 btn("location.search='?profil=insel'",'Sturmwacht · 36 / 36','soft wide')+'</div>')
}
`)
 .replace('</style>',`
 .qaBand{display:flex;justify-content:center;align-items:center;gap:12px;padding:4px 8px;background:#272040;color:#f5e5ff;font-size:12px;font-weight:650}
 .qaBand button{border:1px solid #8271ae;padding:6px 12px;border-radius:8px;font-size:12px;color:white}
 </style>`)
 .replace(/<body(.*?)>/,'<body$1><div class="qaBand">Testwelt · Ohne Sync<button onclick="settings()">Profil wechseln</button></div>')
assert(html.includes('Private Testwelt')&&html.includes('Testwelt · Ohne Sync'))
assert(!html.includes('localStorage')&&!html.includes('function backup()')&&!html.includes('setupSync();render()')&&!html.includes('fuzzy-calf'))
new Function(html.split('<script>')[1].split('</script>')[0])
for(const f of readdirSync('docs').filter(f=>/\.(webp|png)$/.test(f))){
 const target=join(dir,f),asset=readFileSync(join('docs',f))
 if(existsSync(target))assert.ok(asset.equals(readFileSync(target)),f+' differs')
 else writeFileSync(target,asset,{flag:'wx'})
}
writeFileSync(join(dir,'questlog-qa365.html'),html)
console.log('questlog-qa365.html ready')
