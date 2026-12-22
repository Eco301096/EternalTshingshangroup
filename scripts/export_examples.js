'use strict';
const fs=require('fs');
const path=require('path');
const root=path.resolve(__dirname,'..');
require('./audit_usage_coverage.js');
const esc=v=>'"'+String(v??'').replaceAll('"','""')+'"';
const rows=[['ID','HSK','Hanzi','Pinyin','Arti Indonesia','Penggunaan','Kata atau frasa','Makna atau catatan','Contoh Mandarin','Pinyin kalimat','Terjemahan Indonesia']];
for(const w of window.TSINGSHAN_VOCAB_DATA.vocabulary){
 const e=window.TSINGSHAN_VOCAB_USAGE[w.hanzi];
 if(!e||!e.uses.length||!e.related.some(r=>r.jenis.toLowerCase().includes('kolokasi')))throw Error('Data belum lengkap '+w.id);
 for(const item of [...e.uses,...e.related]){
  const row=[w.id,w.level,w.hanzi,w.pinyin,w.indonesia,item.jenis,item.kata||w.hanzi,item.makna||item.catatan,item.hanzi,item.pinyin,item.indonesia];
  if(row.some(v=>!String(v||'').trim()||/^[=+@]/.test(v)||/https?:\/\//.test(v)))throw Error('Periksa '+w.id);
  rows.push(row);
 }
}
fs.writeFileSync(path.join(root,'data','contoh-penggunaan.csv'),'\uFEFF'+rows.map(row=>row.map(esc).join(',')).join('\r\n')+'\r\n','utf8');
console.log(rows.length-1,'baris contoh');
