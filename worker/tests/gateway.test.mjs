import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {generateKeyPair,SignJWT} from 'jose';
import {createGateway} from '../gateway.mjs';
import {firebaseVerifier,identities} from '../identity.mjs';
import {assemble,dictionary} from '../language.mjs';
import {sqliteBudget} from './local.mjs';
const origin='http://127.0.0.1:8788';
const body=(sourceText='我爱你。',options={})=>({requestId:crypto.randomUUID(),version:1,direction:'zh-id',mode:'sentence',
  context:'',script:'Hans',checkGrammar:true,allowExternalAI:true,sourceText,...options});
const word=(text,py,meaning)=>({text,py,meaning,pos:'Kata',full:'',example:[]});
const sample=()=>({lines:[{source:'我爱你。',target:'Aku cinta kamu.',pinyin:'Wǒ ài nǐ.',
  words:[word('我','wǒ','saya'),word('爱','ài','cinta'),word('你','nǐ','kamu')]}],grammar:[],corrections:[]});
const result=(inner=sample(),finishReason='STOP')=>Response.json({
  candidates:[{content:{parts:[{text:JSON.stringify(inner)}]},finishReason}],
  usageMetadata:{promptTokenCount:60,totalTokenCount:110}
});
async function fixture({vars={},identity,provider=result}={}) {
  const db=new DatabaseSync(':memory:'), budget=sqliteBudget(db);
  const env={ALLOWED_ORIGINS:origin,BUDGET:{getByName:()=>budget},TICKET_SECRET:crypto.randomUUID(),
    QUOTA_SECRET:crypto.randomUUID(),GEMINI_MODEL:'gemini-simulated',GEMINI_API_KEY:crypto.randomUUID(),
    AI_ENABLED:'true',UNBILLED_TEST_PROJECT:'true',ELIGIBILITY_CONFIRMED:'true',FIREBASE_PROJECT_ID:'mandarin-uji',
    GUEST_DAILY:'10',USER_DAILY:'50',GLOBAL_DAILY:'100',INPUT_DAILY:'1000000',OUTPUT_DAILY:'1000000',...vars};
  const calls=[];
  const gateway=createGateway({identity,request:async(url,req)=>{
    assert.equal(url,'https://generativelanguage.googleapis.com/v1beta/models/gemini-simulated:generateContent');
    assert.equal(req.headers['x-goog-api-key'],env.GEMINI_API_KEY);
    calls.push(JSON.parse(req.body));return provider();
  }});
  const run=async(path,payload,header={})=>gateway(new Request('http://127.0.0.1:8787/v1/'+path,{
    method:payload===undefined?'GET':'POST',headers:{origin,'content-type':'application/json',...header},
    body:payload===undefined?undefined:typeof payload==='string'?payload:JSON.stringify(payload)
  }),env);
  const {ticket}=await (await run('guest-session',{})).json();
  const guest={'x-guest-ticket':ticket};
  return {run,guest,env,calls,db,budget,analyze:(p,h=guest)=>run('analyze',p,h)};
}
test('CORS, request limits, invalid JSON and guest isolation',async()=>{
  const {analyze,guest,run,calls}=await fixture();
  assert.equal((await run('quota',undefined,{...guest,origin:'https://example.org'})).status,403);
  assert.equal((await run('admin',undefined,guest)).status,404);
  for(const bad of [{},{...guest,authorization:'Bearer bad'},{...guest,'cf-connecting-ip':'203.0.113.1'},
    {'x-guest-ticket':guest['x-guest-ticket']+'.'}])assert.equal((await analyze(body(),bad)).status,401);
  for(const [input,status]of [['{bad',400],['x'.repeat(32769),413],[body(' '),400],[body('a',{role:'admin'}),400],
      [body('x',{allowExternalAI:'true'}),400],[body('\ud800'),400],[body('x',{context:'x',allowExternalAI:false}),400],
      [body('好'.repeat(1500),{context:'x'}),413],[body('😀'.repeat(1501)),413],
      ...[1499,1500].map(n=>[body('😀'.repeat(n),{allowExternalAI:false}),422])]){
    assert.equal((await analyze(input)).status,status);
  }
  assert.equal((await analyze(body(),{...guest,'content-type':'text/plain'})).status,415);
  assert.equal(calls.length,0);
});
test('local exact lookup and reverse lookup never call Gemini, activation requires all gates',async()=>{
  const {analyze,env,calls,guest,run}=await fixture();
  const args={mode:'word',checkGrammar:false};
  const d=await (await analyze(body('粉丝',args))).json();
  assert.equal(d.translation,'soun atau penggemar');assert.equal(d.aiUnits,0);
  assert.equal(d.tokens[0].hskLevel,null);assert.equal(d.tokens[0].examples.length,2);
  assert.equal(dictionary(body('apel',{...args,direction:'id-zh'})).translation,'苹果');
  for(const key of ['AI_ENABLED','ELIGIBILITY_CONFIRMED','UNBILLED_TEST_PROJECT','GEMINI_MODEL','GLOBAL_DAILY','INPUT_DAILY','OUTPUT_DAILY','GEMINI_API_KEY']){
    const old=env[key];env[key]='';
    assert.equal((await analyze(body())).status,503);
    assert.equal((await (await run('quota',undefined,guest)).json()).available,false);
    env[key]=old;
  }
  assert.equal(calls.length,0);
});
test('concurrent last unit, duplicate, persistence, no text or hashes of text saved',async()=>{
  const {analyze,guest,run,db,calls}=await fixture({vars:{GUEST_DAILY:1}});
  const p=body('我爱你。',{context:'teks-rahasia-uji'});
  const a=await Promise.all([analyze(p),analyze(p)]);
  assert.deepEqual(a.map(r=>r.status).sort(),[200,409]);
  const ok=a.find(r=>r.status===200);assert.match(ok.headers.get('cache-control'),/no-store/);
  const payload=await ok.json();
  assert.equal(payload.translation,'Aku cinta kamu.');assert.equal(payload.verificationStatus,'ai_suggestion');
  assert.equal(payload.tokens.map(t=>t.text).join(''),p.sourceText);
  assert.equal(payload.tokens.at(-1).kind,'punctuation');
  for(const t of payload.tokens)assert.equal([...p.sourceText].slice(t.start,t.end).join(''),t.text);
  const newTicket=await (await run('guest-session',{})).json();
  assert.equal((await analyze(body(),{'x-guest-ticket':newTicket.ticket})).status,429);
  assert.equal((await (await run('quota',undefined,guest)).json()).remaining,0);
  const {subject,request}=db.prepare('SELECT * FROM calls').get();
  assert.equal(sqliteBudget(db).settle(request,1,1),false);
  assert.equal(sqliteBudget(db).quota(subject,{personal:1,calls:100,input:100000,output:100000}).remaining,0);
  assert.deepEqual({...db.prepare('SELECT * FROM aggregate').get()},{k:1,calls:1,input:60,output:50,hits:0});
  assert.equal(calls.length,1);
  for(const table of ['calls','aggregate','bursts']){
    assert.doesNotMatch(JSON.stringify(db.prepare('SELECT * FROM '+table).all()),/teks-rahasia-uji|我爱你|Aku cinta|127\.0\.0\.1/);
  }
});
test('global quota, separate users, synchronized burst limit and storage outage',async()=>{
  const {analyze,calls,env}=await fixture({vars:{GLOBAL_DAILY:1}});
  const statuses=await Promise.all(Array.from({length:12},()=>analyze(body()).then(r=>r.status)));
  assert.equal(statuses.filter(s=>s===200).length,1);assert.equal(statuses.filter(s=>s===429).length,11);
  env.BUDGET=null;assert.equal((await analyze(body())).status,503);assert.equal(calls.length,1);
  const s=sqliteBudget();
  for(let i=0;i<60;i++)assert.equal(s.burst('net',10),true);
  assert.equal(s.burst('net',10),false);assert.equal(s.burst('net',11),true);
  const caps={personal:1,calls:3,input:100,output:100};
  assert.equal(s.quota('a',caps,'x',20,20).remaining,0);
  assert.equal(s.quota('b',caps,'y',20,20).remaining,0);
  assert.equal(s.quota('c',caps,'z',61,40).blocked,true);
  assert.equal(s.quota('c',caps,'zz',10,61).blocked,true);
  assert.equal(sqliteBudget().quota('a',caps).remaining,1);
});
test('malformed or truncated responses, timeout and unavailable provider never leak request or provider errors',async()=>{
  for(const [provider,status]of [[()=>result(sample(),'MAX_TOKENS'),502],[()=>result({}),502],
    [()=>new Response('sensitive',{status:429}),503],[()=>{throw new DOMException('sensitive','TimeoutError');},504]]){
    const {analyze,calls}=await fixture({provider});
    const r=await analyze(body('sensitive'));assert.equal(r.status,status);assert.doesNotMatch(await r.text(),/sensitive/);
    assert.equal(calls.length,1);
  }
});
test('token completeness, grammar source ranges, overlapping corrections and untrusted claims',()=>{
  const inner=sample();
  inner.grammar.push({line:0,pattern:'A 爱 B',explanation:'Kasih sayang',examples:[['我爱你。','Wǒ ài nǐ.','Aku sayang kamu.'],['他爱她。','Tā ài tā.','Dia menyayanginya.']]});
  inner.corrections.push({rule:0,at:1,original:'爱',replacement:'喜欢',type:'word_choice',severity:'suggestion',reason:'Nuansa yang lebih ringan.'});
  assert.equal(assemble(body(),inner,'sim').corrections[0].end,2);
  for(const mutate of [a=>a.lines[0].words.pop(),a=>a.lines[0].words.reverse(),a=>a.lines[0].words[0].hskVersion='2.0',
      a=>a.corrections[0].at=0,a=>a.corrections.push(a.corrections[0]),a=>a.lines[0].source+=' ',a=>a.corrections[0].rule=1]){
    const bad=structuredClone(inner);mutate(bad);assert.throws(()=>assemble(body(),bad,'sim'));
  }
  const translated=sample();translated.lines[0].source='Aku cinta kamu.';translated.lines[0].target='我爱你。';
  const rev=assemble(body('Aku cinta kamu.',{direction:'id-zh'}),translated,'sim');
  assert.equal(rev.targetTokens.map(t=>t.text).join(''),'我爱你。');
});
test('Firebase RS256, fixed cert endpoint, invalid signature/project/time/provider, login and no admin escalation',async()=>{
  const {publicKey,privateKey}=await generateKeyPair('RS256');
  const project='mandarin-uji',now=Math.floor(Date.now()/1000);
  const issuer='https://securetoken.google.com/'+project;
  const make=(fields={},kid='a',key=privateKey)=>new SignJWT({
    iss:issuer,iat:now,exp:now+3600,auth_time:now-5,sub:'alice',aud:project,firebase:{sign_in_provider:'google.com'},...fields
  }).setProtectedHeader({alg:'RS256',kid}).sign(key);
  let fetches=0;
  const verify=firebaseVerifier(async url=>{
    assert.equal(url,'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com');
    fetches++;return Response.json({a:'public-cert-fixture'},{headers:{'cache-control':'max-age=3600'}});
  },async()=>publicKey);
  const good=await make();
  assert.equal(await verify(good,project),'alice');
  for(const fields of [{exp:now-1},{iat:now+3600},{auth_time:now+3600},{sub:''},{aud:'other'},{iss:'evil'},
      {firebase:{sign_in_provider:'password'}},{auth_time:null},{user_id:'bob'}])await assert.rejects(verify(await make(fields),project));
  await assert.rejects(verify(await make({},'unknown'),project));
  await assert.rejects(verify(await make({},'a',(await generateKeyPair('RS256')).privateKey),project));
  assert.equal(fetches,1);
  const {run}=await fixture({identity:identities(verify)});
  const headers={authorization:'Bearer '+good};
  assert.equal((await (await run('quota',undefined,headers)).json()).limit,50);
  assert.equal((await run('admin/metrics',undefined,headers)).status,404);
  assert.equal((await run('quota',undefined,{authorization:'Bearer invalid'})).status,401);
});
test('UTC rollover and key rotation in a simulated project',async t=>{
  const first=await generateKeyPair('RS256'),second=await generateKeyPair('RS256');
  const clock=Date.UTC(2026,11,25,23,59,48),project='mandarin-test';
  t.mock.timers.enable({apis:['Date'],now:clock});
  let active='first',reads=0;
  const verify=firebaseVerifier(async()=>{
   reads++;return Response.json({[active]:active},{headers:{'cache-control':'max-age=3600'}});
  },async name=>name==='first'?first.publicKey:second.publicKey);
  const now=Math.floor(clock/1000);
  const issue=(key,kid)=>new SignJWT({iss:'https://securetoken.google.com/'+project,iat:now,exp:now+600,
    auth_time:now,sub:'uji',aud:project,firebase:{sign_in_provider:'google.com'}}).setProtectedHeader({kid,alg:'RS256'}).sign(key);
  const token=await issue(first.privateKey,'first');
  const token2=await issue(second.privateKey,'next');
  assert.equal(await verify(token,project),'uji');
  const {run,guest,env}=await fixture();
  const days=new Map();
  env.BUDGET.getByName=day=>{if(!days.has(day))days.set(day,sqliteBudget());return days.get(day)};
  assert.equal((await run('analyze',body(),guest)).status,200);
  assert.equal((await (await run('quota',undefined,guest)).json()).remaining,9);
  active='next';
  t.mock.timers.tick(15000);
  assert.equal(await verify(token2,project),'uji');
  assert.equal(reads,2);
  await assert.rejects(verify(token,project));
  assert.equal((await run('quota',undefined,guest)).status,401);
  const guest2=await (await run('guest-session',{})).json();
  assert.equal((await (await run('quota',undefined,{'x-guest-ticket':guest2.ticket})).json()).remaining,10);
  assert.equal(days.size,2);
});
