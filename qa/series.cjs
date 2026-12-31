// Synthetic saves only. All requests are intercepted and served from docs.
const {chromium,webkit}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const host='https://isolated.github.io/questlog/'
const out=process.argv[2]||'test/output/series'
fs.mkdirSync(out,{recursive:true})
async function run(browser,width,height){
 const ctx=await browser.newContext({hasTouch:true,isMobile:true,viewport:{width,height},
   serviceWorkers:'block',reducedMotion:'reduce',timezoneId:'Europe/Berlin'})
 const errors=[]
 const p=await ctx.newPage()
 p.setDefaultTimeout(9500)
 p.on('pageerror',err=>errors.push(err.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await ctx.route(/^https?:/,r=>{
    const url=r.request().url(),file=url.slice(host.length)||'index.html'
    if(r.request().method()==='GET'&&url.startsWith(host)&&/^[\w-]+\.(?:png|webp|html|webmanifest)$/.test(file))
      return r.fulfill({path:path.resolve('docs',file)})
    errors.push('blocked request');return r.abort()
 })
 await p.clock.setFixedTime(new Date('2027-01-08T10:00:00Z'))
 await p.goto(host)
 await p.waitForSelector('canvas[data-painted=yes]')
 assert(await p.evaluate(()=>!canSync&&!link&&!warning))
 const screen=async tag=>{
   const overflow=await p.evaluate(()=>document.body.scrollWidth-innerWidth)
   assert(overflow<=1,tag+' overflows '+overflow)
   await p.screenshot({path:out+'/'+width+'-'+tag+'.jpg',quality:90})
 }
 const row=id=>p.locator('[data-series="'+id+'"]')
 const read=row('read')
 const detail=()=>read.locator('.details').tap()
 const save=()=>p.getByText('Fortschritt speichern').tap()
 const tap=id=>row(id).locator('.check').tap()
 await p.evaluate(()=>openJournal())
 assert.equal(await row('study').locator('strong').innerText(),'20 Minuten lernen')
 const index=()=>read.evaluate(e=>Array.from(e.parentElement.children).indexOf(e))
 const original=await index()
 await tap('read')
 assert.equal(await index(),original)
 assert.match(await read.innerText(),/20 \/ 40 Seiten/)
 assert.match(await read.innerText(),/42 XP/)
 assert.equal(await read.locator('.gold').innerText(),'+21')
 await screen('next')
 await detail()
 await p.locator('.seriesTable summary').tap()
 assert.equal(await p.locator('.seriesTier').count(),10)
 await p.locator('.seriesTier').last().scrollIntoViewIfNeeded()
 await screen('tiers')
 await p.fill('#pages','65')
 assert.match(await p.locator('.seriesProgress').innerText(),/Noch 15 Seiten bis 80/)
 assert.match(await p.locator('#seriesDelta').innerText(),/86 XP.*43 Gold/)
 await save()
 assert.match(await read.innerText(),/65 \/ 80 Seiten/)
 assert(await p.evaluate(()=>s.xp===126&&s.money===63&&count()===1&&milestones().pages===65))
 await detail()
 await p.getByText('Letzte Etappe zurücknehmen').tap()
 assert(await p.evaluate(()=>s.xp===82&&s.money===41&&today().pages===40))
 await tap('read')
 await tap('study')
 await tap('market')
 await p.evaluate(()=>{toggle('sport');claim()})
 assert(await p.evaluate(()=>today().claimed&&count()===4&&s.xp===306&&s.money===228))
 const total=await p.evaluate(()=>{
   for(const id of ['read','market','study']){
     for(let i=0;i<10;i++){
       const goal=seriesInfo(task(id)).next
       advanceSeries(id,goal,day)
       advanceSeries(id,goal,day)
     }
   }
   checkSave(s)
   return [s.xp,s.money,count(),milestones().pages,milestones().trade,activePerks().has(2),coastRead(s,day).perks[2]]
 })
 assert.deepEqual(total,[1480,815,4,200,1,true,true])
 await p.reload()
 assert(await p.evaluate(()=>!warning&&!protectedSave&&today().studyMinutes===200&&today().tradingMinutes===200&&today().pages===200))
 await p.evaluate(()=>openJournal())
 await screen('complete')
 await p.evaluate(()=>{
   saveSeries('read',180)
   saveSeries('study',0)
   saveSeries('read',201)
   saveSeries('market',-1)
   saveSeries('study',5.5)
 })
 assert(await p.evaluate(()=>today().pages===180&&today().studyMinutes===200&&today().tradingMinutes===200&&s.xp===1422&&s.money===786))
 await detail()
 await p.fill('#pages','0')
 await save()
 assert.match(await p.locator('#seriesDelta').innerText(),/Tagestruhe/)
 await p.evaluate(()=>{modal.close();selectDay(-3);saveSeries('study',44);saveSeries('read',100);selectDay(0)})
 assert(await p.evaluate(()=>s.days[date(-3)].pages===100&&today().pages===180&&milestones().pages===280))
 await p.clock.setFixedTime(new Date('2027-01-09T10:00:00Z'))
 assert(await p.evaluate(()=>{refresh();return !done('read')&&today().pages===0&&seriesInfo(task('study')).next===20}))
 await p.evaluate(()=>{go(0);toggle('am');toggle('suppAM')})
 await tap('read')
 assert.match(await read.innerText(),/20 \/ 40 Seiten/)
 await screen('camp')
 // Replay a save from the previous release, then advance, undo and replay.
 assert(await p.evaluate(()=>{
   const d=today()
   d.pages=40;s.xp+=53;s.money+=27
   const x=s.xp,g=s.money
   checkSave(s)
   saveSeries('read',60)
   if(s.xp!==x+44||s.money!==g+22||d.legacyStages.read!==2)return false
   saveSeries('read',40)
   if(s.xp!==x||s.money!==g)return false
   saveSeries('read',20)
   if(s.xp!==x-53||s.money!==g-27)return false
   saveSeries('read',40)
   return s.xp===x-11&&s.money===g-6&&d.legacyStages.read===0
 }))
 await p.reload()
 assert(await p.evaluate(()=>!warning&&!protectedSave&&dailyPay(today(),'read').gold===41))
 assert.deepEqual(errors,[])
 await ctx.close()
 console.log(width+'px · 10 tiers, payout, undo, chest, reload, backfill, midnight, camp OK')
}
;(async()=>{
 const b=process.env.WEBKIT?await webkit.launch({executablePath:webkit.executablePath()}):await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox']})
 try{for(const dims of [[390,844],[820,1180],[320,680],[1180,820],[1440,940]])await run(b,...dims)}finally{await b.close()}
})().catch(err=>{console.error(err.stack.slice(0,760));process.exitCode=1})
