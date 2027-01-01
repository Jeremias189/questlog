// Match each new pose to the existing rear-view wardrobe. Only repaint a small
// portion of the scene, using water or sky from the same phase behind the hood.
function offshorePatch(photo,set,ranks,plates,battle){
 const [x,y,w,h]=battle?[220,370,485,360]:[680,430,335,270]
 const base=surface(w,h),out=surface(w,h)
 base.drawImage(photo,0,0,photo.naturalWidth,photo.naturalHeight,-x,-y,1962,802)
 const [cloak,hat,weapon]=set
 const [robe,head,load]=ranks
 out.drawImage(base.canvas,0,0)
 // Extend neighbouring scenery into the narrow slivers uncovered when
 // changing silhouettes. Each pass reads only the previous ring of pixels.
 const clear=path=>{
   const stencil=surface(w,h)
   stencil.fill(new Path2D(path))
   const mask=stencil.getImageData(0,0,w,h).data
   stencil.canvas.width=1
   const frame=out.getImageData(0,0,w,h),data=frame.data
   const offsets=[-4,4,-w*4,w*4]
   let edge=[]
   for(let i=3;i<mask.length;i+=4)if(mask[i]){
     mask[i]=1;edge.push(i)
   }
   for(let depth=1;edge.length>0&&depth<80;depth++){
     const next=[]
     for(const i of edge){
       let r=0,g=0,b=0,n=0
       for(const off of offsets){
         const j=i+off
         if(!mask[j]||mask[j]>1&&mask[j]<=depth){
           r+=data[j-3];g+=data[j-2];b+=data[j-1];n++
         }
       }
       if(n){data[i-3]=r/n;data[i-2]=g/n;data[i-1]=b/n;mask[i]=depth+1}
       else next.push(i)
     }
     edge=next
   }
   out.putImageData(frame,0,0)
 }
 const headPath=battle?'M212 112L233 105L259 91L292 94L306 109L306 142L298 152L232 144L236 132L215 132Z':'M159 103L174 96L196 79L221 77L243 87L252 105L244 135L175 135L177 122L161 119Z'
 const cloth=battle?'M52 157L168 145L202 159L224 139L294 134L311 158L289 177L265 202L212 250L81 263L50 206Z':'M27 150L124 147L180 126L243 131L258 155L225 192L169 241L69 226L23 194Z'
 if(cloak&&cloak!==18){
   const dyed=surface(w,h);dyed.drawImage(base.canvas,0,0);hoodDye(dyed,cloak)
   originalPart(out,dyed.canvas,cloth)
   originalPart(out,dyed.canvas,headPath)
   dyed.canvas.width=1
 }
 if(hat!==5||head>1)clear(headPath)
 if(cloak===18){
   // The shorter breastplate exposes a large stretch of water. Sample whole
   // waves from the same scene instead of extending individual edge pixels.
   const coast=surface(w,h)
   if(battle){
     coast.drawImage(base.canvas,79,80,134,69,32,115,223,105)
     paint(out,coast.canvas,'M46 164L75 150L120 145L163 158L226 145L242 203L210 218L95 215L46 206Z',7)
     coast.drawImage(base.canvas,349,192,109,61,58,181,198,93)
     paint(out,coast.canvas,'M78 204L128 197L157 201L218 190L241 217L229 242L194 250L146 267L111 266L86 236Z',8)
   }else{
     coast.drawImage(base.canvas,14,30,192,103,10,135,192,104)
     paint(out,coast.canvas,'M27 166L71 146L128 147L180 129L187 227L130 241L98 235L72 229L60 209L28 201Z',6)
   }
   coast.canvas.width=1
   titan(out,plates,robe,battle?[204,129,121,125]:[145,119,122,123])
 }else if(robe>1){
   // Remove the old free edge while preserving the original log and boots.
   const coast=surface(w,h)
   if(battle){
     coast.drawImage(base.canvas,-8,57)
     paint(out,coast.canvas,'M46 154L98 140L197 150L206 141L206 193L100 201L54 205Z',9)
     clear('M99 235L156 232L144 261L119 261Z')
   }else{
     coast.drawImage(base.canvas,-12,71)
     paint(out,coast.canvas,'M23 154L75 136L171 138L155 178L75 187L33 198Z',9)
   }
   coast.canvas.width=1
   windMantle(out,plates.wind,cloak,robe-1,battle?[46,136,260,127]:[27,128,231,113])
 }
 if(hat!==5||head>1){
   out.save();out.translate(battle?194:134,battle?45:33);out.scale(.72,.72)
   paintHead(out,plates,cloak,hat-5,head,true)
   out.restore()
 }
 if(cloak===18||robe>1||load>1||(!battle&&weapon!==10)){
   out.save();out.translate(battle?173:130,battle?24:36)
   out.scale(battle ? .89 : .78,battle ? .88 : .73)
   paintLoad(out,plates,battle?0:weapon-10,battle&&weapon!==10?1:load,cloak!==18)
   out.restore()
 }
 if(battle&&weapon!==10){
   clear('M317 188L328 186L422 143L416 169L349 215L351 226L342 235L330 220Z')
   const sea=surface(w,h)
   sea.drawImage(base.canvas,-47,-30)
   paint(out,sea.canvas,'M345 177L422 138L427 167L354 209Z',9)
   sea.canvas.width=1
   const kind=weapon-11,left=armEdges[kind],width=armEdges[kind+1]-left
   const scale=kind===2 ? .41 : .36
   wornPart(out,plates.arms,[left,(load-1)*287,width,286],
     [321-(gripX[kind]-left)*scale,215-[204,208,211][load-1]*scale,width*scale,286*scale],2,null,[1774,887])
   originalPart(out,base.canvas,'M304 205L316 204L325 207L329 218L319 226L311 222Z')
 }
 base.canvas.width=1
 return {x,y,picture:out.canvas}
}
async function chapterArt(name,photo){
 const set=s.worn.slice(),ranks=set.map(grade),battle=name!=='camp',id=backdrops.indexOf(name.replace('realm-',''))
 // The unmodified traveller is already painted into the coastal backdrop.
 if(name==='camp'&&set[0]===0&&set[1]===5&&set[2]===10&&ranks.every(n=>n===1))return null
 const ids=id>=0?travelingGear(set,ranks,!!id):heroSources(set,ranks)
 if(id<0){
   if(ranks[0]>1)ids.add('wind')
   if(battle&&set[2]!==10)ids.add('arms')
 }
 const plates={}
 await Promise.all([...ids].map(async k=>{plates[k]=await loadPlate(k)}))
 const patch=id>=0?travelPatch(id,photo,plates,set,ranks):offshorePatch(photo,set,ranks,plates,battle)
 const buffer=surface(id>=0?1774:1962,id>=0?887:802)
 buffer.drawImage(photo,0,0,buffer.canvas.width,buffer.canvas.height)
 buffer.drawImage(patch.picture,patch.x,patch.y)
 patch.picture.width=1
 return new Promise(resolve=>buffer.canvas.toBlob(blob=>{
   buffer.canvas.width=1;resolve(blob)
 },'image/webp',.97))
}
