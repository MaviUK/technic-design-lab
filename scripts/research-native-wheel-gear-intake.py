"""Obtain a narrow official LDraw source closure without changing the live catalogue."""
import json, zipfile, pathlib, re, sys, hashlib
from collections import defaultdict
from pathlib import PurePosixPath
roots=['23798','54120','92912','10928','3648','3648b','32269']
archive=pathlib.Path(sys.argv[1]); out=pathlib.Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
def sha(v): return hashlib.sha256(v).hexdigest()
def canonical(v): return v.replace('\\','/').lower()
with zipfile.ZipFile(archive) as z:
    entries={}
    for n in z.namelist():
        k=canonical(n)
        if k.startswith('ldraw/'): k=k[6:]
        if not k.endswith('.dat') or not k.startswith(('parts/','p/')): continue
        if any(q in ('.','..','') for q in PurePosixPath(k).parts): raise ValueError('unsafe path')
        if k in entries: raise ValueError('duplicate path '+k)
        entries[k]=n
    def bundle(root):
        files={}; active=set()
        def walk(name,depth):
            if depth>48 or name in active: raise ValueError('cyclic closure '+name)
            if name in files:return
            if len(files)>4000:raise ValueError('oversized closure')
            data=z.read(entries[name])
            if len(data)>8*1024*1024: raise ValueError('oversized part')
            s=data.decode('utf-8-sig',errors='strict')
            if s.encode('utf-8')!=data: raise ValueError('unexpected text encoding '+name)
            files[name]=s;active.add(name)
            for line in s.splitlines():
                a=line.strip().split()
                if not a or a[0]!='1':continue
                if len(a)<15:raise ValueError('malformed reference')
                ref=canonical(' '.join(a[14:]))
                if ref.startswith('/') or '..' in ref.split('/'):raise ValueError('unsafe reference')
                p=next((p for p in [name.rsplit('/',1)[0]+'/'+ref,'parts/'+ref,'p/'+ref] if p in entries),None)
                if not p:raise ValueError('missing '+name+' -> '+ref)
                walk(p,depth+1)
            active.remove(name)
        walk(root,0)
        return {'root':root,'files':files}
    present={}; absent={}
    for id in roots:
        r='parts/'+id+'.dat'
        if r not in entries:
            absent[id]='No exact root in official archive';continue
        try:present[id]=bundle(r)
        except Exception as e:absent[id]=str(e)
    (out/'bundles.json').write_text(json.dumps(present,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
    (out/'intake-archive.json').write_text(json.dumps({'archiveSha256':sha(archive.read_bytes()),'models':list(present),'withheld':absent,'scope':'Official source closure acquisition only. Native anchor, compatibility and physical fit require separate verification.'},indent=2))
    print('SOURCE_CLOSURE',list(present),absent)
