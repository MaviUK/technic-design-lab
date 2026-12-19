"""Build conservative catalogue-to-LDraw links from exact official archive and BrickLink TSV."""
import argparse,csv,zipfile,re,collections,json,hashlib,pathlib
arg=argparse.ArgumentParser()
arg.add_argument('archive');arg.add_argument('bricklink_parts');arg.add_argument('out')
a=arg.parse_args(); out=pathlib.Path(a.out);out.mkdir(parents=True,exist_ok=True)
with open(a.bricklink_parts,encoding='utf-8',newline='') as f:
 reader=csv.reader(f,delimiter='\t');next(reader)
 bl={r[2].lower():r for r in reader if r}
z=zipfile.ZipFile(a.archive);meta={};explicit=collections.defaultdict(set)
for n in z.namelist():
 if not re.fullmatch(r'ldraw/parts/[^/]+\.dat',n,re.I):continue
 text=z.read(n).decode('utf-8','replace');lines=text.splitlines();i=pathlib.Path(n).stem.lower()
 typ=next((l for l in lines if l.startswith('0 !LDRAW_ORG ')),'')
 license=next((l[11:] for l in lines if l.startswith('0 !LICENSE ')),'')
 if not license or 'CC BY' not in license and 'CC0' not in license:continue
 if ' Alias' in typ or ' Physical_Colour' in typ or 'Flexible_Section' in typ:continue
 if not lines or lines[0].startswith(('0 ~Moved to','0 ~|')):continue
 kws=[]
 for l in lines:
  if l.startswith('0 !KEYWORDS '):kws+=re.findall(r'(?:^|,\s*)Bricklink\s+([^,\s]+)',l[12:],re.I)
 meta[i]={'id':i,'description':lines[0][2:],'license':license,'keywords':[k.lower() for k in kws],'type':typ}
 for k in kws:
  if k.lower() in bl:explicit[k.lower()].add(i)
rows=[];ambiguous=0
for id,r in bl.items():
 candidate=explicit.get(id,set()); same=meta.get(id)
 # A direct unprinted identifier is stronger than a keyword on an alternate mould.
 exact=bool(same and (not same['keywords'] or id in same['keywords']) and re.fullmatch(r'\d+[a-z]?',id) and not any(x in r[3].lower() for x in ('pattern','sticker','printed','decorat')) and 'sticker' not in r[1].lower())
 if exact:chosen=id;method='exact_unprinted'
 elif len(candidate)==1:chosen=next(iter(candidate));method='explicit_bricklink'
 elif len(candidate)>1:ambiguous+=1;continue
 else:continue
 m=meta[chosen];rows.append({'part_id':r[2],'model_id':chosen,'method':method,'description':m['description'],'license':m['license'],'category':r[1]})
# Prioritise mechanical parts and wheels; no unverified decorated-part matching.
priority=[r for r in rows if (r['category'].startswith('Technic') or r['category'] in ('Wheel','Wheel, Tire & Tread','Wheel & Tire Assembly','Wheel, Accessory','Pneumatic','Electric, Motor','Turntable','Hose, Pneumatic 4mm D.')) and 'Decorated' not in r['category'] and not any(x in r['description'].lower() for x in ('sticker','pattern'))]
ids=sorted({r['model_id'] for r in priority})
(out/'matches.json').write_text(json.dumps(rows,ensure_ascii=False,separators=(',',':')))
(out/'priority.json').write_text(json.dumps({'release':'2026-11','archive_sha256':hashlib.sha256(pathlib.Path(a.archive).read_bytes()).hexdigest(),'models':ids},separators=(',',':')))
print('matches',len(rows),'ambiguous',ambiguous,'priority catalogue rows',len(priority),'distinct model bundles',len(ids),'methods',collections.Counter(r['method'] for r in rows))
