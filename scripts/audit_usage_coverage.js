#!/usr/bin/env node
'use strict';
// Coverage counts show available examples, not a claim of complete lexical review.
const path=require('path');
global.window={};
const root=path.resolve(__dirname,'..');
for(const name of ['vocabulary-data','vocabulary-usage','vocabulary-usage-hsk1','vocabulary-usage-hsk2-reviewed','vocabulary-usage-hsk3-reviewed','vocabulary-usage-hsk3-batch2','vocabulary-usage-hsk4-batch1','vocabulary-usage-hsk5-batch1','vocabulary-usage-hsk6-batch1','vocabulary-usage-hsk3-batch3','vocabulary-usage-hsk4-batch2','vocabulary-usage-hsk6-batch2','vocabulary-usage-hsk5-batch2','vocabulary-usage-hsk3-batch4','vocabulary-usage-hsk4-batch3','vocabulary-usage-hsk6-batch3','vocabulary-usage-hsk5-batch3','vocabulary-usage-hsk3-batch5','vocabulary-usage-hsk4-batch4','vocabulary-usage-hsk5-batch4','vocabulary-usage-complete'])require(path.join(root,'data',name+'.js'));
const words=window.TSINGSHAN_VOCAB_DATA.vocabulary;
const usage=window.TSINGSHAN_VOCAB_USAGE;
const errors=[];
const known=new Set(words.map(x=>x.hanzi));
for(const [word,entry] of Object.entries(usage)){
 if(!known.has(word))errors.push(`${word}: tidak ditemukan dalam daftar`);
 if(!Array.isArray(entry.uses)||entry.uses.length===0)errors.push(`${word}: contoh penggunaan kosong`);
 if(!Array.isArray(entry.related))errors.push(`${word}: data hubungan bukan daftar`);
 for(const item of entry.uses||[])if(!String(item.makna||'').trim())errors.push(`${word}: makna penggunaan kosong`);
 for(const item of entry.related||[])for(const field of ['kata','catatan'])if(!String(item[field]||'').trim())errors.push(`${word}: ${field} hubungan kosong`);
 for(const example of [...(entry.uses||[]),...(entry.related||[])]){
  for(const field of ['jenis','hanzi','pinyin','indonesia'])if(!String(example[field]||'').trim())errors.push(`${word}: ${field} kosong`);
  if(example.kata&&!example.hanzi.includes(example.kata))errors.push(`${word}: kata terkait ${example.kata} tidak ada dalam kalimat`);
  if(!example.kata&&!example.hanzi.includes(word)&&!(word==='唱歌'&&example.hanzi.includes('唱')&&example.hanzi.includes('歌')))errors.push(`${word}: kata tidak ada dalam kalimat`);
 }
}
const levels=['HSK1','HSK2','HSK3','HSK4','HSK5','HSK6'];
const summary=Object.fromEntries(levels.map(level=>{const group=words.filter(w=>w.level===level);const available=group.filter(w=>usage[w.hanzi]).length;return [level,{total:group.length,examplesAvailable:available,examplesMissing:group.length-available}]}));
console.log(JSON.stringify({total:words.length,uniqueTermsWithExamples:Object.keys(usage).length,entriesWithExamples:words.filter(w=>usage[w.hanzi]).length,entriesWithoutExamples:words.filter(w=>!usage[w.hanzi]).length,byLevel:summary,errors},null,2));
if(process.argv.includes('--missing'))for(const w of words.filter(w=>!usage[w.hanzi]))console.log(`${w.id}\t${w.hanzi}\t${w.pinyin}`);
if(errors.length)process.exitCode=1;
