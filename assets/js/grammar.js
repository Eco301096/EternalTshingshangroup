(function(){
'use strict';
if(window.GrammarApp)return;
const BASE_DATA=window.TSINGSHAN_GRAMMAR_DATA;
const PDF_DATA=window.TSINGSHAN_GRAMMAR_PDF_DATA;
const AUDIT=window.TSINGSHAN_GRAMMAR_AUDIT||{};
const DATA=BASE_DATA?{...BASE_DATA,patterns:[...(BASE_DATA.patterns||[]),...(PDF_DATA?.patterns||[]),...(AUDIT.patterns||[])].map(p=>({...p,examples:(AUDIT.examples?.[p.id]||p.examples||[]).map(e=>AUDIT.notes?.[e.hanzi]?{...e,explanation:AUDIT.notes[e.hanzi]}:e)})),sources:{...(BASE_DATA.sources||{}),...(PDF_DATA?.sources||{})}}:null;
if(!DATA||!Array.isArray(DATA.patterns))throw new Error('Data grammar tidak tersedia.');
const KEY='tsingshan_grammar_v1';
const $=(s,r=document)=>r.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let initialized=false,state={level:'all',status:'all',query:'',selected:DATA.patterns[0]?.id||'',progress:{}};
function load(){try{state.progress=JSON.parse(window.TsingshanStorage.getLocal(KEY)||'{}')||{}}catch{state.progress={}}}
function save(){try{window.TsingshanStorage.setLocal(KEY,JSON.stringify(state.progress));window.TsingshanStorage?.backupKey?.(KEY)}catch{}}
function filtered(){const q=state.query.trim().toLocaleLowerCase('id-ID');return DATA.patterns.filter(x=>{
 if(state.level!=='all'&&x.level!==state.level)return false;
 const mastered=!!state.progress[x.id]?.mastered;
 if(state.status==='mastered'&&!mastered)return false;if(state.status==='new'&&mastered)return false;
 if(!q)return true;return [x.title,x.pattern,x.usage,x.tip,...x.examples.flatMap(e=>[e.hanzi,e.pinyin,e.indonesia])].join(' ').toLocaleLowerCase('id-ID').includes(q);
})}
function renderList(){const list=$('#grammarList'),items=filtered();if(!items.some(x=>x.id===state.selected))state.selected=items[0]?.id||'';
 const mastered=DATA.patterns.filter(x=>state.progress[x.id]?.mastered).length;
 $('#grammarSummary').textContent=`${items.length} pola tampil · ${mastered}/${DATA.patterns.length} sudah dipahami`;
 if(!items.length){list.innerHTML='<div class="empty">Tidak ada pola yang cocok dengan filter.</div>';renderDetail();return}
 list.innerHTML=items.map(x=>`<button class="grammar-item ${x.id===state.selected?'current':''} ${state.progress[x.id]?.mastered?'mastered':''}" data-grammar-id="${esc(x.id)}" type="button"><span class="grammar-level">${esc(x.level)}</span><strong>${esc(x.title)}</strong><code>${esc(x.pattern)}</code></button>`).join('');
 list.querySelectorAll('[data-grammar-id]').forEach(b=>b.addEventListener('click',()=>{state.selected=b.dataset.grammarId;renderList();renderDetail()}));renderDetail();
}
function renderDetail(){const box=$('#grammarDetail'),x=DATA.patterns.find(p=>p.id===state.selected);if(!x){box.innerHTML='<div class="empty">Pilih satu pola grammar.</div>';return}
 const done=!!state.progress[x.id]?.mastered;
 box.innerHTML=`<div class="grammar-detail-head"><div><span class="badge green">${esc(x.level)}</span><h2>${esc(x.title)}</h2></div><button class="btn ${done?'btn-secondary':'btn'}" id="grammarMasterBtn" type="button">${done?'✓ Sudah Dipahami':'Tandai Sudah Paham'}</button></div>
 <div class="grammar-pattern"><span>结构 · Pola</span><code>${esc(x.pattern)}</code></div>
 <section class="grammar-explain"><h3>用法 · Penggunaan</h3><p>${esc(x.usage)}</p><div class="grammar-tip"><strong>注意 · Catatan:</strong> ${esc(x.tip)}</div></section>
 <section><h3>例句 · Contoh Kalimat</h3><div class="grammar-examples">${x.examples.map((e,i)=>`<article class="grammar-example"><div class="grammar-example-actions"><span>例 ${i+1}</span><button class="btn btn-outline btn-small" data-speak="${i}" type="button">🔊 Dengarkan</button></div><strong>${esc(e.hanzi)}</strong><em>${esc(e.pinyin)}</em><p>${esc(e.indonesia)}</p><p class="grammar-example-explanation">${e.explanation?`<b>Mengapa:</b> ${esc(e.explanation)}`:'Penjelasan khusus untuk contoh ini belum tersedia.'}</p></article>`).join('')}</div></section>
 <section class="grammar-sources-inline"><h3>参考 · Rujukan</h3><p>Asal kalimat per contoh belum seluruhnya diverifikasi.</p><div>${x.sources.map(k=>{const s=DATA.sources[k];return s?`<span>${esc(s.name)}</span>`:''}).join(' · ')}</div></section>`;
 $('#grammarMasterBtn')?.addEventListener('click',()=>{state.progress[x.id]={mastered:!done,updatedAt:new Date().toISOString()};save();renderList()});
 box.querySelectorAll('[data-speak]').forEach(b=>b.addEventListener('click',()=>{const e=x.examples[Number(b.dataset.speak)];window.MandarinTeacher?.teacher?.(e?.hanzi||'')}));
}
function renderSources(){const el=$('#grammarSourceCards');if(!el)return;el.innerHTML=Object.values(DATA.sources).map(s=>`<article class="grammar-source-card"><strong>${esc(s.name)}</strong><p>${esc(s.note)}</p></article>`).join('')}
function init(){if(initialized)return;initialized=true;load();$('#grammarLevel')?.addEventListener('change',e=>{state.level=e.target.value;renderList()});$('#grammarStatus')?.addEventListener('change',e=>{state.status=e.target.value;renderList()});$('#grammarSearch')?.addEventListener('input',e=>{state.query=e.target.value;renderList()});renderSources();renderList()}
window.GrammarApp={init,render:renderList};
})();
