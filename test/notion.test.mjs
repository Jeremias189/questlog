import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
const appended=readFileSync(new URL('../src/sync.js',import.meta.url),'utf8').split('// Notion integration is only offered')[1]
function harness(origin='https://jeremias189.github.io'){
 const calls=[]
 const context=vm.createContext({
  location:{origin,href:origin+'/questlog/'},syncEndpoint:'https://questlog-abendsee-7x4m.fuzzy-calf-8101.chatgpt.site/api/save',
  URL,AbortController,setTimeout,clearTimeout,Date,
  $:()=>null,link:{secret:'test-account'},date:()=> '2026-12-27',
  s:{days:{'2026-12-27':{done:{am:20,suppAM:20,read:40,sport:60},pages:20},'2026-12-26':{done:{pm:20}}}},
  emptyDay:()=>({done:{},pages:0}),
  fetch:async (url,options)=>{
   calls.push({path:new URL(url).pathname,body:JSON.parse(options.body),key:options.headers['X-Questlog-Key']})
   return {ok:true,json:async()=>({connected:true,updated:1})}
  }
 })
 vm.runInContext('// Notion integration is only offered'+appended,context)
 return {context,calls}
}
test('Notion only sends allowlisted completed quests for the current day',async()=>{
 const {context,calls}=harness()
 await vm.runInContext("syncNotion({token:'test-key'},'test-account')",context)
 assert.deepEqual(calls.map(c=>c.path),['/api/notion/status','/api/notion/sync'])
 assert.deepEqual(calls[1].body,{date:'2026-12-27',completed:['am','suppAM','read'],pages:20})
 await vm.runInContext("syncNotion({token:'test-key'},'test-account')",context)
 assert.equal(calls.length,2)
})
test('Notion is disabled on other site origins',async()=>{
 const {context,calls}=harness('https://other.example')
 await vm.runInContext("syncNotion({token:'test-key'},'test-account')",context)
 assert.equal(calls.length,0)
})

test('a late status error cannot change the status or retry window of a new account',async()=>{
 const {context}=harness()
 context.fetch=async()=>{context.link={secret:'next'};throw Error('permission')}
 await vm.runInContext("syncNotion({},'test-account')",context)
 assert.equal(vm.runInContext('notionRetry',context),0)
 assert.equal(vm.runInContext('notionBusy',context),false)
})
test('disconnect invalidates an in-flight status and ignores results after device change',async()=>{
 const {context}=harness()
 Object.assign(context,{keysFor:async()=>({}),modal:{close(){}},toast(){},render(){}})
 let later
 context.fetch=async url=>url.endsWith('disconnect')?{ok:true,json:async()=>({connected:false})}:new Promise(resolve=>{later=resolve})
 const req=vm.runInContext("syncNotion({},'test-account')",context)
 await vm.runInContext('doDisconnectNotion()',context)
 later({ok:true,json:async()=>({connected:true})})
 await req
 assert.equal(vm.runInContext('notionActive',context),false)
 assert.equal(vm.runInContext('notionState',context),'Notion nicht verbunden')
})
test('pending reading section retries after cooldown, successful entry deduplicates',async()=>{
 const {context}=harness()
 let sends=0,time=900000
 context.Date={now:()=>time}
 context.fetch=async url=>({ok:true,json:async()=>url.endsWith('status')?{connected:true}:{readingPending:++sends===1}})
 const sync=()=>vm.runInContext("syncNotion({},'test-account')",context)
 await sync();await sync();assert.equal(sends,1)
 time+=61000;await sync();await sync();assert.equal(sends,2)
})
test('permission denied does not mark a check as sent',async()=>{
 const {context}=harness()
 context.fetch=async url=>url.endsWith('status')?{ok:true,json:async()=>({connected:true})}:{ok:false,json:async()=>({error:'permission'})}
 await vm.runInContext("syncNotion({},'test-account')",context)
 assert.equal(vm.runInContext('notionSignature',context),'')
 assert.equal(vm.runInContext('notionState',context),'Notion-Freigabe prüfen')
})
