#!/usr/bin/env python3
"""Synchronize reviewed fields while preserving historical V4 columns."""
import csv
import io
import json
from pathlib import Path

root = Path(__file__).resolve().parents[1]
data = root / 'data'
fixes = json.loads((data / 'vocabulary-corrections.json').read_text(encoding='utf-8'))
source = json.loads((data / 'hsk1_hsk6_vocabulary.json').read_text(encoding='utf-8'))
rows = {row['id']: row for row in source['vocabulary']}
assert len(rows) == 5001
for key, fix in fixes.items():
    row = rows[key]
    assert row['hanzi'] == fix['hanzi'], key
    row['indonesia'] = fix['indonesia']
    if 'pinyin' in fix:
        row['pinyin'] = fix['pinyin']
source.setdefault('integrity', {})['reviewedCorrectionOverlay'] = 'vocabulary-corrections.json'
payload = json.dumps(source, ensure_ascii=False, separators=(',', ':'))
outputs = {
    data / 'hsk1_hsk6_vocabulary.json': payload,
    data / 'vocabulary-data.js': 'window.TSINGSHAN_VOCAB_DATA=' + payload + ';\n',
}
for filename in ('kosakata_hsk1_6.csv', 'kosakata_hsk1_6_lengkap_v9.csv'):
    path = data / filename
    with path.open(encoding='utf-8-sig', newline='') as stream:
        lines = stream.readlines()
    header = next(csv.reader([lines[0].lstrip('\ufeff')]))
    changed = set()
    for index in range(1, len(lines)):
        row = next(csv.reader([lines[index]]))
        record = dict(zip(header, row))
        fix = fixes.get(record.get('id'))
        if not fix:
            continue
        assert record['hanzi'] == fix['hanzi']
        field = 'indonesia' if 'indonesia' in record else 'arti_indonesia'
        row[header.index(field)] = fix['indonesia']
        if 'pinyin' in fix: row[header.index('pinyin')] = fix['pinyin']
        if 'english' in header and 'english' in fix:
            row[header.index('english')] = fix['english']
        if 'status_koreksi' in header:
            row[header.index('status_koreksi')] = 'Dikoreksi audit'
        buffer = io.StringIO(newline='')
        csv.writer(buffer, lineterminator='\r\n').writerow(row)
        lines[index] = buffer.getvalue()
        changed.add(record['id'])
    assert changed == set(fixes), (filename, set(fixes) - changed)
    outputs[path] = ''.join(lines)
for path, content in outputs.items():
    encoding = 'utf-8-sig' if path.suffix == '.csv' else 'utf-8'
    with path.open('w', encoding=encoding, newline='') as stream:
        stream.write(content)
print(f'Synchronized {len(fixes)} reviewed entries across {len(outputs)} files.')
