#!/usr/bin/env python3
"""Extract the exact source and transitive LDraw dependencies from the already
SHA-256 checked official library. Never fetch candidate-dependent paths."""
import sys, pathlib, json, hashlib, re
root=pathlib.Path(sys.argv[1]).resolve(); target=pathlib.Path(sys.argv[2])
identity='parts/10928.dat'
files={}
paths={str(p.relative_to(root)).replace('\\','/').lower():p for d in ('parts','p') for p in (root/d).rglob('*.dat')}
def walk(key):
    if key in files: return
    if key not in paths or len(files)>=300: raise ValueError('Missing or excessive source dependency: '+key)
    b=paths[key].read_bytes()
    # Text normalization matches server source bundles: UTF8, replace invalid bytes,
    # with original line endings retained (bytes decoded, not universal-newline IO).
    s=b.decode('utf-8',errors='replace')
    files[key]=s
    for line in s.splitlines():
        fields=line.strip().split()
        if not fields or fields[0]!='1': continue
        if len(fields)<15: raise ValueError('Malformed LDraw reference')
        n=' '.join(fields[14:]).replace('\\','/').lower()
        if not re.fullmatch(r'[a-z0-9._/-]+\.dat',n) or '..' in n or n.startswith('/'): raise ValueError('Invalid source dependency')
        parent=key.rsplit('/',1)[0]
        p=next((p for p in (parent+'/'+n,'parts/'+n,'p/'+n) if p in paths),None)
        if p is None: raise ValueError('Missing source dependency '+n)
        walk(p)
walk(identity)
target.parent.mkdir(parents=True,exist_ok=True)
target.write_text(json.dumps({'root':identity,'files':files},ensure_ascii=False,separators=(',',':')),encoding='utf8')
print('OFFICIAL_SMALL_GEAR_SOURCE_FILES',len(files))
