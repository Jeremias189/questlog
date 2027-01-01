// Rehearse a Pages update on an intercepted, fictitious project URL.
// The old and new builds share one isolated browser profile per scenario.
const {chromium,webkit}=require('playwright')
const {execFileSync}=require('node:child_process')
const fs=require('node:fs')
const assert=require('node:assert/strict')
const prior=execFileSync('git',['show',(process.argv[2]||'b069a167ba825b934028050e5d030df86965f343')+':docs/index.html'],{encoding:'utf8'})
const current=fs.readFileSync('docs/index.html','utf8')
const home='https://isolated.github.io/questlog/'
const errors=[]
async function rehearsal(browser,width,height,count){
 const ctx=await browser.newContext({viewport:{width,height},locale:'de-DE',timezoneId:'Europe/Berlin',
   hasTouch:true,isMobile:true,reducedMotion:'reduce',serviceWorkers:'block'})
 let html=prior
 await ctx.route(/^https?:/,route=>{
   const url=new URL(route.request().url())
   if(route.request().method()==='GET'&&url.href.startsWith(home)){
     const name=url.pathname.slice('/questlog/'.length)
     if(!name)return route.fulfill({contentType:'text/html; charset=utf-8',body:html})
     if(/^[\w.-]+\.(webp|png|webmanifest)$/.test(name)&&fs.existsSync('docs/'+name))
       return route.fulfill({path:'docs/'+name})
   }
   errors.push('unexpected request '+url.pathname)
   return route.abort()
 })
 const p=await ctx.newPage()
 p.setDefaultTimeout(7500)
 p.on('pageerror',err=>errors.push(err.message))
 await p.clock.setFixedTime(new Date('2027-01-05T14:00:00Z'))
 await p.goto(home)
 const priorState=await p.evaluate(n=>{
   s.name='Testfigur'
   s.money=6000.875
   s.build=s.build.map((_,i)=>Math.floor(n/6)+(i<n%6?1:0))
   s.skills=[2,2,1,1,0]
   s.owned.push(1,7,13);s.worn=[1,7,13];s.forge[1]=2;s.forge[7]=3
   s.extra.push(['q1234','Beispielaufgabe','Test','star',2,30])
   // The old build allowed the armor, crown and runes to occupy the desk.
   s.realm.secrets=[0,2,4]
   s.realm.room=[1,0,1,0,0,n===17?8:n===26?9:7]
   s.days[date(-3)]={...emptyDay(),done:{sport:60},gold:{sport:30}}
   s.xp=60
   for(const id of ['read','am','market','suppAM'])toggle(id)
   claim()
   save()
   return JSON.parse(localStorage.getItem(key))
 },count)
 html=current
 await p.reload()
 await p.waitForSelector('body[data-view=lake] .lake canvas[data-painted=yes]')
 const state=()=>p.evaluate(()=>JSON.parse(localStorage.getItem(key)))
 const expected=structuredClone(priorState)
 // The pre-series default was a 25-minute label. All balances and progress
 // must remain identical through the change to 20-minute stages.
 const study=expected.plan?.tasks.find(t=>t[0]==='study')
 if(study?.[2]==='25 Minuten')study[2]='20 Minuten'
 assert.deepEqual(await state(),expected)
 assert(await p.evaluate(()=>available(5,8)&&available(5,9)&&available(5,7)&&
   !ownedGrade(18)&&!ownedGrade(19)&&!roomArt(currentRoom(),true).includes('class="alcove"')))
 assert(await p.evaluate(()=>!warning&&!link&&!canSync&&typeof fixture==='undefined'&&typeof backup==='function'&&s.name==='Testfigur'&&today().claimed&&tasks().length===9))
 // Three open quests plus the next stages of the two completed series.
 assert.equal(await p.locator('.daydesk .row:not(.nextStep)').count(),3)
 assert.deepEqual((await p.locator('.daydesk .nextStep').evaluateAll(rows=>rows.map(r=>r.dataset.series))).sort(),['market','read'])
 const readBefore=await p.evaluate(()=>[s.money,s.xp])
 await p.evaluate(()=>claim())
 assert.deepEqual(await p.evaluate(()=>[s.money,s.xp]),readBefore)
 const cost=await p.evaluate(()=>Math.min(...s.build.map((n,i)=>n===6?Infinity:costs(i))))
 await p.locator('.goalRoute').tap()
 await p.locator('#modal .primary').tap()
 await p.evaluate(()=>modal.close())
 assert(await p.evaluate(([n,gold])=>sum(s.build)===n&&s.money===gold,[count+1,priorState.money-cost]))
 assert.equal(await p.locator('.lakeList').getByText('Drachenpost',{exact:true}).count(),count>=26?1:0)
 await p.locator('.daydesk .linkLake').tap()
 await p.locator('.picker button').first().tap()
 assert(await p.evaluate(()=>view===date(-3)&&done('sport')))
 await p.locator('nav button').first().tap()
 assert(await p.evaluate(()=>tab===0&&view===day&&done('read')))
 await p.locator('.lakeList .lakeRow').first().tap()
 await p.frameLocator('#coast').locator('h1').first().waitFor()
 assert.equal(await p.evaluate(()=>storm.read().open),count===35)
 await p.evaluate(()=>leaveCoast())
 const after=await state()
 await p.reload()
 await p.waitForSelector('body[data-view=lake] .lake canvas[data-painted=yes]')
 assert.deepEqual(await state(),after)
 assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth&&!warning))
 await ctx.close()
 console.log(width+'×'+height+' · '+count+' → '+(count+1)+' · save, subpath, goal, chest, journal, chapter and reload OK')
}
;(async()=>{
 const b=process.env.WEBKIT?await webkit.launch({executablePath:webkit.executablePath()}):await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox']})
 try{
  for(const sample of [[390,844,17],[820,1180,26],[1180,820,35]])await rehearsal(b,...sample)
  assert.deepEqual(errors,[])
 }finally{await b.close()}
})().catch(err=>{console.error(err.stack.slice(0,800),errors);process.exitCode=1})
