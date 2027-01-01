import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const load=name=>readFileSync('src/'+name+'.js','utf8')
function game(){
 return new Function(['camp','outfit','realm','coast','series','merge'].map(load).join('\n')+`
 const d='2026-12-28'
 const emptyDay=()=>({done:{},steps:{},pages:0,claimed:false})
 function updateQuestPlan(){}
 let s={name:'Test',days:{[d]:emptyDay()},stamp:10,money:3000,xp:0,hide:[],extra:[],edits:{},build:[6,6,6,6,6,6]}
 normalize()
 const act=(...args)=>coastAction(s,d,...args)
 const view=()=>coastRead(s,d)
 return {s,d,act,view,blankCoast,validateCoast,coastAction,coastAdvance,coastRead,mergeProgress,emptyDay}
 `)()
}
test('legacy saves work. Only building levels count towards the crossing',()=>{
 const g=game(),{s,d,act}=g
 delete s.coast
 g.validateCoast(s)
 s.skills.fill(6)
 s.build[5]=5
 g.coastAdvance(s,d)
 assert.equal(g.view().open,false)
 for(const action of ['tower','build','set','land','win','tide'])assert.equal(act(action,0,1),false)
 s.days[d].done.sport=60
 s.build[5]=6
 g.coastAdvance(s,d)
 assert.equal(g.view().open,true)
 assert.equal(g.view().miles,0)
 assert.equal(act('build',1),true)
 assert.equal(act('build',1),false)
 assert.equal(s.money,2720)
 assert.equal(act('tower',0,2),false)
 assert.deepEqual(s.realm.room,[0,0,0,0,0,0])
 g.validateCoast(s)
})
test('actual quests, trading and letters share one daily journal. No prize for training',()=>{
 const g=game(),{s,d,act,view}=g
 s.build=[4,4,4,4,5,5]
 assert.equal(act('mail',1),false)
 s.build[0]++
 assert.equal(act('mail',1),true)
 assert.equal(act('mail',0),true)
 s.days[d].done={study:40,market:30}
 assert.equal(act('mail',1),false)
 assert.deepEqual(view().counts,[1,0,0])
 assert.equal(view().perks[2],false)
 s.days[d].tradingMinutes=20
 assert.equal(view().perks[2],true)
 assert.equal(act('win',0),false)
 assert.equal(act('trial',0),false)
 s.realm.wins[0]=1
 assert.equal(act('trial',0),true)
 assert.equal(act('trial',0),false)
})
test('six miles once, carry surplus, no re-claim or skipping tide tiers',()=>{
 const g=game(),{s,d,act,view}=g
 g.coastAdvance(s,d)
 s.days[d].done={study:40,read:40,sport:60,am:20,pm:20,market:30,suppPM:20}
 assert.equal(view().miles,2)
 assert.equal(act('land',0),false)
 act('build',1)
 assert.equal(view().miles,6)
 assert.equal(act('land',0),true)
 assert.equal(act('land',0),false)
 assert.equal(view().miles,1)
 assert.equal(act('win',0),true)
 assert.equal(act('win',0),false)
 assert.equal(s.money,2870)
 assert.equal(act('kit',[0,5,11]),false)
 assert.equal(act('tide',2,2),false)
 assert.equal(act('tide',2,1),true)
 assert.equal(act('tide',1,1),false)
 assert.equal(act('kit',[0,5,17]),true)
 assert.deepEqual(s.worn,[0,5,10])
 assert.equal(act('set',0),false)
 act('build',3);assert.equal(act('set',0),true)
 act('kit',null)
 assert.deepEqual(view().kit,s.worn)
 assert.deepEqual(s.coast.sets[0],[0,5,17])
 g.validateCoast(s)
 s.coast.tide[0]=1
 assert.throws(()=>g.validateCoast(s))
})
test('four separate days, including backdating across New Year, earn a single scale',()=>{
 const g=game(),{s,d,act}=g
 act('build',2)
 for(const k of [d,'2026-12-29','2026-12-30','2027-01-03'])s.days[k]={...g.emptyDay(),done:{sport:60}}
 g.coastAdvance(s,'2027-01-04')
 g.coastAdvance(s,'2027-01-05')
 assert.deepEqual(s.coast.stars,[d])
 assert.equal(g.coastRead(s,'2027-01-05').scales,1)
 assert.deepEqual(g.coastRead(s,'2027-01-05').days,[])
})
test('room tiers are sequential, mixable, re-equipping is free',()=>{
 const g=game(),{s,d,act}=g
 for(let i=10;i<23;i++)s.days['2026-12-'+i]={...g.emptyDay(),done:{pm:20,read:40},claimed:true}
 g.coastAdvance(s,d)
 assert.equal(act('tower',0,2),false)
 assert.equal(act('tower',0,1),true)
 assert.equal(act('tower',0,2),true)
 assert.equal(act('tower',2,1),true)
 assert.equal(act('tower',2,2),false)
 assert.equal(act('tower',0,0),true)
 assert.deepEqual(s.coast.room,[0,0,1])
 assert.equal(act('tower',0,2),true)
 assert.equal(s.money,2480)
 g.validateCoast(s)
})
test('two devices combine purchases, never pay twice or spend the same coins twice',()=>{
 const g=game(),{s,d}=g
 g.coastAdvance(s,d)
 const buy=(v,i)=>{const copy=structuredClone(v);g.coastAction(copy,d,'build',i);return copy}
 const same=g.mergeProgress(s,buy(s,1),buy(s,1))
 assert.equal(same.state.money,2720)
 const separate=g.mergeProgress(s,buy(s,1),buy(s,2))
 assert.equal(separate.state.money,2500)
 g.validateCoast(separate.state)
 s.money=300
 const conflict=g.mergeProgress(s,buy(s,1),buy(s,2))
 assert.equal(conflict.conflict,true)
 assert.equal(conflict.state.money,80)
 assert.deepEqual(conflict.state.coast.built,[0,0,1,0])
 g.validateCoast(conflict.state)
})
test('concurrent Nerath reward and scale spending reconcile without debt or duplicate loot',()=>{
 const g=game(),{s,d}=g
 g.coastAdvance(s,d)
 s.coast.runs=1
 const a=structuredClone(s),b=structuredClone(s)
 for(const [v,i] of [[a,0],[b,2]]){
   g.coastAction(v,d,'win',0)
   g.coastAction(v,d,'tide',i,1)
 }
 g.coastAction(a,d,'kit',[15,5,10])
 const {state}=g.mergeProgress(s,a,b)
 assert.equal(state.money,3150)
 assert.deepEqual(state.coast.tide,[0,0,1])
 assert.equal(state.coast.kit,null)
 g.validateCoast(state)
})
test('60 gear levels, daily boosts and every Nerath difficulty are playable',()=>{
 const {stats,act,intent,newFight,gear}=new Function(load('sturm/duell')+';return {stats,act,intent,newFight,gear}')()
 assert.equal(gear.length,20)
 for(let i=0;i<20;i++){
   for(let j=1;j<=3;j++){
     const set=[0,5,10],k=i>=18?i-18:i>=15?i-15:Math.floor(i/5)
     set[k]=i
     const f=stats(set,[j,j,j],[true,true,true,true])
     assert.equal(f.score,3*j)
     assert.ok(Object.values(f).every(Number.isFinite))
   }
 }
 for(const rank of [0,1,2]){
   const f=newFight(stats([3,8,13],[3,3,3],[true,true,true,true]),rank,()=>.9)
   while(!f.end){
     const a=intent(f)
     if(f.life<=70&&f.pots)act(f,'potion')
     assert(act(f,a.k==='rune'?'right':a.k==='slam'?'guard':f.focus===3?'spell':'strike'))
   }
   assert.equal(f.end,'won')
   assert.equal(act(f,'strike'),false)
 }
})

test('voyages provide a capped alternative for weeks with fewer than four active days',()=>{
 const g=game(),{s,view,act}=g
 const c=s.coast;c.built[1]=1;c.start=0
 c.runs=2;assert.equal(view().scales,0)
 c.runs=3;assert.equal(view().scales,1)
 c.stars=['2026-12-28'];assert.equal(view().scales,1)
 assert.equal(act('tide',0,1),true)
 assert.equal(act('tide',0,2),false)
 c.runs=100;assert.equal(view().scales,7)
 c.wins[0]=1;assert.equal(view().scales,8)
 for(let i=0;i<3;i++)for(let n=c.tide[i]+1;n<=3;n++)assert.equal(act('tide',i,n),true)
 assert.equal(view().scales,0)
 g.validateCoast(s)
})
test('loadout recommendations are deterministic, slot-safe and never grant gear',()=>{
 const suggest=new Function(load('sturm/duell')+';return suggestKit')()
 const levels=Array.from({length:18},(_,i)=>[0,2,5,7,10,12,16].includes(i)?i%3+1:0)
 const original=levels.slice(),perks=[false,true,false,true]
 for(let rank=0;rank<3;rank++){
   const ids=suggest(levels,perks,rank)
   assert.deepEqual(ids,suggest(levels,perks,rank))
   assert.ok(ids.every((id,i)=>levels[id]&&(id===15+i||Math.floor(id/5)===i)))
   assert.deepEqual(levels,original)
 }
})

test('only the third successful Albtraum counter earns the strength bonus',()=>{
 const {stats,newFight,act}=new Function(load('sturm/duell')+';return {stats,newFight,act}')()
 for(const d of [0,1,2])for(const fail of [true,false]){
   const sheet=stats([4,9,10],[3,3,3],[true,true,true,true])
   const f=newFight(sheet,d,()=>0)
   f.sequence=['rune','rune','rune']
   act(f,fail?'wrong':'right');act(f,'right');act(f,'right')
   assert.equal(f.log[1].hit,sheet.counter)
   assert.equal(f.log[2].hit,sheet.counter+(d===2&&!fail?63:0))
   assert.equal(act(f,'right'),false)
 }
})
test('all four rematches have legal solutions with reproducible choices',()=>{
 const {testRun,solveTrial}=new Function(`let seed=2027;const Math=Object.create(globalThis.Math)
 Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 `+load('sturm/revanche')+';return {testRun,solveTrial}')()
 for(let n=0;n<365;n++)for(let id=0;id<4;id++){
   const t=testRun(id)
   if(id===0){
     const path=(i=0,prev=2)=>{
       if(i===5)return []
       for(const k of t.lanes[i])if(Math.abs(k-prev)<=1){
         const tail=path(i+1,k)
         if(tail)return [k,...tail]
       }
     }
     path().forEach(k=>solveTrial(t,k))
   }
   if(id===1){
     for(let i=0;i<4;i++)for(let j=i+1;j<5;j++)for(let k=j+1;k<6;k++)
       if(t.cards[i]+t.cards[j]+t.cards[k]===t.goal)[i,j,k].forEach(m=>solveTrial(t,m))
   }
   if(id===2){t.hide=true;t.path.filter(k=>!t.ice.includes(k)).forEach(k=>solveTrial(t,k))}
   if(id===3)for(let k=0;k<4;k++)solveTrial(t,(t.echo+2+Number(t.illusion===k))%3)
   assert(t.won&&!t.failed)
 }
})

test('Sturm recommendation handles a missed whirlpool with tier-two gear and daily bonuses',()=>{
 const {suggestKit,stats,act,intent,newFight}=new Function(load('sturm/duell')+';return {suggestKit,stats,act,intent,newFight}')()
 const levels=Array(15).fill(2),perks=[true,true,true,true]
 const ids=suggestKit(levels,perks,1)
 for(const skip of [0,1,2,3]){
   const f=newFight(stats(ids,ids.map(k=>levels[k]),perks),1,()=>.1)
   let n=0
   while(!f.end){
     const a=intent(f)
     if(f.life<=f.s.life-35&&f.pots)act(f,'potion')
     if(a.k==='rune')assert(act(f,++n===skip?'wrong':'right'))
     else assert(act(f,a.k==='slam'?'guard':f.focus===3?'spell':'strike'))
   }
   assert.equal(f.end,'won')
 }
})
