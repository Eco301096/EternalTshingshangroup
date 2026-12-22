(function(){
'use strict';
const CATALOG=window.TSINGSHAN_EXAM_CATALOG;
if(!CATALOG||!Array.isArray(CATALOG.packages)||!CATALOG.packages.length) throw new Error('Katalog ujian tidak tersedia.');
window.TSINGSHAN_EXAM_PACKAGES=window.TSINGSHAN_EXAM_PACKAGES||{};
const STORAGE_KEY='tsingshan_hsk36_official_v6'; // retained for backward-compatible HSK3-5 progress
const state={packageCode:CATALOG.packages[0].code,section:null,mode:'practice',part:'all',questions:[],index:0,answers:{},submitted:false,startedAt:null,arrangeOrders:{},arrangeChecked:{},arrangeKeyVisible:{}};
const $=(s,r=document)=>r.querySelector(s);const $$=(s,r=document)=>Array.from(r.querySelectorAll(s));
const sectionMeta={
 target:{title:'模拟练习 · Simulasi Target',description:'Kerjakan soal terpilih sesuai target waktu setiap tingkat.'},
 simulation:{title:'模拟考试 · Simulasi Ujian Lengkap',description:'Kerjakan seluruh soal paket asli secara berurutan: Menyimak → Membaca → Menulis. Dalam simulasi, kunci tidak ditampilkan sebelum ujian selesai.'},
 listening:{title:'听力 · Menyimak',description:'Putar rekaman dari awal, lalu kerjakan soal sesuai urutan nomor resmi.'},
 reading:{title:'阅读 · Membaca',description:'Baca teks dengan teliti, lalu pilih atau tulis jawaban sesuai petunjuk soal.'},
 writing:{title:'书写 · Menulis',description:'HSK 2–3 dikerjakan dengan mengetuk pilihan Hanzi atau menyusun potongan kata. HSK 4–5 menggunakan jawaban yang diketik.'}
};
let toastTimer=null,vocabLoadPromise=null,grammarLoadPromise=null,radicalLoadPromise=null,activePackageLoad=null;
function currentMeta(){return CATALOG.packages.find(p=>p.code===state.packageCode)||CATALOG.packages[0]}
function currentPackage(){return window.TSINGSHAN_EXAM_PACKAGES[state.packageCode]||null}
function readStorage(){try{return JSON.parse(window.TsingshanStorage.getLocal(STORAGE_KEY)||'{}')}catch{return {}}}
function writeStorage(value){try{window.TsingshanStorage.setLocal(STORAGE_KEY,JSON.stringify(value));window.TsingshanStorage?.backupKey(STORAGE_KEY)}catch{}}
function store(){
 if(!state.packageCode||!state.section||!state.questions.length||state.submitted)return;const all=readStorage();all[state.packageCode]={...(all[state.packageCode]||{}),active:state.section?{section:state.section,mode:state.mode,part:state.part,index:state.index,answers:state.answers,submitted:state.submitted,startedAt:state.startedAt,clock:clockSnapshot(),arrangeOrders:state.arrangeOrders}:null};writeStorage(all)}
function loadStored(){return readStorage()[state.packageCode]||{}}
function answerCorrectFor(q,user){if(q.manualReview)return null;if(user===null||user===undefined||user==='')return false;if(q.type==='choice')return Number(user)===q.answer;return (q.acceptedAnswers||[q.answerText]).some(a=>normalizeText(a)===normalizeText(user))}
function saveResult(result,questions=[]){const all=readStorage();const pkg=all[state.packageCode]||{};pkg.results=pkg.results||{};pkg.results[result.section]=result;pkg.mistakes=pkg.mistakes||{};for(const q of questions){if(q.manualReview)continue;const id=`${q.section}:${q.number}`,user=result.answers[String(q.number)],ok=answerCorrectFor(q,user),existing=pkg.mistakes[id];if(ok===false){const item=existing||{number:q.number,section:q.section,wrongCount:0,correctStreak:0,resolved:false,firstWrongAt:result.finishedAt};item.wrongCount=(item.wrongCount||0)+1;item.correctStreak=0;item.resolved=false;item.lastWrongAt=result.finishedAt;item.lastUserAnswer=user;pkg.mistakes[id]=item}else if(ok===true&&existing&&!existing.resolved){existing.correctStreak=(existing.correctStreak||0)+1;existing.lastCorrectAt=result.finishedAt;if(existing.correctStreak>=2)existing.resolved=true;pkg.mistakes[id]=existing}}pkg.active=null;all[state.packageCode]=pkg;writeStorage(all)}
function normalizeText(v){return String(v||'').normalize('NFKC').replace(/[\s。！？!?，,；;：:“”‘’"'、（）()·.]/g,'').toLowerCase()}
function escapeHtml(value){return String(value??'').replace(/[&<>\"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;'}[c]))}
function toast(msg){const el=$('#toast');if(!el)return;el.textContent=msg;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2600)}
function setLoading(show,message='Memuat data...'){const el=$('#globalLoading');if(!el)return;$('#globalLoadingText').textContent=message;el.classList.toggle('hidden',!show);el.setAttribute('aria-hidden',show?'false':'true')}
function loadScript(src,key){return new Promise((resolve,reject)=>{if(key&&document.querySelector(`script[data-loader="${key}"]`)){resolve();return}const s=document.createElement('script');s.src=src;s.async=true;if(key)s.dataset.loader=key;s.onload=()=>resolve();s.onerror=()=>reject(new Error(`Gagal memuat ${src}`));document.head.appendChild(s)})}
async function ensurePackage(code=state.packageCode){if(window.TSINGSHAN_EXAM_PACKAGES[code])return window.TSINGSHAN_EXAM_PACKAGES[code];const meta=CATALOG.packages.find(p=>p.code===code);if(!meta)throw new Error('Paket ujian tidak ditemukan.');if(activePackageLoad?.code===code)return activePackageLoad.promise;const promise=loadScript(meta.dataFile,`exam-${code}`).then(()=>{const pkg=window.TSINGSHAN_EXAM_PACKAGES[code];if(!pkg)throw new Error(`Data paket ${code} tidak valid.`);return pkg}).finally(()=>{if(activePackageLoad?.code===code)activePackageLoad=null});activePackageLoad={code,promise};return promise}
async function ensureVocabApp(){if(window.VocabApp){window.VocabApp.init();return window.VocabApp}if(vocabLoadPromise)return vocabLoadPromise;vocabLoadPromise=(async()=>{setLoading(true,'Memuat 5.001 kosakata HSK 1-6...');try{if(!window.TSINGSHAN_VOCAB_DATA)await loadScript('data/vocabulary-data.js','vocab-data');if(!window.TSINGSHAN_VOCAB_USAGE)await loadScript('data/vocabulary-usage.js','vocab-usage');if(!window.TSINGSHAN_VOCAB_USAGE_HSK1_LOADED)await loadScript('data/vocabulary-usage-hsk1.js','vocab-usage-hsk1');if(!window.TSINGSHAN_VOCAB_USAGE_HSK2_REVIEWED_LOADED)await loadScript('data/vocabulary-usage-hsk2-reviewed.js','vocab-usage-hsk2-reviewed');if(!window.TSINGSHAN_VOCAB_USAGE_HSK3_REVIEWED_LOADED)await loadScript('data/vocabulary-usage-hsk3-reviewed.js','vocab-usage-hsk3-reviewed');if(!window.TSINGSHAN_VOCAB_USAGE_HSK3_BATCH2_LOADED)await loadScript('data/vocabulary-usage-hsk3-batch2.js','vocab-usage-hsk3-batch2');if(!window.TSINGSHAN_VOCAB_USAGE_HSK4_BATCH1_LOADED)await loadScript('data/vocabulary-usage-hsk4-batch1.js','vocab-usage-hsk4-batch1');if(!window.TSINGSHAN_VOCAB_USAGE_HSK5_BATCH1_LOADED)await loadScript('data/vocabulary-usage-hsk5-batch1.js','vocab-usage-hsk5-batch1');if(!window.TSINGSHAN_VOCAB_USAGE_HSK6_BATCH1_LOADED)await loadScript('data/vocabulary-usage-hsk6-batch1.js','vocab-usage-hsk6-batch1');if(!window.TSINGSHAN_VOCAB_USAGE_HSK3_BATCH3_LOADED)await loadScript('data/vocabulary-usage-hsk3-batch3.js','vocab-usage-hsk3-batch3');if(!window.TSINGSHAN_VOCAB_USAGE_HSK4_BATCH2_LOADED)await loadScript('data/vocabulary-usage-hsk4-batch2.js','vocab-usage-hsk4-batch2');if(!window.TSINGSHAN_VOCAB_USAGE_HSK6_BATCH2_LOADED)await loadScript('data/vocabulary-usage-hsk6-batch2.js','vocab-usage-hsk6-batch2');if(!window.TSINGSHAN_VOCAB_USAGE_HSK5_BATCH2_LOADED)await loadScript('data/vocabulary-usage-hsk5-batch2.js','vocab-usage-hsk5-batch2');if(!window.TSINGSHAN_VOCAB_USAGE_HSK3_BATCH4_LOADED)await loadScript('data/vocabulary-usage-hsk3-batch4.js','vocab-usage-hsk3-batch4');if(!window.TSINGSHAN_VOCAB_USAGE_HSK4_BATCH3_LOADED)await loadScript('data/vocabulary-usage-hsk4-batch3.js','vocab-usage-hsk4-batch3');if(!window.TSINGSHAN_VOCAB_USAGE_HSK6_BATCH3_LOADED)await loadScript('data/vocabulary-usage-hsk6-batch3.js','vocab-usage-hsk6-batch3');if(!window.TSINGSHAN_VOCAB_USAGE_HSK5_BATCH3_LOADED)await loadScript('data/vocabulary-usage-hsk5-batch3.js','vocab-usage-hsk5-batch3');if(!window.TSINGSHAN_VOCAB_USAGE_HSK3_BATCH5_LOADED)await loadScript('data/vocabulary-usage-hsk3-batch5.js','vocab-usage-hsk3-batch5');if(!window.TSINGSHAN_VOCAB_USAGE_HSK4_BATCH4_LOADED)await loadScript('data/vocabulary-usage-hsk4-batch4.js','vocab-usage-hsk4-batch4');if(!window.TSINGSHAN_VOCAB_USAGE_HSK5_BATCH4_LOADED)await loadScript('data/vocabulary-usage-hsk5-batch4.js','vocab-usage-hsk5-batch4');if(!window.TSINGSHAN_VOCAB_COMPLETE)await loadScript('data/vocabulary-usage-complete.js','vocab-usage-complete');if(!window.VocabApp)await loadScript('assets/js/vocab.js','vocab-app');if(!window.VocabApp)throw new Error('Modul kosakata gagal diinisialisasi.');window.VocabApp.init();return window.VocabApp}catch(err){vocabLoadPromise=null;throw err}finally{setLoading(false)}})();return vocabLoadPromise}
async function ensureGrammarApp(){if(window.GrammarApp){window.GrammarApp.init();return window.GrammarApp}if(grammarLoadPromise)return grammarLoadPromise;grammarLoadPromise=(async()=>{setLoading(true,'Memuat pembelajaran grammar HSK 1-5...');try{if(!window.TSINGSHAN_GRAMMAR_DATA)await loadScript('data/grammar-data.js','grammar-data');if(!window.TSINGSHAN_GRAMMAR_PDF_DATA)await loadScript('data/grammar-pdf-points.js','grammar-pdf-data');if(!window.TSINGSHAN_GRAMMAR_AUDIT)await loadScript('data/grammar-audit.js','grammar-audit');if(!window.GrammarApp)await loadScript('assets/js/grammar.js','grammar-app');if(!window.GrammarApp)throw new Error('Modul grammar gagal diinisialisasi.');window.GrammarApp.init();return window.GrammarApp}catch(err){grammarLoadPromise=null;throw err}finally{setLoading(false)}})();return grammarLoadPromise}
async function ensureRadicalApp(){if(window.RadicalApp){window.RadicalApp.init();return window.RadicalApp}if(radicalLoadPromise)return radicalLoadPromise;radicalLoadPromise=(async()=>{setLoading(true,'Memuat pembelajaran radikal Kangxi...');try{if(!window.TSINGSHAN_RADICAL_DATA)await loadScript('data/radical-data.js','radical-data');if(!window.RadicalApp)await loadScript('assets/js/radical.js','radical-app');if(!window.RadicalApp)throw new Error('Modul radikal gagal diinisialisasi.');window.RadicalApp.init();return window.RadicalApp}catch(err){radicalLoadPromise=null;throw err}finally{setLoading(false)}})();return radicalLoadPromise}
function updateNavActive(name){$$('.tab-btn, .mobile-nav-item').forEach(b=>{const active=b.dataset.view===name;b.classList.toggle('active',active);if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')})}
function closeMobileNav(restoreFocus=true){const nav=$('#mobileNavBackdrop'),wasOpen=nav?.classList.contains('open');if(nav){nav.classList.remove('open');nav.setAttribute('aria-hidden','true')}$('#mobileMenuBtn')?.setAttribute('aria-expanded','false');document.body.style.overflow='';if(wasOpen&&restoreFocus)$('#mobileMenuBtn')?.focus()}
function openMobileNav(){const nav=$('#mobileNavBackdrop');if(nav){nav.classList.add('open');nav.setAttribute('aria-hidden','false')}$('#mobileMenuBtn')?.setAttribute('aria-expanded','true');document.body.style.overflow='hidden';$('#mobileNavClose')?.focus()}
async function setView(name){
 if(state.questions.length){store();stopClock();$('#examAudio')?.pause();state.questions=[]}
 if(name!=='vocab')window.VocabApp?.closePopover?.();
 updateNavActive(name);$$('.view').forEach(v=>v.classList.remove('active'));closeMobileNav(false);
 try{
  if(name==='dashboard'){$('#dashboardView').classList.add('active')}
  else if(['vocab','flashcards','vocabQuiz','matching','vocabReview'].includes(name)){
   const id={vocab:'#vocabView',flashcards:'#flashcardsView',vocabQuiz:'#vocabQuizView',matching:'#matchingView',vocabReview:'#vocabReviewView'}[name];$(id).classList.add('active');const app=await ensureVocabApp();if(name==='vocab')app.renderFlash();if(name==='flashcards')app.prepareFlashcards();if(name==='vocabQuiz')app.prepareQuiz();if(name==='matching')app.prepareMatch();if(name==='vocabReview')app.renderReview();
  }
  else if(name==='grammar'){$('#grammarView').classList.add('active');const app=await ensureGrammarApp();app.render();}
  else if(name==='radical'){$('#radicalView').classList.add('active');const app=await ensureRadicalApp();app.render();}
  else if(['simulation','listening','reading','writing'].includes(name)){$('#sectionView').classList.add('active');await startSetup(name)}
  else if(name==='archive'){$('#archiveView').classList.add('active')}
  else if(name==='account'){$('#accountView').classList.add('active')}
  else if(name==='results'){renderResults();$('#resultsView').classList.add('active')}
  else{$('#sourcesView').classList.add('active')}
 }catch(err){console.error(err);toast('Data gagal dimuat. Periksa struktur folder aplikasi.');$('#dashboardView').classList.add('active');updateNavActive('dashboard')}
 window.scrollTo({top:0,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
}
function resetActive(){stopClock();state.clock={};state.part='all';state.section=null;state.questions=[];state.index=0;state.answers={};state.submitted=false;state.startedAt=null;state.arrangeOrders={};state.arrangeChecked={};state.arrangeKeyVisible={};const audio=$('#examAudio');if(audio){audio.pause();audio.removeAttribute('src');audio.removeAttribute('data-package');audio.load()}$('#examArea')?.classList.add('hidden');$('#sectionSetup')?.classList.remove('hidden');$('#modeSelect').disabled=false;$('#partField')?.classList.remove('hidden');$('#simulationSummary')?.classList.add('hidden');$('#beginSectionBtn').textContent='开始 · Mulai';$('#submitSectionBtn').textContent='完成本部分 · Selesaikan Bagian'}
function availableSections(meta=currentMeta()){if(meta.level==='HSK2')return ['listening','reading','writing'];return ['listening','reading','writing'].filter(s=>(meta.sectionStats?.[s]?.count||0)>0)}
function renderDashboard(){
 const p=currentMeta(),activeSections=availableSections(p);
 const writingLabel=['HSK4','HSK5'].includes(p.level)?'写作':'书写';
 sectionMeta.writing.title=writingLabel+' · Menulis';
 for(const item of $$('#writingSectionCard h3, [data-view="writing"]'))item.textContent=sectionMeta.writing.title;
 for(const item of $$('[data-start="writing"]'))item.textContent='开始'+writingLabel+' · Mulai Menulis';
 $('#heroTitle').textContent=p.title;$('#heroEyebrow').textContent=`${(p.level||'HSK').replace('HSK','HSK ')} · ${p.code}`;$('#heroQuestionFile').textContent=p.pdfFile;$('#heroAnswerFile').textContent=p.answerFile;$('#heroAudioFile').textContent=p.audioFile;for(const s of ['listening','reading','writing']){const st=sectionInfo(p,s);$('#'+s+'Count').textContent=st.count;$('#'+s+'Meta').textContent=st.extra?'Latihan tambahan · susun kalimat':st.count?`${st.parts.length} bagian · nomor ${st.min}-${st.max}`:'Tidak tersedia'}$$('[data-start="writing"]').forEach(b=>b.classList.toggle('hidden',!activeSections.includes('writing')));$('#writingSectionCard')?.classList.toggle('hidden',!activeSections.includes('writing'));$('#sectionStatsGrid')?.classList.toggle('two-sections',activeSections.length===2);const guide=$('#quickGuideFormat');if(guide)guide.textContent='Buka Simulasi Ujian untuk memilih latihan target atau paket asli. '+(p.durationHint?'Panduan paket asli · '+p.durationHint:'');
 const results=loadStored().results||{};$('#packageStatus').innerHTML=['target','simulation',...activeSections].map(s=>{const r=results[s],label=sectionMeta[s].title;return `<div class="status-item"><span>${label}</span><span class="${r?'status-ok':''}">${r?`${r.correct}/${r.total} otomatis${r.manualTotal?` · ${r.manualAnswered||0}/${r.manualTotal} perlu dinilai`:''} · ${r.score100===null?'教师评阅':r.score100+'/100'}`:'Belum dikerjakan'}</span></div>`}).join('')}

// Source numbers stay intact for the audio, images, answer keys and saved reviews.
const targets={
 HSK2:{listening:25,reading:25,writing:10,minutes:{reading:25,writing:10}},
 HSK3:{listening:30,reading:30,writing:10,minutes:{reading:30,writing:20}},
 HSK4:{listening:32,reading:32,writing:6,minutes:{reading:30,writing:25}},
 HSK5:{listening:35,reading:35,writing:2,minutes:{reading:35,writing:40}}
};
const extraPart='Latihan tambahan · Susun kalimat';
const extraWriting=[
 ['喝 我 喜欢 茶','我喜欢喝茶。'],
 ['在 妈妈 做饭 厨房','妈妈在厨房做饭。'],
 ['几 你 岁 了','你几岁了？'],
 ['会 中文 她 说','她会说中文。'],
 ['天气 很 今天 冷','今天天气很冷。','天气今天很冷。'],
 ['这本书 我的 是','这本书是我的。'],
 ['我们 看电影 去 一起','我们一起去看电影。'],
 ['买了 哥哥 苹果 两个','哥哥买了两个苹果。'],
 ['他 学习 在 汉语 学校','他在学校学习汉语。','他在汉语学校学习。'],
 ['下雨了 外面 已经','外面已经下雨了。']
].map(([passage,...acceptedAnswers],i)=>({
 number:61+i,section:'writing',part:extraPart,type:'text',extra:true,
 prompt:'Susun kata-kata menjadi kalimat yang benar.',passage,acceptedAnswers,answerText:acceptedAnswers[0]
}));
function sectionInfo(p,section){
 if(p.level==='HSK2'&&section==='writing')return {count:10,min:61,max:70,parts:[extraPart],extra:true};
 return p.sectionStats?.[section]||{count:0,min:'-',max:'-',parts:[]};
}
function questionBank(p){
 return p.level==='HSK2'?[...p.questions,...extraWriting]:p.questions;
}
function targetQuestions(p){
 const plan=targets[p.level],bank=questionBank(p);
 return ['listening','reading','writing'].flatMap(section=>{
  const group=bank.filter(q=>q.section===section);
  if(section==='writing'){
   if(p.level==='HSK5')return group.filter(q=>q.manualReview).slice(0,plan.writing);
   if(p.level==='HSK4')return [...group.filter(q=>!q.manualReview).slice(0,4),...group.filter(q=>q.manualReview).slice(0,2)];
  }
  return group.slice(0,plan[section]);
 });
}
function isTarget(){return state.section==='simulation'&&state.part==='target'}
function targetAudioHint(){
 return 'Putar rekaman dari awal. Setelah soal nomor '+targets[currentMeta().level].listening+', pilih “Lanjut Membaca”. Rekaman lengkap akan dijeda.';
}
function configureSimulation(p,active){
 const select=$('#partSelect'),plan=targets[p.level];
 const total=plan.listening+plan.reading+plan.writing;
 select.innerHTML='<option value="target">Simulasi Target · '+total+' soal</option><option value="all">Paket asli · '+p.questions.length+' soal</option>';
 select.value=active?.section==='simulation'&&active.part!=='target'?'all':'target';
 function showFormat(){
  const target=select.value==='target',summary=$('#simulationSummary');
  const chosen=target?targetQuestions(p):p.questions;
  const sequence=['listening','reading','writing'].map(section=>{
   const count=chosen.filter(q=>q.section===section).length;
   if(!count)return '';
   const timing=section==='listening'?' · ikuti rekaman':target?' · '+plan.minutes[section]+' menit':'';
   const title=sectionMeta[section].title;
   return '<div><b>'+title+'</b> · '+count+' soal'+timing+'</div>';
  }).join('');
  const notes={HSK2:'10 soal susun kalimat tambahan dikerjakan dengan mengetuk kata.',HSK3:'Ketuk potongan kata atau pilihan Hanzi tanpa mengetik.',HSK4:'Ketik 4 kalimat dan 2 jawaban berdasarkan gambar. Dua jawaban bergambar dinilai pengajar.',HSK5:'Ketik 2 karangan untuk dinilai pengajar.'};
  $('#setupTitle').textContent=sectionMeta[target?'target':'simulation'].title;
  $('#setupPackage').textContent=p.level.replace('HSK','HSK ')+' · '+p.code+' · '+chosen.length+' soal';
  $('#setupDescription').textContent=target?'Nomor mengikuti soal asli sehingga beberapa nomor akan dilewati. Kunci tersedia setelah simulasi selesai.':(p.level==='HSK2'?'Kerjakan seluruh soal asli Menyimak dan Membaca. Soal tambahan Menulis hanya tersedia pada latihan dan Simulasi Target.':sectionMeta.simulation.description);
  summary.innerHTML=sequence+'<p>'+(target?targetAudioHint()+' '+notes[p.level]+' Hitung mundur berjalan saat bagian dibuka. Waktu habis hanya memberi peringatan.':escapeHtml(p.durationHint||'')+' '+escapeHtml(p.sourceNote||''))+'</p>';
  summary.classList.remove('hidden');
  $('#beginSectionBtn').textContent=target?'Mulai Simulasi Target':'Mulai Paket Asli';
  $('#resumeSectionBtn').classList.toggle('hidden',!(active?.section==='simulation'&&(active.part==='target')===target));
 }
 select.onchange=showFormat;
 showFormat();
}
async function startSetup(section){
 resetActive();state.section=section;
 const code=state.packageCode,pMeta=currentMeta(),sim=section==='simulation',stat=sectionInfo(pMeta,section);
 if(!sim&&!stat.count){toast('Bagian ini tidak tersedia untuk paket yang dipilih.');setView('dashboard');return}
 const select=$('#partSelect');
 select.onchange=null;select.innerHTML='';
 $('#setupTitle').textContent=sectionMeta[section].title;
 $('#setupDescription').textContent='Memuat soal paket…';
 $('#setupPackage').textContent=pMeta.code;
 $('#beginSectionBtn').disabled=true;
 $('#resumeSectionBtn').classList.add('hidden');
 $('#modeField').classList.toggle('hidden',sim);
 $('#modeSelect').disabled=sim;$('#modeSelect').value=sim?'exam':'practice';
 $('#partField').classList.remove('hidden');
 $('label[for="partSelect"]').textContent=sim?'模拟考试 · Format simulasi':'试题部分 · Bagian soal';
 $('#submitSectionBtn').textContent=sim?'完成模拟考试 · Selesaikan Simulasi':'完成本部分 · Selesaikan Bagian';
 setLoading(true,'Memuat paket '+code+'…');
 try{
  const p=await ensurePackage(code);
  if(state.packageCode!==code||state.section!==section)return;
  const active=loadStored().active;
  if(sim)configureSimulation(p,active);
  else{
   $('#setupDescription').textContent=stat.extra?'Latihan tambahan di luar paket asli. Ketuk potongan Hanzi sesuai urutan kalimat.':sectionMeta[section].description+' '+(p.sourceNote||'');
   $('#setupPackage').textContent=p.level.replace('HSK','HSK ')+' · '+p.code+' · Nomor '+stat.min+'–'+stat.max;
   select.innerHTML='<option value="all">全部 · Semua bagian</option>';
   const parts=new Set(questionBank(p).filter(q=>q.section===section).map(q=>q.part));
   for(const part of parts){const o=document.createElement('option');o.value=part;o.textContent=part;select.appendChild(o)}
   $('#partField').classList.toggle('hidden',parts.size===1);
   $('#resumeSectionBtn').classList.toggle('hidden',active?.section!==section);
  }
  $('#beginSectionBtn').disabled=false;
 }catch(err){
  console.error(err);$('#setupDescription').textContent='Paket gagal dimuat. Periksa folder data/exams.';toast('Paket ujian gagal dimuat.');
 }finally{setLoading(false)}
}
function selectedQuestions(){
 const p=currentPackage();if(!p)return[];
 if(state.section==='simulation')return isTarget()?targetQuestions(p):[...p.questions];
 return questionBank(p).filter(q=>q.section===state.section&&(state.part==='all'||q.part===state.part));
}
function beginSection(){
 state.mode=state.section==='simulation'?'exam':$('#modeSelect').value;
 state.part=$('#partSelect').value||'all';
 state.questions=selectedQuestions();state.index=0;state.answers={};state.submitted=false;state.startedAt=Date.now();
 state.clock={};state.arrangeOrders={};state.arrangeChecked={};state.arrangeKeyVisible={};openExam();
}
function resumeSection(){
 const a=loadStored().active;if(!a||a.section!==state.section)return;
 state.mode=state.section==='simulation'?'exam':(a.mode||'practice');state.part=a.part||'all';
 $('#modeSelect').value=state.mode;$('#partSelect').value=state.part;
 state.questions=selectedQuestions();state.index=Math.min(a.index||0,Math.max(0,state.questions.length-1));
 state.answers=a.answers||{};state.submitted=Boolean(a.submitted);state.startedAt=a.startedAt||Date.now();
 state.clock=a.clock||{};state.arrangeOrders=a.arrangeOrders||{};state.arrangeChecked={};state.arrangeKeyVisible={};openExam();
}
// The timer is a guide. Switching sections pauses that section's own remaining time.
let interval=null,clockPart='',clockStart=0;
function clockSnapshot(){
 const snapshot={...state.clock};
 if(clockPart)snapshot[clockPart]=(snapshot[clockPart]||0)+Math.max(0,Date.now()-clockStart);
 return snapshot;
}
function stopClock(){
 state.clock=clockSnapshot();clockPart='';clearInterval(interval);interval=null;
}
function updateClock(){
 const timer=$('#targetClock');
 if(!timer||!clockPart)return;
 const limit=targets[currentMeta().level].minutes[clockPart]*60;
 const seconds=limit-Math.floor(clockSnapshot()[clockPart]/1000);
 timer.textContent=seconds<=0?'Waktu target habis · Anda tetap bisa menjawab':'Sisa waktu '+Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
 timer.className='badge '+(seconds<=60?'gold':'green');
 if(seconds<=0&&interval!==null){
  clearInterval(interval);interval=null;
  toast('Waktu target '+sectionMeta[clockPart].title.split(' · ')[1]+' habis. Jawaban tetap tersimpan.');
 }
}
function showClock(q,meta){
 if(!isTarget())return;
 const part=q.section==='listening'?'':q.section;
 if(clockPart!==part){stopClock();clockPart=part;clockStart=Date.now()}
 if(!part)return;
 const timer=document.createElement('span');timer.id='targetClock';timer.setAttribute('role','timer');meta.appendChild(timer);
 if(interval===null&&(state.clock[part]||0)<targets[currentMeta().level].minutes[part]*60000)interval=setInterval(updateClock,1000);
 updateClock();
}
function syncAudioForQuestion(q){const p=currentPackage(),dock=$('#audioDock'),audio=$('#examAudio'),hint=$('#audioHint');if(!p||!dock||!audio)return;const listening=q?.section==='listening';dock.classList.toggle('hidden',!listening);if(!listening){if(!audio.paused)audio.pause();return}$('#audioFileLabel').textContent=p.audioFile;if(hint)hint.textContent=isTarget()?targetAudioHint():p.level==='HSK2'?'Tekan Putar sekali dari awal. Ikuti nomor soal saat rekaman berjalan; halaman soal dapat diketuk untuk diperbesar.':'Putar rekaman sesuai urutan nomor resmi. Audio dapat dijeda bila diperlukan saat latihan.';audio.onerror=()=>toast('Rekaman tidak dapat dibuka. Periksa folder audio/.');if(audio.dataset.package!==p.code){audio.src=p.audioPath;audio.dataset.package=p.code;audio.load()}}
function openExam(){if(!state.questions.length){toast('Tidak ada soal untuk pilihan ini.');return}$('#sectionSetup').classList.add('hidden');$('#examArea').classList.remove('hidden');syncAudioForQuestion(state.questions[state.index]);renderNav();renderQuestion();store()}
function answerFor(q){return state.answers[String(q.number)]}
function isAnswered(q){const v=answerFor(q);if(isArrangeQuestion(q))return getArrangeOrder(q).length===arrangeTokens(q).length;return q.type==='text'?String(v||'').trim()!=='':Number.isInteger(v)}
function isCorrect(q){const v=answerFor(q);if(!isAnswered(q))return false;if(q.manualReview)return true;if(q.type==='choice')return Number(v)===q.answer;const nv=normalizeText(v);return(q.acceptedAnswers||[q.answerText]).some(a=>normalizeText(a)===nv)}
function requiresPracticeCheck(q){return isArrangeQuestion(q)||(q.type==='text'&&!q.manualReview&&!isHanziChoiceQuestion(q))}
function renderNav(){const host=$('#questionNavGrid');host.innerHTML='';state.questions.forEach((q,i)=>{const b=document.createElement('button');b.type='button';b.className='nav-q';b.textContent=q.number;b.setAttribute('aria-label',`Soal nomor ${q.number}`);if(i===state.index)b.classList.add('current');if(isAnswered(q))b.classList.add('answered');const practiceJudged=state.mode==='practice'&&isAnswered(q)&&(!requiresPracticeCheck(q)||Boolean(state.arrangeChecked[String(q.number)]));if(!q.manualReview&&(state.submitted||practiceJudged))b.classList.add(isCorrect(q)?'correct':'wrong');b.addEventListener('click',()=>{state.index=i;renderNav();renderQuestion();store();$('#questionCard')?.scrollIntoView({block:'start'})});host.appendChild(b)})}
function renderQuestion(){
 const q=state.questions[state.index];if(!q)return;syncAudioForQuestion(q);
 const host=$('#questionCard'),progress=((state.index+1)/state.questions.length)*100,isArrange=isArrangeQuestion(q);host.innerHTML='';
 const meta=document.createElement('div');meta.className='exam-meta';const sectionBadge=state.section==='simulation'?`<span class="badge green">${escapeHtml(sectionMeta[q.section]?.title||q.section)}</span>`:'';meta.innerHTML=`<span class="badge green">${escapeHtml(currentPackage().code)}</span>${sectionBadge}<span class="badge gold">${escapeHtml(q.part)}</span><span class="badge blue">题号 · Nomor ${q.number}</span>`;host.appendChild(meta);showClock(q,meta);
 const bar=document.createElement('div');bar.className='progress-track';bar.innerHTML=`<div class="progress-fill" style="width:${progress}%"></div>`;host.appendChild(bar);
 const num=document.createElement('div');num.className='question-number';num.textContent=`第 ${state.index+1}/${state.questions.length} 题 · Soal ${state.index+1} dari ${state.questions.length}`;host.appendChild(num);
 const h=document.createElement('h3');h.textContent=q.prompt;host.appendChild(h);
 if(q.image){const img=document.createElement('img');img.className='listening-image';img.src=q.image;img.alt=`Lembar gambar ${currentPackage().code} untuk soal ${q.number}`;img.title='Ketuk untuk memperbesar';img.loading='lazy';img.decoding='async';img.addEventListener('click',()=>window.open(q.image,'_blank','noopener,noreferrer'));host.appendChild(img)}
 if(q.passage&&!isArrange){const p=document.createElement('div');p.className='passage';p.textContent=q.passage;host.appendChild(p)}
 const readText=isArrange?'':[q.passage,q.prompt].filter(Boolean).join('。');if(q.section!=='listening'&&/[\u3400-\u9fff]/.test(readText)&&!q.image){const speakBtn=document.createElement('button');speakBtn.type='button';speakBtn.className='btn btn-outline btn-small speak-reading';speakBtn.textContent='老师朗读 · Dengarkan Guru';speakBtn.onclick=()=>window.MandarinTeacher?.teacher(readText);host.appendChild(speakBtn)}
 if(q.type==='choice')renderChoice(q,host);else if(isArrange)renderArrange(q,host);else if(isHanziChoiceQuestion(q))renderHanziChoice(q,host);else renderText(q,host);
 const fb=document.createElement('div');fb.id='feedbackBox';fb.className='feedback';host.appendChild(fb);
 const shouldShow=state.submitted||(state.mode==='practice'&&isAnswered(q)&&(!requiresPracticeCheck(q)||Boolean(state.arrangeChecked[String(q.number)])));if(shouldShow){if(isArrange)showArrangeFeedback(q,fb);else showFeedback(q,fb)}
 const actions=document.createElement('div');actions.className='question-actions';const prev=document.createElement('button');prev.type='button';prev.className='btn btn-ghost';prev.textContent='← Sebelumnya';prev.disabled=state.index===0;prev.onclick=()=>move(-1);const next=document.createElement('button');next.type='button';next.className='btn';next.textContent=state.index===state.questions.length-1?(state.section==='simulation'?'Selesaikan Simulasi':'Selesaikan'):'Berikutnya →';const nextQuestion=state.questions[state.index+1];if(isTarget()&&nextQuestion&&nextQuestion.section!==q.section)next.textContent=nextQuestion.section==='reading'?'Lanjut Membaca →':'Lanjut Menulis →';next.onclick=()=>state.index===state.questions.length-1?finishSection(false):move(1);actions.append(prev,next);host.appendChild(actions)
}
function renderChoice(q,host){const list=document.createElement('div');list.className='options';q.options.forEach((opt,i)=>{const b=document.createElement('button');b.type='button';b.className='option';const label=(q.optionLabels&&q.optionLabels[i])||String.fromCharCode(65+i);b.innerHTML=`<span class="option-letter">${escapeHtml(label)}</span><span>${escapeHtml(opt)}</span>`;if(answerFor(q)===i)b.classList.add('selected');if(state.submitted||(state.mode==='practice'&&isAnswered(q))){if(i===q.answer)b.classList.add('correct');if(answerFor(q)===i&&i!==q.answer)b.classList.add('wrong')}b.disabled=state.submitted;b.onclick=()=>{state.answers[String(q.number)]=i;renderNav();renderQuestion();store()};list.appendChild(b)});host.appendChild(list)}
function isArrangeQuestion(q){return Boolean(q&&['HSK2','HSK3'].includes(currentMeta().level)&&q.section==='writing'&&q.type==='text'&&!q.manualReview&&q.passage&&/susun\s+(?:kata|kalimat)|susun.*kalimat/i.test(q.prompt||''))}
function isHanziChoiceQuestion(q){return Boolean(q&&['HSK2','HSK3'].includes(currentMeta().level)&&q.section==='writing'&&q.type==='text'&&!q.manualReview&&!isArrangeQuestion(q))}
function hanziChoices(q){
 const answer=String(q.answerText||'').trim();
 const pool=[...new Set((currentPackage()?.questions||[]).filter(x=>x.section==='writing'&&x.type==='text'&&!x.manualReview&&!isArrangeQuestion(x)).map(x=>String(x.answerText||'').trim()).filter(x=>x&&x!==answer))];
 const fallback=['的','一','是','不','了','在','人','有','我','他'];
 for(const value of fallback)if(value!==answer&&!pool.includes(value))pool.push(value);
 const offset=q.number%pool.length,choices=[answer,...[...pool.slice(offset),...pool.slice(0,offset)].slice(0,3)];
 const position=q.number%choices.length;choices.splice(position,0,choices.shift());return choices;
}
function renderHanziChoice(q,host){
 const hint=document.createElement('p');hint.className='muted';hint.textContent='Pilih Hanzi yang sesuai dengan pinyin. Tidak perlu mengetik.';host.appendChild(hint);
 const list=document.createElement('div');list.className='options';list.setAttribute('aria-label','Pilihan Hanzi');
 hanziChoices(q).forEach((value,i)=>{const b=document.createElement('button');b.type='button';b.className='option';b.innerHTML=`<span class="option-letter">${String.fromCharCode(65+i)}</span><span>${escapeHtml(value)}</span>`;if(answerFor(q)===value)b.classList.add('selected');if(state.submitted||(state.mode==='practice'&&isAnswered(q))){if(normalizeText(value)===normalizeText(q.answerText))b.classList.add('correct');if(answerFor(q)===value&&!isCorrect(q))b.classList.add('wrong')}b.disabled=state.submitted;b.onclick=()=>{state.answers[String(q.number)]=value;renderNav();renderQuestion();store()};list.appendChild(b)});host.appendChild(list)
}
function arrangeTokens(q){return String(q?.passage||'').trim().split(/\s+/).filter(Boolean)}
function deriveArrangeOrder(q,raw){
 const tokens=arrangeTokens(q),target=normalizeText(raw);if(!target)return[];const normalized=tokens.map(normalizeText),memo=new Set();
 function walk(used,pos,order){if(pos===target.length)return order.length===tokens.length?order:null;const key=`${pos}|${used.map(v=>v?1:0).join('')}`;if(memo.has(key))return null;memo.add(key);for(let i=0;i<tokens.length;i++){if(used[i])continue;const t=normalized[i];if(t&&target.startsWith(t,pos)){used[i]=true;const result=walk(used,pos+t.length,[...order,i]);used[i]=false;if(result)return result}}return null}
 return walk(Array(tokens.length).fill(false),0,[])||[]
}
function getArrangeOrder(q){const key=String(q.number),tokens=arrangeTokens(q),saved=state.arrangeOrders[key];if(Array.isArray(saved)&&saved.every(i=>Number.isInteger(i)&&i>=0&&i<tokens.length)&&new Set(saved).size===saved.length)return [...saved];const derived=deriveArrangeOrder(q,answerFor(q));state.arrangeOrders[key]=derived;return [...derived]}
function syncArrangeAnswer(q,order){const key=String(q.number),tokens=arrangeTokens(q);state.arrangeOrders[key]=[...order];state.answers[key]=order.map(i=>tokens[i]).join(' ');state.arrangeChecked[key]=false;state.arrangeKeyVisible[key]=false;renderNav();store()}
function renderArrange(q,host){
 const key=String(q.number),tokens=arrangeTokens(q),order=getArrangeOrder(q),used=new Set(order);
 const shell=document.createElement('section');shell.className='arrange-builder';shell.setAttribute('aria-label','Latihan menyusun kalimat Hanzi');
 const help=document.createElement('div');help.className='arrange-help';help.innerHTML='<strong>排列句子 · Susun kalimat</strong><span>Ketuk potongan Hanzi sesuai urutan yang benar. Soal ini tidak perlu diketik.</span>';shell.appendChild(help);
 const bank=document.createElement('div');bank.className='arrange-token-bank';bank.setAttribute('aria-label','Potongan kata yang tersedia');tokens.forEach((token,i)=>{const b=document.createElement('button');b.type='button';b.className='arrange-token';b.textContent=token;b.disabled=state.submitted||used.has(i);b.setAttribute('aria-pressed',used.has(i)?'true':'false');b.onclick=()=>{const next=getArrangeOrder(q);if(!next.includes(i)){next.push(i);syncArrangeAnswer(q,next);renderQuestion()}};bank.appendChild(b)});shell.appendChild(bank);
 const answer=document.createElement('div');answer.className='arrange-answer-zone';answer.setAttribute('aria-label','Kalimat yang sedang disusun');if(!order.length){const placeholder=document.createElement('span');placeholder.className='arrange-placeholder';placeholder.textContent='Ketuk potongan kata di atas untuk mulai menyusun kalimat.';answer.appendChild(placeholder)}else{order.forEach((tokenIndex,pos)=>{const chip=document.createElement('button');chip.type='button';chip.className='arrange-answer-token';chip.textContent=tokens[tokenIndex];chip.disabled=state.submitted;chip.title='Ketuk untuk menghapus potongan ini dari susunan';chip.onclick=()=>{const next=getArrangeOrder(q);next.splice(pos,1);syncArrangeAnswer(q,next);renderQuestion()};answer.appendChild(chip)})}shell.appendChild(answer);
 const status=document.createElement('div');status.className='arrange-status';status.textContent=`${order.length}/${tokens.length} potongan telah disusun`;shell.appendChild(status);
 const tools=document.createElement('div');tools.className='arrange-tools';
 const undo=document.createElement('button');undo.type='button';undo.className='btn btn-ghost';undo.textContent='↶ Hapus terakhir';undo.disabled=state.submitted||!order.length;undo.onclick=()=>{const next=getArrangeOrder(q);next.pop();syncArrangeAnswer(q,next);renderQuestion()};tools.appendChild(undo);
 const reset=document.createElement('button');reset.type='button';reset.className='btn btn-outline';reset.textContent='↻ Susun ulang';reset.disabled=state.submitted||!order.length;reset.onclick=()=>{syncArrangeAnswer(q,[]);renderQuestion()};tools.appendChild(reset);
 if(state.mode==='practice'&&!state.submitted){const check=document.createElement('button');check.type='button';check.className='btn arrange-check';check.textContent='✓ Periksa';check.disabled=order.length!==tokens.length;check.onclick=()=>{if(order.length!==tokens.length){toast('Susun semua potongan kata terlebih dahulu.');return}state.arrangeChecked[key]=true;renderNav();renderQuestion();store()};tools.appendChild(check);const reveal=document.createElement('button');reveal.type='button';reveal.className='btn btn-outline arrange-key-btn';reveal.textContent=state.arrangeKeyVisible[key]?'Sembunyikan kunci':'Lihat kunci jawaban';reveal.onclick=()=>{state.arrangeKeyVisible[key]=!state.arrangeKeyVisible[key];renderQuestion()};tools.appendChild(reveal)}
 shell.appendChild(tools);
 if(state.mode!=='practice'&&!state.submitted){const note=document.createElement('div');note.className='arrange-exam-note';note.textContent='模式考试 · Mode ujian: susunan tersimpan otomatis, kunci ditampilkan setelah ujian selesai.';shell.appendChild(note)}
 if(state.arrangeKeyVisible[key]&&state.mode==='practice'&&!state.submitted){const keyBox=document.createElement('div');keyBox.className='arrange-key-box';const accepted=(q.acceptedAnswers&&q.acceptedAnswers.length?q.acceptedAnswers:[q.answerText]).filter(Boolean);keyBox.innerHTML=`<span>参考答案 · Kunci yang diterima</span><strong>${accepted.map(escapeHtml).join(' / ')}</strong>`;shell.appendChild(keyBox)}
 host.appendChild(shell)
}
function showArrangeFeedback(q,fb){const ok=isCorrect(q),user=answerFor(q)||'未作答 · Belum dijawab';fb.className=`feedback visible ${ok?'ok':'bad'}`;fb.innerHTML=`<strong>${ok?'✓ 回答正确 · Susunan benar.':'✕ 还不正确 · Susunan belum tepat.'}</strong><br>Jawaban Anda: ${escapeHtml(String(user))}${ok?'':'<br><small>Ubah urutan potongan lalu tekan Periksa lagi, atau buka kunci jika ingin mempelajarinya.</small>'}`}
function renderText(q,host){const input=document.createElement(q.multiline?'textarea':'input');input.className='text-answer'+(q.multiline?' multiline':'');input.lang='zh-CN';input.autocomplete='off';input.spellcheck=false;input.placeholder=q.multiline?'请在这里用汉字作答 · Ketik jawaban Hanzi di sini...':'请输入汉字 · Ketik jawaban Hanzi di sini';input.setAttribute('aria-label','Ketik jawaban Hanzi');if(q.multiline)input.rows=8;input.value=answerFor(q)||'';input.disabled=state.submitted;input.addEventListener('input',()=>{state.answers[String(q.number)]=input.value;state.arrangeChecked[String(q.number)]=false;renderNav();store();const fb=$('#feedbackBox');if(fb)fb.className='feedback'});host.appendChild(input);if(state.mode==='practice'&&!state.submitted&&!q.manualReview){const check=document.createElement('button');check.type='button';check.className='btn btn-secondary';check.textContent='✓ Periksa jawaban';check.onclick=()=>{if(!isAnswered(q)){toast('Ketik jawaban terlebih dahulu.');return}state.arrangeChecked[String(q.number)]=true;renderNav();showFeedback(q,$('#feedbackBox'))};host.appendChild(check)}}
function showFeedback(q,fb){const ok=isCorrect(q);fb.className=`feedback visible ${q.manualReview?'ok':(ok?'ok':'bad')}`;const user=q.type==='choice'?(isAnswered(q)?((q.optionLabels&&q.optionLabels[answerFor(q)])||String.fromCharCode(65+answerFor(q))):'未作答 · Belum dijawab'):(answerFor(q)||'未作答 · Belum dijawab');const official=q.type==='choice'?q.answerLabel:q.answerText;if(q.manualReview){fb.innerHTML=`<strong>Jawaban tersimpan dan memerlukan penilaian pengajar.</strong><br>Jawaban Anda: ${escapeHtml(String(user))}<br><small>${escapeHtml(String(official))}</small>`;return}fb.innerHTML=`<strong>${ok?'回答正确。· Jawaban benar.':'回答还不正确。· Jawaban belum tepat.'}</strong><br>Jawaban Anda: ${escapeHtml(String(user))}<br>Kunci resmi: <strong>${escapeHtml(String(official))}</strong>`}
function move(delta){state.index=Math.max(0,Math.min(state.questions.length-1,state.index+delta));renderNav();renderQuestion();store();$('#questionCard')?.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'})}
function finishSection(force){const unanswered=state.questions.filter(q=>!isAnswered(q)).length;if(unanswered&&!force&&!confirm(`Masih ada ${unanswered} soal yang belum dijawab. Tetap selesaikan ${state.section==='simulation'?'simulasi':'bagian ini'}?`))return;stopClock();state.submitted=true;const autoQuestions=state.questions.filter(q=>!q.manualReview),manualQuestions=state.questions.filter(q=>q.manualReview),correct=autoQuestions.filter(isCorrect).length,total=autoQuestions.length,manualAnswered=manualQuestions.filter(isAnswered).length,manualTotal=manualQuestions.length,score100=total?Math.round(correct/total*100):null,completedSection=state.section;const breakdown={};for(const section of ['listening','reading','writing']){const qs=state.questions.filter(q=>q.section===section),auto=qs.filter(q=>!q.manualReview),manual=qs.filter(q=>q.manualReview);if(!qs.length)continue;breakdown[section]={correct:auto.filter(isCorrect).length,total:auto.length,score100:auto.length?Math.round(auto.filter(isCorrect).length/auto.length*100):null,manualAnswered:manual.filter(isAnswered).length,manualTotal:manual.length,allTotal:qs.length}}const result={section:isTarget()?'target':completedSection,part:state.part,elapsedBySection:state.clock,correct,total,score100,manualAnswered,manualTotal,allTotal:state.questions.length,breakdown,durationSeconds:state.startedAt?Math.max(0,Math.round((Date.now()-state.startedAt)/1000)):null,finishedAt:new Date().toISOString(),answers:{...state.answers},questions:state.questions.map(q=>q.number)};saveResult(result,state.questions);state.section=null;state.questions=[];state.answers={};state.index=0;state.startedAt=null;state.arrangeOrders={};state.arrangeChecked={};state.arrangeKeyVisible={};$('#examAudio').pause();toast(completedSection==='simulation'?`Simulasi selesai: ${correct}/${total} jawaban otomatis benar${manualTotal?` · ${manualAnswered}/${manualTotal} tulisan terisi`:''}`:(manualTotal?`Selesai: ${correct}/${total} otomatis · ${manualAnswered}/${manualTotal} perlu dinilai`:`Selesai: ${correct}/${total} benar (${score100}/100)`));renderDashboard();setView('results')}
function renderResults(){const p=currentMeta(),stored=loadStored(),results=stored.results||{},mistakeCount=Object.values(stored.mistakes||{}).filter(m=>!m.resolved).length,host=$('#resultsContainer'),available=['target','simulation','listening','reading','writing'].filter(s=>results[s]);if(!available.length){host.innerHTML=mistakeCount?`<div class="empty"><strong>Belum ada hasil terbaru, tetapi ${mistakeCount} soal masih tersimpan di Bank Kesalahan.</strong><div class="btn-row" style="justify-content:center;margin-top:14px"><button id="examMistakesBtn" class="btn btn-secondary">错题本 · Buka Bank Kesalahan</button></div><div id="reviewArea"></div></div>`:'<div class="empty">Belum ada hasil untuk paket ini.</div>';if(mistakeCount)$('#examMistakesBtn').onclick=renderExamMistakes;return}const sim=[results.target,results.simulation].filter(Boolean).sort((a,b)=>Date.parse(b.finishedAt)-Date.parse(a.finishedAt))[0],scoredSections=['listening','reading','writing'].filter(s=>results[s]?.score100!==null&&results[s]?.score100!==undefined);let ringText='教师评阅',pct=0;if(sim&&sim.score100!==null){ringText=sim.score100+'/100';pct=sim.score100}else if(scoredSections.length){const avg=Math.round(scoredSections.reduce((sum,s)=>sum+results[s].score100,0)/scoredSections.length);ringText=avg+'/100';pct=avg}const fmtTime=sec=>{if(!Number.isFinite(sec))return'';const m=Math.floor(sec/60),s=sec%60;return `${m}m ${String(s).padStart(2,'0')}d`};host.innerHTML=`<div class="result-head"><div><span class="eyebrow">${escapeHtml(p.code)}</span><h2 style="margin:12px 0 5px">成绩概览 · Ringkasan Hasil</h2><p class="muted">Hasil simulasi target dan paket asli disimpan terpisah. Nilai otomatis hanya mencakup soal berkunci. Pengajar menilai tulisan bebas.</p></div><div class="score-ring" style="--score-angle:${pct*3.6}deg"><span>${ringText}</span></div></div><div class="result-stats">${available.map(s=>{const r=results[s],breakdown=(s==='simulation'||s==='target')&&r.breakdown?`<small>${['listening','reading','writing'].filter(k=>r.breakdown[k]).map(k=>`${sectionMeta[k].title.split(' · ')[1]} ${r.breakdown[k].total?r.breakdown[k].correct+'/'+r.breakdown[k].total+' otomatis':''}${r.breakdown[k].manualTotal?' '+(r.breakdown[k].manualAnswered||0)+'/'+r.breakdown[k].manualTotal+' tulisan':''}`).join(' · ')}</small>`:'';return `<div class="result-stat"><span>${sectionMeta[s].title}</span><strong>${r.score100===null?'教师评阅':r.score100+'/100'}</strong><small>${r.correct}/${r.total} otomatis${r.manualTotal?` · ${r.manualAnswered||0}/${r.manualTotal} tulisan`:''}${r.durationSeconds?` · ${fmtTime(r.durationSeconds)}`:''}</small>${breakdown}</div>`}).join('')}</div><div class="btn-row" style="margin-top:16px">${available.map(s=>`<button class="btn btn-outline" data-review="${s}">Tinjau ${s==='simulation'?'Simulasi':(sectionMeta[s].title.split(' · ')[1]||s)}</button>`).join('')}<button id="examMistakesBtn" class="btn btn-secondary">错题本 · Bank Kesalahan</button><button id="clearResultsBtn" class="btn btn-danger">Hapus Hasil</button></div><div id="reviewArea"></div>`;$$('[data-review]',host).forEach(b=>b.addEventListener('click',()=>renderReview(b.dataset.review)));$('#examMistakesBtn').onclick=renderExamMistakes;$('#clearResultsBtn').onclick=()=>{if(!confirm('Hapus seluruh hasil paket ini?'))return;const all=readStorage();if(all[state.packageCode]){all[state.packageCode].results={};all[state.packageCode].active=null}writeStorage(all);renderResults();renderDashboard()}}
async function renderReview(section){const result=(loadStored().results||{})[section];if(!result)return;const area=$('#reviewArea');area.className='review-list';area.innerHTML='<div class="card">Memuat tinjauan soal...</div>';try{const code=state.packageCode,p=await ensurePackage(code);if(state.packageCode!==code)return;const questions=questionBank(p).filter(q=>result.questions.includes(q.number)).sort((a,b)=>a.number-b.number);area.innerHTML=questions.map(q=>{const user=result.answers[String(q.number)],ok=q.manualReview?String(user||'').trim()!=='':(q.type==='choice'?Number(user)===q.answer:(q.acceptedAnswers||[q.answerText]).some(a=>normalizeText(a)===normalizeText(user))),status=q.manualReview?(ok?'Perlu dinilai':'Belum dijawab'):(ok?'Benar':'Salah'),userLabel=q.type==='choice'?(Number.isInteger(user)?((q.optionLabels&&q.optionLabels[user])||String.fromCharCode(65+user)):'Belum dijawab'):(user||'Belum dijawab'),official=q.type==='choice'?q.answerLabel:q.answerText;return `<details class="review-item ${ok?'ok':'bad'}"><summary>Nomor ${q.number} - ${status}</summary><div class="review-body">${escapeHtml(q.prompt)}${q.passage?'\n\n'+escapeHtml(q.passage):''}\n\nJawaban Anda: ${escapeHtml(String(userLabel))}\n${q.manualReview?'Kriteria penilaian':q.extra?'Kunci latihan':'Kunci resmi'}: ${escapeHtml(String(official))}</div></details>`}).join('');area.scrollIntoView({behavior:'smooth',block:'start'})}catch(err){console.error(err);area.innerHTML='<div class="card">Tinjauan soal gagal dimuat.</div>'}}
async function renderExamMistakes(){
 const stored=loadStored(),mistakes=stored.mistakes||{},items=Object.values(mistakes).filter(m=>!m.resolved).sort((a,b)=>(a.section||'').localeCompare(b.section||'')||a.number-b.number),area=$('#reviewArea');
 if(!items.length){area.className='review-list';area.innerHTML='<div class="card"><strong>Bank Kesalahan Ujian kosong.</strong><p class="muted">Soal yang salah akan tersimpan di perangkat sampai berhasil dijawab benar dua kali.</p></div>';return}
 area.className='review-list';area.innerHTML='<div class="card">Memuat Bank Kesalahan Ujian...</div>';
 try{const code=state.packageCode,p=await ensurePackage(code);if(state.packageCode!==code)return;const qmap=new Map(questionBank(p).map(q=>[`${q.section}:${q.number}`,q]));area.innerHTML=`<div class="card mistake-bank-head"><div><strong>错题本 · Bank Kesalahan Ujian</strong><p class="muted">${items.length} soal masih perlu revisi. Data tetap tersimpan lokal di HP.</p></div></div>`+items.map(m=>{const q=qmap.get(`${m.section}:${m.number}`);if(!q)return'';const user=q.type==='choice'?(Number.isInteger(m.lastUserAnswer)?((q.optionLabels&&q.optionLabels[m.lastUserAnswer])||String.fromCharCode(65+m.lastUserAnswer)):'Belum dijawab'):(m.lastUserAnswer||'Belum dijawab'),official=q.type==='choice'?q.answerLabel:q.answerText;return `<details class="review-item bad"><summary>Nomor ${q.number} · ${sectionMeta[q.section]?.title||q.section} · salah ${m.wrongCount||1}×</summary><div class="review-body">${escapeHtml(q.prompt)}${q.passage?'\n\n'+escapeHtml(q.passage):''}\n\nJawaban terakhir: ${escapeHtml(String(user))}\n${q.extra?'Kunci latihan':'Kunci resmi'}: ${escapeHtml(String(official))}\n\nStatus revisi: perlu dijawab benar 2 kali berturut-turut untuk ditandai selesai.</div></details>`}).join('');area.scrollIntoView({behavior:'smooth',block:'start'})}catch(err){console.error(err);area.innerHTML='<div class="card">Bank kesalahan gagal dimuat.</div>'}
}
function renderSources(){const body=$('#sourceTableBody');body.innerHTML=CATALOG.packages.map(p=>`<tr><td><strong>${escapeHtml(p.code)}</strong></td><td><code>${escapeHtml(p.pdfFile)}</code></td><td><code>${escapeHtml(p.answerFile)}</code></td><td><code>${escapeHtml(p.audioFile)}</code></td><td><a href="${escapeHtml(p.pdfPath)}" target="_blank" rel="noopener noreferrer">Soal</a> · <a href="${escapeHtml(p.answerPath)}" target="_blank" rel="noopener noreferrer">Kunci</a> · <a href="${escapeHtml(p.audioPath)}" target="_blank" rel="noopener noreferrer">Audio</a></td></tr>`).join('')}
function buildMobileNav(){
 const list=$('#mobileNavList');if(!list)return;list.innerHTML='';
 const groups=[['Mulai',['dashboard','simulation']],['Belajar',['vocab','flashcards','grammar','radical','vocabQuiz','matching','vocabReview']],['Latihan ujian',['listening','reading','writing']],['Hasil dan akun',['results','sources','archive','account']]];
 const tabs=$$('.tab-btn');groups.forEach(([title,views])=>{const group=document.createElement('section');group.className='mobile-nav-group';const heading=document.createElement('h3');heading.textContent=title;group.appendChild(heading);const grid=document.createElement('div');grid.className='mobile-nav-grid';views.forEach(view=>{const tab=tabs.find(t=>t.dataset.view===view);if(!tab)return;const b=document.createElement('button');b.type='button';b.className='mobile-nav-item'+(tab.classList.contains('active')?' active':'');b.dataset.view=view;b.textContent=tab.textContent.trim();if(tab.classList.contains('active'))b.setAttribute('aria-current','page');b.onclick=()=>setView(view);grid.appendChild(b)});group.appendChild(grid);list.appendChild(group)});
 $('#mobileNavPanel')?.addEventListener('keydown',e=>{if(e.key!=='Tab')return;const controls=[$('#mobileNavClose'),...$$('.mobile-nav-item',list)].filter(Boolean);if(!controls.length)return;const first=controls[0],last=controls[controls.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}})
}
async function init(){
 const launch=$('[data-start="simulation"].btn-simulation');if(launch)launch.textContent='模拟考试 · Pilih Simulasi Ujian';
 const step=$('.quick-guide-steps > div:nth-child(2) small');if(step)step.textContent='Pilih simulasi target, paket asli, atau latihan per bagian.';
 const guide=$('.hsk-format-card .status-note');if(guide)guide.textContent='Pilih Simulasi Target untuk mengikuti jumlah dan waktu ini. Pilih Paket asli untuk mengerjakan semua soal dari berkas ujian.';
 await window.TsingshanStorage?.ready?.catch(()=>{});const select=$('#packageSelect'),levels=[...new Set(CATALOG.packages.map(p=>p.level||'HSK'))];levels.forEach(level=>{const group=document.createElement('optgroup');group.label=level.replace('HSK','HSK ');CATALOG.packages.filter(p=>(p.level||'HSK')===level).forEach(p=>{const o=document.createElement('option');o.value=p.code;o.textContent=p.code;group.appendChild(o)});select.appendChild(group)});select.value=state.packageCode;select.addEventListener('change',()=>{store();state.packageCode=select.value;resetActive();renderDashboard();renderSources();renderResults();setView('dashboard')});$$('.tab-btn').forEach(b=>b.addEventListener('click',()=>setView(b.dataset.view)));$$('[data-start]').forEach(b=>b.addEventListener('click',()=>setView(b.dataset.start)));$$('[data-go]').forEach(b=>b.addEventListener('click',()=>setView(b.dataset.go)));$('#beginSectionBtn').addEventListener('click',beginSection);$('#resumeSectionBtn').addEventListener('click',resumeSection);$('#submitSectionBtn').addEventListener('click',()=>finishSection(false));$('#mobileMenuBtn')?.addEventListener('click',openMobileNav);$('#mobileNavClose')?.addEventListener('click',closeMobileNav);$('#mobileNavBackdrop')?.addEventListener('click',e=>{if(e.target.id==='mobileNavBackdrop')closeMobileNav()});document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMobileNav()});buildMobileNav();renderDashboard();renderSources();renderResults();const hash=location.hash.slice(1);if(['dashboard','simulation','vocab','flashcards','grammar','radical','vocabQuiz','matching','vocabReview','listening','reading','writing','results','sources','archive','account'].includes(hash))setView(hash)}
window.addEventListener('beforeunload',()=>{if(state.section&&state.questions.length&&!state.submitted)store()});document.addEventListener('DOMContentLoaded',init);window.TsingshanApp={setView,ensurePackage,ensureVocabApp,ensureGrammarApp,ensureRadicalApp};
})();
