'use strict'
// A common scene renderer for the live views and their still frames in the book.
const DragonPost=(()=>{
 const sources=[['steg','lauf'],['isle','lauf'],['kamin']]
 const tau=2*Math.PI
 const mod=(a,n)=>((a%n)+n)%n
 const mix=(a,b,t)=>a+(b-a)*t
 const glow=(ctx,x,y,r,color,strength)=>{
   const g=ctx.createRadialGradient(x,y,0,x,y,r)
   g.addColorStop(0,color)
   g.addColorStop(1,'rgba(250,108,20,0)')
   ctx.save()
   ctx.globalAlpha=strength
   ctx.globalCompositeOperation='screen'
   ctx.fillStyle=g
   ctx.fillRect(x-r,y-r,r*2,r*2)
   ctx.restore()
 }
 function pier(c,t,assets){
   // Step through the eight walking poses from the forest cabin.
   const beat=mod(t+.84,7.2),dir=beat<3.6?1:-1
   const walk=beat%3.6,travel=Math.min(1,walk/2.5)
   const frame=walk>=2.5?4:Math.floor(walk*9.6)%8
   const path=dir===1?travel:1-travel
   const x=1177+238*path,y=646+32*path
   c.save()
   c.translate(x,y)
   c.scale(dir,1)
   const shadow=c.createRadialGradient(0,0,0,0,0,110)
   shadow.addColorStop(0,'rgba(45,12,25,.75)')
   shadow.addColorStop(1,'rgba(50,13,16,0)')
   c.save()
   c.scale(1,.22)
   c.fillStyle=shadow;c.fillRect(-110,-110,220,220)
   c.restore()
   c.drawImage(assets.lauf,(frame%4)*272,Math.floor(frame/4)*272,272,272,-100,-160,200,200)
   c.restore()
   glow(c,1626,510,147,'#ffc056',.23+.065*Math.sin(t*5)+.03*Math.sin(t*9))
   glow(c,1346,461,57,'#ffb545',.19+.075*Math.cos(t*7))
 }
 // Flight poses in side view. Each wing has a shoulder, a wrist and three flexible spars.
 function glider(c,t,assets){
   // A tucked landing pose from the original sprite sheet, with animated wings.
   // The front and rear wings fold on different planes through the downstroke.
   const wing=(back)=>{
     const cycle=mod(t,3.8)
     const phase=tau*Math.min(cycle,1.95)/.65
     const glide=Math.max(0,Math.min(1,(cycle-1.95)/.35,(3.8-cycle)/.35))
     const swing=(1-Math.cos(phase))*2+glide*1.12
     const poses=[
       [-14,-43, -73,-59, -70,-36, -56,-13, -32,-2],
       [-23,-29, -85,-34, -74,-13, -59,-2, -34,4],
       [-23,-16, -80,-1, -65,9, -49,14, -29,12],
       [-17,-4, -67,34, -50,34, -33,27, -16,19],
       [-10,7, -47,58, -31,53, -18,42, -8,28]
     ]
     const j=Math.min(3,Math.floor(swing))
     const pt=poses[j].map((x,i)=>mix(x,poses[j+1][i],swing-j)+(i%2===0?Math.sin(phase)*4:0))
     const [wristX,wristY]=pt,rootX=2,rootY=-1
     const w=pt.slice(0,2),root=[rootX,rootY],tip=pt.slice(2,4)
     const a=pt.slice(4,6),b=pt.slice(6,8),d=pt.slice(8,10)
     const line=(width,color,p,q,mid=0)=>{
       c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(...p)
       c.quadraticCurveTo((p[0]+q[0])*.5,(p[1]+q[1])*.5+mid,...q)
       c.stroke()
     }
     function cloth(p,q,shade){
       c.beginPath()
       c.moveTo(...w)
       c.quadraticCurveTo((w[0]+p[0])*.5,(w[1]+p[1])*.5-5,...p)
       c.quadraticCurveTo((p[0]+q[0])*.5+6,(p[1]+q[1])*.5-11,...q)
       c.quadraticCurveTo((w[0]+q[0])*.5,(w[1]+q[1])*.5-5,...w)
       c.closePath()
       let g=c.createRadialGradient(...w,0,...w,Math.max(14,Math.hypot(w[0]-p[0],w[1]-p[1])))
       g.addColorStop(0,'#361429');g.addColorStop(.24,'#7c142c');g.addColorStop(.64,shade);g.addColorStop(1,'#ea8336')
       c.lineWidth=2.8;c.strokeStyle='#190d21';c.stroke();c.fillStyle=g;c.fill()
     }
     c.save();if(back){c.translate(3,-5);c.rotate(.48-.26*swing);c.scale(.65,.94)}
     const points=[tip,a,b,d,root]
     for(let j=0;j<4;j++)cloth(points[j],points[j+1],back?'#b32c25':['#e02c22','#d82923','#d82920','#a21c25'][j])
     for(const p of [a,b,d]){
       const count=4
       for(let n=1;n<=count;n++){
         const end=[p[0]+n*1.1,p[1]-n*.9]
         line(.8,'#64132a52',w,end,-4)
       }
       line(2.8,'#2c0d29',w,p,-5)
       line(1.05,'#b6472f',[w[0],w[1]-.65],p,-5)
     }
     for(const p of [root,tip]){
       line(5.3,'#201126',p,w,-5)
       line(3.1,'#603547',p,w,-5.7)
       line(1.65,'#ea9740',[p[0],p[1]-1.3],[w[0],w[1]-1.3],-5.7)
     }
     line(3,'#29132a',w,[wristX-2,wristY-6])
     line(1.9,'#ffcd71',w,[wristX-2,wristY-6])
     c.restore()
   }
   c.lineCap=c.lineJoin='round'
   c.rotate(.23+.04*Math.sin(t*4))
   wing(true)
   c.save()
   c.scale(.62,.62)
   c.translate(-162,-151)
   c.beginPath()
   // Only the torso and coiled tail are behind the moving wing.
   for(const [x,y] of [[0,0],[72,0],[72,111],[47,128],[110,142],[152,144],[185,128],[186,110],[181,101],[180,85],[160,73],[150,62],[146,0],[272,0],[272,272],[0,272]])c.lineTo(x,y)
   c.closePath();c.clip()
   c.drawImage(assets.lauf,816,0,272,272,0,0,272,272)
   c.restore()
   wing(false)
 }
 function sea(c,t,assets){
   const x=601+83*Math.sin(t*.86),y=486+25*Math.sin(t*2.15)-5*Math.cos(t*9.65)
   c.save()
   c.translate(x,y)
   c.scale(.93,.93)
   glider(c,t,assets)
   c.restore()
   for(let j=0;j<20;j++){
     const px=447+mod(j*113-t*47,294)
     const py=537+Math.sin(j*23)*69
     if(Math.abs(x-px)<93&&Math.abs(y-py)<75)continue
     c.fillStyle='rgba(185,252,255,'+(.35+.3*Math.sin(t*3+j))+')'
     c.fillRect(Math.floor(px),Math.floor(py),j%4*3+2,2)
   }
   glow(c,221,505,55,'#ffb648',.2+.06*Math.sin(t*4))
 }
 function evening(c,t){
   glow(c,962,489,162,'#ff9b27',.27+.055*Math.sin(t*5.2)+.052*Math.sin(t*8.6))
   glow(c,1236,428,65,'#ffb14d',.29+.05*Math.sin(t*4))
   for(let j=0;j<14;j++){
     const a=mod(t*(.37+(j%4)*.08)+j*.377,1)
     const x=961+(j%7-3)*13+Math.sin(t*2.6+j*15)*8
     c.fillStyle='rgba(255,215,91,'+(1-a)+')'
     c.fillRect(Math.round(x),Math.round(514-a*94),3,5)
   }
 }
 function paint(ctx,images,index,t){
   const rect=[[714,367,1060,434],[0,255,1140,466],[289,128,1396,571]][index]
   const [x,y,w,h]=rect
   ctx.save()
   ctx.scale(ctx.canvas.width/w,ctx.canvas.height/h)
   ctx.translate(-x,-y)
   ctx.drawImage(images[sources[index][0]],0,0)
   const draw=[pier,sea,evening][index]
   draw(ctx,t,images)
   ctx.restore()
 }
 return {sources,paint}
})()
if(typeof module!=='undefined')module.exports=DragonPost


// Keep the still frame visible while the scene loads. Stop drawing on close or tab change.
const postImages=new Map()
function loadPostAsset(name) {
 if(name==="steg")return Promise.resolve(outfitSrc(name)).then(src=>{const img=new Image();img.src=src;return img.decode().then(()=>img)})
 if(!postImages.has(name))postImages.set(name,new Promise((resolve,reject)=>{
    const image=new Image()
    image.onload=()=>resolve(image)
    image.onerror=()=>{postImages.delete(name);reject(Error(name))}
    image.src=asset(name)
 }))
 return postImages.get(name)
}
async function playPost(which,dialogElement){
 const canvas=dialogElement.querySelector('.postscene canvas')
 if(!canvas?.getContext||typeof requestAnimationFrame!=='function')return
 const reduce=window.matchMedia('(prefers-reduced-motion: reduce)')
 if(reduce.matches)return
 const active=()=>canvas.isConnected && dialogElement.open && !reduce.matches
 const names=DragonPost.sources[which]
 let images
 try{
    images=Object.fromEntries(await Promise.all(names.map(async name=>[name,await loadPostAsset(name)])))
 }catch{return}
 if(!active())return
 const ctx=canvas.getContext('2d',{alpha:false})
 if(!ctx)return
 let last=-100,start
 function tick(now){
   if(!active()){canvas.hidden=true;return}
   if(start===undefined)start=now
   if(now-last>48){
      last=now
      DragonPost.paint(ctx,images,which,(now-start)/1000+.02)
      canvas.hidden=false
   }
   requestAnimationFrame(tick)
 }
 requestAnimationFrame(tick)
}
