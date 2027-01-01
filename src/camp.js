const hourlyGold=[1/8,3/8,6/8,9/8]
const buildings=[
 ['Lagerfeuer','Flame',40,hourlyGold[0],'Gold / Std.','Vom Reisigfeuer zur Drachenschale'],
 ['Waldhütte','House',125,hourlyGold[1],'Gold / Std.','Anbau am See und neue Laternen'],
 ['Aussichtsturm','Telescope',280,hourlyGold[2],'Gold / Std.','Wachturm mit leuchtendem Signal'],
 ['Goldmine','Pickaxe',440,hourlyGold[3],'Gold / Std.','Ein Mineneingang am Berghang'],
 ['Steg & Vorratshaus','Warehouse',95,6,'Std. offline','Holzkisten am Ufer'],
 ['Schatzkammer','KeyRound',145,20,'Gold je Tagestruhe','Eine wachsende Schatztruhe']
]
const talents=[
 ['Lesefokus','BookOpen',55,5,'Gold fürs Lesen','Eine Leseecke unter der Tanne'],
 ['Ausdauer','Dumbbell',75,8,'Gold für Sport','Eine Zielscheibe zum Trainieren'],
 ['Pflegeroutine','Flower2',65,3,'Gold je Pflegequest','Ein blühender Kräutergarten'],
 ['Lernkunst','GraduationCap',90,10,'XP für Lernen & Trading','Ein Fernrohr auf dem Felsvorsprung'],
 ['Scharfsinn','Gem',120,2,'Gold je Tagesrätsel','Kristalle in der Felswand']
]
const caps=[0,1,2,4,6,9,12,16,21,27]
const sum=a=>a.reduce((n,x)=>n+x,0)
const upgrades=()=>sum(s.build)+sum(s.skills)
const campLevel=()=>caps.filter(v=>v<=upgrades()).length
const goldBonus=id=>({read:5*s.skills[0],sport:8*s.skills[1],am:3*s.skills[2],pm:3*s.skills[2]})[id]||0
const xpBonus=id=>['study','market'].includes(id)?s.skills[3]*10:0
const chestGold=()=>100+s.build[5]*20
const offlineHours=()=>24+6*s.build[4]
function normalize(){
 updateQuestPlan()
 s.realm??=blankRealm()
 if(typeof blankCoast==="function")s.coast??=blankCoast()
 completeInventory(s)
}
// Backup imports, older tabs and the sync baseline may predate the shop.
function completeInventory(v){
 if(v.build.length===3)v.build=[...v.build,0,0,0]
 v.skills??=[0,0,0,0,0]
 v.forge??=Array(15).fill(1)
 v.owned??=[0,5,10]
 v.worn??=[0,5,10]
 return v
}
function validateGame(x){
 const ints=a=>Array.isArray(a)&&a.every(n=>Number.isSafeInteger(n)&&n>=0)
 if(x.forge!==undefined&&(!ints(x.forge)||![15,20].includes(x.forge.length)||x.forge.some(n=>n<1||n>3)))throw Error()
 if(!ints(x.build)||x.skills&&(!ints(x.skills)||x.skills.length!==5))throw Error()
 if(x.owned&&(!ints(x.owned)||x.owned.some(i=>!goods[i]||i>=18&&x.forge?.length!==20)))throw Error()
 if(x.worn&&(!ints(x.worn)||x.worn.length!==3||x.worn.some((v,i)=>!x.owned.includes(v)||slot(v)!==i)))throw Error()
 for(let d of Object.values(x.days)){
   if(d.oracle!==undefined&&typeof d.oracle!=='boolean')throw Error()
   if(!ints(Object.values(d.done))||!ints(Object.values(d.gold||{}))||!ints(Object.values(d.puzzles||{}))||d.chestGold!==undefined&&!ints([d.chestGold]))throw Error()
 }
}
let skillTab=0
function upgradeText(step,unit,from,to){
 const current=incomeText(step*from)
 return (to===undefined?'+'+current:current+' → '+incomeText(step*to))+' '+unit
}
function costs(i,g=0){return Math.round((g?talents:buildings)[i][2]*1.65**(g?s.skills:s.build)[i])}
function shop(){
 let g=skillTab,items=g?talents:buildings
 return '<div class="flex between"><h2>Lager ausbauen</h2><span class="count">Stufe '+campLevel()+' / 10</span></div>'+
 '<div class="tabs">'+['Gebäude','Fähigkeiten'].map((t,i)=>btn('skillTab='+i+';render()',ic(i?'Sparkles':'House',17)+t,g===i?'on':'')).join('')+'</div><div class="shop">'+
 items.map(([name,icon,price,step,unit,info],i)=>{
   let n=(g?s.skills:s.build)[i],amount=costs(i,g),max=n>=6
   return '<div class="row"><span class="tile up'+i+'">'+upgradeIcon(g,i)+'</span><div class="info"><h3>'+name+' <span class="mini xp">St. '+n+'</span></h3><div class="upgrade">'+upgradeText(step,unit,n,max?undefined:n+1)+'</div><button class="previewBuild" onclick="compareUpgrade('+i+','+g+')" aria-label="'+name+' vergleichen">'+ic('Eye',15)+(max?'Vergleichen':'Vorschau')+'</button></div>'+
   btn('buy('+i+','+g+')',max?ic('Check',15)+'Max.':ic('ArrowUp',15)+coin(amount),s.money>=amount&&!max?'primary':'soft',max||s.money<amount)+'</div>'
 }).join('')+'</div>'
}
function campSummary(){
 const n=campLevel()
 return '<div class="card bonus"><div class="flex between"><h3>Dein Lager</h3>'+ic('TentTree',24)+'</div><div class="campLv">Stufe '+n+'</div>'+bar(n===10?1:upgrades()-caps[n-1],n===10?1:caps[n]-caps[n-1])+'<p>'+(n===10?'Höchste Lagerstufe erreicht!':'Noch '+(caps[n]-upgrades())+(caps[n]-upgrades()===1?' Ausbau':' Ausbauten')+' bis Stufe '+(n+1)+'.')+'</p>'+btn('panorama()',ic('Eye',16)+'Lager ansehen','soft wide')+'</div><div class="card"><h3>Deine Boni</h3><div class="line"></div>'+
 [['Gold pro Stunde',incomeText()],['Offline-Zeit',offlineHours()+' Std.'],['Gold pro Truhe',chestGold()],['Gebäudestufen',sum(s.build)+' / 36'],['Fähigkeitsstufen',sum(s.skills)+' / 30']].map(([a,b])=>'<p class="flex between">'+a+'<b class="xp">'+b+'</b></p>').join('')+'</div>'
}
function buy(i,g=0){
 let levels=g?s.skills:s.build,amount=costs(i,g),n=campLevel()
 tick()
 if(!Number.isFinite(amount)||s.money<amount||levels[i]>=6)return
 s.money-=amount;levels[i]++
 finish((g?talents:buildings)[i][0]+' auf Stufe '+levels[i]+(campLevel()>n?' · Lagerstufe '+campLevel()+'!':'!'))
 const focus=$('hero').querySelector('.u'+(g?i+6:i))
 if(focus&&!matchMedia('(prefers-reduced-motion: reduce)').matches)focus.animate([{opacity:.9},{opacity:0}],{duration:900})
 if(tab===0||$('hero').getBoundingClientRect().bottom<125||innerWidth<700||i===3&&!g)compareUpgrade(i,g,true)
}
// The comparison is drawn on a separate canvas, without touching saves or income.
const lakeStages = [
  ['Lagerfeuer','Kleines Reisigfeuer','Holzscheite auf der Wiese','Feuerring aus Feldsteinen','Grillrost über der Glut','Kessel am Dreibein','Feuerschale auf Bronzefüßen','Feuerschale mit zwei Drachenköpfen'],
  ['Waldhütte','Unterstand aus Holz','Blockhütte mit Strohdach','Blaue Schindeln und Blumengiebel','Dachgaube und gestreifte Markise','Blumenbalkon über dem Eingang','Obergeschoss mit Geweih und zwei Gauben','Buntglasrosette im goldverzierten Giebel'],
  ['Aussichtsturm','Freie Anhöhe','Aussichtsplattform mit Leiter','Überdachter Hochsitz mit Fahne','Gemauerter Sockel','Runder Steinturm mit offener Galerie','Blaues Spitzdach und rote Banner','Geflügelte Wetterfahne und Wappen'],
  ['Goldmine','Unerschlossener Felshang','Höhle mit Spitzhacke','Holzportal mit Schienen und Lore','Verstärkte Balken und Bergwerkszeichen','Steinbogen mit goldenen Spitzhacken','Seilzug mit Förderkübel','Förderrad und goldverzierte Lore'],
  ['Steg & Vorratshaus','Anlegepfosten','Ruderboot und Holzplanken','Anlegepfosten und Laterne','Seilgeländer und Fass','Überdachter Lagerplatz','Mast, Winde und Frachtkisten','Segelboot und Ladekran'],
  ['Schatzkammer','Leere Veranda','Holzkiste unter dem Vordach','Gebogener Deckel mit Messingbändern','Silberne Eisenbeschläge','Truhe mit rotem Deckel und Goldschloss','Goldbänder mit blauem Juwel','Goldverzierung mit Smaragdverschluss'],
  ['Lesefokus','Baumstumpf','Ein Buch auf dem Baumstumpf','Offenes Buch bei Laternenlicht','Lesepult mit Bücherstapel','Bücherfach mit Kerze','Schreibpult mit Tinte und Feder','Bibliothek im Baum mit Kerzen und Goldverzierungen'],
  ['Ausdauer','Freie Lichtung','Strohziel am Waldrand','Zielscheibe mit zwei Pfeilen','Pfeilständer neben der Scheibe','Schutzwand mit Bogen und Köcher','Überdachter Schießstand mit Schild','Wimpel, Ziergiebel und goldener Bogen'],
  ['Pflegeroutine','Gras neben der Hütte','Zwei Kräutertöpfe','Kräuterbeet mit Gießkanne','Flechtzaun und Wiesenblumen','Lattenzaun mit Blumenampel','Bewachsenes Rankgitter','Rosenbogen über dem Lavendel'],
  ['Lernkunst','Aussichtspunkt','Handfernrohr auf dem Fels','Messingfernrohr auf einem Stativ','Nachtblaues Fernrohr mit goldenem Stern','Silbernes Fernrohr mit Sternenkarte','Verziertes Fernrohr mit Stellrad','Sternwarte mit Himmelsringen'],
  ['Scharfsinn','Felswand','Ein Kristall in der Felswand','Gruppe aus Bergkristallen','Gravierter Steinsockel','Bronzearme und kleines Zahnrad','Geschliffener Diamant in Goldfassung','Schwebender Kristall im Zahnradbogen']
]
const detailSizes=[285,550,300,342,424,150,380,301,325,246,216]
async function compareUpgrade(i,g,after=false){
 const index=g?i+6:i
 const [name,,,step,unit]=(g?talents:buildings)[i]
 const levels=[...s.build,...s.skills],n=levels[index],before=after||n===6
 const lower=before?n-1:n,upper=lower+1,price=costs(i,g)
 const [cx,cy]=focuses[index],w=detailSizes[index],h=Math.round(w*(index===9?.65:.78))
 const left=Math.round(Math.min(W-w,Math.max(0,cx-w/2))),top=Math.round(Math.min(H-h,Math.max(0,cy-h/2)))
 const toggle=[lower,upper].map((level,j)=>'<button aria-pressed="'+(level===n)+'" onclick="switchView('+j+')">'+(level===n?'Aktuell':before?'Vorher':'Vorschau')+' · St. '+level+'</button>').join('')
 const action=before?btn('modal.close();panorama()',ic('Eye',16)+'Ganzes Lager','soft wide'):
 btn('buy('+i+','+g+')',s.money<price?'Noch '+(price-Math.floor(s.money))+' Gold nötig':'Ausbauen · '+price+' Gold','primary wide',s.money<price)
 modal.classList.remove('panorama')
 show(name,'<div class="detailCrop">'+[lower,upper].map(level=>'<canvas aria-label="'+name+' · Stufe '+level+'" data-caption="'+lakeStages[index][level+1]+'" width="'+w+'" height="'+h+'" '+(n===level?'':'hidden')+'></canvas>').join('')+'</div><div class="gradeBar compare">'+toggle+'</div><p class="stageName" aria-live="polite">'+lakeStages[index][n+1]+'</p><p class="xp">'+upgradeText(step,unit,lower,upper)+'</p>'+action)
 const holder=modal.querySelector('.detailCrop')
 const {set,ranks}=heroLook()
 try{
   const pair=[lower,upper].map(level=>levels.map((value,k)=>k===index?level:value))
   const [images,gear]=await Promise.all([lakeImages(...pair),index===0?outfitImages(set,ranks):null])
   if(!holder.isConnected||!modal.open)return
   const frame=surface(W,H)
   for(const [j,canvas] of Array.from(holder.children).entries()){
     terrain(images,pair[j],frame)
     if(gear)paintSitter(frame,gear,set,ranks)
     canvas.getContext('2d').drawImage(frame.canvas,left,top,w,h,0,0,w,h)
     canvas.dataset.painted='yes'
   }
   frame.canvas.width=1
 }catch(err){
   console.error(err)
   if(holder.isConnected)holder.textContent='Vorschau konnte nicht geladen werden.'
 }
}
function switchView(k){
 modal.querySelectorAll('.detailCrop canvas').forEach((el,j)=>{
   el.hidden=j!==k
   if(j===k)modal.querySelector('.stageName').textContent=el.dataset.caption
 })
 modal.querySelectorAll('.compare button').forEach((el,j)=>el.setAttribute('aria-pressed',j===k))
}
const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const position=(x,y,w,h,W0=W,H0=H)=>'left:'+100*x/W0+'%;top:'+100*y/H0+'%;width:'+100*w/W0+'%;height:'+100*h/H0+'%;'
function glint(x,y,d,i,cls='glint'){
 return '<i class="'+cls+'" style="'+position(x,y,d,d,...(tab===3?[2172,724]:[]))+'animation-delay:-'+i*.73+'s"></i>'
}
function decorations(){
 const n=campLevel()
 let v=seq(n-1,i=>glint(538+i*109%550,27+i*37%102,2+i%3,i))
 if(n>=3)v+=seq(Math.floor(n/3),i=>'<i class="comet" style="'+position(621+i*174,52+i*12,98,2)+'animation-delay:-'+(3+i*5.2)+'s"></i>')
 const fire=s.build[0]
 v+=seq(3+fire*2,i=>glint(963+(i*19)%35-16,(fire?660:698)-(i*29%36),2+i%3,i,'cinder'))
 return v+[...s.build,...s.skills].map((level,i)=>{
   if(!level)return ''
   return '<i class="upgradeLight u'+i+'" data-tier="'+level+'" style="'+position(...lakeFocus[i])+'"></i>'
 }).join('')
}
function landscape(cave=false){
 return cave?'<div class="world scene3"><canvas data-camp="cave" aria-label="Deine Figur in der Rätselhöhle"></canvas>'+seq(10,i=>glint(1480+i*83%240,142+i*77%182,2+i%4,i))+'</div>':
 '<div class="world campView">'+(tab<2?campDoors():'')+'<canvas data-camp="panorama" aria-label="Dein Lager am See"></canvas>'+decorations()+'</div>'
}
function panorama(i,g){
 modal.classList.add('panorama')
 show(i===undefined?'Dein Lager · Stufe '+campLevel():(g?talents:buildings)[i][0]+' · Stufe '+(g?s.skills:s.build)[i],'<div class="viewAll">'+landscape()+'</div>')
 paintCamps()
 const el=modal.querySelector('.viewAll .u'+(g?i+6:i))
 if(el&&!matchMedia('(prefers-reduced-motion: reduce)').matches)el.animate([{opacity:.9},{opacity:0}],{duration:900})
}
function drawHero(){
 if(tab!==3)return lakeHero()
 $('hero').className='hero caveHero'
 $('hero').innerHTML='<div class="canvasFrame">'+landscape(true)+'</div><div class="shade"></div><div class="profile"><div class="level">'+ic('Gem',17)+' Tagesrätsel</div><h1>Rätselhöhle</h1><div class="flex between"><span>'+solved(today())+' / 9 gelöst</span>'+coin(puzzleGold(today())+' Gold')+'</div>'+bar(solved(today()),9)+'</div>'
}
