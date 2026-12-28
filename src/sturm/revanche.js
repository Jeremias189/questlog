'use strict'
// A short trial for each returning boss. One collectible per victory type.
let trial=null
function mix(xs,random=Math.random){
 const a=xs.slice()
 for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
 return a
}
function testRun(i){
 const t={i,picks:[],failed:false,won:false}
 if(i===0){
    // Lane indices are zero-based. A chain to the edge forces planning ahead.
    const flip=Math.random()<.5
    t.lanes=[[1,3],[0,4],[1,4],[2],[1,3]].map(r=>r.map(n=>flip?4-n:n))
 }else if(i===1){
    const cards=mix([2,4,5,7,9,12])
    t.cards=cards
    const a=mix(cards).slice(0,3)
    t.goal=a[0]+a[1]+a[2]
 }else if(i===2){
    t.path=mix([0,1,2,3,4,5,6,7,8]).slice(0,7)
    t.ice=mix(t.path.slice(1,6)).slice(0,2)
    t.answer=t.path.filter(x=>!t.ice.includes(x))
    t.hide=false
 }else{
    t.echo=Math.floor(Math.random()*3)
    t.illusion=Math.random()<.5?1:2
 }
 return t
}
const echoMoves=['Schlag','Zauber','Parade']
function solveTrial(t,j){
 if(t.failed||t.won)return
 let n=t.picks.length
 if(t.i===0){
   const prev=n?t.picks[n-1]:2
   if(!t.lanes[n].includes(j)||Math.abs(prev-j)>1)return
   t.picks.push(j)
   if(n===4)t.won=true
   else if(!t.lanes[n+1].some(x=>Math.abs(x-j)<=1))t.failed=true
 }
 if(t.i===1){
   if(t.picks.includes(j))return
   t.picks.push(j)
   const left=t.goal-t.picks.reduce((v,k)=>v+t.cards[k],0)
   if(n===2&&left===0)t.won=true
   else if(n===2||left<=0)t.failed=true
 }
 if(t.i===2){
   if(!t.hide)return
   if(j!==t.answer[n]){t.failed=true;return}
   t.picks.push(j)
   if(n===4)t.won=true
 }
 if(t.i===3){
   // Strike beats spell, spell beats parry, parry beats strike.
   const opponent=n===t.illusion?(t.echo+1)%3:t.echo
   if((j+1)%3!==opponent){t.failed=true;return}
   t.picks.push(j);t.echo=j
   if(n===3)t.won=true
 }
}
function trialView(){
 const t=trial,n=t.picks.length
 const [bossName,arenaName,move,goal,prize]=oldBosses[t.i]
 let content=''
 if(t.i===0){
   const prev=n?t.picks[n-1]:2
   content='<p>Starte unten in der Mitte. Steige pro Reihe gerade oder schräg um ein Feld auf. Die erste sichere Spur kann in einer Sackgasse enden.</p><div class="lanes">'+
     t.lanes.map((xs,y)=>Array.from({length:5},(_,k)=>{
       const safe=xs.includes(k),active=y===n&&safe&&Math.abs(k-prev)<=1
       return button('answer '+k,t.picks[y]===k?svg('ok'):safe?'·':icon('flamme',24),'lane '+(safe?'safe':'hot'),(active?'':'disabled ')+'aria-label="Spur '+(k+1)+', Reihe '+(y+1)+'"')
     }).join('')).reverse().join('')+'<span class="origin">'+icon('sword',28)+'</span></div>'
 }else if(t.i===1){
   const left=t.goal-t.picks.reduce((sum,k)=>sum+t.cards[k],0)
   content='<p>Zwei Wurzeln, dann der Steinkern. Wähle genau drei verschiedene Steine. Triff die Summe <b>'+t.goal+'</b> exakt. Überschuss heilt den Koloss.</p><div class="line"><b>Noch '+left+' Kraft</b><span class="tag">'+n+' / 3</span></div><div class="rocks">'+t.cards.map((v,k)=>button('answer '+k,v,'',press(t.picks.includes(k))+(t.picks.includes(k)?' disabled':''))).join('')+'</div>'
 }else if(t.i===2){
   const reveal=!t.hide||t.failed
   content='<p>Merke dir die Nummern in aufsteigender Reihenfolge. Überspringe die zwei durchgestrichenen Felder. Decke die Fährte zu und tippe fünfmal.</p><div class="rocks ice">'+Array.from({length:9},(_,i)=>{
    const a=t.path.indexOf(i),cracked=t.ice.includes(i)
    return button('answer '+i,t.picks.includes(i)?svg('ok'):(reveal&&a!==-1?a+1:'·'),cracked&&reveal?'broken':'',press(t.picks.includes(i))+' aria-label="Feld '+(i+1)+'" '+(reveal?'disabled':''))
   }).join('')+'</div>'+(!t.hide?button('hidepath','Fährte zudecken','primary full'):'')
 }else{
   content='<p>Schlag schlägt Zauber. Zauber schlägt Parade. Parade schlägt Schlag. Die Königin kopiert deinen letzten Zug. Im violetten Spiegel wählt sie stattdessen den nächsten Begriff in dieser Reihenfolge.</p><div class="fact mt"><div class="line"><span class="tag">'+(t.illusion===n?'Violetter Spiegel':'Klarer Spiegel')+'</span><b>'+n+' / 4</b></div><h2 class="mt">Vorlage · '+echoMoves[t.echo]+'</h2><small>Abfolge · Schlag, Zauber, Parade, dann wieder Schlag.</small></div><div class="sw mt">'+echoMoves.map((m,i)=>button('answer '+i,m)).join('')+'</div>'
 }
 const result=t.won?'<div class="fact mt"><h3 class="mint">Prüfung geschafft</h3><p>Deine Trophäe · '+prize+'</p></div>':t.failed?'<p class="red">Versuch gescheitert. '+['Schau zuerst auf die schmalste Reihe und plane von dort zurück.','Überlege vor der ersten Wahl, welche zwei Zahlen zur dritten passen.','Die richtige Fährte ist wieder sichtbar. Streiche die beiden brüchigen Felder gedanklich.','Der violette Spiegel verschiebt den kopierten Zug um eine Position.'][t.i]+'</p>':''
 dialog(move,'<div class="kicker">'+bossName+' · Revanche</div>'+content+result+'<div class="line mt">'+button('retry','Neu beginnen','minor')+button('close','Zurück zu den Bossen')+'</div>')
 if(t.failed||t.won)modal.querySelectorAll('[data-do^="answer "]').forEach(b=>b.disabled=true)
}
