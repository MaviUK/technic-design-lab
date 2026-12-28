"""Original wide driveline component survey; inspect official source, no fit claim."""
import json, zipfile, re, pathlib, hashlib, sys
archive, parent_manifest, out = map(pathlib.Path,sys.argv[1:])
parent=json.loads(parent_manifest.read_text())
assert hashlib.file_digest(archive.open('rb'),'sha256').hexdigest()==parent['archive_sha256']
z=zipfile.ZipFile(archive)
rows=[]
for n in z.namelist():
 if not re.fullmatch(r'ldraw/parts/[^/]+\.dat',n,re.I):continue
 with z.open(n) as f: title=f.readline().decode('utf-8','replace').strip()
 if re.search(r'Technic.*(?:Axle.*(?:Connector|Joiner|Coupling|Coupler)|Connector.*Axle|Axle\s+(?:1[3-5]|1[7-9]|2[0-9])(?:\s|$))',title,re.I):
  if re.search(r'(?:Decorat|Pattern|Sticker|Shortcut|Assembly|Bendable|Flexible|Hose|with Pin|Perpendicular|Angle|Double)|~',title,re.I):continue
  rows.append({'id':pathlib.PurePosixPath(n).stem,'title':title})
print('WIDE_COUPLER_CATALOG '+json.dumps(rows,separators=(',',':')))
out.write_text(json.dumps({**parent,'models':[r['id'] for r in rows]},indent=2))
