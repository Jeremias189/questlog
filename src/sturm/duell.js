'use strict'
// A standalone combat model. There is deliberately no storage or game API here.
const gear=[
 ['Glutrot','Angriff',[2,4,6],'atk'],
 ['Waldläufer','Heilung nach einem Runenkonter',[5,10,15],'regen'],
 ['Nachtfrost','Rüstung',[2,4,6],'def'],
 ['Amethyst','Schaden beim Sternhieb',[9,18,27],'burst'],
 ['Sonnengold','Lebenspunkte',[12,24,36],'life'],
 ['Kapuze','Schaden beim Runenkonter',[6,12,18],'counter','Lebenspunkte',[5,10,15],'life'],
 ['Eisenhelm','Rüstung',[3,5,7],'def'],
 ['Wikingerhelm','Lebenspunkte',[10,20,30],'life','Angriff',[1,2,3],'atk'],
 ['Zauberhut','Startfokus',[1,1,1],'focus','Schaden beim Sternhieb',[5,10,15],'burst'],
 ['Sonnenkrone','Lebenspunkte',[10,20,30],'life','Heilung pro Trank',[6,12,18],'potion'],
 ['Wanderrucksack','Lebenspunkte',[15,30,45],'life','Angriff',[2,4,6],'atk'],
 ['Bronzeschwert','Angriff',[5,10,15],'atk'],
 ['Frostklinge','Angriff',[3,7,11],'atk','Rüstung',[2,3,4],'def'],
 ['Mondstab','Angriff',[2,4,6],'atk','Schaden beim Sternhieb',[16,32,48],'burst'],
 ['Sonnenaxt','Angriff',[3,6,9],'atk','Schaden bei offener Flanke',[11,22,33],'open'],
 ['Gezeitenmantel','Schaden beim Runenkonter',[5,10,15],'counter','Heilung nach einem Runenkonter',[3,6,9],'regen'],
 ['Fluthelm','Rüstung',[2,3,4],'def','Lebenspunkte',[7,14,21],'life'],
 ['Eklipsenklinge','Angriff',[3,6,9],'atk','Schaden beim Runenkonter',[7,14,21],'counter'],
 ['Titanenrüstung','Rüstung',[2,4,5],'def','Lebenspunkte',[6,12,18],'life'],
 ['Schwarze Diamantkrone','Startfokus',[1,1,1],'focus','Schaden beim Runenkonter',[5,10,15],'counter']
]
const tasks=[
 ['Lesen','20 Seiten','book','focus',1,'+1 Startfokus'],
 ['Sport','Eine Einheit','sport','life',15,'+15 Leben'],
 ['Trading','20 Minuten üben','trade','atk',3,'+3 Angriff'],
 ['Skincare','Abends','care','pots',1,'+1 Trank']
]
const tiers=[
 {name:'Brandung',score:3,hp:325,mult:1.2,prize:'150 Gold und eine Gezeitenschuppe'},
 {name:'Sturm',score:6,hp:425,mult:1.36,prize:'260 Gold und das Segel der Gezeiten'},
 {name:'Albtraum',score:9,hp:520,mult:1.54,prize:'420 Gold und das violette Sturmfeuer'}
]
const ranks=['Basis','Veredelt','Legendär']
const bonusNames={atk:'Angriff',def:'Rüstung',life:'Leben',regen:'Heilung nach Konter',
 counter:'Runenkonter',burst:'Sternhieb',focus:'Startfokus',potion:'Heilung pro Trank',open:'Offene Flanke'}
// Only the item's own bonuses. Include effects lost by replacing the active
// piece, without adding quest bonuses or derived damage a second time.
function compareGear(active,level,item,n){
 const bonuses=(k,rank)=>{
   const g=gear[k],v={[g[3]]:g[2][rank-1]}
   if(g[6])v[g[6]]=g[5][rank-1]
   return v
 }
 const current=bonuses(active,level),preview=bonuses(item,n)
 return Object.keys({...preview,...current}).map(key=>{
   const before=current[key]||0,after=preview[key]||0
   return {key,label:bonusNames[key],before,after,delta:after-before}
 })
}
function stats(ids,lv,done){
 const s={atk:22,life:100,def:0,regen:0,counter:26,burst:25,open:0,potion:35,focus:0,pots:1,score:0}
 for(let i=0;i<3;i++){
   const g=gear[ids[i]],n=lv[i]-1
   s.score+=n+1
   s[g[3]]+=g[2][n]
   if(g[6])s[g[6]]+=g[5][n]
 }
 tasks.forEach((t,i)=>{if(done[i])s[t[3]]+=t[4]})
 s.burst+=s.atk
 return s
}
const attacks={
 cutter:['Flossenhieb',22],slam:['Brecher',44],rune:['Strudel',45],open:['Offene Flanke',0],bolt:['Sturmblitz',31]
}
function newFight(s,d=1,rng=Math.random){
 const t=tiers[d],sequence=[]
 for(let i=0;i<3;i++)sequence.push(...(rng()<.5?['cutter','slam','rune','open']:['slam','cutter','rune','open']))
 return {s,d,hp:t.hp,life:s.life,focus:s.focus,pots:s.pots,sequence,turn:0,stage:1,scars:0,combo:0,log:[],end:''}
}
function intent(f){
 let k=f.sequence[f.turn]
 if(f.stage===2&&k==='cutter')k='bolt'
 const [name,base]=attacks[k],p=f.stage===2
 const raw=Math.round(base*tiers[f.d].mult*(p?1.13:1))
 const harm=base?Math.max(1,raw-(k==='bolt'?0:f.s.def)):0
 const guard=k==='rune'?harm:Math.ceil(harm*(k==='slam'?.1:.4))
 const mult=k==='open'?1.5:1
 return {k,name,harm,guard,hit:Math.floor(f.s.atk*mult)+(k==='open'?f.s.open:0),spell:Math.floor(f.s.burst*mult)}
}
function act(f,action){
 if(!f||f.end)return false
 const a=intent(f),s=f.s,stage=f.stage,n=f.turn+1
 if(action==='potion'){
   if(!f.pots||f.life>=s.life||f.drank===n)return false
   const heal=Math.min(s.potion,s.life-f.life)
   f.life+=heal;f.drank=n;f.pots--
   f.note='Trank · +'+heal+' LP. Du bist weiter am Zug.'
   return true
 }
 const check=a.k==='rune'
 if(check!==['right','wrong'].includes(action))return false
 let hit=0,lost=a.harm,gain=0,label=''
 switch(action){
   case 'right':
     hit=s.counter;lost=0;gain=1;f.combo++;label='Rune gelöst'
     if(f.d===2&&f.combo===3){hit+=7*s.score;label='Runenbrecher · +'+7*s.score}
     break
   case 'wrong':f.scars++;label='Rune verfehlt';break
   case 'strike':gain=1;hit=a.hit;label='Angriff';break
   case 'guard':hit=4+2*s.def;lost=a.guard;label='Parade';break
   case 'spell':
     if(f.focus<3)return false
     hit=a.spell;f.focus=0;lost=Math.ceil(a.harm*.5);label='Sternhieb';break
   default:return false
 }
 f.focus=Math.min(3,f.focus+gain)
 f.hp=Math.max(0,f.hp-hit);if(!f.hp)lost=0
 const heal=action==='right'?Math.min(s.life-f.life,s.regen):0
 f.life=Math.max(0,f.life-lost+heal)
 f.turn++
 if(!f.hp)f.end='won'
 else if(!f.life)f.end='lost'
 else if(f.turn===f.sequence.length)f.end='flood'
 else if(f.hp<=tiers[f.d].hp/2)f.stage=2
 const note=label+' · '+hit+' Schaden, '+(heal?'+'+heal:lost?'−'+lost:'0')+' LP'
 f.note=(stage!==f.stage?'Mondfinsternis! ':'')+note
 f.log.push({n,enemy:a.name,hit,lost,heal,note})
 return true
}
// A route never moves off the board or immediately retraces its last step.
function course(stage,d,rng=Math.random){
 let pos=4,prev=-1,steps=[]
 const size=3+d+(stage-1)
 for(let j=0;j<size;j++){
   const options=[-3,3,-1,1].filter(k=>pos+k>=0&&pos+k<9&&pos+k!==prev&&!(k===1&&pos%3===2)&&!(k===-1&&pos%3===0))
   const delta=options[Math.floor(rng()*options.length)]
   steps.push(delta)
   prev=pos;pos+=delta
 }
 const mirror=v=>3*Math.floor(v/3)+2-v%3
 return {steps,answer:stage===1?pos:mirror(pos),stage}
}

// Compare owned kits using the same two attack orders and one fixed tactic.
// It never grants equipment, changes the outfit or plays the player's real turn.
function suggestKit(levels,perks,rank){
 let best=null,high=-Infinity
 const picks=[0,1,2].map(i=>[i*5,i*5+1,i*5+2,i*5+3,i*5+4,15+i,...(i<2?[18+i]:[])].filter(k=>levels[k]))
 for(const cloak of picks[0])for(const helm of picks[1])for(const arm of picks[2]){
   const ids=[cloak,helm,arm],s=stats(ids,ids.map(k=>levels[k]),perks)
   let weight=0
   // Compare a perfect run and a miss at each of the three whirlpools.
   // The perfect case outweighs the three individual misses together.
   for(const r of [.1,.9])for(const miss of [0,1,2,3]){
     let whirlpool=0
     const f=newFight(s,rank,()=>r)
     while(!f.end){
       const a=intent(f)
       if(f.life<=s.life-35&&f.pots)act(f,'potion')
       if(a.k==='rune')act(f,++whirlpool===miss?'wrong':'right')
       else act(f,a.k==='slam'?'guard':f.focus===3?'spell':'strike')
     }
     weight+=(miss===0?4:1)*(f.end==='won'?1000+(12-f.turn)*15+f.life+f.pots*15:-f.hp)
   }
   if(weight>high){high=weight;best=ids}
 }
 return best
}
