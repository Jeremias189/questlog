// Headless QA has no route to a live save, the game host, or a Notion account.
const {chromium,webkit}=require('playwright')
const fs=require('node:fs'),path=require('node:path')
const [root='docs',out='test/output',mode='all']=process.argv.slice(2)
fs.mkdirSync(out,{recursive:true})
const assert=require('node:assert/strict')
const widths=[[390,844],[820,1180],[1180,820],[1440,940],[320,720],[744,1024],[1024,768],[430,932]]
const screens={camp:'go(0)',today:'typeof openJournal==="function"?openJournal():go(0)',build:'go(1)',stats:'go(2)',cave:'go(3)',shop:'go(4)',dock:'travel("steg")',map:'travel("map")',room:'travel("home");skyMode=1;render()',evening:'skyMode=2;render()',prizes:'travel("collection")',rare:'go(6)',fight:'startFight(0)'}
const seed=()=>{
 s.name='Waldläufer';s.build=[3,3,2,2,3,2];s.skills=[1,1,1,0,1];s.money=1260;s.xp=1560
 s.worn=[1,7,13];s.owned=[0,5,10,1,7,13];s.forge[1]=2;s.forge[7]=3
 s.realm.wins=[1,1,1,1];s.realm.room=[1,1,0,2,3,0]
 s.realm.awards=[0,3];s.realm.wish=2
 for(let i=0;i<3;i++)s.days[date(-i)]={...emptyDay(),done:{am:23,suppAM:20},steps:{am:[0,1]}}
 save();render()
}
;(async()=>{
 const b=process.env.WEBKIT?await webkit.launch({executablePath:webkit.executablePath()}):await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox']})
 const errors=[],measurements=[]
 try{
 for(const [width,height] of widths.slice(0,mode==='all'?8:4)){
  const p=await b.newPage({viewport:{width,height},hasTouch:width<1400,isMobile:width<1400,timezoneId:'Europe/Berlin',locale:'de-DE',reducedMotion:'reduce'})
  p.setDefaultTimeout(7500)
  p.on('pageerror',e=>{errors.push(e.message);console.log('error',e.message.slice(0,155))})
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,120))})
  let bytes=0,files=0
  await p.route(/^https?:/,r=>{
    const u=new URL(r.request().url()),f=path.resolve(root,u.pathname.slice(1)||'index.html')
    if(u.origin!=='https://isolated.github.io'||!f.startsWith(path.resolve(root)+'/')||!fs.existsSync(f)){errors.push('blocked '+u.pathname.slice(0,80));return r.abort()}
    bytes+=fs.statSync(f).size;files++
    return r.fulfill({path:f})
  })
  await p.clock.setFixedTime(new Date('2027-01-06T14:00:00Z'))
  await p.goto('https://isolated.github.io/')
  await p.waitForSelector('canvas[data-painted=yes]')
  const init=await p.evaluate(()=>performance.now())
  const initial={bytes,files,ms:Math.round(init)}
  await p.evaluate(seed)
  async function check(k,f=p){
    await f.evaluate(async()=>{await document.fonts.ready;if(typeof dressed!=='undefined')await Promise.all([...dressed.values()].map(x=>x.pending));await Promise.all([...document.images].map(e=>e.decode().catch(()=>{})))})
    if(f!==p&&['lager','boss'].includes(k)){
      const wearing=await f.evaluate(()=>[...document.querySelectorAll('img[data-scene]')].filter(el=>/^(camp|boss2?)$/.test(el.dataset.scene)).every(el=>el.src.startsWith('blob:')))
      if(!wearing)errors.push(width+' '+k+' outfit fallback')
    }
    const data=await f.evaluate(()=>{
      const body=document.body,w=body.clientWidth
      const edge=[...document.querySelectorAll('button,a')].filter(e=>{
       const box=e.getBoundingClientRect()
       return box.width>0&&(box.right>w+2||box.left< -2)&&!e.closest('.world,.hero,.viewAll')
      }).map(e=>e.innerText.slice(0,24))
      return {overflow:body.scrollWidth-w,height:body.scrollHeight,edge,missing:[...document.images].filter(el=>!el.naturalWidth).length}
    })
    measurements.push({width,k,...data,...(k==='camp'?initial:{})})
    if(data.overflow>1||data.edge.length||data.missing){console.log(width,k,data);errors.push(width+' '+k+' layout')}
    if([390,820,1180,1440].includes(width)&&(width!==1180||['camp','today','room','dock','map'].includes(k))){
      await p.waitForTimeout(140)
      await p.screenshot({path:out+'/'+width+'-'+k+'.jpg',quality:90,animations:'disabled'})
    }
  }
  for(const [k,script] of Object.entries(screens)){
   await p.evaluate(script)
   await p.waitForFunction(()=>[...document.querySelectorAll('canvas[data-camp],canvas[data-voyage]')].every(e=>e.dataset.painted==='yes'))
   await check(k)
  }
  await p.evaluate(()=>{go(0);s.build.fill(6);save();openCoast()})
  await p.frameLocator('#coast').locator('h1').waitFor()
  const f=p.frames()[1]
  for(const k of ['lager','zimmer','reise','schmiede','boss']){
    await f.evaluate(k=>go(k),k);await check(k,f)
  }
  await f.evaluate(()=>{go('reise');mail(0)})
  await check('mail',f)
  console.log('verified',width,initial)
  await p.context().close()
 }
 }finally{fs.writeFileSync(out+'/screens.json',JSON.stringify({errors,measurements},null,1));await b.close()}
 assert.deepEqual(errors,[])
})().catch(err=>{console.error(err.stack.slice(0,620));process.exitCode=1})
