// A chain is one daily completion. done/gold retain the first payout including
// that day's skill bonuses, so later purchases cannot change earlier rewards.
const seriesKeys={read:'pages',market:'tradingMinutes',study:'studyMinutes'}
const counterFor=id=>Object.prototype.hasOwnProperty.call(seriesKeys,id)?seriesKeys[id]:null
const seriesStep=20,seriesLimit=200
const seriesCount=value=>Math.floor(value/seriesStep)
function seriesValue(d,id){
 const value=d?.[counterFor(id)]||0
 // Older completed study tasks had no timer. Old journal entries used the
 // market key but do not represent trading time.
 return d?.done?.[id]&&id!=='market'?Math.max(seriesStep,value):value
}
const legacyJournal=(d,id)=>id==='market'&&!!d.done.market&&!d.tradingMinutes
function stagePay(xp,gold,index){
 return {xp:xp+2*index,gold:gold+index}
}
// Unmarked multi-stage saves paid the former rates. Keep that prefix intact
// when adding new stages, and shorten it on undo so it cannot be earned again.
function legacyPaid(d,id){
 const count=seriesCount(seriesValue(d,id))
 return count<2?0:Math.min(count,d.legacyStages?.[id]??count)
}
function recordRates(d,id,paid){
 const count=seriesCount(seriesValue(d,id))
 if(count>1&&paid<count){
   d.legacyStages??={}
   d.legacyStages[id]=paid
 }else if(d.legacyStages){
   delete d.legacyStages[id]
   if(!Object.keys(d.legacyStages).length)delete d.legacyStages
 }
}
function recordedPay(xp,gold,index,legacy){
 if(index>=legacy)return stagePay(xp,gold,index)
 const scale=(4/3)**index
 return {xp:Math.round(xp*scale),gold:Math.round(gold*scale)}
}
function totalPay(xp,gold,count,legacy=0){
 const result={xp:0,gold:0}
 for(let i=0;i<count;i++){
   const pay=recordedPay(xp,gold,i,legacy)
   result.xp+=pay.xp
   result.gold+=pay.gold
 }
 return result
}
function dailyPay(d,id){
 const xp=d.done[id]
 if(!xp)return {xp:0,gold:0}
 const gold=d.gold?.[id]??xp/2
 if(!counterFor(id))return {xp,gold}
 return totalPay(xp,gold,Math.max(1,seriesCount(seriesValue(d,id))),legacyPaid(d,id))
}
function seriesInfo(t,d=selected()){
 const id=t.id,amount=seriesValue(d,id),count=seriesCount(amount)
 const complete=amount>=seriesLimit,next=Math.min(seriesLimit,(count+1)*seriesStep)
 const unit=id==='read'?'Seiten':'Minuten'
 const original={read:'20 Seiten lesen',market:'20 Minuten Trading',study:'Lernen'}[id]
 const label=id==='read'?'lesen':id==='study'?'lernen':'Trading'
 const title=t.title===original?next+' '+unit+' '+label:t.title
 const payout=complete?dailyPay(d,id):stagePay(t.xp,t.gold,count)
 return {amount,count,next,complete,unit,title,payout}
}
function seriesRow(t){
 const {id}=t,{amount,count,next,complete,unit,title,payout}=seriesInfo(t)
 const more=count>0&&!complete
 const marker=more?'<span class="mint">✓ Tagesziel</span> · ':''
 const line=complete?'10 von 10 · Gesamtbelohnung':marker+amount+' / '+next+' '+unit
 const action=complete?"detail('"+id+"')":"advanceSeries('"+id+"',"+next+",'"+view+"')"
 const label=complete?title+' · Fortschritt ansehen':title+' abschließen'
 return '<div class="row seriesRow '+(complete?'done':more?'nextStep':'')+'" data-series="'+id+'">'+
 '<button class="details" onclick="detail(\''+id+'\')"><span class="tile '+t.icon+'">'+art(t.icon)+'</span><span><strong>'+esc(title)+'</strong><small>'+line+'</small></span></button>'+
 '<div class="reward"><span class="xp">+'+payout.xp+' XP</span>'+coin('+'+payout.gold)+'</div>'+
 '<button aria-label="'+esc(label)+'" aria-pressed="'+complete+'" class="check" onclick="'+action+'">'+(complete?ic('Check',20):'')+'</button></div>'
}
function advanceSeries(id,goal,stamp){
 const t=task(id)
 // Reject an old button after a re-render, a sync or a date change.
 if(!t||!counterFor(id)||stamp!==view||legacyJournal(selected(),id))return
 const info=seriesInfo(t)
 if(!info.complete&&goal===info.next)saveSeries(id,goal)
}
function seriesProblem(message){
 const line=$('seriesDelta')
 if(modal.open&&line)line.textContent=message
 else toast(message)
}
function saveSeries(id,amount){
 const t=task(id),key=counterFor(id),d=selected()
 if(!key||!t||legacyJournal(d,id)||!Number.isInteger(amount)||amount<0||amount>seriesLimit)return
 const before=dailyPay(d,id),count=seriesCount(amount)
 const legacy=legacyPaid(d,id)
 const after=totalPay(t.xp,t.gold,count,legacy)
 const xp=after.xp-before.xp,gold=after.gold-before.gold
 if(done(id)&&!count&&d.claimed&&Object.keys(d.done).length<=target())return seriesProblem('Dieses Tagesziel zählt für die bereits geöffnete Tagestruhe.')
 tick()
 if(s.money+gold<0||s.xp+xp<0)return seriesProblem('Diese Belohnung wurde schon ausgegeben.')
 const old=level()
 d[key]=amount
 recordRates(d,id,legacy)
 if(!count){
   delete d.done[id]
   if(d.gold)delete d.gold[id]
 }else if(!done(id)){
   d.done[id]=t.xp
   d.gold??={}
   d.gold[id]=t.gold
 }
 s.xp+=xp;s.money+=gold
 const sign=xp>0?'+':''
 finish(xp?sign+xp+' XP  ·  '+sign+gold+' Gold':'Fortschritt gespeichert',old)
}
function seriesMeter(amount,unit){
 const count=seriesCount(amount),next=(count+1)*seriesStep
 const hint=amount===seriesLimit?'Alle 10 Etappen geschafft':(count?'✓ Tagesziel · ':'')+'Noch '+(next-amount)+' '+unit+' bis '+next
 return bar(amount,seriesLimit)+'<small>'+hint+'</small>'
}
function seriesDetail(t){
 const {id}=t,{title,amount,count,unit}=seriesInfo(t)
 const name=id==='read'?'Gelesene Seiten':id==='study'?'Lernminuten':'Trading-Minuten'
 const sub=id==='study'&&t.sub==='20 Minuten'?'':t.sub
 const dateLabel=view===day?'Heute':weekday(view)+', '+shortDate(view)
 const legacy=legacyPaid(selected(),id)
 const rows=Array.from({length:10},(_,i)=>{
   const pay=recordedPay(t.xp,t.gold,i,legacy)
   return '<div class="seriesTier '+(i<count?'paid':i===count?'next':'')+'"><span>'+(i<count?'✓ ':'')+(i+1)*seriesStep+' '+unit+'</span><b class="xp">+'+pay.xp+' XP</b>'+coin('+'+pay.gold)+'</div>'
 }).join('')
 show(title,'<p>'+dateLabel+(sub?' · '+esc(sub):'')+'</p>'+
 '<label class="seriesLabel" for="'+counterFor(id)+'">'+name+' insgesamt</label>'+
 '<div class="flex step mid"><button class="soft" aria-label="Weniger" onclick="adjust(-1)">'+ic('Minus')+'</button>'+
 '<input id="'+counterFor(id)+'" data-amount="'+amount+'" data-date="'+view+'" aria-label="'+name+'" type="number" inputmode="numeric" min="0" max="200" value="'+amount+'" oninput="previewSeries(\''+id+'\')">'+
 '<button class="soft" aria-label="Mehr" onclick="adjust(1)">'+ic('Plus')+'</button>'+btn('adjust(5)','+5')+'</div>'+
 '<div class="seriesProgress">'+seriesMeter(amount,unit)+'</div>'+
 '<p role="status" id="seriesDelta"></p><div class="stack">'+
 btn("progress('"+id+"')",'Fortschritt speichern','primary')+
 (count?btn("submitSeries('"+id+"',true)",'Letzte Etappe zurücknehmen'):'')+'</div>'+
 '<details class="seriesTable"><summary>Alle 10 Belohnungen</summary><p>Ab 20 zählt dein Tagesziel. Pro weiterer Etappe steigt die Belohnung um 2 XP und 1 Gold.'+(legacy?' Bereits ausgezahlte Etappen behalten ihren bisherigen Wert.':'')+'</p>'+rows+'</details>'+
 (view===day?btn("edit('"+id+"')",ic('Pencil',16)+'Quest bearbeiten','soft wide'):''))
}
function previewSeries(id){
 const input=$(counterFor(id)),t=task(id)
 if(!input||!t)return
 const amount=input.valueAsNumber,delta=$('seriesDelta')
 if(!Number.isInteger(amount)||amount<0||amount>200){delta.textContent='Gib eine ganze Zahl von 0 bis 200 ein.';return}
 modal.querySelector('.seriesProgress').innerHTML=seriesMeter(amount,id==='read'?'Seiten':'Minuten')
 const after=totalPay(t.xp,t.gold,seriesCount(amount),legacyPaid(selected(),id)),before=dailyPay(selected(),id)
 const xp=after.xp-before.xp,gold=after.gold-before.gold,sign=xp>0?'+':''
 delta.textContent=xp?sign+xp+' XP · '+sign+gold+' Gold':''
}
function submitSeries(id,undo=false){
 const input=$(counterFor(id))
 if(!input||input.dataset.date!==view||Number(input.dataset.amount)!==seriesValue(selected(),id)){
   modal.close();render();return toast('Der Fortschritt hat sich geändert. Öffne die Quest erneut.')
 }
 const amount=undo?(seriesCount(Number(input.dataset.amount))-1)*seriesStep:input.valueAsNumber
 if(!Number.isInteger(amount)||amount<0||amount>200)return previewSeries(id)
 saveSeries(id,amount)
}
