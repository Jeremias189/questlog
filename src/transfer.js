// Transfer only from the user's old Cloud preview after an explicit confirmation.
function receiveTransfer(){
 if(location.hash!=='#uebernehmen')return
 history.replaceState(null,'',location.pathname+location.search)
 const sender=window.opener
 const fallback=()=>show('Spielstand übernehmen','<p>Speichere im alten Spiel unter Einstellungen eine Sicherung. Hier kannst du die JSON-Datei dann öffnen.</p>'+btn('settings()',ic('Upload',17)+'Zu den Einstellungen','primary wide'))
 if(!sender){fallback();return}
 let interval,timeout
 const stop=()=>{
   clearInterval(interval);clearTimeout(timeout)
   window.removeEventListener('message',incoming)
   window.opener=null
 }
 function incoming(e){
   if(e.source!==sender||!/^https:\/\/[a-f0-9]{32}--3000--preview\.chatgpt\.site$/.test(e.origin)||e.data?.kind!=='questlog-transfer-v1'||typeof e.data.snapshot!=='string')return
   stop()
   let next
   try{next=JSON.parse(e.data.snapshot);checkSave(next)}catch{fallback();return}
   show('Spielstand übernehmen','<p><b>'+esc(next.name)+'</b> · '+next.xp+' XP · '+Math.floor(next.money)+' Gold</p><p>Deine Aufgaben, Ausrüstung und Fortschritte werden in dieses Spiel übernommen. Ein hier bereits verbundener Spielstand wird ersetzt. Die alte Vorschau bleibt erhalten.</p><div class="stack"><button id="takeSave" class="primary">Spielstand übernehmen</button>'+btn('modal.close()','Abbrechen')+'</div>')
   $('takeSave').onclick=()=>{
     if(warning){fallback();return}
     try{
       localStorage.setItem('questlog-before-transfer',JSON.stringify(s))
       resetJourney();s=next;normalize();previewItem=null;tryGrade=null;tick();newDay()
       finish('Spielstand übernommen');queueSync(10)
     }catch{fallback()}
   }
 }
 window.addEventListener('message',incoming)
 const notify=()=>sender.postMessage('questlog-transfer-ready','*')
 interval=setInterval(notify,750)
 timeout=setTimeout(()=>{stop();fallback()},15000)
 notify()
}
