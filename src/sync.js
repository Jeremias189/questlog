// Device linking uses a private, random 160-bit code and Web Crypto.
// The server sees a separate write capability and a sealed snapshot.
const syncEndpoint='@syncEndpoint'
const syncKey='questlog-sync-v1'
const letters='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const randomCode=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>letters[b%32]).join('')
const formatCode=code=>code.match(/.{4}/g).join('-')
const encode=new TextEncoder()
function binary64(bytes){
 let text=''
 for(let i=0;i<bytes.length;i+=8192)text+=String.fromCharCode(...bytes.subarray(i,i+8192))
 return btoa(text)
}
async function keysFor(code){
 const source=await crypto.subtle.importKey('raw',encode.encode(code),'HKDF',false,['deriveBits','deriveKey'])
 const purpose=purpose=>({name:'HKDF',hash:'SHA-256',salt:encode.encode('Questlog/1'),info:encode.encode(purpose)})
 const token=Array.from(new Uint8Array(await crypto.subtle.deriveBits(purpose('account'),source,256)),x=>x.toString(16).padStart(2,'0')).join('')
 const cipher=await crypto.subtle.deriveKey(purpose('save'),source,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
 return {token,cipher}
}
async function seal(state,cipher,rev){
 const iv=crypto.getRandomValues(new Uint8Array(12))
 const data=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:encode.encode(String(rev))},cipher,encode.encode(JSON.stringify(state)))
 const bytes=new Uint8Array(12+data.byteLength)
 bytes.set(iv);bytes.set(new Uint8Array(data),12)
 return binary64(bytes)
}
async function openSave(reply,cipher){
 const bytes=Uint8Array.from(atob(reply.data),c=>c.charCodeAt(0))
 const data=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12),additionalData:encode.encode(String(reply.rev))},cipher,bytes.slice(12))
 const value=JSON.parse(new TextDecoder().decode(data))
 checkSave(value)
 return value
}
async function contact(keys,rev,snapshot){
 const data=snapshot?await seal(snapshot,keys.cipher,rev+1):undefined
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000)
 try{
   const response=await fetch(syncEndpoint,{method:'POST',redirect:'error',cache:'no-store',credentials:'same-origin',referrerPolicy:'no-referrer',signal:controller.signal,
     headers:{'X-Questlog-Key':keys.token,'Content-Type':'application/json'},body:JSON.stringify({rev,data})})
   if(response.status===404&&response.headers.get('content-type')?.includes('json'))throw Error('missing')
   if(!response.ok&&response.status!==409)throw Error('unavailable')
   const reply=await response.json()
   if(!Number.isSafeInteger(reply.rev)||reply.rev<1||reply.rev<rev)throw Error('revision')
   return reply
 }finally{clearTimeout(timer)}
}
const cloneSave=v=>JSON.parse(JSON.stringify(v))
const progressId=({stamp,money,...progress})=>JSON.stringify(progress)
let link=null,syncBusy=false,syncTimer,linking=false,syncState='Verbindung wird aufgebaut',syncGood=false
const canSync=!!syncEndpoint&&location.protocol!=='file:'&&!!globalThis.crypto?.subtle
function displaySync(message,ok=false){
 syncState=message;syncGood=ok
 const status=$('syncStatus')
 if(status){status.textContent=message;status.className=ok?'mint':'muted'}
 const indicator=$('syncDot')
 if(indicator){indicator.className=ok?'synced':'';indicator.title=message}
}
function queueSync(ms=370){
 if(!link||linking)return
 clearTimeout(syncTimer)
 syncTimer=setTimeout(syncNow,ms)
}
function localChange(){
 if(link&&!linking&&(!link.base||progressId(s)!==progressId(link.base))){
   displaySync('Änderungen werden übertragen …')
   queueSync()
 }
}
function rememberLink(next){
 localStorage.setItem(syncKey,JSON.stringify(next));link=next
}
function adopt(state){
 s=cloneSave(state);normalize();tick()
 s.days[day]??=emptyDay()
 if(!selected())view=day
 save(false);render()
}
async function syncNow(){
 if(!link||linking||syncBusy||warning)return
 syncBusy=true
 const active=link
 try{
   if(localStorage.getItem(key)!==lastSave)save(false)
   const keys=await keysFor(active.secret)
   const dirty=!active.base||progressId(active.base)!==progressId(s)||now()-active.base.stamp>3600000
   tick()
   const snapshot=dirty?cloneSave(s):undefined
   const reply=await contact(keys,active.rev,snapshot)
   if(linking||link!==active||localStorage.getItem(key)!==lastSave)return
   if(reply.data){
     const remote=await openSave(reply,keys.cipher)
     if(linking||link!==active||localStorage.getItem(key)!==lastSave)return
     if(!active.base)throw Error('revision')
     const localEdits=progressId(active.base)!==progressId(s)
     const changed=localEdits?mergeProgress(active.base,s,remote):{state:cloneSave(remote)}
     if(changed.conflict){
       localStorage.setItem('questlog-before-conflict',JSON.stringify(s))
       toast('Gold doppelt verplant. Der zuerst synchronisierte Kauf zählt. Bitte prüfe den Shop.')
     }
     rememberLink({...active,rev:reply.rev,base:remote})
     adopt(changed.state)
   }else if(dirty){
     if(reply.rev!==active.rev+1)throw Error('revision')
     rememberLink({...active,rev:reply.rev,base:snapshot})
   }else if(reply.rev!==active.rev)throw Error('revision')
   if(progressId(link.base)!==progressId(s))queueSync(60)
   else displaySync('Synchronisiert · '+new Date().toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'}),true)
 }catch(err){
   displaySync(err.message==='missing'?'Spielstand auf dem Server nicht gefunden. Lokale Kopie bleibt erhalten.':'Lokal gespeichert · Neuer Abgleich folgt automatisch.')
 }finally{syncBusy=false}
}
function setupSync(){
 if(!canSync||warning){displaySync('Nur auf diesem Gerät gespeichert');return}
 try{
   link=JSON.parse(localStorage.getItem(syncKey))
   if(!link)rememberLink({secret:randomCode(),rev:0,base:null})
   window.addEventListener('storage',e=>{if(e.key===syncKey&&e.newValue&&localStorage.getItem(syncKey)===e.newValue){link=JSON.parse(e.newValue);queueSync()}})
   window.addEventListener('online',()=>queueSync(50))
   document.addEventListener('visibilitychange',()=>{if(!document.hidden)queueSync(80)})
   setInterval(()=>{if(!document.hidden)syncNow()},10000)
   queueSync(120)
 }catch{displaySync('Speicher nicht verfügbar. Bitte sichere deinen Spielstand.')}
}
function syncControls(){
 const status='<p id="syncStatus" role="status" class="'+(syncGood?'mint':'muted')+'">'+esc(syncState)+'</p>'
 if(!link)return status
 return status+'<div class="stack">'+btn('showDevices()',ic('Link',18)+'Geräte verbinden','primary')+btn('syncNow()',ic('RefreshCw',17)+'Jetzt synchronisieren')+'</div>'
}
function showDevices(){
 show('Geräte verbinden','<p>Öffne Questlog auf dem zweiten Gerät und gib dort unter Einstellungen deinen Gerätecode ein. Danach läuft der Abgleich automatisch.</p>'+
 '<h3>Dein Gerätecode</h3><p>Wer diesen Code kennt, kann deinen Spielstand lesen und ändern. Teile ihn nur mit deinen eigenen Geräten.</p>'+
 '<div class="stack">'+btn('revealCode()',ic('Eye',18)+'Code anzeigen')+'<div id="deviceCode" hidden><code></code>'+btn('copyDeviceCode()',ic('Copy',16)+'Code kopieren','soft wide')+'</div></div>'+
 '<div class="line"></div><h3>Vorhandenes Spiel laden</h3><form id="pairing"><label>Code vom ersten Gerät<input id="joinCode" placeholder="XXXX-XXXX-…" maxlength="64" autocorrect="off" autocomplete="off" spellcheck="false" required></label><p id="joinNote" role="status">Die Verbindung ersetzt den Spielstand auf diesem Gerät. Sichere ihn vorher, falls du ihn behalten möchtest.</p><button class="primary wide">Gerät verbinden</button></form>')
 $('pairing').onsubmit=e=>{e.preventDefault();joinDevice()}
}
function revealCode(){
 const area=$('deviceCode');area.hidden=!area.hidden
 area.querySelector('code').textContent=area.hidden?'':formatCode(link.secret)
 if(!area.hidden&&!link.rev)syncNow()
}
async function copyDeviceCode(){
 try{await navigator.clipboard.writeText(formatCode(link.secret));$('deviceCode').querySelector('button').textContent='Kopiert'}
 catch{$('deviceCode').querySelector('button').textContent='Bitte Code markieren und kopieren'}
}
async function joinDevice(){
 const code=$('joinCode').value.toUpperCase().replace(/[-\s]/g,'')
 const note=$('joinNote'),button=$('pairing').querySelector('button')
 if(code.length!==32||[...code].some(c=>!letters.includes(c))){note.textContent='Bitte prüfe alle acht Vierergruppen.';return}
 if(code===link.secret){note.textContent='Dieser Spielstand ist bereits verbunden.';return}
 if(linking)return
 linking=true;button.disabled=true;note.textContent='Spielstand wird geprüft …'
 try{
   const keys=await keysFor(code),reply=await contact(keys,0)
   const next=await openSave(reply,keys.cipher)
   if(!note.isConnected||!modal.open)return
   if(!confirm('„'+next.name+'“ mit '+next.xp+' XP laden und den Spielstand auf diesem Gerät ersetzen?')){note.textContent='Verbindung abgebrochen.';return}
   localStorage.setItem('questlog-before-join',JSON.stringify(s))
   rememberLink({secret:code,rev:reply.rev,base:next})
   resetJourney();modal.close();previewItem=null;tryGrade=null;adopt(next)
   displaySync('Gerät verbunden',true);toast('Verbunden! Dein Fortschritt wird automatisch synchronisiert.')
 }catch(err){note.textContent=err.message==='missing'?'Kein Spielstand gefunden. Prüfe den Code und den Sync-Status am ersten Gerät.':'Verbindung fehlgeschlagen. Dein Spielstand bleibt erhalten.'}
 finally{linking=false;button.disabled=false;queueSync()}
}
