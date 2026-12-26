import hashlib,json,pathlib,re,sys,zipfile
archive=pathlib.Path(sys.argv[1])
pin=json.loads(pathlib.Path("scripts/ldraw-matched.json").read_text())
assert hashlib.sha256(archive.read_bytes()).hexdigest()==pin["archive_sha256"],"Pinned archive changed"
patterns={
 "retention":re.compile(r"\b(bush|bushing|washer|spacer|retainer|retention|collar|circlip|stopper)\b",re.I),
 "stoppedAxle":re.compile(r"\baxle\b.*\b(stop|stud|end stop|flange|head|stopper)\b",re.I),
 "compactAxleHole":re.compile(r"\b(axle hole|axleholes|axlehole|cross hole|crosshole|cross-axle hole|cross axle hole|axle socket)\b",re.I)
}
groups={k:[] for k in patterns}
with zipfile.ZipFile(archive) as z:
 for name in z.namelist():
  m=re.fullmatch(r"(?:ldraw/)?parts/([^/]+)\.dat",name,re.I)
  if not m:continue
  mid=m.group(1).lower()
  raw=z.read(name).decode("utf-8",errors="replace")
  lines=raw.splitlines();desc=lines[0].removeprefix("0 ").strip()
  org=next((l.strip() for l in lines[:35] if "!LDRAW_ORG" in l),"")
  if not re.search(r"!LDRAW_ORG\s+Part(?:\s|$)",org) or desc.startswith(("~","_","=","|")):continue
  for group,pat in patterns.items():
   if pat.search(desc) and (group!="compactAxleHole" or re.search(r"(Technic|Gear|Plate|Wheel|Round|Connector|Bionicle|Liftarm)",desc,re.I)):
    groups[group].append({"id":mid,"description":desc,"org":org,"rootSha256":hashlib.sha256(raw.encode()).hexdigest()})
for key,rows in groups.items():
 print("SCAN "+json.dumps({"group":key,"count":len(rows),"items":[{"id":x["id"],"description":x["description"]} for x in rows]},separators=(",",":")))
