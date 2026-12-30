'use strict'
const $=q=>document.querySelector(q),$$=q=>[...document.querySelectorAll(q)]
const paths={
  lager:'M12 4 2 20h20ZM12 13l-4 7m4-7 4 7M9 2l3 2 3-2',
  zimmer:'M3 19V5m0 11h18v3M3 13h18v3H3zM6 13V9h5v4m0-4h7q3 0 3 4',
  reise:'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15m6 3V6',
  schmiede:'M6 8V5l6-2 6 2v3l3 4v7l-6 2v-6H9v6l-6-2v-7zM3 12h18M12 3v9',
  boss:'m3 3 4 1 11 11-3 3L4 7ZM14 19l5-5m-2 3 4 4M14.4 8.6 19 4l2-1-1 4-3 3M5 14l5 5m-3-2-4 4m3-6 3-3m0 6 3-3',
  save:'M6 4q0-1 2-1h8q2 0 2 1v17l-6-4-6 4Z',
  zoom:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',close:'M5 5l14 14m0-14L5 19',
  reset:'M4 10a8 8 0 1 1 1 6M4 4v6h6',ok:'m4 12 5 5 11-11',info:'M11.9 2a10 10 0 1 0 .2 0ZM12 11v6M12 7v.3'
}
const svg=name=>'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[name]+'"/></svg>'
const api=parent.storm
const dressed=new Map()
function outfitSrc(name){
 const look=api.look()
 const before=dressed.get(name)
 if(before?.look===look)return before.url||before.pending
 if(before?.url)URL.revokeObjectURL(before.url)
 const img=new Image()
 img.src=asset(name)
 const current={look}
 current.pending=img.decode().then(()=>api.art(name,img)).then(async blob=>{
   if(!blob||dressed.get(name)!==current)return asset(name)
   const url=URL.createObjectURL(blob)
   const ready=new Image()
   ready.src=url
   try{await ready.decode()}catch{
     URL.revokeObjectURL(url)
     throw Error('Ausrüstung nicht lesbar')
   }
   if(dressed.get(name)!==current){URL.revokeObjectURL(url);return asset(name)}
   current.url=url
   return url
 }).catch(()=>{if(dressed.get(name)===current)dressed.delete(name);return asset(name)})
 dressed.set(name,current)
 return current.pending
}
function dress(){
 for(const img of document.querySelectorAll('img[data-scene]')){
   const name=img.dataset.scene
   if(!/^(steg|camp|boss2?|realm-b[1-4])$/.test(name))continue
   const url=outfitSrc(name)
   if(typeof url==='string')img.src=url
   else{
     img.classList.add('loadingLook')
     url.then(async src=>{
       if(!img.isConnected)return
       img.src=src
       try{await img.decode()}catch{}finally{img.classList.remove('loadingLook')}
     })
   }
 }
}
const {gear,tasks,tiers,ranks,stats,newFight,intent,act,course,suggestKit}=api.combat
const asset=name=>{
 const aliases={lauf:'realm-walk',kamin:'realm-abend',steg:'realm-steg'}
 return (aliases[name]||(/^realm-(b|g([0-9]|1[0-4])-)/.test(name)?name:'sturm-'+name))+'.webp'
}
const icon=(name,size=42)=>'<img src="'+asset(typeof name==='number'?'i'+name:name)+'" class="ic" style="--i:'+size+'px" alt="">'
const button=(task,label,css='',attr='')=>'<button class="'+css+'" data-do="'+task+'" '+attr+'>'+label+'</button>'
const press=v=>'aria-pressed="'+!!v+'"'
const places={lager:'Lager',zimmer:'Zimmer',reise:'Seereise',schmiede:'Rüstkammer',boss:'Bosskampf'}
const main=$('#main'),modal=$('#modal')
let page='lager',timer
const heading=(label,name,id,extra='')=>'<div class="head"><div><p>'+label+'</p><h1>'+name+'</h1></div><div class="row">'+extra+'</div></div>'
const im=(k,alt)=>'<img data-scene="'+k+'" class="wide" src="'+asset(k)+'" alt="'+alt+'">'
const media=(k,alt,extras='')=>'<div class="media">'+im(k,alt)+extras+button('zoom',svg('zoom'),'zoom','aria-label="Bild vergrößern"')+'</div>'
const tile=(action,pic,label,sub,on)=>button(action,icon(pic)+'<span><b>'+label+'</b><small>'+sub+'</small></span>','tile',press(on))
const toggle=(action,options,selected)=>'<div class="sw">'+options.map((x,j)=>button(action+' '+j,x,'',press(j===selected))).join('')+'</div>'
const st=(k,l,cl='')=>'<div class="subhead '+cl+'"><h2>'+k+'</h2>'+l+'</div>'
const coin=x=>'<span class="goldtxt">'+icon(8,21)+x+' Gold</span>'
const area=(task,l,t,w,h,alt)=>button(task,'','spot','aria-label="'+alt+'" style="left:'+l+'%;top:'+t+'%;width:'+w+'%;height:'+h+'%"')
const art=(img,css,show)=>!show?'':'<img class="artlayer '+css+' visible" src="'+asset(img)+'" alt="">'
const steps=(n,max)=>'<div class="progress" aria-label="'+n+' von '+max+'">'+Array.from({length:max},(_,i)=>'<i class="'+(i<n?'lit':'')+'"></i>').join('')+'</div>'
function dialog(title,content,big=false){
 modal.className=big?'big':''
 modal.innerHTML='<div class="titleRow"><h2 id="modalName">'+title+'</h2>'+button('close',svg('close'),'close','aria-label="Schließen"')+'</div>'+content
 if(!modal.open)modal.showModal();dress()
 modal.scrollTop=0
}
function toast(msg){
 const t=$('#toast');t.hidden=false;t.textContent=msg;clearTimeout(timer);timer=setTimeout(()=>t.hidden=true,2250)
}
const notice=(pic,label,detail,cmd,caption)=>'<div class="ann">'+icon(pic,55)+'<div class="grow"><h3>'+label+'</h3><small>'+detail+'</small></div>'+button(cmd,caption)+'</div>'
let state=api.read(),c=state.c
let siteIndex=0,roomIndex=Number(window.frameElement.dataset.room??1),furniture=c.room.slice(),route=Math.min(2,Math.floor(state.miles/2)),dragon=Math.max(0,state.chosen)
function update(){
 state=api.read();c=state.c
 ids=state.kit.slice();lv=ids.map(k=>state.levels[k])
 if(autoRank)rank=c.runs&&c.wins.includes(0)?c.wins.indexOf(0):recommended(sheet().score)
 if(state.chosen!==-1)dragon=state.chosen
}
function change(action,i,n){
 const success=api.change(state.d,action,i,n)
 update()
 if(!success)toast('Diese Aktion ist gerade nicht möglich. Prüfe deinen Fortschritt.')
 return success
}
const buildings=[
 ['Leuchtturm',1,'Öllaterne','Sternenlinse',340,'Der goldene Lichtkegel trifft das Tor im Meer. Vor einer Überfahrt siehst du, welches Andenken an der nächsten Küste wartet.'],
 ['Werft',2,'Ruderboot','Drachenboot',280,'Am Steg entsteht eine überdachte Werft. Das neue Segelboot erreicht die Wrackbucht.'],
 ['Brücke',10,'Seilbrücke','Laternenbrücke',220,'Vier aktive Tage ergeben ein Sternbild. Für Schuppen zählt der höhere Stand aus Sternbildern und Reisegruppen.'],
 ['Schmiede',9,'Küstenhütte','Gezeitenschmiede',390,'Aus der Hütte wird eine offene Schmiede. Hier wechselst du zwischen drei vorbereiteten Ausrüstungen und vergleichst ihre Kampfwerte.']
]
const crossings=[
 ['Flaschenpost','letter','Eine Flasche mit einer versiegelten Karte am alten Steg','„Falls du das liest, brennt am See noch ein Feuer. Unser Licht ist erloschen.“ In der Flasche findest du eine Karte der zweiten Küste.'],
 ['Der Kompass erwacht','kartenweg','Der kleine Drache erkundet die Karte','Dein Drache bringt einen zweiten Brief. Am Steg schlägt die Kompassnadel aus. Das Boot legt bei 36 Gebäudestufen ab.'],
 ['Die Überfahrt','camp','Blick vom Boot auf das zweite Lager am Meer','Vom alten Steg aus kannst du jetzt zur Sturmwacht fahren und die Insel ausbauen. Du kannst jederzeit zurück. Dein erstes Lager und alle Käufe bleiben erhalten.']
]
const reached=()=>state.open?2:state.level>=27?1:state.level>=18?0:-1
function letter(i=reached()){
 if(i<0||i>reached())return
 const [title,pic,alt,excerpt]=crossings[i]
 dialog('Zur Sturmwacht',
   '<div class="media">'+im(pic,alt)+'</div>'+
   '<div class="sw mt">'+[18,27,36].map((v,j)=>button('milestone '+j,v+' / 36','',j>reached()?'disabled':press(i===j))).join('')+'</div>'+
   '<div aria-live="polite" class="mt"><h3>'+title+'</h3><p>'+excerpt+'</p></div>'+
   '<div class="fact"><h3>Abfahrt bei 36 / 36 Gebäudestufen</h3><small>Je sechs Stufen für Lagerfeuer, Waldhütte, Aussichtsturm, Goldmine, Steg &amp; Vorratshaus und Schatzkammer. Die 30 Fähigkeitsstufen zählen separat.</small></div>'+
   button('close','Verstanden','full primary mt'))
}
function waiting(){
 const n=state.level,i=reached(),next=[18,27,36][i+1]
 const [title,pic,alt,excerpt]=i<0?['Der alte Steg','steg','Blick vom Steg auf den Abendsee','Baue die sechs Gebäude am See aus. Bei 18 Gebäudestufen treibt eine Flaschenpost ans Ufer.']:crossings[i]
 return heading('Zweites Lager · '+n+' / 36 Gebäudestufen','Die Sturmwacht',0,button('camp','Zum Ausbau','primary'))+
 media(pic,alt)+
 '<div class="strip"><div><div class="tagline">'+(next-n)+' Stufen bis '+['zur Flaschenpost','zum Kompass','zur Überfahrt'][i+1]+'</div><h2>'+title+'</h2><p>'+excerpt+'</p></div>'+
 (i>=0?button('letter','Brief lesen'):button('camp','Lager ausbauen'))+'</div>'+
 '<div class="panel mt"><div class="line"><h3>Dein Weg zur Insel</h3><span class="tag">'+n+' / 36</span></div>'+steps(n,36)+
 '<small>18 · Flaschenpost &nbsp; 27 · Kompass und Drachenpost &nbsp; 36 · Zweites Lager, Turmzimmer und Seereisen</small><p>Es zählen nur Gebäudestufen. Dein Lager, die Waldhütte und deine Käufe bleiben erhalten.</p></div>'+
 (n>=27?selectedMail():'')+
 notice('i11','Nerath erwartet dich','Trainiere ohne Einsatz oder fordere besiegte Bosse zur Revanche.','goto boss','Kämpfen')+
 notice('sword','Kampfausrüstung','Nutze die Werte deiner gekauften Ausrüstung.','goto schmiede','Zur Rüstkammer')
}
function island(){
 const built=c.built
 let b=buildings[siteIndex],n=built.filter(Boolean).length
 const hit=[area('build 0',70,0,11,45,'Leuchtturm auswählen'),area('build 1',1,41,26,47,'Werft auswählen'),area('build 2',54,56,17,14,'Brücke auswählen'),area('build 3',82,24,16,30,'Schmiede auswählen')].join('')
 return heading('Zweites Lager · Sturmklippen','Die Sturmwacht',0,button('letter',icon(0,27)+'<span>Flaschenpost</span>','bottle','aria-label="Flaschenpost öffnen"'))+
 media('camp','Die Sturmwacht an der felsigen Küste unter einem Polarlicht',art('camp2','light',built[0])+art('isle','ship',built[1])+art('isle','road',built[2])+art('isle','forge',built[3])+hit)+
 st('Inselausbau <span class="tag">'+n+' / 4</span>',button('collection','Andenken','minor'))+
 '<div class="tabs campTabs">'+buildings.map(([label,i,old,after],j)=>tile('build '+j,i,label,built[j]?'<span class="mint">Ausgebaut</span>':old,j===siteIndex)).join('')+'</div>'+
 '<div class="strip"><div><div class="tagline">'+b[0]+(built[siteIndex]?' · Ausgebaut':' · '+b[2])+'</div><h2>'+b[3]+'</h2><p>'+b[5]+'</p></div><div class="take">'+
 (built[siteIndex]?button(['goto reise','goto reise','week','goto schmiede'][siteIndex],['Seekarte','Zum Boot','Sternbild','Ausrüsten'][siteIndex],'primary'):
 coin(b[4])+button('buy '+siteIndex,'Ausbauen','primary',state.money<b[4]?'disabled':''))+'</div></div>'+
 notice(2,'Auf zum Fluttor','Seemeilen · '+state.miles+' / 6 · '+c.runs+' Reisen abgeschlossen','goto reise','Zur Seekarte')+
 notice(5,'Ein Zimmer über dem Meer','Richte dein Turmzimmer unabhängig von der Waldhütte ein.','goto zimmer','Eintreten')+selectedMail()
}
const furnitureInfo=[
 ['Bett',7,['Seefahrerkoje','Mondbett','Sternenbett'],['Eine warme Koje gehört zum Einzug. Das Bett bleibt jederzeit auswählbar.','Erledige an fünf Tagen die Abendpflege. Das Mondbett zeigt dir beim Aufwachen die nächste Etappe deiner Reise.','Öffne zwölf Tagestruhen. Mit der Laternenbrücke kannst du hier deine Wochensterne ansehen.']],
 ['Kartentisch',5,['Reisetisch','Kapitänstisch','Sternwarte'],['Die erste Seekarte liegt schon bereit. Hier planst du deine Route.','Löse fünf Lichtpfade. Das Fernrohr zeigt die mögliche Beute der Wrackbucht.','Schließe drei Seereisen ab und löse ein schweres Sternenecho. Das Planetenmodell zeigt deine gesammelten Sternbilder.']],
 ['Kamin',6,['Steinkamin','Kachelofen','Drachenfeuer'],['Der Kamin wärmt das Zimmer über dem Meer. Auch die Grundstufe darf dauerhaft bleiben.','Lies an fünf Tagen jeweils 20 Seiten. ','Besiege Nerath auf Sturm. Die Flamme leuchtet blau.']]
]
function chamber(){
 const i=roomIndex,n=furniture[i],item=furnitureInfo[i],id=item[2]
 const layers=['bed','desk','hearth'].map((cls,j)=>furniture[j]?art('room'+(furniture[j]+1),cls,true):'').join('')
 const owned=c.tower[i]>=n,active=c.room[i]===n,price=[0,120,280][n]
 const can=owned||n===c.tower[i]+1&&state.goals[i][n]&&state.money>=price
 const label=active?'Eingerichtet':owned?'Einrichten':n>c.tower[i]+1?'Erst Stufe 2':!state.goals[i][n]?'Aufgabe offen':price+' Gold · Kaufen'
 return heading('Sturmwacht · '+(active?'Einrichtung':'Vorschau'),'Das Turmzimmer',2,button('home',svg('zimmer')+'<span>Waldhütte</span>','bottle','aria-label="Waldhütte"'))+
 media('room1','Turmzimmer mit Bogenfenster, Bett, Schreibtisch und Kamin',layers+area('cycle 0',3,35,27,56,'Bett wechseln')+area('cycle 1',31,37,32,41,'Tisch wechseln')+area('cycle 2',68,30,17,45,'Kamin wechseln'))+
 '<div class="tabs mt roomTabs">'+furnitureInfo.map(([name,pic,labels],j)=>tile('focusroom '+j,pic,name,'Stufe '+(furniture[j]+1),j===i)).join('')+'</div>'+
 '<div class="strip"><div><div class="tagline">'+item[0]+' · Stufe '+(n+1)+(n?' · '+[0,120,280][n]+' Gold':' · beim Einzug')+'</div><h2>'+id[n]+'</h2><p>'+item[3][n]+'</p></div>'+toggle('furn',['Stufe 1','Stufe 2','Stufe 3'],n)+'</div>'+
 '<div class="line mt"><small>'+(owned?'In deinem Besitz':state.metrics[i][n])+'</small>'+button('furnish '+i+' '+n,label,'primary',active||!can?'disabled':'')+'</div>'+
 '<p class="nudge mt">Tippe ein Möbelstück an, um seine Stufen zu vergleichen. Jeder Kauf gilt für ein einzelnes Stück. Gekaufte Stufen kannst du jederzeit wieder einrichten.</p>'+
 (c.room[0]>=1?notice(2,'Deine nächste Etappe',destinations[Math.min(2,Math.floor(state.miles/2))][0]+' · '+state.miles+' / 6 Meilen','goto reise','Reisen'):'')+
 (c.room[0]===2||c.room[1]===2?notice('star','Sternbilder',c.stars.length+' gesammelt','week','Ansehen'):'')+selectedMail()
}
const destinations=[
 ['Blüteninsel','Erste Etappe','Ein Kirschbaumsamen für deine Sammlung.','Zwei Tagesquests bringen dich an den Strand.',2,41,21],
 ['Wrackbucht','Zweite Etappe','Eine Schiffsminiatur für deine Sammlung.','Mit dem Drachenboot bergen zwei weitere Quests die Truhe.',2,55,72],
 ['Das Fluttor','Dritte Etappe','Nerath und seine Siegprämien.','Die letzten beiden Quests entzünden die Runen am Tor.',2,84,34]
]
const letters=[
 {title:'Die Seekarte',tab:'Karte',picture:'kartenweg',alt:'Der Minidrache spaziert über die ausgebreitete Seekarte auf dem Steg.',tasks:[0,3],goal:'Lies 20 Seiten oder lerne 25 Minuten.',prize:'Kartenrolle',effect:'Dein Drache läuft die Route ab. Am Ufer der Blüteninsel bleibt er stehen.'},
 {title:'Der Rückenwind',tab:'Wind',picture:'seewind',alt:'Der Minidrache fliegt zwischen dem roten Segel am Steg und dem Lagerfeuer über die Wellen.',tasks:[1],goal:'Schließe eine Sporteinheit ab.',prize:'Rotes Segel',effect:'Am Steg hebt der Drache ab. Noch eine Runde übers Wasser, dann legt ihr ab.'},
 {title:'Das letzte Licht',tab:'Licht',picture:'abendruhe',alt:'Im Licht des Kamins schläft der Minidrache auf dem roten Teppich in der Waldhütte.',tasks:[2],goal:'Erledige deine Skincare am Abend.',prize:'Sternenlaterne',effect:'Die letzte Laterne brennt. Dein Drache hat sich vor dem Kamin eingerollt.'}
]

function selectedMail(){
 const m=letters[dragon],on=state.chosen!==-1,done=on&&state.done[dragon]
 return '<section class="postnote mt">'+button('mail',im(m.picture,m.alt),'postthumb','aria-label="Drachenpost öffnen"')+
 '<div class="grow"><small class="'+(done?'mint':'vio')+'">Drachenpost · '+(done?'Erfüllt':on?'Aktiv':'Heute')+'</small><h3>'+(on?m.title:'Drei Briefe für dich')+'</h3><small>'+(done?m.effect:on?m.goal:'Wähle einen Auftrag für deine Tagesquests.')+'</small></div>'+
 button('mail',on?'Brief öffnen':'Auswählen')+'</section>'
}
function mail(which=dragon){
 if(state.level<27)return
 const m=letters[which],active=state.chosen===which,done=state.done[which],fixed=state.done[state.chosen]
 const scene='<div class="media postscene">'+im(m.picture,m.alt)+'<canvas hidden width="1176" height="481" aria-hidden="true"></canvas></div>'
 dialog('Drachenpost',scene+toggle('dragon',letters.map(x=>x.tab),which)+
 '<section class="posttext" aria-live="polite"><h3>'+m.title+'</h3><small class="'+(done?'mint':'gold')+'">'+(done?'Quest erfüllt · ':'')+m.goal+'</small>'+
 '<p>'+m.effect+'</p><small>'+m.prize+' · '+Math.min(3,state.counts[which])+' / 3 Briefe</small></section>'+
 '<div class="postbuttons row">'+(active?button(done?'close':'quests',done?'Heute erfüllt':'Zu meinen Quests','primary grow'):fixed?button('dragon '+state.chosen,'Heute schon erfüllt · Zum Brief','grow'):button('choosemail '+which,'„'+m.tab+'“ wählen','primary grow'))+'</div>'+
 '<small class="mt">Ein Brief pro Tag. Sobald die passende Quest erledigt ist, steht deine Wahl fest.</small>')
 modal.className='mailbox'
 playPost(which,modal)
}
// Coordinates follow the open water between the dock, bay, wreck and gate.
const ports=[[487,554],[651,442],[863,302],[1055,358],[1390,492],[1550,497],[1685,397]]
const wakes=['Q544 482','C720 424 839 401','C904 390 1008 359','C1212 284 1386 347','Q1459 522','Q1665 482']
function sea(n){
 const [x,y]=ports[n]
 const tracks=wakes.map((curve,k)=>{
   const focus=Math.floor(k/2)===route
   const color=k<n?'#7bfff0':focus?'#ffdc84':'#fffee6'
   return '<path d="M'+ports[k].join(' ')+' '+curve+' '+ports[k+1].join(' ')+'" fill="none" stroke="'+color+'" stroke-width="'+(focus?10:7)+'" opacity="'+(focus||k<n?1:.67)+'" stroke-linecap="round" stroke-dasharray="2 22"/>'
 }).join('')
 const selected=ports[route*2+2]
 return '<svg class="sea" viewBox="0 0 1964 801" aria-hidden="true">'+tracks+
   '<g transform="translate('+selected.join(' ')+')"><circle r="71" fill="#ffca5626" stroke="#ffe0a2" stroke-width="4"/><circle r="62" fill="none" stroke="#ffe0a2" stroke-width="2"/><path d="M0 -34 L7 -8 29 0 7 8 0 34 -7 8 -29 0 -7 -8Z" fill="#ffe393" stroke="#874611" stroke-width="3"/></g></svg>'+
   '<span class="vessel" style="left:'+(100*x/1964)+'%;top:'+(100*y/801)+'%" role="img" aria-label="Boot auf Seemeile '+n+' von 6">'+icon(2)+'</span>'
}

function voyage(){
 const n=state.miles,dest=destinations[route],x=Math.max(0,Math.min(2,n-route*2))
 const showLoot=c.built[0]||n>=2*(route+1)||route===1&&c.room[1]>=1
 let pins=destinations.map(([title,,,,,l,t],j)=>area('route '+j,l-12,t-21,24,44,title)).join('')
 return heading('Seereise '+(c.runs+1)+' · '+n+' / 6 Meilen','Das Fluttor',3,button('mail',icon('minidrache',38)+'<span>Drachenpost</span>','bottle','aria-label="Drachenpost"'))+
 media('kurs','Seekarte · Ziel '+dest[0]+' · '+n+' von 6 Meilen',sea(n)+area('goto lager',0,25,24,54,'Zur Sturmwacht')+pins)+
 '<div class="tabs mt roomTabs">'+destinations.map(([name,sub],i)=>tile('route '+i,[2,'chest',11][i],name,n>=(i+1)*2?'<span class="mint">Erreicht</span>':sub,i===route)).join('')+'</div>'+
 '<div class="strip"><div><div class="tagline">'+dest[1]+' · '+x+' / 2</div><h2>'+dest[0]+'</h2><p>'+dest[3]+' <b>'+(showLoot?dest[2]:'Baue den Leuchtturm aus, um die Beute vorab zu sehen.')+'</b></p></div>'+
 (route===2?button('goto boss',c.runs?'Nerath herausfordern':'Trainieren','primary'):button('route '+(route+1),'Nächstes Ziel'))+'</div>'+
 st('Seemeilen <span class="tag">'+n+' / 6</span>',button('collection','Andenken','minor'))+
 '<p>Ab der Überfahrt bringt jede erledigte Tagesquest eine Seemeile. Auch nachgetragene Quests zählen. Du kannst dir mehrere Tage Zeit lassen.</p>'+ (state.spare?'<small class="mint">'+state.spare+' weitere Meilen vorgemerkt</small>':'')+''+steps(n,6)+
 (n===6?button('land '+c.runs,'Reise abschließen'+(c.runs?'':' und Nerath freischalten'),'primary full mt'):
 !c.built[1]&&n>=2?button('ship','Weiterfahrt · Werft ausbauen','primary full mt'):button('quests','Zu den Tagesquests','primary full mt'))+
 selectedMail()+notice('star','Dein Himmel der Woche',c.built[2]?'An vier Tagen aktiv sein und ein Sternbild sammeln.':'Baue die Brücke aus, um Sterne zu sammeln.','week','Sterne ansehen')
}
function week(){
 if(!c.built[2])return dialog('Der Himmel der Woche','<p>Ab der Laternenbrücke zählt jeder Tag mit einer erledigten Quest. Sammle an vier Tagen innerhalb einer Woche einen Stern. Vier Sterne ergeben ein Sternbild.</p>'+button('bridge','Zur Brücke','primary full'))
 const weeks=new Set(state.days)
 const n=state.earned?4:Math.min(4,weeks.size),positions=[[42,99],[158,38],[258,111],[101,125],[42,99],[158,38],[258,111]],dots=positions.slice(0,4)
 let draw='<svg class="sky" viewBox="0 0 310 164" role="img" aria-label="Die Schwalbe, ein Sternbild aus vier Sternen">'
 draw+='<polyline points="'+dots.concat([dots[0]]).map(a=>a.join(',')).join(' ')+'" fill="none" stroke="#847bd6" opacity=".34" stroke-dasharray="3 4"/>'
 if(n>1)draw+='<polyline points="'+dots.concat(n>=4?[dots[0]]:[]).slice(0,n+1>4?5:n).map(a=>a.join(',')).join(' ')+'" fill="none" stroke="#c1bdf7" stroke-width="1.6"/>'
 draw+=dots.map(([x,y],j)=>'<path transform="translate('+x+' '+y+')" d="M0 -12 3 -3 11 0 3 3 0 12 -3 3 -11 0 -3 -3Z" fill="'+(j<n?'#fff5b9':'#5f5e98')+'"/>').join('')+'</svg>'
 dialog('Der Himmel der Woche',draw+'<div class="line mt"><h2>Die Schwalbe</h2><span class="tag">'+n+' / 4 Sterne</span></div><p>Jeder Tag mit mindestens einer Quest seit dem Brückenbau bringt einen Stern.</p><div class="days">'+['Mo','Di','Mi','Do','Fr','Sa','So'].map((day,i)=>'<span class="'+(weeks.has(i)?'mint':'')+'">'+day+(weeks.has(i)?' ✓':'')+'</span>').join('')+'</div><p>'+(state.earned?'Sternbild erhalten! Nächste Woche beginnt ein neues.':'Noch '+(4-n)+' aktive Tage bis zum Sternbild.')+'</p>'+button('loot','Gezeitenrüstung','primary full'))
}
function collection(){
 const list=[]
 const add=(pic,title)=>list.push('<div class="row">'+icon(pic,40)+'<b>'+title+'</b></div>')
 if(c.runs||state.miles>=2)add('i7','Kirschbaumsamen')
 if(c.runs||state.miles>=4)add(2,'Schiffsminiatur')
 if(c.wins[0])add(11,'Neraths Schuppe')
 if(c.wins[1])add(2,'Segel der Gezeiten')
 if(c.wins[2])add('flamme','Violettes Sturmfeuer')
 if(c.stars.length)add('star',c.stars.length+' × Die Schwalbe')
 letters.forEach((v,i)=>{if(state.counts[i]>=3)add(['i0','i2','i1'][i],v.prize)})
 c.trials.forEach((yes,i)=>{if(yes)add('sword',oldBosses[i][4])})
 dialog('Deine Andenken',coin(state.money)+'<p>'+state.scales+' Gezeitenschuppen verfügbar · '+c.runs+' Seereisen</p><div class="lines">'+(list.join('')||'<small>Sammle Andenken bei Rückkämpfen, mit der Drachenpost und auf See.</small>')+'</div>'+button('loot','Gezeitenrüstung','primary full mt'))
}
let ids,lv,slot=2,rank=0,autoRank=true,inspect=null,inspectLevel=null
const dailyBonus=()=>state.perks
const recommended=score=>score>=9?2:score>=6?1:0
const sheet=()=>stats(ids,lv,dailyBonus())
const gname=['Umhang','Kopf','Ausrüstung']
function portrait(item,tier=lv[item>=15?item-15:Math.floor(item/5)],size=60){return icon('realm-g'+item+'-'+(tier-1),size)}
function attr(g,n){
 return '<span class="mint">+'+g[2][n-1]+'</span> '+g[1]+(g[5]?' · <span class="mint">+'+g[5][n-1]+'</span> '+g[4]:'')
}
function kitDifference(item,n){
 const current=ids[slot],rank=lv[slot]
 const changes=api.combat.compareGear(current,rank,item,n).filter(row=>row.delta)
 const values=changes.map(({label,delta})=>'<span class="'+(delta>0?'mint':'red')+'">'+(delta>0?'+':'−')+Math.abs(delta)+' '+label+'</span>')
 return '<div class="kitDifference" aria-live="polite"><small>Verglichen mit '+gear[current][0]+' · St. '+rank+'</small>'+
   (values.join(' · ')||'Unverändert')+'</div>'
}
function statsRow(s){
 return '<div class="stats">'+[['Angriff',s.atk],['Leben',s.life],['Rüstung',s.def],['Sternhieb',s.burst],['Konter',s.counter],['Startfokus',s.focus]].map(([label,n])=>'<div><b>'+n+'</b><small>'+label+'</small></div>').join('')+'</div>'
}
function presets(){
 if(!c.built[3])return notice(9,'Gezeitenschmiede','Mit dem Ausbau auf der Insel erhältst du drei Speicherplätze.','forge','Zur Schmiede')
 return '<div class="grid3 preset">'+c.sets.map((set,i)=>'<div class="panel"><div class="row">'+(set?portrait(set[2],state.levels[set[2]],36):icon(9,36))+'<b>Set '+(i+1)+'</b></div><small>'+(set?set.map(k=>gear[k][0]).join(' · '):'Freier Platz')+'</small><div class="row mt wrapline">'+button('store '+i,set?'Ersetzen':'Speichern')+(set?button('preset '+i,'Anlegen','primary'):'')+'</div></div>').join('')+'</div>'
}
function kit(){
 const perks=dailyBonus(),s=sheet(),item=inspect??ids[slot],g=gear[item],owned=state.levels[item],n=inspectLevel??(owned||1)
 const canBuy=item>=15&&owned<3&&state.scales>0&&state.open
 const extra=item>=15?(owned===3?'':button('upgrade '+(item-15)+' '+(owned+1),'Stufe '+(owned+1)+' · 1 Schuppe','full mt',canBuy?'':'disabled')):button('shop '+item,'Im Shop ansehen','full mt')
 return heading('Ausrüstung · '+(c.kit?'Kampfset':'Wie im Lager'),'Die Rüstkammer',5,button('goto boss',svg('boss')+'<span>Zum Kampf</span>','primary bottle','aria-label="Zum Kampf"'))+
 '<div class="cols mt"><section class="panel"><div class="line"><h2>Deine Ausrüstung</h2><span class="tag">Stärke '+s.score+' / 9</span></div>'+
 '<div class="slots mt">'+ids.map((k,i)=>button('slot '+i,portrait(k,lv[i],66)+'<span><small>'+gname[i]+'</small><b>'+gear[k][0]+'</b><small>Stufe '+lv[i]+'</small></span>','slot',press(slot===i))).join('')+'</div>'+
 '<div class="picks">'+[0,1,2,3,4,5].map(j=>{const k=j===5?slot+15:slot*5+j;return button('pick '+k,portrait(k,state.levels[k]||1,72)+'<b>'+gear[k][0].replace('rucksack','<wbr>rucksack').replace('schwert','<wbr>schwert')+'</b><small>'+(ids[slot]===k?'Aktiv':state.levels[k]?'Stufe '+state.levels[k]:'Gesperrt')+'</small>','item'+(j===5?' extra':''),press(k===item))}).join('')+'</div>'+
 '<div class="itemFocus">'+portrait(item,n,112)+'<div class="grow"><div class="tagline">'+ranks[n-1]+'</div><h2>'+g[0]+'</h2><p>'+attr(g,n)+'</p></div></div>'+
 toggle('level',[1,2,3].map(i=>'Stufe '+i),n-1)+kitDifference(item,n)+
 (owned&&item!==ids[slot]?button('equip '+item,'Für Kämpfe anlegen · Stufe '+owned,'primary full mt'):'')+extra+
 button('compare','Wirkung im Kampf vergleichen','full mt')+
 '<p class="nudge mt">Die Stufentasten zeigen die Vorschau. Im Kampf zählt immer die höchste gekaufte Stufe des aktiven Teils. Dein Aussehen bestimmst du im Shop.</p>'+
 (c.kit?button('follow','Wieder Kleidung aus dem Lager nutzen','full mt'):'')+'</section>'+
 '<aside class="panel"><h2>Im Kampf</h2>'+statsRow(s)+
 '<div class="perks"><h3>Heutige Questboni</h3><small class="perkhelp">Tippe eine Aufgabe an, um zu den Tagesquests zu gehen.</small>'+tasks.map(([title,sub,img,,,bonus],j)=>button('quests',icon(img,28)+'<span class="grow">'+title+' <small>'+sub+'</small></span><span class="mint">'+bonus+'</span><span class="box">'+(perks[j]?svg('ok'):'')+'</span>','task',press(perks[j]))).join('')+'</div>'+
 '<div class="line mt"><b>Empfohlen</b><span class="tag">'+tiers[recommended(s.score)].name+'</span></div>'+
 button('goto boss','Zum Bosskampf','primary mt full')+'</aside></div>'+
 presets()+
 '<div class="ann">'+icon(11,54)+'<div class="grow"><h3>Gezeitenrüstung</h3><small>'+state.scales+' Schuppen verfügbar · Je eine pro Stufe</small></div>'+button('loot','Beute ansehen')+'</div>'+button('allgear','Alle 54 Werte im Vergleich','full mt')
}
function compareTiers(){
 const item=inspect??ids[slot],g=gear[item]
 const sets=[1,2,3].map(x=>{
    const v=lv.slice();v[slot]=x
    const set=ids.slice();set[slot]=item;return stats(set,v,dailyBonus())
 })
 const lines=[['Angriff',s=>s.atk],['Leben',s=>s.life],['Rüstung',s=>s.def],['Paradeschaden',s=>4+2*s.def],['Sternhieb',s=>s.burst],['Bei offener Flanke',s=>Math.floor(1.5*s.atk)+s.open],['Sternhieb bei offener Flanke',s=>Math.floor(1.5*s.burst)],['Runenkonter',s=>s.counter],['Heilung nach Konter',s=>s.regen],['Heilung pro Trank',s=>s.potion],['Startfokus',s=>s.focus]]
 const rows=lines.filter(([k,v])=>v(sets[0])!==v(sets[2])||k==='Startfokus'&&g[3]==='focus')
 dialog(g[0],'<p>Nur dieses Teil wechselt die Stufe. Die anderen zwei Teile und deine Questboni bleiben gleich. Die Tabelle zeigt deine Gesamtwerte.</p><table class="comparison"><thead><tr><th>Wirkung</th>'+sets.map((s,i)=>'<th>'+portrait(item,i+1,60)+'St. '+(i+1)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(([k,v])=>'<tr><th>'+k+'</th>'+sets.map((s,i)=>'<td class="'+(state.levels[item]===i+1?'picked':'')+'">'+v(s)+'</td>').join('')+'</tr>').join('')+'</tbody></table><small>Die hervorgehobene Spalte zeigt deine gekaufte Stufe, falls vorhanden. Die Angaben zur offenen Flanke gelten nach dem Strudel.</small><div class="row mt">'+button('close','Zurück','grow')+button('goto boss','Kampf testen','primary grow')+'</div>')
}
function loot(){
 dialog('Die Gezeitenrüstung','<p>Schuppen · '+state.scales+' verfügbar. Brandung bringt eine Schuppe. Zusätzlich zählt der höhere Stand aus Sternbildern und Dreiergruppen abgeschlossener Reisen. Bis zu acht Schuppen gibt es über Reisen. Ein Teil braucht eine Schuppe je Stufe.</p><p>Sternbilder · '+c.stars.length+' &nbsp; Reisen · '+Math.min(8,Math.floor(c.runs/3))+' / 8</p>'+
 '<div class="lootTable">'+[0,1,2].map(j=>'<div class="lootCol"><b>Stufe '+(j+1)+'</b>'+[15,16,17].map(i=>button('tide '+i+' '+(j+1),portrait(i,j+1,110),'minor','aria-label="'+gear[i][0]+'"')).join('')+'</div>').join('')+'</div>'+
 '<p>Tippe auf ein Teil, um in der Rüstkammer die nächste Stufe zu schmieden oder es zum Kampf anzulegen.</p>')
}
function allGear(){
 dialog('Alle Ausrüstungswerte','<small>Die angegebenen Boni gelten zusätzlich zu den Grundwerten.</small><div class="lines">'+gear.map((g,i)=>'<div class="row">'+portrait(i,3,58)+'<div class="grow"><h3>'+g[0]+'</h3>'+[1,2,3].map(n=>'<small>St. '+n+' · '+attr(g,n)+'</small>').join('')+'</div></div>').join('')+'</div>')
}


let duel=null,puzzle=null,seenStage=1
const oldBosses=[
 ['Aschenschwinge','Glutpass','Aschesturm','Fünf Feuerwände rollen heran. Eine sichere Spur kann schon im nächsten Zug blockiert sein. Plane von der engsten Stelle aus zurück.','Eine glühende Feder für den Kaminsims.'],
 ['Mooskoloss','Smaragdruinen','Wuchernde Rüstung','Zwei Runen kappen die Wurzeln. Mit der dritten musst du exakt die restliche Kraft des Kerns treffen. Überschuss heilt den Koloss.','Efeu, der am Fenster der Hütte hochwächst.'],
 ['Frostzahn','Frostsee','Dünnes Eis','Der Wolf täuscht eine Fährte an. Nur Spuren im ungebrochenen Eis tragen dich. Für den Konter musst du dir Folge und Boden merken.','Ein vereister Rahmen für das Bergbild.'],
 ['Spiegelkönigin','Spiegeldom','Doppelgänger','Dein Spiegelbild wiederholt deinen letzten Zug. Wenn der Spiegel violett aufleuchtet, verschiebt sich der kopierte Zug. Schlage das Spiegelbild viermal.','Eine violette Spiegelrose für den Tisch.']
]

function bossLibrary(){
 return st('Revanche in den Nachtlanden',button('map','Zur Weltkarte','minor'))+
 '<p class="mb">Nach dem ersten Sieg gegen einen Boss kannst du hier seine Meisterprüfung ablegen.</p><div class="grid2">'+oldBosses.map(([name,place,move,text,reward],i)=>'<article class="event">'+im('realm-b'+(i+1),place)+'<div class="tagline">'+name+' · '+place+'</div><h2>'+move+'</h2><p class="mt">'+text+'</p><p class="mt"><b>'+(c.trials[i]?'Gesammelt':'Andenken')+'</b> · '+reward+'</p>'+(state.beaten[i]?button('test '+i,c.trials[i]?'Erneut spielen':'Prüfung spielen','full'):button('map','Erst '+name+' besiegen','full'))+'</article>').join('')+'</div>'
}
function intro(){
 const s=sheet(),d=tiers[rank],rec=recommended(s.score)
 return heading('Bosskampf · Fluttor','Nerath, der Gezeitenkönig',6,button('rules',svg('info')+'<span>Regeln</span>','bottle','aria-label="Kampfregeln"'))+
 media('boss','Nerath steigt vor dem Wellenbrecher aus dem Ozean')+
 '<div class="cols mt"><div class="panel"><div class="line"><h2>Wähle die Gefahr</h2><span class="tag">'+d.hp+' LP</span></div>'+
 '<div class="sw mt">'+tiers.map((t,i)=>button('rank '+i,'<span>'+t.name+'<small>Stärke '+t.score+'</small></span>','',press(rank===i))).join('')+'</div>'+
 '<p class="mt">Bei der Hälfte seiner Lebenspunkte ruft Nerath eine Mondfinsternis herbei. Besiege ihn in <b>12 Zügen</b>, bevor die Flut den Steg verschlingt.'+(rank===2?' Drei gelöste Strudel bringen beim dritten Konter <b>+'+7*s.score+' Schaden</b>.':'')+'</p>'+
 '<div class="row mt">'+icon(11,54)+'<div><small>'+(c.wins[rank]?'Bereits erhalten':c.runs?'Erster Sieg':'Erstsieg nach deiner ersten Seereise')+'</small><b class="gold">'+d.prize+'</b></div></div></div>'+
 '<div class="panel"><div class="line"><h2>Stärke '+s.score+' / 9</h2>'+button('goto schmiede','Ausrüstung','minor')+'</div>'+
 '<div class="row equips">'+ids.map((k,j)=>'<div>'+portrait(k,lv[j],69)+'<small>'+gear[k][0]+' · '+lv[j]+'</small></div>').join('')+'</div>'+
 '<p class="nudge">Empfohlen wird <b>'+tiers[rec].name+'</b>. Die Werte des gewählten Bosses bleiben fest. Ein besseres Schwert macht dich spürbar stärker.</p>'+
 button('suggest','Set für '+tiers[rank].name+' empfehlen','full mt')+
 button('start',svg('boss')+(c.runs?'Nerath herausfordern':'Training ohne Beute'),'primary full mt')+'</div></div>'+bossLibrary()
}
function rules(){
 dialog('Neraths Kampfregeln', '<p>Du hast zwölf Züge. Lies vor jeder Entscheidung, wie viel Schaden Nerath im nächsten Zug austeilt. Ein Sieg in Zug zwölf zählt.</p>'+
 '<div class="lines">'+[
 ['Angriff','Ein Treffer bringt einen Fokuspunkt. In einer offenen Flanke treffen deine Waffen mit eineinhalbfacher Stärke.'],
 ['Parade','Gegen Brecher bleiben 10 % Schaden, sonst 40 %. Die Parade verursacht 4 Schaden plus das Doppelte deiner Rüstung. Sie erzeugt keinen Fokus.'],
 ['Sternhieb','Verbraucht drei Fokus und halbiert den Gegentreffer. Besonders stark in einer offenen Flanke.'],
 ['Heiltrank','Heilt 35 LP vor deinem Zug, höchstens einmal pro Runde. Die Sonnenkrone erhöht die Heilung.'],
 ['Strudel','Folge den Richtungen im Kopf vom Stern aus. Tippe das Zielfeld an. Bei Erfolg nimmst du keinen Schaden, konterst und erhältst einen Fokuspunkt. Danach ist die Flanke offen.'],
 ['Runenbrecher','Nur auf Albtraum. Löse alle drei Strudel. Beim dritten Konter triffst du zusätzlich für 7 Schaden pro Punkt Ausrüstungsstärke.'],
 ['Mondfinsternis','Ab halben Boss-LP gelten Ost und West vertauscht. Blitz trifft durch die Rüstung. Eine Parade wirkt weiterhin.']
 ].map(([k,t])=>'<div><h3>'+k+'</h3><small>'+t+'</small></div>').join('')+'</div>'+button('close','Verstanden','full primary mt'))
}
function startFight(){
 update()
 duel=newFight(sheet(),rank)
 duel.practice=!c.runs||!state.open
 puzzle=null
 render();window.scrollTo(0,0)
}
function bar(label,value,max,clr){
 return '<div class="lifecol"><div class="line"><b>'+label+'</b><small>'+value+' / '+max+' LP</small></div><div class="life"><i style="background:'+clr+';width:'+value/max*100+'%"></i></div></div>'
}
function board(f,a){
 if(!puzzle)puzzle=course(f.stage,f.d)
 const dirs={'-3':'Nord','-1':'West','3':'Süd','1':'Ost'}
 return '<div class="puzzle"><div><div class="kicker">Strudel · '+a.harm+' Schaden</div><h2>Wohin führt die Strömung?</h2><p>Starte beim Stern. Gehe im Kopf ein Feld pro Richtung und tippe nur das Ziel an.</p><div class="path">'+puzzle.steps.map(s=>'<b>'+dirs[s]+'</b>').join('<span>·</span>')+'</div>'+
 (f.d===2&&f.combo===2?'<strong class="gold">Runenbrecher · +'+7*f.s.score+' bei Erfolg</strong>':'')+
 (puzzle.stage===2?'<strong class="gold">Gespiegelt! Tausche Ost und West. Nord und Süd bleiben gleich.</strong>':'<small>Nord ist oben. Bei Erfolg konterst du für '+f.s.counter+' Schaden.</small>')+
 '</div><div class="runeboard">'+Array.from({length:9},(_,i)=>button('solve '+i,i===4?icon('star',36):'','water','aria-label="Reihe '+(1+Math.floor(i/3))+', Feld '+(1+i%3)+'"')).join('')+'</div></div>'
}
function finishFight(f){
 const won=f.end==='won',death=f.end==='flood',t=tiers[f.d]
 return '<div class="strip result"><div><div class="tagline">'+(won?'Sieg · ':'Versuch beendet · ')+f.turn+' Züge · '+f.combo+' Runenkonter</div><h2>'+(won?'Die Flut weicht':death?'Der Steg versinkt':'Nerath behält die Küste')+'</h2><p>'+(won?f.reward:death?'Nutze die offene Flanke für einen Sternhieb oder die Sonnenaxt. Nach zwölf Zügen endet der Kampf.':f.scars?'Achte im violetten Sturm auf vertauschtes Ost und West. Auch der Startpunkt kann das Zielfeld sein.':'Pariere Brecher und spare Tränke, bis sie möglichst viel heilen. Ein Eisenhelm erhöht den Schaden deiner Parade.')+'</p></div><div class="row wrapline">'+(won?button('loot','Beute ansehen'):button('suggest','Set empfehlen'))+button('endfight','Zur Auswahl')+button('start','Noch einmal','primary')+'</div></div>'
}
function arena(){
 const f=duel,d=tiers[f.d],a=f.end?null:intent(f)
 let controls=''
 if(f.end)controls=finishFight(f)
 else if(a.k==='rune') controls=board(f,a)
 else{
   const action=(actn,title,note,disabled=false,cls='')=>button('act '+actn,'<span><b>'+title+'</b><small>'+note+'</small></span>',cls,disabled?'disabled':'')
   controls='<div class="tell"><div class="line"><h2>'+a.name+'</h2><b class="'+(a.harm?'red':'mint')+'">'+(a.harm?'−'+a.harm+' LP':'Kein Gegentreffer')+'</b></div><p>'+({cutter:'Schneller Hieb. Ein Angriff füllt deinen Fokus.',slam:'Hohe Welle. Eine Parade fängt 90 % ab.',open:'Nerath holt Luft. Deine Treffer sind jetzt 50 % stärker.',bolt:'Der Blitz durchdringt deine Rüstung. Eine Parade dämpft den Treffer.'}[a.k])+'</p>'+
   '<div class="actions">'+action('strike','Angriff',a.hit+' Schaden · +1 Fokus',false,'primary')+
   action('guard','Parade','−'+a.guard+' LP · '+(4+f.s.def*2)+' Schaden')+
   action('spell','Sternhieb',a.spell+' Schaden · 3 Fokus',f.focus<3,'purple')+
   action('potion','Trank · '+f.pots,'+'+f.s.potion+' LP · frei',!f.pots||f.life>=f.s.life||f.drank===f.turn+1)+'</div></div>'
 }
 return heading(d.name+' · Phase '+f.stage+' von 2','Nerath',6,button('rules',svg('info')+'<span>Regeln</span>','bottle','aria-label="Regeln"'))+
 '<div class="fightimg">'+media(f.stage===2?'boss2':'boss',f.stage===2?'Mondfinsternis über dem Steg':'Nerath vor der Küste')+'</div>'+
 '<div class="bars">'+bar('Du',f.life,f.s.life,'#66e3c2')+bar('Nerath',f.hp,d.hp,'#fa818e')+'</div>'+
 '<div class="line resource"><div class="row">Fokus <span class="gem">'+[0,1,2].map(n=>'<i class="'+(n<f.focus?'bright':'')+'"></i>').join('')+'</span></div><span class="tag">Zug '+Math.min(12,f.turn+(f.end?0:1))+' / 12</span></div>'+
 '<div class="last" role="status">'+(f.note||'Vor der Flut bleiben zwölf Züge. Wähle deine erste Aktion.')+'</div>'+controls+
 '<div class="line wrapline"><small>Werte vom Kampfstart · '+f.s.atk+' Angriff · '+f.s.def+' Rüstung</small>'+button(f.end?'endfight':'quit',f.end?'Schwierigkeit wechseln':'Kampf beenden','minor')+'</div>'+
 (f.log.length?'<details><summary>Kampfprotokoll</summary>'+f.log.slice().reverse().map(x=>'<p>'+x.n+'. '+x.enemy+' · '+x.note+'</p>').join('')+'</details>':'')
}
function turn(action){
 const f=duel
 if(!f||!act(f,action))return
 if(action==='wrong'&&puzzle){
    const target=puzzle.answer
    const hint=' · Ziel war '+['oben links','oben mittig','oben rechts','Mitte links','die Mitte','Mitte rechts','unten links','unten mittig','unten rechts'][target]+'.'
    f.note+=hint;f.log[f.log.length-1].note=f.note
 }
 const oldPhase=seenStage
 seenStage=f.stage
 puzzle=null
 if(f.end==='won'){
   f.reward=f.practice?'Training geschafft. Schließe deine erste Seereise für Kämpfe mit Beute ab.':
    c.wins[f.d]?'Du hast die Erstsiegprämie schon erhalten.':change('win',f.d)?'Erhalten · '+tiers[f.d].prize:'Keine weitere Erstsiegprämie.'
 }
 render()
 if(f.stage!==oldPhase&&f.stage===2&&!f.end)toast('Mondfinsternis · Ost und West tauschen')
 if(f.end)toast(f.end==='won'?'Nerath besiegt!':'Versuch beendet')
}
function go(k){
 modal.close()
 page=Object.hasOwn(places,k)?k:'lager'
 if(page==='zimmer')furniture=c.room.slice()
 if(page==='reise')route=Math.min(2,Math.floor(state.miles/2))
 render();window.scrollTo(0,0)
}
function locked(){
 const room=page==='zimmer'
 return heading('Ab 36 Gebäudestufen · '+state.level+' / 36',room?'Das Turmzimmer':'Seereise')+
 media(room?'room1':'kurs',room?'Grundausstattung des Turmzimmers':'Karte der Seereise')+
 notice(room?5:2,room?'Dein Zimmer über dem Meer':'Die Route zum Fluttor','Noch '+(36-state.level)+' Gebäudestufen bis zur Überfahrt.','camp','Zum Ausbau')+
 (state.level>=27?selectedMail():'')
}
window.refreshGold=()=>{
 const gold=api.read().money
 if(state.money!==gold){state.money=gold;render()}
}
window.refreshChapter=()=>{
 const before=state
 update()
 if(before.d!==state.d||before.open!==state.open){modal.close();dragon=Math.max(0,state.chosen)}
 if(before.c.room.join()!==c.room.join())furniture=c.room.slice()
 if(!state.open&&duel&&!duel.practice)duel=null
 render()
}
function render(){
 $('nav').innerHTML=Object.entries(places).map(([k,name])=>'<a data-tab="'+k+'" href="#'+k+'" '+(page===k?'aria-current="page"':'')+'>'+svg(k)+'<span>'+name+'</span></a>').join('')
 $('#saved').innerHTML=coin(state.money)
 main.innerHTML=({lager:state.open?island:waiting,zimmer:state.open?chamber:locked,reise:state.open?voyage:locked,schmiede:kit,boss:duel?arena:intro})[page]()
 dress()
 main.className='wrap '+(page==='boss'&&duel?'fighting':page)
 if(duel&&page==='schmiede')main.querySelector('.head').insertAdjacentHTML('afterend','<p class="mb gold">Die neuen Werte zählen ab dem nächsten Kampf. Der laufende Versuch behält seine Ausrüstung.</p>')
}
modal.addEventListener('click',e=>{if(e.target===modal){let r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()}})
let lastMove=0
document.addEventListener('click',async e=>{
 const link=e.target.closest('a[data-tab]')
 if(link){e.preventDefault();go(link.dataset.tab);return}
 const el=e.target.closest('button[data-do]')
 if(!el||el.disabled)return
 const [action,value]=el.dataset.do.split(' '),i=Number(value)
 const keep=el.matches(':focus-visible')
 const n=Number(el.dataset.do.split(' ')[2])
 switch(action){
  case 'exit':case 'home':case 'map':case 'quests':case 'camp':case 'shop':api.exit(action,i);return
  case 'goto':go(value);return
  case 'collection':collection();return
  case 'close':modal.close();return
  case 'zoom':{
   const copy=el.closest('.media').cloneNode(true)
   for(const node of copy.querySelectorAll('button'))node.remove()
   dialog($('h1').textContent,copy.outerHTML,true);return
  }
  case 'letter':letter();return
  case 'milestone':letter(i);return
  case 'build':siteIndex=i;break
  case 'buy':if(change('build',i))toast(buildings[i][3]+' ausgebaut');break
  case 'ship':case 'bridge':case 'forge':siteIndex={ship:1,bridge:2,forge:3}[action];go('lager');return
  case 'focusroom':roomIndex=i;furniture=c.room.slice();break
  case 'cycle':{
   const next=(furniture[i]+1)%3
   furniture=c.room.slice();roomIndex=i;furniture[i]=next;break
  }
  case 'furn':furniture[roomIndex]=i;break
  case 'furnish':if(change('tower',i,n)){furniture=c.room.slice();toast(furnitureInfo[i][2][n]+' eingerichtet')}break
  case 'route':route=i;break
  case 'land':if(change('land',i)){toast('Seereise abgeschlossen');go('boss')}return
  case 'mail':mail();return
  case 'dragon':mail(i);if(keep)modal.querySelector('button[data-do="dragon '+i+'"]')?.focus();return
  case 'choosemail':modal.close();if(change('mail',i))toast(letters[i].title+(state.done[i]?' · Erfüllt':' · Aktiv'));break
  case 'week':week();return
  case 'slot':slot=i;inspect=inspectLevel=null;break
  case 'pick':inspect=i;inspectLevel=null;break
  case 'level':inspectLevel=i+1;break
  case 'suggest':{
    if(duel?.end)rank=duel.d
    autoRank=false
    const options=suggestKit(state.levels,state.perks,rank)
    if(!options)return
    const values=stats(options,options.map(k=>state.levels[k]),state.perks)
    const active=options.join()===ids.join()
    dialog('Set für '+tiers[rank].name,'<p>Nur Teile aus deinem Besitz. Der Vergleich berücksichtigt fehlerfreie Kämpfe und je einen verpassten Strudel. Bei Brechern rechnet er mit einer Parade.</p><div class="lines">'+options.map(k=>'<div class="row">'+portrait(k,state.levels[k],54)+gear[k][0]+' · Stufe '+state.levels[k]+'</div>').join('')+'</div>'+statsRow(values)+button('close',active?'Bereits angelegt':'Zurück','full mt'))
    if(!active){
     const apply=document.createElement('button')
     apply.textContent='Als Kampfset anlegen'
     apply.className='primary full mt'
     apply.onclick=()=>{if(change('kit',options)){modal.close();render();toast('Kampfset angelegt')}}
     modal.append(apply)
    }
    return
  }
  case 'equip':{
   const set=ids.slice();set[slot]=i
   if(change('kit',set)){inspect=inspectLevel=null;toast(gear[i][0]+' angelegt')}
   break
  }
  case 'follow':change('kit',null);inspect=inspectLevel=null;break
  case 'store':if(change('set',i))toast('Set '+(i+1)+' gespeichert');break
  case 'preset':if(change('kit',c.sets[i])){toast('Set '+(i+1)+' angelegt');inspect=inspectLevel=null}break
  case 'upgrade':if(change('tide',i,n)){inspectLevel=null;toast(gear[i+15][0]+' · Stufe '+n)}break
  case 'loot':loot();return
  case 'tide':inspect=i;inspectLevel=n;slot=i-15;go('schmiede');return
  case 'test':if(state.beaten[i]){trial=testRun(i);trialView()}return
  case 'hidepath':trial.hide=true;trialView();return
  case 'answer':
   solveTrial(trial,i)
   if(trial.won&&!c.trials[trial.i]){change('trial',trial.i);render()}
   trialView();return
  case 'retry':trial=testRun(trial.i);trialView();return
  case 'compare':compareTiers();return
  case 'allgear':allGear();return
  case 'rank':rank=i;autoRank=false;toast(tiers[i].name+' · Nerath hat '+tiers[i].hp+' LP');break
  case 'start':seenStage=1;startFight();return
  case 'rules':rules();return
  case 'act':
  case 'solve':
    if(performance.now()-lastMove<260)return
    lastMove=performance.now()
    if(action==='solve'&&!puzzle)return
    turn(action==='solve'?(puzzle.answer===i?'right':'wrong'):value)
    return
  case 'quit':dialog('Versuch beenden?','<p>Beim nächsten Versuch beginnst du mit voller Gesundheit und deiner aktuellen Ausrüstung.</p><div class="row">'+button('close','Weiterspielen','grow primary')+button('endfight','Beenden')+'</div>');return
  case 'endfight':modal.close();duel=null;puzzle=null;window.scrollTo(0,0);break
  default:return
 }
 render()
 if(keep)main.querySelector('button[data-do="'+el.dataset.do+'"]')?.focus({preventScroll:true})
})
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!modal.open)api.exit()})
update()
const initial=window.frameElement.dataset.start
go(initial==='drachenpost'?(state.open?'reise':'lager'):initial)
if(initial==='drachenpost')mail()
if(initial==='werft'){siteIndex=1;go('lager')}
