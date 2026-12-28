import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const code=readFileSync('src/puzzle.js','utf8')
const {play,candidates,rotate,trace}=new Function(code.slice(code.indexOf('let round'),code.indexOf('function paintBoard'))+`
 let day
 const paid=()=>false,modal={classList:{add(){}}},games=[[0],[1],[2]],show=()=>{},paintBoard=()=>{}
 return {play:(d,id)=>{day=d;play(id);return round},candidates,rotate,trace}`)()
test('all 3,285 daily boards for 2027 are reproducible and solvable',()=>{
 for(let d=0;d<365;d++)for(let i=0;i<9;i++){
   const date=new Date(Date.UTC(2027,0,d+1)).toISOString().slice(0,10)
   const r=play(date,i),{n,cells,ans}=r
   assert.deepEqual(r,play(date,i))
   if(i<3){
     while(cells.includes(-1)){
       const j=cells.findIndex((v,j)=>v===-1&&candidates(cells,n,j).length===1)
       assert.notEqual(j,-1)
       cells[j]=candidates(cells,n,j)[0]
     }
     assert.deepEqual(cells,ans)
   }else if(i<6){
     assert.equal(trace(cells,n).won,false)
     for(const j of r.route)for(let k=0;k<4&&cells[j]!==ans[j];k++)cells[j]=rotate(cells[j])
     assert.equal(trace(cells,n).won,true)
   }else{
     assert.equal(new Set(r.order).size,4+(i-6)*2)
     assert.ok(r.order.every(k=>k>=0&&k<n*n))
   }
 }
})
