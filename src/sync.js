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
 localStorage.setItem(syncKey,JSON.stringify(next));setLink(next)
}
function setLink(next){
 if(link&&link.secret!==next.secret){
   notionVersion++
   notionAccount=null;notionSignature='';notionRetry=0
   showNotionState('Notion wird geprüft',false)
 }
 link=next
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
   else { displaySync('Synchronisiert · '+new Date().toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'}),true); void syncNotion(keys,active.secret) }
 }catch(err){
   if(active!==link||linking)return
   displaySync(err.message==='missing'?'Spielstand auf dem Server nicht gefunden. Lokale Kopie bleibt erhalten.':'Lokal gespeichert · Neuer Abgleich folgt automatisch.')
 }finally{syncBusy=false}
}
function setupSync(){
 if(!canSync||warning){displaySync('Nur auf diesem Gerät gespeichert');return}
 try{
   link=JSON.parse(localStorage.getItem(syncKey))
   if(!link)rememberLink({secret:randomCode(),rev:0,base:null})
   window.addEventListener('storage',e=>{if(e.key===syncKey&&e.newValue&&localStorage.getItem(syncKey)===e.newValue){setLink(JSON.parse(e.newValue));queueSync()}})
   window.addEventListener('online',()=>queueSync(50))
   document.addEventListener('visibilitychange',()=>{if(!document.hidden)queueSync(80)})
   setInterval(()=>{if(!document.hidden)syncNow()},10000)
   queueSync(120)
 }catch{displaySync('Speicher nicht verfügbar. Bitte sichere deinen Spielstand.')}
}
function syncControls(){
 const status='<p id="syncStatus" role="status" class="'+(syncGood?'mint':'muted')+'">'+esc(syncState)+'</p>'
 if(!link)return status
 return status+'<div class="stack">'+btn('showDevices()',ic('Link',18)+'Geräte verbinden','primary')+btn('syncNow()',ic('RefreshCw',17)+'Jetzt synchronisieren')+'</div>'+notionControls()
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

// Notion integration is only offered on the official Questlog site, and sends
// the private integration token directly to its official HTTPS backend.
const notionHost='https://questlog-abendsee-7x4m.fuzzy-calf-8101.chatgpt.site'
const notionAvailable=()=>location.origin==='https://jeremias189.github.io'&&new URL(syncEndpoint,location.href).origin===notionHost
let notionVersion=0
let notionState='Notion nicht verbunden',notionActive=false,notionChecked=0,notionAccount=null,notionSignature='',notionBusy=false,notionRetry=0
function showNotionState(message,connected=notionActive){
 notionState=message;notionActive=connected
 const p=$('notionStatus');if(p){p.textContent=message;p.className=connected?'mint':'muted'}
}
async function notionCall(keys,action,body={}){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),20000)
 try{
  const res=await fetch(notionHost+'/api/notion/'+action,{method:'POST',redirect:'error',cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:controller.signal,headers:{'X-Questlog-Key':keys.token,'Content-Type':'application/json'},body:JSON.stringify(body)})
  const out=await res.json().catch(()=>({error:'unavailable'}))
  if(!res.ok)throw Error(out.error||(out.connected===false?'unlinked':'unavailable'))
  return out
 }finally{clearTimeout(timer)}
}
function notionControls(){
 if(!notionAvailable()||!link)return ''
 return '<div class="line"></div><h3>Notion-Tagescheckliste</h3><p id="notionStatus" role="status" class="'+(notionActive?'mint':'muted')+'">'+esc(notionState)+'</p>'+btn('showNotionSetup()',ic('Link',18)+'Notion verbinden / verwalten','soft wide')
}
function showNotionSetup(){
 if(!notionAvailable()||!link)return
 show('Notion verbinden','<p>Übertrage heute abgeschlossene Quests automatisch in deine private Tagescheckliste. Dein Spielstand bleibt unverändert. Verbinde zuerst deine Geräte über Questlog.</p><form id="notionPair"><label>Privater Notion-Integrationstoken<input id="notionToken" type="password" maxlength="512" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" required></label><p id="notionNote" role="status">Der Token wird verschlüsselt auf dem offiziellen Server gespeichert, niemals im öffentlichen GitHub-Repository oder im Spielstand. Teile ihn nicht im Chat.</p><button class="primary wide">Sicher verbinden</button></form><div class="line"></div>'+btn('disconnectNotion()',ic('X',18)+'Notion-Verbindung trennen','soft wide'))
 $('notionPair').onsubmit=e=>{e.preventDefault();connectNotion()}
}
async function connectNotion(){
 if(!link||!notionAvailable())return
 const form=$('notionPair'),field=$('notionToken'),note=$('notionNote'),button=form.querySelector('button')
 const token=field.value.trim(),active=link.secret
 field.value='';button.disabled=true;note.textContent='Verbindung wird geprüft …'
 try{
  const keys=await keysFor(active),result=await notionCall(keys,'connect',{token})
  if(active!==link?.secret)return
  if(result.connected!==true)throw Error('unavailable')
  notionVersion++
  notionAccount=active;notionChecked=Date.now();notionSignature='';notionRetry=0
  showNotionState('Notion verbunden',true);modal.close();render();toast('Notion verbunden')
  queueSync(80)
 }catch(e){if(note.isConnected)note.textContent=e.message==='permission'?'Notion-Freigabe prüfen und Token erneut eingeben.':e.message==='already_linked'?'Diese Tagescheckliste ist bereits mit einem anderen Spielstand verbunden.':'Verbindung nicht bestätigt. Bitte später erneut versuchen.'}
 finally{if(button.isConnected)button.disabled=false}
}
function disconnectNotion(){
 if(!link||!notionAvailable())return
 show('Notion trennen?','<p>Der Server entfernt den verschlüsselten Token. Deine Aufgaben, Haken und Spielstände bleiben erhalten.</p><div class="stack">'+btn('doDisconnectNotion()','Verbindung trennen','primary wide')+btn('showNotionSetup()','Abbrechen')+'</div>')
}
async function doDisconnectNotion(){
 if(!link||!notionAvailable())return
 const active=link.secret
 try{
  const keys=await keysFor(active)
  if(active!==link?.secret)return
  const r=await notionCall(keys,'disconnect')
  if(active!==link?.secret)return
  if(r.connected!==false)throw Error('unavailable')
  notionVersion++;notionSignature='';notionRetry=0;notionChecked=Date.now();showNotionState('Notion nicht verbunden',false);modal.close();render();toast('Notion getrennt')
 }catch{if(active===link?.secret)toast('Notion konnte nicht getrennt werden.')}
}
async function syncNotion(keys,secret){
 if(!notionAvailable()||notionBusy||secret!==link?.secret||notionAccount===secret&&Date.now()<notionRetry)return
 const version=notionVersion
 const stale=()=>secret!==link?.secret||version!==notionVersion
 notionBusy=true
 try{
  if(notionAccount!==secret){notionAccount=secret;notionRetry=0;notionChecked=0;notionSignature='';showNotionState('Notion wird geprüft',false)}
  if(Date.now()-notionChecked>60000){
   const status=await notionCall(keys,'status')
   if(stale())return
   notionChecked=Date.now()
   if(!status.connected){notionSignature='';showNotionState('Notion nicht verbunden',false);return}
   if(!notionActive)showNotionState('Notion verbunden',true)
  }
  if(!notionActive)return
  const d=date(),entry=s.days[d]||emptyDay()
  const completed=['am','pm','suppAM','suppPM','read'].filter(id=>!!entry.done[id])
  if(!completed.length)return
  const pages=Number.isSafeInteger(entry.pages)?entry.pages:0
  const signature=JSON.stringify({date:d,completed,pages})
  if(signature===notionSignature)return
  const r=await notionCall(keys,'sync',{date:d,completed,pages})
  if(stale())return
  // A missing reading section may be added later without a quest changing.
  if(r.readingPending)notionRetry=Date.now()+60000
  else notionSignature=signature
  showNotionState(r.readingPending?'Notion synchronisiert · Leseabschnitt noch nicht vollständig':'Notion synchronisiert',true)
 }catch(e){
  if(stale())return
  notionRetry=Date.now()+30000
  if(e.message==='unlinked'){notionChecked=0;showNotionState('Notion nicht verbunden',false)}
  else if(e.message==='date')showNotionState('Notion wartet auf die heutige Checkliste',notionActive)
  else if(e.message==='permission')showNotionState('Notion-Freigabe prüfen',notionActive)
  else showNotionState('Notion vorübergehend nicht erreichbar',notionActive)
 }finally{notionBusy=false}
}
