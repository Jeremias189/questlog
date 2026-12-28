// Alternate builds and isolate the HTTP cache. Local fixture timings, not a network benchmark.
const {chromium}=require('playwright')
const fs=require('node:fs'),path=require('node:path')
const [before='test/output/before/docs',output='test/output/load.json']=process.argv.slice(2)
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox']})
 const rows=[]
 try{
 for(let i=0;i<11;i++)for(const base of i%2?[true,false]:[false,true]){
   const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'de-DE',timezoneId:'Europe/Berlin',reducedMotion:'reduce'})
   const dir=path.resolve(base?before:'docs')
   let bytes=0,files=0
   await p.route(/^https?:/,r=>{
     const u=new URL(r.request().url()),f=path.resolve(dir,u.pathname.slice(1)||'index.html')
     if(u.origin!=='https://isolated.github.io'||!f.startsWith(dir+'/')||!fs.existsSync(f))throw Error('Missing fixture')
     bytes+=fs.statSync(f).size;files++
     return r.fulfill({path:f})
   })
   await p.addInitScript(()=>{
     const observer=new MutationObserver(()=>{
       if(document.querySelector('canvas[data-painted=yes]')){
        window.firstScene=performance.now();observer.disconnect()
       }
     })
     observer.observe(document,{subtree:true,attributes:true,attributeFilter:['data-painted']})
   })
   await p.goto('https://isolated.github.io/')
   await p.waitForFunction(()=>window.firstScene>0)
   const scene=await p.evaluate(()=>window.firstScene)
   if(i)rows.push({base,scene,bytes,files})
   await p.context().close()
 }
 fs.writeFileSync(output,JSON.stringify(rows,null,1))
 for(const base of [true,false]){
   const data=rows.filter(v=>v.base===base).sort((a,b)=>a.scene-b.scene)
   console.log(base?'base':'current',data[0].bytes,data[0].files,'median ms',Math.round((data[4].scene+data[5].scene)/2))
 }
 }finally{await b.close()}
})().catch(err=>{console.error(err.stack.slice(0,200));process.exitCode=1})
