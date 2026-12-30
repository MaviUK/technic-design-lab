"""Find original end-stopped Technic axle source roots in the pinned archive."""
import argparse, hashlib, json, pathlib, re, zipfile
p=argparse.ArgumentParser()
p.add_argument('archive')
p.add_argument('pinned_manifest')
p.add_argument('output')
a=p.parse_args()
manifest=json.loads(pathlib.Path(a.pinned_manifest).read_text())
with open(a.archive,'rb') as f:
    digest=hashlib.file_digest(f,'sha256').hexdigest()
if digest != manifest['archive_sha256']:
    raise ValueError('Exact pinned native archive mismatch')
rows=[]
with zipfile.ZipFile(a.archive) as z:
    for name in sorted(z.namelist()):
        m=re.fullmatch(r'ldraw/parts/([0-9]+[a-z]?)\.dat',name,re.I)
        if not m:
            continue
        with z.open(name) as f:
            title=f.readline(1024).decode('utf-8','replace').strip()
        if re.match(r'^0\s+[~_]*Technic\s+Axle\b',title,re.I) and re.search(r'\bStop(?:per|s)?\b',title,re.I):
            rows.append({'id':m.group(1).lower(),'title':title})
if not 2<=len(rows)<=64 or not {'24316','55013'}<={r['id'] for r in rows}:
    raise ValueError('Unexpected bounded original stopped axle source root list')
out=pathlib.Path(a.output);out.mkdir(parents=True,exist_ok=True)
(out/'roots.json').write_text(json.dumps(rows,indent=2))
(out/'manifest.json').write_text(json.dumps({'release':manifest['release'],'archive_sha256':digest,'models':[r['id'] for r in rows]}))
print('PINNED_ORIGINAL_STOPPED_AXLE_ROOTS '+json.dumps(rows,separators=(',',':')))
