import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

function camp(){
 const html=readFileSync('src/game.html','utf8')
 const clock=html.slice(html.indexOf('const level='),html.indexOf('const emptyDay='))
 return new Function(readFileSync('src/camp.js','utf8')+'\n'+clock+`
  const s={build:[0,0,0,0,0,0],skills:[0,0,0,0,0],xp:0,stamp:0,money:0}
  const now=()=>3600000
  return {s,rate,tick,incomeText,show:(i,a,b)=>upgradeText(...buildings[i].slice(3,5),a,b)}
 `)()
}
test('Camp rates match the previous payout at all building combinations and the level cap',()=>{
 const {s,rate,tick,incomeText}=camp()
 for(let n=0;n<7**4;n++){
   s.build=Array.from({length:4},(_,i)=>Math.floor(n/7**i)%7).concat([3,5])
   for(const levels of [0,1,15,16,17]){
     s.xp=levels*200
     const [fire,hut,tower,mine]=s.build
     const before=2+(fire+3*hut+6*tower+9*mine+Math.min(levels,16))/8
     assert.equal(rate(),before)
     assert.equal(Number(incomeText().replace(',','.')),before)
     s.stamp=s.money=0
     tick()
     assert.equal(s.money,before)
   }
 }
})
test('German hourly comparisons keep exact fractional gold and preserve other units',()=>{
 const {show}=camp()
 assert.equal(show(0,5,6),'0,625 → 0,75 Gold / Std.')
 assert.equal(show(0,6),'+0,75 Gold / Std.')
 assert.equal(show(1,3,4),'1,125 → 1,5 Gold / Std.')
 assert.equal(show(2,2,3),'1,5 → 2,25 Gold / Std.')
 assert.equal(show(3,2,3),'2,25 → 3,375 Gold / Std.')
 assert.equal(show(4,3,4),'18 → 24 Std. offline')
 assert.equal(show(5,3,4),'60 → 80 Gold je Tagestruhe')
})
