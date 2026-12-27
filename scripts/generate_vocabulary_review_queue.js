#!/usr/bin/env node
'use strict';
// Laporan per entri adalah antrian pemeriksaan, bukan bukti mutu linguistik.
const fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'..');
global.window={};
for(const name of ['vocabulary-data','vocabulary-usage-complete'])require(path.join(root,'data',name+'.js'));
const words=window.TSINGSHAN_VOCAB_DATA.vocabulary,usage=window.TSINGSHAN_VOCAB_USAGE;
const q=value=>'"'+String(value??'').replace(/"/g,'""')+'"';
const rows=[['id','tingkat','hanzi','pinyin','arti_indonesia_saat_ini','contoh_penggunaan_ada','kelas_kata_tercatat','contoh_sinonim_ada','contoh_antonim_ada','contoh_kolokasi_ada','status_kelengkapan_makna_dan_kelas','catatan']];
for(const w of words){
 const entry=usage[w.hanzi],uses=entry?.uses||[],related=entry?.related||[];
 const has=kind=>related.some(item=>String(item.jenis||'').toLowerCase().includes(kind));
 rows.push([w.id,w.level,w.hanzi,w.pinyin,w.indonesia,uses.length?'ya':'belum',Array.from(new Set(uses.map(item=>item.jenis))).join('; '),has('sinonim')?'ya':'belum ditinjau',has('antonim')?'ya':'belum ditinjau',has('kolokasi')?'ya':'belum','belum diverifikasi menyeluruh',entry?'Kehadiran contoh bukan jaminan semua kelas, makna, atau hubungan sudah lengkap.':'Contoh penggunaan belum tersedia.']);
}
const file=path.join(root,'data','antrian-audit-kosakata.csv');
fs.writeFileSync(file,rows.map(row=>row.map(q).join(',')).join('\n')+'\n','utf8');
console.log('Ditulis '+(rows.length-1)+' entri ke data/antrian-audit-kosakata.csv');
