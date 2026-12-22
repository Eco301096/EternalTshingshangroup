(function(){
'use strict';

if(window.RadicalApp)return;
const DATA=window.TSINGSHAN_RADICAL_DATA;
if(!DATA||!Array.isArray(DATA.kangxi)||!Array.isArray(DATA.essentials))throw new Error('Data radikal tidak tersedia.');

const KEY='tsingshan_radical_v1';
const $=(selector,root=document)=>root.querySelector(selector);
const esc=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const normalize=value=>String(value??'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('id-ID');
const essentialByKey=new Map(DATA.essentials.map(item=>[item.key,item]));
const lookupForEssential=item=>DATA.kangxi.find(row=>row.radical.split(' / ').some(part=>item.radical.includes(part.replace(/[()]/g,''))))||null;
let initialized=false;
let state={query:'',stroke:'all',status:'all',selected:DATA.essentials[0]?.key||'',progress:{},quiz:null};

function load(){
  try{state.progress=JSON.parse(window.TsingshanStorage.getLocal(KEY)||'{}')||{}}catch{state.progress={}}
}
function save(){
  try{window.TsingshanStorage.setLocal(KEY,JSON.stringify(state.progress));window.TsingshanStorage?.backupKey?.(KEY)}catch{}
}
function isMastered(item){return Boolean(state.progress[item.key]?.mastered)}
function filteredEssentials(){
  const query=normalize(state.query);
  return DATA.essentials.filter(item=>{
    if(state.status==='mastered'&&!isMastered(item))return false;
    if(state.status==='new'&&isMastered(item))return false;
    if(!query)return true;
    const haystack=[item.radical,item.pinyin,item.meaning,item.group,item.hint,...item.examples.flat()].join(' ');
    return normalize(haystack).includes(query);
  });
}
function filteredKangxi(){
  const query=normalize(state.query);
  return DATA.kangxi.filter(item=>{
    if(state.stroke!=='all'&&item.strokes!==Number(state.stroke))return false;
    if(!query)return true;
    return normalize([item.no,item.radical,item.pinyin,item.meaning].join(' ')).includes(query);
  });
}
function current(){return essentialByKey.get(state.selected)||filteredEssentials()[0]||DATA.essentials[0]}
function speak(text){
  if(!text)return;
  if(window.MandarinTeacher?.teacher){window.MandarinTeacher.teacher(text);return}
  window.speechSynthesis?.cancel();
  const utterance=new SpeechSynthesisUtterance(text);utterance.lang='zh-CN';utterance.rate=.7;window.speechSynthesis?.speak(utterance);
}
function renderSummary(){
  const shown=filteredKangxi().length;
  const mastered=DATA.essentials.filter(isMastered).length;
  $('#radicalSummary').textContent=`${shown}/214 radikal Kangxi tampil · ${mastered}/${DATA.essentials.length} radikal prioritas sudah dihafal`;
}
function renderList(){
  const list=$('#radicalList');
  const items=filteredEssentials();
  if(!items.some(item=>item.key===state.selected))state.selected=items[0]?.key||DATA.essentials[0]?.key||'';
  if(!items.length){list.innerHTML='<div class="empty">Tidak ada radikal prioritas yang cocok dengan filter.</div>';return}
  list.innerHTML=items.map(item=>`<button class="radical-item ${item.key===state.selected?'current':''} ${isMastered(item)?'mastered':''}" data-radical-key="${esc(item.key)}" type="button"><span class="radical-symbol">${esc(item.radical)}</span><span><strong>${esc(item.meaning)}</strong><small>${esc(item.pinyin)} · ${esc(item.group)}</small></span></button>`).join('');
  list.querySelectorAll('[data-radical-key]').forEach(button=>button.addEventListener('click',()=>{state.selected=button.dataset.radicalKey;renderList();renderDetail()}));
}
function renderDetail(){
  const item=current(),box=$('#radicalDetail');
  if(!item){box.innerHTML='<div class="empty">Pilih satu radikal untuk mulai belajar.</div>';return}
  const ref=lookupForEssential(item),done=isMastered(item);
  box.innerHTML=`<div class="radical-detail-head"><div><span class="badge green">${esc(item.group)}</span><h2>${esc(item.radical)}</h2><p class="radical-pinyin">${esc(item.pinyin)} · ${esc(item.meaning)}</p></div><button class="btn ${done?'btn-secondary':'btn'}" id="radicalMasterBtn" type="button">${done?'✓ Sudah Hafal':'Tandai Sudah Hafal'}</button></div>
  <div class="radical-memory-card"><span>记忆提示 · Petunjuk mengingat</span><p>${esc(item.hint)}</p></div>
  <section><div class="radical-section-title"><h3>例字 · Karakter contoh</h3><button class="btn btn-outline btn-small" id="radicalSpeakBtn" type="button">🔊 Dengarkan</button></div><div class="radical-examples">${item.examples.map(([hanzi,pinyin,meaning])=>`<article><strong>${esc(hanzi)}</strong><em>${esc(pinyin)}</em><span>${esc(meaning)}</span></article>`).join('')}</div></section>
  <section class="radical-note"><h3>学习方法 · Cara belajar</h3><ol><li>Amati bentuk radikalnya terlebih dahulu.</li><li>Hubungkan dengan bidang makna, bukan sebagai aturan mutlak.</li><li>Baca contoh karakter, lalu cari kembali radikal itu di kosakata baru.</li></ol></section>
  ${ref?`<p class="radical-reference">Daftar Kangxi: no. ${ref.no} · ${ref.strokes} goresan · ${esc(ref.radical)}</p>`:''}`;
  $('#radicalMasterBtn')?.addEventListener('click',()=>{state.progress[item.key]={mastered:!done,updatedAt:new Date().toISOString()};save();renderSummary();renderList();renderDetail()});
  $('#radicalSpeakBtn')?.addEventListener('click',()=>speak(item.radical.replace(/\s*\/\s*/g,' ')));
}
function renderReference(){
  const host=$('#kangxiGrid'),items=filteredKangxi();
  if(!items.length){host.innerHTML='<div class="empty">Tidak ada radikal Kangxi yang cocok dengan filter.</div>';return}
  host.innerHTML=items.map(item=>`<button class="kangxi-card" type="button" data-kangxi-no="${item.no}" aria-label="Radikal ${esc(item.radical)}, ${esc(item.pinyin)}"><span class="kangxi-number">${item.no} · ${item.strokes} goresan</span><strong>${esc(item.radical)}</strong><em>${esc(item.pinyin)}</em><span>${esc(item.meaning)}</span></button>`).join('');
  host.querySelectorAll('[data-kangxi-no]').forEach(button=>button.addEventListener('click',()=>{
    const row=DATA.kangxi.find(item=>item.no===Number(button.dataset.kangxiNo));
    const match=DATA.essentials.find(item=>row&&row.radical.split(' / ').some(part=>item.radical.includes(part)));
    if(match){state.selected=match.key;renderList();renderDetail();$('#radicalDetail')?.scrollIntoView({behavior:'smooth',block:'start'});return}
    const panel=$('#kangxiSelected');
    if(panel&&row)panel.innerHTML=`<strong>${esc(row.radical)}</strong><span>${esc(row.pinyin)} · ${esc(row.meaning)} · ${row.strokes} goresan</span>`;
  }));
}
function shuffled(values){return [...values].sort(()=>Math.random()-.5)}
function startQuiz(){
  const questions=shuffled(DATA.essentials).slice(0,10).map(item=>{
    const answers=shuffled([item.meaning,...shuffled(DATA.essentials.filter(other=>other.key!==item.key).map(other=>other.meaning)).slice(0,3)]);
    return {item,answers};
  });
  state.quiz={questions,index:0,score:0,answered:false};renderQuiz();
}
function renderQuiz(){
  const host=$('#radicalQuiz'),quiz=state.quiz;
  if(!quiz){host.innerHTML='<div class="radical-quiz-intro"><div><span class="eyebrow">10 SOAL · RADIKAL PRIORITAS</span><h3>Uji ingatan Anda</h3><p>Pilih makna yang paling tepat untuk setiap radikal. Latihan ini membantu membangun asosiasi bentuk dan makna.</p></div><button class="btn" id="startRadicalQuiz" type="button">开始 · Mulai Tes Cepat</button></div>';$('#startRadicalQuiz')?.addEventListener('click',startQuiz);return}
  const question=quiz.questions[quiz.index];
  if(!question){host.innerHTML=`<div class="radical-quiz-result"><span class="eyebrow">TES SELESAI</span><h3>${quiz.score}/10 benar</h3><p>${quiz.score>=8?'Bagus - lanjutkan dengan radikal lain di daftar 214.':'Ulangi lagi sambil melihat petunjuk dan contoh karakter.'}</p><button class="btn" id="restartRadicalQuiz" type="button">↻ Ulangi Tes</button></div>`;$('#restartRadicalQuiz')?.addEventListener('click',startQuiz);return}
  host.innerHTML=`<div class="radical-quiz-head"><span class="badge green">Soal ${quiz.index+1}/10</span><span class="badge gold">Benar ${quiz.score}</span></div><div class="progress-track"><span class="progress-fill" style="width:${quiz.index/10*100}%"></span></div><p class="radical-quiz-prompt">Apa arti utama radikal <strong>${esc(question.item.radical)}</strong>?</p><div class="options radical-quiz-options">${question.answers.map(answer=>`<button class="option" type="button" data-radical-answer="${esc(answer)}">${esc(answer)}</button>`).join('')}</div><div class="feedback" id="radicalQuizFeedback"></div><button class="btn hidden" id="radicalQuizNext" type="button">下一题 · Berikutnya</button>`;
  host.querySelectorAll('[data-radical-answer]').forEach(button=>button.addEventListener('click',()=>{
    if(quiz.answered)return;quiz.answered=true;
    const correct=button.dataset.radicalAnswer===question.item.meaning;
    if(correct)quiz.score++;
    host.querySelectorAll('[data-radical-answer]').forEach(choice=>{choice.disabled=true;choice.classList.toggle(choice.dataset.radicalAnswer===question.item.meaning?'correct':'wrong',choice.dataset.radicalAnswer===button.dataset.radicalAnswer||choice.dataset.radicalAnswer===question.item.meaning)});
    const feedback=$('#radicalQuizFeedback');feedback.textContent=correct?'Benar.':'Belum tepat. ';feedback.className=`feedback visible ${correct?'ok':'bad'}`;feedback.textContent+=`${question.item.radical} berarti ${question.item.meaning}.`;
    $('#radicalQuizNext').classList.remove('hidden');
  }));
  $('#radicalQuizNext')?.addEventListener('click',()=>{quiz.index++;quiz.answered=false;renderQuiz()});
}
function render(){renderSummary();renderList();renderDetail();renderReference();renderQuiz()}
function init(){
  if(initialized)return;initialized=true;load();
  $('#radicalSearch')?.addEventListener('input',event=>{state.query=event.target.value;render()});
  $('#radicalStroke')?.addEventListener('change',event=>{state.stroke=event.target.value;renderSummary();renderReference()});
  $('#radicalStatus')?.addEventListener('change',event=>{state.status=event.target.value;renderList();renderDetail();renderSummary()});
  render();
}

window.RadicalApp={init,render};
})();
