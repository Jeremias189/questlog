// Synthetic saves only. All requests are intercepted and served from docs.
const {chromium,webkit}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const host='https://isolated.github.io/questlog/'
const out=process.argv[2]||'test/output/sturmwacht'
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
 const snap=async (name,where=p)=>{
   await where.evaluate(async()=>{await Promise.all([...document.images].map(e=>e.decode()));await document.fonts.ready})
   await where.waitForFunction(()=>[...document.querySelectorAll('.atlas .artlayer')].every(e=>getComputedStyle(e).opacity==='1'))
   await p.screenshot({path:out+'/'+width+'-'+name+'.jpg',quality:94})
 }
 const fits=async(where,sel)=>assert(await where.evaluate(sel=>{
   const media=document.querySelector(sel),box=media.getBoundingClientRect()
   return document.documentElement.scrollWidth<=innerWidth+1&&box.left>=-1&&box.right<=innerWidth+1&&
     box.width>250&&box.height<=innerHeight+1&&Math.abs(box.height-box.width*802/1962)<1&&
     [...media.querySelectorAll('img')].every(i=>Math.abs(i.getBoundingClientRect().width-box.width)<1)
 },sel),width+' '+sel)
 await p.goto(host+'sturmwacht.html')
 for(const room of [false,true]){
   if(room)await p.locator('[href="#zimmer"]').tap()
   const count=room?3:4,last=room?2:1,view=room?'zimmer':'insel'
   await p.waitForFunction(count=>document.querySelectorAll('.places button').length===count,count)
   await snap(view)
   await fits(p,'.panorama')
   assert(await p.locator('.head small').innerText().then(x=>x.includes(room?'1.200':'1.230')))
   await p.locator('[data-all="0"]').tap()
   assert.equal(await p.locator('.panorama .artlayer').count(),0)
   for(let i=0;i<count;i++){
     await p.locator('.panorama .spot').nth(i).tap()
     assert.equal(await p.locator('.places button').nth(i).getAttribute('aria-pressed'),'true')
     for(let stage=1;stage<=last;stage++){
       await p.locator('[data-level="'+stage+'"]').tap()
       assert.equal(await p.locator('.panorama .artlayer').count(),i+1)
       assert.equal(await p.locator('[data-level="'+stage+'"]').getAttribute('aria-pressed'),'true')
     }
   }
   assert.equal(await p.locator('[data-all="'+last+'"]').getAttribute('aria-pressed'),'true')
   assert.equal(await p.evaluate(()=>localStorage.length+sessionStorage.length),0)
 }
 await p.goto(host)
 await p.waitForSelector('canvas[data-painted=yes]')
 assert(await p.evaluate(()=>!canSync&&!link&&!warning))
 await p.evaluate(()=>{s.build.fill(6);s.money=10000;s.coast.start=0;openCoast()})
 await p.frameLocator('#coast').locator('.campTabs').waitFor()
 const f=p.frames().find(x=>x.parentFrame()===p.mainFrame())
 // Delay the avatar deliberately. A cached upgrade must not float on black.
 if(width===390){
   await f.evaluate(async()=>{
     await dressed.get('camp').pending
     const original=api.art
     api.art=async(...args)=>{await new Promise(r=>window.finishDressing=r);return original(...args)}
     dressed.delete('camp')
     c.built.fill(1)
     render()
   })
   await f.waitForFunction(()=>window.finishDressing&&[...main.querySelectorAll('.artlayer')].every(img=>img.naturalWidth))
   assert(await f.evaluate(()=>[...main.querySelectorAll('.artlayer')].every(img=>getComputedStyle(img).opacity==='0')))
   await f.evaluate(()=>finishDressing())
   await f.waitForFunction(()=>[...main.querySelectorAll('.artlayer')].every(img=>getComputedStyle(img).opacity==='1'))
   await f.evaluate(()=>{c.built.fill(0);render()})
 }
 const actual=()=>p.evaluate(()=>JSON.stringify([s.money,s.coast,s.worn]))
 const before=await actual()
 const prices=await p.evaluate(()=>[islandPrices,towerPrices])
 assert.deepEqual(await f.evaluate(()=>[buildings.map(b=>b[4]),roomPrices]),prices)
 for(const room of [false,true]){
   if(room)await f.locator('[data-tab=zimmer]').tap()
   const view=room?'zimmer':'insel'
   // Cross-check each combination against the rendered game, including its clip paths.
   const checked=await f.evaluate(async room=>{
     const count=room?3:4,radix=room?3:2
     const original=room?furniture:c.built
     const describe=box=>Array.from(box.querySelectorAll('img.artlayer'),img=>[img.className,img.src,getComputedStyle(img).clipPath])
     const preview=document.createElement('div')
     preview.className='atlas'
     main.after(preview)
     for(let id=0;id<radix**count;id++){
       const levels=Array.from({length:count},(_,i)=>Math.floor(id/radix**i)%radix)
       if(room)furniture=levels;else c.built=levels
       render()
       showAtlas(preview,room,levels)
       const scene=main.querySelector('.media'),compare=preview.querySelector('.panorama')
       const parts=describe(scene)
       if(parts.length!==levels.filter(Boolean).length||parts.some(x=>x[2]==='none')||
          JSON.stringify(parts)!==JSON.stringify(describe(compare)))throw Error('Layers '+levels)
       for(let i=0;i<count;i++){
         preview.querySelectorAll('.places button')[i].click()
         const active=preview.querySelector('.versions [aria-pressed=true]')
         if(+active.dataset.level!==levels[i]||JSON.stringify(describe(active))!==JSON.stringify(parts))
           throw Error('Crop '+levels+' index '+i)
       }
     }
     preview.remove()
     if(room)furniture=original;else c.built=original
     render()
     return radix**count
   },room)
   assert.equal(checked,room?27:16)
   await fits(f,'main .media')
   await f.locator('main .spot').last().tap()
   await f.locator('main [data-do=atlas]').tap()
   assert.equal(await f.locator('dialog .places button').last().getAttribute('aria-pressed'),'true')
   await f.locator('dialog [data-all]').last().tap()
   await f.locator('dialog .places button').first().tap()
   await fits(f,'dialog .panorama')
   assert(await f.evaluate(()=>modal.scrollWidth<=modal.clientWidth+1))
   await snap(view+'-game',f)
   await f.locator('dialog [data-level]').first().tap()
   await f.locator('dialog button[data-do=close]').tap()
   assert.equal(await actual(),before,'Preview wrote to game')
   assert.equal(await f.locator('main .artlayer').count(),room?1:0)
 }
 assert.deepEqual(errors,[])
 console.log(width+'×'+height+': 16 islands, 27 rooms, touch, prices and preview isolation OK')
 await ctx.close()
}
;(async()=>{
 const b=process.env.WEBKIT?await webkit.launch({executablePath:webkit.executablePath()}):await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']})
 try{for(const dims of [[390,844],[844,390],[820,1180],[1180,820],[320,568],[568,320],[1440,900]])await run(b,...dims)}finally{await b.close()}
})().catch(err=>{console.error(err.stack.slice(0,1000));process.exitCode=1})
