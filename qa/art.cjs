// Generate a local inspection atlas. The game and every sprite are loaded from disk.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const out=process.argv[2]||'test/output'
fs.mkdirSync(out,{recursive:true})
const assets=fs.readdirSync('docs').filter(f=>/\.(webp|png)$/.test(f)).sort((a,b)=>a.localeCompare(b,'en',{numeric:true}))
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox']})
 const p=await b.newPage({viewport:{width:1250,height:850},reducedMotion:'reduce'})
 const issues=[]
 p.on('pageerror',e=>issues.push(e.message))
 try{
 await p.route(/^https?:/,r=>{
  const u=new URL(r.request().url()),name=u.pathname.slice(1)||'index.html'
  return u.origin==='https://local.github.io'&&(assets.includes(name)||name==='index.html')?r.fulfill({path:path.resolve('docs',name)}):r.abort()
 })
 await p.goto('https://local.github.io/')
 await p.waitForSelector('canvas[data-painted=yes]')
 const sizes=await p.evaluate(async names=>{
  const box=document.createElement('div')
  box.id='sheet'
  box.style='display:grid;grid-template-columns:repeat(10,125px);position:absolute;inset:0 auto auto 0;background:#121324;z-index:5000'
  document.body.append(box)
  return Promise.all(names.map(async name=>{
   const fig=document.createElement('div'),img=new Image()
   fig.style='text-align:center;font:12px/20px monospace'
   img.style='display:block;width:122px;height:99px;object-fit:contain'
   box.append(fig);fig.append(img,name.split('.')[0])
   img.src=name;await img.decode()
   return [name,img.naturalWidth,img.naturalHeight]
  }))
 },assets)
 for(let n=0;n<sizes.length;n+=100){
  await p.evaluate(n=>[...document.querySelector('#sheet').children].forEach((el,i)=>el.hidden=i<n||i>=n+100),n)
  await p.locator('#sheet').screenshot({path:out+'/assets'+n+'.jpg',quality:94})
 }
 const pixels=await p.evaluate(async()=>{
  const sheet=document.getElementById('sheet')
  sheet.replaceChildren();sheet.style.gridTemplateColumns='repeat(7,178px)'
  const plates=await lakeImages([0,1,2,3,4,5,6,0,0,3]),ctx=surface(W,H),result=[]
  for(let i=0;i<11;i++){
   let prev
   const [x,y]=focuses[i]
   const side=[250,550,480,555,340,175,225,222,266,267,254][i]
   for(let j=0;j<=6;j++){
    const levels=Array(11).fill(0);levels[i]=j;terrain(plates,levels,ctx)
    const left=Math.min(W-side,Math.max(0,x-side/2)),top=Math.min(H-side,Math.max(0,y-side/2))
    const sample=surface(side,side)
    sample.drawImage(ctx.canvas,-left,-top)
    sample.canvas.style='width:178px;height:148px;object-fit:contain'
    sheet.append(sample.canvas)
    const values=sample.getImageData(0,0,side,side).data
    if(!prev)result.push([])
    else{
     let changed=0
     for(let k=0;k<values.length;k+=4)
      if(Math.abs(values[k]-prev[k])+Math.abs(values[k+1]-prev[k+1])+Math.abs(values[k+2]-prev[k+2])>30)changed++
     result[i].push(changed)
    }
    prev=values
   }
  }
  ctx.canvas.width=1
  return result
 })
 console.log('images',sizes.length,'pixels',pixels)
 await p.locator('#sheet').screenshot({path:out+'/detail.jpg',quality:94})
 await p.evaluate(async()=>{
  const sheet=document.getElementById('sheet')
  sheet.replaceChildren();sheet.style.gridTemplateColumns='repeat(9,136px)'
  const ctx=surface(W,H),plates={}
  for(let i=0;i<5;i++)for(let slot=0;slot<3;slot++)for(let j=1;j<=3;j++){
   const set=[0,5,10],ranks=[1,1,1]
   set[slot]+=i;ranks[slot]=j
   for(const k of heroSources(set,ranks))plates[k]=await loadPlate(k)
   terrain(await lakeImages([]),Array(11).fill(0),ctx);paintSitter(ctx,plates,set,ranks)
   const part=surface(328,328)
   part.drawImage(ctx.canvas,714,548,237,237,0,0,328,328)
   part.canvas.style.width='136px'
   sheet.append(part.canvas)
  }
  ctx.canvas.width=1
 })
 await p.locator('#sheet').screenshot({path:out+'/gear.jpg',quality:94})
 await p.evaluate(()=>{
  const sheet=document.getElementById('sheet')
  sheet.replaceChildren();sheet.style.gridTemplateColumns='repeat(5,249px)'
  for(let period=0;period<2;period++)for(let pet=1;pet<=5;pet++)for(let rug=0;rug<5;rug++){
    const cell=document.createElement('div')
    cell.className='night journey'
    cell.innerHTML=roomArt([rug%5,(pet-1)%5,(rug+pet)%6,rug,pet,(rug+pet+period*5)%10],!!period,false)
    sheet.append(cell)
  }
 })
 await p.evaluate(async names=>Promise.all(names.map(n=>{const img=new Image();img.src=n;return img.decode()})),assets.filter(n=>/^realm-/.test(n)))
 await p.locator('#sheet').screenshot({path:out+'/rooms.jpg',quality:92})
 fs.writeFileSync(out+'/art.json',JSON.stringify({sizes,pixels,issues},null,1))
 assert.deepEqual(issues,[]);assert.ok(pixels.flat().every(Boolean))
 }finally{await b.close()}
})().catch(err=>{console.error(err.stack.slice(0,420));process.exitCode=1})
