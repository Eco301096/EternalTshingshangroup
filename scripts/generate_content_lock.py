#!/usr/bin/env python3
import hashlib,json,re
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
EXAMS=ROOT/'data/exams'

def sha(path):return hashlib.sha256(path.read_bytes()).hexdigest()
def exam_info(path):
    text=path.read_text(encoding='utf8')
    m=re.search(r'\["([A-Z0-9]+)"\]=(\{.*\});\s*$',text,re.S)
    if not m:raise ValueError(f'Format exam tidak dikenali: {path}')
    d=json.loads(m.group(2));return d['code'],len(d['questions'])
files=sorted(p for p in EXAMS.glob('*.js') if p.stem.startswith(('H3','H4','H5')))
ex={}
for p in files:
    code,count=exam_info(p);ex[code]={'file':str(p.relative_to(ROOT)).replace('\\','/'),'questions':count,'sha256':sha(p)}
v=json.loads((ROOT/'data/hsk1_hsk6_vocabulary.json').read_text(encoding='utf8'))
counts={k:sum(1 for x in v['vocabulary'] if x['level']==k) for k in ['HSK1','HSK2','HSK3','HSK4','HSK5','HSK6']}
g=json.loads((ROOT/'data/grammar-data.json').read_text(encoding='utf8'))
lock={'schema':1,'policy':'HSK3-5 exam package files are immutable unless the content lock is intentionally regenerated. HSK1-6 vocabulary membership, order, ID, level, number, Hanzi, and sourcePage must remain identical to the first V4 ZIP master; reviewed pinyin, English, and Indonesian corrections may change intentionally.',
'exams':ex,'examTotalQuestions':sum(x['questions'] for x in ex.values()),
'vocabulary':{'file':'data/hsk1_hsk6_vocabulary.json','runtimeFile':'data/vocabulary-data.js','total':len(v['vocabulary']),'counts':counts,'sha256':sha(ROOT/'data/hsk1_hsk6_vocabulary.json'),'runtimeSha256':sha(ROOT/'data/vocabulary-data.js')},
'grammar':{'file':'data/grammar-data.json','runtimeFile':'data/grammar-data.js','patterns':len(g['patterns']),'examples':sum(len(x['examples']) for x in g['patterns']),'sha256':sha(ROOT/'data/grammar-data.json'),'runtimeSha256':sha(ROOT/'data/grammar-data.js')}}
(ROOT/'data/content-lock.json').write_text(json.dumps(lock,ensure_ascii=False,indent=2),encoding='utf8')
print('locked exams',len(ex),'questions',lock['examTotalQuestions'],'vocab',lock['vocabulary']['total'],'grammar',lock['grammar']['patterns'])
