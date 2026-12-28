// Run from the repository root with Node 22+. Only synthetic objects, no browser or network.
import {readFileSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
const [rev='worktree',size='800',target='year.json']=process.argv.slice(2)
const source=f=>rev==='worktree'?readFileSync('src/'+f,'utf8'):execFileSync('git',['show',rev+':src/'+f],{encoding:'utf8'})
const part=(f,a,b)=>{const t=source(f),i=t.indexOf(a),j=t.indexOf(b,i+1);assert(i>=0&&j>i,a);return t.slice(i,j)}
const sections=[
 'let s,day,view,tab=5,quiz; const pop={open:false},render=()=>{},burst=()=>{},defeat=()=>{},travel=k=>page=k',
 part('game.html','const tradingQuest','let initial='),part('game.html','const level=','function tick()'),
 ...['camp.js','realm.js','outfit.js','armory.js','coast.js'].map(source),
 part('puzzle.js','const prize=', 'const paid='),
 part('battle.js','const mons=','function resetJourney'),part('battle.js','const mOf=', 'function intro('),
 part('battle.js','function startFight','function gauge'),part('battle.js','function resolveTurn','function defeat'),
 part('sturm/entry.js','function coastalStats','function coastLinks'),
 'const tideCombat=(()=>{'+source('sturm/duell.js')+';return {stats,act,intent,newFight,suggest:typeof suggestKit==="function"?suggestKit:null}})()',
 'const today=()=>s.days[day],selected=today,done=id=>today().done[id],tick=()=>{},award=()=>{s.money+=recordVictory(s.realm,fight)}',
 'const actual=milestones;let m; milestones=()=>m'
]
// The production turn functions run unchanged. Replace the renderer and time source only.
const generator=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const dates=Array.from({length:365},(_,i)=>new Date(Date.UTC(2027,0,i+1)).toISOString().slice(0,10))
const profiles=[
 // name, visit chance, completion per task, per puzzle, fight chance, counter accuracy, purchase focus
 ['Gelegentlich',.32,.42,.09,.13,.56,.63],
 ['Regelmäßig',.73,.69,.27,.25,.73,.60],
 ['Täglich',.97,.91,.74,.50,.92,.72],
 ['Rätsel',.78,.31,.89,.18,.79,.40],
 ['Kampf',.85,.56,.21,.9,.85,.39]
]
const simulate=new Function('assert',sections.join('\n')+'\nreturn '+run.toString())(assert)
function run(seed,p,dates,random,probe=false){
 const rng=random(seed),loot=random(seed+10751),battle=random(seed+20982),sea=random(seed+30360)
 const [name,visit,q,solve,duel,skill,focus]=p
 const log={seed,days:0,tasks:0,quests:0,chests:0,puzzle:0,idle:0,boss:0,spent:0,attempts:0,clears:0,tries:[0,0,0],wins:[0,0,0],snap:[]}
 s={money:0,xp:0,build:Array(6).fill(0),days:{},extra:[],hide:[],edits:{}}
 normalize();m=actual(s)
 const c=s.coast
 let last=0,dragon=false
 function fightOld(i,isHard,rush=false,prior=null){
   hard=isHard;startFight(i,rush,prior)
   for(let j=0;j<90&&!fight.over;j++){
     const a=intent()
     if(fight.pots&&fight.life<=fight.maxlife-40)resolveTurn('heal')
     if(probe)resolveTurn(fight.energy===3?'spell':'guard')
     else if(a.special)resolveTurn(battle()<skill?'right':'wrong')
     else if(fight.energy===3)resolveTurn('spell')
     else resolveTurn(a.strong||fight.life<=a.hit?'guard':'hit')
   }
   return fight.hp===0
 }
 const newDay=()=>s.days[day]={done:{},steps:{},pages:0,puzzles:{}}
 if(probe){
   day=view=dates[0];newDay()
   return Array.from({length:8},(_,i)=>{const won=fightOld(i%4,i>=4);return [won,fight.turn-1,fight.counters]})
 }
 const action=(a,i,n)=>coastAction(s,day,a,i,n)
 const has=(id)=>!!today().done[id]
 const total=(a)=>a.reduce((x,y)=>x+y,0)
 let gearDone=false
 for(let t=1;t<=365;t++){
   const active=rng()<visit
   const complete=Array.from({length:8},()=>rng()<q),puzzles=Array.from({length:9},()=>rng()<solve),challenge=rng()<duel
   if(active){
     day=view=dates[t-1]
     const d=newDay()
     if(last){
       const gain=Math.min(24*(t-last),offlineHours())*rate()
       s.money+=gain;log.idle+=gain
     }
     last=t;log.days++
     const rows=tasks()
     let count=0
     for(const [j,row] of rows.entries())if(complete[j]){
       d.done[row.id]=row.xp;count++;s.xp+=row.xp;s.money+=row.gold;log.quests+=row.gold
       if(row.id==='read')d.pages=20
       if(row.id==='market')d.tradingMinutes=20
     }
     if(count>=4){s.money+=chestGold();log.chests+=chestGold();s.xp+=50;d.claimed=true;m.chests++}
     for(let k=0;k<9;k++)if(puzzles[k]){
       const income=prize(k);d.puzzles[k]=income;s.money+=income;log.puzzle+=income;m.games[k]++
     }
     // O(1) rolling journal instead of rescanning all previous days on every shop check.
     for(const id of ['read','sport','study','am','pm'])m[id]+=Number(has(id))
     m.trade+=Number(has('market'));m.pages+=d.pages;m.tasks+=count;m.trios+=Number(count>=3)
     ;[m.logic,m.paths,m.echo]=[0,3,6].map(k=>total(m.games.slice(k,k+3)))
     m.medium=[1,4,7].filter(i=>m.games[i]).length
     m.hardGames=[2,5,8].filter(i=>m.games[i]).length
     m.puzzles=total(m.games)
     let old=s.money
     if(challenge){
       const i=s.realm.wins.indexOf(0),first=i!==-1
       const isHard=!first&&battle()<.58
       const rush=!first&&battle()<.13
       const id=first?i:Math.floor(battle()*4)
       for(let j=0;j<(rush?4:1);j++){
         log.attempts++
         if(!fightOld(rush?j:id,isHard,rush,j?fight:null))break
         log.clears++
         if(rush)fight.life=Math.min(fight.maxlife,fight.life+35)
       }
     }
     log.boss+=s.money-old
     if(!dragon&&m.trios>=7&&beatBoss(0)&&prizes(s)[0][6]){dragon=true;log.dragon=t}
     coastAdvance(s,day)
     if(sum(s.build)>=27&&t%2===0&&[0,1,2].some(i=>coastDone(s,day,i))){
       const i=[t%3,(t+1)%3,(t+2)%3].find(k=>coastDone(s,day,k))
       if(Object.keys(c.mail).length<18)action('mail',i)
     }
     // One visit can fund several purchases. Prefer cheap upgrades, vary investment priority.
     for(let step=0;step<14;step++){
       const options=[]
       for(const g of [0,1]){
         const vec=g?s.skills:s.build
         vec.forEach((v,i)=>{if(v<6){const cost=costs(i,g);options.push({cost,score:cost*(g?focus:1-focus)*(.7+loot()*.6),buy:()=>{s.money-=cost;vec[i]++}})}})
       }
       if(!gearDone){
         const candidates=[]
         for(let k=0;k<15;k++){
           const n=ownedGrade(k)+1
           if(n<=3&&gearTargets(k)[n-1])candidates.push({cost:gearCost(k,n),score:gearCost(k,n)*(name==='Kampf' ? .23 : .87),buy:()=>purchase(k,n)})
         }
         if(candidates.length)options.push(...candidates)
         if(s.owned.length===15&&s.forge.every(k=>k===3))gearDone=true
       }
       const best=options.filter(a=>a.cost<=s.money).sort((a,b)=>a.score-b.score)[0]
       if(!best)break
       best.buy()
       for(const n of [18,27,36])if(!log['b'+n]&&sum(s.build)>=n)log['b'+n]=t
     }
     if(log.b36){
       coastAdvance(s,day)
       for(const i of [1,2,0,3])if(!c.built[i]&&s.money>=islandPrices[i])action('build',i)
       if(sum(c.built)===4)log.island??=t
       if(m.tasks-c.start-c.runs*6>=6&&c.built[1]){action('land',c.runs);log.trip??=t}
       if(c.runs&&challenge){
         const rank=c.wins.indexOf(0)
         if(rank>=0){
           // Optional behavioural sensitivity run. Both primary cohorts use automatic outfits.
           if(process.env.ADAPT==='1'&&tideCombat.suggest&&log.tries[rank]===2){
             const now=coastRead(s,day)
             action('kit',tideCombat.suggest(now.levels,now.perks,rank))
           }
           log.tries[rank]++
           const f=tideCombat.newFight(coastalStats(),rank,sea)
           while(!f.end){
             const a=tideCombat.intent(f)
             if(f.life<=f.s.life-35&&f.pots)tideCombat.act(f,'potion')
             const cmd=a.k==='rune'?(sea()<skill?'right':'wrong'):a.k==='slam'?'guard':f.focus===3?'spell':'strike'
             assert(tideCombat.act(f,cmd))
           }
           if(f.end==='won'){
             old=s.money;action('win',rank);log.boss+=s.money-old;log.wins[rank]++
             if(!rank)log.nerath=t
           }
         }
       }
       for(let i=0;i<3;i++){
         if(c.tower[i]<2&&s.money>=towerPrices[c.tower[i]+1])action('tower',i,c.tower[i]+1)
         if(scales(c)>0&&c.tide[i]<3)action('tide',i,c.tide[i]+1)
       }
     }
     if(!Number.isFinite(s.money)||s.money<0)throw Error('negative balance')
   }
   if(t%30===0||t===365)log.snap.push([sum(s.build),s.money,s.xp,sum(s.skills)])
 }
 assert.deepEqual(actual(s),m)
 validateCoast(s)
 log.gold=Math.round(s.money);log.spent=log.idle+log.chests+log.boss+log.quests+log.puzzle-log.gold
 Object.assign(log,{level:level(),tasks:m.tasks,build:sum(s.build),skills:sum(s.skills),gear:sum(s.owned.map(k=>s.forge[k])),bosses:bossTotal(),runs:c.runs,tower:sum(c.tower),tide:sum(c.tide),stars:c.stars.length,scales:scales(c),mail:Object.keys(c.mail).length})
 return log
}
const base=27122026
const guard=simulate(base,profiles[0],dates,generator,true)
const results=profiles.map((p,j)=>{
 const rows=Array.from({length:+size},(_,i)=>simulate(base+j*100000+i,p,dates,generator))
 const events=['b18','b27','b36','island','trip','nerath','dragon']
 const quant=(a,x)=>a.length?a.sort((a,b)=>a-b)[Math.floor((a.length-1)*x)]:null
 const avg=a=>+(a.reduce((v,n)=>v+n,0)/a.length).toFixed(2)
 const totals=k=>rows.map(r=>r[k])
 const metrics=Object.fromEntries(Object.keys(rows[0]).filter(k=>!['seed','snap','tries','wins',...events].includes(k)).map(k=>[k,avg(totals(k))]))
 const milestones=Object.fromEntries(events.map(k=>{const a=totals(k).filter(Boolean);return [k,[a.length,...[.1,.5,.9].map(q=>quant(a,q))]]}))
 const trend=rows[0].snap.map((row,i)=>row.map((_,j)=>avg(rows.map(r=>r.snap[i][j]))))
 const fights=[0,1,2].map(j=>['wins','tries'].map(k=>totals(k).reduce((n,r)=>n+r[j],0)))
 console.log(p[0],metrics.gold,milestones.b36,metrics.tide)
 return {profile:p,metrics,milestones,trend,fights}
})
writeFileSync(target,JSON.stringify({adapt:process.env.ADAPT==='1',seed:base,days:365,n:+size,rev,guard,results},null,2)+'\n')
