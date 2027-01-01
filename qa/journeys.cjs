// Two separate, clean browser profiles. Synthetic HTTPS origin. All network access intercepted.
const {chromium,webkit}=require('playwright')
const assert=require('node:assert/strict')
const path=require('node:path')
;(async()=>{
 const {exchange}=await import('../server/api.mjs')
 const saves=new Map()
 const db={
  read:id=>saves.get(id),
  commit:(id,rev,data)=>{
   if((saves.get(id)?.rev||0)!==rev)return false
   saves.set(id,{rev:rev+1,data});return true
  }
 }
 const b=process.env.WEBKIT?await webkit.launch({executablePath:webkit.executablePath()}):await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox']})
 const errors=[]
 const start='2027-03-27T22:59:55Z'
 let paused=false,merges=0
 async function device(width,sync=true,files={dir:"docs"}){
   const context=await b.newContext({viewport:{width,height:900},timezoneId:'Europe/Berlin',isMobile:true,hasTouch:true,locale:'de-DE',serviceWorkers:'block'})
   const p=await context.newPage()
   p.setDefaultTimeout(7500)
   p.on('pageerror',e=>errors.push(e.message))
   p.on('dialog',d=>d.accept())
   const origin=sync?'https://qa.test':'https://isolated.github.io'
   await context.route(/^https?:/,async r=>{
     const req=r.request(),url=req.url(),u=new URL(url)
     if(u.origin!==origin){errors.push('external request');return r.abort()}
     if(u.pathname==='/api/save'&&sync){
       if(paused)return r.abort()
       const response=await exchange(new Request(url,{method:'POST',headers:req.headers(),body:req.postData()}),db)
       if(response.status===409)merges++
       return r.fulfill({status:response.status,contentType:'application/json',body:await response.text()})
     }
     if(!/^\/[\w.-]*$/.test(u.pathname))return r.abort()
     return r.fulfill({path:path.resolve(files.dir,u.pathname.slice(1)||'index.html')})
   })
   await p.clock.setFixedTime(new Date(start))
   await p.goto(origin)
   await p.waitForFunction(()=>!warning&&(!canSync||syncGood&&!syncBusy))
   return p
 }
 try{
  const a=await device(390),z=await device(820)
  await a.locator('.pierSign').tap()
  await a.getByText('Weltkarte öffnen').tap()
  await a.locator('.pin.cabin').tap()
  await a.locator('.hutSign').tap()
  await a.locator('.room .door').tap()
  await a.locator('.campMan').tap()
  assert.equal(await a.evaluate(()=>tab),4)
  await a.locator('nav button').first().tap()
  await a.locator('.campFire').tap()
  await a.waitForSelector('.detailCrop')
  await a.evaluate(()=>modal.close())
  await a.locator('.goalRoute').tap()
  await a.waitForSelector('.detailCrop')
  await a.evaluate(()=>modal.close())
  console.log('touch routes OK')
  await a.locator('.daydesk .check').first().tap()
  await a.locator('.daydesk .linkLake').tap()
  await a.evaluate(()=>{selectDay(-3);toggle('sport');selectDay(-4)})
  assert(await a.evaluate(()=>view===date(-3)&&done('sport')))
  await a.evaluate(()=>{openJournal();detail('read')})
  await a.fill('#pages','13')
  await a.getByText('Fortschritt speichern').tap()
  assert(await a.evaluate(()=>today().pages===13&&!done('read')))
  await a.evaluate(()=>{toggle('read');toggle('study');toggle('suppPM');claim()})
  assert(await a.evaluate(()=>{const xp=s.xp,m=s.money;claim();toggle('study');return done('study')&&s.xp===xp&&s.money===m&&today().claimed}))
  const sync=async p=>{await p.evaluate(()=>syncNow());await p.waitForFunction(()=>syncGood&&!syncBusy)}
  await sync(a)
  await z.evaluate(async code=>{showDevices();$('joinCode').value=code;await joinDevice()},await a.evaluate(()=>link.secret))
  assert(await z.evaluate(()=>today().claimed&&done('read')&&s.days[date(-3)].done.sport>0))
  paused=true
  await Promise.all([a.evaluate(()=>toggle('market')),z.evaluate(()=>toggle('sport'))])
  await Promise.all([a.evaluate(()=>syncNow()),z.evaluate(()=>syncNow())])
  paused=false
  await sync(a);await sync(z);await sync(a)
  assert(merges>0)
  assert.equal(await z.evaluate(()=>s.xp),await a.evaluate(()=>s.xp))
  assert(await a.evaluate(()=>count()===6&&done('sport')&&done('market')&&today().tradingMinutes===20))
  console.log('encrypted pairing, offline writes and 409 reconciliation OK')
  const baseline=await a.evaluate(()=>[s.xp,s.money])
  paused=true
  await Promise.all([a.evaluate(()=>saveSeries('read',40)),z.evaluate(()=>saveSeries('read',65))])
  await Promise.all([a.evaluate(()=>syncNow()),z.evaluate(()=>syncNow())])
  paused=false
  await sync(a);await sync(z);await sync(a);await sync(z)
  for(const device of [a,z]){
    assert.deepEqual(await device.evaluate(()=>[today().pages,s.xp,s.money,count()]),[65,baseline[0]+86,baseline[1]+43,6])
  }
  console.log('concurrent 40 and 65 pages synced to 65, with exactly two bonus payouts')
  // Two devices buy the same armor. One spends its hint, the other advances Trading.
  await a.evaluate(()=>{s.money=3000;s.realm.secrets=[0,4];s.realm.awards=[4];save()})
  await sync(a);await sync(z)
  paused=true
  for(const p of [a,z]){
    assert(await p.evaluate(()=>{
      if(!purchase(18,1)||!purchase(18,2)||!purchase(18,3))return false
      save()
      return true
    }))
  }
  await a.evaluate(()=>{play(0);crystalHint();modal.close()})
  await z.evaluate(()=>saveSeries('market',60))
  await Promise.all([a.evaluate(()=>syncNow()),z.evaluate(()=>syncNow())])
  paused=false
  await sync(z);await sync(a);await sync(z);await sync(a)
  for(const p of [a,z]){
    assert(await p.evaluate(()=>{
      checkSave(s)
      return s.money===3000-1125+33&&s.worn[0]===18&&ownedGrade(18)===3&&
        today().oracle&&today().pages===65&&today().tradingMinutes===60&&!warning
    }))
  }
  console.log('concurrent armor purchases charged once, daily hint and Trading stages preserved')
  await a.clock.setFixedTime(new Date('2027-03-27T23:00:02Z'))
  await a.evaluate(()=>refresh())
  assert(await a.evaluate(()=>day==='2027-03-28'&&date(-1)==='2027-03-27'&&view===day&&!done('sport')&&s.days[date(-1)].claimed))
  await a.clock.setFixedTime(new Date('2027-03-28T22:00:02Z'))
  await a.evaluate(()=>refresh())
  assert(await a.evaluate(()=>day==='2027-03-29'&&date(-1)==='2027-03-28'))
  await sync(a)
  await a.context().close();await z.context().close()
  console.log('midnight and DST OK')
  if(process.argv[2]){
    // A cached pre-voyage client cannot validate a purchase made from
    // voyage credit alone. Neither local edits nor the new purchase may be lost.
    const files={dir:process.argv[2]}
    const older=await device(390,true,files),next=await device(820)
    await older.evaluate(()=>{s.build.fill(6);s.money=1000;s.coast.built[1]=1;s.coast.runs=3;toggle('read')})
    await sync(older)
    await next.evaluate(async code=>{showDevices();$('joinCode').value=code;await joinDevice()},await older.evaluate(()=>link.secret))
    assert(await next.evaluate(()=>done('read')&&s.coast.runs===3&&scales(s.coast)===1))
    assert(await next.evaluate(()=>{
      if(!coastAction(s,day,'tide',0,1))return false
      save();return true
    }))
    await sync(next)
    const revision=await next.evaluate(()=>link.rev)
    await older.evaluate(async()=>{toggle('study');await syncNow()})
    assert(await older.evaluate(rev=>!syncGood&&!warning&&link.rev<rev&&done('study')&&s.coast.tide[0]===0,revision))
    assert(await next.evaluate(()=>s.coast.tide[0]===1&&!done('study')))
    files.dir='docs'
    await older.reload()
    await older.waitForFunction(()=>syncGood&&!syncBusy&&s.coast.tide[0]===1)
    await sync(next)
    for(const device of [older,next]){
      assert(await device.evaluate(()=>done('read')&&done('study')&&s.coast.tide[0]===1&&scales(s.coast)===0&&!warning))
      await device.context().close()
    }
    console.log('legacy sync pauses safely, upgrade reconciles local quest and voyage purchase OK')
  }
  const g=await device(390,false)
  await g.evaluate(()=>{s.money=1000;save();go(1);buy(0,0)})
  assert(await g.evaluate(()=>s.money===960&&s.build[0]===1))
  await g.evaluate(()=>{modal.close();go(3);play(0);giveHint();resetBoard();for(let i=0;i<20&&!round.won;i++)putRune(round.ans[round.focus])})
  assert.equal(await g.evaluate(()=>s.money),970)
  await g.evaluate(()=>{play(0);victory();modal.close();play(5);for(let i of round.route)for(let k=0;k<4&&!round.won&&round.cells[i]!==round.ans[i];k++)moveTile(i)})
  assert.equal(await g.evaluate(()=>s.money),995)
  await g.evaluate(()=>{play(7);round.state='input';for(let i of round.order)moveTile(i);modal.close()})
  assert.equal(await g.evaluate(()=>s.money),1010)
  const snap=await g.evaluate(()=>JSON.stringify(s))
  await g.evaluate(()=>{localStorage.setItem(key,JSON.stringify({...initial(),money:37}))})
  await g.reload()
  assert(await g.evaluate(()=>!warning&&s.money===37&&s.build.length===6&&s.coast.runs===0))
  await g.evaluate(()=>{localStorage.setItem(key,'broken-save')})
  await g.reload()
  assert(await g.evaluate(()=>{toggle('sport');return warning&&localStorage.getItem(key)==='broken-save'}))
  await g.evaluate(async data=>restore({files:[new File([data],'test.json')]}),snap)
  assert(await g.evaluate(()=>!warning&&solved(today())===3&&s.money===1010))
  await g.evaluate(async()=>restore({files:[new File(['{}'],'test.json')]}))
  assert(await g.evaluate(()=>s.money===1010))
  await g.reload()
  assert(await g.evaluate(()=>!warning&&solved(today())===3&&s.money===1010))
  const value=await g.evaluate(()=>{s.stamp=now()+3600000;tick();return s.stamp-now()})
  assert.equal(value,3600000)
  console.log('purchase, puzzles, duplicate reward, migration, corrupt save, restore and rollback OK')
  await g.evaluate(()=>{s.money=2300;s.build.fill(6);save();openCoast('werft')})
  const co=g.frameLocator('#coast')
  const click=name=>co.locator('[data-do="'+name+'"]').first().tap()
  await click('buy 1')
  await click('build 2');await click('buy 2')
  await co.locator('[data-tab=reise]').tap()
  await click('mail')
  for(let i=0;i<3;i++){
    await click('dragon '+i)
    await co.locator('.postscene canvas').waitFor({state:'visible'})
  }
  await click('dragon 0');await click('choosemail 0')
  await g.evaluate(()=>{leaveCoast();openJournal();for(let k of ['read','sport','study','am','suppAM','pm'])toggle(k);openCoast('reise')})
  assert(await g.evaluate(()=>coastRead(s,day).miles===6&&coastRead(s,day).counts[0]===1))
  await click('land 0')
  await click('suggest');await co.locator('dialog h2,dialog h1,dialog h3').first().waitFor()
  await co.locator('dialog [data-do=close]').first().tap()
  await click('start')
  assert(await g.frames()[1].evaluate(()=>!duel.practice))
  await g.evaluate(()=>{leaveCoast();go(0);checkSave(s)})
  assert(await g.evaluate(()=>s.coast.runs===1))
  await g.emulateMedia({reducedMotion:'reduce'})
  await g.evaluate(()=>{openCoast('drachenpost')})
  await co.locator('.postscene').waitFor()
  await g.waitForTimeout(170)
  assert.equal(await co.locator('.postscene canvas').isVisible(),false)
  console.log('ship, bridge, three animated letters, landing, suggestion, duel and reduced motion OK')
  assert.deepEqual(errors,[])
 }finally{await b.close()}
})().catch(err=>{console.error(err.stack.split('\n').slice(0,7).join('\n').slice(0,390));process.exitCode=1})
