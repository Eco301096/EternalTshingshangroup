'use strict';
const assert = require('node:assert/strict');
const {check,apply,pairs} = require('../assets/js/translator-grammar');
const changes = [
  ['我吃饭让后洗澡。','我吃饭，然后洗澡。','spelling'],
  ['我吃飯讓後洗澡。','我吃飯，然後洗澡。','spelling'],
  ['我先吃饭，让后去上班。','我先吃饭，然后去上班。','spelling'],
  ['我不有钱。','我没有钱。','grammar'],
  ['我不有錢。','我沒有錢。','grammar'],
  ['我有二个书。','我有两本书。','word_choice'],
  ['我昨天没去了学校。','我昨天没去学校。','grammar'],
  ['他比我很高。','他比我高。','grammar'],
  ['我去学校明天。','我明天去学校。','word_order'],
  ['我吃饭在家。','我在家吃饭。','word_order'],
  ['我有一个书。','我有一本书。','word_choice'],
  ['我買了一個車票。','我買了一張車票。','word_choice'],
  ['她认真的听。','她认真地听。','grammar'],
  ['他跑的很快。','他跑得很快。','grammar'],
  ['这是我得书。','这是我的书。','grammar'],
  ['他正再吃饭。','他正在吃饭。','spelling'],
  ['请在说一遍。','请再说一遍。','word_choice'],
  ['你是不是学生吗？','你是不是学生？','grammar'],
  ['你有空妈？','你有空吗？','spelling'],
  ['我做高铁去上海。','我坐高铁去上海。','word_choice'],
  ['我想见面他。','我想见他。','grammar'],
  ['很高兴认是你。','很高兴认识你。','spelling'],
  ['我喜换吃苹果。','我喜欢吃苹果。','spelling'],
  ['明天在见！','明天再见！','spelling']
];
const annotations = new Set();
function checkRanges(text,side='source'){
  const r=check(text,side);
  const chars=Array.from(text);
  for(const g of r.grammar){
    assert.ok(g.start>=0 && g.end<=chars.length && g.end>g.start);
    assert.equal(g.side,side);
    assert.ok(g.pattern && g.explanation && g.examples.length>=2);
    assert.equal(new Set(g.examples.map(x=>x.zh)).size,g.examples.length);
    for(const x of g.examples){
      assert.match(x.zh,/\p{Script=Han}/u);
      assert.match(x.pinyin,/[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/i);
      assert.match(x.idText,/[a-z]/i);
    }
    annotations.add(g.pattern);
  }
  assert.equal(new Set(r.grammar.map(g=>g.id)).size,r.grammar.length);
  let previous=0;
  for(const c of r.corrections){
    assert.equal(c.side,side);
    assert.ok(c.start>=previous && c.end>=c.start && c.end<=chars.length);
    assert.equal(chars.slice(c.start,c.end).join(''),c.original);
    assert.notEqual(c.replacement,c.original);
    assert.ok(c.reason && ['error','suggestion'].includes(c.severity));
    assert.ok(r.grammar.some(g=>g.id===c.grammarId&&g.start<=c.start&&g.end>=c.end));
    previous=c.end;
  }
  assert.equal(apply(text,r.corrections.slice().reverse()),r.preview);
  return r;
}
for(const [source,expected,type] of changes){
  for(const side of ['source','target']){
    const r=checkRanges(source,side);
    assert.equal(r.preview,expected,source);
    assert.ok(r.corrections.some(c=>c.type===type));
    assert.equal(check(r.preview).corrections.length,0);
  }
}
const example=check('我吃饭让后洗澡。');
assert.deepEqual(example.corrections.map(c=>[c.start,c.end,c.severity]),[[3,3,'suggestion'],[3,5,'error']]);
assert.equal(apply('我吃饭让后洗澡。',example.corrections.filter(c=>c.severity==='error')),'我吃饭然后洗澡。');
const prefix='𠀀🌏a\u0301\r\n';
const long=prefix+changes.map(c=>c[0]).join('\r\n');
const multi=checkRanges(long);
assert.equal(multi.corrections[0].start,Array.from(prefix).length+3);
assert.equal(multi.preview,prefix+changes.map(c=>c[1]).join('\r\n'));
assert.throws(()=>apply('我爱学习。',example.corrections),RangeError);
assert.throws(()=>apply('我吃饭让后洗澡。',[...example.corrections,...example.corrections]),RangeError);
assert.throws(()=>check({},'source'),TypeError);
assert.throws(()=>check('\ud800'),TypeError);
assert.throws(()=>check('错误','unsafe'),TypeError);
for(const text of ['','我昨天去学校了。','昨天我去学校了。','请让后面的人先走。','我让后勤部来处理。','我吃饭然后洗澡。','你知道他是不是学生吗？','她今天买了一个书包。','那是一个书店。','我在银行工作。','你喜欢听音乐吗？','我的朋友已经不去学校了。','Ada air di lantai.','<b>下午好</b>','我再看一遍。']){
  assert.equal(checkRanges(text).preview,text);
}
assert.ok(pairs.length>=200);
assert.equal(new Map(pairs).size,pairs.length);
for(const [zh,idText] of pairs){
  assert.ok(zh.trim() && idText.trim());
  assert.equal(checkRanges(zh).corrections.length,0,zh);
}
for(const text of ['Saya penggemar beratnya.','Di mana stasiun kereta cepat?','Rendam soun sampai lunak.']){
  assert.ok(pairs.some(p=>p[1]===text));
}
assert.ok(annotations.size>=30);
global.window=global;
require('../data/vocabulary-usage-complete.js');
const db=require('../data/advanced.json');
const examples=[...Object.values(TSINGSHAN_VOCAB_USAGE).flatMap(x=>[...x.uses,...x.related]),...db.advanced.flatMap(x=>[x.example,...x.related??[]]),...db.additional.flatMap(x=>[...x.uses,...x.related])];
const flagged=examples.filter(ex=>check(ex.hanzi).corrections.length).map(ex=>ex.hanzi);
assert.deepEqual(flagged,[]);
console.log('PASS grammar:',changes.length,'correction cases,',annotations.size,'patterns,',pairs.length,'bilingual pairs,',examples.length,'local example records unchanged.');
