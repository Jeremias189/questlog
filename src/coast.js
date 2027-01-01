// The adventure is part of the existing save. Journal, gold and gear have one source of truth.
const islandPrices=[340,280,220,390],towerPrices=[0,120,280],tideGold=[150,260,420]
const coastSlot=k=>k>=18?k-18:k>=15?k-15:Math.floor(k/5)
const coastLevel=(v,k)=>k>=15&&k<18?v.coast.tide[k-15]:v.owned.includes(k)?v.forge[k]:0
const coastKit=v=>v.coast.kit||v.worn
const letterKeys=[['read','study'],['sport'],['pm']]
const coastDone=(v,d,i)=>letterKeys[i].some(k=>v.days[d]?.done[k])
const isCoastDate=d=>typeof d==='string'&&/^\d{4}-\d\d-\d\d$/.test(d)&&Number.isFinite(Date.parse(d))
function blankCoast(){
 return {built:[0,0,0,0],tower:[0,0,0],room:[0,0,0],tide:[0,0,0],kit:null,sets:[null,null,null],
  start:null,runs:0,wins:[0,0,0],trials:[0,0,0,0],mail:{},bridge:null,stars:[]}
}
function coastBalance(c){
 return sum(c.wins.map((n,i)=>n*tideGold[i]))-sum(c.built.map((n,i)=>n*islandPrices[i]))-
  sum(c.tower.map(n=>sum(towerPrices.slice(0,n+1))))
}
// The voyage track is a fallback for people with fewer than four active days.
const voyageScales=c=>Math.min(8,Math.floor(c.runs/3))
const scales=c=>c.wins[0]+Math.max(c.stars.length,voyageScales(c))-sum(c.tide)
function validateCoast(v){
 const c=v.coast
 if(c===undefined)return
 const int=(k,max=1e8)=>Number.isSafeInteger(k)&&k>=0&&k<=max
 const vec=(a,n,f)=>Array.isArray(a)&&a.length===n&&a.every(f)
 const loadout=a=>a===null||vec(a,3,(k,j)=>int(k,19)&&coastSlot(k)===j&&coastLevel(v,k)>0)
 if(!c||!vec(c.built,4,n=>int(n,1))||!vec(c.tower,3,n=>int(n,2))||!vec(c.room,3,(n,i)=>int(n,c.tower[i]))||
 !vec(c.wins,3,n=>int(n,1))||!vec(c.trials,4,n=>int(n,1))||!vec(c.tide,3,n=>int(n,3))||
 !loadout(c.kit)||!vec(c.sets,3,loadout)||!int(c.runs)||c.start!==null&&!int(c.start)||
 !c.mail||typeof c.mail!=='object'||Array.isArray(c.mail)||!Object.entries(c.mail).every(([d,i])=>isCoastDate(d)&&int(i,2))||
 !Array.isArray(c.stars)||!c.stars.every(isCoastDate)||new Set(c.stars).size!==c.stars.length||
 (c.bridge!==null&&!isCoastDate(c.bridge))||scales(c)<0)throw Error('Ungültige Sturmwacht')
}
function mergeCoast(b=blankCoast(),l=blankCoast(),r=blankCoast(),pick,union,mapping){
 const c=blankCoast()
 for(const k of ['wins','trials','built','tower','tide'])c[k]=l[k].map((n,i)=>Math.max(n,r[k][i]))
 c.stars=union(l.stars,r.stars).sort()

 c.start=r.start??l.start
 c.bridge=r.bridge??l.bridge
 c.runs=Math.max(l.runs,r.runs)
 if(scales(c)<0)c.tide=r.tide.slice()
 c.mail=mapping(b.mail,l.mail,r.mail)
 c.kit=pick(b.kit,l.kit,r.kit)
 for(const k of ['sets','room'])c[k]=l[k].map((n,i)=>pick(b[k][i],n,r[k][i]))
 return c
}
function repairCoast(v,server){
 const c=v.coast
 if(server){
   for(const k of ['built','tower','room','bridge'])c[k]=server[k]
   if(sum(v.build)<36){c.start=null;c.runs=0;c.tide=server.tide.slice()}
 }
 const valid=set=>set&&set.every(k=>coastLevel(v,k))?set:null
 c.kit=valid(c.kit)
 c.sets=c.sets.map(valid)
}
function coastWeek(d){
 const t=Date.parse(d)
 return new Date(t-((new Date(t).getUTCDay()+6)%7)*86400000).toISOString().slice(0,10)
}
function coastDays(v,week,d){
 const active=[]
 for(let i=0;i<7;i++){
   const date=new Date(Date.parse(week)+i*86400000).toISOString().slice(0,10)
   if(date>=v.coast.bridge&&date<=d&&Object.keys(v.days[date]?.done||{}).length)active.push(i)
 }
 return active
}
function coastAdvance(v,d){
 const c=v.coast??=blankCoast()
 if(sum(v.build)<36)return
 c.start??=milestones(v).tasks
 if(c.built[2]){
   c.bridge??=d
   // The previous week can still gain a star through a backdated quest.
   for(const monday of [coastWeek(d),coastWeek(new Date(Date.parse(d)-3*86400000).toISOString().slice(0,10))]){
     if(!c.stars.includes(monday)&&coastDays(v,monday,d).length>=4)c.stars.push(monday)
   }
 }
}
function coastRead(v,d){
 const c=v.coast,m=milestones(v),level=sum(v.build),open=level===36
 const miles=open?Math.min(c.built[1]?6:2,Math.max(0,m.tasks-c.start-c.runs*6)):0
 const done=v.days[d]?.done||{},types=[0,1,2]
 const counts=types.map(i=>Object.entries(c.mail).filter(([key,j])=>j===i&&coastDone(v,key,i)).length)
 const perks=['read','sport','market','pm'].map(k=>!!done[k]&&(k!=='market'||v.days[d].tradingMinutes>=20))
 const levels=Array.from({length:20},(_,k)=>coastLevel(v,k))
 return {c,level,open,miles,counts,perks,levels,kit:coastKit(v),money:Math.floor(v.money),scales:scales(c),
  d,chosen:c.mail[d]??-1,done:types.map(i=>coastDone(v,d,i)),beaten:v.realm.wins.map(Boolean),
  spare:open?Math.max(0,m.tasks-c.start-c.runs*6-miles):0,
  days:c.bridge?coastDays(v,coastWeek(d),d):[],earned:c.stars.includes(coastWeek(d)),
  goals:[[true,m.pm>=5,m.chests>=12],[true,m.paths>=5,c.runs>=3&&m.games[8]>0],[true,m.read>=5,!!c.wins[1]]],
  metrics:[['',m.pm+' / 5 Abende',m.chests+' / 12 Truhen'],['',m.paths+' / 5 Lichtpfade',c.runs+' / 3 Reisen · '+Math.min(m.games[8],1)+' / 1 Sternenecho'],['',m.read+' / 5 Lesetage',c.wins[1]?'Sturm gemeistert':'Sturm noch offen']]}
}
function coastAction(v,d,action,i,n){
 const c=v.coast,x=coastRead(v,d)
 const ok=max=>Number.isInteger(i)&&i>=0&&i<max
 const pay=price=>{if(v.money<price)return false;v.money-=price;return true}
 const kit=set=>Array.isArray(set)&&set.length===3&&set.every((k,j)=>Number.isInteger(k)&&coastSlot(k)===j&&x.levels[k]>0)
 switch(action){
  case 'mail':
   if(x.level<27||!ok(3)||x.chosen!==-1&&x.done[x.chosen])return false
   c.mail[d]=i;break
  case 'trial':
   if(!ok(4)||!x.beaten[i]||c.trials[i])return false
   c.trials[i]=1;break
  case 'kit':
   if(i!==null&&!kit(i))return false
   c.kit=i?.slice()||null;break
  case 'set':
   if(!x.open||!c.built[3]||!ok(3))return false
   c.sets[i]=x.kit.slice();break
  case 'build':
   if(!x.open||!ok(4)||c.built[i]||!pay(islandPrices[i]))return false
   c.built[i]=1;break
  case 'tower':
   if(!x.open||!ok(3)||!Number.isInteger(n)||n<0||n>2)return false
   if(n>c.tower[i]){
     if(n!==c.tower[i]+1||!x.goals[i][n]||!pay(towerPrices[n]))return false
     c.tower[i]=n
   }
   c.room[i]=n;break
  case 'land':
   if(!x.open||x.miles!==6||i!==c.runs)return false
   c.runs++;break
  case 'win':
   if(!x.open||!c.runs||!ok(3)||c.wins[i])return false
   c.wins[i]=1;v.money+=tideGold[i];break
  case 'tide':
   if(!x.open||!ok(3)||n!==c.tide[i]+1||n>3||!x.scales)return false
   c.tide[i]=n;break
  default:return false
 }
 coastAdvance(v,d)
 return true
}
