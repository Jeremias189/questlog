// Merge actions against the last acknowledged save, never by adding two balances.
function mergeProgress(base,local,remote){
 // Fill only missing fields, keeping the three input snapshots untouched.
 base=completeInventory({...base})
 local=completeInventory({...local})
 remote=completeInventory({...remote})
 const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
 function pick(b,l,r){return eq(l,b)?r:eq(r,b)?l:r}
 const keys=(...objects)=>[...new Set(objects.flatMap(o=>Object.keys(o||{})))]
 const union=(l,r)=>[...new Set([...r,...l])]
 const flags=(b=[],l=[],r=[])=>union(l,r).filter(id=>pick(b.includes(id),l.includes(id),r.includes(id)))
 const mapping=(b,l,r)=>Object.fromEntries(keys(b,l,r).map(id=>[id,pick(b?.[id],l?.[id],r?.[id])]).filter(([,v])=>v!==undefined))
 // A counter and its first payout are one unit. Concurrent sessions report
 // cumulative totals, so two devices reporting 40 and 60 mean 60, not 100.
 function copyQuest(d,source,id){
   const key=counterFor(id)
   if(key){
     const n=seriesValue(source,id)
     if(n||key==='pages')d[key]=n
     else delete d[key]
     recordRates(d,id,legacyPaid(source,id))
   }
   if(!source.done?.[id])return
   d.done[id]=source.done[id]
   d.gold[id]=source.gold?.[id]??source.done[id]/2
 }
 function dayMerge(b={},l={},r={}){
   const d={...emptyDay(),done:{},gold:{},puzzles:{...l.puzzles,...r.puzzles},claimed:!!(l.claimed||r.claimed)}
   if(l.oracle||r.oracle)d.oracle=true
   if(d.claimed)d.chestGold=(r.claimed?r:l).chestGold??100
   for(const id of keys(b.done,l.done,r.done,seriesKeys)){
     const record=v=>[v.done?.[id],v.gold?.[id],counterFor(id)?seriesValue(v,id):0,counterFor(id)?legacyPaid(v,id):0]
     const original=record(b),left=record(l),right=record(r)
     const source=eq(original,left)?r:eq(original,right)||left[2]>right[2]?l:r
     copyQuest(d,source,id)
   }
   // Concurrent undos cannot invalidate a chest already paid on one device.
   // Preserve only as many completed quests as that claim required.
   if(d.claimed){
     const owner=r.claimed?r:l, floor=Math.min(4,Object.keys(owner.done||{}).length)
     for(const id of Object.keys(owner.done||{})){
       if(Object.keys(d.done).length>=floor)break
       if(id in d.done)continue
       copyQuest(d,owner,id)
     }
   }
   for(const id of ['am','pm']){
     const v=flags(b.steps?.[id],l.steps?.[id],r.steps?.[id])
     if(d.done[id]&&!v.length)d.steps[id]=(r.done?.[id]?r:l).steps?.[id]||[]
     else if(v.length)d.steps[id]=v
   }
   const notes=flags(b.notes,l.notes,r.notes)
   if(notes.length)d.notes=notes
   const sport=pick(b.sport,l.sport,r.sport)
   if(d.done.sport&&(sport||r.sport||l.sport))d.sport=sport||r.sport||l.sport
   return d
 }
 const result=JSON.parse(JSON.stringify(remote))
 if(local.realm||remote.realm)result.realm=mergeRealm(base.realm,local.realm,remote.realm,pick,union)
 if(local.coast||remote.coast)result.coast=mergeCoast(base.coast,local.coast,remote.coast,pick,union,mapping)
 const raised=(l,r)=>l.map((n,i)=>Math.max(n,r[i]))
 result.build=raised(local.build,remote.build)
 result.skills=raised(local.skills,remote.skills)
 // A device with a pre-treasure inventory can sync with one that bought a relic.
 result.forge=Array.from({length:Math.max(local.forge.length,remote.forge.length)},(_,i)=>Math.max(local.forge[i]??1,remote.forge[i]??1))
 result.owned=union(local.owned,remote.owned)
 result.worn=remote.worn.map((k,i)=>pick(base.worn[i],local.worn[i],k))
 result.name=pick(base.name,local.name,remote.name)
 result.hide=flags(base.hide,local.hide,remote.hide)
 result.edits=mapping(base.edits,local.edits,remote.edits)
 result.extra=Array.from(new Map([...local.extra,...remote.extra].map(t=>[t[0],t])).values())
 for(const id of keys(local.days,remote.days)){
   result.days[id]=dayMerge(base.days[id],local.days[id],remote.days[id])
 }
 function ledger(v){
   let xp=0,net=0
   for(const d of Object.values(v.days)){
     for(const id of Object.keys(d.done)){
       const paid=dailyPay(d,id)
       xp+=paid.xp;net+=paid.gold
     }
     if(d.claimed){xp+=50;net+=d.chestGold??100}
     net+=sum(Object.values(d.puzzles||{}))
   }
   for(const [levels,rows] of [[v.build,buildings],[v.skills,talents]]){
     levels.forEach((count,i)=>{for(let n=0;n<count;n++)net-=Math.round(rows[i][2]*1.65**n)})
   }
   for(const k of v.owned){
     net-=goods[k][1]
     for(let tier=2;tier<=v.forge[k];tier++)net-=forgeCost(k,tier)
   }
   if(v.realm)net+=realmBalance(v.realm)
   if(v.coast)net+=coastBalance(v.coast)
   return {xp,net}
 }
 const rr=ledger(remote),ll=ledger(local)
 const gains=ledger(result)
 result.stamp=Math.max(local.stamp,remote.stamp)
 // Idle income accrues once for overlapping real time.
 const passive=Math.max(remote.money-rr.net,local.money-ll.net)
 result.xp=remote.xp+gains.xp-rr.xp
 result.money=passive+gains.net
 let conflict=result.money<-.00001||result.xp<0
 if(conflict){
   // Two devices spent the same last coins. Keep server purchases and all earnings.
   for(const k of ['build','skills','forge','owned','worn'])result[k]=remote[k]
   if(result.realm)result.realm.ranks=remote.realm?.ranks||[0,0,0,0]
   for(const [id,d] of Object.entries(remote.days)){
     const localDay=result.days[id]
     for(const quest of Object.keys(d.done)){
       if(localDay.done[quest]&&dailyPay(localDay,quest).gold>=dailyPay(d,quest).gold)continue
       copyQuest(localDay,d,quest)
     }
   }
   if(result.coast)repairCoast(result,remote.coast||blankCoast())
   const adjusted=ledger(result)
   result.money=passive+adjusted.net
   result.xp=remote.xp+adjusted.xp-rr.xp
 }
 if(result.coast)repairCoast(result)
 result.money=Math.max(0,result.money)
 return {state:result,conflict}
}
