const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),
 S=require('./two-stage-gearbox'),V=require('./gearbox-verification'),A=require('./cad-axial-envelope'),
 Study=require('./cad-spacer-contact-study'),L=require('./ldraw-preview'),Range=require('./axial-range-core');
const settings={wholeStudFrameOnly:true,targetRatio:9,maxRatioErrorPct:0,maxWidth:10,maxDepth:6,maxHeight:12,retainAxles:true,runningClearanceStuds:.05};
const raw=S.generate(settings).proposals[0].placements,original=JSON.stringify(raw);
function box(size){
 const [x,y,z]=size.map(v=>v/2),v=[[-x,-y,-z],[x,-y,-z],[x,y,-z],[-x,y,-z],[-x,-y,z],[x,-y,z],[x,y,z],[-x,y,z]],faces=[];
 for(const [a,b,c,d] of [[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]])for(const t of [[a,b,c],[a,c,d]])faces.push(...t.flatMap(i=>v[i]),0,0,0);
 return {faces:new Float32Array(faces)};
}
const half=Object.fromEntries(Object.entries(require('./cad-axial-half-bushes.json')).map(([id,b])=>[id,L.parse(b)]));
const synthetic={...half,'10928':box([24.86,24.86,20]),'3648b':box([64.78,64.78,19.25]),'3713':box([18,18,20]),'3708':box([239,12,12])};
const partial=V.analyse(raw,{axialCadRequested:true,axialMeshes:{...synthetic,'32123b':null}});
assert.equal(partial.evidence.cadSpacerStudy.status,'incomplete-reference-coverage');
assert.equal(partial.evidence.cadSpacerStudy.layoutStudy,undefined);
assert.equal(V.analyse(raw).evidence.cadSpacerStudy,null);
const r=V.analyse(raw,{axialCadRequested:true,axialMeshes:synthetic}),x=r.evidence.cadSpacerStudy;
assert.equal(x.schema,Study.schema);assert.equal(x.status,'conditional-study');assert.equal(x.gearFlankCount,8);
assert.equal(x.possibleTravelStopContacts,4);assert(x.otherPossibleInteractions.length>0,'synthetic broad boxes must retain other warnings');
assert.deepEqual(x.layoutStudy.map(v=>[v.clearanceStuds,v.candidateCount,v.eligibleCount,v.bestStaticValidNominalFaceOverlapStuds]),[
 [.05,14,5,.6],[.1,6,0,.45],[.15,1,0,.3],[.2,1,0,.15]]);
assert.equal(x.layoutStudy[0].bestEligibleNominalFaceOverlapStuds,.55);
assert.equal(x.layoutStudy[0].cadScreenedCount,5);assert.equal(x.layoutStudy[0].cadNoOverlapOrContactCount,0);
assert.equal(JSON.stringify(raw),original);assert(!r.physicalFitCertified&&!r.buildabilityPromoted);
const reserve=x.reserveSensitivity.find(v=>v.marginStuds===.05);
assert(reserve.allGearWindowsPositiveWidth);assert.equal(reserve.minimumNominalMeshFaceOverlapInInteriorStuds,.58125);
for(const g of reserve.gears){
 const f=x.gears.find(y=>y.gearId===g.gearId).flanks;
 assert(g.interiorRangeStuds[0]+f[0].centeredCadGapStuds>=.05-1e-6);
 assert(f[1].centeredCadGapStuds-g.interiorRangeStuds[1]>=.05-1e-6);
}
assert.deepEqual(reserve.gears.find(g=>g.gearId==='stage1-driver').interiorRangeStuds,[-.15,.3]);
assert.deepEqual(reserve.gears.find(g=>g.gearId==='stage2-driven').interiorRangeStuds,[-.01875,.01875]);
assert.equal(x.reserveSensitivity.find(v=>v.marginStuds===.1).allGearWindowsNonempty,false);
assert.equal(x.reserveSensitivity.find(v=>v.marginStuds===.1).minimumNominalMeshFaceOverlapInInteriorStuds,null);
for(const g of x.gears)for(const f of g.flanks.filter(f=>f.status==='possible-travel-stop-contact')){
 assert.equal(f.fullTravelMinGapStuds,0);assert.equal(Math.abs(f.witnessOffsets[g.gearId]-f.nominalStopOffsetStuds)<1e-6,true);
}
console.log('PASS v0.49 contact classification: both adjacent spacers, shared shaft endpoint, two-sided reserve inequalities, infeasible reserve, finite nominal sweep, partial withholding, previous warnings and immutable capture.');
if(process.env.LDRAW_GEAR_BUNDLE_DIR){
 const load=id=>L.parse(JSON.parse(fs.readFileSync(path.join(process.env.LDRAW_GEAR_BUNDLE_DIR,id+'.json'),'utf8')));
 const meshes={...half,...Object.fromEntries(['10928','3648b','4019','3649','3713','3708'].map(id=>[id,load(id)]))};
 const options=[settings,{...settings,wholeStudFrameOnly:false,connectedFrameOnly:true,targetRatio:4,maxWidth:16},{...settings,wholeStudFrameOnly:false,targetRatio:15,maxWidth:20},
   {...settings,axialRangeFilter:false}];
 for(const [i,opt] of options.entries()){
   const p=S.generate(opt).proposals[0],r=V.analyse(p.placements,{axialCadRequested:true,axialMeshes:meshes}),study=r.evidence.cadSpacerStudy;
   assert.equal(study.status,'conditional-study');assert.equal(study.possibleTravelStopContacts,[4,8,6,4][i]);
   assert.equal(study.otherPossibleInteractions.length,i===3?1:0);
   assert.deepEqual(study.layoutStudy.map(t=>t.eligibleCount),[5,0,0,0]);
   assert.equal(study.layoutStudy[0].cadScreenedCount,5);assert.equal(study.layoutStudy[0].cadNoOverlapOrContactCount,0);
   assert(!r.physicalFitCertified&&!r.buildabilityPromoted);
   console.log('PASS real '+p.ratio+':1 '+(i===3?'historical':'current')+' layout: '+study.possibleTravelStopContacts+' stop contacts, '+study.otherPossibleInteractions.length+' other interactions, no contact-free eligible spacer candidate.');
 }
}
