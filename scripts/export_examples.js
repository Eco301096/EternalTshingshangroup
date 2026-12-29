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
const {advanced,additional}=require('../data/advanced.json');
const supplements=new Map(additional.map(w=>[w.hanzi,w]));
const csv79=[['ID','Tingkat','Nomor','Halaman','Hanzi','Tradisional','Pinyin','Kelas kata','Arti Indonesia','Status bahasa','Asal contoh','Kalimat','Pinyin kalimat','Terjemahan Indonesia','Sinonim kontekstual','Antonim kontekstual','Cakupan relasi','Frasa atau kolokasi']];
for (const s of advanced) {
 const shared=window.TSINGSHAN_VOCAB_USAGE[s.hanzi]||supplements.get(s.hanzi);
 const origin=s.exampleFrom==='existing'?'Contoh lintas tingkat':'Contoh khusus HSK 7–9';
 const x=s.example;
 if(!x?.hanzi?.includes(s.hanzi)||!x.indonesia?.trim()||!x.pinyin?.trim())throw Error('Contoh '+s.id);
 const relations=[...(shared?.related||[]),...(s.related||[])];
 const list=type=>relations.filter(r=>r.jenis.startsWith(type)).map(r=>r.kata).join(' / ');
 const scope=shared?'Relasi pada lema lintas tingkat, cocokkan maknanya':'Relasi pada lema tingkat lanjut';
 const row=[s.id,'HSK 7–9',s.number,s.sourcePage,s.hanzi,s.traditional,s.pinyin,s.pos,s.indonesia,'Perlu tinjauan bahasa',origin,x.hanzi,x.pinyin,x.indonesia,list('Sinonim'),list('Antonim'),scope,relations.filter(r=>/^(Frasa|Kolokasi)/.test(r.jenis)).map(r=>r.kata).join(' / ')];
 if(row.some(v=>/^[=+@-]|https?:\/\//.test(String(v))))throw Error('Periksa '+s.id);
 csv79.push(row);
 rows.push([s.id,'HSK 7–9',s.hanzi,s.pinyin,s.indonesia,s.pos,s.hanzi,origin,x.hanzi,x.pinyin,x.indonesia]);
 // Keep cross-level relations with their own source. Distinct readings need distinct examples.
 for(const r of s.related||[]){
  if(!r.hanzi.includes(r.kata)||!r.catatan||!r.indonesia||!r.pinyin)throw Error('Relasi '+s.id);
  rows.push([s.id,'HSK 7–9',s.hanzi,s.pinyin,s.indonesia,r.jenis,r.kata,r.catatan,r.hanzi,r.pinyin,r.indonesia]);
 }
}
for(const [file,table] of [['kosakata_hsk7_9.csv',csv79],['contoh-penggunaan.csv',rows]]){
 if(table.some(row=>row.length!==table[0].length||row.some(v=>/^[=+@-]|https?:\/\//.test(String(v)))))throw Error(file);
 fs.writeFileSync(path.join(root,'data',file),'\uFEFF'+table.map(row=>row.map(esc).join(',')).join('\r\n')+'\r\n','utf8');
 console.log(file,table.length-1,'baris data');
}
