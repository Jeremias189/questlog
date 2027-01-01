@seaWear.js
// The chapter shares the running game and its save. A srcdoc frame isolates its layout.
const tideCombat=(()=>{
@duell.js
return {gear,tasks,tiers,ranks,stats,newFight,intent,act,course,suggestKit,compareGear}
})()
// The main document already contains both fonts (including offline file builds).
const chapterDocument=(@sturmDoc).replace('@embeddedFonts',()=>document.querySelector('style').textContent.split('\n').find(line=>line.startsWith('@font-face{'))||'')
function coastalStats(){
 const ids=coastKit(s)
 return tideCombat.stats(ids,ids.map(k=>coastLevel(s,k)),[0,1,2,3].map(i=>activePerks().has(i)))
}
function coastLinks(){
 const n=sum(s.build),c=s.coast,current=c.mail[day]
 const link=(to,pic,label,sub)=>b("openCoast('"+to+"')",'<img src="sturm-'+pic+'.webp" width="42" height="42" alt=""><span>'+label+'<small>'+sub+'</small></span>'+ic('ChevronRight'),'gateway')
 return '<div class="roads coastways">'+link('lager',n>=36?'i1':'i0','Sturmwacht',n<36?n+' / 36 · '+(n<18?'Flaschenpost ab 18':n<27?'Kompass ab 27':'Abfahrt bei 36'):sum(c.built)+' / 4 ausgebaut')+
 (n>=27?link('drachenpost','minidrache','Drachenpost',current==null?'Brief auswählen':coastDone(s,day,current)?'Heute erfüllt':'Auftrag aktiv'):link('boss','i11','Bosskämpfe','Training & Revanche'))+'</div>'
}
let coastFrame=null
function openCoast(start='lager',roomIndex=1){
 if(coastFrame)return
 closePop()
 const frame=coastFrame=document.createElement('iframe')
 frame.title='Questlog · Die Sturmwacht'
 frame.id='coast'
 frame.dataset.start=start
 frame.dataset.room=roomIndex
 frame.srcdoc=chapterDocument
 for(const el of document.body.children)if(!el.inert&&el.tagName!=='SCRIPT'){el.inert=true;el.dataset.coastInert=''}
 document.body.classList.add('atSea')
 document.body.append(frame)
 frame.focus()
}
function leaveCoast(where,k){
 coastFrame?.remove();coastFrame=null
 for(const el of document.querySelectorAll('[data-coast-inert]')){el.inert=false;delete el.dataset.coastInert}
 document.body.classList.remove('atSea')
 if(location.hash==='#sturmwacht')history.replaceState(null,'',location.pathname+location.search)
 if(where==='shop'){
   gearTab=slot(k);go(4);previewItem=k;render();inspectGear(k,Math.min(3,ownedGrade(k)+1))
 }else if(where==='quests')openJournal()
 else if(where==='camp')go(1)
 else if(where==='map')travel('map')
 else if(where==='home')travel('home')
 else render()
}
window.storm={
 combat:tideCombat,mythSprite,exit:leaveCoast,art:chapterArt,look:()=>s.worn.map(k=>k+"-"+grade(k)).join(),
 read:()=>JSON.parse(JSON.stringify(coastRead(s,day))),
 change:(expectedDay,...args)=>{
   if(date()!==day)refresh()
   if(expectedDay!==day)return false
   tick()
   if(!coastAction(s,day,...args))return false
   save()
   return true
 }
}
function refreshCoast(){
 if(coastFrame)coastFrame.contentWindow.refreshChapter?.()
}
window.addEventListener('hashchange',()=>{
 if(location.hash==='#sturmwacht')openCoast()
 else if(coastFrame)leaveCoast()
})
