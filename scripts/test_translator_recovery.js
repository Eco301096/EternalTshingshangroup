'use strict';
const assert=require('node:assert/strict');
global.window=global;
require('../assets/js/search');
require('../data/vocabulary-data');
require('../data/vocabulary-usage-complete');
require('../assets/js/translator-grammar');
require('../assets/js/translator-engine');
require('../assets/js/translator-analysis');
const chars=require('../data/characters.json');
const index=VocabIndex.build(TSINGSHAN_VOCAB_DATA.vocabulary,require('../data/advanced.json'),chars);
index.hydrate(TSINGSHAN_VOCAB_USAGE);
const api=TranslationAnalysis,core=api.create(index,chars);
const story='我在银行工作。'+'我拿着一本书，'.repeat(240)+'走出了大门。'+'我爱你。';
const a=core.analyze(story,{mode:'paragraph'});
const blocks=core.plan(a);
assert.ok(blocks.length>5);
const joined=blocks=>blocks.flatMap(x=>x.parts.map(p=>p.text)).join('');
assert.equal(joined(blocks),a.rows[1].source);
assert.equal(blocks[0].context,'我在银行工作。');
for(const b of blocks)assert.ok(b.length+[...b.context].length<=1500&&b.parts.length<=12);
assert.throws(()=>core.accept(a,blocks[0],['未翻译'],'mac'));
assert.throws(()=>core.accept(a,blocks[0],[],'mac'));
assert.equal(joined(core.plan(a)),a.rows[1].source);
core.accept(a,blocks[0],['Bagian pertama.'],'mac');
assert.equal(a.complete,false);
assert.equal(a.translation,null);
const retry=core.plan(a);
assert.equal(joined([blocks[0],...retry]),a.rows[1].source);
for(const [i,b] of retry.entries())core.accept(a,b,['Sambungan '+i+'.'],'mac');
assert.equal(a.complete,true);
assert.equal(a.rows.map(x=>x.source).join(''),story);
assert.equal(a.rows[1].segments,a.rows[1].source);
assert.equal(a.translation.match(/Bagian pertama/g).length,1);
assert.equal(a.translation.match(/Sambungan/g).length,retry.length);
assert.equal(core.plan(a).length,0);
assert.throws(()=>core.accept(a,blocks[0],['Bagian pertama.'],'mac'));
const id=core.analyze('  Rina pergi ke pasar pagi ini.  \r\nSaya penggemar beratnya. ',{direction:'id-zh',mode:'paragraph'});
assert.equal(core.plan(id).length,1);
core.accept(id,core.plan(id)[0],['丽娜今天早上去市场。'],'mac');
assert.ok(id.complete);
assert.equal(id.tokens.map(t=>t.text).join(''),id.translation);
for(const t of id.tokens)assert.equal([...id.translation].slice(t.start,t.end).join(''),t.text);
const request={sourceText:'你好',requestId:'synthetic',direction:'zh-id',mode:'sentence'};
const reply={...request,version:1,translation:'Halo',grammar:[],corrections:[],tokens:[{text:'你好',start:0,end:2}],targetTokens:[],
 sentences:[{text:'你好',start:0,end:2,targetStart:0,targetEnd:4,translation:'Halo'}]};
assert.ok(api.checkResponse(request,reply));
for(const change of [{sentences:[]},{grammar:{}},{requestId:''},{translation:'Hai'},{sourceText:'您好'},{tokens:[{text:'你',start:0,end:1}]}]){
 assert.throws(()=>api.checkResponse(request,{...reply,...change}));
}
(async()=>{
 let requests=0;
 global.TSINGSHAN_PREVIEW={loopback:true,api:'http://127.0.0.1:8787',external:false};
 global.fetch=async(url,opts)=>{
  requests++;
  assert.equal(opts.cache,'no-store');
  assert.equal(opts.credentials,'omit');
  assert.equal(opts.referrerPolicy,'no-referrer');
  if(opts.signal.aborted)throw opts.signal.reason;
  if(url.endsWith('guest-session'))return Response.json({ticket:'test-only',expiresAt:new Date(Date.now()+600000).toISOString()});
  if(url.endsWith('quota'))return Response.json({available:false,remaining:0});
  throw Error('No provider calls expected');
 };
 const g=api.gateway();
 assert.equal((await g.quota()).available,false);
 assert.equal((await g.quota()).remaining,0);
 assert.equal(requests,3);
 await assert.rejects(g.send(a,blocks[0],new AbortController().signal));
 assert.equal(requests,3);
 global.TsingshanAuth={current:()=>({uid:'demo',getIdToken:()=>assert.fail()})};
 await assert.rejects(g.quota());
 assert.equal(requests,3);
 const cancel=new AbortController();cancel.abort();
 await assert.rejects(api.fetchJSON('/local-ai/translate',{}, {signal:cancel.signal}),e=>e.name==='AbortError');
 console.log('OK · cerita terputus dan dilanjutkan, urutan, privasi, kuota nonaktif, pembatalan dan respons rusak · '+core.count+' kunci lokal');
})().catch(e=>{console.error(e);process.exitCode=1});
const verify=TranslatorGrammar.confirmSuggestion;
for(const [src,original,replacement,expected] of [
 ['我穿帽子。','穿','戴','我戴帽子。'],['她戴衣服。','戴','穿','她穿衣服。'],
 ['他每天做公共汽车上班。','做公共汽车','乘公共汽车','他每天乘公共汽车上班。'],
 ['我在喝药片。','喝','吃','我在吃药片。'],['他会打钢琴。','打','弹','他会弹钢琴。']
]){
 const result=verify(src,{original,replacement,reason:'untrusted'});
 assert.ok(result && result.rule.examples.length>=2);
 assert.equal(result.correction.severity,'suggestion');
 assert.notEqual(result.correction.reason,'untrusted');
 assert.equal(TranslatorGrammar.apply(src,[result.correction]),expected);
}
assert.equal(verify('我喜欢喝茶。',{original:'喝',replacement:'吃'}),null);
assert.equal(verify('我穿衣服。',{original:'穿',replacement:'戴'}),null);
assert.equal(verify('我戴帽子。',{original:'戴',replacement:'穿'}),null);
assert.equal(verify('我昨天去学校了。',{original:'昨天',replacement:'明天'}),null);
