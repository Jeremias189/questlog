function campDoors(){
 const spots=lakeHits.map((box,index)=>{
   const skill=index>=6?1:0,i=index-skill*6
   const [name]=(skill?talents:buildings)[i]
   let label=name+' ausbauen',action='compareUpgrade('+i+','+skill+')'
   if(tab===0&&index===1){label='Waldhütte betreten';action="travel('home')"}
   if(tab===0&&index===4){label='Zum Steg';action="travel('steg')"}
   const cls=({0:'campFire',1:'campDoor',4:'campDock'})[index]||'campSpot'
   return b('modal.close();'+action,'',cls,'style="'+position(...box)+'" title="'+label+'" aria-label="'+label+'"')
 }).join('')
 return spots+b('modal.close();go(4)','','campMan','aria-label="Ausrüstung wechseln" title="Ausrüstung wechseln" style="'+position(700,581,174,212)+'"')
}
function backCamp(){return b('go(0)',ic('TentTree')+'Zum Lager')}
function heading(label,action=backCamp()){return '<div class="heading line"><h1>'+label+'</h1>'+action+'</div>'}
function pier(){
 return heading('Am Steg')+
 '<div class="scene pic-steg">'+travelerScene(0)+sparks(0,14+s.build[4]*4)+'<div class="ribbon">Steg · Stufe '+s.build[4]+'</div>'+b("travel('map')",'','paper','aria-label="Pergament auf der Kiste öffnen"')+'</div>'+
 coastLinks()+'<div class="launch line">'+art('compass',44)+'<span><strong>Die Nachtlande</strong><small>Tippe auf die Karte neben dem Boot.</small></span>'+
 b("travel('map')",'Weltkarte öffnen','primary')+'</div><div class="places">'+
 mons.map((m,i)=>b('intro('+i+')','<span class="landscape pic-b'+(i+1)+'">'+travelerScene(i+1)+'</span>'+m.arena,'beast')).join('')+'</div>'
}
const pic=(name,cls='token')=>'<img class="'+cls+'" src="realm-'+name+'.webp" alt="">'
const secretSlot=[[5,8],[5,6],[5,7],[4,5],[5,9]]
const prizeSlot=[[-1,-1,-1,-1,-1],[-1,-1,-1,-1,-1],[-1,-1,-1,-1,-1,2],[-1,-1,-1,-1,-1],[-1,0,9,3,6],[-1,1,4,5,7,8]]
const rooms=[
 decor.map(x=>x[1]),decor.map(x=>x[2]),['Schreibtisch','Rüstkammer','Kräuterregal','Schneekugel','Zaubertisch','Sternwarte'],
 ['Sternenteppich','Drachenteppich','Moosteppich','Frostteppich','Mondteppich'],
 ['Kein Begleiter','Minidrache','Moosling','Wolfswelpe','Mondkatze',treasures[3]],
 ['Freier Platz','Magisches Bücherregal','Magische Kristallkugel','Alchemietisch','Handelszimmer','Goldener Thron',treasures[1],treasures[2],treasures[0],treasures[4]]
]
const roomTabs=['Bett','Kamin','Tisch','Teppich','Begleiter','Schätze']
const petId=(j,k)=>secretSlot.findIndex(([a,z])=>j===a&&k===z)
const unlockedPrize=i=>s.realm.awards.includes(i)
function available(j,k){
 if(!k)return true
 const sec=petId(j,k)
 if(sec>=0)return s.realm.secrets.includes(sec)
 const p=prizeSlot[j][k]
 return p>=0?unlockedPrize(p):beatBoss(k-1)
}
function itemHint(j,k){
 if(available(j,k))return k?'Freigeschaltet':'Grundausstattung'
 if(petId(j,k)>=0)return 'Geheimer Schatz'
 const p=prizeSlot[j][k]
 return p>=0?prizes()[p][2]:'Besiege '+mons[k-1].name+' · '+mons[k-1].arena+'.'
}
function styleArt(j,k){
 if(!k&&j>=4)return ic('X',24)
 const sec=petId(j,k)
 if(sec>=0)return pic('v'+sec)
 if(j===5)return pic(['','u0','u1','v6','v7','v8'][k])
 if(j===4)return pic('pet'+k)
 if(j===3)return pic('mat'+k,'matSample')
 if(j===2&&k===5)return pic('niche0','thumb')
 return '<i class="thumb pic-slot'+k+j+'"></i>'
}
let skyMode=0,shownSun=true,roomDraft=null,roomSlot=0
const sunUp=()=>new Date().getHours()>=6&&new Date().getHours()<19
const currentRoom=()=>roomDraft||s.realm.room
function trySet(k){
 travel('home')
 roomSlot=0
 roomDraft=[k,k,k,k,k,s.realm.room[5]]
 render()
}
function tryPiece(j,k){
 if(!rooms[j]?.[k])return
 if(j===5&&k&&!deskTreasures.includes(k))return openTreasure(k)
 if(page!=='home'||tab!==5)travel('home')
 closePop()
 roomSlot=j
 roomDraft=[...currentRoom()]
 roomDraft[j]=k
 render()
}
function roomSave(){
 if(!roomDraft)return
 const draft=roomDraft
 let changes=0
 draft.forEach((v,j)=>{
   if(v!==s.realm.room[j]&&available(j,v)){s.realm.room[j]=v;changes++}
 })
 roomDraft=null
 if(deskTreasures.includes(s.realm.room[5])&&roomSlot===2)roomSlot=5
 save();render();toast(changes?'Einrichtung gespeichert':'Dein Zimmer ist unverändert.')
}
function roomArt(parts,daylight,interactive=true,preview=0){
 const [bed,fireplace,desk,rug,pet,prize]=parts
 const glow=rug===1&&hasBadge('hard0')
 // The wall recess can display one complete furnishing at a time.
 // Keep both saved selections. The table tab lets you inspect the desk behind a treasure.
 const showPrize=deskTreasures.includes(prize)&&roomSlot!==2
 const niche=showPrize?prize:desk===5?0:null
 const areas=[[15,49,26,63],[54,41,17,55],[75,35,22,55],[54,82,43,22],[55,79,14,17],[83,73,13,35]]
 const layers=[bed,fireplace,niche===null?desk:0].map((k,j)=>k?'<div class="layer l'+j+' pic-r'+k+'"></div>':'').join('')
 const companion=!pet?'':pet===1&&daylight?'<div class="wander"><i></i></div>':
  '<div class="petSpot pet'+pet+(pet===1?' sleep':'')+'">'+pic('pet'+pet,'resting')+'</div>'
 const touches=interactive?areas.map(([x,y,w,h],j)=>b('roomSlot='+j+';render()','','zone','aria-label="'+roomTabs[j]+' bearbeiten" style="left:'+x+'%;top:'+y+'%;width:'+w+'%;height:'+h+'%"')).join('')+
 b('go(0)','','zone door','aria-label="Durch die Tür zum Lager"'):''
 return '<div class="scene room pic-r0">'+layers+
 (niche===null?'':pic('niche'+niche,'alcove'))+
 (daylight?'<div class="layer sunlight pic-tag"></div>':'')+
 '<div class="floorboards"></div>'+pic('mat'+rug,'woven'+(glow?' goldStitch':''))+
 (rug===1&&s.realm.wins[0]>=10?'<div class="rugSparks">'+sparks(1,20)+'</div>':'')+
 companion+(daylight?'<div class="rays"></div>':'')+
 sparks('home',12)+'<div class="embers"></div>'+touches+curios(interactive,preview)+'</div>'
}
function largeRoom(){
 pop.classList.add('enlarged')
 popup('Deine Waldhütte',roomArt(currentRoom(),shownSun,false))
}
pop.addEventListener('close',()=>{if(!pop.open)pop.classList.remove('enlarged')})
function room(){
 const parts=currentRoom(),j=roomSlot,k=j===5&&!deskTreasures.includes(parts[j])?0:parts[j]
 // Share one decoded illustration between both rooms, without loading it at camp.
 if(j===5||available(5,5)||available(5,6))loadPlate('realm-salons').catch(()=>{})
 shownSun=skyMode===0?sunUp():skyMode===1
 const blocked=parts.some((v,i)=>!available(i,v))
 const changes=parts.some((v,i)=>available(i,v)&&v!==s.realm.room[i])
 const design=parts.slice(0,5).every(v=>v===parts[0])?parts[0]:-1
 const mode=['Auto','Tag','Abend'].map((t,i)=>b('skyMode='+i+';render()',t,'','aria-pressed="'+(i===skyMode)+'"')).join('')
 const tabs=roomTabs.map((t,i)=>b('roomSlot='+i+';render()',t,'','aria-pressed="'+(i===j)+'"')).join('')
 const pieces=rooms[j].map((name,i)=>b('tryPiece('+j+','+i+')',styleArt(j,i)+'<span>'+name.replace(/(Drachen|Sternen|Zauber|Schatten|Kristall|Handels|Bücher|Eichen|Wander|Wolfs|Mond)(?=[a-z])/g,'$1&shy;')+'</span>'+(available(j,i)?'':ic('LockKeyhole',14)),'','aria-pressed="'+(k===i)+'"')).join('')
 const sets=decor.map((r,i)=>b('trySet('+i+')','<i class="landscape pic-r'+i+'"></i>'+r[0],'','aria-pressed="'+(design===i)+'"')).join('')
 const note=j===5?'Regal, Alchemietisch und Handelszimmer nutzen die Tischnische. Andere Schätze öffnen eigene Ansichten.':deskTreasures.includes(parts[5])&&j===2?'Tischvorschau · Unter „Schätze“ kannst du die Nische freigeben.':parts[4]===1?(shownSun?'Der kleine Drache erkundet dein Zimmer.':'Der kleine Drache schläft am Kamin.'):'Tippe auf einen Bereich und wähle ein Möbelstück.'
 return heading('Deine Waldhütte')+roomArt(parts,shownSun)+
 (curioSpots.some(([id])=>available(5,id))?'<div role="group" class="curioLinks" aria-label="Schätze nutzen">'+
 curioSpots.filter(([id])=>available(5,id)).map(([id])=>b('openTreasure('+id+')',({2:'Kristallkugel',5:'Ruhmeshalle',6:'Bibliothek',7:'Runentraining'})[id],'soft')).join('')+'</div>':'')+
 (sum(s.build)===36?b("openCoast('zimmer')",'Zum Turmzimmer','soft full end'):'')+
 '<div class="line roomTime"><div class="seg">'+mode+'</div>'+b('largeRoom()',ic('Eye',16)+'Groß ansehen')+'</div>'+
 '<div class="line roomNote"><span>'+note+'</span>'+b('dragonPath()','Drachenei','textbtn')+'</div>'+
 '<section class="furnish"><div class="seg roomTabs">'+tabs+'</div><div class="swatches">'+pieces+'</div>'+
 '<div class="line foot"><span><strong>'+rooms[j][k]+'</strong><small>'+itemHint(j,k)+'</small></span>'+
 (roomDraft?b('roomDraft=null;render()','Zurücksetzen'):'')+'</div>'+
 (roomDraft?b('roomSave()',changes?(blocked?'Nur freigeschaltete Teile übernehmen':'Einrichtung speichern'):blocked?'Gesperrt · Nur Vorschau':'Bereits eingerichtet','primary full end',changes?'':'disabled'):'')+
 '</section><div class="pair end">'+b("travel('collection')",ic('KeyRound')+'Freischaltungen','soft full')+b("travel('steg')",ic('MapPin')+'Zum Steg','soft full')+'</div>'+
 '<h3 class="end">Zimmerstile ausprobieren</h3><div class="swatches styles">'+sets+'</div>'
}
function pinWish(i){
 if(!prizes()[i])return
 s.realm.wish=s.realm.wish===i?-1:i
 save();go(0)
 toast(s.realm.wish<0?'Wunsch entfernt':'Wunsch an deine Tagesquests angeheftet')
}
function prizeBar(i,p){
 const [,name,,v,m,u,extra]=p
 return '<span class="prizeText"><strong>'+name+'</strong><small>'+(unlockedPrize(i)?'Freigeschaltet':v+' / '+m+' '+u+(extra?'':' · Boss fehlt'))+'</small>'+bar(v,m)+'</span>'
}
function wishCard(){
 const i=s.realm.wish,p=prizes()[i]
 return '<div class="card wishCard"><div class="flex between"><h3>Dein Wunsch</h3>'+btn("travel('collection')",p?'Ändern':'Auswählen','xp')+'</div>'+
 (p?b('prizeDetails('+i+')',pic(p[0])+prizeBar(i,p),'wishRow'):b("travel('collection')",pic('v5')+'<span>Wähle eine Belohnung und verfolge hier deinen Fortschritt.</span>','wishRow'))+'</div>'
}
function furnishings(){
 return heading('Freischaltungen',b("travel('home')",ic('House')+'Zur Hütte'))+
 '<p>Wähle einen Wunsch für dein Questlog. Bisherige Erfolge zählen mit.</p><div class="unlockGrid">'+prizes().map((p,i)=>
 b('prizeDetails('+i+')',pic(p[0])+'<span class="prizeCopy">'+prizeBar(i,p)+'<small>'+p[2]+'</small></span>'+(s.realm.wish===i?ic('Heart'):unlockedPrize(i)?ic('Check'):''),'prize')).join('')+
 '</div>'+b('dragonPath()','Der Drachenteppich','soft full end')
}
function prizeDetails(i){
 if(i===0)return dragonPath()
 const p=prizes()[i]
 const books=i===1?'<div class="volumes">'+seq(5,j=>'<span class="'+(p[3]>=(j+1)*100?'lit':'')+'">'+art('book',26)+(j+1)*100+'</span>')+'</div>':''
 popup(p[1],pic(p[0],'bigToken')+books+'<p>'+p[2]+'</p>'+prizeBar(i,p)+
 b('tryPiece('+p[7]+','+p[8]+')',treasureLabel(p[7],p[8]),'primary full end')+
 b('pinWish('+i+')',s.realm.wish===i?'Wunsch entfernen':'Als Wunsch anheften','soft full end'))
}
function dragonPath(){
 const p=prizes()[0]
 popup('Der Drachenteppich','<div class="landscape pic-r1 intro"></div>'+[
 ['u2','Teppich und Ei','Besiege Aschenschwinge am Glutpass.',beatBoss(0)],
 ['v5','Ein Drache schlüpft','Sieben Tage mit je drei Quests. '+p[3]+' / 7 Tage',unlockedPrize(0)],
 ['slot11','Glühende Goldstickerei','Besiege Aschenschwinge auf Albtraum.',hasBadge('hard0')],
 ['b1','Fliegende Funken',s.realm.wins[0]+' / 10 Siege am Glutpass',s.realm.wins[0]>=10]
 ].map(([k,n,t,ok])=>'<div class="flex dragonStep">'+pic(k)+'<span><strong>'+n+'</strong><small>'+t+'</small></span>'+ic(ok?'Check':'LockKeyhole',17)+'</div>').join('')+
 b('trySet(1)','Drachenhort ansehen','primary full end')+b('pinWish(0)',s.realm.wish===0?'Wunsch entfernen':'Als Wunsch anheften','soft full end')+
 b("travel('map');intro(0)",'Zum Glutpass','soft full end'))
}
let secretIndex=0
function secrets(){
 const i=secretIndex,open=s.realm.secrets.includes(i),[j,k]=secretSlot[i]
 return heading('Geheime Schätze',b('go(4)',ic('Shirt')+'Shop'))+
 '<div class="mystery">'+b('magnifySecret()',pic('v'+i,'bigToken'),'focusArt','aria-label="Schatz vergrößern"')+
 '<div><span class="tag">'+(open?'Freigeschaltet':'Anprobe')+'</span><h2>'+treasures[i]+'</h2><p>'+(open?(k>=8?'Freigeschaltet. Kaufe die Stufen in der Rüstkammer mit Gold.':'Dieser Schatz gehört dir.'):'Die Aufgabe bleibt geheim.')+'</p>'+
 b('tryPiece('+j+','+k+')',treasureLabel(j,k),'primary')+'</div></div>'+
 '<div class="swatches rare">'+treasures.map((n,k)=>b('secretIndex='+k+';render()',pic('v'+k)+n,'','aria-pressed="'+(i===k)+'"')).join('')+'</div>'
}
function magnifySecret(){popup(treasures[secretIndex],pic('v'+secretIndex,'bigToken'))}

// Legacy treasure numbers are persistent. Only full pieces of furniture
// occupy the recess. The other treasures each have their own destination.
const deskTreasures=[1,3,4]
const curioSpots=[
 [2,25.8,48,9,16,'Kristallkugel am Fenster'],
 [6,26.6,70,11,12,'Buch der verzauberten Bibliothek'],
 [7,92,18,14,18,'Runentraining über der Tür'],
 [5,10,26,12,25,'Ruhmeshalle am Wandbanner']
]
function curios(interactive,preview){
 return curioSpots.map(([k,x,y,w,h,title])=>{
   if(k!==preview&&!available(5,k))return ''
   const layer=k===5?'':'<i class="curio curio'+k+'"></i>'
   return layer+(interactive?b('openTreasure('+k+')','','zone curioHit',
     'aria-label="'+title+'" title="'+title+'" style="left:'+x+'%;top:'+y+'%;width:'+w+'%;height:'+h+'%"'):'')
 }).join('')
}
function treasureLabel(j,k){
 if(j===5){
   if(k>=8)return 'In der Rüstkammer ansehen'
   if(k===5||k===6)return available(j,k)?'Raum betreten':'Raum ansehen'
   if(k===7&&available(j,k))return 'Rätsel üben'
   if(k===2&&available(j,k))return 'Kristallkugel nutzen'
 }
 return available(j,k)?'Im Zimmer einrichten':'Im Zimmer ausprobieren'
}
const chronicle=[
 ['Die fehlende Insel','Als der See zufror, blieb eine Stelle offen. Direkt unter dem Steg spiegelte sich der Turm einer Insel, die auf keiner Karte stand. Der Fährmann beugte sich über das Wasser. Im Fenster des Turms hob jemand die Hand.'],
 ['Ein Brief aus Salz','Am Morgen lag eine versiegelte Flasche im Boot. Der Brief darin trug die Handschrift des Fährmanns und das Datum des nächsten Winters. „Wenn du mich siehst, lösch das Licht. Ich finde den Weg an den Sternen.“'],
 ['Die zweite Wache','Der Fährmann blies die Laterne aus. Das Spiegelbild trat aus dem See, legte ihm einen schweren Schlüssel in die Hand und ging heim. Im Turm wartete ein warmer Stuhl. Der Fährmann nahm Platz und winkte dem Mann unten am Steg.']
]
function openTreasure(k,chapter){
 if(k>=8&&k<=9){
   gearTab=k-8;go(4);showTiers(10+k,false);return
 }
 const unlocked=available(5,k)
 const lock=unlocked?'':'<p>Vorschau · '+itemHint(5,k)+'</p>'
 const title=rooms[5][k]
 if(k===5||k===6){
   const art='<div class="salon salon'+k+'"><span>Raum wird geladen …</span>'+
     '<img src="realm-salons.webp" alt="'+title+'" onload="this.previousElementSibling.hidden=true" onerror="this.hidden=true;this.previousElementSibling.textContent=\'Raumbild konnte nicht geladen werden.\'"></div>'
   if(!unlocked)return popup(title,art+lock)
   if(k===5)return popup('Ruhmeshalle',art+'<h3>Deine Siege · '+sum(s.realm.wins)+'</h3>'+
    mons.map((m,i)=>b("travel('map');intro("+i+")",'<strong>'+m.name+' · '+s.realm.wins[i]+'</strong><small>'+
     [hasBadge('hard'+i)?'Albtraum':'',hasBadge('clean'+i)?'Makellos':'',hasBadge('dry'+i)?'Ohne Trank':''].filter(Boolean).join(' · ')+'</small>','soft full hallRow')).join(''))
   const pages=milestones().pages,volumes=Math.floor(pages/100)
   const count=Math.max(1,Math.min(chronicle.length,volumes-9))
   const selected=Number.isInteger(chapter)&&chapter>=0&&chapter<count?chapter:count-1
   const [heading,text]=chronicle[selected]
   return popup(title,art+'<p>'+volumes+' Bände · '+pages+' gelesene Seiten</p><div class="seg mode">'+
     chronicle.map((part,i)=>b('openTreasure(6,'+i+')','Kapitel '+(i+1),'',i>=count?'disabled':'aria-pressed="'+(selected===i)+'"')).join('')+
     '</div><h3 class="end">'+heading+'</h3><p>'+text+'</p>'+(count===chronicle.length?'':'<small>Noch '+((10+count)*100-pages)+' Seiten bis zum nächsten Kapitel.</small>'))
 }
 if(k!==2&&k!==7)return
 const training=k===7
 const note=training?'Die Runen über der Tür öffnen zufällige Übungsrätsel. Du kannst beliebig oft üben. Dein Tagesfortschritt und dein Gold bleiben gleich.':
   'Die Kugel am Fenster hilft einmal täglich bei einem Zug. Wähle im Rätsel „Kristallhilfe“. Die normalen Tipps bleiben kostenlos.'
 if(!unlocked)return popup(title,roomArt(currentRoom(),shownSun,false,k)+'<p>'+note+'</p>'+lock)
 popup(title,'<p>'+note+'</p>'+(!training&&today().oracle?'<p>Heute schon genutzt. Morgen ist die Kugel wieder bereit.</p>':'')+
   games.map(([name],i)=>'<h3>'+name+'</h3><div class="seg mode">'+difficulties.map((label,j)=>{
     const id=i*3+j
     return b('startCurioPuzzle('+id+','+training+')',label,'',!training&&paid(id)?'disabled':'')
   }).join('')+'</div>').join(''))
}
function startCurioPuzzle(id,training){
 if(!available(5,training?7:2)||!training&&paid(id))return
 closePop()
 play(id,training)
}
