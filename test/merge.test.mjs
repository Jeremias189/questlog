import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const fn=new Function(['camp','outfit','series','merge'].map(name=>readFileSync('src/'+name+'.js','utf8')).join('\n')+'\nfunction emptyDay(){return {done:{},steps:{},pages:0,claimed:false}}; return mergeProgress')()
const initial=()=>({days:{today:{steps:{},done:{},pages:0}},stamp:100,money:100,xp:0,hide:[],extra:[],edits:{},owned:[0,5,10],worn:[0,5,10],forge:Array(15).fill(1),build:Array(6).fill(0),skills:Array(5).fill(0)})
test('daily rewards, duplicates and different quests',()=>{
 let b=initial(),a=initial(),c=initial()
 for(const val of [a,c]){
   val.days.today.done.read=40
   val.days.today.pages=20
   val.days.today.puzzles={0:10}
   val.days.today.claimed=true
   val.money+=130;val.xp+=90
 }
 c.days.today.done.sport=60;c.money+=30;c.xp+=60
 a.days.today.done.am=20;a.money+=10;a.xp+=20
 const {state:m}=fn(b,a,c)
 assert.equal(m.xp,170);assert.equal(m.money,270)
 assert.deepEqual(m.days.today.done,{read:40,am:20,sport:60})
})
test('same purchase on two devices charged once',()=>{
 const b=initial(),a=initial(),c=initial()
 for(const val of [a,c]){val.build[0]=1;val.money-=40}
 const {state:m}=fn(b,a,c)
 assert.equal(m.money,60);assert.equal(m.build[0],1)
})
test('mutually unaffordable purchases do not create negative gold',()=>{
 const b=initial(),a=initial(),c=initial()
 a.build[0]=1;a.money-=40;c.skills[1]=1;c.money-=75
 const {state:m,conflict}=fn(b,a,c)
 assert.ok(conflict);assert.equal(m.money,25);assert.equal(m.skills[1],1);assert.equal(m.build[0],0)
})
test('a later undo survives a concurrent change on another day',()=>{
 const b=initial();b.days.today.done.read=40;b.money=120;b.xp=40
 const a=initial(),c=structuredClone(b)
 c.days.yesterday={done:{sport:60}};c.money+=30;c.xp+=60
 const {state:m}=fn(b,a,c)
 assert.equal(m.money,130);assert.equal(m.xp,60);assert.deepEqual(m.days.today.done,{})
})
test('supplements are independent and a shared trading session only earns one reward',()=>{
 const b=initial(),a=initial(),c=initial()
 a.days.today.done.suppAM=20
 c.days.today.done.suppPM=20
 a.days.today.tradingMinutes=10
 a.money+=10;c.money+=10;a.xp=c.xp=20
 const progress=fn(b,a,c).state
 assert.equal(progress.days.today.tradingMinutes,10)
 assert.deepEqual(progress.days.today.done,{suppAM:20,suppPM:20})
 assert.equal(progress.money,120)
 const complete=structuredClone(progress)
 complete.days.today.done.market=30
 complete.days.today.tradingMinutes=20
 complete.money+=15;complete.xp+=30
 const result=fn(progress,complete,structuredClone(complete)).state
 assert.equal(result.days.today.tradingMinutes,20)
 assert.equal(result.xp,70)
 assert.equal(result.money,135)
})
test('previously completed journal entries do not add minutes',()=>{
 const b=initial()
 b.days.today.done.market=30
 b.xp=30;b.money+=15
 const result=fn(b,structuredClone(b),structuredClone(b)).state
 assert.equal(result.days.today.tradingMinutes,undefined)
 assert.equal(result.xp,30)
 assert.equal(result.money,115)
})

test('two simultaneous undos cannot drop an opened chest below its quest count',()=>{
 const b=initial()
 Object.assign(b.days.today,{claimed:true,done:{read:40,sport:60,market:30,am:20,pm:20},steps:{am:[0,1],pm:[0,1]},pages:20,tradingMinutes:20})
 b.xp=220;b.money=285
 const a=structuredClone(b),r=structuredClone(b)
 delete a.days.today.done.read;a.days.today.pages=0;a.xp-=40;a.money-=20
 delete r.days.today.done.market;r.days.today.tradingMinutes=0;r.xp-=30;r.money-=15
 const {state:m}=fn(b,a,r)
 assert.equal(m.days.today.pages,20)
 assert.equal(Object.keys(m.days.today.done).length,4)
 assert.equal(m.money,270)
 assert.equal(m.xp,190)
})

test('older three-building devices keep quests and newer equipment in either merge order',()=>{
 const legacy=initial()
 legacy.build=[1,0,1]
 for(const key of ['owned','worn','forge','skills'])delete legacy[key]
 const old=structuredClone(legacy),upgraded=initial()
 Object.assign(old.days.today,{done:{read:40},pages:20})
 old.money+=20;old.xp+=40
 upgraded.build=[1,0,1,0,0,0]
 upgraded.owned.push(1);upgraded.worn[0]=1;upgraded.money-=65
 const originals=structuredClone([legacy,old,upgraded])
 for(const [a,b] of [[upgraded,old],[old,upgraded]]){
   const {state:m,conflict}=fn(legacy,a,b)
   assert.equal(conflict,false)
   assert.deepEqual(m.build,upgraded.build)
   assert.deepEqual(m.skills,[0,0,0,0,0])
   assert.deepEqual(m.worn,[1,5,10])
   assert.equal(m.forge.length,15)
   assert.equal(m.days.today.pages,20)
   assert.equal(m.xp,40)
   assert.equal(m.money,55)
 }
 assert.deepEqual([legacy,old,upgraded],originals)
})

test('Legacy inventory, daily oracle and three relic tiers merge without charging twice',()=>{
 const b=initial()
 b.money=3000
 const a=structuredClone(b),c=structuredClone(b)
 a.owned.push(18);a.worn[0]=18;a.forge.push(1,1,1,3,1)
 a.money-=1125
 c.days.today.oracle=true
 for(const [x,y] of [[a,c],[c,a]]){
   const {state:m}=fn(b,x,y)
   assert.equal(m.days.today.oracle,true)
   assert.equal(m.money,1875)
   assert.equal(m.forge[18],3)
   assert.deepEqual(m.worn,[18,5,10])
 }
 assert.equal(c.forge.length,15)
 assert.equal(fn(b,a,a).state.money,1875)
})
