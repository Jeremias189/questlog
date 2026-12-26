// Alternate paintings use the same camera. Regions include their surroundings, e.g.
// the mine's entrance, trees, cart, track, spilling lamplight and approach path.
const worlds=['camp-0.webp','camp-1.webp','camp-2.webp','camp-3.webp','camp-4.webp','camp-5.webp','camp-6.webp']
const W=2172,H=724
const atlas=new Map()
function loadPlate(i){
 if(!atlas.has(i)){
   const image=new Image()
   image.src=worlds[i]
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
// Local feathered transitions. Each path is in the common world coordinate system.
const areas=[
 '',
 'M1420 405L1424 161L1554 95L1767 -20L1900 -20L1913 166L1925 280L1889 296L1856 293L1855 326L1897 329L1905 394L1891 430L1817 420L1751 439L1698 452L1652 480L1561 480L1491 433Z',
 'M1927 -35L2200 -35L2200 419L2105 456L2078 408L2069 382L1925 383L1923 348L1956 310L1968 252L1932 250L1925 210Z',
 'M-30 47L384 56L460 219L505 375L495 448L453 473L454 519L592 559L710 593L811 617L787 708L270 697L-21 628Z',
 'M756 468L861 443L941 418L1059 425L1071 492L1063 542L1016 552L976 595L773 569Z',
 'M1577 467L1652 473L1677 489L1678 548L1668 571L1571 569L1561 516Z',
 'M1068 421L1165 419L1216 494L1197 534L1169 557L1161 604L1106 622L1021 603L1030 552L1073 533Z',
 'M1913 406L1965 407L1986 389L2020 386L2040 405L2079 403L2108 518L1993 531L1913 515Z',
 'M1675 462L1748 440L1812 417L1882 424L1915 486L1910 547L1785 556L1680 537Z',
 'M628 416L740 408L761 531L749 583L636 586Z',
 'M453 480L507 440L537 403L605 459L578 526L476 533Z'
]
const focuses=[[1466,471],[1681,341],[2017,215],[312,419],[965,506],[1623,512],[1120,525],[2001,460],[1792,490],[687,489],[537,476]]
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
function glimmer(c,x,y,r,colour){
 shine(c,x,y,5*r,colour,.58)
 c.fillStyle=colour;c.fillRect(x-r,y-1,2*r,3);c.fillRect(x-1,y-r,3,2*r)
 c.fillStyle='#fffee4';c.fillRect(x-1,y-1,3,3)
}
function material(c,shape,color,opacity,mode='color'){
 c.save();c.globalCompositeOperation=mode;c.globalAlpha=opacity;c.fillStyle=color;c.fill(new Path2D(shape));c.restore()
}
// Neighbouring lots are independent. Keep the lamp, shutters, market garland,
// small props and foundations on the plate belonging to the matching upgrade.
function terrain(plates,levels,lv,c=ground){
 const [base,first,second]=[plates[0],plates[1],plates[2]]
 const [fire,house,watch,mine,store,chest,read,sport,care,study,brain]=levels
 const warm='#ffae3d',ice='#56eaff'
 c.drawImage(base,0,0)
 if(lv>=4)paint(c,first,'M590 258L1176 288L1245 374L1231 459L1049 462L1023 415L962 411L936 458L751 468L734 419L610 419Z',11,1,[0,0],lv===4?.84:1)
 if(lv>=6)paint(c,second,'M453 -31L1732 -31L1609 105L1283 245L1009 214L790 146L588 177Z',24,1,[0,0],Math.min(1,.55+.16*(lv-6)))
 if(house){
   // The porch spans the firewood pile but ends behind the separate herb bed.
   const chalet=house>=3
   const outline=chalet?areas[1]:'M1420 411L1419 145L1692 -20L1908 -20L1927 247L1956 312L1930 354L1924 462L1847 478L1690 470L1561 482L1491 433Z'
   paint(c,chalet?second:first,outline,4)
   if(house>=2){
     paint(c,chalet?second:first,'M1341 299L1434 286L1454 345L1445 413L1418 486L1370 485L1363 380L1341 372Z',4)
     shine(c,1369,354,68,warm,.45)
     if(!chalet){
       shine(c,1638,364,118,warm,.4)
       for(const [x,y] of [[1506,327],[1601,324],[1696,326],[1782,341],[1869,341]])glimmer(c,x,y,6,warm)
     }
   }
   if(chalet){
     if(watch>=3)paint(c,second,'M1852 289L1914 290L1969 249L1973 286L1917 328L1850 335Z',3)
     else paint(c,base,'M1881 282L1921 284L1934 337L1883 338Z',3,.86,[2260,310])
     if(house>=4){
       material(c,'M1698 346L1857 345L1895 370L1895 380L1727 378Z',house>=5?'#7835a9':'#0a9393',.9)
       shine(c,1799,411,90,warm,.34)
     }
     if(house>=5){
       material(c,'M1586 120L1714 141L1717 181L1760 184L1714 196L1751 250L1704 246Z','#089daa',.82)
       shine(c,1617,264,135,warm,.34)
       glimmer(c,1548,268,7,warm);glimmer(c,1678,265,7,warm)
     }
     if(house===6){
       for(const [x,y] of [[1492,308],[1524,308],[1589,305],[1652,301],[1707,299],[1819,214]])glimmer(c,x,y,6,warm)
       shine(c,1615,405,132,warm,.36)
     }
   }
 }
 if(watch){
   const stone=watch>=3
   // Keep the rock outcrop under both towers, even without the training ground.
   paint(c,first,'M1932 -25L2177 -25L2177 407L1941 422L1953 270L1927 222Z',4)
   if(stone){
     paint(c,second,areas[2],4)
     if(house>=3)paint(c,second,'M1928 281L1969 249L1973 286L1928 319Z',3)
   }
   if(watch===3)paint(c,first,'M1982 -10L2176 -10L2176 55L2031 52L2014 54L1981 44Z',2)
   else if(watch===1)paint(c,first,'M1999 90L2095 88L2101 151L2038 150L2019 148L1997 152Z',5,1.08,[848,120])
   else shine(c,2021,stone?144:219,103,warm,.48)
   if(watch>=5){
     material(c,'M1933 122L2010 64L2027 63L2104 128L2016 115Z',watch===6?'#9543ff':'#10c4c5',.82)
     for(const x of [1950,2085])glimmer(c,x,222,8,warm)
   }
   if(watch===6){
     shine(c,2016,60,106,ice,.61);glimmer(c,2016,60,13,ice)
   }
 }
 if(mine){
   paint(c,mine<4?first:second,areas[3],8)
   if(mine===3)paint(c,second,'M344 445L439 441L448 501L425 522L345 516Z',4)
   if(mine===2||mine===3){
     shine(c,310,391,122,warm,.55);shine(c,303,468,75,'#fe6a13',.68)
     if(mine===2)glimmer(c,399,504,6,warm)
   }
   if(mine>=5){
     for(const x of [235,412]){shine(c,x,390,118,warm,.41);glimmer(c,x,391,7,warm)}
     glimmer(c,388,458,7,warm)
   }
   if(mine===6){
     shine(c,312,439,101,warm,.62)
     shine(c,413,553,130,warm,.33)
     for(const [x,y] of [[260,521],[490,575],[643,606]])glimmer(c,x,y,6,warm)
   }
 }
 if(brain){
   paint(c,brain<4?first:second,areas[10],4)
   if(brain===3)paint(c,second,'M459 488L495 468L519 486L517 520L462 523Z',4)
   if(brain===2||brain===3||brain>=5){
     const shade=brain>=5?'#bb70ff':ice
     if(brain>=5)material(c,'M465 498L489 472L515 476L531 430L571 461L567 489L501 518Z',shade,.75)
     shine(c,536,475,79,shade,.54);glimmer(c,537,brain<4?472:447,6,shade)
     if(brain===6)for(const [x,y] of [[486,492],[560,474],[513,505]])glimmer(c,x,y,9,ice)
   }
 }
 if(study){
   paint(c,study<4?first:second,areas[9],4)
   const tube=study<4?'M650 472L716 440L724 458L657 485Z':'M646 469L724 425L733 448L651 479Z'
   if(study!==1&&study!==4){
     material(c,tube,study===2?'#c33014':study===3?'#ffc443':'#46bbef',.94)
     const [x,y]=study<4?[717,451]:[725,438]
     glimmer(c,x,y,study===3||study===6?10:5,study<4?warm:ice)
     if(study===3||study===6)shine(c,x,y,76,study<4?warm:ice,.54)
   }
 }
 if(store){
   paint(c,store<4?first:second,areas[4],4)
   if(store===2||store===3)paint(c,second,'M899 464L968 462L973 480L987 489L988 539L905 534Z',3)
   if(store===3||store>=5){
     shine(c,1005,458,96,warm,.57)
     glimmer(c,1005,458,8,warm)
   }
   if(store>=5){
     material(c,'M998 502L1036 503L1039 510L999 509ZM999 522L1039 522L1039 528L997 528Z',warm,.45,'screen')
     glimmer(c,1028,505,5,warm)
   }
   if(store===6){
     shine(c,974,512,76,ice,.48)
     for(const [x,y] of [[928,481],[964,511],[1025,523]])glimmer(c,x,y,7,ice)
   }
 }
 if(read){
   const lectern=read>=4
   let shape=areas[6]
   if(read===1)shape='M1074 457L1165 453L1216 494L1169 557L1161 604L1121 604L1119 556L1071 540Z'
   if(read===4)shape='M1066 478L1102 477L1111 481L1163 473L1216 494L1197 534L1169 557L1161 604L1106 622L1021 603L1030 552L1073 533Z'
   paint(c,lectern?second:first,shape,3)
   if(read===3){shine(c,1135,512,75,warm,.5);glimmer(c,1129,518,7,warm)}
   if(read>=5)shine(c,1116,451,80,warm,.52)
   if(read===6){
     shine(c,1125,500,78,ice,.57);glimmer(c,1118,490,7,ice);glimmer(c,1151,482,6,ice)
   }
 }
 if(chest){
   paint(c,chest<4?first:second,areas[5],4)
   if(chest===2||chest===3){
     material(c,'M1606 506H1626V527H1606Z',warm,.42,'screen');glimmer(c,1614,515,5,warm)
   }
   if(chest===3){
     material(c,'M1589 499L1665 499L1654 516L1585 514Z',warm,.43,'screen')
     shine(c,1613,515,60,warm,.34)
   }
   if(chest>=5){
     const shade=chest===5?'#ff5254':ice
     shine(c,1609,516,60,shade,.5);glimmer(c,1610,515,8,shade)
     if(chest===6){
       material(c,'M1580 506L1667 512L1667 519L1581 513Z',shade,.72)
       glimmer(c,1652,509,6,shade)
     }
   }
 }
 if(care){
   paint(c,care<4?first:second,areas[8],4)
   if(care===2||care===3){
     shine(c,1838,493,67,'#b1fd51',.44);glimmer(c,1838,488,5,warm)
     if(care===3)paint(c,second,'M1758 431L1857 418L1882 472L1831 490L1757 482Z',4)
   }
   if(care>=5){
     material(c,'M1762 456L1836 428L1861 450L1849 476L1774 480Z',care===5?'#844cff':'#ff793b',.85)
     shine(c,1813,463,84,care===5?'#a56aff':warm,.42)
     if(care===6)for(const [x,y] of [[1757,460],[1807,475],[1841,443]])glimmer(c,x,y,6,warm)
   }
 }
 if(sport){
   paint(c,sport<4?first:second,areas[7],4)
   const target=sport<4?'M1970 453L1992 430L2015 431L2032 446L2033 473L2017 495L1994 498L1974 480Z':'M1960 420L1979 398L1996 395L2019 406L2026 430L2014 454L1997 468L1975 464L1961 446Z'
   if(sport!==1&&sport!==4){
     const shade=sport===2?'#ff9530':sport===3?'#3648fa':sport===5?'#9146e9':'#1ecbde'
     material(c,target,shade,.85)
     if(sport>=5)glimmer(c,2057,349,7,warm)
     if(sport===3||sport===6){
       const [x,y]=sport<4?[2002,464]:[1990,431]
       glimmer(c,x,y,7,sport===3?warm:ice);shine(c,x,y,78,shade,.4)
     }
   }
 }
 // The flame grows up from the existing painted hearth.
 if(fire){
   const hearth=surface(W,H)
   hearth.drawImage(c.canvas,0,0)
   paint(c,hearth.canvas,'M1396 430L1413 370L1497 355L1542 437L1535 509L1409 515Z',13,1+.065*fire,[1468,516])
   hearth.canvas.width=1
   shine(c,1467,491,96+fire*16,'#ff8026',.06+fire*.036)
 }
 if(lv>8)shine(c,1022,44,240,'#4affa7',.08*(lv-8))
}
const headShapes=[
 '',
 'M1233 367L1355 356L1366 433L1341 455L1284 449L1241 442Z',
 'M1239 352L1360 352L1368 427L1343 453L1280 447L1236 433Z',
 'M1236 344L1352 345L1373 413L1348 450L1285 449L1236 446Z',
 'M1262 321L1346 317L1353 378L1333 395L1269 392Z'
]
// Only the hat, not the folded cloth underneath, should resist the dye.
const hatEdges=[
 '',
 'M1233 367L1355 356L1366 433L1348 433L1337 441L1318 445L1295 446L1275 442L1257 436Z',
 'M1239 352L1360 352L1364 420L1342 410L1333 425L1311 429L1287 429L1265 423L1236 414Z',
 'M1236 344L1352 345L1373 413L1348 411L1326 426L1295 440L1270 445L1251 442Z',
 'M1262 321L1346 317L1353 378L1335 384L1281 380Z'
]
const gearShapes=[
 '',
 'M1222 431L1241 431L1255 453L1284 469L1319 523L1321 553L1299 547L1266 531L1233 522L1237 479L1246 462L1221 451Z',
 'M1225 446L1253 446L1284 467L1332 525L1326 550L1286 535L1232 526L1237 478Z',
 'M1232 449L1264 450L1296 480L1308 527L1281 533L1233 528Z',
 'M1218 449L1253 441L1280 452L1311 503L1331 549L1305 552L1265 530L1224 517Z'
]
const headSources=[0,3,4,5,6],handSources=[0,6,3,5,4]
const dyeColors=['#cf1831','#30b76d','#3282ff','#ac52ff','#ffb433']
const hem='M1208 551L1245 520L1266 525L1295 524L1300 480L1328 459L1344 467L1326 478L1316 518L1294 559L1279 576L1230 569Z'
const hood='M1248 418L1268 392L1292 376L1316 376L1342 386L1354 398L1348 437L1337 452L1326 460L1296 475L1259 469L1267 458L1253 445L1260 420Z'
function strokeThread(c,line,color,width){
 c.save();c.lineCap='round';c.lineJoin='round';c.lineWidth=width;c.strokeStyle=color
 c.stroke(new Path2D(line));c.restore()
}
function paintHero(c,plates,set,ranks){
 const [cloak,h,w]=set,hat=h-5,weapon=w-10
 const [robeRank,hatRank,armRank]=ranks
 const cloth=dyeColors[cloak]
 if(hat)paint(c,plates[headSources[hat]],headShapes[hat],1.5)
 if(weapon&&armRank===1)paint(c,plates[handSources[weapon]],gearShapes[weapon],1.5)
 // Dye only the red textile, leaving copper, candlelight and leather untouched.
 c.save()
 c.clip(new Path2D(hem+' '+hood))
 if(hat>0)c.clip(new Path2D('M1198 300H1375V590H1198Z '+hatEdges[hat]),'evenodd')
 if(weapon>0&&armRank===1)c.clip(new Path2D('M1198 300H1375V590H1198Z '+gearShapes[weapon]),'evenodd')
 if(cloak!==0)material(c,'M1200 360H1368V590H1200Z',cloth,.95)
 if(robeRank>=2)material(c,hem,cloth,.24,'screen')
 c.restore()
 mantle(c,plates,cloak,robeRank)
 regalia(c,plates,set,ranks)
}
// The same transparent garments as in the armoury, cut at the shoulders
// for the sitting pose. Retain the original hood, bag, arms and firelight.
const wearCache=new Map()
async function loadWear(plates,set,ranks){
 await Promise.all(set.map(async(k,i)=>{
   const rank=ranks[i]
   if(rank===1)return
   const key='realm-g'+k+'-'+(rank-1)+'.webp'
   if(!wearCache.has(key)){
     const image=new Image()
     image.src=key
     wearCache.set(key,image.decode().then(()=>image).catch(e=>{wearCache.delete(key);throw e}))
   }
   plates['wear'+i]=await wearCache.get(key)
 }))
}
function mantle(c,plates,k,n){
 const image=plates.wear0
 if(!image)return
 const borders=[
  ['M1 174H82L128 152L141 108L153 91L180 88L153 67','M0 191H45L66 165L105 148L141 128L151 97L193 89L156 61'],
  ['M0 186H60L100 151L133 127L145 142L154 106L185 91L163 66','M0 191H55L87 164L134 149L151 113L154 96L197 96L158 59'],
  ['M0 176H65L108 161L136 163L151 111L161 98L176 90L148 65','M0 198H42L98 171L121 153L145 149L149 106L157 96L195 95L155 58'],
  ['M0 176H51L104 163L132 157L153 96L187 88L143 55','M0 192H76L91 176L104 155L143 134L156 93L189 90L156 57'],
  ['M0 180H54L109 163L140 158L152 100L188 91L143 60','M0 194H62L84 170L120 157L148 141L154 100L200 92L163 55']
 ]
 c.save()
 c.clip(new Path2D('M1130 440H1380V596H1130Z M1241 484L1250 470L1294 469L1300 482L1295 518L1286 527L1236 521Z'),'evenodd')
 c.translate(1180,393)
 c.clip(new Path2D(borders[k][n-2]+'L110 52L71 67L0 99Z'))
 c.drawImage(image,0,0,200,200)
 c.restore()
 if(n===3)shine(c,1238,555,65,outfits[k][5],.26)
}
function regalia(c,plates,set,ranks){
 const [,h,w]=set,[,hat,arm]=ranks
 function draw(img,x,y,width,height,deg){
   c.save()
   c.translate(x,y)
   c.rotate(deg*Math.PI/180)
   c.drawImage(img,-width/2,-height/2,width,height)
   c.restore()
 }
 if(plates.wear1){
   const image=plates.wear1
   // Keep the rear view of the helmet. Only show its upper crest and rims.
   if(h===5){
     const shade=hat===3?'#ffc93d':'#edb036'
     strokeThread(c,'M1262 437Q1280 456 1312 449L1336 438',shade,3)
     if(hat===3)strokeThread(c,'M1259 424L1275 436L1294 440L1311 437L1337 421',shade,2)
     glimmer(c,1295,444,hat===3?8:4,shade)
   }else if(h===9)draw(image,1306,356,hat===3?111:90,hat===3?88:69,0)
   else if(h===8)draw(image,1303,390,157,120,-3)
   else{
     c.save()
     const top=hat===3&&h===6?333:340
     c.clip(new Path2D('M1200 295H1400V438L1342 416Q1294 437 1257 417L1200 439Z'))
     draw(image,1300,top+63,h===7||hat===3?152:126,129,0)
     c.restore()
   }
 }
 if(plates.wear2){
   const weapon=plates.wear2,shineColor=outfits[w][5]
   if(w===10)draw(weapon,1268,497,arm===3?87:80,arm===3?83:74,6)
   else{
     const tall=arm===3?159:143
     const width=tall*weapon.naturalWidth/weapon.naturalHeight
     draw(weapon,1271,493,Math.min(width,115),tall,w<=12?141:-39)
   }
   if(arm===3)shine(c,1255,485,53,shineColor,.2)
 }
}
function paintCamps(){
 const canvases=[...document.querySelectorAll('canvas[data-camp]')]
 if(!canvases.length)return
 const token=++drawId,set=outfit(),ranks=set.map((k,i)=>visibleGrade(k,i))
 const levels=[...s.build,...s.skills].map(v=>Math.min(v,6)),lv=campLevel()
 const key=levels.join(',')+':'+lv,fullKey=key+':'+set.join(',')+':'+ranks.join(',')
 const draw=()=>{
   for(const canvas of canvases){
     const box=canvas.dataset.camp==='portrait'?[1122,282,353,353]:[0,0,W,H]
     canvas.width=box[2];canvas.height=box[3]
     canvas.getContext('2d').drawImage(finished.canvas,...box,0,0,box[2],box[3])
     canvas.dataset.painted='yes'
   }
 }
 if(lastFrame===fullKey){draw();return}
 const ids=new Set([0,headSources[set[1]-5],handSources[set[2]-10]])
 if(lv>=4||levels.slice(1).some(l=>l>0))ids.add(1)
 const needsSecond=[Infinity,3,3,3,2,4,4,4,3,4,3]
 if(lv>=6||levels.some((l,i)=>l>=needsSecond[i]))ids.add(2)
 const plates={}
 Promise.all([loadWear(plates,set,ranks),...[...ids].map(async id=>{plates[id]=await loadPlate(id)})]).then(()=>{
   if(token!==drawId)return
   if(key!==lastGround){terrain(plates,levels,lv);lastGround=key}
   finished.drawImage(ground.canvas,0,0)
   paintHero(finished,plates,set,ranks)
   lastFrame=fullKey;draw()
 }).catch(e=>{console.error(e);toast('Lagerbild konnte nicht geladen werden. Bitte lade die Seite neu.')})
}
