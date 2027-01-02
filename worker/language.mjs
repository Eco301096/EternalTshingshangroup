import idx from './public-index.json' with {type:'json'};
import {exact,validText,ApiError} from './protocol.mjs';

const isHan=/\p{Script=Han}/u;
const size=s=>[...s].length;
const nonempty=(s,n=500)=>validText(s) && s.trim() && size(s)<=n;
const valid=v=>{if(!v)throw new ApiError(502,'INVALID_RESULT','Hasil analisis tidak lengkap. Gunakan kamus lokal.');};
const list=(a,n)=>Array.isArray(a)&&a.length<=n;
const direct=(map,key)=>Object.hasOwn(map,key)?map[key]:undefined;
const local=h=>direct(idx.words,h)||direct(idx.words,direct(idx.variants,h));
const blank=(text,start,kind)=>({text,start,end:start+size(text),kind,important:false,pinyin:null,syllables:[],wordType:null,
  meanings:[],examples:[],hskLevel:null,hskVersion:null,sources:[],verificationStatus:'needs_review'});
const localSource=id=>({id,type:'local',revision:idx.revision});
const aiSource='gemini-v1';
const readings=p=>p.toLowerCase().normalize('NFD').replace(/[^a-z]/g,'');
function fromLocal(surface,start,rows){
  const [,pinyin,pos]=rows[0], single=rows.length===1 && !/[,/，]/.test(pinyin);
  const syllables=single?pinyin.split(/[\s'’·-]+/):[];
  return {...blank(surface,start,'word'),important:true,pinyin:single?pinyin:null,
    syllables:syllables.length===size(surface)?syllables:[],wordType:pos,
    meanings:rows.map(([id,pinyin,wordType,idText])=>({id,pinyin,wordType,idText,selected:single})),
    examples:rows.map(([sense,,,,zh,pinyin,idText])=>({sense,zh,pinyin,idText})),sources:rows.map(r=>r[0])};
}
function plain(text,offset=0) {
  let i=offset;
  return (text.match(/[\p{L}\p{M}]+|\s+|\p{N}+|[^\p{L}\p{M}\s\p{N}]+/gu)||[]).map(x=>{
    const kind=/^\s/u.test(x)?'space':/^\p{N}/u.test(x)?'number':/^\p{P}/u.test(x)?'punctuation':/^\p{L}/u.test(x)?'word':'other';
    const t=blank(x,i,kind);i=t.end;return t;
  });
}
function envelope(req) {
  const {requestId,direction,mode,sourceText}=req;
  return {version:1,requestId,direction,mode,sourceText};
}
export function dictionary(req){
  if(req.mode!=='word'||req.checkGrammar||req.context||req.sourceText!==req.sourceText.trim())return null;
  const {direction,sourceText,script}=req,reverse=direction==='id-zh';
  const pair=reverse?direct(idx.reverse,sourceText.toLowerCase()):null;
  const rows=local(reverse?pair?.[0]:sourceText);
  if(!rows)return null;
  const translation=reverse?pair[script==='Hant'?1:0]:[...new Set(rows.map(r=>r[3]))].join(' atau ');
  const token=fromLocal(reverse?translation:sourceText,0,rows);
  return {...envelope(req),translation,
    sentences:[{start:0,end:size(sourceText),text:sourceText,targetStart:0,targetEnd:size(translation),translation,pinyin:token.pinyin}],
    tokens:reverse?plain(sourceText):[token],targetTokens:reverse?[token]:[],
    grammar:[],corrections:[],abbreviations:[],sources:token.sources.map(localSource),
    verificationStatus:'needs_review',usedAI:false,aiUnits:0};
}

// The provider returns ordered substrings, never trusted offsets, identity, HSK levels or sources.
// Compute positions from exact reconstruction, rejecting gaps, invented words and changed whitespace.
export function assemble(req,inner,model){
  valid(exact(inner,['lines','grammar','corrections']) && list(inner.lines,300) && inner.lines.length &&
    list(inner.grammar,48)&&list(inner.corrections,96));
  const reverse=req.direction==='id-zh', side=reverse?'target':'source';
  const sources=new Map([[aiSource,{id:aiSource,type:'ai',revision:model}]]);
  const sentences=[],tokens=[],targetTokens=[],abbreviations=[];
  let translation='',start=0,targetStart=0;
  for(const l of inner.lines) {
    valid(exact(l,['source','target','pinyin','words']) && nonempty(l.source,1500) && nonempty(l.target,5000) &&
      validText(l.pinyin) && size(l.pinyin)<=10000 && list(l.words,3000));
    const end=start+size(l.source),targetEnd=targetStart+size(l.target);
    valid(targetEnd<=6000 && end<=1500);
    const zh=reverse?l.target:l.source;
    if(isHan.test(zh))valid(nonempty(l.pinyin,10000) && !isHan.test(l.pinyin));
    if(reverse)tokens.push(...plain(l.source,start));
    const out=reverse?targetTokens:tokens;
    const pieces=[...zh];
    let j=0;
    const pos=reverse?targetStart:start;
    for(const w of l.words) {
      valid(exact(w,['text','py','pos','meaning','full','example']) && nonempty(w.text,64) &&
        isHan.test(w.text) && [w.py,w.pos,w.meaning,w.full].every(validText)&&list(w.example,3));
      // Material between words is never guessed. Every Hanzi must be analyzed.
      let stop=j;
      while(stop<pieces.length && !isHan.test(pieces[stop]))stop++;
      if(stop>j)out.push(...plain(pieces.slice(j,stop).join(''),pos+j));
      valid(stop<pieces.length && pieces.slice(stop,stop+size(w.text)).join('')===w.text);
      j=stop+size(w.text);
      const syllables=w.py.trim().split(/\s+/u);
      valid(syllables.length===[...w.text].filter(c=>isHan.test(c)).length &&
        syllables.every(s=>/^[a-züāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜńňḿǹê]{1,10}$/iu.test(s)) &&
        nonempty(w.meaning) && nonempty(w.pos,60));
      const rows=local(w.text)||[];
      const entry='suggestion-'+(pos+stop);
      const localRows=rows.filter(r=>readings(r[1])===readings(w.py));
      const ex=w.example;
      valid(!ex.length|| (ex.length===3 && ex.every(x=>nonempty(x)) && ex[0].includes(w.text)));
      valid(localRows.length||ex.length);
      const t={...blank(w.text,pos+stop,w.full?'abbreviation':'word'),important:!!w.full||!localRows.length,
        wordType:w.pos,pinyin:w.py,syllables,verificationStatus:'ai_suggestion',
        meanings:[{id:entry,idText:w.meaning,selected:true}],sources:[aiSource]};
      if(ex.length)t.examples.push({sense:entry,zh:ex[0],pinyin:ex[1],idText:ex[2]});
      if(rows.length) {
        const lookup=fromLocal(w.text,t.start,rows);
        t.meanings.push(...lookup.meanings.map(m=>({...m,selected:false})));
        t.examples.push(...lookup.examples);
        t.sources.push(...lookup.sources);
        for(const id of lookup.sources)sources.set(id,localSource(id));
      }
      out.push(t);
      if(w.full){
        valid(nonempty(w.full,128)&&isHan.test(w.full)&&w.full!==w.text);
        abbreviations.push({side,start:t.start,end:t.end,short:w.text,full:w.full,pinyin:w.py,idText:w.meaning,sources:[aiSource]});
      }
    }
    if(j<pieces.length){
      const rest=pieces.slice(j).join('');valid(!isHan.test(rest));out.push(...plain(rest,pos+j));
    }
    sentences.push({text:l.source,translation:l.target,pinyin:l.pinyin||null,start,end,targetStart,targetEnd});
    start=end;targetStart=targetEnd;translation+=l.target;
  }
  valid(sentences.map(l=>l.text).join('')===req.sourceText);
  for(const [arr,text] of [[tokens,req.sourceText],...(reverse?[[targetTokens,translation]]:[])]) {
    valid(arr.map(t=>t.text).join('')===text);
    const boundaries=new Set([0]);let n=0;
    for(const part of new Intl.Segmenter('zh',{granularity:'grapheme'}).segment(text)){
      n+=size(part.segment);boundaries.add(n);
    }
    valid(arr.every(t=>boundaries.has(t.end)));
  }
  const grammar=[],corrections=[],anchors=new Map();
  for(const g of inner.grammar){
    valid(exact(g,['line','pattern','explanation','examples']) && Number.isInteger(g.line) && sentences[g.line] &&
      nonempty(g.pattern) && nonempty(g.explanation,1200) && list(g.examples,3) && g.examples.length>=2);
    const l=sentences[g.line];
    const rule={id:'rule-'+grammar.length,side,start:reverse?l.targetStart:l.start,end:reverse?l.targetEnd:l.end,
      pattern:g.pattern,explanation:g.explanation,examples:g.examples.map(e=>{
        valid(list(e,3)&&e.length===3 && e.every(x=>nonempty(x,600))&&isHan.test(e[0]));
        return {zh:e[0],pinyin:e[1],idText:e[2]};
      })};
    grammar.push(rule);
  }
  valid(req.checkGrammar||!inner.corrections.length);
  const original=[...(reverse?translation:req.sourceText)];
  for(const c of inner.corrections){
    valid(exact(c,['rule','at','original','replacement','severity','type','reason']) &&
      Number.isInteger(c.rule)&&grammar[c.rule] && Number.isInteger(c.at)&&c.at>=0 &&
      ['error','suggestion'].includes(c.severity) &&
      ['spelling','punctuation','word_choice','word_order','grammar'].includes(c.type) &&
      validText(c.original)&&validText(c.replacement)&&c.original!==c.replacement&&nonempty(c.reason,800));
    const g=grammar[c.rule], start=g.start+c.at,end=start+size(c.original);
    valid(end<=g.end && original.slice(start,end).join('')===c.original && size(c.replacement)<=500);
    valid(!corrections.some(x=>(x.start<end&&start<x.end)||(x.start===start&&x.end===end)));
    const {replacement,severity,type,reason}=c;
    corrections.push({side,start,end,original:c.original,replacement,severity,type,reason,grammarId:g.id});
  }
  return {...envelope(req),translation,tokens,targetTokens,sentences,grammar,corrections,abbreviations,
    sources:[...sources.values()],usedAI:true,aiUnits:1,verificationStatus:'ai_suggestion'};
}
