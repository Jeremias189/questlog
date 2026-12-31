import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const model=new Function(['camp','outfit','series','merge'].map(n=>readFileSync('src/'+n+'.js','utf8')).join('\n')+`
 const emptyDay=()=>({done:{},steps:{},gold:{},pages:0,claimed:false})
 return {stagePay,dailyPay,seriesValue,seriesInfo,totalPay,mergeProgress,emptyDay}
`)()
const {stagePay,dailyPay,seriesValue,seriesInfo,totalPay,mergeProgress,emptyDay}=model

test('Each award is independently rounded once from the first payout',()=>{
 const first=[[40,20],[53,27],[71,36],[95,47],[126,63],[169,84],[225,112],[300,150],[400,200],[533,266]]
 const trading=[[30,15],...first.slice(0,9)]
 for(const schedule of [first,trading]){
   schedule.forEach(([xp,gold],i)=>assert.deepEqual(stagePay(...schedule[0],i),{xp,gold}))
 }
 assert.deepEqual(totalPay(40,20,10),{xp:2012,gold:1005})
 assert.deepEqual(totalPay(30,15,10),{xp:1509,gold:754})
 assert.deepEqual(stagePay(100,50,2),{xp:178,gold:89})
})

test('Unpaid partial increments never count as a second completion',()=>{
 const d={...emptyDay(),done:{read:40},gold:{read:25},pages:59}
 const t={id:'read',title:'20 Seiten lesen',xp:40,gold:25}
 assert.equal(seriesInfo(t,d).next,60)
 assert.deepEqual(dailyPay(d,'read'),{xp:93,gold:58})
 assert.equal(seriesInfo({...t,title:'Mein Roman'},d).title,'Mein Roman')
 d.pages=60
 assert.equal(seriesInfo(t,d).next,80)
 assert.deepEqual(dailyPay(d,'read'),{xp:164,gold:102})
 assert.equal(Object.keys(d.done).length,1)
})

test('Old study completions, journals and single quests preserve their original payouts',()=>{
 const d={...emptyDay(),done:{market:30,study:50,sport:60},gold:{study:20,sport:38}}
 assert.equal(seriesValue(d,'study'),20)
 assert.equal(seriesValue(d,'market'),0)
 assert.deepEqual(dailyPay(d,'market'),{xp:30,gold:15})
 assert.deepEqual(dailyPay(d,'study'),{xp:50,gold:20})
 assert.deepEqual(dailyPay(d,'sport'),{xp:60,gold:38})
})

function sample(pages){
 const entry=emptyDay(),n=Math.floor(pages/20)
 entry.pages=pages
 if(n){entry.done.read=40;entry.gold.read=20}
 const {xp,gold}=totalPay(40,20,n)
 return {days:{today:entry},stamp:100,money:gold,xp,hide:[],extra:[],edits:{},build:Array(6).fill(0)}
}
test('Two clients advancing the same series retain the larger total, once',()=>{
 for(const [a,b] of [[40,65],[65,40],[65,65],[40,40]]){
   const merged=mergeProgress(sample(20),sample(a),sample(b)).state
   const goal=sample(Math.max(a,b))
   assert.equal(merged.days.today.pages,goal.days.today.pages)
   assert.equal(merged.money,goal.money)
   assert.equal(merged.xp,goal.xp)
 }
})
test('Concurrent corrections and independent sessions retain the correct balances',()=>{
 const l=sample(40),r=sample(60)
 r.days.today.studyMinutes=85;r.days.today.done.study=40;r.days.today.gold.study=20
 r.xp+=259;r.money+=130
 for(const [a,b] of [[l,r],[r,l]]){
   const merged=mergeProgress(sample(60),a,b).state
   assert.equal(merged.days.today.pages,40)
   assert.equal(merged.days.today.studyMinutes,85)
   assert.equal(merged.money,177)
   assert.equal(merged.xp,352)
 }
})
test('A concurrent purchase cannot fund a negative-balance undo',()=>{
 const r=sample(40);r.build[0]=1;r.money-=40
 const {state:m,conflict}=mergeProgress(sample(40),sample(20),r)
 assert.equal(conflict,true)
 assert.equal(m.days.today.pages,40)
 assert.equal(m.money,7)
 assert.equal(m.xp,93)
})
