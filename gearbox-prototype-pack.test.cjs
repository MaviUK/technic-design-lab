const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),S=require('./two-stage-gearbox'),V=require('./gearbox-verification'),P=require('./gearbox-prototype-pack'),Draw=require('./prototype-print-diagrams'),Physical=require('./gearbox-measurement-evidence'),A=require('./cad-axial-envelope'),F=require('./cad-frame-clearance'),L=require('./ldraw-preview'),B=require('./bearing-physical-calibration');
const settings={wholeStudFrameOnly:true,targetRatio:9,maxRatioErrorPct:0,maxWidth:10,maxDepth:6,maxHeight:12,retainAxles:true,runningClearanceStuds:.05};
let first,raw;
for(const [opts,count,distinct,temp] of [[settings,30,8,21],[{...settings,wholeStudFrameOnly:false,connectedFrameOnly:true,targetRatio:4,maxWidth:16},30,9,21],[{...settings,wholeStudFrameOnly:false,targetRatio:15,maxWidth:20},22,7,14]]){
 const placements=S.generate(opts).proposals[0].placements,original=JSON.stringify(placements),r=V.analyse(placements),p=P.create(r);
 assert.equal(p.reference.partCount,count);assert.equal(p.distinctPartIds,distinct);assert.equal(p.parts.reduce((n,x)=>n+x.quantity,0),count);assert.equal(p.sequence.status,'provisional-nominal-sequence');assert.equal(p.sequence.steps.length,count);assert.equal(p.sequence.temporarySupportSteps,temp);
 assert.equal(new Set(p.sequence.steps.map(s=>s.placementId)).size,count);
 for(const step of p.sequence.steps){const placed=placements.find(x=>x.id===step.placementId);assert.deepEqual(step.targetStuds,placed.position);assert.deepEqual(step.axis,placed.axis);assert.deepEqual(step.along,placed.along);assert.equal(step.partId,placed.part);}
 for(const [kind,w] of Object.entries(p.measurementWorksheets)){const validated=Physical.normalise(w);assert.equal(validated.kind,kind);}
 assert.equal(p.measurementWorksheets.bearing.evidence.readings,0);assert.equal(p.measurementWorksheets.axial.evidence.comparedMetrics,0);assert(p.manualChecklist.every(t=>t.record===''));
 assert.equal(p.validationQueue.length,r.validationPlan.tasks.length);assert(p.checks.some(c=>c.id==='tooth'&&c.status==='warning'));assert(!p.physicalFitCertified&&!p.buildabilityPromoted);
 const d=Draw.prepare(p);
 for(let i=1;i<=count;i++){
   const x=d.raster(i);assert.equal(x.rgba.length,x.width*x.height*4);
   let orange=0;for(let j=0;j<x.rgba.length;j+=4)if(x.rgba[j]>x.rgba[j+1]*1.3&&x.rgba[j+1]>x.rgba[j+2]*1.5)orange++;
   assert(orange>0,'New part is visible in at least one opposed view at step '+i);
 }
 assert.throws(()=>d.raster(0),/out of range/);
 assert.equal(JSON.stringify(placements),original);
 if(!first){first=p;raw=placements;}
 console.log('PASS '+r.ratio+':1 exact parts, '+count+' placements/steps, '+temp+' temporary supports and visible nominal step highlights.');
}
const csv=P.csv(first);assert(csv.includes('"10928","8-tooth spur gear","unspecified","2"'));assert.equal(csv.trim().split('\r\n').length,9);
const recolour=raw.map(p=>p.id==='stage1-driver'?{...p,colour_key:'rb:1'}:p),col=P.create(V.analyse(recolour));
assert.equal(col.distinctPartIds,8);assert.equal(col.distinctPartColourRows,9);assert.equal(col.parts.filter(p=>p.partId==='10928').length,2);
const bad=raw.map(x=>x.id==='frame-rail-right'?{...x,position:[x.position[0]+1,...x.position.slice(1)]}:x);
const rejected=P.create(V.analyse(bad));assert.equal(rejected.sequence.status,'withheld');assert.equal(rejected.sequence.steps.length,0);assert.equal(Object.keys(rejected.measurementWorksheets).length,0);assert(rejected.sequence.reasons.some(s=>s.includes('Static')));
const ext=P.create(V.analyse(S.generate({targetRatio:4,offsetOnly:true,maxRatioErrorPct:0}).proposals[0].placements));assert.equal(ext.sequence.status,'withheld');assert(ext.sequence.reasons.some(x=>x.includes('fixture')));
const legacy=P.create(V.analyse(S.generate().proposals[0].placements));assert.equal(legacy.sequence.status,'withheld');
const data=B.blank(raw);data.pairs[Object.keys(data.pairs)[0]].axleWidthMm=[4.8,null,null];const withReported=P.create(V.analyse(raw,{bearingWorksheet:B.report(data)}));assert.equal(withReported.measurementWorksheets.bearing.evidence.readings,0);
const printable=P.html(first,{1:'data:image/png;base64,AA==',2:'https://unknown.example/not-allowed'});assert(printable.startsWith('<!DOCTYPE html>'));assert(printable.includes('data:image/png;base64,AA=='));assert(!printable.includes('https://unknown.example'));assert(!printable.includes('<script'));assert(printable.includes('Step 30'));assert(printable.includes('Temporary support required'));
const injected=structuredClone(first);injected.parts[0].name='<img src=x onerror=alert(1)>';injected.sequence.steps[0].name='<script>alert(1)</script>';assert(P.html(injected).includes('&lt;script&gt;'));assert(!P.html(injected).includes('<script>'));injected.parts[0].name='=1+1';assert(P.csv(injected).includes("'=1+1"));
assert(P.html(rejected).includes('Sequence withheld'));
if(process.env.LDRAW_GEAR_BUNDLE_DIR){
 const load=id=>L.parse(JSON.parse(fs.readFileSync(path.join(process.env.LDRAW_GEAR_BUNDLE_DIR,id+'.json'),'utf8')));
 const meshes=Object.fromEntries([...new Set([...F.requiredIds(raw),...A.loadIds(A.requiredIds(raw))])].map(id=>[id,load(id)]));
 const rr=V.analyse(raw,{cadRequested:true,meshes,axialCadRequested:true,axialMeshes:meshes}),p=P.create(rr);
 assert(p.validationQueue.some(t=>t.id==='check-cad-bearing'&&t.state==='model-warning'));assert(p.validationQueue.some(t=>t.id==='check-cad-frame'&&t.state==='model-warning'));assert(P.html(p).includes('LDraw CAD bearing rotation sections'));
 console.log('PASS actual CAD warnings preserved in the printable pack and validation queue.');
}
console.log('PASS v0.54: exact colour quantities, sequence withholding, raw blank templates, printable escaped HTML, CSV formula protection, no physical approval.');
