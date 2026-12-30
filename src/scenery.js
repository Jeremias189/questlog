// Alternate paintings use the same camera. Regions include their surroundings, e.g.
// the mine's entrance, trees, cart, track, spilling lamplight and approach path.
const worlds=['camp-0.webp','camp-1.webp','camp-2.webp','camp-3.webp','camp-4.webp','camp-5.webp','camp-6.webp','ground3.png']
const W=1672,H=941
const atlas=new Map()
function loadPlate(i){
 if(!atlas.has(i)){
   const image=new Image()
   image.src=worlds[i]||(/^(realm-|lager-)/.test(i)?i:'worn-'+i)+'.webp'
   atlas.set(i,image.decode().then(()=>image).catch(e=>{atlas.delete(i);throw e}))
 }
 return atlas.get(i)
}
function surface(w,h){
 const canvas=document.createElement('canvas')
 canvas.width=w;canvas.height=h
 return canvas.getContext('2d',{willReadFrequently:true})
}
const ground=surface(W,H),finished=surface(W,H)
let lastGround='',lastFrame='',drawId=0
const masks=new Map()
function paint(ctx,plate,path,blur=5,scale=1,center=[0,0],opacity=1){
 const coords=path.match(/-?\d+/g).map(Number)
 const xs=coords.filter((_,i)=>!(i%2)),ys=coords.filter((_,i)=>i%2)
 const x=Math.max(0,Math.min(...xs)-blur*3),y=Math.max(0,Math.min(...ys)-blur*3)
 const w=Math.min(W-x,Math.max(...xs)+blur*3-x),h=Math.min(H-y,Math.max(...ys)+blur*3-y)
 const key=path+':'+blur
 if(!masks.has(key)){
   const mask=surface(w,h)
   // Off-canvas silhouette leaves only the feathered shadow. Works with Safari too.
   mask.translate(-x-w*2,-y)
   mask.shadowColor='#000';mask.shadowOffsetX=w*2;mask.shadowBlur=blur
   mask.fill(new Path2D(path))
   masks.set(key,mask.canvas)
 }
 const layer=surface(w,h)
 layer.save()
 layer.translate(center[0]-x,center[1]-y)
 layer.scale(scale,scale)
 layer.drawImage(plate,-center[0],-center[1])
 layer.restore()
 layer.globalCompositeOperation='destination-in'
 layer.drawImage(masks.get(key),0,0)
 ctx.save();ctx.globalAlpha=opacity;ctx.drawImage(layer.canvas,x,y);ctx.restore()
 layer.canvas.width=layer.canvas.height=1
}
function shine(c,x,y,r,color,strength=.5){
 c.save();c.globalCompositeOperation='screen';c.globalAlpha=strength
 const light=c.createRadialGradient(x,y,0,x,y,r)
 light.addColorStop(0,color);light.addColorStop(1,color+'00')
 c.fillStyle=light;c.fillRect(x-r,y-r,2*r,2*r);c.restore()
}

const lakeHits=[
 [875,580,206,211],[1115,190,355,187],[1369,0,234,189],
 [82,257,253,235],[523,383,383,197],[1020,377,183,165],
 [20,551,313,290],[1430,545,242,215],[1300,377,277,166],
 [257,2,269,199],[335,281,182,193]
]
const lakeFocus=[
 [884,571,176,183],[1050,106,438,398],[1416,3,111,203],[111,259,248,229],
 [548,385,360,196],[1086,391,86,72],[33,558,270,265],[1431,542,236,197],
 [1303,369,270,164],[288,35,206,143],[357,303,145,152]
]

const focuses=lakeFocus.map(([x,y,w,h])=>[x+w/2,y+h/2])
// Coordinates are taken from the approved lake illustration. The empty
// campsite is the base so level zero never leaks gear or paid buildings.
const terrain=(()=>{
const width=W,height=H
const boundary=[1293,496,1300,460,1337,450,1354,439,1378,439,1398,437,1405,435,1406,410,1427,386,1448,372,1476,359]
const gardenEnd=[1540,358,1581,376,1594,460,1558,515,1520,529,1452,541,1375,541,1347,533,1292,523]
const garden=[...boundary,...gardenEnd]
// A hedge runs between the herb bed and the cabin. Trace it around the windows.
const pots=[1358,462,1395,450,1435,448,1456,464,1456,518,1358,518]
const roses=[1293,496,1300,460,1337,450,1354,439,1378,439,1398,437,1410,424,1429,416,1436,399,1443,385,1461,380,1476,366,...gardenEnd]
const ridge=[]
for(let i=boundary.length-2;i>=0;i-=2)ridge.push(boundary[i],boundary[i+1])
const areas=[
 [878,570,1043,556,1073,750,987,784,919,769,914,737,881,725],
 [997,398,1074,247,1176,115,1263,80,1383,84,1401,204,1431,214,1516,310,1490,352,...ridge,1277,521,1176,507,1056,482],
 [1398,0,1543,0,1546,177,1503,221,1431,209,1401,203],
 [78,323,193,241,367,257,359,311,354,383,357,432,361,484,266,499,105,447],
 [508,441,570,382,719,377,902,395,920,544,866,581,762,592,570,570],
 null,
 [0,533,147,541,262,578,346,698,331,819,243,855,71,843,0,771],
 [1422,564,1504,538,1612,532,1672,546,1672,759,1468,736,1408,642],
 garden,
 [268,60,366,24,526,28,511,192,365,202,271,173],
 [357,311,455,291,534,374,507,455,380,460,357,430,354,383]
]
const chest=[
 [1108,406,54,52],[1094,403,56,50],[1097,402,62,47],[1097,402,62,47],[1097,402,62,47],[1089,406,75,53],[1095,401,66,51]
]
// Local boundaries protect the adventurer and reflections from changes elsewhere.
// The porch recess has a slightly different size on each cabin.
function patch(c,image,poly,scale=1,dy=0,dx=0){
  c.save()
  if(scale!==1||dy||dx)c.transform(scale,0,0,scale,386*(1-scale)+dx,150*(1-scale)+dy)
  c.beginPath()
  for(let n=0;n<poly.length;n+=2)c.lineTo(poly[n],poly[n+1])
  c.closePath()
  c.clip()
  c.drawImage(image,0,0,width,height)
  c.restore()
}
// The new art is registered to the 440 × 286 close-up. Leave the cliff and
// the tree outside the instrument untouched, including in the enlarged view.
function telescope(c,image){
  c.save()
  c.translate(267.8,26.42)
  c.scale(.56,.56)
  const outline=[136,124,275,67,305,64,319,111,237,146,238,167,278,226,257,236,136,237,120,213,181,160,146,158]
  c.beginPath()
  for(let i=0;i<outline.length;i+=2)c.lineTo(outline[i],outline[i+1])
  c.closePath()
  c.clip()
  c.imageSmoothingEnabled=true
  c.imageSmoothingQuality='high'
  c.drawImage(image,0,0,440,286)
  c.restore()
}
function draw(c,plates,v){
  c.save()
  c.setTransform(c.canvas.width/width,0,0,c.canvas.height/height,0,0)
  c.imageSmoothingEnabled=true
  c.imageSmoothingQuality='high'
  c.drawImage(plates[0],0,0,width,height)
  for(const i of [1,2,3,4,0,6,7,8,9,10]){
    const t=v[i]
    if(t===0)continue
    if(i===8 && t===1)patch(c,plates[t],pots)
    else if(i===8 && t===6 && v[1]!==6)patch(c,plates[t],roses)
    else if(i===3 && t===3)patch(c,plates[t],[78,323,193,241,345,266,342,409,351,421,346,441,343,456,362,475,352,484,266,499,105,447])
    else if(i===10 && t===3)patch(c,plates[t],[359,314,455,291,534,374,480,431,370,431,354,383])
    else if(i===9 && t===3)telescope(c,plates['fernrohr-3'])
    else if(i===9 && t===4)patch(c,plates[t],[336,88,431,48,480,53,501,94,492,133,487,157,349,155],1,-1,-29)
    else if(i===9 && t>=5){
      const shape=t===6?[275,100,268,67,315,10,367,0,415,0,429,22,510,0,528,14,528,81,435,102,466,123,478,165,466,200,315,192,254,166,256,118]:[275,84,409,31,472,15,488,79,440,92,497,152,470,178,286,174]
      patch(c,plates[t],shape,t===6?.69:.79,t===6?-12:-3)
    }else patch(c,plates[t],areas[i])
  }
  if(v[1]!==v[5]){
    const src=chest[v[5]], dest=chest[v[1]],img=plates[v[5]]
    c.drawImage(img,src[0]*img.width/width,src[1]*img.height/height,src[2]*img.width/width,src[3]*img.height/height,...dest)
  }
  c.restore()
}

return (images,levels,c=ground)=>draw(c,images,levels)
})()
function lakeSources(levels){
 const ids=new Set([0])
 levels.forEach((v,i)=>ids.add(i===9&&v===3?'fernrohr-3':v))
 return ids
}
async function lakeImages(...variations){
 const keys=new Set(variations.flatMap(levels=>[...lakeSources(levels)]))
 const images={}
 await Promise.all([...keys].map(async id=>{images[id]=await loadPlate('lager-'+id)}))
 return images
}
async function outfitImages(set,ranks,cave=false){
 const ids=heroSources(set,ranks,cave)
 if(!cave)ids.delete('bank')
 const images={}
 await Promise.all([...ids].map(async id=>{images[id]=await loadPlate(id)}))
 return images
}
function paintCamps(){
 const token=++drawId
 const canvases=[...document.querySelectorAll('#hero canvas[data-camp],main canvas[data-camp],dialog[open] canvas[data-camp]')]
 if(!canvases.length)return
 const {set,ranks}=heroLook(),cave=canvases[0].dataset.camp==='cave'
 const levels=[...s.build,...s.skills].map(v=>Math.min(v,6))
 const key=cave?'cave':levels.join(','),fullKey=key+':'+set.join(',')+':'+ranks.join(',')
 const draw=()=>{
   for(const canvas of canvases){
     const box=canvas.dataset.camp==='portrait'?[714,548,237,237]:[0,0,finished.canvas.width,finished.canvas.height]
     canvas.width=box[2];canvas.height=box[3]
     canvas.getContext('2d').drawImage(finished.canvas,...box,0,0,box[2],box[3])
     canvas.dataset.painted='yes'
   }
 }
 if(lastFrame===fullKey){draw();return}
 Promise.all([outfitImages(set,ranks,cave),!cave&&key!==lastGround?lakeImages(levels):null]).then(([gear,images])=>{
   if(token!==drawId)return
   if(images){terrain(images,levels);lastGround=key}
   const background=cave?gear[7]:ground.canvas
   if(finished.canvas.width!==background.width||finished.canvas.height!==background.height){
     finished.canvas.width=background.width;finished.canvas.height=background.height
   }
   finished.drawImage(background,0,0)
   if(cave)paintHero(finished,gear,set,ranks,true)
   else paintSitter(finished,gear,set,ranks)
   lastFrame=fullKey;draw()
 }).catch(e=>{if(token===drawId){console.error(e);toast('Lagerbild konnte nicht geladen werden. Bitte lade die Seite neu.')}})
}
