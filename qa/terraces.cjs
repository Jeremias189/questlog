// Exercise all upgrades using the actual hit targets, with no external network or saves.
const {chromium,webkit}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const host='https://isolated.github.io/questlog/'
const out=process.argv[2]||'test/output/lake'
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
 const ready=()=>p.waitForSelector('#hero .campView canvas[data-painted=yes]')
 const view=()=>p.waitForFunction(()=>document.querySelectorAll('dialog[open] .detailCrop canvas[data-painted=yes]').length===2)
 const close=()=>p.locator('#modal [aria-label="Schließen"]').tap()
 await ready()
 assert(await p.evaluate(()=>!canSync&&!link&&!warning))
 await p.locator('#hero .campDock').tap()
 await p.waitForSelector('.pic-steg')
 await p.evaluate(()=>go(0))
 await p.locator('#hero .campDoor').tap()
 await p.waitForSelector('.room')
 await p.evaluate(()=>{go(0);s.money=1000000;save();render()})
 await p.locator('.mineSign').tap()
 await ready()
 const spots=p.locator('#hero .campView button')
 assert.equal(await spots.count(),12)
 const state=()=>p.evaluate(()=>[s.money,...s.build,...s.skills])
 const loops=width===390?6:1
 for(let level=0;level<loops;level++){
   for(let i=0;i<11;i++){
     const before=await state()
     const price=await p.evaluate(i=>i<6?costs(i):costs(i-6,1),i)
     await spots.nth(i).tap()
     await view()
     assert(await p.evaluate(i=>modal.querySelector('h3').textContent===(i<6?buildings[i]:talents[i-6])[0],i))
     const toggle=p.locator('#modal .compare button')
     const title=p.locator('#modal .stageName')
     const caption=await title.innerText()
     await toggle.last().tap()
     assert.notEqual(await title.innerText(),caption)
     if(i===9&&level===2){
       assert.match(await title.innerText(),/Nachtblaues Fernrohr/)
       await p.screenshot({path:out+'/telescope.jpg',quality:94})
     }
     await toggle.first().tap()
     assert.equal(await title.innerText(),caption)
     assert.deepEqual(await state(),before)
     await p.locator('#modal .primary').tap()
     if(await p.evaluate(()=>modal.open))await close()
     await ready()
     before[0]-=price;before[i+1]++
     assert.deepEqual(await state(),before)
   }
   if(level===2||level===5)await p.locator('#hero .canvasFrame').screenshot({path:out+'/stage'+(level+1)+'.png'})
 }
 await p.locator('.expandLake').tap()
 await p.waitForSelector('dialog[open] .campView canvas[data-painted=yes]')
 await p.locator('dialog[open] .campView button').nth(9).tap()
 await view()
 assert.equal(await p.locator('#modal .primary').count(),loops===6?0:1)
 await close()
 const last=await state()
 await p.reload()
 await ready()
 assert.deepEqual(await state(),last)
 assert.deepEqual(errors,[])
 await ctx.close()
 console.log(width+'×'+height+' · '+loops*11+' upgrade taps, comparisons, exact prices, panorama and reload OK')
}
;(async()=>{
 const b=process.env.WEBKIT?await webkit.launch({executablePath:webkit.executablePath()}):await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox']})
 try{for(const dims of [[390,844],[820,1180],[1180,820]])await run(b,...dims)}finally{await b.close()}
})().catch(err=>{console.error(err.stack.slice(0,800));process.exitCode=1})
