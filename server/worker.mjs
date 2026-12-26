import {exchange,maxBytes} from './api.mjs'
export default {
 async fetch(request,env){
   if(new URL(request.url).pathname!=='/api/save')return new Response('Questlog', {status:404})
   const origin=request.headers.get('Origin')
   const allowed=env.GAME_ORIGIN
   if(!allowed||!origin||origin!==allowed)return new Response(null,{status:403})
   const headers={'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'POST','Access-Control-Allow-Headers':'Content-Type, X-Questlog-Key','Access-Control-Max-Age':'3600','Vary':'Origin','Cache-Control':'no-store'}
   if(request.method==='OPTIONS')return new Response(null,{headers,status:204})
   const db={
     read:id=>env.DB.prepare('SELECT rev,data FROM saves WHERE id=?').bind(id).first(),
     async commit(id,rev,data){
       const query=rev?env.DB.prepare('UPDATE saves SET data=?,rev=rev+1 WHERE id=? AND rev=?').bind(data,id,rev):env.DB.prepare('INSERT OR IGNORE INTO saves(id,rev,data) VALUES(?,1,?)').bind(id,data)
       return (await query.run()).meta.changes===1
     }
   }
   const response=await exchange(request,db)
   for(const [k,v] of Object.entries(headers))response.headers.set(k,v)
   return response
 }
}
