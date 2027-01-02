// Isolated local harness using the same handlers. Outbound I/O is deliberately unavailable.
import { DatabaseSync } from 'node:sqlite';
import { createServer } from 'node:http';
import { Readable } from 'node:stream';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { budgetStore } from '../budget.mjs';
import { createGateway } from '../gateway.mjs';

export function sqliteBudget(db=new DatabaseSync(':memory:')) {
  const storage={
    sql:{exec(q,...args){
      const rows=db.prepare(q).all(...args);
      return {one:()=>rows[0],toArray:()=>rows};
    }},
    transactionSync(fn){
      db.exec('BEGIN');
      try{const result=fn();db.exec('COMMIT');return result;}
      catch(e){db.exec('ROLLBACK');throw e;}
    }
  };
  return budgetStore(storage);
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const db=new Map();
  const env={...JSON.parse(readFileSync('wrangler.jsonc','utf8')).vars,AI_ENABLED:'false',FIREBASE_PROJECT_ID:'',
    BUDGET:{getByName(day){if(!db.has(day)){db.clear();db.set(day,sqliteBudget());}return db.get(day);}}};
  const gateway=createGateway({request:async()=>{throw Error('Offline');}});
  const host='127.0.0.1',port=8787;
  createServer(async(req,res)=>{
    try{
      const headers=new Headers(req.headers);
      headers.set('cf-connecting-ip',host);
      const request=new Request('http://'+host+':'+port+req.url,{headers,method:req.method,
          ...(req.method==='POST'?{body:Readable.toWeb(req),duplex:'half'}:{})});
      const reply=await gateway(request,env);
      res.writeHead(reply.status,Object.fromEntries(reply.headers));
      res.end(new Uint8Array(await reply.arrayBuffer()));
    }catch{res.writeHead(400);res.end();}
  }).listen(port,host,()=>console.log('API lokal tanpa akses penyedia · http://127.0.0.1:8787'));
}
