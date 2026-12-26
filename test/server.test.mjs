import {test} from 'node:test'
import assert from 'node:assert/strict'
import {exchange} from '../server/api.mjs'
import worker from '../server/worker.mjs'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
const sql=new DatabaseSync(':memory:')
sql.exec(readFileSync('server/0001.sql','utf8'))
const env={GAME_ORIGIN:'https://example.github.io',DB:{prepare(q){
 const p=sql.prepare(q)
 return {bind(...args){return {first:()=>p.get(...args),run:()=>({meta:p.run(...args)})}}}
}}}
const request=(data,token='a'.repeat(64),origin=env.GAME_ORIGIN)=>new Request('https://sync.example.com/api/save',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json','X-Questlog-Key':token},body:JSON.stringify(data)})
const send=(...args)=>worker.fetch(request(...args),env)
const data=btoa('0'.repeat(50)),changed=btoa('1'.repeat(50))
test('only allow the configured origin',async()=>{
 assert.equal((await send({rev:0},undefined,'https://other.example')).status,403)
 assert.equal((await send({rev:0},'invalid')).status,401)
})
test('conditional writes, isolation between slots, conflict recovery',async()=>{
 assert.equal((await send({rev:0})).status,404)
 assert.deepEqual(await (await send({rev:0,data})).json(),{rev:1})
 assert.equal((await send({rev:0},'b'.repeat(64))).status,404)
 assert.deepEqual(await (await send({rev:1})).json(),{rev:1})
 const both=await Promise.all([send({rev:1,data:changed}),send({rev:1,data})])
 assert.deepEqual(both.map(r=>r.status).sort(),[200,409])
 const row=await (await send({rev:1})).json()
 assert.equal(row.rev,2)
 assert.deepEqual(await both.find(r=>r.status===409).json(),row)
})
test('size and type limits',async()=>{
 assert.equal((await send({rev:0,data:'*'})).status,400)
 assert.equal((await send({rev:-2})).status,400)
 assert.equal((await send({rev:0,data:'a'.repeat(800001)})).status,400)
})
