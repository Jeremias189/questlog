const goods=[
 ['Glutrot',0,'#651435','#bf243a','#ff5e39',0],
 ['Waldläufer',65,'#09433c','#118862','#6def96',145],
 ['Nachtfrost',90,'#103378','#2860da','#70d7ff',-133],
 ['Amethyst',125,'#451986','#873be2','#e1a1ff',-71],
 ['Sonnengold',200,'#903114','#ed8e10','#ffef66',54],
 ['Kapuze',0],['Eisenhelm',80],['Wikingerhelm',150],['Zauberhut',180],['Sonnenkrone',340],
 ['Wanderrucksack',0],['Bronzeschwert',70],['Frostklinge',135],['Mondstab',190],['Sonnenaxt',260]
]
// 15–17 are the three existing pieces bought with scales.
goods[18]=['Titanenrüstung',450]
goods[19]=['Schwarze Diamantkrone',480]
const slot=i=>i>=18?i-18:Math.floor(i/5)
let gearTab=0,previewItem=null
const outfit=()=>s.worn.map((item,k)=>tab===4&&previewItem!==null&&slot(previewItem)===k?previewItem:item)
let tryGrade=null
const grade=k=>s.forge[k]||1
const grades=['','Basis','Veredelt','Legendär']
const visibleGrade=(k,i)=>tab===4&&gearTab===i&&tryGrade!==null?tryGrade:grade(k)
const forgeCost=(k,n)=>k>=18?goods[k][1]*(n===2?.5:1):Math.round((55+goods[k][1]*.35)*(n===2?1:2.1)/5)*5
