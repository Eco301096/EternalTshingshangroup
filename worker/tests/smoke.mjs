// Only call a local Worker with external AI disabled. No posted data from learners.
import assert from 'node:assert/strict';
const port=Number(process.argv[2]||8787);
assert.ok([8787,8790].includes(port));
const url='http://127.0.0.1:'+port+'/v1/';
const headers={origin:'http://127.0.0.1:8788','content-type':'application/json'};
const post=(path,data)=>fetch(url+path,{method:'POST',headers,redirect:'error',body:JSON.stringify(data)});
const ticket=await post('guest-session',{});
if(!ticket.ok) throw Error(ticket.status+' · '+(await ticket.text()).slice(0,200));
assert.equal(ticket.headers.get('access-control-allow-origin'),headers.origin);
headers['x-guest-ticket']=(await ticket.json()).ticket;
const remaining=await fetch(url+'quota',{headers,redirect:'error'});
assert.equal(remaining.status,200);
const q=await remaining.json();assert.equal(q.available,false);assert.equal(q.limit,10);
const req={version:1,requestId:crypto.randomUUID(),sourceText:'粉丝',context:'',mode:'word',
  direction:'zh-id',script:'Hans',checkGrammar:false,allowExternalAI:false};
const hit=await post('analyze',req);
assert.equal(hit.status,200);
assert.equal((await hit.json()).translation,'soun atau penggemar');
const miss=await post('analyze',{...req,requestId:crypto.randomUUID(),mode:'paragraph',sourceText:'我吃饭。'});
assert.equal(miss.status,422);
console.log('OK · tiket, origin, kuota, dua arti, izin eksternal dan kamus luring');
