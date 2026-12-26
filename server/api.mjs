// Opaque encrypted saves. A compare-and-swap is atomic across devices.
export const maxBytes=800000
const json=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}})
export async function exchange(request,db){
 if(request.method!=='POST'||request.headers.get('Content-Type')!=='application/json')return json({error:'format'},400)
 const token=request.headers.get('X-Questlog-Key')
 if(!/^[a-f0-9]{64}$/.test(token||''))return json({error:'key'},401)
 if(Number(request.headers.get('Content-Length'))>maxBytes)return json({error:'size'},413)
 const id=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))),b=>b.toString(16).padStart(2,'0')).join('')
 let payload
 try{payload=await request.json()}catch{return json({error:'format'},400)}
 const {rev,data}=payload||{}
 if(!Number.isSafeInteger(rev)||rev<0)return json({error:'revision'},400)
 if(data!==undefined){
   if(typeof data!=='string'||data.length<48||data.length>maxBytes-64||!/^[a-zA-Z0-9+/]+=*$/.test(data))return json({error:'data'},400)
   const written=await db.commit(id,rev,data)
   if(written)return json({rev:rev+1})
 }
 const row=await db.read(id)
 if(!row)return json({rev:0},data!==undefined?409:404)
 if(row.rev===rev&&data===undefined)return json({rev})
 return json(row,data!==undefined?409:200)
}
