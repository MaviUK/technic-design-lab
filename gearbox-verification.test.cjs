const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),
 S=require('./two-stage-gearbox'),V=require('./gearbox-verification'),T=require('./gear-profile'),P=require('./parts'),L=require('./ldraw-preview');
const settings={wholeStudFrameOnly:true,targetRatio:9,maxRatioErrorPct:0,maxWidth:10,maxDepth:6,maxHeight:12,retainAxles:true,runningClearanceStuds:.05};
const raw=S.generate(settings).proposals[0].placements,original=JSON.stringify(raw);
const row=(r,id)=>r.checks.find(c=>c.id===id);
const r=V.analyse(raw);
assert.equal(r.schema,V.schema);assert.equal(r.ratio,9);assert.equal(r.partCount,30);
assert.equal(r.checks.length,12);assert.equal(r.status,'model-warnings-present');assert.equal(r.counts['nominal-pass'],5);
assert.equal(row(r,'frame').status,'nominal-pass');assert.equal(row(r,'stack').status,'conditional');
assert.equal(row(r,'range').status,'nominal-pass');assert.equal(row(r,'tooth').status,'warning');
assert.equal(row(r,'cad').status,'not-run');assert.equal(row(r,'physical').status,'not-tested');
assert.equal(r.evidence.motion.sampledToothInterference.totalOverlapFrames,35);
assert.equal(r.evidence.axialRange.warningPairCount,0);assert.equal(r.evidence.axialRange.nominalContactPairCount,14);
assert.equal(r.evidence.assembly.steps.length,30);assert.equal(r.evidence.cadSections,null);
assert(!r.buildabilityPromoted&&!r.physicalFitCertified&&!r.readyForPublicLearning);assert.equal(r.physicalVerification,'not-tested');
assert.equal(JSON.stringify(raw),original);assert.deepEqual(V.analyse(raw),r);
const editable=structuredClone(raw),snapshot=V.analyse(editable);editable[0].position[0]+=2;assert.equal(JSON.stringify(snapshot.placements),original);
const historical=V.analyse(S.generate({...settings,axialRangeFilter:false}).proposals[0].placements);
assert.equal(row(historical,'range').status,'warning');assert.equal(historical.evidence.axialRange.warningPairCount,3);
const legacy=V.analyse(S.generate().proposals[0].placements);
assert.equal(row(legacy,'frame').status,'limited');assert.equal(row(legacy,'stack').status,'not-run');assert.equal(row(legacy,'range').status,'not-run');
const external=V.analyse(S.generate({targetRatio:4,offsetOnly:true,maxRatioErrorPct:0}).proposals[0].placements);
assert.equal(row(external,'frame').status,'warning');assert.equal(row(external,'assembly').status,'warning');
assert.equal(external.evidence.assembly.status,'external-fixture-required');
const broken=raw.map(x=>x.id==='frame-rail-right'?{...x,position:[x.position[0]+1,...x.position.slice(1)]}:x);
const rejected=V.analyse(broken);assert.equal(rejected.status,'static-review-rejected');assert.equal(row(rejected,'geometry').status,'warning');
assert.equal(row(rejected,'cad').status,'not-run');assert.equal(rejected.evidence.motion,null);assert.equal(rejected.evidence.assembly,null);
assert.throws(()=>V.analyse(raw.slice(1)),/preflight requires/);
const unavailable=V.analyse(raw,{cadRequested:true});
assert.equal(row(unavailable,'cad').status,'unavailable');assert.deepEqual(unavailable.evidence.axialRange,r.evidence.axialRange);
const invalid=V.analyse(raw,{cadRequested:true,meshes:{}});assert.equal(row(invalid,'cad').status,'unavailable');
const unmodelled=S.build({stage1Driver:P.byId['94925'],stage1Driven:P.byId['94925'],stage2Driver:P.byId['94925'],stage2Driven:P.byId['94925'],bearing:P.byId['32278'],axle:P.byId['44294']});
assert.equal(row(V.analyse(unmodelled),'cad').status,'unavailable');
// Synthetic section prisms provide an offline contract (not real CAD evidence).
function prism(poly){
 const faces=[],tri=(a,b,c)=>faces.push(...a,...b,...c,0,0,0);
 for(let i=0;i<poly.length;i++){
   const [x,y]=poly[i].map(v=>v*20),[X,Y]=poly[(i+1)%poly.length].map(v=>v*20);
   tri([x,y,-10],[X,Y,-10],[X,Y,10]);tri([x,y,-10],[X,Y,10],[x,y,10]);
 }
 const size=[0,1].map(k=>(Math.max(...poly.map(p=>p[k]))-Math.min(...poly.map(p=>p[k])))*20);
 return {faces:new Float32Array(faces),center:[0,0,0],size:[...size,20]};
}
const fake=Object.fromEntries(r.cad.partIds.map(id=>[id,prism(T.polygon(P.byId[id]))]));
const sampled=V.analyse(raw,{cadRequested:true,meshes:fake});
assert(sampled.evidence.cadSections);assert.equal(row(sampled,'cad').status,'warning');
assert.equal(row(sampled,'tooth').status,'warning');assert.equal(sampled.status,'model-warnings-present');
assert.equal(row(sampled,'physical').status,'not-tested');
console.log('PASS v0.45 unified verification: twelve independent checks, immutable snapshot, original warnings preserved, static failure blocking, fixture/legacy/unsupported CAD, missing/invalid references and synthetic CAD warning preservation.');
if(process.env.LDRAW_GEAR_BUNDLE_DIR){
 const meshes=Object.fromEntries(r.cad.partIds.map(id=>[id,L.parse(JSON.parse(fs.readFileSync(path.join(process.env.LDRAW_GEAR_BUNDLE_DIR,id+'.json'),'utf8')))]));
 const reviewed=V.analyse(raw,{cadRequested:true,meshes});
 assert.equal(row(reviewed,'cad').status,'sampled-no-warning');assert.equal(row(reviewed,'tooth').status,'warning');
 assert.equal(reviewed.evidence.cadSections.sourceProfile.denseTotalFrameComparisons,194);
 assert.equal(reviewed.evidence.cadSections.sourceProfile.denseMeshOverlapFrames,0);
 assert.equal(reviewed.evidence.motion.sampledToothInterference.totalOverlapFrames,35);
 assert.equal(reviewed.status,'model-warnings-present');assert(!reviewed.physicalFitCertified);
 console.log('PASS local LDraw 9:1: 0/194 CAD overlap warnings alongside 35/98 uncalibrated model warnings; no physical claim.');
}
