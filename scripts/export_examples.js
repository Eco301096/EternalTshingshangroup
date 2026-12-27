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

// Source rows remain separate even when the dictionary groups the same Hanzi.
const {advanced,additional}=require('../data/advanced.json');
const supplements=new Map(additional.map(w=>[w.hanzi,w]));
const csv79=[['ID','Tingkat','Nomor','Halaman','Hanzi','Tradisional','Pinyin','Kelas kata','Arti Indonesia','Status bahasa','Asal contoh','Kalimat','Pinyin kalimat','Terjemahan Indonesia']];
for (const s of advanced) {
 const shared=window.TSINGSHAN_VOCAB_USAGE[s.hanzi]||supplements.get(s.hanzi);
 // An unrelated sense cannot stand in for a specific example from this level.
 const origin=s.example?'Contoh khusus HSK 7–9':shared?'Lihat kamus untuk konteks tingkat lain':'Belum ada';
 const x=s.example||{};
 const row=[s.id,'HSK 7–9',s.number,s.sourcePage,s.hanzi,s.traditional,s.pinyin,s.pos,s.indonesia,'Perlu tinjauan',origin,x.hanzi||'',x.pinyin||'',x.indonesia||''];
 if(row.some(v=>/^[=+@-]|https?:\/\//.test(String(v))))throw Error('Periksa '+s.id);
 csv79.push(row);
}
fs.writeFileSync(path.join(root,'data','kosakata_hsk7_9.csv'),'\uFEFF'+csv79.map(row=>row.map(esc).join(',')).join('\r\n')+'\r\n','utf8');
console.log(csv79.length-1,'baris HSK 7–9');
