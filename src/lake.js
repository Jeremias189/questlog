// The lake is the home screen. The journal always opens on today, independently
// of the previous date filter. All shortcuts use the existing game actions.
function openJournal(){go(7)}
function headerView(){
 const active=tab===5||tab===1?0:tab===6?4:tab
 const nav=[[0,'TentTree','Lager'],[7,'ScrollText','Quests'],[3,'Puzzle','Rätsel'],[4,'Store','Shop'],[2,'ChartNoAxesColumn','Statistik']]
 $('head').innerHTML=b('go(0)',art('sword',36)+'<span>Quest<span>log</span></span>','brand','aria-label="Questlog · Lager"')+
 '<nav aria-label="Hauptmenü">'+nav.map(([i,name,title])=>b('go('+i+')',ic(name,20)+title,active===i?'on':'',active===i?'aria-current="page"':'')).join('')+'</nav>'+
 '<div class="flex stats">'+b('go(2)',art('fire',21)+streak(),'pill fire','aria-label="'+streak()+' Tage in Folge"')+
 b('go(1)',art('coin',20)+'<span id="cash">'+Math.floor(s.money)+'</span>','pill gold','title="Gold und Ausbau"')+
 b('settings()',ic('Settings',22)+(link?'<i id="syncDot" class="'+(syncGood?'synced':'')+'" title="'+esc(syncState)+'"></i>':''),'gear','aria-label="Einstellungen"')+'</div>'
}
function lakeHero(){
 const pin=(name,action,cls,img)=>b(action,art(img,30)+'<span>'+name+'</span>'+ic('ChevronRight',18),'poi '+cls)
 const upgrade=tab===1
 $('hero').className='hero lake'
 $('hero').innerHTML='<div class="canvasFrame">'+landscape()+'</div>'+
 '<div class="lakeMenu"><div class="lakeInfo"><div class="levelLine">'+art('star',18)+'Level '+level()+'</div><h1>'+esc(s.name)+'</h1><div class="lakeXp">'+bar(s.xp%200,200)+'<small>'+s.xp%200+' / 200 XP</small></div>'+
 b('panorama()',ic('Eye',19),'expandLake','aria-label="Lager vergrößern"')+'</div>'+
 '<div class="placesOnLake">'+(upgrade?pin('Zum Lager','go(0)','mineSign','fire'):pin('Ausbau','go(1)','mineSign','fire'))+pin('Steg',"travel('steg')",'pierSign','compass')+pin('Waldhütte',"travel('home')",'hutSign','cabin')+'</div>'+
 '<div class="lakeIncome">'+art('coin',18)+'+'+incomeText()+' Gold / Std.<span>Lager · '+campLevel()+'</span></div></div>'
}
function quickChest(){
 const d=selected(),n=target(),ok=count()>=n
 const text=d.claimed?'Abgeholt':ok?'Jetzt öffnen':Math.min(count(),n)+' / '+n+' Quests'
 return b(d.claimed?'go(2)':ok?'claim()':'openJournal()',art('chest',38)+'<span><strong>Tagestruhe</strong><small>+50 XP · '+(d.chestGold??chestGold())+' Gold</small></span><b>'+text+'</b>'+ic(d.claimed?'Check':ok?'Sparkles':'ChevronRight',16),'lakeRow chestRow'+(ok&&!d.claimed?' ready':''))
}
function nextGoal(){
 const v=coastRead(s,day),n=v.level,c=v.c
 let title,desc,cmd,icon,amount,goal
 const sorted=s.build.map((count,i)=>[costs(i),i,count]).filter(a=>a[2]<6).sort((a,b)=>a[0]-b[0])
 if(n<36){
   goal=n<18?18:n<27?27:36;amount=n
   title=goal===18?'Flaschenpost':goal===27?'Drachenpost':'Die Sturmwacht'
   const [cost,i,l]=sorted[0]
   desc=buildings[i][0]+' auf Stufe '+(l+1)+' · '+(s.money>=cost?cost+' Gold':'noch '+(cost-Math.floor(s.money))+' Gold')
   cmd='compareUpgrade('+i+',0)';icon=goal===18?'i0':goal===27?'minidrache':'i1'
 }else if(!c.built[1]||!c.runs||v.miles===6){
   title=!c.built[1]?'Werft ausbauen':v.miles===6?'Am Fluttor':'Erste Seereise'
   desc=!c.built[1]?'Drachenboot · '+islandPrices[1]+' Gold':v.miles===6?'Reise abschließen':'Noch '+(6-v.miles)+' Tagesquests'
   amount=v.miles;goal=6;cmd=!c.built[1]?"openCoast('werft')":"openCoast('reise')";icon='i2'
 }else if(sum(c.built)<4){
   title='Die Sturmwacht';desc='Nächstes Gebäude ausbauen';amount=sum(c.built);goal=4;cmd="openCoast('lager')";icon='i1'
 }else if(sum(c.wins)<3){
   title='Nerath';desc='Nächste Prüfung · '+tideCombat.tiers[c.wins.indexOf(0)].name;amount=sum(c.wins);goal=3;cmd="openCoast('boss')";icon='i11'
 }else{
   title='Turmzimmer';amount=sum(c.tower);goal=6
   const missing=c.tower.map((n,i)=>[i,n+1]).filter(([,n])=>n<=2)
   const [i,m]=missing.find(([i,m])=>v.goals[i][m])||missing[0]||[]
   if(i!==undefined){
     desc=['Bett','Kartentisch','Kamin'][i]+' · '+(v.goals[i][m]?towerPrices[m]+' Gold':v.metrics[i][m])
     cmd="openCoast('zimmer',"+i+")";icon=['i7','i5','i6'][i]
   }
   if(amount===goal){title='Seereise '+(c.runs+1);amount=v.miles;goal=6;desc='Zum Fluttor';cmd="openCoast('reise')";icon='i2'}
 }
 return '<div class="goalBlock"><div class="flex between"><h2>Nächstes Ziel</h2>'+b("travel('collection')",'Wünsche '+ic('ChevronRight',16),'linkLake')+'</div>'+
 b(cmd,'<img alt="" src="sturm-'+icon+'.webp"><span><span class="flex between"><strong>'+title+'</strong><b>'+amount+' / '+goal+'</b></span>'+bar(amount,goal)+'<small>'+desc+'</small></span>','goalRoute')+'</div>'
}
function lakePlaces(){
 const n=sum(s.build)
 const door=(cmd,icon,name,sub)=>b(cmd,icon+'<span><strong>'+name+'</strong><small>'+sub+'</small></span>'+ic('ChevronRight',18),'lakeRow')
 const post=s.coast.mail[day]
 return '<div class="lakeList">'+
 door("openCoast('lager')",'<img src="sturm-i1.webp" alt="">','Sturmwacht',n===36?sum(s.coast.built)+' / 4 ausgebaut':n+' / 36 Gebäudestufen')+
 (n>=27?door("openCoast('drachenpost')",'<img src="sturm-minidrache.webp" alt="">','Drachenpost',post==null?'Brief wählen':coastDone(s,day,post)?'Heute erfüllt':'Auftrag aktiv'):'')+
 door("travel('map')",'<img src="sturm-i2.webp" alt="">','Nachtlande','Weltkarte · '+bossTotal()+' / 4 Bosse')+
 door("openCoast('boss')",'<img src="sturm-i11.webp" alt="">','Bosskämpfe',s.coast.runs?'Nerath & Revanche':'Training & Revanche')+'</div>'
}
function campDesk(){
 const all=tasks(),open=all.filter(t=>!done(t.id)).sort((a,b)=>a.time-b.time)
 const active=all.length-open.length
 const first=open.slice(0,3)
 const quick=all.filter(t=>first.includes(t)||done(t.id)&&!questFinished(t)).sort((a,b)=>a.time-b.time)
 return '<section class="daydesk"><div class="flex between"><div class="label"><h2>Tagesquests</h2><span class="count">'+active+' / '+all.length+'</span></div>'+
 b('openJournal()','Alle Quests '+ic('ChevronRight',16),'linkLake')+'</div>'+
 (quick.length?quick.map(questRow).join(''):b(all.length?'openJournal()':'edit()',art('star',43)+(all.length?'Alle Quests geschafft':'Erste Quest anlegen'),'soft wide'))+
 quickChest()+'</section><aside>'+nextGoal()+lakePlaces()+'</aside>'
}
function render(){
 document.body.dataset.view=['lake','build','stats','puzzle','shop','travel','secret','journal'][tab]
 headerView()
 $('hero').hidden=![0,1,3].includes(tab)
 if(tab===0)lakeHero()
 else if(!$('hero').hidden)drawHero()
 else $('hero').innerHTML=''
 $('paths').innerHTML=tab===1?'<div class="flex between returnLine"><span>Tippe auf einen Ort zum Vergleichen.</span>'+b("openCoast('lager')",'Sturmwacht · '+sum(s.build)+' / 36 '+ic('ChevronRight',16),'linkLake')+'</div>':''
 const main=$('main')
 main.className=tab>=4&&tab!==7?'night journey':tab===3?'cavern':''
 if(tab===0)main.innerHTML=campDesk()
 else if(tab===7)main.innerHTML='<section>'+quests()+'</section><aside>'+bonus()+wishCard()+notes()+'</aside>'
 else if(tab===1||tab===2)main.innerHTML='<section>'+(tab===1?shop():stats())+'</section><aside>'+(tab===1?campSummary():week()+wishCard())+'</aside>'
 else main.innerHTML=tab===5?journey():tab===6?secrets():tab===4?wardrobe():puzzleHub()
 paintCamps()
 paintTravel()
 refreshCoast()
 if(protectedSave)toast('Spielstand geschützt. Bitte prüfe die Einstellungen.')
 else if(warning)toast('Speicher blockiert. Sichere deinen Spielstand in den Einstellungen.')
}
