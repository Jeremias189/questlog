const games=[
 ['Runentafel','Logisches Denken','Ergänze die fehlenden Symbole.','runelogic'],
 ['Lichtpfad','Räumliches Denken','Leite das Licht durch ein Labyrinth.','runepath'],
 ['Sternenecho','Merkfähigkeit','Merke dir die Reihenfolge der Sterne.','runemem']
]
const difficulties=['Leicht','Mittel','Schwer']
const solved=d=>Object.keys(d.puzzles||{}).length
const puzzleGold=d=>sum(Object.values(d.puzzles||{}))
const prize=id=>[10,15,25][id%3]+s.skills[4]*2
const paid=id=>today().puzzles?.[id]>0
const runeNames=[['Windrune','Morgenstern','Geweih','Blitz','Bergspitze'],['Smaragd','Sonne','Mond','Flügelherz','Saphir'],['Blatt','Flamme','Zauberhut','Pilz','Eiskristall']]
let runeStyle=0
try{runeStyle=Number(localStorage.getItem('questlog-runes'))||0}catch{}
if(!runeNames[runeStyle])runeStyle=0
function rune(v,size=32){
 if(v<0)return ''
 return '<img src="rune-'+runeStyle+v+'.png" alt="'+runeNames[runeStyle][v]+'" class="gemRune" width="'+size+'" height="'+size+'">'
}
function switchRune(i){
 runeStyle=i
 try{localStorage.setItem('questlog-runes',String(i))}catch{}
 render()
}
function stylePicker(){
 return '<div class="runeChoice">'+['Nordlicht','Königsschatz','Zauberwald'].map((name,i)=>btn('switchRune('+i+')','<img width="29" height="29" class="gemRune" alt="" src="rune-'+i+'0.png">'+name,runeStyle===i?'picked':'')).join('')+'</div>'
}
function puzzleHub(){
 return '<section><div class="flex between"><h2>Deine Prüfungen</h2><span class="count">'+solved(today())+' / 9</span></div><p>Für jede Stufe bekommst du einmal am Tag Gold. Danach kannst du mit neuen Aufgaben weiterüben.</p>'+stylePicker()+'</section>'+
 '<div class="boards">'+games.map(([name,skill,desc,cls],i)=>{
 let svg=art(['runes','compass','sky'][i],74)
 return '<section class="card trial '+cls+'"><div class="trialArt">'+svg+'</div><small>'+skill+'</small><h3>'+name+'</h3><p>'+desc+'</p><div class="stack">'+seq(3,k=>{
   let id=i*3+k
   return btn('play('+id+')','<span>'+difficulties[k]+'</span>'+(paid(id)?'<span class="mint flex">'+ic('Check',16)+'Üben</span>':coin('+'+prize(id)))+ic('ChevronRight',15),'soft round')
 })+'</div></section>'
 }).join('')+'</div>'
}
let round=null
function randomizer(seed){
 return n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed/4294967296*n)}
}
function shuffled(list,rng){
 const copy=[...list]
 for(let i=copy.length-1;i>0;i--){let j=rng(i+1);[copy[i],copy[j]]=[copy[j],copy[i]]}
 return copy
}
const nums=n=>Array.from({length:n},(_,i)=>i)
function logicBoard(n,rng){
 const order=()=>shuffled(nums(n),rng),rows=order(),cols=order(),symbols=order()
 const ans=nums(n*n).map(i=>symbols[(rows[Math.floor(i/n)]+cols[i%n])%n])
 let cells=ans.slice(),holes=0
 // Remove only values that can be recovered in reverse by single-cell deduction.
 for(let i of shuffled(nums(n*n),rng)){
   const old=cells[i];cells[i]=-1
   if(candidates(cells,n,i).length!==1)cells[i]=old
   else holes++
   if(holes===[4,8,14][n-3])break
 }
 return {cells,ans,fixed:cells.map(v=>v>=0),focus:cells.indexOf(-1)}
}
const shares=(a,b,n)=>a%n===b%n||Math.floor(a/n)===Math.floor(b/n)
const candidates=(cells,n,i)=>nums(n).filter(v=>!cells.some((other,j)=>i!==j&&shares(i,j,n)&&other===v))
const directions=[1,2,4,8]
const rotate=mask=>(mask<<1&15)|(mask>>3)
function pathBoard(n,rng){
 // Build a guaranteed route between opposite corners, then rotate tiles independently.
 let cells=nums(n*n).map(()=>[3,5,6,9,10,12][rng(6)]),route=[0],last=n*n-1
 function extend(i){
   if(i===last)return route.length>=2*n-1+(n>3?2:0)
   let choices=[i>=n?i-n:-1,i%n<n-1?i+1:-1,i<last-n+1?i+n:-1,i%n?i-1:-1]
   for(let p of shuffled(choices,rng)){
     if(p<0||route.includes(p))continue
     route.push(p);if(extend(p))return true;route.pop()
   }
   return false
 }
 extend(0)
 const dir=(a,b)=>a-b===1?8:a-b===-1?2:a-b===n?1:4
 route.forEach((v,i)=>{cells[v]=(i?dir(v,route[i-1]):8)|(v===last?2:dir(v,route[i+1]))})
 const ans=cells.slice()
 cells=cells.map(v=>{for(let k=rng(4);k>0;k--)v=rotate(v);return v})
 if(cells[0]===ans[0])cells[0]=rotate(cells[0])
 if(trace(cells,n).won){while(cells[0]&8)cells[0]=rotate(cells[0])}
 return {cells,route,ans}
}
function trace(cells,n){
 let i=0,enter=8,light=new Set()
 while(i>=0&&i<cells.length&&!light.has(i)&&(cells[i]&enter)){
   light.add(i)
   const exit=cells[i]^enter
   if(i===n*n-1&&exit===2)return {light,won:true}
   if((exit===2&&i%n===n-1)||(exit===8&&i%n===0))break
   const dir=directions.indexOf(exit)
   i+=[-n,1,n,-1][dir];enter=directions[(dir+2)%4]
 }
 return {light,won:false}
}
function play(id,training=false){
 if(!Number.isInteger(id)||id<0||id>=9)return
 const kind=Math.floor(id/3),difficulty=id%3,n=3+difficulty,practice=training||paid(id)
 const rng=randomizer(practice?now():Math.floor(Date.parse(day)/86400000)*77+id*41803)
 round={date:day,id,kind,difficulty,n,practice,training,won:false,message:''}
 if(kind===0)Object.assign(round,logicBoard(n,rng))
 if(kind===1)Object.assign(round,pathBoard(n,rng))
 if(kind===2){
   round.n=difficulty===2?4:3
   round.order=shuffled(nums(round.n**2),rng).slice(0,4+difficulty*2)
   round.state='ready';round.clicks=[]
 }
 round.original=round.cells?.slice()
 modal.classList.add('gameDialog')
 show(games[kind][0],'<div id="playArea"></div>')
 paintBoard()
 modal.scrollTop=0
}
function paintBoard(){
 let r=round
 if(!r||!$('playArea'))return
 const {kind,difficulty,n,id,practice}=r
 let top='<div class="flex between difficulty"><span>'+difficulties[difficulty]+'</span>'+(practice?'Übung':coin('+'+prize(id)+' Gold'))+'</div>'
 let text=['Jedes Symbol kommt in jeder Zeile und Spalte genau einmal vor. Wähle ein freies Feld und dann ein Symbol.','Drehe die Teile durch Antippen. Verbinde den Eingang oben links mit dem Ausgang unten rechts. Nicht alle Teile müssen leuchten.','Merke dir die leuchtenden Sterne und tippe sie danach in derselben Reihenfolge an.'][kind]
 let board='',tools='',msg=r.message
 const lit=kind===1?trace(r.cells,n).light:null
 for(let i=0;i<n*n;i++){
   let content='',cls='',disabled=false
   if(kind===0){
     let a=r.cells[i],bad=a!==-1&&r.cells.some((v,j)=>j!==i&&v===a&&shares(i,j,n))
     content=rune(a,n===5?25:32);disabled=r.fixed[i]
     cls=(disabled?'fixed ':'')+(r.focus===i?'focus ':'')+(bad?'bad':'')
   }else if(kind===1){
     let shape=directions.map((v,k)=>(r.cells[i]&v)?['M20 20V0','M20 20H40','M20 20V40','M20 20H0'][k]:'').join('')
     content='<svg width="100%" height="100%" viewBox="0 0 40 40"><path d="'+shape+'" stroke="currentColor" stroke-width="6"/><circle cx="20" cy="20" r="4" fill="currentColor"/></svg>'
     cls=(lit.has(i)?'powered ':'')+(i===0?'inlet':i===n*n-1?'outlet':'')
   }else{
     let k=r.clicks.indexOf(i)
     cls=(r.flash===i?'shine ':'')+(k>=0?'marked':'')
     content=k>=0?k+1:ic('Sparkles',24)
     disabled=r.state!=='input'||k>=0
   }
   board+='<button class="cell '+cls+'" aria-label="Zeile '+(Math.floor(i/n)+1)+', Spalte '+(i%n+1)+(kind===0&&r.cells[i]>=0?', '+runeNames[runeStyle][r.cells[i]]:'')+'" onclick="moveTile('+i+')" '+(disabled?'disabled':'')+'>'+content+'</button>'
 }
 if(kind===0)tools='<div class="symbols">'+seq(n,i=>btn('putRune('+i+')',rune(i,22),'symbol'))+btn('putRune(-1)',ic('Eraser',19),'symbol')+'</div>'
 if(kind===2){
   msg=msg||(r.state==='watch'?'Schau genau hin …':r.state==='input'?'Du bist dran · '+r.clicks.length+' / '+r.order.length:r.order.length+' Sterne')
   tools=btn('showEcho()',r.state==='ready'?'Starten':r.state==='watch'?'Merken …':'Erneut zeigen','primary wide',r.state==='watch')
 }else tools+='<div class="flex between boardActions">'+btn('resetBoard()',ic('RotateCcw',16)+'Neustart','soft')+btn('giveHint()',ic('Lightbulb',16)+'Tipp','soft')+'</div>'
 if(!practice&&s.realm.awards.includes(4)&&!today().oracle)tools+=btn('crystalHint()','Kristallhilfe · 1 Zug','soft wide oracle',kind===2&&r.state!=='input')
 $('playArea').innerHTML=top+'<p>'+text+'</p><div class="gridGame mode'+kind+'" style="--size:'+n+'">'+board+'</div><div class="clue" role="status">'+esc(msg)+'</div>'+tools
}
function resetBoard(){
 const r=round
 if(!r||r.won||!r.cells)return
 r.cells=r.original.slice();r.focus=r.cells.indexOf(-1);r.message='';paintBoard()
}
function crystalHint(){
 const r=round
 if(!r||r.won||r.practice||r.date!==day||date()!==day||today().oracle||!s.realm.awards.includes(4))return
 if(r.kind===2&&r.state!=='input')return
 const i=r.kind===0?r.cells.findIndex((v,j)=>v!==r.ans[j]):
   r.kind===1?r.route.find(j=>r.ans[j]!==r.cells[j]):r.order[r.clicks.length]
 if(!Number.isInteger(i)||i<0)return
 today().oracle=true
 save()
 if(r.kind===0){r.focus=i;putRune(r.ans[i])}
 else if(r.kind===1){
   r.cells[i]=r.ans[i]
   if(trace(r.cells,r.n).won)return victory()
 }else moveTile(i)
 if(!r.won){r.message='Kristallhilfe · Zeile '+(Math.floor(i/r.n)+1)+', Spalte '+(i%r.n+1);paintBoard()}
}
function giveHint(){
 const r=round
 if(!r||r.won)return
 if(r.kind===0){
   const wrong=r.cells.findIndex((v,i)=>v!==-1&&v!==r.ans[i])
   if(wrong>=0){r.focus=wrong;r.message='Prüfe das markierte Feld. Dieser Wert blockiert die Lösung.'}
   else{
     r.focus=r.cells.findIndex((v,i)=>v===-1&&candidates(r.cells,r.n,i).length===1)
     r.message='Im markierten Feld bleibt nur ein Symbol übrig. Vergleiche Zeile und Spalte.'
   }
 }else{
   const i=r.route.find(j=>r.ans[j]!==r.cells[j])
   r.message='Eine mögliche Route geht durch Zeile '+(Math.floor(i/r.n)+1)+', Spalte '+(i%r.n+1)+'. Drehe dieses Teil.'
 }
 paintBoard()
}
function putRune(v){
 let r=round
 if(!r||r.won||r.kind!==0||r.fixed[r.focus])return
 r.cells[r.focus]=v
 if(r.cells.every((a,i)=>a===r.ans[i]))return victory()
 const bad=r.cells.some((a,i)=>a>=0&&r.cells.some((b,j)=>a===b&&i!==j&&shares(i,j,r.n)))
 r.message=bad?'Ein Symbol kommt doppelt vor. Prüfe die roten Felder.':''
 if(v!==-1&&!bad){
   let i=r.cells.indexOf(-1,r.focus+1)
   r.focus=i<0?r.cells.indexOf(-1):i
 }
 paintBoard()
}
function moveTile(i){
 const r=round
 if(!r||r.won)return
 r.message=''
 if(r.kind===0){if(!r.fixed[i])r.focus=i}
 if(r.kind===1){
   r.cells[i]=rotate(r.cells[i])
   if(trace(r.cells,r.n).won)return victory()
 }
 if(r.kind===2){
   if(r.state!=='input')return
   if(i!==r.order[r.clicks.length]){
     r.state='retry';r.message='Das war nicht der nächste Stern. Versuche die Folge noch einmal.'
   }else{
     r.clicks.push(i)
     if(r.clicks.length===r.order.length)return victory()
   }
 }
 paintBoard()
}
async function showEcho(){
 const r=round
 if(!r||r.won||r.state==='watch')return
 r.state='watch';r.clicks=[];r.message='';paintBoard()
 const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))
 await wait(450)
 for(let i of r.order){
   if(r!==round||!modal.open)return
   r.flash=i;paintBoard();await wait(550-r.difficulty*55)
   if(r!==round||!modal.open)return
   r.flash=-1;paintBoard();await wait(200)
 }
 if(r!==round||!modal.open)return
 r.state='input';paintBoard()
}
function victory(){
 const r=round
 if(!r||r.won||day!==r.date||date()!==day)return
 r.won=true
 let amount=0
 if(!r.practice&&!paid(r.id)){
   tick();amount=prize(r.id)
   today().puzzles??={};today().puzzles[r.id]=amount
   s.money+=amount;save()
 }
 render()
 const next=nums(9).map(i=>(r.id+i+1)%9).find(i=>!paid(i))
 $('playArea').innerHTML='<div class="win pop">'+art('cup',86)+'<h2>Geschafft!</h2>'+(amount?coin('+'+amount+' Gold',26):'<b>Übung abgeschlossen</b>')+
 '<p>'+['Du hast alle Symbole ohne Wiederholung angeordnet.','Der Weg vom Eingang bis zum Ausgang leuchtet.','Alle '+(r.order?.length||0)+' Sterne in der richtigen Reihenfolge!'][r.kind]+'</p><p>'+solved(today())+' von 9 Tagesrätseln gelöst</p></div><div class="stack">'+
 (r.training?btn('play('+r.id+',true)','Weiterüben','primary')+btn('modal.close()','Zurück zur Hütte'):(next===undefined?btn('modal.close()','Zur Übersicht','primary'):btn('play('+next+')','Nächstes Rätsel','primary'))+btn('play('+r.id+')','Weiterüben · ohne Gold'))+'</div>'
}
$('modal').addEventListener('close',()=>{if($('modal').open)return;round=null;$('modal').classList.remove('panorama','gameDialog')})
