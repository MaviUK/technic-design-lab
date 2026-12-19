"""Publish dependency-complete, licensed LDraw text bundles for selected models."""
import argparse,collections,functools,gzip,hashlib,json,pathlib,re,urllib.request,zipfile,os,sys
a=argparse.ArgumentParser();a.add_argument('--archive');a.add_argument('--output',default='dist/ldraw');a.add_argument('--manifest',default='scripts/ldraw-priority.json');args=a.parse_args()
manifest=json.loads(pathlib.Path(args.manifest).read_text());expected=manifest['archive_sha256'];output=pathlib.Path(args.output);output.mkdir(parents=True,exist_ok=True)
if args.archive: archive=pathlib.Path(args.archive)
else:
 cache=pathlib.Path(os.environ.get('NETLIFY_BUILD_CACHE_DIR','/tmp'))/'ldraw-2026-11.zip'
 if not cache.exists():
  print('Downloading official model library...',flush=True)
  urllib.request.urlretrieve('https://library.ldraw.org/library/updates/complete.zip',cache)
 archive=cache
if hashlib.sha256(archive.read_bytes()).hexdigest()!=expected:raise ValueError('Official LDraw archive has changed; refresh and verify the model mapping before deploying.')
z=zipfile.ZipFile(archive);files={n[len('ldraw/'):].lower():n for n in z.namelist() if n.startswith('ldraw/') and n.lower().endswith('.dat')}
@functools.lru_cache(maxsize=3000)
def read(n):return z.read(files[n]).decode('utf-8','replace')
def resolve(parent,name):
 name=name.replace('\\','/').lower()
 if '..' in name.split('/') or name.startswith('/'):raise ValueError('Invalid subfile name')
 for path in (str(pathlib.PurePosixPath(parent).parent/name),'parts/'+name,'p/'+name):
  if path in files:return path
 raise KeyError(name)
def bundle(root):
 work=[root];result={};size=0;texture=False
 while work:
  n=work.pop()
  if n in result:continue
  text=read(n);size+=len(text)
  if size>12_000_000:raise ValueError('Bundle too large')
  if '!LICENSE' not in text or ('CC BY' not in text and 'CC0' not in text):raise ValueError('Unrecognised source licence '+n)
  result[n]=text;texture=texture or bool(re.search(r'^0\s+!TEXMAP',text,re.M))
  for line in text.splitlines():
   bits=line.split(maxsplit=14)
   if bits and bits[0]=='1' and len(bits)==15:work.append(resolve(n,bits[14]))
 if texture:raise ValueError('Texture map requires additional renderer support')
 return result
ready=[];failed={}
for mid in manifest['models']:
 root='parts/'+mid+'.dat'
 try:
  payload=json.dumps({'root':root,'files':bundle(root)},ensure_ascii=False,separators=(',',':')).encode()
  gz=gzip.compress(payload,compresslevel=6,mtime=0)
  if len(gz)>3_000_000:raise ValueError('Compressed preview too large')
  (output/(mid+'.json.gz')).write_bytes(gz);ready.append(mid)
 except (KeyError,ValueError) as e:failed[mid]=str(e)
colours={}
for line in z.read('ldraw/LDConfig.ldr').decode('utf-8','replace').splitlines():
 m=re.search(r'\bCODE\s+(\d+)\s+VALUE\s+#([A-Fa-f0-9]{6})',line)
 if m:colours[m[1]]=m[2]
(output/'palette.json').write_text(json.dumps(colours,separators=(',',':')))
(output/'available.json').write_text(json.dumps({'release':manifest['release'],'models':ready},separators=(',',':')))
for f in ['CAreadme.txt','CAlicense.txt','CAlicense4.txt']:(output/f).write_bytes(z.read('ldraw/'+f))
print('Packaged',len(ready),'models; excluded',len(failed),'for unsupported/missing data; total bytes',sum(p.stat().st_size for p in output.iterdir()))
print('Excluded example:',list(failed.items())[:10])
if not ready:raise ValueError('No usable model previews.')
