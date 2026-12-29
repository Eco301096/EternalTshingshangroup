'use strict';
/* Isolated rendering and navigation tests. The browser smoke test covers layout. */
const assert=require('node:assert/strict');
class Node {
  constructor(tag){
    this.tag=tag;this.value="";this.children=[];this.attrs={};this.dataset={};this.style={setProperty(k,v){this[k]=v}};this.events={};this.clientWidth=365;this.offsetLeft=0;this.offsetWidth=58;
  }
  append(...children){
    for(const child of children){
      if(child instanceof Node){child.remove();child.parent=this}
      this.children.push(child);
    }
  }
  replaceChildren(...kids){this.children=[];this.append(...kids)}
  remove(){if(this.parent)this.parent.children=this.parent.children.filter(c=>c!==this);this.parent=null}
  setAttribute(k,v){this.attrs[k]=String(v)}
  addEventListener(k,fn){this.events[k]=fn}
  get textContent(){return this.children.map(c=>c instanceof Node?c.textContent:String(c)).join(' ')}
  set textContent(v){this.replaceChildren(v)}
  get lastChild(){return this.children.at(-1)}
  get childElementCount(){return this.children.filter(c=>c instanceof Node).length}
  getBoundingClientRect(){return {width:365,height:420,top:124}}
  get all(){return [this,...this.children.flatMap(c=>c instanceof Node?c.all:[])]}
  contains(node){return this.all.includes(node)}
  focus(){}
  scrollIntoView(){}
  showModal(){this.open=true}
  close(){this.open=false;this.events.close()}
  press(){this.events.click({})}
}
global.document={createElement:tag=>new Node(tag),createElementNS:(_,tag)=>new Node(tag)};
const make=(hanzi,pinyin='cǐ',indonesia='contoh')=>({id:hanzi,hanzi,pinyin,indonesia,level:'HSK5',traditional:hanzi,uses:[],related:[]});
const center=make('能力','nénglì','kemampuan');
center.uses.push({jenis:'Kata benda',makna:'kemampuan',hanzi:'我有能力。',pinyin:'Wǒ yǒu nénglì.',indonesia:'Saya mampu.'});
const targets=['技能','本事','本领','本能','才华','才智','潜能','才干','实力','才能','抗压能力'];
const words=[center,make('与','yǔ','dan'),...targets.map(k=>make(k))];
center.related=targets.map((kata,i)=>({jenis:i===10?'Kolokasi':i<3?'Sinonim':'Kata terkait',kata,catatan:'Catatan '+i}));
let chinese=false,opened,practice,stored;
global.window={innerHeight:740,MD:{
  chars:{能:{strokes:10,traditional:'能',pinyin:'néng',parts:'⿰⿱厶月⿱匕匕',radical:'月'}},
  words:()=>words,find:k=>words.find(w=>w.hanzi===k),open:w=>{opened=w},
  t:(id,zh)=>chinese?zh:id,back(){},go(){},copy(){},speak(){},practice:p=>{practice=p},
  direction:()=>chinese?'id-zh':'zh-id'
},Personal:{save:(w,k)=>{stored=[w,k]}}};
require('../assets/js/detail.js');
const host=new Node('main'),detail=window.Detail;
const get=(name,tag='button')=>{
  const node=host.all.find(n=>n.tag===tag&&(n.textContent===name||n.attrs['aria-label']===name));
  assert(node,'Missing control '+name);return node;
};
const graphLabels=()=>host.all.filter(n=>n.attrs.role==='button'&&n.tag==='g');
detail.render(host,center);
assert.match(host.textContent,/Saya mampu/);
get('＋ Catatan').press();assert.equal(stored[1],'note');
get('Pelajari kata ini').press();assert.equal(practice.words[0],center);
get('Hanzi').press();assert.match(host.textContent,/Kiri dan kanan/);
get('Tata bahasa').press();assert.match(host.textContent,/他有能力解决这个问题/);
get('Analisis kata').press();
assert.equal(graphLabels().length,7);
const first=graphLabels().slice(1).map(n=>n.textContent);
get('Berikutnya').press();
assert(graphLabels().slice(1).every(n=>!first.includes(n.textContent)));
get('Sebelumnya').press();
get('Pohon').press();get('Pinyin').press();
assert(!graphLabels()[0].textContent.includes(center.pinyin));
graphLabels()[1].press();get('Jadikan pusat').press();
get('Kembali ke pusat sebelumnya').press();assert.match(graphLabels()[0].textContent,/能力/);
get('Perbesar').press();get('Atur ulang').press();
get('Layar penuh').press();get('Tutup').press();
graphLabels()[1].press();get('Buka detail').press();assert.equal(opened.hanzi,targets[0]);
get('Perbandingan kata').press();assert.match(host.textContent,/焊接技能/);
for(const pair of ['和 与','能力 技能','了解 理解','适合 合适','发现 发明','认为 以为','必须 必需','还是 或者','对 对于','通过 经过']){
  const [a,b]=pair.split(' ');
  assert.equal(detail.comparisonData(b,a)[0],a);
  get(a+' / '+b).press();assert.match(host.textContent,/Persamaan/);
}
detail.render(host,words[1],'grammar');assert.match(host.textContent,/苹果与香蕉都很甜/);
chinese=true;detail.render(host,center,'grammar');
assert.match(host.textContent,/印尼语词根与词缀/);
const ref=require('../data/advanced.json').advanced[5261];
const exampleWord={...make(ref.hanzi,'zhèngdāng, zhèngdàng','tepat ketika, sah'),sources:[ref],levels:['HSK6','HSK7-9']};
for(const tab of ['word','examples']){
  detail.render(host,exampleWord,tab);
  assert.match(host.textContent,/alasan yang sah/);
}
const sparse={id:'a',hanzi:'示例',pinyin:'shìlì',level:'HSK7-9',review:true};
for(const tab of ['word','hanzi','grammar','examples','collocations','graph','compare']){
  detail.render(host,sparse,tab);assert.match(host.textContent,/待核对|校对/);
}
console.log('PASS bilingual word detail, HSK labels, graph pages and recentering, study actions, 10 contrasts and missing-data states');

require('../assets/js/indonesia.js');
for(const useChinese of [false,true]){
  chinese=useChinese;let spoken;
  window.MD.speak=(s,lang)=>{spoken=[s,lang]};
  window.Indo.render(host);
  assert.match(host.textContent,/mengerjakan/);
  const tabs=host.all.filter(n=>n.className?.includes('dt-tab')&&n.tag==='button');
  assert.equal(tabs.length,9);
  for(let i=0;i<tabs.length;i++){
    tabs[i].press();
    assert.equal(tabs[i].attrs['aria-pressed'],'true');
    get(chinese?'听发音':'Dengarkan').press();assert.equal(spoken[1],'id-ID');
    if(i===8){assert.match(host.textContent,/laporan ini/);continue;}
    const answers=['mengerjakan','menulis','terbuka','dibaca / di','kedua','mengirimi','izin','menolak'];
    get(answers[i]).press();
    assert(host.textContent.includes(chinese?'正确':'Benar'));
  }
}
console.log('PASS Indonesian morphology, eight exercises, dialogues and ID audio dispatch in both menus.');

chinese=false;
const advancedRows=require('../data/advanced.json').advanced;
const peakRow=advancedRows.find(r=>r.hanzi==='旺季');
const peakWord={...peakRow,levels:['HSK7-9'],sources:[peakRow],uses:[{...peakRow.example,jenis:peakRow.pos,makna:peakRow.indonesia,sourceId:peakRow.id}]};
detail.render(host,peakWord,'word');
assert.match(host.textContent,/Contoh sinonim dan antonim/);
assert.match(host.textContent,/Menginap di hotel lebih murah saat musim sepi/);
detail.render(host,peakWord,'examples');
assert.ok(host.textContent.includes(peakRow.example.indonesia));
const sharedRow=advancedRows.find(r=>r.hanzi==='地道'&&r.pinyin==='dìdào');
detail.render(host,{...sharedRow,level:'HSK6',uses:[{...sharedRow.example,jenis:sharedRow.pos,makna:sharedRow.indonesia}],sources:[sharedRow]},'examples');
assert.equal(host.textContent.split(sharedRow.example.indonesia).length,2);
console.log('PASS contextual example display and cross-level duplicate filtering');

const radius=advancedRows.find(r=>r.hanzi==='半径');
const radiusWord={...radius,sources:[radius],uses:[{...radius.example,jenis:radius.pos,makna:radius.indonesia,sourceId:radius.id}]};
for(const tab of ['examples','collocations']){
 detail.render(host,radiusWord,tab);
 assert.equal(host.textContent.split(radius.example.indonesia).length,2);
 if(tab==='collocations')assert.match(host.textContent,/jari-jari lingkaran/);
}
console.log('PASS examples and phrases shown once per tab');
