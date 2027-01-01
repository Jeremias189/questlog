// Synthetic saves only. All requests are intercepted and served from docs.
const {chromium,webkit}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const host='https://isolated.github.io/questlog/'
const out=process.argv[2]||'test/output/treasures'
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
   if(tag==='hall'||tag==='bibliothek'){
     const img=p.locator('#pop .salon img')
     await img.evaluate(el=>el.decode())
     assert(await img.isVisible())
     assert.equal(await img.evaluate(el=>getComputedStyle(el).objectPosition),tag==='hall'?'50% 100%':'50% 0%')
   }
   await p.screenshot({path:out+'/'+width+'-'+tag+'.jpg',quality:90})
 }
 const pop=p.locator('#pop')
 const tapPart=id=>p.locator('[onclick="openTreasure('+id+')"]').last().tap()
 const close=()=>pop.locator('[aria-label="Schließen"]').tap()
 // The locked room may be inspected. There must be no active controls or secret hints.
 await p.evaluate(()=>{travel('home');roomSlot=5;render()})
 await p.locator('[onclick="tryPiece(5,6)"]').tap()
 assert.match(await pop.innerText(),/Vorschau · Geheimer Schatz/)
 assert.equal(await pop.locator('button').count(),1)
 await close()
 // A locked preview cannot be used to buy gear, spend a hint or earn a prize.
 assert(await p.evaluate(()=>{
   travel('home');roomSlot=5;render()
   const before=JSON.stringify(s)
   openTreasure(2);closePop();openTreasure(6);closePop();openTreasure(7);closePop()
   startCurioPuzzle(1,true)
   return !round&&!purchase(18,1)&&!purchase(19,1)&&JSON.stringify(s)===before
 }))
 await p.evaluate(()=>{
   s.money=9000;s.realm.secrets=[0,1,2,4];s.realm.awards=[1,4,5,7,8]
   s.realm.wins=[2,4,6,8];s.realm.room=[2,2,2,2,2,7]
   for(let i=1;i<=55;i++)s.days[date(-i)]={...emptyDay(),pages:20,done:{read:40}}
   save();checkSave(s);skyMode=1;render()
 })
 await p.locator('.room .curio2').waitFor({state:'attached'})
 assert.equal(await p.locator('.room .alcove').count(),0)
 assert.equal(await p.locator('.room .curioHit').count(),4)
 for(const index of [1,3,4]){
   await p.locator('[onclick="tryPiece(5,'+index+')"]').tap()
   assert.equal(await p.locator('.room .alcove').getAttribute('src'),'realm-niche'+index+'.webp')
   assert.equal(await p.locator('.room .curioHit').count(),4)
 }
 await p.getByText('Zurücksetzen',{exact:true}).tap()
 await p.evaluate(()=>window.scrollTo(0,0))
 await screen('hütte')
 await p.locator('.room .curioHit[onclick="openTreasure(5)"]').tap()
 assert.match(await pop.innerText(),/Deine Siege · 20/)
 await screen('hall')
 await pop.locator('.hallRow').first().tap()
 assert.match(await pop.innerText(),/Glutpass/)
 await close()
 await p.evaluate(()=>travel('home'))
 await tapPart(6)
 assert.equal(await pop.locator('button:disabled').count(),1)
 await pop.getByText('Kapitel 1').tap()
 assert.match(await pop.innerText(),/fehlende Insel/)
 await screen('bibliothek');await close()
 await tapPart(7)
 const before=await p.evaluate(()=>JSON.stringify(s))
 await pop.getByText('Leicht').first().tap()
 assert(await p.evaluate(()=>{
   if(!round.practice||!round.training)return false
   for(let i=0;i<round.cells.length;i++)if(round.cells[i]<0){round.focus=i;putRune(round.ans[i])}
   return round.won&&!paid(0)
 }))
 await p.getByText('Weiterüben',{exact:true}).tap()
 assert.equal(await p.evaluate(()=>JSON.stringify(s)),before)
 await p.evaluate(()=>modal.close())
 await tapPart(2)
 await pop.getByText('Leicht').first().tap()
 await p.locator('.oracle').tap()
 assert(await p.evaluate(()=>{
   const now=round.cells.toString()
   crystalHint()
   return today().oracle&&now===round.cells.toString()&&round.cells.some((v,i)=>v!==round.original[i])
 }))
 await p.evaluate(()=>modal.close())
 // The three purchases are cumulative and require no further secret.
 for(const id of [18,19]){
   await p.evaluate(id=>tryPiece(5,id-10),id)
   assert.equal(await p.locator('.itemlist .choice').count(),6)
   await p.locator('.tier').last().tap()
   await p.waitForSelector('#pop canvas[data-painted=yes]')
   assert(await pop.locator('.primary').isDisabled())
   await screen('try'+id)
   await close()
   for(const n of [1,2,3]){
     await p.locator('.tier').nth(n-1).tap()
     await p.waitForSelector('#pop canvas[data-painted=yes]')
     await pop.locator('.primary').tap()
     assert.equal(await p.evaluate(id=>ownedGrade(id),id),n)
   }
 }
 assert(await p.evaluate(()=>{
   checkSave(s)
   const {def,focus,counter,life}=coastalStats()
   return s.money===9000-2325&&def===5&&focus===1&&counter===41&&life===133
 }))
 await p.reload()
 assert(await p.evaluate(()=>!warning&&!protectedSave&&today().oracle&&s.worn.join()==='18,19,10'&&s.realm.room[5]===7))
 await p.evaluate(()=>travel('steg'))
 await p.waitForSelector('canvas[data-voyage="0"][data-painted=yes]')
 await screen('pier')
 await p.evaluate(()=>openCoast('schmiede'))
 const panel=p.frameLocator('#coast')
 for(const slot of [0,1]){
   await panel.locator('[data-do="slot '+slot+'"]').tap()
   await panel.locator('[data-do="pick '+(slot+18)+'"]').tap()
   await panel.locator('[data-do="level 2"]').tap()
   assert.equal(await panel.locator('.itemFocus svg').count(),1)
   assert((await panel.locator('[data-do="pick '+(slot+18)+'"] svg').boundingBox()).height>=48)
   await screen('kit'+slot)
   assert(await p.frames()[1].evaluate(()=>document.body.scrollWidth<=innerWidth))
 }
 await p.evaluate(()=>leaveCoast())
 assert(await p.evaluate(()=>{
   startFight(0)
   if(fight.maxlife!==133||fight.energy!==1||fight.gearStats.def!==5)return false
   resolveTurn('right')
   return fight.hp===fight.max-51&&fight.life===133&&fight.energy===3
 }))
 await p.evaluate(()=>{resetJourney();travel('home');saveSeries('market',60)})
 assert(await p.evaluate(()=>coastRead(s,day).perks[2]&&coastalStats().atk===27&&coastRead(s,day).levels[19]===3))
 await p.clock.setFixedTime(new Date('2027-01-09T10:00:00Z'))
 assert(await p.evaluate(()=>{
   refresh();play(3);crystalHint()
   return today().oracle&&round.cells.some((v,i)=>v!==round.original[i])
 }))
 await p.clock.setFixedTime(new Date('2027-01-10T10:00:00Z'))
 assert(await p.evaluate(()=>{
   refresh();play(6);crystalHint()
   if(today().oracle)return false
   round.state='input';crystalHint()
   return today().oracle&&round.clicks[0]===round.order[0]
 }))
 assert.deepEqual(errors,[])
 await ctx.close()
 console.log(width+'px · independent rooms, practice, daily hints, gear, stats, reload, battle kit OK')
}
;(async()=>{
 const b=process.env.WEBKIT?await webkit.launch({executablePath:webkit.executablePath()}):await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox']})
 try{for(const dims of [[390,844],[820,1180],[320,680],[1180,820]])await run(b,...dims)}finally{await b.close()}
})().catch(err=>{console.error(err.stack.slice(0,760));process.exitCode=1})
