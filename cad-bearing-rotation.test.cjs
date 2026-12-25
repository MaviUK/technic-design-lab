const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),B=require('./cad-bearing-rotation'),F=require('./cad-frame-clearance'),A=require('./cad-axial-envelope'),V=require('./gearbox-verification'),S=require('./two-stage-gearbox'),L=require('./ldraw-preview'),{stationaryFixture,boxFaces,crossProfile,crossAxleFixture}=require('./cad-frame-fixture.cjs');
const settings={wholeStudFrameOnly:true,targetRatio:9,maxRatioErrorPct:0,maxWidth:10,maxDepth:6,maxHeight:12,retainAxles:true,runningClearanceStuds:.05};
const raw=S.generate(settings).proposals[0].placements,original=JSON.stringify(raw);
const ring=(r,n)=>Array.from({length:n},(_,i)=>[r*Math.cos(2*Math.PI*i/n),r*Math.sin(2*Math.PI*i/n)]);
const segments=p=>p.map((v,i)=>[v,p[(i+1)%p.length]]);
const circle=B.profile(segments(ring(.3,720)),true),faceted=B.profile(segments(ring(.3,16)),true);
const cross=crossProfile();
const axle=B.profile(segments(cross),false);
const fac=B.phaseStudy(faceted.radii,axle.radii),cir=B.phaseStudy(circle.radii,axle.radii);
assert(Math.min(...fac.fine)<-.005);assert(Math.abs(fac.circleGap)<.00001);assert(Math.min(...cir.fine)>-.00001);
assert(fac.fine.some(g=>g<-.005)&&fac.fine.some(g=>Math.abs(g)<.00001));
assert(B.phaseStudy(B.profile(segments(ring(.28,16)),true).radii,axle.radii).circleGap<-.019);
assert.throws(()=>B.profile([[[.3,-.1],[.3,.1]]],true),/Incomplete/);
assert.throws(()=>B.profile(segments([[.3,.3],[-.3,.3],[-.3,-.3],[.3,-.3]]),false),/cross-shaped/);
assert.equal(B.slice([[[0,0,-1],[1,0,1],[0,1,1]]],0).length,1);
assert.throws(()=>B.slice([[[0,0,-1],[1,0,-1],[0,1,-1]]],0),/No transverse/);
const fake={...Object.fromEntries(Object.entries({'10928':[24.86,24.86,20],'3648b':[64.78,64.78,19.25],'3713':[18,18,20]}).map(([id,size])=>[id,{faces:boxFaces(size.map(v=>-v/2),size.map(v=>v/2))}])),
 ...Object.fromEntries(F.requiredIds(raw).map(id=>[id,stationaryFixture(id)])),
 ...Object.fromEntries(Object.entries(require('./cad-axial-half-bushes.json')).map(([id,b])=>[id,L.parse(b)])), '3708':crossAxleFixture()};
const r=V.analyse(raw,{axialCadRequested:true,axialMeshes:fake}),x=r.evidence.cadBearingRotation;
assert.equal(x.counts.checked,6);assert.equal(x.counts.unchecked,0);assert(x.counts.negativeGapPairs>0);assert.equal(x.counts.noNegativeCircleSensitivityPairs,6);
assert(x.pairs.every(p=>p.sectionCombinations===21&&p.fineMinimumGapByPhaseStuds.length===720&&Object.values(p.finePhaseCounts).reduce((a,b)=>a+b,0)===720));
assert.equal(r.checks.find(c=>c.id==='cad-bearing').status,'warning');assert.equal(r.checks.find(c=>c.id==='cad-frame').status,'warning');
assert.equal(JSON.stringify(raw),original);assert(!r.buildabilityPromoted&&!r.physicalFitCertified&&!x.buildabilityPromoted);
assert.equal(V.analyse(raw).evidence.cadBearingRotation,null);
const miss={...fake};delete miss['32000'];
const m=V.analyse(raw,{axialCadRequested:true,axialMeshes:miss}).evidence.cadBearingRotation;
assert.equal(m.counts.checked,0);assert.equal(m.counts.unchecked,6);
const bad={...fake,'3708':{faces:boxFaces([-119.5,-6,-6],[119.5,6,6])}};
const invalid=V.analyse(raw,{axialCadRequested:true,axialMeshes:bad}).evidence.cadBearingRotation;
assert.equal(invalid.counts.checked,0);assert(invalid.unchecked.every(p=>/cross-shaped/.test(p.reason)));
console.log('PASS v0.51: facet sensitivity, phase-dependent cross profiles, undersized circle, missing ray/section, validated exact mates, partial/invalid coverage, independent report and no physical certification.');
if(process.env.LDRAW_GEAR_BUNDLE_DIR){
 const load=id=>L.parse(JSON.parse(fs.readFileSync(path.join(process.env.LDRAW_GEAR_BUNDLE_DIR,id+'.json'),'utf8')));
 for(const opts of [settings,{...settings,wholeStudFrameOnly:false,connectedFrameOnly:true,targetRatio:4,maxWidth:16},{...settings,wholeStudFrameOnly:false,targetRatio:15,maxWidth:20},{...settings,axialRangeFilter:false}]){
   const raw=S.generate(opts).proposals[0].placements,meshes=Object.fromEntries([...new Set([...F.requiredIds(raw),...A.loadIds(A.requiredIds(raw))])].map(id=>[id,load(id)]));
   const r=V.analyse(raw,{axialCadRequested:true,axialMeshes:meshes}),f=r.evidence.cadBearingRotation;
   assert.deepEqual(f.counts,{checked:6,unchecked:0,negativeGapPairs:6,noNegativeCircleSensitivityPairs:6});
   for(const p of f.pairs){
     assert.deepEqual(p.finePhaseCounts,{negative:704,'near-zero':16,positive:0});
     assert.deepEqual(p.coarsePhaseCounts,{negative:352,'near-zero':8,positive:0});assert.equal(p.sharedPhaseDisagreements,0);
     assert(Math.abs(p.worstWitness.gap-(-.005759))<.000002);assert.equal(p.circularSensitivityClassification,'near-zero');assert(Math.abs(p.circularSensitivityMinimumGapStuds-.000007)<.000002);
   }
   console.log('PASS actual CAD '+r.ratio+':1: six intended mates, 704/720 negative-gap phases each, 16 near-zero, circle sensitivity near zero; previous warnings retained.');
 }
}
