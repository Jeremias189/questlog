// Shared by the adventure and the read-only preview.
const asset=name=>{
 const aliases={lauf:'realm-walk',kamin:'realm-abend',steg:'realm-steg'}
 return (aliases[name]||(/^realm-(b|g([0-9]|1[0-4])-)/.test(name)?name:'sturm-'+name))+'.webp'
}
const icon=(name,size=42)=>'<img src="'+asset(typeof name==='number'?'i'+name:name)+'" class="ic" style="--i:'+size+'px" alt="">'
const im=(k,alt)=>'<img data-scene="'+k+'" class="wide" src="'+asset(k)+'" alt="'+alt+'">'
const art=(img,css,show)=>!show?'':'<img class="artlayer '+css+' visible" src="'+asset(img)+'" alt="">'
// A cached roof or bridge can arrive before the coast, particularly while
// the character is being dressed. Reveal these layers with the background.
document.addEventListener('load',event=>{
 if(event.target.matches?.('img[data-scene]'))event.target.classList.add('baseReady')
},true)
const buildings=[
 ['Leuchtturm',1,'Öllaterne','Sternenlinse',340,'Der goldene Lichtkegel trifft das Tor im Meer. Vor einer Überfahrt siehst du, welches Andenken an der nächsten Küste wartet.'],
 ['Werft',2,'Ruderboot','Drachenboot',280,'Am Steg entsteht eine überdachte Werft. Das neue Segelboot erreicht die Wrackbucht.'],
 ['Brücke',10,'Seilbrücke','Laternenbrücke',220,'Vier aktive Tage ergeben ein Sternbild. Für Schuppen zählt der höhere Stand aus Sternbildern und Reisegruppen.'],
 ['Schmiede',9,'Küstenhütte','Gezeitenschmiede',390,'Aus der Hütte wird eine offene Schmiede. Hier wechselst du zwischen drei vorbereiteten Ausrüstungen und vergleichst ihre Kampfwerte.']
]
const furnitureInfo=[
 ['Bett',7,['Seefahrerkoje','Mondbett','Sternenbett'],['Eine warme Koje gehört zum Einzug. Das Bett bleibt jederzeit auswählbar.','Erledige an fünf Tagen die Abendpflege. Das Mondbett zeigt dir beim Aufwachen die nächste Etappe deiner Reise.','Öffne zwölf Tagestruhen. Mit der Laternenbrücke kannst du hier deine Wochensterne ansehen.']],
 ['Kartentisch',5,['Reisetisch','Kapitänstisch','Sternwarte'],['Die erste Seekarte liegt schon bereit. Hier planst du deine Route.','Löse fünf Lichtpfade. Das Fernrohr zeigt die mögliche Beute der Wrackbucht.','Schließe drei Seereisen ab und löse ein schweres Sternenecho. Das Planetenmodell zeigt deine gesammelten Sternbilder.']],
 ['Kamin',6,['Steinkamin','Kachelofen','Drachenfeuer'],['Der Kamin wärmt das Zimmer über dem Meer. Auch die Grundstufe darf dauerhaft bleiben.','Lies an fünf Tagen jeweils 20 Seiten. ','Besiege Nerath auf Sturm. Die Flamme leuchtet blau.']]
]
const roomPrices=[0,120,280]
const islandLayers=built=>art('camp2','light',built[0])+art('isle','ship',built[1])+art('isle','road',built[2])+art('isle','forge',built[3])
const roomLayers=levels=>['bed','desk','hearth'].map((cls,j)=>art('room'+(levels[j]+1),cls,levels[j])).join('')
function hotspots(room,make){
 // Percentages stay on the same landmark at every screen size, including the new roofs.
 const areas=room?[[2,37,28,57],[31,33,32,46],[67,23,18,53]]:
   [[70,0,12,46],[0,32,27,57],[50,49,24,24],[82,21,16,34]]
 return areas.map((rect,i)=>make(i,...rect)).join('')
}

// A closer look at the same artwork. The boxes are in the 1962 x 802 scene,
// never in screen pixels. Every stage uses the same camera and neighbours.
const coastCuts=[[1278,0,458,439],[0,216,575,551],[940,278,568,493],[1475,77,487,423]]
const roomCuts=[[0,283,599,515],[596,219,665,447],[1242,138,492,539]]
function sceneCut([x,y,w,h],images){
 return '<span class="cut" aria-hidden="true" style="aspect-ratio:'+w+'/'+h+'">'+
   '<span class="media" style="width:'+1962/w*100+'%;height:'+802/h*100+'%;left:'+-x/w*100+'%;top:'+-y/h*100+'%">'+images+'</span></span>'
}

function showAtlas(root,room,initial,index=0,paint=()=>{}){
 // This copy belongs only to the preview. No purchases, saves or unlock calls.
 const levels=initial.slice()
 const items=room?furnitureInfo:buildings
 const presets=room?['Stufe 1','Stufe 2','Stufe 3']:['Anfang','Ausgebaut']
 const layers=room?roomLayers:islandLayers
 const base=im(room?'room1':'camp','')
 const get=s=>root.querySelector(s)
 const each=(s,fn)=>root.querySelectorAll(s).forEach(fn)
 const targets=hotspots(room,(i,l,t,w,h)=>'<button class="spot" data-focus="'+i+'" aria-label="'+items[i][0]+' vergleichen" style="left:'+l+'%;top:'+t+'%;width:'+w+'%;height:'+h+'%"></button>')
 root.classList.toggle('inside',room)
 root.innerHTML='<div class="presets" role="group" aria-label="Alle Stufen gemeinsam ändern"><b>'+(room?'Alle Möbel':'Ganze Insel')+'</b>'+
   presets.map((s,i)=>'<button data-all="'+i+'">'+s+'</button>').join('')+'</div>'+
   '<div class="media panorama">'+base+'<div class="plates"></div>'+targets+'</div>'+
   '<div class="places" role="group" aria-label="Detail auswählen">'+items.map(([name,pic],i)=>'<button data-focus="'+i+'">'+icon(pic,32)+name+'</button>').join('')+'</div>'+
   '<div class="versions" role="group" aria-label="Einzelne Stufe im Bild ausprobieren"></div>'+
   '<small class="atlasHint">Tippe auf ein Detailbild, um nur dieses '+(room?'Möbelstück':'Bauwerk')+' zu ändern. Die Vorschau kostet kein Gold.</small>'
 function draw(newCuts){
   const current=items.map((item,j)=>room?item[2][levels[j]]:item[2+levels[j]]).join(', ')
   get('.panorama .wide').alt=(room?'Turmzimmer':'Sturmwacht')+' mit '+current
   const plates=get('.plates'),next=layers(levels)
   if(plates.innerHTML!==next)plates.innerHTML=next
   if(newCuts){
     const item=items[index],names=room?item[2]:item.slice(2,4)
     const crop=(room?roomCuts:coastCuts)[index]
     get('.versions').innerHTML=names.map((name,i)=>{
       const sample=levels.slice()
       sample[index]=i
       const price=room?roomPrices[i]:i*item[4]
       return '<button data-level="'+i+'">'+sceneCut(crop,base+layers(sample))+
         '<b>'+name+'</b><small>'+(price?icon(8,18)+price+' Gold':'Grundstufe')+'</small></button>'
     }).join('')
   }
   each('[data-all]',el=>el.setAttribute('aria-pressed',levels.every(n=>n===+el.dataset.all)))
   each('[data-focus]',el=>el.setAttribute('aria-pressed',index===+el.dataset.focus))
   each('[data-level]',el=>el.setAttribute('aria-pressed',levels[index]===+el.dataset.level))
   paint()
 }
 root.onclick=e=>{
   const el=e.target.closest('button')
   if(!el)return
   if(el.hasAttribute('data-all'))levels.fill(+el.dataset.all)
   else if(el.hasAttribute('data-focus'))index=+el.dataset.focus
   else if(el.hasAttribute('data-level'))levels[index]=+el.dataset.level
   else return
   draw(!el.hasAttribute('data-level'))
 }
 draw(true)
}
