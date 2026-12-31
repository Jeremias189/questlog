import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

function game(){
 const fn=new Function(['camp','outfit','realm','series','merge','armory'].map(n=>readFileSync('src/'+n+'.js','utf8')).join('\n')+`
 let s={name:'Test',days:{},stamp:100,money:3000,xp:0,hide:[],extra:[],edits:{},owned:[0,5,10],worn:[0,5,10],forge:Array(15).fill(1),build:[0,0,0]}
 function emptyDay(){return {done:{},steps:{},pages:0,claimed:false}}
 function updateQuestPlan(){}
 function tick(){}
 function setTimeout(){}
 normalize()
 return {s,mergeProgress,recordVictory,realmBalance,validateRealm,purchase,collectRewards,prizes,gearTargets,gearCost}
 `)
 return fn()
}
const fight=(i=0)=>({i,clean:true,hard:true,drinks:0,counters:2,missed:false,rush:true})
function goalState(g){
 for(let i=0;i<25;i++){
  g.s.days[i]={done:{am:20,pm:20,read:40,study:40,sport:60,market:30},tradingMinutes:20,steps:{},pages:20,claimed:true,puzzles:[10,15,25,10,15,25,10,15,25]}
 }
 for(let i=0;i<4;i++)g.recordVictory(g.s.realm,fight(i))
}
test('legacy saves and all 45 pieces retain strict ordered purchases, tasks and prices',()=>{
 const g=game()
 assert.equal(g.s.build.length,6)
 assert.equal(g.s.realm.relic,-1)
 assert.equal(g.purchase(1,1),false)
 assert.equal(g.purchase(0,2),false)
 goalState(g)
 g.s.money=100000
 for(let k=0;k<15;k++){
  assert.deepEqual(g.gearTargets(k),[true,true,true])
  if(!g.s.owned.includes(k)){
   assert.equal(g.purchase(k,2),false)
   assert(g.purchase(k,1))
  }
  const wallet=g.s.money
  assert.equal(g.purchase(k,3),false)
  assert.equal(g.purchase(k,1),false)
  assert.equal(g.s.money,wallet)
  for(const n of [2,3]){
   const before=g.s.money
   assert.equal(g.purchase(k,n),true)
   assert.equal(g.purchase(k,n),false)
   assert.equal(g.s.forge[k],n)
   assert.equal(g.s.money,before-g.gearCost(k,n))
   assert.equal(g.s.worn[Math.floor(k/5)],k)
  }
 }
})
test('unaffordable upgrades are blocked and prior gear still counts without retrospective quests',()=>{
 const g=game()
 g.s.forge[0]=2
 g.recordVictory(g.s.realm,fight())
 g.s.money=1
 assert.equal(g.purchase(0,3),false)
 g.s.money=300
 assert(g.purchase(0,3))
 assert.equal(g.s.forge[0],3)
})
test('dragon needs trophy and seven distinct quest days, dates need not be consecutive',()=>{
 const g=game(),r=g.s.realm
 for(let i=0;i<7;i++)g.s.days[i*2]={done:{am:20,pm:20,read:40},pages:20}
 g.collectRewards(g.s)
 assert(!r.awards.includes(0))
 g.recordVictory(r,fight())
 g.collectRewards(g.s)
 assert(r.awards.includes(0))
 g.collectRewards(g.s)
 assert.equal(r.awards.filter(i=>i===0).length,1)
 assert.equal(g.prizes()[1][3],140)
 assert(!r.awards.includes(1))
 goalState(g)
 g.collectRewards(g.s)
 assert.equal(r.awards.length,10)
})
test('first clear, perfect, nightmare, and both boss runs each pay only once',()=>{
 const g=game(),r=g.s.realm
 for(let i=0;i<4;i++){
  assert.equal(g.recordVictory(r,fight(i)),[300,325,350,750][i])
  assert.equal(g.recordVictory(r,fight(i)),0)
 }
 assert.equal(g.recordVictory(r,{...fight(3),hard:false}),350)
 assert.equal(g.recordVictory(r,{...fight(3),hard:false}),0)
 assert.equal(g.realmBalance(r),2075)
})
test('sync duplicate boss and relic events once while mixing independent furniture slots',()=>{
 const g=game(),b=g.s
 const l=structuredClone(b),r=structuredClone(b)
 for(const x of [l,r]){
   x.money+=g.recordVictory(x.realm,fight())
   x.realm.ranks[0]=1;x.money-=90
 }
 l.realm.room[0]=1;r.realm.room[3]=1
 r.money+=g.recordVictory(r.realm,fight(2))
 l.realm.wish=1
 const m=g.mergeProgress(b,l,r).state
 assert.equal(m.money,b.money+300-90+350)
 assert.equal(m.realm.ranks[0],1)
 assert.deepEqual(m.realm.room,[1,0,0,1,0,0])
 assert.equal(m.realm.wish,1)
 assert.deepEqual(m.realm.wins,[1,0,1,0])
 g.validateRealm(m.realm)
})
test('new sync state can merge with old clients and reject invalid room indices',()=>{
 const g=game(),b=structuredClone(g.s)
 delete b.realm
 const legacy=structuredClone(b)
 legacy.build[0]++;legacy.money-=40
 const a=g.s
 a.money+=g.recordVictory(a.realm,fight())
 const m=g.mergeProgress(b,a,legacy).state
 assert.equal(m.money,b.money+300-40)
 g.validateRealm(undefined)
 g.validateRealm(m.realm)
 m.realm.room[0]=999
 assert.throws(()=>g.validateRealm(m.realm))
})
test('conflicting relic and camp purchases preserve the confirmed purchase',()=>{
 const g=game(),b=g.s
 g.recordVictory(b.realm,fight())
 b.money=100
 const l=structuredClone(b),r=structuredClone(b)
 r.money-=40;r.build[0]=1
 l.money-=90;l.realm.ranks[0]=1
 const {state:m,conflict}=g.mergeProgress(b,l,r)
 assert(conflict)
 assert.equal(m.realm.ranks[0],0)
 assert.equal(m.money,60)
})
