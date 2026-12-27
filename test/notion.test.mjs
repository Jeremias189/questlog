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
