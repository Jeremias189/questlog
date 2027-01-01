// The dock, arena cards, challenge dialog and fight all use the saved outfit.
// Work in a small registered patch of the original painting at native resolution.
function travelerScene(id){
 return '<canvas class="travelerScene" data-voyage="'+id+'" width="1774" height="887" aria-hidden="true"></canvas>'
}
const backdrops=['steg','b1','b2','b3','b4']
function travelingGear(set,ranks,battle){
 const ids=new Set([0,battle?'paths':'water'])
 const [,h,w]=set
 if(set[0]===18)ids.add('myth')
 includeHat(ids,h,ranks[1])
 if(battle){
   ids.add('wind')
   if(w!==10)ids.add('arms')
 }else{
   ids.add(ranks[0]>1?'mantle':'wind')
   if(w!==10&&ranks[2]===1)ids.add(handSources[w-10])
 }
 if(ranks[2]>1&&(w===10||!battle))ids.add('carry')
 return ids
}
function originalPart(c,picture,path){
 c.save();c.clip(new Path2D(path));c.drawImage(picture,0,0);c.restore()
}
function standOnDock(c,base,plates,set,ranks){
 const [cloak,h,w]=set
 c.drawImage(base,0,0)
 paint(c,plates.water,'M96 167L115 151L116 85L161 44L261 47L288 114L271 177L265 219L253 257L185 327L116 328L43 302L45 217L92 211Z',8)
 // Keep only the original boots and sword-free right sleeve. The old
 // scabbard crosses the tunic, so rebuild the cloth behind it first.
 c.fillStyle='#161229'
 c.fill(new Path2D('M144 258L216 204L242 246L236 302L190 296L180 322L149 322Z'))
 originalPart(c,base,'M145 345L146 316L172 315L184 307L196 290L204 279L237 278L241 299L238 306L244 318L266 325L266 348Z')
 if(cloak===18)titan(c,plates,ranks[0],[118,146,164,173])
 else{
   originalPart(c,base,'M215 198L241 177L266 200L279 256L264 272L251 273L250 287L239 301L202 300L202 282L214 268L232 269L234 256L222 235Z')
   // Fold the collar into the back of the cloak beneath the pack straps.
   const collar=c.createLinearGradient(170,165,184,208)
   collar.addColorStop(0,'#1c1027')
   collar.addColorStop(.46,goods[cloak][2])
   collar.addColorStop(.59,goods[cloak][3])
   collar.addColorStop(.68,goods[cloak][2])
   collar.addColorStop(1,'#241124')
   c.fillStyle=collar
   c.fill(new Path2D('M144 206Q143 173 177 147L219 147L246 176L220 225L174 241Z'))
   c.save();c.lineCap='round'
   const straps=new Path2D('M149 212Q147 184 163 174M188 213Q198 185 231 170')
   for(const [color,width] of [['#180d1d',10],['#612429',6],['#b96130',2]]){
     c.strokeStyle=color;c.lineWidth=width;c.stroke(straps)
   }
   c.restore()
   if(ranks[0]===1){
     c.save();c.translate(244,161);c.rotate(-.27)
     windMantle(c,plates.wind,cloak,0,[-190,-3,197,135])
     c.restore()
   }else mantle(c,plates,cloak,ranks[0],[52,156,202,166])
 }
 c.save();c.translate(85,7);c.scale(1.15,1.15)
 paintHead(c,plates,cloak,h-5,ranks[1],true)
 c.restore()
 c.save();c.translate(86,15);c.scale(1.2,1.2)
 paintLoad(c,plates,w-10,ranks[2],cloak!==18)
 c.restore()
}
const windEdges=[6,363,714,1066,1416,1774]
function windMantle(c,atlas,cloak,row,box){
 const left=windEdges[cloak]
 wornPart(c,atlas,[left,[32,310,594][row],windEdges[cloak+1]-left,[251,260,271][row]],box,3,null,[1774,887])
}
const armEdges=[84,448,935,1335,1774]
const gripX=[174,603,1056,1496]
const battleBodies=[
 // The first and third poses align. The rest are just a few pixels apart.
 [0,0],[ -8,7],[0,0],[-4,3]
]
function drawDuelist(c,base,plates,set,ranks,index){
 const [cloak,h,w]=set,[robeRank,hatRank,armRank]=ranks
 const [dx,dy]=battleBodies[index]
 const clean=surface(470,377)
 clean.drawImage(plates.paths,index%2*470,Math.floor(index/2)*377,470,377,0,0,470,377)
 c.drawImage(base,0,0)
 // Keep the landscape and the original footing on each side of the repair.
 paint(c,clean.canvas,'M10 123L144 113L158 58L218 27L298 40L311 138L425 94L449 153L323 230L278 238L213 232L146 261L22 249Z',13)
 if(index>=2)paint(c,clean.canvas,'M15 303L460 301L463 405L12 399Z',20)
 clean.canvas.width=1
 const pose=surface(470,377)
 pose.translate(dx,dy)
 // Restore the weight-bearing legs and sword arm from the original action pose.
 pose.save()
 pose.clip(new Path2D('M144 280L175 207L204 134L245 125L268 144L272 161L297 197L288 211L289 241L322 279L269 282L234 225L192 238L179 278Z'))
 pose.drawImage(base,-dx,-dy)
 pose.restore()
 if(cloak===18)titan(pose,plates,robeRank,[159,107,132,142])
 else{
   pose.fillStyle=['#6c1328','#0a4834','#16376a','#471770','#894219'][cloak]
   pose.fill(new Path2D('M173 162L194 109L248 108L264 144L219 178Z'))
   if(cloak){
     const lining=surface(74,49)
     lining.drawImage(base,194+dx,191+dy,74,49,0,0,74,49)
     hoodDye(lining,cloak)
     pose.save();pose.clip(new Path2D('M202 228L211 190L256 195L259 217L245 240L214 241Z'))
     pose.drawImage(lining.canvas,194,191);pose.restore()
     lining.canvas.width=1
   }
   windMantle(pose,plates.wind,cloak,robeRank-1,[22,116,249,139])
 }
 pose.save();pose.translate(128,-5);pose.scale(.93,.93)
 paintHead(pose,plates,cloak,h-5,hatRank,true)
 pose.restore()
 pose.save();pose.translate(133,5);pose.scale(.94,.89);pose.transform(1,.08,-.08,1,13,-8)
 paintLoad(pose,plates,0,w===10?armRank:1,cloak!==18)
 pose.restore()
 if(w===10){
   pose.save()
   pose.clip(new Path2D('M248 214L266 202L291 192L286 166L305 157L425 99L425 138L324 199L327 214L316 221L301 209L256 230Z'))
   pose.drawImage(base,-dx,-dy);pose.restore()
 }else{
   const kind=w-11,top=(armRank-1)*287
   const x=armEdges[kind],width=armEdges[kind+1]-x
   const length=kind===2?.52:.47
   wornPart(pose,plates.arms,[x,top,width,286],
     [284-(gripX[kind]-x)*length,199-[204,208,211][armRank-1]*length,width*length,286*length],2,null,[1774,887])
 }
 pose.save()
 if(cloak===18)pose.clip(new Path2D('M255 161L278 162L318 201L286 229L261 196Z'))
 pose.clip(new Path2D('M243 145Q262 125 270 162L296 193L293 205L282 211L265 191L246 176Z'))
 pose.drawImage(base,-dx,-dy);pose.restore()
 if(index>=2){
   c.save();c.translate(0,index===2?566:571);c.scale(1,-1)
   c.globalAlpha=.31;c.globalCompositeOperation='multiply';c.drawImage(pose.canvas,0,0);c.restore()
 }
 c.drawImage(pose.canvas,0,0);pose.canvas.width=1
}
function travelPatch(id,photo,plates,set,ranks){
 const [x,y,w,h]=id?[140,420,470,377]:[342,245,330,375]
 const base=surface(w,h),out=surface(w,h)
 base.drawImage(photo,x,y,w,h,0,0,w,h)
 if(id)drawDuelist(out,base.canvas,plates,set,ranks,id-1)
 else standOnDock(out,base.canvas,plates,set,ranks)
 base.canvas.width=1
 return {x,y,picture:out.canvas}
}
const travelCache=new Map()
function paintTravel(){
 for(const target of document.querySelectorAll('canvas[data-voyage]:not([data-painted])')){
   target.dataset.painted='loading'
   const id=Number(target.dataset.voyage),{set,ranks}=heroLook()
   const key=set.join('-')+':'+ranks.join('-')
   const draw=({photo,patch})=>{
     if(!target.isConnected)return
     const c=target.getContext('2d')
     c.drawImage(photo,0,0)
     c.drawImage(patch.picture,patch.x,patch.y)
     target.dataset.painted='yes'
   }
   const cached=travelCache.get(id)
   if(cached?.key===key){draw(cached);continue}
   const ids=travelingGear(set,ranks,id!==0),plates={}
   const source='realm-'+backdrops[id]
   ids.add(source)
   Promise.all([...ids].map(async name=>{plates[name]=await loadPlate(name)})).then(()=>{
     if(!target.isConnected)return
     const photo=plates[source],frame={key,photo,patch:travelPatch(id,photo,plates,set,ranks)}
     travelCache.set(id,frame);draw(frame)
   }).catch(err=>{
     if(!target.isConnected)return
     console.error(err);target.remove();toast('Szene konnte nicht geladen werden.')
   })
 }
}
