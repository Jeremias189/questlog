import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const fn=new Function(['camp','outfit','merge'].map(name=>readFileSync('src/'+name+'.js','utf8')).join('\n')+'\nfunction emptyDay(){return {done:{},steps:{},pages:0,claimed:false}}; return mergeProgress')()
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
