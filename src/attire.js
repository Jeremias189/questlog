// The paintings are registered to the same rear view at (1200,320).
// Trace only the worn part of each painting. Keep the environment, pose and
// light from the destination. The shop illustrations face the other way.
const handSources=[0,6,3,5,4]
const wizardBrim='M50 119L68 100L69 69Q61 68 56 85Q41 81 53 64Q66 36 88 47L109 56L135 75L157 76L163 80Q163 90 140 100L97 118Q54 134 50 119Z'
const wizardHood='M58 120L151 91L152 102L149 111L154 119L145 133L127 141L111 145L84 144L70 139Z'
const plainHood='M49 93L65 78Q87 44 125 59L151 78L157 92L146 128L123 139L96 143L71 139L53 123L62 100Z'
// The helmet includes the nape. No hood or faceplate underneath, even at level one.
// Rows are iron, Viking and crown. Each has three independent rear views.
const helmets=[
 [[65,83,308,325],[394,4,392,402],[832,28,415,378]],
 [[26,436,371,355],[421,422,403,370],[828,417,424,375]],
 [[44,867,343,355],[437,800,360,422],[812,795,449,427]]
]
const fittingBoxes=[
 [[50,38,109,113],[16,8,144,143],[39,19,139,132]],
 [[36,32,134,119],[34,27,139,124],[33,24,142,127]],
 [[45,30,116,122],[43,14,119,138],[28,9,151,143]]
]
const helmetIndex=[-1,0,1,-1,2]
const carriedCuts=[
 '',
 'M27 130L27 121L34 115L42 117L45 124L44 129L59 144L69 138L73 143L65 151L89 172L88 179L117 215L117 224L110 225L80 192L72 181L70 174L54 159L45 161L42 156L49 151L35 134Z',
 'M34 140L36 132L45 129L53 134L54 141L51 146L59 154L72 149L78 155L71 161L96 185L102 182L108 186L103 193L121 211L125 226L110 223L92 202L84 204L81 198L84 193L60 168L51 174L46 169L52 160L44 149Z',
 'M42 152Q42 138 54 133L53 143L60 137L68 145L68 152L76 145L80 156L74 166L87 187L90 196L101 205L95 212L87 209L78 194L64 168Q42 168 42 152Z',
 'M49 176Q18 170 27 139L39 145L46 138L46 128Q72 125 76 155L64 149L59 151L122 218L125 224L119 229L111 227L49 164Z'
]
// The mantle and loads each have two rows of five made-to-fit sprites.
const loadFrames=[
 [[50,41,333,313],[423,25,346,349],[821,25,347,349],[1210,24,347,350],[1580,23,375,351]],
 [[40,429,335,327],[421,404,348,366],[820,405,351,365],[1190,391,373,379],[1570,387,385,383]]
]
const mantleFrames=[
 [[0,0,402,387],[402,0,393,388],[795,0,405,388],[1200,0,395,389],[1595,0,388,389]],
 [[0,388,404,405],[404,389,391,404],[795,389,400,404],[1195,390,392,403],[1587,390,396,403]]
]
const loadBounds=[[30,137,79,75],[24,125,89,91],[24,125,89,91],[21,124,94,94],[16,121,99,98]]
const hoodCut='M44 93L95 40L140 57L160 85L150 128L126 144L99 158L59 151L50 120Z'
const campHem='M6 235L41 201L80 208L96 196L100 160L120 140Q132 132 145 146L132 150L124 162L113 209L95 234L78 263L32 251Z'
const caveHem='M1046 516L1049 502L1059 490L1091 475L1127 480L1137 473L1143 440L1163 421L1181 432L1169 435L1158 481L1142 506L1122 522L1091 527L1052 509Z'
const leather='M37 200L39 170L48 154L55 151L94 156Q101 156 99 170L96 197L83 207Z'
// Preview substitutions apply only while trying on equipment in the shop.
// Resolve grades by the equipped item ID, not by the slot's position.
function heroLook(){
 const set=outfit()
 return {set,ranks:set.map(visibleGrade)}
}
// The same rear-view frames supply the shop, battle selector and all poses.
const mythFrames=[
 [[120,84,306,334],[602,73,332,367],[1092,64,345,404]],
 [[122,607,307,317],[617,591,302,333],[1107,547,316,383]]
]
function mythSprite(i,n,size){
 const frame=mythFrames[i-18][n-1]
 const shape=size?'class="ic" style="--i:'+size+'px"':'class="piece"'
 return '<svg '+shape+' viewBox="'+frame.join(' ')+'" role="img" aria-label="'+goods[i][0]+' Stufe '+n+'"><image href="worn-myth.webp" width="1536" height="1024"/></svg>'
}
function titan(c,plates,n,box){
 wornPart(c,plates.myth,mythFrames[0][n-1],box,3,null,[1536,1024])
}
function includeHat(ids,hat,rank){
 if(hat===19)return ids.add('myth')
 if(helmetIndex[hat-5]>=0)ids.add('helms')
 else if(rank>1)ids.add('head')
 else if(hat===8)ids.add(5)
}
function heroSources(set,ranks,cave=false){
 const ids=new Set([cave?7:0])
 if(set[0]===18)ids.add('myth')
 else if(ranks[0]>1)ids.add('mantle')
 includeHat(ids,set[1],ranks[1])
 if(ranks[2]>1)ids.add('carry')
 else if(set[2]!==10||ranks[0]>1)ids.add(handSources[set[2]-10])
 if(set[0]===18||ranks[0]>1||ranks[1]>1||set[1]!==5)ids.add(cave?'falls':'bank')
 return ids
}
// Dye the hood fabric below the headpiece, preserving the red plumes, stones,
// amber rims, dark contours and the wearer's hair.
function hoodDye(ctx,cloak,hat=0,row=0){
 const {width:w,height:h}=ctx.canvas
 const data=ctx.getImageData(0,0,w,h),p=data.data
 const [cr,cg,cb]=[[1,0,0],[.04,.94,.55],[.15,.57,1.08],[.76,.25,1.08],[1.2,.65,.045]][cloak]
 const start=hat===3?(row?.76:.77):0
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   if(y/h<start-(hat===3?.27*x/w:0))continue
   const i=(y*w+x)*4,r=p[i],g=p[i+1],b=p[i+2]
   const strength=Math.min(1,Math.max(0,(r-g-10)/23),Math.max(0,(r-b)/20),Math.max(0,(.58*r-g)/26))
   if(!strength)continue
   const base=Math.min(g,b),value=r-base
   p[i]+=strength*(base+cr*value-r)
   p[i+1]+=strength*(base+cg*value-g)
   p[i+2]+=strength*(base+cb*value-b)
 }
 ctx.putImageData(data,0,0)
}
// Recolour only red pixels inside the fabric. A solid colour blend on a
// polygon also stains the water between the cap, hair and shoulder.
function tintFabric(ctx,cloak,path){
 const m=ctx.getTransform()
 const [left,top,w,h]=m.e===0?[1040,335,160,198]:[Math.floor(m.e),Math.floor(m.f),180,270]
 const dye=surface(w,h)
 dye.drawImage(ctx.canvas,left,top,w,h,0,0,w,h)
 hoodDye(dye,cloak,0,0)
 ctx.save();ctx.clip(new Path2D(path))
 ctx.resetTransform();ctx.drawImage(dye.canvas,left,top);ctx.restore()
 dye.canvas.width=1
}
function wornPart(c,atlas,frame,box,shadow,tailor,design=[1983,793]){
 const [x,y,w,h]=box
 const layer=surface(Math.round(w*.79),Math.round(h*.79))
 const [sx,sy,sw,sh]=frame.map((v,i)=>v*(i%2?atlas.height/design[1]:atlas.width/design[0]))
 layer.imageSmoothingQuality='high'
 layer.drawImage(atlas,sx,sy,sw,sh,0,0,layer.canvas.width,layer.canvas.height)
 if(tailor)tailor(layer)
 // One pixel density and local contact shadows for every material.
 c.save()
 c.shadowOffsetX=-1;c.shadowOffsetY=shadow;c.shadowBlur=shadow+1;c.shadowColor='#10071ee6'
 c.drawImage(layer.canvas,x,y,w,h)
 c.restore()
 layer.canvas.width=1
}
// The hood has an irregular outline against the violet waterfall. Keep
// the cave pixels through gaps in the new silhouette, right up to the rim.
function clearCaveHood(c,falls){
 const x=1092,y=342,w=104,h=78
 const sample=surface(w,h)
 sample.drawImage(falls,975-x,260-y,290,316)
 const clean=sample.getImageData(0,0,w,h).data
 const original=c.getImageData(x,y,w,h),pixels=original.data
 for(let i=0;i<pixels.length;i+=4){
   const [r,g,b]=[pixels[i],pixels[i+1],pixels[i+2]]
   if(b>r*1.7&&b>g*1.6&&b>110)continue
   const mist=.17+.19*Math.floor(i/(4*w))/h
   for(let j=0;j<3;j++)pixels[i+j]=clean[i+j]*(1-mist)+[130,125,255][j]*mist
 }
 c.putImageData(original,x,y)
 sample.canvas.width=1
}
function paintHero(c,plates,set,ranks,cave=false){
 const [cloak,h,w]=set,hat=h-5,weapon=w-10
 const [robeRank,hatRank,armRank]=ranks
 const empty=plates[cave?'falls':'bank']
 const patch=d=>{
   c.save();c.clip(new Path2D(d))
   if(cave){
     c.drawImage(empty,975,260,290,316)
     // Match the fall's blue light, which brightens at the waterline.
     const mist=c.createLinearGradient(0,331,0,475)
     mist.addColorStop(0,'#677fff1a')
     mist.addColorStop(.52,'#9385ff49')
     mist.addColorStop(.74,'#b3a5ff64')
     mist.addColorStop(.79,'#8980ff2e')
     mist.addColorStop(1,'#737aff16')
     c.fillStyle=mist;c.fillRect(1030,322,185,225)
   }
   else c.drawImage(empty,-110,-85,380,392)
   c.restore()
 }
 c.save()
 if(!cave)c.translate(1200,320)
 // Restore the lake behind the silhouette before changing its outline.
 if(hat||hatRank>1){
   if(cave)clearCaveHood(c,empty)
   else patch('M44 50H161V124L141 137L124 137L110 132H76L64 139L44 127Z')
 }
 if(robeRank>1||cloak===18){
   patch(cave?'M1040 522L1040 493L1078 464L1084 430L1103 430L1148 431L1172 423L1178 430L1165 436L1156 479L1139 503L1126 519L1118 529L1088 531Z':
    'M3 240L31 198L32 157L58 151L71 159L91 156L106 150L120 145L132 140L143 147L123 162L114 201L77 265L22 255Z')
   if(cloak===18)titan(c,plates,robeRank,cave?[1076,407,112,115]:[30,124,130,131])
   else mantle(c,plates,cloak,robeRank,cave?[1040,410,142,121]:[4,131,144,135])
 }else if(cloak)tintFabric(c,cloak,cave?caveHem:campHem)
 if(cloak&&cloak!==18&&(hat||hatRank>1)){
   tintFabric(c,cloak,cave?'M1102 413H1170L1167 431L1145 441L1102 430Z':'M60 131L135 130L111 155L90 159L62 152Z')
 }
 c.save()
 if(cave)c.transform(.87,0,0,.87,1054,302)
 paintHead(c,plates,cloak,hat,hatRank,false)
 c.restore()
 if(cave)c.transform(.85,0,0,.85,1054,305)
 paintLoad(c,plates,weapon,armRank,robeRank>1&&cloak!==18)
 c.restore()
}
function fittedPatch(c,d,source){
 c.save();c.clip(new Path2D(d))
 c.drawImage(source,1200,320,180,270,0,0,180,270);c.restore()
}
function paintLoad(c,plates,weapon,armRank,restoreBag){
 if(armRank===1){
   const source=plates[handSources[weapon]]
   if(weapon||restoreBag){
     c.save();c.shadowOffsetY=3;c.shadowBlur=4;c.shadowColor='#10051ed9'
     c.fillStyle='#261325';c.fill(new Path2D(leather));c.restore()
     fittedPatch(c,leather,source)
     if(weapon)fittedPatch(c,carriedCuts[weapon],source)
   }
 }else{
   wornPart(c,plates.carry,loadFrames[armRank-2][weapon],loadBounds[weapon],4)
   if(armRank===3)shine(c,weapon?57:96,weapon?165:187,24,weapon?outfits[weapon+10][5]:'#64ffff',.18)
 }
}
function paintHead(c,plates,cloak,hat,n,detached){
 if(hat===14){
   wornPart(c,plates.myth,mythFrames[1][n-1],[[49,38,109,113],[49,30,110,121],[44,8,119,144]][n-1],2,null,[1536,1024])
   return
 }
 if(cloak===18)cloak=0
 if(hat||n>1||detached){
   c.fillStyle=['#540e26','#074535','#102458','#371466','#713018'][cloak]
   c.fill(new Path2D('M69 121L125 120L126 139L100 149L73 146Z'))
 }
 const row=helmetIndex[hat]
 if(row>=0){
   wornPart(c,plates.helms,helmets[row][n-1],fittingBoxes[row][n-1],3,null,[1263,1246])
   return
 }
 if(n>1){
   const box=hat===3?(n===3?[34,39,135,111]:[36,39,133,109]):[45,51,118,95]
   wornPart(c,plates.head,[(n-2)*256,hat===3?210:0,256,210],box,2,cloak?layer=>hoodDye(layer,cloak,hat,n-2):null,[512,420])
   return
 }
 if(!hat&&!detached){
   if(cloak)tintFabric(c,cloak,hoodCut)
   return
 }
 const cap=surface(180,160)
 if(hat===3)fittedPatch(cap,wizardHood,plates[5])
 else fittedPatch(cap,plainHood,plates[0])
 if(cloak)hoodDye(cap,cloak)
 if(hat===3)fittedPatch(cap,wizardBrim,plates[5])
 c.drawImage(cap.canvas,0,0);cap.canvas.width=1
}

function mantle(c,plates,cloak,n,rect){
 wornPart(c,plates.mantle,mantleFrames[n-2][cloak],rect,3,layer=>{
   // A neighbouring hem in the atlas projects into the margin.
   const {width:w,height:h}=layer.canvas
   layer.clearRect(0,0,w*.18,h*.37)
   layer.clearRect(w*.92,h*.58,w*.08,h*.42)
 })
}

// The log is empty. Paint the actual equipped figure on it without importing
// the old lake, fire or hood under a new helmet. Use the same rear-view
// equipment frames and grades as the pier, fitting room and arenas.
function paintSitter(c,gear,[cloak,head,load],[robeRank,headRank,loadRank]){
 const body=surface(180,270)
 const rightSide='M101 150L125 135L136 139L144 148L148 151L151 164L164 172L164 180L168 189L167 202L164 206L167 212L162 218L142 220L132 217L119 224L100 218Z'
 if(cloak!==18)fittedPatch(body,rightSide,gear[0])
 if(cloak===18)titan(body,gear,robeRank,[30,124,130,131])
 else if(robeRank===1){
   const cloth=surface(180,270)
   fittedPatch(cloth,'M8 234L17 222L28 215L41 202L40 171L50 154L61 151L62 145L72 137L129 136L139 140L124 151L120 168L114 202L104 220L92 238L79 259L56 257L46 253L26 250L15 241Z',gear[0])
   if(cloak)hoodDye(cloth,cloak)
   body.drawImage(cloth.canvas,0,0)
   cloth.canvas.width=1
 }else mantle(body,gear,cloak,robeRank,[4,131,144,135])
 paintHead(body,gear,cloak,head-5,headRank,true)
 paintLoad(body,gear,load-10,loadRank,robeRank>1&&cloak!==18)
 c.save()
 c.shadowColor='#210e1fc9';c.shadowBlur=3;c.shadowOffsetY=3
 c.imageSmoothingQuality='high'
 c.drawImage(body.canvas,766,585,112,168)
 c.restore()
 body.canvas.width=1
}
