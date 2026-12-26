const goods=[
 ['Glutrot',0,'#651435','#bf243a','#ff5e39',0],
 ['Waldläufer',65,'#09433c','#118862','#6def96',145],
 ['Nachtfrost',90,'#103378','#2860da','#70d7ff',-133],
 ['Amethyst',125,'#451986','#873be2','#e1a1ff',-71],
 ['Sonnengold',200,'#903114','#ed8e10','#ffef66',54],
 ['Kapuze',0],['Eisenhelm',80],['Wikingerhelm',150],['Zauberhut',180],['Sonnenkrone',340],
 ['Wanderrucksack',0],['Bronzeschwert',70],['Frostklinge',135],['Mondstab',190],['Sonnenaxt',260]
]
const slot=i=>Math.floor(i/5)
let gearTab=0,previewItem=null
const outfit=()=>s.worn.map((item,k)=>tab===4&&previewItem!==null&&slot(previewItem)===k?previewItem:item)
// Cloth dyes keep the same shadows and gold trim in the portrait and panorama.
const dyes=['','hue-rotate(143deg) brightness(1.39) saturate(.72)','hue-rotate(-128deg) brightness(1.27) saturate(1.13)','hue-rotate(-65deg) brightness(1.15)','sepia(.92) saturate(3.2) brightness(1.55)']
function tint(cloak,points){
 if(!cloak)return ''
 return '<i class="dyed" style="clip-path:polygon('+points+');filter:'+dyes[cloak]+'"></i>'
}
function gear(asset,x,y,w,h,angle=0){
 return '<i class="wearable" style="left:'+x+'%;top:'+y+'%;width:'+w+'%;height:'+h+'%;transform:rotate('+angle+'deg)">'+decal('armour',asset)+'</i>'
}
function equipment(set,x,y,headWidth,hRatio){
 const [,hat,weapon]=set
 let items=''
 // Coordinates here are in multiples of the hood width. Tilt each item about its centre.
 function layer(asset,dx,dy,width,height,angle=0){
   const w=width*headWidth,h=height*headWidth*hRatio
   return gear(asset,x+dx*headWidth-.5*w,y+dy*headWidth*hRatio-.5*h,w,h,angle)
 }
 if(weapon!==10){
   const idx=weapon-3
   const [,,w,h]=plates.armour[2][idx]
   const scale=weapon===13?1.43:weapon===14?1.16:1.37
   items+='<i class="backgear">'+layer(idx,-.47,.62,scale*w/h,scale,weapon<=12?142:-37)+'</i>'
 }
 if(hat!==5){
   const [dx,dy,w,h,rotate]=[
     [-.045,-.13,1.02,.91,-4],
     [-.04,-.16,1.27,.99,-3],
     [-.075,-.29,1.43,1.13,-6],
     [0,-.32,.93,.69,-6]
   ][hat-6]
   items+=layer(hat-6,dx,dy,w,h,rotate)
 }
 return items
}
function portrait(set){
 // Keep the leather, hair, straps, boots and skin in their original palette.
 const cape='0% 0%,76% 0%,76% 26%,78% 30%,74% 35%,75% 45%,68% 42%,65% 52%,62% 60%,58% 69%,54% 78%,35% 78%,32% 86%,0% 86%,0% 46%,36% 46%,37% 56%,41% 60%,55% 60%,58% 57%,58% 46%,61% 40%,66% 37%,60% 38%,56% 44%,46% 44%,46% 42%,42% 42%,41% 45%,0% 45%'
 return '<span class="avatar" aria-hidden="true"><i class="traveler">'+tint(set[0],cape)+'</i>'+equipment(set,51.9,29.3,36,1.04)+'</span>'
}
function caveOutfit(){
 const set=outfit(),[cloak,hat,arm]=set.map(grade)
 const bounds=[[1095,387],[1099,379],[1118,354],[1134,347],[1155,347],[1174,356],[1181,370],[1176,395],[1178,418],[1172,421],[1181,432],[1168,436],[1161,453],[1158,481],[1143,505],[1123,522],[1087,528],[1068,513],[1054,508],[1048,520],[1047,505],[1059,492],[1091,476],[1113,480],[1136,479],[1142,471],[1142,437],[1160,424],[1137,434],[1104,434],[1109,422],[1100,408],[1106,388]]
 const cape=bounds.map(([x,y])=>x/21.72+'% '+y/7.24+'%').join(',')
 const color=['','transparent','#ffd571','#70f6fc']
 const seam=(rank,path,rune)=>rank<2?'':'<path d="'+path+(rank===3?rune:'')+'" stroke="'+color[rank]+'" stroke-width="3.5" style="filter:drop-shadow(0 0 6px '+color[rank]+')"/>'
 const embroidery=seam(cloak,'M1055 500L1078 511L1091 520L1116 515L1139 501','M1102 488L1111 496L1104 506L1095 497Z')+
   (set[1]===5?seam(hat,'M1102 395Q1131 409 1174 394','M1137 391L1144 400L1137 408L1130 400Z'):'')+
   (set[2]===10?seam(arm,'M1086 455H1134','M1085 462L1087 474H1126L1130 461'):'')
 return tint(set[0],cape)+'<svg class="seams" aria-hidden="true" viewBox="0 0 2172 724" fill="none">'+embroidery+'</svg><i class="caveGear head'+hat+' arm'+arm+'">'+equipment(set,52.46,53.35,4.32,3)+'</i>'
}
let tryGrade=null
const grade=k=>s.forge[k]||1
const grades=['','Basis','Veredelt','Legendär']
const visibleGrade=(k,i)=>tab===4&&gearTab===i&&tryGrade!==null?tryGrade:grade(k)
const forgeCost=(k,n)=>Math.round((55+goods[k][1]*.35)*(n===2?1:2.1)/5)*5
