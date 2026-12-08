import json, re, sys, zipfile
from pathlib import Path
from xml.etree import ElementTree as ET

W = '{http://schemas.openxmlformats.org/wordprocessingml/2006/main}'
def content(cell):
    return ' '.join(''.join(n.text or '' for n in p.iter(W+'t')).strip() for p in cell.iter(W+'p')).strip()
def marked(cell):
    for run in cell.iter(W+'r'):
        bold = run.find(W+'rPr/'+W+'b')
        if bold is not None and bold.get(W+'val') not in ('false','0','off') and any((t.text or '').strip() for t in run.iter(W+'t')):
            return True
    return False

bank = []
for unit, path in enumerate(sys.argv[1:], 1):
    questions = []
    with zipfile.ZipFile(path) as doc:
        root = ET.fromstring(doc.read('word/document.xml'))
    for table in root.iter(W+'tbl'):
        rows = list(table.iter(W+'tr'))
        topic = re.sub(r'^UNIT\s*[–-]\s*I{1,3}\s*', '', content(rows[0].findall(W+'tc')[2])).strip()
        for row in rows[1:]:
            cells = row.findall(W+'tc')
            if len(cells)<3: continue
            num, letter, value = map(content,cells[:3])
            if num.isdigit():
                q = dict(id=f'{unit}-{num}',unit=unit,number=int(num),topic=topic,text=value,options=[],correct=[])
                questions.append(q)
            elif letter:
                key = letter[0].lower()
                assert key in 'abcd', (unit,num,letter)
                q['options'].append(dict(id=key,text=re.sub(r'^[A-D]\)\s+', '',value)))
                if marked(cells[2]) or (unit==3 and marked(cells[1])): q['correct'].append(key)
    assert [q['number'] for q in questions] == list(range(1,[100,100,90][unit-1]+1))
    for q in questions:
        assert q['correct']==['a'] and [o['id'] for o in q['options']]==list('abcd') and all(o['text'] for o in q['options']), q
        q['correct']=q['correct'][0]
    print(f'Unit {unit}: verified {len(questions)}')
    bank.extend(questions)
assert len(bank)==290
Path('src/questions.json').write_text(json.dumps(bank,ensure_ascii=False,indent=2),encoding='utf-8')
