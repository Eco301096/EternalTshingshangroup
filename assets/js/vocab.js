(function(){
'use strict';
if(window.VocabApp) return;

const VD=window.TSINGSHAN_VOCAB_DATA;
if(!VD||!Array.isArray(VD.vocabulary)) throw new Error('Data kosakata tidak tersedia.');

const WORDS=VD.vocabulary;
const USAGE=window.TSINGSHAN_VOCAB_USAGE||{};
const EXPECTED_COUNTS={HSK1:150,HSK2:151,HSK3:300,HSK4:600,HSK5:1300,HSK6:2500};
const MAP=new Map(WORDS.map(w=>[w.id,w]));
const WORDS_BY_LEVEL=new Map();
for(const w of WORDS){
  if(!WORDS_BY_LEVEL.has(w.level)) WORDS_BY_LEVEL.set(w.level,[]);
  WORDS_BY_LEVEL.get(w.level).push(w);
}

// Fail visibly if a future build accidentally drops vocabulary from the V4 master dataset.
for(const [level,count] of Object.entries(EXPECTED_COUNTS)){
  if((WORDS_BY_LEVEL.get(level)||[]).length!==count){
    throw new Error(`Integritas kosakata gagal: ${level} harus ${count} entri.`);
  }
}
if(WORDS.length!==5001) throw new Error(`Integritas kosakata gagal: total harus 5.001, ditemukan ${WORDS.length}.`);

const KEY='tsingshan_vocab_hsk16_v2'; // Pertahankan progres pengguna versi sebelumnya.
let data=load(),flashList=[],fi=0,gridPage=0,quiz=null,match=null,matchTimer=null,flashGame=null,popoverOpen=false,initialized=false,toastTimer=null;

function load(){
  try{return Object.assign({level:'HSK1',vocabViewLevel:'HSK1',mastery:{},errors:{},history:[]},JSON.parse(window.TsingshanStorage.getLocal(KEY)||'{}'))}
  catch{return {level:'HSK1',vocabViewLevel:'HSK1',mastery:{},errors:{},history:[]}}
}
function save(){try{window.TsingshanStorage.setLocal(KEY,JSON.stringify(data));window.TsingshanStorage?.backupKey(KEY)}catch{}}
function $(s){return document.querySelector(s)}
function words(level=data.level){return WORDS_BY_LEVEL.get(level)||[]}
function viewWords(level){return level==='ALL'?WORDS:words(level)}
function pageSize(){const n=Number($('#vocabPageSize')?.value||150);return Number.isFinite(n)&&n>0?n:150}
function shuffle(a){a=[...a];for(let i=a.length-1;i;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function toast(m){const el=document.getElementById('toast');if(!el)return;el.textContent=m;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2200)}
function speak(t,mode='teacher'){if(!window.MandarinTeacher){toast('Perangkat tidak mendukung pembacaan Mandarin.');return}mode==='normal'?MandarinTeacher.normal(t):MandarinTeacher.teacher(t)}
function err(w,src){if(!w)return;const e=data.errors[w.id]||{count:0,sources:[],streak:0,last:0};e.count++;e.streak=0;e.last=Date.now();if(!e.sources.includes(src))e.sources.push(src);data.errors[w.id]=e;save()}
function right(w){if(!w)return;const e=data.errors[w.id];if(!e)return;e.streak=(e.streak||0)+1;if(e.streak>=2)delete data.errors[w.id];else data.errors[w.id]=e;save()}
function setStudyLevel(level){if(!WORDS_BY_LEVEL.has(level))level='HSK1';data.level=level;save();['#vqLevel','#matchLevel','#reviewLevel','#fcLevel'].forEach(s=>{const el=$(s);if(el)el.value=level})}
function setVocabViewLevel(level){if(level!=='ALL'&&!WORDS_BY_LEVEL.has(level))level='HSK1';data.vocabViewLevel=level;save();const el=$('#vocabLevel');if(el)el.value=level}
function currentFlash(){return flashList[fi]}

function normalizeText(value){
  return String(value??'').trim().toLocaleLowerCase('id-ID').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ');
}
function pinyinAliases(value){
  const original=String(value??'').trim().toLowerCase();
  const toneMap={'ā':'a','á':'a','ǎ':'a','à':'a','ē':'e','é':'e','ě':'e','è':'e','ī':'i','í':'i','ǐ':'i','ì':'i','ō':'o','ó':'o','ǒ':'o','ò':'o','ū':'u','ú':'u','ǔ':'u','ù':'u','ǖ':'ü','ǘ':'ü','ǚ':'ü','ǜ':'ü'};
  const noTone=[...original].map(c=>toneMap[c]||c).join('');
  return `${original} ${noTone} ${noTone.replace(/ü/g,'v')} ${noTone.replace(/ü/g,'u')}`.replace(/\s+/g,' ');
}
function matchesSearch(w,q,mode){
  if(!q)return true;
  if(mode==='hanzi') return String(w.hanzi||'').includes(q.trim());
  if(mode==='pinyin') return normalizeText(pinyinAliases(w.pinyin)).includes(normalizeText(q));
  if(mode==='indonesia') return normalizeText(w.indonesia).includes(normalizeText(q));
  return String(w.hanzi||'').includes(q.trim()) || normalizeText(pinyinAliases(w.pinyin)).includes(normalizeText(q)) || normalizeText(w.indonesia).includes(normalizeText(q));
}
function updateSearchPlaceholder(){
  const input=$('#vocabSearch'),mode=$('#vocabSearchMode')?.value||'hanzi';if(!input)return;
  const placeholders={hanzi:'Masukkan Hanzi, mis. 爱',pinyin:'Masukkan pinyin, mis. ai atau ài',indonesia:'Masukkan arti Indonesia, mis. cinta',all:'Cari Hanzi, pinyin, atau arti Indonesia'};
  input.placeholder=placeholders[mode];
}

function renderWordGrid(){
  const host=$('#vocabWordGrid'),range=$('#vocabGridRange'),pageLabel=$('#vocabGridPage'),jump=$('#vocabPageJump'),prev=$('#vocabGridPrev'),next=$('#vocabGridNext');if(!host)return;
  const size=pageSize(),pages=Math.max(1,Math.ceil(flashList.length/size));
  gridPage=Math.max(0,Math.min(gridPage,pages-1));
  const start=gridPage*size,end=Math.min(start+size,flashList.length),pageItems=flashList.slice(start,end);host.innerHTML='';
  if(!pageItems.length){
    const empty=document.createElement('div');empty.className='empty-card';empty.textContent='Tidak ada kosakata yang cocok. Coba ubah tingkat, jenis pencarian, kata pencarian, atau filter.';host.appendChild(empty);
  }else{
    const allLevels=($('#vocabLevel')?.value||data.vocabViewLevel)==='ALL';
    pageItems.forEach((w,offset)=>{
      const index=start+offset,b=document.createElement('button');b.type='button';b.className='vocab-word';
      if(popoverOpen&&index===fi)b.classList.add('current');if(data.mastery[w.id])b.classList.add('mastered');if(data.errors[w.id])b.classList.add('error');
      const hanzi=document.createElement('span');hanzi.className='vocab-word-hanzi';hanzi.textContent=w.hanzi;b.appendChild(hanzi);
      if(allLevels){const lv=document.createElement('span');lv.className='vocab-word-level';lv.textContent=w.level.replace('HSK','');b.appendChild(lv)}
      b.title=`${w.level} · ${w.hanzi} · ${w.pinyin} · ${w.indonesia||''}`;
      b.setAttribute('aria-label',`${w.level}, ${w.hanzi}, ${w.pinyin}, ${w.indonesia||''}`);
      b.setAttribute('role','listitem');
      b.onclick=()=>{fi=index;popoverOpen=true;renderFlash()};host.appendChild(b);
    });
  }
  if(range)range.textContent=flashList.length?`${(start+1).toLocaleString('id-ID')}-${end.toLocaleString('id-ID')} dari ${flashList.length.toLocaleString('id-ID')} kata`:'0 kata';
  if(pageLabel)pageLabel.textContent=flashList.length?`Halaman ${gridPage+1} / ${Math.ceil(flashList.length/size)}`:'Halaman 0 / 0';
  if(jump){
    const wanted=String(gridPage);const totalPages=flashList.length?Math.ceil(flashList.length/size):0;
    jump.innerHTML=totalPages?Array.from({length:totalPages},(_,i)=>`<option value="${i}">${i+1}</option>`).join(''):'<option value="0">—</option>';
    jump.value=wanted;jump.disabled=totalPages<=1;
  }
  if(prev)prev.disabled=!flashList.length||gridPage===0;if(next)next.disabled=!flashList.length||gridPage>=pages-1;
}

function closeVocabPopover(){
  popoverOpen=false;
  const popover=$('#vocabPopover'),layer=$('#vocabPopoverLayer');
  if(popover)popover.hidden=true;if(layer)layer.hidden=true;
  renderWordGrid();
}
function positionVocabPopover(){
  const popover=$('#vocabPopover'),selected=$('#vocabWordGrid .vocab-word.current');
  if(!popoverOpen||!popover||popover.hidden||!selected)return;
  if(window.innerWidth<=760){popover.style.left='';popover.style.top='';return}
  const card=selected.getBoundingClientRect(),width=popover.offsetWidth,height=popover.offsetHeight;
  const left=Math.max(16,Math.min(card.left+card.width/2-width/2,window.innerWidth-width-16));
  let top=card.bottom+15;if(top+height>window.innerHeight-16)top=Math.max(16,card.top-height-15);
  popover.style.left=`${Math.round(left)}px`;popover.style.top=`${Math.round(top)}px`;
}
function renderVocabPopover(w){
  const popover=$('#vocabPopover'),layer=$('#vocabPopoverLayer');if(!popover||!layer)return;
  if(!popoverOpen||!w){popover.hidden=true;layer.hidden=true;return}
  $('#vocabPopoverLevel').textContent=w.level.replace('HSK','HSK ');
  $('#vocabPopoverCounter').textContent=`${(fi+1).toLocaleString('id-ID')} / ${flashList.length.toLocaleString('id-ID')}`;
  $('#vocabPopoverHanzi').textContent=w.hanzi;$('#vocabPopoverPinyin').textContent=w.pinyin;
  $('#vocabPopoverEnglish').textContent=w.pos||'—';if($('#mdSee'))$('#mdSee').onclick=()=>window.MD?.open(window.MD.byId(w.id));$('#vocabPopoverIndonesia').textContent=w.indonesia||'—';
  renderUsage(w);
  $('#toneCoach').textContent=toneGuide(w.pinyin);
  popover.hidden=false;layer.hidden=false;popover.scrollTop=0;requestAnimationFrame(positionVocabPopover);
}

function renderUsage(w){
  const host=$('#vocabUsage');if(!host)return;host.innerHTML='';const entry=USAGE[w.hanzi];
  if(!entry){const note=document.createElement('p');note.className='vocab-usage-empty';note.textContent='Contoh penggunaan dan hubungan kata belum tersedia untuk entri ini.';host.appendChild(note);return}
  const details=document.createElement('details');details.className='vocab-usage';details.open=true;details.addEventListener('toggle',()=>requestAnimationFrame(positionVocabPopover));const summary=document.createElement('summary');summary.textContent='用法与例句 · Penggunaan & contoh';details.appendChild(summary);
  const explain=document.createElement('p');explain.className='vocab-usage-note';explain.textContent='Kelas kata dan padanan mengikuti konteks kalimat. Perhatikan kata yang dicetak tebal.';details.appendChild(explain);
  function addExample(item,isRelated){const card=document.createElement('article');card.className='vocab-usage-example';const title=document.createElement('strong');title.textContent=isRelated?`${item.jenis}: ${item.kata} · ${item.catatan}`:`${item.jenis} · ${item.makna}`;card.appendChild(title);const zh=document.createElement('div');zh.className='vocab-usage-hanzi';const focus=isRelated?item.kata:w.hanzi;const at=item.hanzi.indexOf(focus);if(at<0){zh.textContent=item.hanzi}else{const mark=document.createElement('strong');mark.textContent=focus;mark.style.cssText='display:inline;color:#04744c;font-size:inherit;font-family:inherit;font-weight:800;background:#dbf7e9;padding:0 .06em;border-radius:4px';zh.append(item.hanzi.slice(0,at),mark,item.hanzi.slice(at+focus.length))}card.appendChild(zh);const py=document.createElement('em');py.textContent=item.pinyin;card.appendChild(py);const id=document.createElement('p');id.textContent=item.indonesia;card.appendChild(id);if(item.source?.name){const cite=document.createElement('small');cite.className='vocab-example-source';cite.textContent=`Contoh: ${item.source.name}`;card.appendChild(cite)}const sound=document.createElement('button');sound.type='button';sound.className='btn btn-outline btn-small';sound.textContent='🔊 Dengarkan kalimat';sound.onclick=()=>speak(item.hanzi);card.appendChild(sound);details.appendChild(card)}
  (entry.uses||[]).forEach(item=>addExample(item,false));if(entry.related?.length){const heading=document.createElement('h4');heading.textContent='Kata terkait, bentuk dan kolokasi';details.appendChild(heading);entry.related.forEach(item=>addExample(item,true))}const missing=['Sinonim','Antonim'].filter(label=>!(entry.related||[]).some(item=>item.jenis.toLowerCase().includes(label.toLowerCase())));if(missing.length){const note=document.createElement('p');note.className='vocab-usage-note';note.textContent=`${missing.join(' dan ')}: belum tersedia atau belum ditinjau untuk entri ini.`;details.appendChild(note)}host.appendChild(details);
}

function renderFlash(){
  const level=$('#vocabLevel')?.value||data.vocabViewLevel||'HSK1';setVocabViewLevel(level);
  const q=($('#vocabSearch')?.value||'').trim(),mode=$('#vocabSearchMode')?.value||'hanzi',filter=$('#vocabFilter')?.value||'all';
  const base=viewWords(level);
  flashList=base.filter(w=>{
    if(!matchesSearch(w,q,mode))return false;
    if(filter==='usage')return !!USAGE[w.hanzi];
    if(filter==='mastered')return !!data.mastery[w.id];
    if(filter==='new')return !data.mastery[w.id];
    if(filter==='errors')return !!data.errors[w.id];
    return true;
  });
  fi=Math.min(fi,Math.max(0,flashList.length-1));
  if(flashList.length)gridPage=Math.floor(fi/pageSize());else gridPage=0;
  const w=currentFlash();
  const mastered=base.reduce((n,x)=>n+(data.mastery[x.id]?1:0),0);
  const errors=base.reduce((n,x)=>n+(data.errors[x.id]?1:0),0);
  const levelLabel=level==='ALL'?'HSK 1-6':level.replace('HSK','HSK ');
  const searchInfo=q?` · hasil pencarian ${flashList.length.toLocaleString('id-ID')}`:'';
  const usageCount=base.filter(x=>USAGE[x.hanzi]).length;
  $('#vocabSummary').textContent=`${levelLabel}: ${base.length.toLocaleString('id-ID')} kata tersedia${searchInfo} · ${usageCount.toLocaleString('id-ID')} memiliki contoh penggunaan · ${mastered.toLocaleString('id-ID')} dikuasai · ${errors.toLocaleString('id-ID')} perlu revisi.`;
  renderWordGrid();
  if(!w){popoverOpen=false;renderVocabPopover(null);return}
  renderVocabPopover(w);
}
function move(n){if(!flashList.length)return;fi=(fi+n+flashList.length)%flashList.length;renderFlash()}
function moveGridPage(n){if(!flashList.length)return;const pages=Math.ceil(flashList.length/pageSize());gridPage=Math.max(0,Math.min(pages-1,gridPage+n));fi=gridPage*pageSize();renderFlash()}
function mark(ok){const w=currentFlash();if(!w)return;if(ok){data.mastery[w.id]=true;right(w);toast('Ditandai sudah dikuasai.')}else{delete data.mastery[w.id];err(w,'Kartu Kosakata');toast('Masuk ke Bank Kesalahan.')}save();renderFlash()}
function distract(w,field){return shuffle(words(w.level).filter(x=>x.id!==w.id&&x[field]&&x[field]!==w[field])).slice(0,3).map(x=>x[field])}
function toneGuide(pinyin){
  const map={'ā':'1','ē':'1','ī':'1','ō':'1','ū':'1','ǖ':'1','á':'2','é':'2','í':'2','ó':'2','ú':'2','ǘ':'2','ǎ':'3','ě':'3','ǐ':'3','ǒ':'3','ǔ':'3','ǚ':'3','à':'4','è':'4','ì':'4','ò':'4','ù':'4','ǜ':'4'};
  const names={'1':'1 rata tinggi','2':'2 naik','3':'3 turun-naik','4':'4 turun tegas'};
  const groups=String(pinyin||'').toLowerCase().split(/[\s·,;\/\-]+/).filter(Boolean);
  const parts=groups.map(group=>{const tones=[...group].filter(c=>map[c]||/[1-4]/.test(c)).map(c=>names[map[c]||c]);return `${group}: ${tones.length?tones.join(' → '):'tidak bertanda'}`});
  return `声调 · Nada bertanda: ${parts.join(' · ')}. Suku kata tanpa tanda tidak selalu dapat dipastikan hanya dari ejaan.`;
}
function prepareFlashcards(){
  setStudyLevel($('#fcLevel')?.value||data.level);
  $('#fcSetup')?.classList.remove('hidden');$('#fcGame')?.classList.add('hidden');$('#fcResult').innerHTML='';
}
function startFlashcards(){
  const level=$('#fcLevel').value,count=Math.min(Number($('#fcCount').value),words(level).length);
  setStudyLevel(level);
  const items=shuffle(words(level)).slice(0,count);if(!items.length){toast('Tidak ada kosakata untuk Flash Card.');return}
  flashGame={level,items,index:0,flipped:false,direction:$('#fcDirection').value,mastered:0,review:0};
  $('#fcSetup').classList.add('hidden');$('#fcGame').classList.remove('hidden');$('#fcResult').innerHTML='';renderFlashcard();
}
function renderFlashcard(){
  const game=flashGame,w=game?.items?.[game.index];if(!game||!w)return;
  const isHanzi=game.direction==='hanzi';
  $('#fcMeta').textContent=`${game.level.replace('HSK','HSK ')} · Kartu ${game.index+1}/${game.items.length}`;
  $('#fcScore').textContent=`Dikuasai ${game.mastered} · Ulangi ${game.review}`;
  $('#fcProgress').style.width=`${(game.index+1)/game.items.length*100}%`;
  $('#fcFrontLabel').textContent=isHanzi?'汉字 · Hanzi':'印尼语 · Indonesia';$('#fcFront').textContent=isHanzi?w.hanzi:(w.indonesia||'—');
  $('#fcBackHanzi').textContent=w.hanzi;$('#fcBackPinyin').textContent=w.pinyin;$('#fcBackEnglish').textContent=w.pos||'—';$('#fcBackIndonesia').textContent=`Indonesia · ${w.indonesia||'—'}`;
  const card=$('#fcCard');card.classList.toggle('is-flipped',game.flipped);card.setAttribute('aria-pressed',String(game.flipped));
  $('#fcInstruction').textContent=game.flipped?'Nilai hafalan Anda, atau lanjut ke kartu berikutnya.':'Tekan kartu untuk membalik dan melihat jawabannya.';
  $('#fcFlip').textContent=game.flipped?'↻ Lihat pertanyaan':'↻ Balik Kartu';$('#fcPrev').disabled=game.index===0;$('#fcNext').disabled=game.index===game.items.length-1;
}
function toggleFlashcard(){if(!flashGame)return;flashGame.flipped=!flashGame.flipped;renderFlashcard()}
function moveFlashcard(delta){if(!flashGame)return;flashGame.index=Math.max(0,Math.min(flashGame.items.length-1,flashGame.index+delta));flashGame.flipped=false;renderFlashcard()}
function rateFlashcard(mastered){
  const game=flashGame,w=game?.items?.[game.index];if(!game||!w)return;
  if(mastered){data.mastery[w.id]=true;right(w);game.mastered++;toast('Bagus! Ditandai sudah hafal.')}else{delete data.mastery[w.id];err(w,'Flash Card');game.review++;toast('Masuk ke Bank Kesalahan untuk direvisi.')}
  save();
  if(game.index===game.items.length-1){finishFlashcards();return}
  game.index++;game.flipped=false;renderFlashcard();renderFlash();
}
function finishFlashcards(){
  const game=flashGame;if(!game)return;
  $('#fcGame').classList.add('hidden');$('#fcResult').innerHTML=`<h3>🎴 Flash Card selesai</h3><div class="score-big">${game.mastered}/${game.items.length}</div><p><strong>${game.mastered}</strong> kartu ditandai sudah hafal dan <strong>${game.review}</strong> kartu masuk daftar revisi.</p><button class="btn" id="fcAgain" type="button">↻ Mainkan lagi</button>`;
  $('#fcAgain').onclick=startFlashcards;renderReview();
}
function makeQ(w,type){const t=type==='mixed'?shuffle(['meaning','pinyin','hanzi','indoPinyin'])[0]:type;let prompt,field,answer,label;
  if(t==='meaning'){prompt=w.hanzi;field='indonesia';answer=w.indonesia;label='汉字 → 印尼语 · Pilih arti Bahasa Indonesia.'}
  if(t==='pinyin'){prompt=w.hanzi;field='pinyin';answer=w.pinyin;label='汉字 → 拼音 · Pilih pinyin.'}
  if(t==='hanzi'){prompt=w.indonesia;field='hanzi';answer=w.hanzi;label='印尼语 → 汉字 · Pilih Hanzi.'}
  if(t==='indoPinyin'){prompt=w.indonesia;field='pinyin';answer=w.pinyin;label='印尼语 → 拼音 · Pilih pinyin.'}
  return {w,type:t,prompt,label,answer,options:shuffle([answer,...distract(w,field)])};
}
function prepareQuiz(){setStudyLevel($('#vqLevel')?.value||data.level);$('#vqSetup').classList.remove('hidden');$('#vqExam').classList.add('hidden');$('#vqResult').innerHTML=''}
function startQuiz(customIds){const level=$('#vqLevel').value;setStudyLevel(level);let pool=customIds?customIds.map(id=>MAP.get(id)).filter(Boolean):shuffle(words(level));const count=customIds?pool.length:Math.min(Number($('#vqCount').value),pool.length);pool=pool.slice(0,count);if(!pool.length){toast('Tidak ada materi untuk kuis.');return}quiz={qs:pool.map(w=>makeQ(w,$('#vqType').value)),i:0,correct:0,answered:false};$('#vqSetup').classList.add('hidden');$('#vqResult').innerHTML='';$('#vqExam').classList.remove('hidden');renderQ()}
function renderQ(){const q=quiz?.qs?.[quiz.i];if(!q)return;quiz.answered=false;$('#vqMeta').textContent=`${q.label} · ${quiz.i+1}/${quiz.qs.length}`;$('#vqScore').textContent=`Benar ${quiz.correct}`;$('#vqProgress').style.width=`${(quiz.i+1)/quiz.qs.length*100}%`;$('#vqPrompt').textContent=q.prompt;$('#vqFeedback').className='feedback';$('#vqFeedback').innerHTML='';$('#vqNext').classList.add('hidden');const host=$('#vqOptions');host.innerHTML='';q.options.forEach((opt,i)=>{const b=document.createElement('button');b.className='option';b.type='button';b.innerHTML=`<span class="option-letter">${String.fromCharCode(65+i)}</span><span>${escapeHtml(opt)}</span>`;b.onclick=()=>answerQ(opt,b);host.appendChild(b)})}
function answerQ(opt,btn){if(quiz.answered)return;quiz.answered=true;const q=quiz.qs[quiz.i],ok=opt===q.answer;[...$('#vqOptions').children].forEach((b,i)=>{b.disabled=true;if(q.options[i]===q.answer)b.classList.add('correct')});if(ok){quiz.correct++;btn.classList.add('correct');right(q.w);$('#vqFeedback').className='feedback visible ok';$('#vqFeedback').innerHTML=`Benar: <strong>${escapeHtml(q.w.hanzi)}</strong> · ${escapeHtml(q.w.pinyin)} · ${escapeHtml(q.w.indonesia)}`}else{btn.classList.add('wrong');err(q.w,'Kuis Kosakata');$('#vqFeedback').className='feedback visible bad';$('#vqFeedback').innerHTML=`Belum tepat. Jawaban: <strong>${escapeHtml(q.answer)}</strong>`}$('#vqNext').classList.remove('hidden')}
function nextQ(){if(++quiz.i>=quiz.qs.length){const pct=Math.round(quiz.correct/quiz.qs.length*100);data.history.unshift({at:Date.now(),level:data.level,score:pct,total:quiz.qs.length});data.history=data.history.slice(0,50);save();$('#vqExam').classList.add('hidden');$('#vqResult').innerHTML=`<h3>词汇测验成绩 · Hasil Kuis Kosakata</h3><div class="score-big">${pct}/100</div><p>${quiz.correct} dari ${quiz.qs.length} jawaban benar.</p><button class="btn" id="vqAgain">再来一次 · Ulangi</button>`;$('#vqAgain').onclick=()=>startQuiz();renderReview();return}renderQ()}
function prepareMatch(){setStudyLevel($('#matchLevel')?.value||data.level);$('#matchResult').innerHTML=''}
function startMatch(){
  clearInterval(matchTimer);match=null;
  const level=$('#matchLevel').value;setStudyLevel(level);
  const mode=$('#matchMode').value,count=Number($('#matchCount').value),chosen=[],hanziSeen=new Set(),valueSeen=new Set();
  const normalize=x=>String(x||'').normalize('NFKC').trim().toLowerCase().replace(/\s+/g,' ');
  for(const w of shuffle(words(level))){
    const h=normalize(w.hanzi),v=normalize(w[mode]);
    if(!h||!v||hanziSeen.has(h)||valueSeen.has(v))continue;
    hanziSeen.add(h);valueSeen.add(v);chosen.push(w);if(chosen.length>=count)break;
  }
  if(!chosen.length){$('#matchGrid').innerHTML='<article class="card empty-card">Tidak ada pasangan yang tersedia.</article>';toast('Tidak ada pasangan untuk level ini.');return}
  const cards=[];chosen.forEach(w=>{cards.push({id:w.id,side:'h',text:w.hanzi});cards.push({id:w.id,side:'v',text:w[mode]})});
  const round=match={cards:shuffle(cards),sel:[],matched:0,score:0,time:90,deadline:Date.now()+90000,locked:false,finished:false,memory:$('#matchGameType').value==='memory'};
  $('#matchResult').innerHTML='';renderMatch();
  matchTimer=setInterval(()=>{if(match!==round||round.finished)return;round.time=Math.max(0,Math.ceil((round.deadline-Date.now())/1000));$('#matchTimer').textContent=`${String(Math.floor(round.time/60)).padStart(2,'0')}:${String(round.time%60).padStart(2,'0')}`;if(round.time<=0)finishMatch(false)},1000)
}
function renderMatch(){
  if(!match)return;const host=$('#matchGrid');host.innerHTML='';
  match.cards.forEach((c,index)=>{
    const hidden=match.memory&&!c.matched&&!match.sel.includes(c);
    const b=document.createElement('button');b.type='button';
    b.className='match-card '+(!hidden&&c.side==='h'?'hanzi ':'')+(hidden?'face-down ':'')+(c.matched?'matched ':'')+(match.sel.includes(c)?'selected ':'')+(c.wrong?'wrong ':'');
    b.textContent=hidden?'?':c.text;b.setAttribute('aria-label',hidden?`Kartu tertutup nomor ${index+1}`:String(c.text));b.disabled=Boolean(match.finished||c.matched);b.onclick=()=>pick(c);host.appendChild(b)
  });
  $('#matchScore').textContent=`Skor ${match.score}`;$('#matchTimer').textContent=`${String(Math.floor(match.time/60)).padStart(2,'0')}:${String(match.time%60).padStart(2,'0')}`
}
function pick(c){
  if(!match||match.finished||match.locked||c.matched||match.sel.includes(c))return;
  const round=match;round.sel.push(c);renderMatch();if(round.sel.length<2)return;
  round.locked=true;const[a,b]=round.sel,ok=a.id===b.id&&a.side!==b.side;
  if(ok){setTimeout(()=>{if(match!==round||round.finished)return;a.matched=b.matched=true;round.matched++;round.score+=100;right(MAP.get(a.id));round.sel=[];round.locked=false;renderMatch();if(round.matched===round.cards.length/2)finishMatch(true)},220)}
  else{a.wrong=b.wrong=true;err(MAP.get(a.id),'Pencocokan');err(MAP.get(b.id),'Pencocokan');renderMatch();setTimeout(()=>{if(match!==round||round.finished)return;a.wrong=b.wrong=false;round.score=Math.max(0,round.score-20);round.sel=[];round.locked=false;renderMatch()},520)}
}
function finishMatch(won){clearInterval(matchTimer);if(!match||match.finished)return;match.finished=true;if(won)match.score+=Math.max(0,match.time)*3;renderMatch();$('#matchScore').textContent=`Skor ${match.score}`;$('#matchResult').innerHTML=`<h3>${won?'配对完成 · Semua pasangan ditemukan':'时间到 · Waktu habis'}</h3><p>Skor akhir: <strong>${match.score}</strong>.</p>`;renderReview()}
function renderReview(){const level=$('#reviewLevel')?.value||data.level;setStudyLevel(level);const items=Object.entries(data.errors).map(([id,e])=>({w:MAP.get(id),e})).filter(x=>x.w&&x.w.level===level).sort((a,b)=>b.e.last-a.e.last);$('#reviewStats').textContent=`${items.length} kosakata perlu direvisi. Item hilang dari daftar setelah dua jawaban benar berturut-turut.`;const host=$('#reviewList');if(!items.length){host.innerHTML='<article class="card empty-card">Bank kesalahan level ini kosong.</article>';return}host.innerHTML=items.map(({w,e})=>`<article class="card review-item"><h3>${escapeHtml(w.hanzi)}</h3><strong>${escapeHtml(w.pinyin)}</strong><p>${escapeHtml(w.indonesia)}<br><span class="muted">中文 ⇄ Bahasa Indonesia</span></p><div class="review-meta"><span class="badge gold">Salah ${e.count}x</span><span class="badge blue">Benar ${e.streak||0}/2</span>${e.sources.map(s=>`<span class="badge green">${escapeHtml(s)}</span>`).join('')}</div><div class="btn-row" style="margin-top:12px"><button class="btn btn-outline btn-small" data-speak="${escapeHtml(w.id)}">老师慢读 · Guru perlahan</button></div></article>`).join('');host.querySelectorAll('[data-speak]').forEach(b=>b.onclick=()=>speak(MAP.get(b.dataset.speak)?.hanzi))}
function escapeHtml(v){return String(v??'').replace(/[&<>\"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;'}[c]))}

function init(){
  if(initialized)return;initialized=true;
  const vocabLevel=$('#vocabLevel');if(vocabLevel)vocabLevel.value=data.vocabViewLevel||data.level||'HSK1';
  ['#vqLevel','#matchLevel','#reviewLevel','#fcLevel'].forEach(s=>{if($(s))$(s).value=data.level});
  if($('#vocabPageSize'))$('#vocabPageSize').value='150';
  if($('#vocabSearchMode'))$('#vocabSearchMode').value='hanzi';
  updateSearchPlaceholder();
  $('#vocabLevel').onchange=()=>{fi=0;gridPage=0;popoverOpen=false;renderFlash()};
  $('#vocabSearchMode').onchange=()=>{updateSearchPlaceholder();fi=0;gridPage=0;popoverOpen=false;renderFlash();$('#vocabSearch')?.focus()};
  $('#vocabSearch').oninput=()=>{fi=0;gridPage=0;popoverOpen=false;renderFlash()};
  $('#vocabFilter').onchange=()=>{fi=0;gridPage=0;popoverOpen=false;renderFlash()};
  $('#vocabPageSize').onchange=()=>{fi=0;gridPage=0;popoverOpen=false;renderFlash()};
  $('#vocabGridPrev').onclick=()=>moveGridPage(-1);$('#vocabGridNext').onclick=()=>moveGridPage(1);
  $('#vocabPageJump').onchange=()=>{gridPage=Math.max(0,Number($('#vocabPageJump').value)||0);fi=gridPage*pageSize();renderFlash()};
  $('#vocabPrev').onclick=()=>move(-1);$('#vocabNext').onclick=()=>move(1);
  $('#vocabPopoverClose').onclick=closeVocabPopover;$('#vocabPopoverLayer').onclick=closeVocabPopover;
  $('#vocabSpeak').onclick=()=>currentFlash()&&speak(currentFlash().hanzi,'teacher');$('#vocabUnknown').onclick=()=>mark(false);$('#vocabMaster').onclick=()=>mark(true);
  $('#fcLevel').onchange=()=>setStudyLevel($('#fcLevel').value);$('#fcStart').onclick=startFlashcards;$('#fcCard').onclick=toggleFlashcard;$('#fcFlip').onclick=toggleFlashcard;$('#fcPrev').onclick=()=>moveFlashcard(-1);$('#fcNext').onclick=()=>moveFlashcard(1);$('#fcSpeak').onclick=()=>flashGame&&speak(flashGame.items[flashGame.index].hanzi,'teacher');$('#fcUnknown').onclick=()=>rateFlashcard(false);$('#fcMaster').onclick=()=>rateFlashcard(true);
  $('#vqLevel').onchange=()=>setStudyLevel($('#vqLevel').value);$('#vqStart').onclick=()=>startQuiz();$('#vqNext').onclick=nextQ;$('#vqSpeak').onclick=()=>quiz&&speak(quiz.qs[quiz.i].w.hanzi,'teacher');$('#vqSpeakNormal').onclick=()=>quiz&&speak(quiz.qs[quiz.i].w.hanzi,'normal');
  $('#matchLevel').onchange=()=>setStudyLevel($('#matchLevel').value);$('#matchStart').onclick=startMatch;
  $('#reviewLevel').onchange=renderReview;$('#reviewQuizBtn').onclick=async()=>{const ids=Object.keys(data.errors).filter(id=>MAP.get(id)?.level===$('#reviewLevel').value);if(!ids.length){toast('Bank kesalahan kosong.');return}await window.TsingshanApp?.setView('vocabQuiz');$('#vqLevel').value=$('#reviewLevel').value;startQuiz(ids)};
  document.addEventListener('keydown',e=>{if(!$('#vocabView')?.classList.contains('active'))return;if(e.key==='Escape'&&popoverOpen){closeVocabPopover();return}const target=e.target;if(target instanceof HTMLElement&&(target.matches('input,textarea,select,button,a')||target.isContentEditable))return;if(e.key==='ArrowLeft')move(-1);if(e.key==='ArrowRight')move(1)});
  window.addEventListener('resize',positionVocabPopover);window.addEventListener('scroll',positionVocabPopover,true);
  renderFlash();renderReview();
}

window.VocabApp={init,closePopover:closeVocabPopover,renderFlash,prepareFlashcards,prepareQuiz,prepareMatch,renderReview};
})();
