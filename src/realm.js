// Only milestones and choices are persistent. All quest counters use the existing journal.
const bossGold=[150,175,200,250]
const relicPrices=[90,160]
const roomLimits=[4,4,5,4,5,9]
function blankRealm(){
 return {wins:[0,0,0,0],badges:[],ranks:[0,0,0,0],relic:-1,room:[0,0,0,0,0,0],wish:-1,awards:[],secrets:[]}
}
function validateRealm(r){
 if(r===undefined)return
 const int=(k,max,min=0)=>Number.isSafeInteger(k)&&k>=min&&k<=max
 const ids=(list,n)=>Array.isArray(list)&&list.every(k=>int(k,n))&&new Set(list).size===list.length
 const vector=(list,len,fn)=>Array.isArray(list)&&list.length===len&&list.every(fn)
 if(!r||!vector(r.wins,4,n=>int(n,1e9))||!vector(r.ranks,4,n=>int(n,2))||
 !int(r.relic,3,-1)||!int(r.wish,9,-1)||!vector(r.room,6,(k,j)=>int(k,roomLimits[j]))||
 !ids(r.secrets,4)||!ids(r.awards,9)||!Array.isArray(r.badges)||
 !r.badges.every(t=>typeof t==='string'&&/^(?:(?:hard|clean|pure|dry|counter|pair)[0-3]|rush[01])$/.test(t)))throw Error('Ungültiger Fortschritt')
}
function mergeRealm(b=blankRealm(),l=blankRealm(),r=blankRealm(),pick,union){
 const v=blankRealm()
 for(const k of ['wins','ranks'])v[k]=r[k].map((n,i)=>Math.max(n,l[k][i]))
 for(const k of ['badges','awards','secrets'])v[k]=union(l[k],r[k])
 for(const k of ['relic','wish'])v[k]=pick(b[k],l[k],r[k])
 v.room=r.room.map((k,i)=>pick(b.room[i],l.room[i],k))
 return v
}
const hasBadge=(key,r=s.realm)=>r.badges.includes(key)
const badgeTotal=(prefix,r=s.realm)=>r.wins.filter((x,i)=>hasBadge(prefix+i,r)).length
const bossTotal=(r=s.realm)=>r.wins.filter(Boolean).length
const beatBoss=(i,r=s.realm)=>r.wins[i]>0
function realmBalance(r){
 const first=sum(r.wins.map((n,i)=>n?bossGold[i]:0))
 return first+50*badgeTotal('clean',r)+100*badgeTotal('hard',r)+350*badgeTotal('rush',r)-
  sum(r.ranks.map(n=>sum(relicPrices.slice(0,n))))
}
function recordVictory(r,f){
 const before=realmBalance(r),i=f.i
 const grant=(badge,k=i)=>{if(!hasBadge(badge+k,r))r.badges.push(badge+k)}
 r.wins[i]++
 if(f.clean)grant('clean')
 if(f.hard)grant('hard')
 if(!f.drinks)grant('dry')
 if(f.hard&&!f.drinks)grant('pure')
 if(f.counters&&!f.missed)grant('counter')
 if(f.counters>=2)grant('pair')
 if(f.rush&&i===3)grant('rush',Number(f.hard))
 return realmBalance(r)-before
}
function milestones(state=s){
 const ds=Object.values(state.days),byQuest=k=>ds.filter(d=>d.done[k]).length
 const games=Array.from({length:9},(_,i)=>ds.filter(d=>d.puzzles?.[i]>0).length)
 return {
  pages:sum(ds.map(d=>d.pages)),read:byQuest('read'),sport:byQuest('sport'),study:byQuest('study'),
  trade:ds.filter(d=>d.done.market&&d.tradingMinutes===20).length,am:byQuest('am'),pm:byQuest('pm'),
  tasks:sum(ds.map(d=>Object.keys(d.done).length)),trios:ds.filter(d=>Object.keys(d.done).length>=3).length,
  chests:ds.filter(d=>d.claimed).length,games,puzzles:sum(games),
  logic:sum(games.slice(0,3)),paths:sum(games.slice(3,6)),echo:sum(games.slice(6)),
  medium:[1,4,7].filter(i=>games[i]).length,hardGames:[2,5,8].filter(i=>games[i]).length
 }
}
const treasures=['Titanenrüstung','Verzauberte Bibliothek','Schwebende Runen','Schwarzer Drache','Schwarze Diamantkrone']
// [picture, title, requirement, current count, goal, unit, optional additional condition, slot, style]
function prizes(state=s){
 const m=milestones(state),r=state.realm
 return [
 ['v5','Drachenei','Besiege Aschenschwinge für Teppich und Ei. Erledige an sieben Tagen je drei Quests. Pausentage sind erlaubt.',m.trios,7,'Tage',beatBoss(0,r),4,1],
 ['u0','Magisches Bücherregal','Lies insgesamt 500 Seiten. Je 100 Seiten füllen einen Band.',m.pages,500,'Seiten',true,5,1],
 ['slot02','Sternwarte','Lies an fünf Tagen jeweils 20 Seiten.',m.read,5,'Tage',true,2,5],
 ['slot33','Wolfswelpe','Schließe fünf Sporttage ab und besiege Frostzahn.',m.sport,5,'Sporttage',beatBoss(2,r),4,3],
 ['u1','Magische Kristallkugel','Löse 30 Tagesrätsel.',m.puzzles,30,'Rätsel',true,5,2],
 ['v6','Alchemietisch','Schließe die Morgenpflege an 14 Tagen ab.',m.am,14,'Tage',true,5,3],
 ['slot43','Mondkatze','Erledige siebenmal die Abendpflege und besiege die Spiegelkönigin.',m.pm,7,'Abende',beatBoss(3,r),4,4],
 ['v7','Handelszimmer','Erledige an 20 Tagen die 20 Minuten Trading.',m.trade,20,'Einheiten',true,5,4],
 ['v8','Goldener Thron','Besiege jeden der vier Bosse auf Albtraum.',badgeTotal('hard',r),4,'Bosse',true,5,5],
 ['slot23','Moosling','Löse in einem siegreichen Kampf gegen den Mooskoloss zwei Steinsiegel.',hasBadge('pair1',r)?2:0,2,'Siegel',true,4,2]
 ]
}
let discovery=[]
function collectRewards(state){
 const r=state.realm
 if(!r)return
 const m=milestones(state)
 const unlock=(list,id,name)=>{
  if(list.includes(id))return
  list.push(id)
  discovery.push(name)
 }
 prizes(state).forEach((p,i)=>{
  if(p[3]>=p[4]&&p[6])unlock(r.awards,i,i===0?'Minidrache':p[1])
 })
 const rare=[badgeTotal('clean',r)===4,m.pages>=1000&&m.study>=10,
  Object.values(state.days).some(d=>Object.keys(d.puzzles||{}).length===9),
  r.wins[0]>=7&&hasBadge('clean0',r)&&r.awards.includes(0),
  hasBadge('rush1',r)&&badgeTotal('pure',r)===4]
 rare.forEach((v,i)=>{if(v)unlock(r.secrets,i,treasures[i])})
 if(discovery.length)announceLoot()
}
let rewardTimer
function announceLoot(){
 clearTimeout(rewardTimer)
 rewardTimer=setTimeout(()=>{
   if(!discovery.length)return
   if($('modal').open||$('pop').open||!$('toast').hidden){announceLoot();return}
   toast('Freigeschaltet · '+discovery.splice(0,2).join(' & '))
   if(discovery.length)announceLoot()
 },550)
}
