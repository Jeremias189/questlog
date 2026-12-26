// Private development server. Stores no plaintext game data or pairing codes.
import {createServer} from 'node:http'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync,createReadStream,statSync} from 'node:fs'
import {resolve,extname} from 'node:path'
import {exchange,maxBytes} from './api.mjs'
const root=resolve(process.env.GAME_DIR||'docs')
const sql=new DatabaseSync(process.env.GAME_DB||'questlog.sqlite')
sql.exec('PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS saves(id TEXT PRIMARY KEY, rev INTEGER NOT NULL, data TEXT NOT NULL);')
const load=sql.prepare('SELECT rev,data FROM saves WHERE id=?')
const create=sql.prepare('INSERT OR IGNORE INTO saves(id,rev,data) VALUES(?,1,?)')
const update=sql.prepare('UPDATE saves SET rev=rev+1,data=? WHERE id=? AND rev=?')
const db={read:id=>load.get(id),commit:(id,rev,data)=>(rev?update.run(data,id,rev):create.run(id,data)).changes===1}
const types={'.html':'text/html; charset=utf-8','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.json':'application/json','.webmanifest':'application/manifest+json'}
createServer(async(req,res)=>{
 const fail=(n)=>{res.writeHead(n,{'Cache-Control':'no-store'});res.end()}
 try{
   const url=new URL(req.url,'http://localhost')
   if(url.pathname==='/api/save'){
     if(req.method!=='POST')return fail(405)
     let length=0,chunks=[]
     for await (const chunk of req){length+=chunk.length;if(length>maxBytes)return fail(413);chunks.push(chunk)}
     const request=new Request(url,{method:'POST',headers:{'Content-Type':req.headers['content-type']||'', 'X-Questlog-Key':req.headers['x-questlog-key']||''},body:Buffer.concat(chunks)})
     const reply=await exchange(request,db)
     res.writeHead(reply.status,Object.fromEntries(reply.headers))
     return res.end(await reply.text())
   }
   if(!['GET','HEAD'].includes(req.method))return fail(405)
   const name=url.pathname==='/'?'index.html':url.pathname.slice(1)
   if(!/^[a-zA-Z0-9_-]+\.[a-zA-Z0-9]+$/.test(name)||!types[extname(name)])return fail(404)
   const path=resolve(root,name)
   const size=statSync(path,{throwIfNoEntry:false})?.size
   if(size===undefined)return fail(404)
   res.writeHead(200,{'Content-Type':types[extname(name)],'Content-Length':size,'Cache-Control':'no-cache','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'})
   if(req.method==='HEAD')return res.end()
   createReadStream(path).pipe(res)
 }catch{fail(500)}
}).listen(Number(process.env.PORT||3000),process.env.HOST||'0.0.0.0')
