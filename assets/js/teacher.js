(function(){
  'use strict';
  let voices=[]; let session=0;
  const preferred=[/Xiaoxiao/i,/Yunxi/i,/Ting[- ]?Ting/i,/Mei[- ]?Jia/i,/Google.*(普通话|Chinese|Mandarin)/i,/Chinese.*China/i,/Mandarin/i];
  function refresh(){if(!('speechSynthesis' in window))return;voices=speechSynthesis.getVoices().filter(v=>/^zh([_-]|$)/i.test(v.lang)||/(Chinese|Mandarin|普通话|中文)/i.test(v.name));updateStatus();}
  function best(){for(const rx of preferred){const v=voices.find(x=>rx.test(x.name));if(v)return v}return voices.find(v=>/zh-CN/i.test(v.lang))||voices[0]||null;}
  function updateStatus(){const el=document.getElementById('voiceStatus');if(el){const v=best();el.textContent=v?`普通话声音：${v.name} · Suara: ${v.name}`:'使用设备默认普通话声音 · Suara Mandarin bawaan perangkat';}}
  function chunks(text){return String(text||'').replace(/\s+/g,' ').trim().split(/(?<=[。！？!?；;，,])/).map(x=>x.trim()).filter(Boolean).flatMap(x=>x.length>52?x.match(/.{1,45}/g):[x]);}
  function run(items){
    if(!('speechSynthesis' in window)){window.dispatchEvent(new CustomEvent('mandarin-tts-error'));return;}
    speechSynthesis.cancel();session++;const token=session;let i=0;
    const next=()=>{if(token!==session||i>=items.length)return;const item=items[i++];const u=new SpeechSynthesisUtterance(item.text);u.lang='zh-CN';u.rate=item.rate;u.pitch=item.pitch||1;u.volume=1;const v=best();if(v)u.voice=v;u.onend=()=>setTimeout(next,item.pause||120);u.onerror=()=>setTimeout(next,80);speechSynthesis.speak(u);};
    setTimeout(next,60);
  }
  function teacher(text){const cs=chunks(text);const short=cs.join('').replace(/[。！？!?；;，,\s]/g,'').length<=12;const items=[];if(short){items.push({text:cs.join('。'),rate:.68,pause:420},{text:cs.join('。'),rate:.84,pause:120});}else{cs.forEach(c=>items.push({text:c,rate:.78,pause:210}));}run(items);}
  function normal(text){run(chunks(text).map(c=>({text:c,rate:.94,pause:120})));}
  function stop(){session++;if('speechSynthesis' in window)speechSynthesis.cancel();}
  refresh();if('speechSynthesis' in window)speechSynthesis.addEventListener?.('voiceschanged',refresh);
  window.MandarinTeacher={teacher,normal,stop,refresh,voiceName:()=>best()?.name||''};
})();
