#!/usr/bin/env python3
import hashlib,json,re,sys
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
LOCK=json.loads((ROOT/'data/content-lock.json').read_text(encoding='utf8'))
errors=[]
def sha(path):return hashlib.sha256(path.read_bytes()).hexdigest()
# Vocabulary invariant
vp=ROOT/LOCK['vocabulary']['file']
v=json.loads(vp.read_text(encoding='utf8'));words=v.get('vocabulary',[])
if len(words)!=LOCK['vocabulary']['total']:errors.append(f'Vocabulary total berubah: {len(words)} != {LOCK["vocabulary"]["total"]}')
ids=[x.get('id') for x in words]
if len(set(ids))!=len(ids):errors.append('ID vocabulary duplikat ditemukan')
for level,expected in LOCK['vocabulary']['counts'].items():
    got=sum(1 for x in words if x.get('level')==level)
    if got!=expected:errors.append(f'{level} berubah: {got} != {expected}')
if sha(vp)!=LOCK['vocabulary']['sha256']:errors.append('Hash vocabulary berubah. Jika revisi memang disengaja, audit lalu regenerasi content lock.')
vr=ROOT/LOCK['vocabulary']['runtimeFile']
if not vr.exists() or sha(vr)!=LOCK['vocabulary']['runtimeSha256']:errors.append('Runtime vocabulary-data.js berbeda dari content lock')
# V9: the very first ZIP (V4) is the authoritative membership/order source.
master=ROOT/'audit/hsk1_hsk6_vocabulary.V4_MASTER.json'
if not master.exists():
    errors.append('Master vocabulary V4 tidak ditemukan')
else:
    mv=json.loads(master.read_text(encoding='utf8')).get('vocabulary',[])
    if len(mv)!=len(words):errors.append(f'Jumlah vocabulary berbeda dari master V4: {len(words)} != {len(mv)}')
    else:
        immutable_fields=('id','level','number','hanzi','sourcePage')
        for i,(a,b) in enumerate(zip(mv,words),1):
            for field in immutable_fields:
                if a.get(field)!=b.get(field):
                    errors.append(f'Vocab baris {i} field {field} berbeda dari master V4')
                    break
            if errors and errors[-1].startswith(f'Vocab baris {i} '):break
# Exam invariant
actual={p.stem:p for p in (ROOT/'data/exams').glob('*.js') if p.stem.startswith(('H3','H4','H5','H6'))}
expected=set(LOCK['exams'])
if set(actual)!=expected:errors.append(f'Daftar paket ujian berubah. hilang={sorted(expected-set(actual))}, tambahan={sorted(set(actual)-expected)}')
for code,meta in LOCK['exams'].items():
    p=ROOT/meta['file']
    if not p.exists():continue
    if sha(p)!=meta['sha256']:errors.append(f'Isi soal paket {code} berubah (SHA-256 mismatch)')
    text=p.read_text(encoding='utf8')
    m=re.search(r'\["([A-Z0-9]+)"\]=(\{.*\});\s*$',text,re.S)
    if not m:errors.append(f'Format {code} tidak valid');continue
    try:d=json.loads(m.group(2))
    except Exception as e:errors.append(f'JSON exam {code} invalid: {e}');continue
    if len(d.get('questions',[]))!=meta['questions']:errors.append(f'Jumlah soal {code} berubah')
    if str(code).startswith('H6'):errors.append('Ujian HSK6 tidak diizinkan dalam build ini')
if sum(x['questions'] for x in LOCK['exams'].values())!=LOCK['examTotalQuestions']:errors.append('Lock total soal tidak konsisten')
# Grammar sanity (can only change intentionally)
gp=ROOT/LOCK['grammar']['file'];g=json.loads(gp.read_text(encoding='utf8'))
if len(g.get('patterns',[]))!=LOCK['grammar']['patterns']:errors.append('Jumlah pola grammar berubah')
if sum(len(x.get('examples',[])) for x in g.get('patterns',[]))!=LOCK['grammar']['examples']:errors.append('Jumlah contoh grammar berubah')
if sha(gp)!=LOCK['grammar']['sha256']:errors.append('Hash grammar berubah; review sumber/contoh lalu regenerasi content lock jika disengaja')
gr=ROOT/LOCK['grammar']['runtimeFile']
if not gr.exists() or sha(gr)!=LOCK['grammar']['runtimeSha256']:errors.append('Runtime grammar-data.js berbeda dari content lock')
if errors:
    print('CONTENT VALIDATION FAILED')
    for e in errors:print('-',e)
    sys.exit(1)
print(f'OK: {len(expected)} paket HSK3-5 / {LOCK["examTotalQuestions"]} soal; {len(words)} kosakata HSK1-6; {LOCK["grammar"]["patterns"]} pola grammar.')
