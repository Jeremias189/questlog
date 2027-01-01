import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const load=name=>readFileSync('src/'+name+'.js','utf8')
const tide=new Function(load('sturm/duell')+';return {gear,stats,compareGear}')()
const {gear,stats,compareGear}=tide
const slots=[[0,1,2,3,4,15,18],[5,6,7,8,9,16,19],[10,11,12,13,14,17]]

test('All 1206 within-slot comparisons agree with the battle model, including lost bonuses',()=>{
 let count=0
 const base=[0,5,10],levels=[2,2,2],quests=[true,true,true,true]
 for(const [slot,items] of slots.entries()){
   const variants=items.flatMap(item=>[1,2,3].map(n=>{
     const state=stats(base.with(slot,item),levels.with(slot,n),quests)
     return {item,n,state}
   }))
   for(const a of variants)for(const b of variants){
     const rows=compareGear(a.item,a.n,b.item,b.n)
     const keys=[...new Set([a.item,b.item].flatMap(k=>[gear[k][3],gear[k][6]]).filter(Boolean))]
     assert.deepEqual(rows.map(r=>r.key).sort(),keys.sort())
     const value=(k,n,key)=>gear[k][3]===key?gear[k][2][n-1]:gear[k][6]===key?gear[k][5][n-1]:0
     for(const r of rows){
       assert.ok(r.label)
       assert.equal(r.before,value(a.item,a.n,r.key))
       assert.equal(r.after,value(b.item,b.n,r.key))
       assert.equal(r.delta,r.after-r.before)
     }
     for(const key of Object.keys(a.state)){
       if(key==='score')continue
       const delta=k=>rows.find(r=>r.key===k)?.delta??0
       // The game's total Sternhieb damage also includes attack.
       const derived=key==='burst'?delta('atk'):0
       assert.equal(delta(key)+derived,b.state[key]-a.state[key])
     }
     count++
   }
 }
 assert.equal(count,1206)
})

function shop(){
 const s={owned:[0,5,10],worn:[0,5,10],forge:Array(15).fill(1),coast:{kit:null,tide:[1,2,3]}}
 return new Function('s','tideCombat',['outfit','coast','armory'].map(load).join('\n')+
   ';return {s,shopPreview,remainingGearCost,gearCost,gearTable,tierBonuses}')(s,tide)
}

test('Preview compares to the real battle slot and cannot change equipment or progress',()=>{
 const {s,shopPreview,gearTable,tierBonuses}=shop()
 for(const kit of [null,[15,16,17]]){
   s.coast.kit=kit
   const snapshot=structuredClone(s)
   for(let i=0;i<15;i++)for(let n=1;n<=3;n++){
     const v=shopPreview(i,n),index=Math.floor(i/5)
     assert.equal(v.current,(kit||s.worn)[index])
     assert.equal(v.rank,kit?s.coast.tide[index]:1)
     assert.ok(gearTable(i,n).includes(gear[v.current][0]))
     assert.doesNotMatch(tierBonuses(i,n),/NaN|undefined/)
   }
   assert.deepEqual(s,snapshot)
 }
})

test('Cost to reach a tier excludes every previously purchased tier',()=>{
 const {s,remainingGearCost,gearCost}=shop()
 assert.equal(remainingGearCost(11,3),315)
 for(let item=0;item<15;item++){
   if(!s.owned.includes(item))s.owned.push(item)
   for(let rank=1;rank<=3;rank++){
     s.forge[item]=rank
     for(let target=1;target<=3;target++){
       const unpaid=[1,2,3].filter(n=>n>rank&&n<=target)
       assert.equal(remainingGearCost(item,target),unpaid.reduce((cost,n)=>cost+gearCost(item,n),0))
     }
   }
 }
})

test('Secrets unlock the right to buy, never free gear or skipped tiers',()=>{
 const s={realm:{secrets:[]},owned:[0,5,10],worn:[0,5,10],forge:Array(15).fill(1),money:2325,days:{},build:Array(6).fill(0),skills:Array(5).fill(0)}
 const {purchase,check}=new Function('s','tick',['outfit','camp','armory'].map(load).join('\n')+
  ';return {purchase,check:validateGame}')(s,()=>{})
 check(s)
 assert.equal(purchase(18,1),false)
 assert.equal(purchase(19,1),false)
 assert.equal(purchase(15,1),false)
 assert.equal(s.forge.length,15)
 for(const [id,secret,price] of [[18,0,450],[19,4,480]]){
   s.realm.secrets.push(secret)
   const before=s.money
   assert.equal(purchase(id,1),true)
   assert.equal(purchase(id,1),false)
   assert.equal(purchase(id,3),false)
   assert.equal(s.money,before-price)
   assert.equal(purchase(id,2),true)
   assert.equal(purchase(id,3),true)
   assert.equal(s.money,before-price*2.5)
   assert.equal(s.forge[id],3)
   check(s)
 }
 assert.deepEqual(s.worn,[18,19,10])
 assert.equal(s.money,0)
 assert.throws(()=>check({...s,forge:s.forge.slice(0,15)}))
 assert.throws(()=>check({...s,worn:[19,18,10]}))
})
