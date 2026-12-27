/* Optional input tools. Camera files stay in this tab. Speech uses the browser's own service. */
(() => {
  'use strict';
  const md=()=>window.MD, t=(id,zh)=>md().t(id,zh);
  const el=(tag,cls,text)=>{
    const node=document.createElement(tag);
    if(cls)node.className='di-'+cls;
    if(text!=null)node.textContent=text;
    return node;
  };
  function button(text,fn,cls='btn'){
    const node=el('button',cls,text);node.type='button';node.addEventListener('click',fn);return node;
  }
  function bar(...items){const row=el('div','bar');row.append(...items);return row}
  function choice(items){
    const select=el('select','select');
    for(const [key,name] of items){const opt=el('option','',name);opt.value=key;select.append(opt)}
    select.setAttribute('aria-label',t('Bahasa pengenalan','识别语言'));
    return select;
  }
  const hint=(id,zh)=>el('p','hint',t(id,zh));
  let ocrLib,strokeTable,active;
  function loadOCR(){
    if(window.Tesseract)return Promise.resolve(window.Tesseract);
    if(!ocrLib)ocrLib=new Promise((resolve,reject)=>{
      const script=el('script');
      script.onload=()=>window.Tesseract?resolve(window.Tesseract):reject(Error('OCR'));
      script.onerror=()=>{script.remove();reject(Error('OCR'))};
      script.src='assets/vendor/tesseract.min.js';document.head.append(script);
    }).catch(e=>{ocrLib=null;throw e});
    return ocrLib;
  }
  function loadStrokes(){
    if(!strokeTable)strokeTable=fetch('data/strokes.json').then(r=>{
      if(!r.ok)throw Error(String(r.status));return r.json();
    }).then(table=>Object.entries(table).map(([zi,strokes])=>[zi,normalize(strokes)]))
      .catch(e=>{strokeTable=null;throw e});
    return strokeTable;
  }
  // Normalize using one scale for both axes so a narrow 人 and a wide 八 stay distinct.
  function normalize(lines){
    let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
    for(const [x,y,u,v] of lines){
      left=Math.min(left,x,u);right=Math.max(right,x,u);
      top=Math.min(top,y,v);bottom=Math.max(bottom,y,v);
    }
    const factor=80/Math.max(15,right-left,bottom-top),cx=(left+right)/2,cy=(top+bottom)/2;
    return lines.map(([x,y,u,v])=>[(x-cx)*factor,(y-cy)*factor,(u-cx)*factor,(v-cy)*factor]);
  }
  function matches(strokes,table){
    const lines=normalize(strokes),n=lines.length;
    if(!n)return [];
    const scores=[];
    for(const [zi,ref] of table){
      if(Math.abs(ref.length-n)>1)continue;
      const m=Math.min(ref.length,n);
      let cost=0;
      for(let i=0;i<m;i++){
        for(let k=0;k<4;k++)cost+=(ref[i][k]-lines[i][k])**2;
      }
      scores.push([cost/m+(ref.length===n?0:1200),zi]);
    }
    return scores.sort((a,b)=>a[0]-b[0]).slice(0,12).map(r=>r[1]);
  }
  function handwriting(ctx){
    const {area,say,dispose,text,update,alive}=ctx;
    area.append(hint('Tulis satu Hanzi sesuai urutan goresannya. Ketuk salah satu tebakan untuk menyusun kata. Hasil dipengaruhi arah dan jumlah goresan.','请按笔顺书写一个汉字，点选候选字即可组词。候选结果取决于笔画顺序、方向和数量。'));
    const pane=el('div','draw'),canvas=el('canvas','pad'),right=el('div','stack');
    canvas.width=canvas.height=640;
    canvas.setAttribute('aria-label',t('Bidang tulis Hanzi','手写区'));
    const c=canvas.getContext('2d'),results=el('div','results'),count=el('strong','count');
    const paths=[];let pointer=null,table=null;
    const undo=button(t('Urungkan','撤销'),()=>{paths.pop();refresh()});
    const clear=button(t('Bersihkan','清空'),()=>{paths.length=0;refresh()});
    pane.append(canvas,right);right.append(bar(count,undo,clear),results);area.append(pane);
    function paint(){
      c.clearRect(0,0,640,640);c.setTransform(6.4,0,0,6.4,0,0);
      c.lineWidth=3.1;c.strokeStyle='#064b3c';c.lineCap=c.lineJoin='round';
      for(const path of paths){
        c.beginPath();c.moveTo(...path[0]);
        if(path.length===1)c.lineTo(path[0][0]+.05,path[0][1]);
        else for(let i=1;i<path.length;i++)c.lineTo(...path[i]);
        c.stroke();
      }
      c.setTransform(1,0,0,1,0,0);
    }
    function refresh(){
      paint();results.replaceChildren();
      undo.disabled=clear.disabled=!paths.length;
      count.textContent=t(paths.length+' goresan',paths.length+' 笔');
      if(!paths.length||!table)return;
      const list=matches(paths.map(p=>[...p[0],...p[p.length-1]]),table);
      if(!list.length)say(t('Belum ada bentuk yang sesuai. Coba tulis ulang.','没有匹配的候选字，请重新书写。'));
      else say('');
      for(const zi of list)results.append(button(zi,()=>{
        text.value+=zi;paths.length=0;refresh();update();
      },'candidate'));
    }
    const point=e=>{
      const box=canvas.getBoundingClientRect();
      return [(e.clientX-box.left)*100/box.width,(e.clientY-box.top)*100/box.height].map(x=>Math.max(0,Math.min(x,100)));
    };
    canvas.onpointerdown=e=>{
      if(pointer!==null||e.button!==0||paths.length>=45)return;
      pointer=e.pointerId;canvas.setPointerCapture(pointer);
      paths.push([point(e)]);paint();
    };
    canvas.onpointermove=e=>{
      if(e.pointerId!==pointer||!paths.length)return;
      paths[paths.length-1].push(point(e));paint();
    };
    canvas.onpointerup=e=>{
      if(e.pointerId!==pointer)return;
      if(paths.length)paths[paths.length-1].push(point(e));pointer=null;refresh();
    };
    canvas.onlostpointercapture=canvas.onpointercancel=e=>{
      if(pointer!==e.pointerId)return;
      paths.pop();pointer=null;refresh();
    };
    dispose(()=>{pointer=null;paths.length=0});
    refresh();say(t('Memuat data goresan…','正在载入笔画…'));
    loadStrokes().then(data=>{if(alive()){table=data;say('');refresh()}})
      .catch(()=>say(t('Data goresan gagal dimuat. Periksa koneksi dan buka kembali.','无法载入笔画数据。请检查网络后重新打开。')));
  }
  function speech(ctx){
    const {area,say,dispose,text,update,alive,search}=ctx;
    const Recognizer=window.SpeechRecognition||window.webkitSpeechRecognition;
    if(!Recognizer){
      say(t('Pengenalan suara tidak tersedia di peramban ini. Ketik kata atau gunakan dikte papan ketik.','此浏览器不支持语音识别。请直接输入或使用键盘语音输入。'));
      return;
    }
    area.append(hint('Mikrofon aktif hanya setelah Anda menekan Mulai dan mengizinkan akses. Peramban mungkin mengirim suara ke layanan pengenalan. Pencarian otomatis dimulai saat ucapan dikenali.','点击开始并授权后才会使用麦克风。浏览器可能把音频发送给语音识别服务。识别完成后自动搜索。'));
    const langs=[['zh-CN','普通话'],['id-ID','Bahasa Indonesia']];
    const lang=choice(md().direction()==='id-zh'?langs.reverse():langs);
    let session;
    const record=button(t('Mulai','开始'),()=>{
      if(session){try{session.stop()}catch{}return}
      try{
        const rec=session=new Recognizer();
        const current=()=>session===rec&&alive();
        rec.interimResults=true;rec.continuous=false;rec.lang=lang.value;
        rec.onstart=()=>{if(current())say(t('Mendengarkan…','正在聆听…'))};
        rec.onresult=e=>{
          if(!current())return;
          const result=e.results[e.resultIndex||0], phrase=result[0].transcript.trim();
          text.value=phrase;
          if(result.isFinal&&phrase){update();search()}
        };
        rec.onerror=e=>{
          if(!current())return;
          const message={
            'not-allowed':['Akses mikrofon ditolak. Periksa izin situs.','麦克风权限已被拒绝，请检查浏览器设置。'],
            'service-not-allowed':['Layanan suara diblokir peramban.','浏览器禁止使用语音服务。'],
            'audio-capture':['Mikrofon tidak ditemukan atau sedang dipakai.','找不到麦克风或麦克风正被占用。'],
            network:['Layanan suara tidak terhubung. Periksa koneksi.','无法连接语音服务，请检查网络。'],
            'language-not-supported':['Bahasa ini tidak didukung perangkat.','设备不支持该语言。']
          }[e.error]||['Ucapan tidak terdengar jelas. Silakan ulangi.','未识别到清晰的语音，请重试。'];
          say(t(...message));idle();
        };
        rec.onend=()=>{if(current()){idle();say(t('Perekaman berhenti.','录音已停止。'));update()}};
        record.textContent=t('Berhenti','停止');lang.disabled=true;
        say(t('Menunggu izin mikrofon…','等待麦克风授权…'));rec.start();
      }catch{idle();say(t('Tidak dapat memulai mikrofon. Periksa izin peramban.','无法启动麦克风，请检查浏览器权限。'))}
    },'primary');
    function idle(){session=null;lang.disabled=false;record.textContent=t('Mulai','开始')}
    dispose(()=>{const rec=session;idle();try{rec?.abort()}catch{}});
    area.append(bar(lang,record));
  }
  function ocr(ctx){
    const {area,say,dispose,text,update,alive}=ctx;
    area.append(hint('Pilih foto atau tangkapan layar yang jelas. Gambar diproses di perangkat. Mesin dan model bahasa diunduh lewat internet saat diperlukan. Koreksi hasil sebelum mencari.','请选择清晰的照片或截图。图片在本机处理，识别引擎和语言模型按需联网下载。请核对识别结果后再搜索。'));
    const lang=choice([['chi_sim+ind','中文 + Indonesia'],['chi_sim','简体中文'],['ind','Bahasa Indonesia']]);
    const file=el('input','file'),preview=el('img','preview'),progress=el('progress','progress');
    file.type='file';file.accept='image/png,image/jpeg,image/webp,image/bmp';
    file.setAttribute('aria-label',t('Pilih gambar','选择图片'));
    preview.hidden=progress.hidden=true;preview.alt=t('Pratinjau gambar','图片预览');progress.max=1;
    progress.setAttribute('aria-label',t('Progres pengenalan','识别进度'));
    let url,worker,job=0,timer;
    const clearPreview=()=>{if(url)URL.revokeObjectURL(url);url=null;preview.hidden=true};
    const stop=()=>{
      job++;clearTimeout(timer);worker?.terminate();worker=null;
      file.disabled=lang.disabled=false;start.disabled=preview.hidden;
      cancel.hidden=progress.hidden=true;
    };
    const cancel=button(t('Batalkan','取消'),()=>{stop();say(t('Pengenalan dibatalkan.','识别已取消。'))});
    const start=button(t('Baca gambar','识别图片'),async()=>{
      const current=++job, valid=()=>alive()&&job===current;
      const failed=()=>{
        if(!valid())return;
        stop();say(t('Gambar gagal dibaca. Pastikan mesin OCR dapat diunduh, lalu coba lagi dengan gambar yang lebih kecil.','图片识别失败。请确认能下载识别引擎，并尝试更小的图片。'));
      };
      start.disabled=file.disabled=lang.disabled=true;cancel.hidden=progress.hidden=false;
      progress.removeAttribute('value');say(t('Menyiapkan pengenalan teks…','正在准备文字识别…'));
      timer=setTimeout(failed,120000);
      try{
        const Tesseract=await loadOCR();
        if(!valid())return;
        const instance=await Tesseract.createWorker(lang.value,1,{
          logger:info=>{
            if(!valid())return;
            if(info.status==='recognizing text'){
              progress.value=info.progress||0;say(t('Membaca gambar…','正在识别图片…'));
            }else if(info.status==='loading language traineddata')say(t('Memuat model bahasa…','正在加载语言模型…'));
          },errorHandler:failed
        });
        if(!valid()){instance.terminate();return}
        worker=instance;
        const image=el('canvas');
        const ratio=Math.min(1,2400/Math.max(preview.naturalWidth,preview.naturalHeight));
        image.width=Math.max(1,Math.round(preview.naturalWidth*ratio));
        image.height=Math.max(1,Math.round(preview.naturalHeight*ratio));
        const g=image.getContext('2d');g.fillStyle='white';g.fillRect(0,0,image.width,image.height);
        g.drawImage(preview,0,0,image.width,image.height);
        const result=await worker.recognize(image);
        if(!valid())return;
        text.value=result.data.text.trim().replace(/([\u3400-\u9fff]) +(?=[\u3400-\u9fff])/g,'$1');
        say(text.value?t('Teks terbaca. Pilih sebagian teks untuk mencari kata tertentu.','已识别文字。可选择其中一部分进行搜索。'):t('Teks tidak terbaca. Coba potong gambar atau ganti bahasa.','未识别到文字，请裁剪图片或更换语言。'));
        update();stop();
      }catch{failed()}
    },'primary');
    cancel.hidden=start.disabled=true;
    file.onchange=()=>{
      clearPreview();start.disabled=true;say('');
      const img=file.files[0];if(!img)return;
      if(!/^image\/(jpeg|png|webp|bmp)$/.test(img.type)||img.size>16*1024*1024){
        say(t('Gunakan gambar JPG, PNG, BMP atau WebP hingga 16 MB.','请使用不超过 16 MB 的 JPG、PNG、BMP 或 WebP 图片。'));return;
      }
      preview.onerror=()=>{clearPreview();say(t('Format gambar tidak terbaca.','图片格式无法读取。'))};
      preview.onload=()=>{preview.hidden=start.disabled=false};
      url=URL.createObjectURL(img);preview.src=url;
    };
    dispose(()=>{stop();clearPreview()});
    area.append(file,preview,bar(lang,start,cancel),progress);
  }
  function open(mode){
    const tool={draw:handwriting,mic:speech,ocr}[mode];if(!tool)return;
    active?.close();
    const dialog=active=el('dialog','dialog'),area=el('div','stack'),status=el('p','status');
    const heading=el('h2','title',t(...({
      draw:['Tulis Hanzi','手写输入'],mic:['Pencarian suara','语音搜索'],ocr:['Baca gambar','图片识字']
    })[mode]));
    heading.id='di-heading';dialog.setAttribute('aria-labelledby',heading.id);
    const top=el('div','head'),closer=button('×',()=>dialog.close(),'close');
    closer.setAttribute('aria-label',t('Tutup','关闭'));top.append(heading,closer);
    status.setAttribute('role','status');
    const output=el('label','label',t('Teks yang bisa diedit','可编辑文本')),text=el('textarea','text');
    text.rows=mode==='ocr'?4:2;text.placeholder=t('Ketik atau pilih teks di sini','在此输入或选择文字');
    output.append(text);
    const selected=()=>text.value.slice(text.selectionStart,text.selectionEnd).trim()||text.value.trim();
    const actions=el('div','bar'),hits=el('div','stack'),alive=()=>dialog.open&&dialog===active;
    const say=message=>{if(alive())status.textContent=message};
    const search=()=>{const term=selected();if(term){dialog.close();md().query(term)}};
    const copy=button(t('Salin','复制'),()=>md().copy(selected()));
    const go=button(t('Cari','搜索'),search,'primary');
    const clear=button(t('Kosongkan','清除'),()=>{text.value='';update();text.focus()});
    actions.append(go,copy,clear);
    let debounce,tasks=[];
    function update(){
      clearTimeout(debounce);
      const term=selected();copy.disabled=go.disabled=clear.disabled=!term;
      hits.replaceChildren();if(!term)return;
      debounce=setTimeout(()=>{
        if(!alive())return;
        const words=md().segment(term.slice(0,1500))||[];
        const all=md().words?.()||[],lower=term.toLowerCase();
        if(!words.length&&lower.length>1){
          const tokens=new Set(lower.split(/[^a-z-]+/).filter(x=>x.length>2));
          for(const w of all){
            const meanings=(w.indonesia||'').toLowerCase().split(/[,;/]/).map(s=>s.trim());
            if(meanings.includes(lower))words.unshift(w);
            else if(meanings.some(gloss=>tokens.has(gloss)))words.push(w);
          }
        }
        const seen=new Set();
        const unique=words.filter(w=>w?.hanzi&&!seen.has(w.hanzi)&&seen.add(w.hanzi));
        if(!unique.length)return;
        hits.append(el('strong','',t('Kosakata yang dikenali','识别出的词语')));
        let i=0;
        function more(){
          for(const w of unique.slice(i,i+10)){
            const item=el('div','match');
            const detail=button(w.hanzi+'  '+(w.pinyin||''),()=>{dialog.close();md().open(w)},'word');
            if(w.indonesia)detail.append(el('small','gloss',w.indonesia));
            item.append(detail);
            if(window.Personal?.save)item.append(button(t('＋ Catatan','＋ 笔记'),()=>{
              dialog.close();window.Personal.save(w,'note');
            }));
            hits.append(item);
          }
          i+=10;
          if(i<unique.length){const next=button(t('Lihat lagi','查看更多'),()=>{next.remove();more()});hits.append(next)}
        }
        more();
      },180);
    }
    text.oninput=text.onselect=text.onkeyup=text.onpointerup=update;
    dialog.addEventListener('close',()=>{
      if(active===dialog)active=null;
      clearTimeout(debounce);tasks.forEach(fn=>fn());dialog.remove();
    });
    dialog.append(top,area,status,output,actions,hits);
    document.body.append(dialog);dialog.showModal();
    tool({area,say,alive,dispose:fn=>tasks.push(fn),text,update,search});update();
  }
  window.DictInput={open};
})();
