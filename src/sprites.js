// Source rectangles in pixels. The art stays on shared transparent sheets at all screen sizes.
const plates={
 potions:[400,200,[[26,12,148,180],[226,12,148,180]]],
 supplies:[1448,1086,[
 [10,12,365,333],[379,41,338,285],[729,86,352,242],[1090,44,340,295],
 [10,370,356,312],[380,364,335,327],[729,362,348,324],[1090,374,349,315],
 [42,692,292,380],[380,725,307,345],[723,779,362,254],[1087,768,350,264]]],
 armour:[1448,1086,[
 [54,23,291,277],[372,4,345,300],[716,2,357,301],[1086,14,330,276],
 [51,344,274,279],[364,324,349,301],[714,329,353,294],[1084,333,334,280],
 [94,627,204,435],[435,630,220,425],[806,624,171,438],[1094,637,291,426]]],
 jewels:[1254,1254,[
 [22,15,279,285],[329,18,280,279],[642,10,285,291],[957,14,276,271],
 [9,305,302,314],[320,339,301,268],[651,310,240,311],[938,311,305,302],
 [22,641,278,273],[313,647,308,265],[631,627,303,296],[939,620,312,296],
 [6,942,301,302],[316,931,291,313],[618,935,311,319],[936,933,315,317]]]
}
function decal(sheet,i){
 const [width,height,coords]=plates[sheet], [x,y,w,h]=coords[i]
 return '<i aria-hidden="true" class="cut '+sheet+'" style="background-size:'+100*width/w+'% '+100*height/h+'%;background-position:'+100*x/(width-w)+'% '+100*y/(height-h)+'%"></i>'
}
function sprite(sheet,i,side){
 const [,,w,h]=plates[sheet][2][i]
 return '<span class="sprite" style="--side:'+side+'px;--ratio:'+w/h+';width:'+Math.min(1,w/h)+'em;height:'+Math.min(1,h/w)+'em">'+decal(sheet,i)+'</span>'
}
// These small, transparent sprites are also used inside Sturmwacht. The large
// atlas is fetched only by views that need the remaining unique illustrations.
const smallSprites={sword:'sword',coin:'i8',fire:'flamme',star:'star',book:'book',gym:'sport',drop:'care',learn:'i5',chart:'trade',chest:'chest'}
function art(k,size=34){
 // Same two sprites as ground6.png, packaged separately for the lake shortcuts.
 if(k==='cabin'||k==='compass')return '<img class="sprite miniArt" style="--side:'+size+'px" width="'+size+'" height="'+size+'" src="lager-'+(k==='cabin'?'huette':'kompass')+'.webp" alt="">'
 if(smallSprites[k])return '<img class="sprite miniArt" style="--side:'+size+'px" width="'+size+'" height="'+size+'" src="sturm-'+smallSprites[k]+'.webp" alt="">'
 if(k==='sunPotion'||k==='moonPotion')return sprite('potions',k==='sunPotion'?0:1,size)
 return sprite('jewels',['sword','coin','fire','star','book','gym','drop','learn','chart','chest','opened','cabin','runes','compass','sky','cup'].indexOf(k),size)
}
function upgradeIcon(g,i){
 if(!g&&i<2)return art(i?'cabin':'fire',39)
 return sprite('supplies',(g?[4,3,7,5,6]:[0,0,8,0,1,2])[i],43)
}
