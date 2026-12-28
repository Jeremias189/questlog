const pop=$('pop')
const icon=ic,coins=coin,many=seq
const b=(fn,txt,cls='soft',opt='')=>`<button onclick="${fn}" class="${cls}" ${opt}>${txt}</button>`
const mons=[
 {name:'Aschenschwinge',arena:'Glutpass',kind:'Feuerdrache',test:'Drachenatem',hint:'Finde den sicheren Weg durch die Flammen.',hp:145,dmg:17,heavy:36,move:'Klauenhieb',move2:'Glutsturm',gold:150,tint:'#ff9973',x:23,y:32},
 {name:'Mooskoloss',arena:'Smaragdruinen',kind:'Steingolem',test:'Steinsiegel',hint:'Erkenne die fehlende Rune und öffne den Steinkern.',hp:165,dmg:18,heavy:38,move:'Steinfaust',move2:'Erdbeben',gold:175,tint:'#70eac0',x:18,y:83},
 {name:'Frostzahn',arena:'Frostsee',kind:'Eiswolf',test:'Spuren im Eis',hint:'Merke dir die Pfotenspuren auf dem gefrorenen See.',hp:175,dmg:20,heavy:40,move:'Eisbiss',move2:'Wintersturm',gold:200,tint:'#8fdaff',x:82,y:30},
 {name:'Spiegelkönigin',arena:'Spiegeldom',kind:'Schattenmagierin',test:'Spiegelfluch',hint:'Wirke den Zauber der Königin in umgekehrter Reihenfolge.',hp:195,dmg:22,heavy:45,move:'Schattenklinge',move2:'Scherbenregen',gold:250,tint:'#dda1ff',x:82,y:82}
]
const decor=[
 ['Sternennacht','Sternendecke','Bergbild','Sternwarte','Sternenteppich'],
 ['Drachenhort','Drachenbanner','Drachenwappen','Rüstkammer','Minidrache'],
 ['Zauberhain','Eichenlaub','Steinmaske','Alchemietisch','Moosling'],
 ['Eispalast','Wolfsfell','Wolfswappen','Schneekugel','Wolfswelpe'],
 ['Mondschloss','Kronensamt','Spiegelkrone','Zaubertisch','Mondkatze']
]
const bonuses=[
 ['20 Seiten lesen','Ein zusätzlicher Fokuspunkt beim Start','book'],
 ['Sport machen','15 zusätzliche Lebenspunkte','gym'],
 ['20 Minuten Trading','3 mehr Schaden pro Schwerttreffer','chart'],
 ['Skincare am Abend','Ein weiterer Heiltrank pro Kampf','drop']
]
const relics=[
 ['Glutherz',3,'Ein erfolgreicher Konter heilt dich um ',' LP.',[6,10,14]],
 ['Waldstein',0,'Jeder gegnerische Treffer verursacht ',' Schaden weniger.',[4,6,9]],
 ['Frostsplitter',4,'Dein Sternhieb verursacht ',' zusätzlichen Schaden.',[14,21,30]],
 ['Spiegelmond',2,'Einmal pro Kampf wird der erste Fehler einer Prüfung abgewehrt und wirft ',' Schaden zurück.',[12,20,32]]
]

let page='map',dialogMode='',fight=null,hard=false
const activePerks=()=>new Set([0,1,2,3].filter(i=>today().done[['read','sport','market','pm'][i]]&&(i!==2||today().tradingMinutes===20)))
function resetJourney(){
 fight=null;quiz=null;closePop();roomDraft=null;discovery=[];page='map'
}
function travel(name){
 closePop()
 if(name==='home'){roomDraft=null;roomSlot=0}
 if(name==='battle'&&!fight)name='map'
 page=name
 go(5)
}
function journey(){
 if(page==='home')return room()
 if(page==='steg')return pier()
 if(page==='collection')return furnishings()
 if(page==='battle')return arena()
 return world()
}
const relicImg=(i,size=30)=>'<img src="rune-1'+relics[i][1]+'.png" class="gemRune" alt="" width="'+size+'" height="'+size+'">'
function relicNote(i){const r=relics[i];return r[2]+r[4][s.realm.ranks[i]]+r[3]}
function forge(){
 popup('Reliktschmiede',`<div class="line"><strong>Ein Relikt pro Kampf</strong>${coins(Math.floor(s.money))}</div><p>Besiege einen Boss, um sein Relikt zu erhalten. Deine Wahl wirkt ab dem nächsten Kampf oder Bosslauf.</p>`+
 relics.map(([name],i)=>`<div class="relic ${s.realm.relic===i?'using':''}"><div class="flex">${relicImg(i,39)}<div><strong>${name} · Stufe ${s.realm.ranks[i]+1}</strong><small>${relicNote(i)}</small></div></div><div class="pair">${beatBoss(i)?b('useRelic('+i+')',s.realm.relic===i?'Ablegen':'Anlegen',s.realm.relic===i?'soft':'primary')+(s.realm.ranks[i]<2?b('improve('+i+','+s.realm.ranks[i]+')',icon('ArrowUp',15)+'Ausbau '+coins(relicPrices[s.realm.ranks[i]]),'soft',s.money<relicPrices[s.realm.ranks[i]]?'disabled':''):'<small>Höchste Stufe</small>'):b('intro('+i+')',icon('Swords',16)+mons[i].name+' besiegen','soft')}</div></div>`).join('')+b('closePop()','Fertig','primary full end'))
}

function useRelic(i){
 if(!beatBoss(i))return
 s.realm.relic=s.realm.relic===i?-1:i
 save();render();forge()
}
function improve(i,n){
 if(!beatBoss(i)||s.realm.ranks[i]!==n||n>=2)return
 tick()
 const cost=relicPrices[n]
 if(s.money<cost)return
 s.money-=cost
 s.realm.ranks[i]++
 save();render();forge()
}
function popup(title,contents,mode=''){
 dialogMode=mode
 pop.innerHTML=`<div class="line"><h2>${title}</h2>${b('dismiss()',icon('X',22),'plain','aria-label="Schließen"')}</div>${contents}`
 if(!pop.open)pop.showModal()
 pop.scrollTop=0
 paintTravel()
}
function dismiss(){if(dialogMode==='victory'||dialogMode==='lost'){travel('map');return}closePop();if(tab===4)render()}
function closePop(){if(dialogMode==='inspect')tryGrade=null;pop.close();pop.innerHTML='';dialogMode=''}
pop.addEventListener('cancel',e=>{e.preventDefault();dismiss()})
pop.addEventListener('click',e=>{if(e.target===pop){let r=pop.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dismiss()}})
function sparks(type,n=18){
 return `<div aria-hidden="true" class="sparkles s${type}">${many(n,i=>`<i style="left:${(i*53+7)%99}%;top:${8+(i*29+23)%88}%;animation-delay:-${i%7+.31*i}s;animation-duration:${3.2+i%4}s"></i>`)}</div>`
}
function world(){
 return `<div class="heading line"><h1>Die Nachtlande</h1>${b('go(0)',icon('TentTree')+'Zum Lager','soft')}</div>
 <div class="mapLinks">${b("travel('steg')",icon('ArrowLeft')+'Zum Steg','textbtn')}${b('journal()',art('cup',23)+bossTotal()+' / 4','soft meter','aria-label="Trophäen ansehen"')}</div>
 <div class="scene pic-map" role="group" aria-label="Wähle ein Gebiet">${sparks(0,32)}
 ${mons.map((m,i)=>b(`intro(${i})`,`<span>${beatBoss(i)?icon('Check',14):icon('Swords',14)}${m.arena}</span>`,'pin',`style="--tone:${m.tint};left:${m.x}%;top:${m.y}%" aria-label="${m.arena} · ${m.name}"`)).join('')}
 ${b(`go(0)`,`<span>${icon('House',14)}Dein Lager</span>`,'pin cabin','style="--tone:#ffd074;left:52%;top:58%" aria-label="Dein Lager"')}</div>
 ${coastLinks()}
 <section class="quick">${[
 ['setup()', 'book','Vorbereitung',activePerks().size+' / 4 Questboni'],
 ['intro(0,true)','fire','Bosslauf',badgeTotal('rush')?'Meistertitel errungen':'Vier Kämpfe am Stück'],
 ['forge()','runes','Reliktschmiede',s.realm.relic<0?'Beute verbessern':relics[s.realm.relic][0]+' · Stufe '+(1+s.realm.ranks[s.realm.relic])],
 ['journal()', 'chest','Schatzkammer',bossTotal()+' / 4 Trophäen']
 ].map(([fn,pic,title,detail])=>b(fn,art(pic,40)+`<span><strong>${title}</strong><small>${detail}</small></span>`+icon('ChevronRight'),'tile')).join('')}</section>
 <div class="under">${fight&&!fight.over?b("travel('battle')",icon('Swords')+mOf().name+' · Kampf fortsetzen','primary'):fight?.rush&&fight.hp===0&&fight.i<3?b("winScreen()",icon('Crown')+'Segen wählen · Bosslauf fortsetzen','primary'):'Wähle ein Gebiet. Über die Hütte in der Mitte geht es zurück zum Lager.'}</div>`
}

function setup(){
 const perks=activePerks()
 popup('Vorbereitung','<p>Diese vier Tagesquests stärken dich bis Mitternacht. Die Boni gelten ab dem nächsten Kampf oder Bosslauf.</p>'+
 bonuses.map(([title,note,pic],i)=>b('openJournal()',art(pic,34)+'<span><strong>'+title+'</strong><small>'+note+'</small></span><i class="check">'+(perks.has(i)?icon('Check',17):'')+'</i>','tile full','aria-pressed="'+perks.has(i)+'"')).join('')+
 b('closePop()',perks.size+' von 4 Boni aktiv · Fertig','primary full end'))
}
function journal(){
 popup('Schatzkammer',`<div class="line income"><div>${coins(Math.floor(s.money)+' Gold')}</div><span class="sub">${bossTotal()} von 4 besiegt</span></div>`+
 mons.map((m,i)=>b(`intro(${i})`,`<i class="thumb pic-slot${i+1}1"></i><span><strong>${decor[i+1][2]}</strong><small>${beatBoss(i)?'Errungen'+(hasBadge('hard'+i)?' · Albtraum':'')+(hasBadge('clean'+i)?' · Makellos':''):m.name+' besiegen'}</small></span>${icon(beatBoss(i)?'CircleCheck':'Swords')}`,'tile full')).join('')+
 `<p>Beim ersten Sieg pro Boss erhältst du Gold. Ein makelloser Sieg ohne erlittenen Schaden bringt einmalig 50 zusätzliches Gold, der erste Sieg im Albtraum 100.</p><div class="notice">${icon('Crown',23)}<span>${badgeTotal('rush')?'Titel errungen · Hüter der Nacht':'Titel „Hüter der Nacht“ · Schließe einen Bosslauf ab.'}</span></div>`+
 b('forge()','Reliktschmiede','soft full end')+b("travel('home')",'Zimmer einrichten','primary full end'))
}
const mOf=()=>mons[fight.i]
const phase=()=>fight.hp<=fight.max/2?2:1
const fullHP=()=>100+(activePerks().has(1)?15:0)
function intro(i,rush=false){
 if(fight?.rush&&rush&&!fight.over)return travel('battle')
 if(fight?.rush&&rush&&fight.hp===0&&fight.i<3)return winScreen()
 const m=mons[i],ongoing=fight&&!fight.over
 let resume=ongoing?b("travel('battle')",`Fortsetzen · ${mOf().name}`,'soft full end'):''
 popup(rush?'Bosslauf':m.name,`<div class="landscape intro pic-b${i+1}">${travelerScene(i+1)}</div>
 <div class="line"><strong>${rush?'Vier Bosse · ein Leben':m.kind+' · '+m.arena}</strong>${coins(rush?(hasBadge('rush'+Number(hard))?0:350):beatBoss(i)?0:m.gold)}</div>
 <p>${rush?'Besiege alle vier Bosse nacheinander. Leben und Tränke bleiben zwischen den Kämpfen erhalten. Wähle nach jedem Sieg einen Segen. Der erste Lauf pro Stufe bringt 350 Bonusgold.':m.hint+' '+(beatBoss(i)?'Bereits besiegt. Einmalige Boni für Albtraum und makellose Siege sind möglich.':'Beim ersten Sieg erhältst du '+(i===0?'den Drachenteppich, ein Drachenei':'Möbel aus dem Set „'+decor[i+1][0]+'“')+' und ein Relikt.')}</p>
 <div class="seg mode">${['Normal','Albtraum'].map((name,k)=>b(`hard=${!!k};intro(${i},${rush})`,name,'',`aria-pressed="${hard===!!k}"`)).join('')}</div>
 <p>${hard?'Mehr Leben und Schaden für alle Bosse. Die Konter werden kniffliger.':'Der Boss wechselt bei halbem Leben in die zweite Phase.'} ${activePerks().size} von 4 Questboni aktiv. Stärke ${coastalStats().score} / 9 · ${coastalStats().atk} Angriff · ${coastalStats().life} LP.</p>
 ${s.realm.relic>=0?'<div class="notice">'+relicImg(s.realm.relic,26)+relicNote(s.realm.relic)+'</div>':''}
 ${resume}${b(`startFight(${i},${rush})`,icon('Swords')+(rush?'Bosslauf starten':ongoing?'Neu beginnen':'Kämpfen'),'primary full end')}
 ${ongoing?'<small>Ein Neustart beendet den laufenden Kampf.</small>':''}`)
}
function startFight(i,rush=false,prior=null){
 quiz=null
 const gearStats=prior?.gearStats||coastalStats()
 const m=mons[i],max=Math.ceil(m.hp*(hard?1.95:1.28)),perks=prior?.perks||[...activePerks()]
 const maxlife=prior?.maxlife||gearStats.life
 const relic=prior?.relic??s.realm.relic,power=prior?.power??relics[relic]?.[4][s.realm.ranks[relic]]??0
 fight={i,gearStats,relic,power,mirrored:false,max,hp:max,life:prior?.life??maxlife,maxlife,hard,rush,perks,turn:1,energy:gearStats.focus,combo:0,clean:true,
  damage:prior?.damage??gearStats.atk,pots:prior?.pots??gearStats.pots,over:false,note:'',locked:false,drinks:0,counters:0,missed:false}
 travel('battle')
}
function intent(){
 const f=fight,m=mOf(),p=phase(),strong=f.turn%3===0,special=f.turn%3===1
 const hit=Math.max(1,Math.round((special?m.heavy+4:strong?m.heavy:m.dmg)*(p===2?1.18:1)*(f.hard?1.48:1.08))-(f.relic===1?f.power:0)-f.gearStats.def)
 return {special,strong,hit,name:special?m.test:strong?m.move2:m.move}
}
function gauge(name,value,max,clr){
 return `<div class="gauge"><div class="line"><strong>${name}</strong><span>${value} / ${max}</span></div><div class="bar"><i style="width:${100*value/max}%;background:${clr}"></i></div></div>`
}
function arena(){
 const f=fight,m=mOf(),a=intent()
 const action=(fn,pic,title,hint,style,disabled=false)=>b(fn,`${pic}<span><strong>${title}</strong><small>${hint}</small></span>`,style,disabled||f.locked||f.over?'disabled':'')
 const fightScene=`<div class="scene pic-b${f.i+1} battle stage${phase()}" style="--tone:${m.tint}">${travelerScene(f.i+1)}${sparks(f.i+1,phase()===1?24:48)}<div id="fx"></div><div class="ribbon">${f.rush?'Boss '+(f.i+1)+' / 4 · ':''}${f.hard?'Albtraum · ':''}Phase ${phase()} · Zug ${f.turn}</div>${f.relic>=0?'<div class="ribbon wearing">'+relicImg(f.relic,20)+relics[f.relic][0]+'</div>':''}</div>`
 const last=f.note||'Kontere den Spezialangriff mit einer kurzen Prüfung.'
 return `<div class="heading line"><h1>${m.name}</h1>${b(`travel('map')`,icon('ArrowLeft')+'Karte','soft')}</div>
 <div class="battleLayout">${fightScene}<div class="hud" style="--tone:${m.tint}">
 ${gauge('Du',f.life,f.maxlife,'#60dcb7')}${gauge(m.name,f.hp,f.max,m.tint)}
 <div class="notice line signal"><div><strong>${a.name}</strong><small>${a.special?m.hint:'Nächster Angriff · '+a.hit+' Schaden'}</small></div><span class="hit">${a.special?'−'+a.hit+' LP':a.strong?'Schwer':'Normal'}</span></div>
 <div class="line resources"><span>Fokus ${many(3,k=>`<i class="${k<f.energy?'charged':''}"></i>`)}</span><span>${f.combo>1?f.combo+' Konter in Folge':f.hard?'Albtraum':'Normal'}</span></div>
 <div class="actions">
 ${a.special?action('challenge()',art('runes',34),'Kontern','Prüfung starten','primary counter'):''}
 ${action(`resolveTurn('hit')`,art('sword',31),'Angriff',(f.damage+(a.strong?f.gearStats.open:0))+' Schaden','soft')}
 ${action(`resolveTurn('guard')`,icon('Heart',24),'Schutz',a.special?'Halber Schaden':f.blocked?'Block ohne Fokus':'Block & Konter','soft')}
 ${action(`resolveTurn('spell')`,art('star',29),'Sternhieb',(11+f.gearStats.burst+(f.relic===2?f.power:0))+' Schaden','soft spell',f.energy<3)}
 ${action(`resolveTurn('heal')`,art('drop',27),'Trank · '+f.pots,'+'+(f.gearStats.potion+5)+' LP','soft heal',!f.pots||f.life>=f.maxlife)}
 </div><div class="last" role="status">${last}</div></div></div>
 <div class="under">${b('battleHelp()',icon('Info',16)+'Kampfregeln','textbtn')} ${b('retreat()',icon('RotateCcw',15)+'Neu starten','textbtn')}</div>`
}
function battleHelp(){
 popup('So kämpfst du',`<div class="explainer">${[
 ['runes','Kontern','Bei einem Spezialangriff löst du eine Prüfung. Richtig gibt es mindestens 36 Schaden und 2 Fokus. Bei einem Fehler trifft dich der Angriff.'],
 ['sword','Angriff & Schutz','Dein Schwert gibt 1 Fokus. Der erste Schutz in Folge gibt bei normalen und schweren Angriffen 1 Fokus. Er blockt normale und schwere Treffer und wirft 8 Schaden plus Rüstung zurück. Bei schweren Angriffen wirkt der Flankenbonus der Axt. Bei Spezialangriffen halbiert er nur den Schaden.'],
 ['star','Sternhieb','Bei 3 Fokus landest du einen sicheren Treffer mit 11 Schaden zusätzlich zum Wert der Rüstkammer. Der Gegner setzt diesen Zug aus.'],
 ['drop','Heiltrank','Ein Trank heilt 40 Leben plus Kronenbonus, ohne deinen Zug zu verbrauchen. Alle Einzelkämpfe starten mit frischen Tränken.']
 ].map(([pic,title,note])=>`<div class="flex">${art(pic,32)}<div><strong>${title}</strong><p>${note}</p></div></div>`).join('')}</div>${b('closePop()','Weiterkämpfen','primary full')}`)
}
function retreat(){popup('Neu starten?',`<p>${fight.rush?'Der Bosslauf beginnt wieder am Glutpass.':'Der aktuelle Kampf beginnt von vorn.'} Bereits verdientes Gold bleibt erhalten.</p><div class="pair">${b('closePop()','Zurück')}${b(`hard=fight.hard;startFight(${fight.rush?0:fight.i},${fight.rush})`,'Neu starten','primary')}</div>`)}
function burst(amount,lost){
 const el=$('fx')
 if(!el)return
 el.innerHTML=(amount?'<i class="slash"></i>':'')+(!lost?'<span class="shield"></span>':'')+[amount,lost].map((n,i)=>n?`<span class="floatNumber" style="left:${i?21:66}%;color:${i?'#ff9b9b':'#ffe987'}">−${n}</span>`+many(18,k=>`<i style="left:${i?21:66}%;--deg:${20*k}deg;--dis:${26+Math.random()*65}px;--fg:${i?'#ff9779':'#ffe687'}"></i>`):'').join('')
}
function resolveTurn(kind){
 const f=fight;if(!f||f.over||f.locked||page!=='battle'||tab!==5||pop.open)return
 const a=intent(),before=phase()
 let dealt=0,lost=a.hit,msg=''
 if(kind==='heal'){
  if(!f.pots||f.life===f.maxlife)return
  f.drinks++;f.pots--;const healed=Math.min(f.maxlife-f.life,f.gearStats.potion+5);f.life+=healed
  f.note=`Trank getrunken · +${healed} LP. Du bist weiter am Zug.`;render();return
 }
 if(kind==='spell'){
  if(f.energy!==3)return
  dealt=11+f.gearStats.burst+(f.relic===2?f.power:0);f.energy=0;lost=0;msg='Sternhieb'
 }else if(kind==='guard'){
  lost=a.special?Math.ceil(a.hit/2):0;dealt=a.special?0:8+f.gearStats.def;msg='Geschützt';if(!a.special&&!f.blocked)f.energy++
 }else if(kind==='hit'){dealt=f.damage+(a.strong?f.gearStats.open:0);msg='Angriff';f.energy++}
 else if(kind==='right'){
  f.counters++;f.combo++;dealt=10+f.gearStats.counter+Math.min(3,f.combo-1)*6;lost=0;msg='Konter gelungen';f.energy+=2
  if((f.gearStats.regen||f.relic===0)&&f.life<f.maxlife){let heal=Math.min(f.gearStats.regen+(f.relic===0?f.power:0),f.maxlife-f.life);f.life+=heal;msg+=' · +'+heal+' LP'}
 }else if(kind==='wrong'){
  msg='Konter verfehlt';f.combo=0
  if(f.relic===3&&!f.mirrored){f.mirrored=true;dealt=f.power;lost=0;msg='Spiegelmond aktiv'}
 }
 else return
 f.blocked=kind==='guard'
 if(kind!=='right'&&a.special){f.combo=0;f.missed=true}
 f.energy=Math.min(3,f.energy);f.hp=Math.max(0,f.hp-dealt);if(!f.hp)lost=0
 f.life=Math.max(0,f.life-lost);if(lost)f.clean=false
 f.note=(before!==phase()?'Phase 2! ':'')+msg+' · '+dealt+' Schaden · '+(lost?'−'+lost+' LP':'kein Treffer kassiert')
 f.turn++
 if(!f.hp||!f.life)f.over=true
 render();burst(dealt,lost)
 if(f.over){if(!f.hp)award();else if(!f.life)defeat()}
}
function defeat(){
 popup('Zurück ans Feuer',`<p>${mOf().name} hat dich besiegt. Nutze in der nächsten Runde Schutz vor schweren Treffern und spare deinen Sternhieb für den nächsten gefährlichen Angriff auf.</p>${b(`hard=fight.hard;startFight(${fight.rush?0:fight.i},${fight.rush})`,'Erneut versuchen','primary full end')}${b(`travel('map')`,'Zur Karte','soft full end')}`,'lost')
}

function award(){
 const f=fight
 if(!f||!f.over||f.hp>0||f.payout!==undefined)return
 tick()
 f.first=!beatBoss(f.i)
 f.payout=recordVictory(s.realm,f)
 s.money+=f.payout
 save();render();winScreen()
}
function winScreen(){
 const f=fight,i=f.i
 let next=f.rush&&i<3
 popup(f.rush&&i===3?'Hüter der Nacht':mOf().name+' besiegt',`<div class="loot"><div class="landscape pic-r${i+1}"></div><div class="line"><strong>${decor[i+1][0]}</strong>${f.payout?coins('+'+f.payout+' Gold'):'Übungssieg'}</div><p>${f.clean?'Makelloser Sieg! ':''}${!f.first?'In der Hütte verfügbar · '+decor[i+1][2]:i===0?'Drachenteppich und Ei erhalten. '+(unlockedPrize(0)?'Dein Drache ist geschlüpft!':'Dein Drache schlüpft nach sieben Tagen mit je drei Quests.'):'Neu in der Hütte · '+decor[i+1][2]}</p></div><div class="relic flex">${relicImg(i,36)}<div><strong>${relics[i][0]}</strong><small>${relicNote(i)}</small></div></div>`+
 (next?`<h3>Segen für ${mons[i+1].name} wählen</h3><div class="boons">${[['heart','Heilquelle','+35 Leben'],['sword','Schmiedefeuer','+6 Angriff'],['drop','Vorrat','+1 Trank']].map(([pic,t,v],k)=>b(`bless(${k})`,(k===0?icon('Heart',23):art(pic,24))+`<span>${t}<small>${v}</small></span>`)).join('')}</div>`:
 `${b("trySet(fight.i+1)",icon('House')+'Zimmerstil ansehen','primary full end')}${b("travel('map');forge()",'Zur Reliktschmiede','soft full end')}${b(`travel('map')`,'Zur Weltkarte','soft full end')}`),'victory')
}
function bless(k){
 const f=fight
 if(!f?.over||!f.rush||f.hp>0||f.i>=3)return
 if(k===0)f.life=Math.min(f.maxlife,f.life+35)
 if(k===1)f.damage+=6
 if(k===2)f.pots++
 hard=f.hard;startFight(f.i+1,true,f)
}


let quiz=null
const roll=n=>Math.floor(Math.random()*n)
function combatShuffle(n){
 const arr=Array.from({length:n},(_,i)=>i)
 for(let i=n-1;i>0;i--){let j=roll(i+1);[arr[i],arr[j]]=[arr[j],arr[i]]}
 return arr
}
function challenge(){
 if(!fight||fight.over||!intent().special||tab!==5||page!=='battle')return
 const f=fight,n=phase()+(f.hard?1:0),i=f.i
 quiz={i,n,step:0,watch:false,path:[],received:[]}
 const q=quiz
 if(i===0){
  q.len=n+2
  q.path=Array.from({length:q.len},()=>roll(3))
  q.board=many(q.len,r=>`<div class="fireRow" id="row${r}"><span>${r+1}</span>${many(3,k=>`<div class="${q.path[r]===k?'safe':'hot'}">${q.path[r]===k?icon('Check',18):art('fire',24)}</div>`)}</div>`)
 }else if(i===1){
  q.size=n+2;q.numbers=combatShuffle(q.size);q.rows=combatShuffle(q.size);q.cols=combatShuffle(q.size)
  const hole=roll(q.size**2)
  q.board=many(q.size**2,k=>{
   const val=q.numbers[(q.rows[Math.floor(k/q.size)]+q.cols[k%q.size])%q.size]
   if(k===hole){q.path=[val];return '<div class="gap">?</div>'}
   return `<div>${rune(val,q.size===5?26:32)}</div>`
  })
 }else if(i===2){
  for(let k=0;k<n+2;k++){let v=roll(5);if(q.path.at(-1)===v)v=(v+1)%5;q.path.push(v)}
 }else{
  q.path=combatShuffle(5).slice(0,n+2)
  if(q.n===3)q.path.push(q.path[1])
 }
 paintQuiz()
}
const paw=`<svg viewBox="0 0 32 32" width="25" height="25" fill="currentColor" aria-hidden="true"><ellipse cx="5" cy="12" rx="3.3" ry="4.3" transform="rotate(-25 5 12)"/><ellipse cx="12" cy="7" rx="3.5" ry="5"/><ellipse cx="21" cy="7" rx="3.5" ry="5"/><ellipse cx="28" cy="13" rx="3" ry="4.5"/><path d="M16 13c4 0 11 8 11 12s-4 5-7 4q-4-2-8 0c-4 1-7-1-7-4s7-12 11-12"/></svg>`
function paintQuiz(){
 const q=quiz,i=q.i
 const steps=`<div class="progressQ">${many(q.path.length,k=>`<i class="${k<q.step?'on':''}"></i>`)}</div>`
 let content=''
 if(i===0)content=`<p>Weiche jeder Feuerwelle aus. Wähle von oben nach unten für jede Reihe die sichere Spur.</p><div class="lanes">${q.board}</div>${steps}<div class="answers">${['Links','Mitte','Rechts'].map((name,k)=>b('answer('+k+')',name)).join('')}</div>`
 if(i===1)content=`<p>Jede Rune steht genau einmal in jeder Zeile und Spalte. Welche fehlt im Steinkern?</p><div class="seal" style="--n:${q.size}">${q.board}</div><div class="answers">${many(q.size,k=>b('answer('+k+')',rune(k,30)))}</div>`
 if(i===2)content=`<p>Merke dir die ${q.path.length} leuchtenden Spuren. Tippe sie danach in derselben Reihenfolge an.</p>
 <div class="answers paws">${many(5,k=>b('answer('+k+')',paw+(k+1),'soft',`id="paw${k}" ${q.ready&&!q.watch?'':'disabled'}`))}</div>${steps}
 <div class="under" id="prompt">${q.ready?'Du bist dran.':'Bereit für die Spur?'}</div>
 ${b('tracks()',icon('Eye')+(q.ready?'Noch einmal zeigen':'Spur zeigen'),'primary full end','id="watch"')}`
 if(i===3) content=`<p>Spiegle den Zauber. Tippe die gezeigten Runen von rechts nach links an.</p><div class="spellRow">${q.path.slice().reverse().map((k,j)=>`<span class="${j>=q.path.length-q.step?'dim':''}">${rune(k,33)}</span>`).join('')}</div>${steps}<div class="answers">${many(5,k=>b('answer('+k+')',rune(k,31)))}</div>`
 popup(mOf().test,content+`<div class="under">Bei Erfolg kein Gegentreffer und +2 Fokus.</div>`,'quiz')
 if(i===0)$('row'+q.step).classList.add('current')
}
function answer(k){
 const q=quiz
 if(!q||!pop.open||dialogMode!=='quiz'||q.watch||(q.i===2&&!q.ready))return
 const ok=q.path[q.step]===k
 if(ok&&++q.step<q.path.length){paintQuiz();return}
 quiz=null;closePop();resolveTurn(ok?'right':'wrong')
}
async function tracks(){
 const q=quiz;if(!q||q.watch)return
 q.watch=true;q.step=0;q.ready=false
 paintQuiz()
 $('watch').disabled=true
 const delay=ms=>new Promise(r=>setTimeout(r,ms))
 const active=()=>pop.open&&dialogMode==='quiz'&&q===quiz
 $('prompt').textContent='Gleich geht’s los …'
 await delay(500)
 for(const k of q.path){
  if(!active())return
  $('paw'+k).classList.add('lit');$('prompt').textContent='Spur '+(k+1)
  await delay(670-55*q.n)
  if(!active())return
  $('paw'+k).classList.remove('lit');$('prompt').textContent='·'
  await delay(240)
 }
 if(!active())return
 q.watch=false;q.ready=true;paintQuiz()
}
