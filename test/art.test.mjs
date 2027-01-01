import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync, readdirSync} from 'node:fs'

const source=name=>readFileSync('src/'+name+'.js','utf8')
function dressingRoom(){
 return new Function(['outfit','attire','voyage'].map(source).join('\n')+`
 const s={worn:[1,7,13],forge:Array(15).fill(1)}
 let tab=0
 const frames=[]
 const targets=[]
 const document={querySelectorAll:()=>targets.filter(t=>!t.dataset.painted)}
 const loadPlate=async id=>id
 travelPatch=(id,photo,plates,set,ranks)=>{
   frames.push({id,set,ranks})
   return {x:0,y:0,picture:{}}
 }
 function visit(place){
   tab=place
   targets.splice(0,targets.length,...backdrops.map((_,voyage)=>({
     dataset:{voyage},isConnected:true,getContext:()=>({drawImage(){}})
   })))
   paintTravel()
 }
 function preview(){
   tab=4;gearTab=1;previewItem=8;tryGrade=3
   return heroLook()
 }
 return {s,frames,targets,preview,visit,heroLook,heroSources,travelingGear,backdrops}
 `)()
}

test('pier and arenas follow equipped items and invalidate cached images on a single upgrade',async()=>{
 const g=dressingRoom()
 g.s.forge[1]=2
 g.s.forge[13]=3
 const original=g.heroLook()
 assert.deepEqual(original,{set:[1,7,13],ranks:[2,1,3]})
 assert.deepEqual(g.preview(),{set:[1,8,13],ranks:[2,3,3]})
 const visit=async()=>{
   g.visit(5)
   await new Promise(resolve=>setImmediate(resolve))
   assert(g.targets.every(t=>t.dataset.painted==='yes'))
 }
 await visit()
 assert.deepEqual(g.frames,g.backdrops.map((_,id)=>({id,...original})))
 await visit()
 assert.equal(g.frames.length,5)
 g.s.forge[7]=2
 await visit()
 assert.deepEqual(g.frames.slice(5),g.backdrops.map((_,id)=>({id,set:[1,7,13],ranks:[2,2,3]})))
 g.s.worn[1]=6
 g.s.forge[6]=2
 await visit()
 assert.deepEqual(g.frames.slice(10),g.backdrops.map((_,id)=>({id,set:[1,6,13],ranks:[2,2,3]})))
})

test('all mixed outfits have shipped art, dedicated rear helmets and no shop icons in the scene',()=>{
 const g=dressingRoom(),files=new Set(readdirSync('docs'))
 const art=new Set()
 const slots=[[0,1,2,3,4,18],[5,6,7,8,9,19],[10,11,12,13,14]]
 for(let i=0;i<18*18*15;i++){
   const choices=[i%18,Math.floor(i/18)%18,Math.floor(i/324)]
   const set=choices.map((v,j)=>slots[j][Math.floor(v/3)])
   const ranks=choices.map(v=>1+v%3)
   const camp=g.heroSources(set,ranks),cave=g.heroSources(set,ranks,true)
   const pier=g.travelingGear(set,ranks,false),battle=g.travelingGear(set,ranks,true)
   for(const ids of [camp,cave,pier,battle]){
     assert.equal(ids.has('myth'),set[0]===18||set[1]===19)
     assert.equal(ids.has('helms'),[6,7,9].includes(set[1]))
     assert.equal(ids.has('head'),[5,8].includes(set[1])&&ranks[1]>1)
     for(const id of ids)art.add(id)
   }
   assert(pier.has('water')&&battle.has('paths'))
   assert(pier.has(ranks[0]===1?'wind':'mantle'))
   assert.equal(pier.has('carry'),ranks[2]>1)
   assert.equal(battle.has('arms'),set[2]!==10)
   assert.equal(battle.has('carry'),set[2]===10&&ranks[2]>1)
 }
 for(const id of art){
   const file=typeof id==='string'?'worn-'+id+'.webp':id===7?'ground3.png':'camp-'+id+'.webp'
   assert(files.has(file),file)
 }
 for(const name of g.backdrops)assert(files.has('realm-'+name+'.webp'))
})

test('rugs and pets are independent and only one furnishing occupies the desk recess',()=>{
 const room=new Function('pop','decor','treasures','hasBadge','sparks','s',source('lodge')+`
 return (parts,slot,day)=>{roomSlot=slot;return roomArt(parts,day,false)}
 `)({addEventListener(){}},[],[],()=>false,()=>'',{realm:{wins:[0],awards:[],secrets:[]}})
 const files=new Set(readdirSync('docs'))
 for(let i=0;i<60;i++){
   const pet=i%6,rug=i%5,day=i>=30
   const html=room([0,0,3,rug,pet,i%10],5,day)
   assert(html.includes('realm-mat'+rug+'.webp'))
   if(pet===1&&day)assert(html.includes('class="wander"'))
   else if(pet)assert(html.includes('realm-pet'+pet+'.webp'))
   for(const [,file] of html.matchAll(/src="(.*?)"/g))assert(files.has(file),file)
   assert.equal(html.includes('class="alcove"'),[1,3,4].includes(i%10))
   assert.equal(html.includes('layer l2 pic-r3'),![1,3,4].includes(i%10))
 }
 assert(room([0,0,3,1,0,3],2,true).includes('layer l2 pic-r3'))
 assert(room([0,0,5,1,0,0],2,true).includes('realm-niche0.webp'))
})
