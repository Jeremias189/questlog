
const outfitNames=['Umhänge','Kopfbedeckung','Ausrüstung']
const outfits=[
 ['Glutrot',0,'Roter Reisemantel','Feuerranken aus Gold','Drei flammende Stoffbahnen','#ff815d'],
 ['Waldläufer',65,'Grüner Waldumhang','Gestickte Eichenzweige','Blätterkrone und Goldwurzeln','#7cde88'],
 ['Nachtfrost',90,'Blauer Wollmantel','Schneekristall auf Winterfell','Gletterschultern und Eissäume','#6bd8ff'],
 ['Amethyst',125,'Violetter Umhang','Sichelmond und Sterne','Eine Galaxie aus Sternenstaub','#c289ff'],
 ['Sonnengold',200,'Goldener Umhang','Sonne und heller Kragen','Sonnenmantel aus Lichtseide','#ffd980'],
 ['Kapuze',0,'Schlichter Goldsaum','Ranken und Rubinbrosche','Hoher Kragen und Feuergold','#ff8a68'],
 ['Eisenhelm',80,'Genieteter Eisenhelm','Visier und roter Helmbusch','Goldflügel und Saphirvisier','#87ceff'],
 ['Wikingerhelm',150,'Bronze und Hörner','Fellkragen und Gravuren','Lavahörner und Glutvisier','#ff946e'],
 ['Zauberhut',180,'Hut mit Lederband','Goldsterne und Mondsichel','Sternenring und Amethysten','#c593ff'],
 ['Sonnenkrone',340,'Goldreif mit Rubin','Königskrone aus Samt','Strahlenkranz und Goldflügel','#ffcd57'],
 ['Wanderrucksack',0,'Kleine Ledertasche','Schlafrolle und Feldflasche','Kristalllaterne und Kompass','#ffc689'],
 ['Bronzeschwert',70,'Kurze Bronzeklinge','Rubin und Flügelgriff','Drachenflügel und Feuerklinge','#ff8353'],
 ['Frostklinge',135,'Heller Eisstahl','Kristallschneide','Eissplitter und Leuchtrunen','#83edff'],
 ['Mondstab',190,'Sichel aus Gold','Ranken und Mondstein','Goldflügel und Sternenorbit','#97aaff'],
 ['Sonnenaxt',260,'Einfache Schneide','Doppelaxt mit Rubin','Sonnenring und Feuerschneiden','#ff9e54']
]
outfits[18]=[...goods[18],'Dunkle Stahlplatten','Verstärkte Goldschultern','Titanenpanzer mit glühendem Kern','#ff9943']
outfits[19]=[...goods[19],'Geschwärztes Silber','Amethyste im Kronreif','Schwarzer Diamant mit violettem Feuer','#c793ff']
const quality=['Basis','Veredelt','Legendär']
function cloth(i,n){if(i>=18)return mythSprite(i,n+1);return `<i class="piece pic-g${i}-${n}" role="img" aria-label="${outfits[i][0]} Stufe ${n+1}"></i>`}
const goals=[
 ['Startteil','Schließe an drei Tagen deine Sportquest ab.','Besiege Aschenschwinge einmal ohne Schaden.'],
 ['Schließe eine Tagesquest ab.','Löse fünf Lichtpfade.','Besiege den Mooskoloss ohne Heiltrank.'],
 ['Löse ein Sternenecho.','Schließe fünf Sporttage ab.','Besiege Frostzahn auf Albtraum.'],
 ['Löse eine Runentafel.','Löse fünf Runentafeln auf Mittel.','Besiege die Spiegelkönigin ohne Schaden.'],
 ['Öffne eine Tagestruhe.','Öffne zehn Tagestruhen.','Schließe einen Bosslauf ab.'],
 ['Startteil','Lies an drei Tagen je 20 Seiten.','Besiege Aschenschwinge auf Albtraum.'],
 ['Schließe eine Sportquest ab.','Schließe fünf Sporttage ab.','Besiege den Mooskoloss auf Albtraum.'],
 ['Schließe drei Tagesquests ab.','Besiege Frostzahn.','Besiege Frostzahn ohne Schaden.'],
 ['Löse fünf verschiedene Runentafeln.','Löse drei schwere Runentafeln.','Besiege die Spiegelkönigin auf Albtraum.'],
 ['Besiege alle vier Bosse in einem Bosslauf.','Besiege jeden Boss auf Albtraum.','Schließe einen Bosslauf auf Albtraum ab.'],
 ['Startteil','Schließe drei Lerneinheiten ab.','Verdiene vier unterschiedliche Bosstrophäen.'],
 ['Erledige zwei Tagesquests.','Besiege Aschenschwinge.','Kontere jeden Drachenatem in einem siegreichen Kampf.'],
 ['Besiege Frostzahn.','Löse fünf Sternenechos.','Besiege Frostzahn auf Albtraum ohne Trank.'],
 ['Löse drei Lichtpfade.','Löse alle drei Rätselarten auf Mittel.','Kontere jeden Spiegelfluch in einem siegreichen Kampf.'],
 ['Besiege den Mooskoloss.','Schließe zehn Sporttage ab.','Besiege den Mooskoloss ohne Schaden.']
]
goals[18]=['Geheimer Schatz · Ersetzt den Umhang.','Nach Stufe 1 mit Gold aufwerten.','Nach Stufe 2 mit Gold aufwerten.']
goals[19]=['Geheimer Schatz · Ersetzt die Kopfbedeckung.','Nach Stufe 1 mit Gold aufwerten.','Nach Stufe 2 mit Gold aufwerten.']
function gearTargets(k){
 if(k>=18)return Array(3).fill(s.owned.includes(k)||s.realm.secrets.includes(k===18?0:4))
 const m=milestones(),c=badgeTotal('rush'),all=badgeTotal('hard'),h=hasBadge
 return [
 [true,m.sport>=3,h('clean0')],
 [m.tasks>=1,m.paths>=5,h('dry1')],
 [m.echo>=1,m.sport>=5,h('hard2')],
 [m.logic>=1,m.games[1]>=5,h('clean3')],
 [m.chests>=1,m.chests>=10,c>0],
 [true,m.read>=3,h('hard0')],
 [m.sport>=1,m.sport>=5,h('hard1')],
 [m.tasks>=3,beatBoss(2),h('clean2')],
 [m.logic>=5,m.games[2]>=3,h('hard3')],
 [c>0,all===4,h('rush1')],
 [true,m.study>=3,bossTotal()===4],
 [m.tasks>=2,beatBoss(0),h('counter0')],
 [beatBoss(2),m.echo>=5,h('pure2')],
 [m.paths>=3,m.medium===3,h('counter3')],
 [beatBoss(1),m.sport>=10,h('clean1')]
 ][k]
}
const ownedGrade=k=>s.owned.includes(k)?grade(k):0
const gearCost=(k,n)=>n===1?goods[k][1]:forgeCost(k,n)
function remainingGearCost(k,n){
 let total=0
 for(let i=ownedGrade(k)+1;i<=n;i++)total+=gearCost(k,i)
 return total
}
function purchase(k,n){
 // Recheck all gates here as a dialog may predate a sync from another device.
 if(!Number.isInteger(k)||!goods[k]||n<1||n>3||ownedGrade(k)+1!==n||!gearTargets(k)[n-1])return false
 tick()
 const price=gearCost(k,n)
 if(s.money<price)return false
 s.money-=price
 if(k>=18&&s.forge.length===15)s.forge.push(1,1,1,1,1)
 if(n===1)s.owned.push(k)
 s.forge[k]=n
 s.worn[slot(k)]=k
 return true
}
function gearAction(k,n){
 if(k!==previewItem||n!==tryGrade||slot(k)!==gearTab)return
 if(ownedGrade(k)===n)s.worn[gearTab]=k
 else if(!purchase(k,n))return inspectGear(k,n)
 closePop()
 previewItem=null;tryGrade=null
 finish(goods[k][0]+' · Stufe '+n+(coastKit(s)[gearTab]===k?' angelegt!':' im Lager angelegt!'))
}
// An outfit preview never replaces the comparison baseline. An independent
// battle loadout may contain tide items that are not in the regular shop.
let compareTiersInShop=false
function showTiers(k,compare=compareTiersInShop){
 compareTiersInShop=compare
 previewItem=k;tryGrade=null;render()
 const cards=document.querySelector('.evolve')
 if(cards.getBoundingClientRect().bottom>innerHeight-80)cards.scrollIntoView({block:'nearest'})
}
function shopPreview(k,n){
 const current=coastKit(s)[slot(k)],rank=coastLevel(s,current)
 return {current,rank,name:tideCombat.gear[current][0],rows:tideCombat.compareGear(current,rank,k,n)}
}
const signedBonus=v=>v<0?'−'+Math.abs(v):v>0?'+'+v:'±0'
const bonusColor=v=>v>0?'gain':v<0?'loss':'same'
function tierBonuses(k,n){
 const {rows}=shopPreview(k,n)
 const visible=rows.filter(r=>compareTiersInShop?r.delta:r.after)
 return '<span class="tierBonuses">'+(visible.length?visible.map(r=>{
   const value=compareTiersInShop?r.delta:r.after
   return '<span class="bonusValue '+(compareTiersInShop?bonusColor(value):'')+'"><b>'+signedBonus(value)+'</b> '+r.label+'</span>'
 }).join(''):'<span class="same">Unverändert</span>')+'</span>'
}
function gearTable(k,n){
 const {current,rank,name,rows}=shopPreview(k,n)
 const separate=s.coast.kit&&current!==k
 const hint=separate?'Für den Kampf musst du das Teil unter „Kampfausrüstung“ anlegen.':
   n<ownedGrade(k)?'Im Kampf zählt immer die höchste gekaufte Stufe.':''
 return '<div class="gearCompare" aria-live="polite">'+
   '<table><caption>Im Kampf aktiv · <b>'+name+' · St. '+rank+'</b></caption>'+
   '<thead><tr><th>Bonus</th><th>Aktiv</th><th>St. '+n+'</th><th>Differenz</th></tr></thead><tbody>'+
   rows.map(r=>'<tr><th scope="row">'+r.label+'</th><td>'+r.before+'</td><td>'+r.after+'</td><td class="'+bonusColor(r.delta)+'">'+signedBonus(r.delta)+'</td></tr>').join('')+
   '</tbody></table>'+(hint?'<small>'+hint+'</small>':'')+'</div>'
}
function wardrobe(){
 const k=outfit()[gearTab],t=outfits[k],has=ownedGrade(k),ready=gearTargets(k)
 const {current,name,rank}=shopPreview(k,1)
 return heading('Rüstkammer',b('go(6)',ic('LockKeyhole',16)+'Geheime Schätze','soft'))+
 b("openCoast('schmiede')",ic('Swords')+'Kampfausrüstung · Stärke '+coastalStats().score+' / 9','soft full battleGear')+
 '<div class="seg category">'+outfitNames.map((name,i)=>b('gearTab='+i+';previewItem=null;tryGrade=null;render()',name,'','aria-pressed="'+(gearTab===i)+'"')).join('')+'</div>'+
 '<div class="itemlist'+(gearTab===2?'':' relics')+'">'+many(gearTab===2?5:6,j=>{
   const i=j===5?18+gearTab:j+gearTab*5,n=ownedGrade(i)
   const status=s.worn[gearTab]===i?(current===i?'Angelegt':'Im Lager'):current===i?'Im Kampf':n?'Im Besitz':''
   return b('showTiers('+i+')',cloth(i,grade(i)-1)+'<span>'+goods[i][0].replace(/(Titanen|Diamant)(?=[a-z])/g,'$1<wbr>')+'</span>'+(n?'<small class="mint">'+status+' · '+n+'/3</small>':i>=18&&!gearTargets(i)[0]?'<small>Geheim</small>':coin(goods[i][1])),'choice','aria-pressed="'+(i===k)+'"')
 })+'</div>'+
 '<div class="line itemTitle"><h2>'+t[0]+'</h2><div class="seg gearMode" role="group" aria-label="Werte der drei Stufen">'+
 ['Boni','Vergleich'].map((label,i)=>b('showTiers('+k+','+!!i+')',label,'','aria-pressed="'+(!!i===compareTiersInShop)+'"')).join('')+'</div></div>'+
 '<small class="gearReference" aria-live="polite">'+(compareTiersInShop?'Im Kampf aktiv · '+name+' · St. '+rank:'Tippe auf eine Stufe für den direkten Vergleich.')+'</small>'+
 '<div class="evolve" style="--shine:'+t[5]+'">'+many(3,i=>{
  const n=i+1
  const flag=has>=n?'Im Besitz':n>has+1?'Erst Stufe '+(n-1):!ready[i]?(k>=18?'Geheim':n===3?'Meisterprüfung':'Aufgabe offen'):s.money>=gearCost(k,n)?'Kaufbereit':'Gold fehlt'
  return b('inspectGear('+k+','+n+')','<span class="tierTag">Stufe '+n+'</span><div class="display">'+cloth(k,i)+'</div><strong>'+quality[i]+'</strong>'+tierBonuses(k,n)+'<small>'+goals[k][i]+'</small><span class="gate">'+flag+'</span>'+(has>=n?'<span class="free">'+ic('Check')+'</span>':coin(gearCost(k,n))),'tier tier'+i,'aria-pressed="'+(n===visibleGrade(k,gearTab))+'"')
 })+'</div><div class="under">Kaufe die Stufen der Reihe nach. '+(k>=18?'Nach der geheimen Freischaltung bezahlst du jede Stufe mit Gold.':'Für die legendäre Stufe brauchst du eine Meisterprüfung.')+'</div>'
}
function inspectGear(k,n){
 previewItem=k;tryGrade=n
 const t=outfits[k],has=ownedGrade(k),ready=gearTargets(k)[n-1],cost=gearCost(k,n)
 const wear=has===n&&s.worn[gearTab]!==k
 const allowed=wear||has===n-1&&ready&&s.money>=cost
 const separate=s.coast.kit&&coastKit(s)[gearTab]!==k
 const label=wear?(separate?'Im Lager anlegen':'Anlegen'):
   n<has?'Schon verbessert':n===has?(separate?'Im Lager angelegt':'Angelegt'):
   n>has+1?'Kaufe zuerst Stufe '+(has+1):!ready?(k>=18?'Geheimer Schatz · Nur Vorschau':'Aufgabe noch offen'):
   s.money<cost?'Noch '+(cost-Math.floor(s.money))+' Gold nötig':
   (n===1?'Kaufen':'Aufwerten')+(separate?' & im Lager anlegen':' & anlegen')+' · '+cost+' Gold'
 const price=n>has&&!allowed?'<div class="gearPrice"><span>'+(n>has+1?'Gesamt bis Stufe '+n:'Preis')+'</span>'+coin(remainingGearCost(k,n))+'</div>':''
 render()
 popup(t[0]+' · '+quality[n-1],
 '<div class="tryGear"><div class="zoomFrame"><canvas data-camp="portrait" aria-label="Anprobe am Lagerfeuer"></canvas></div>'+cloth(k,n-1)+'</div>'+
 '<div class="seg mode">'+many(3,i=>b('inspectGear('+k+','+(i+1)+')','Stufe '+(i+1),'','aria-pressed="'+(n===i+1)+'"'))+'</div>'+
 '<p class="gearDescription">'+t[n+1]+'</p>'+gearTable(k,n)+
 '<div class="notice gearGoal">'+ic(ready||n<=has?'Check':'LockKeyhole')+'<span><strong>'+(k>=18?'Schatz':n===3?'Meisterprüfung':'Aufgabe')+'</strong><small>'+goals[k][n-1]+'</small></span></div>'+price+
 b('gearAction('+k+','+n+')',label,'primary full end',allowed?'':'disabled'),'inspect')
 paintCamps()
}
