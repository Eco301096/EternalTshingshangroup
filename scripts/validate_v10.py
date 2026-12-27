#!/usr/bin/env python3
from __future__ import annotations
import hashlib, json, re, subprocess, sys
from pathlib import Path
from collections import Counter

ROOT = Path(__file__).resolve().parents[1]
errors: list[str] = []
notes: list[str] = []

def fail(msg: str): errors.append(msg)
def norm(value):
    return re.sub(r'[\s。！？!?，,；;：:“”‘’"\'、（）()·.]', '', str(value or '')).lower()

def load_assigned_json(path: Path, variable_hint: str | None = None):
    text = path.read_text(encoding='utf-8')
    m = re.search(r'=(\{.*\});\s*$', text, re.S)
    if not m: raise ValueError(f'Assignment JSON tidak ditemukan: {path}')
    return json.loads(m.group(1))

def can_build(tokens: list[str], target: str) -> bool:
    ts=[norm(t) for t in tokens]
    target=norm(target)
    memo=set()
    def walk(mask:int, pos:int):
        if pos == len(target): return mask == (1<<len(ts))-1
        key=(mask,pos)
        if key in memo: return False
        memo.add(key)
        for i,t in enumerate(ts):
            if mask>>i & 1 or not t: continue
            if target.startswith(t,pos) and walk(mask|(1<<i),pos+len(t)): return True
        return False
    return walk(0,0)

# Base content lock validator.
proc=subprocess.run([sys.executable, str(ROOT/'scripts/validate_content.py')], cwd=ROOT, text=True, capture_output=True)
if proc.returncode:
    fail('validate_content.py gagal:\n'+proc.stdout+proc.stderr)
else:
    notes.append(proc.stdout.strip())

# HTML sanity.
html=(ROOT/'index.html').read_text(encoding='utf-8')
ids=re.findall(r'\bid=["\']([^"\']+)', html)
dups=[k for k,v in Counter(ids).items() if v>1]
if dups: fail(f'Duplicate HTML id: {dups}')
if 'viewport-fit=cover' not in html: fail('Meta viewport-fit=cover hilang')
for attr,path in re.findall(r'\b(src|href)=["\']([^"\']+)["\']', html):
    if path.startswith(('#','http://','https://','mailto:','data:','javascript:')): continue
    path=path.split('#',1)[0].split('?',1)[0]
    if path and not (ROOT/path).exists(): fail(f'Referensi HTML hilang: {path}')

# Catalog + package/data/media integrity.
catalog=load_assigned_json(ROOT/'data/exam-catalog.js')
packages=catalog.get('packages',[])
if len(packages)!=23: fail(f'Catalog paket {len(packages)} != 23')
if any(str(p.get('level','')).upper()=='HSK6' or str(p.get('code','')).startswith('H6') for p in packages): fail('Catalog mengandung ujian HSK6')

arrange_total=typing_total=manual_total=question_total=0
arrange_by_level=Counter(); writing_by_level=Counter()
for meta in packages:
    code=meta['code']; level=meta.get('level','?')
    for field in ('dataFile','audioPath','pdfPath','answerPath'):
        rel=meta.get(field)
        if not rel or not (ROOT/rel).is_file(): fail(f'{code}: {field} hilang: {rel}')
    pkg=load_assigned_json(ROOT/meta['dataFile'])
    qs=pkg.get('questions',[]); question_total += len(qs)
    nums=[q.get('number') for q in qs]
    if len(nums)!=len(set(nums)): fail(f'{code}: nomor soal duplikat')
    if nums != sorted(nums): fail(f'{code}: urutan nomor soal tidak naik')
    for q in qs:
        if q.get('image') and not (ROOT/q['image']).is_file(): fail(f'{code} Q{q.get("number")}: gambar hilang {q["image"]}')
        if q.get('type')=='choice':
            opts=q.get('options',[]); ans=q.get('answer')
            if not isinstance(ans,int) or ans<0 or ans>=len(opts): fail(f'{code} Q{q.get("number")}: index jawaban choice invalid')
        if q.get('section')!='writing': continue
        writing_by_level[level]+=1
        prompt=q.get('prompt','')
        is_arrange=(q.get('type')=='text' and not q.get('manualReview') and q.get('passage') and re.search(r'susun\s+(?:kata|kalimat)|susun.*kalimat',prompt,re.I))
        if is_arrange:
            arrange_total+=1; arrange_by_level[level]+=1
            tokens=re.split(r'\s+',q['passage'].strip())
            if len(tokens)<2: fail(f'{code} Q{q["number"]}: token susun kalimat kurang dari 2')
            accepted=q.get('acceptedAnswers') or [q.get('answerText','')]
            if not any(can_build(tokens,a) for a in accepted if a):
                fail(f'{code} Q{q["number"]}: kunci tidak dapat dibentuk dari token sumber')
        elif q.get('manualReview'):
            manual_total+=1
        elif q.get('type')=='text':
            typing_total+=1

if question_total!=1980: fail(f'Total soal {question_total} != 1980')
if arrange_total!=138: fail(f'Total susun kalimat {arrange_total} != 138')
if typing_total!=30: fail(f'Total input Hanzi non-arrange {typing_total} != 30')
if manual_total!=42: fail(f'Total menulis manual {manual_total} != 42')
notes.append(f'Susun kalimat terdeteksi: {arrange_total} (HSK3={arrange_by_level["HSK3"]}, HSK4={arrange_by_level["HSK4"]}, HSK5={arrange_by_level["HSK5"]}).')
notes.append(f'Jenis data soal menulis non-susun: text={typing_total}, manual review={manual_total}; tampilan disesuaikan dengan tingkat HSK.')

# CSS variables + responsive markers.
css=(ROOT/'assets/css/app.css').read_text(encoding='utf-8')
defs=set(re.findall(r'--([\w-]+)\s*:',css)); uses=set(re.findall(r'var\(--([\w-]+)',css)); undef=(uses-defs)-{'score-angle'}
if undef: fail(f'CSS variable tidak didefinisikan: {sorted(undef)}')
for marker in ('@media(max-width:720px)', '@media(max-width:900px)', '.arrange-token-bank', '.arrange-answer-zone'):
    if marker not in css: fail(f'CSS responsive/arrange marker hilang: {marker}')

# Manifest and PWA shell.
manifest=json.loads((ROOT/'manifest.webmanifest').read_text(encoding='utf-8'))
for icon in manifest.get('icons',[]):
    if not (ROOT/icon.get('src','')).is_file(): fail(f'Icon manifest hilang: {icon.get("src")}')
sw=(ROOT/'service-worker.js').read_text(encoding='utf-8')
if not re.search(r"const VERSION\s*=\s*['\"]v\d+[-\w]*['\"]",sw): fail('Versi Service Worker tidak ditemukan')
for required in ('./data/vocabulary-data.js','./data/vocabulary-usage-complete.js','./data/grammar-audit.js'):
    if required not in sw: fail(f'Data pembelajaran tidak tercantum dalam shell cache: {required}')
for rel in re.findall(r"'\./([^']+)'", sw):
    if rel and not (ROOT/rel).exists(): fail(f'Service Worker shell ref hilang: {rel}')

# JS syntax.
js_files=sorted((ROOT/'assets/js').glob('*.js'))+sorted((ROOT/'data').glob('*.js'))+[ROOT/'service-worker.js']
for js in js_files:
    r=subprocess.run(['node','--check',str(js)], text=True, capture_output=True)
    if r.returncode: fail(f'JS syntax gagal {js.relative_to(ROOT)}: {r.stderr.strip()}')

# Exam package bytes must remain identical to V9 content lock.
lock=json.loads((ROOT/'data/content-lock.json').read_text(encoding='utf-8'))
for code,meta in lock['exams'].items():
    digest=hashlib.sha256((ROOT/meta['file']).read_bytes()).hexdigest()
    if digest!=meta['sha256']: fail(f'{code}: file soal berubah dari content lock')

print('VALIDASI V10 —', 'LULUS' if not errors else 'GAGAL')
for n in notes: print('OK:',n)
if errors:
    for e in errors: print('ERROR:',e)
    sys.exit(1)
print('OK: HTML ID unik, semua media paket tersedia, manifest/PWA shell valid, CSS variable lengkap, seluruh JS lolos syntax check.')
