const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const M=require('./gear-mesh-section.js'),T=require('./gear-profile.js'),P=require('./parts.js'),
 S=require('./two-stage-gearbox.js'),L=require('./ldraw-preview.js');
// Original synthetic triangle prisms exercise the section algorithm offline.
// This is not LDraw geometry or a physical fixture.
function prism(poly,halfHeight=10){
 const faces=[],tri=(a,b,c)=>faces.push(...a,...b,...c,0,0,0);
 for(let i=0;i<poly.length;i++){
   const [x,y]=poly[i].map(v=>v*20),[X,Y]=poly[(i+1)%poly.length].map(v=>v*20);
   const a=[x,y,-halfHeight],b=[X,Y,-halfHeight],c=[X,Y,halfHeight],d=[x,y,halfHeight];
   tri(a,b,c);tri(a,c,d);
 }
 const size=[0,1].map(k=>(Math.max(...poly.map(p=>p[k]))-Math.min(...poly.map(p=>p[k])))*20);
 return {faces:new Float32Array(faces),center:[0,0,0],size:[...size,2*halfHeight]};
}
const square=prism([[-1,-1],[1,-1],[1,1],[-1,1]]);
const section=M.sectionSegments(square,0);
assert.equal(section.length,8);
assert(Math.abs(M.outerRadius(section,0)-1)<1e-7);
assert(Math.abs(M.outerRadius(section,Math.PI/4)-Math.SQRT2)<1e-7);
assert.equal(M.outerRadius([[[1,1],[1,2]]],0),null);
assert.throws(()=>M.sectionSegments(square,1),/No CAD surface/);
assert.throws(()=>M.sectionSegments({faces:[NaN]},0),/Invalid bounded/);
assert.throws(()=>M.sectionSegments({faces:[NaN,0,0,0,0,0,0,0,0,0,0,0]},0),/Non-finite/);
assert.equal(M.sectionSegments({faces:[0,0,0,20,0,0,0,20,0,0,0,0]},0).length,3);
const ids=M.ids,meshes=Object.fromEntries(ids.map(id=>[id,prism(T.polygon(P.byId[id]))]));
for(const id of ids){
 const p=M.extract(id,meshes[id]);
 assert.equal(p.sections.length,3);assert.equal(p.shoulderSlices.length,2);
 assert(p.sections.every(s=>s.polygon.length===720&&s.radii.every(Number.isFinite)));
 assert(p.sections.every(s=>s.nominalGap.maximumRadialDifferenceStuds<1e-6));
 assert.equal(p.landmarkAvailable,['10928','3648b'].includes(id));
 if(!p.landmarkAvailable)assert(p.sections.every(s=>s.landmarkGap===null));
 assert(p.shoulderSlices.every(s=>s.coveredRays===720));
}
assert.throws(()=>M.extract('unknown',square),/supports only/);
assert.throws(()=>M.extract('94925',meshes['4019']),/supports only/);
assert.throws(()=>M.extract('10928',square),/does not match/);
// Preserve size metadata but deliberately remove most triangle surfaces.
assert.throws(()=>M.extract('10928',{...meshes['10928'],faces:meshes['10928'].faces.slice(0,24)}),/coverage/);
const placements=S.generate().proposals[0].placements,report=M.compareGearbox(placements,meshes);
assert.equal(report.schema,M.schema);
assert.equal(report.sourceProfile.nominalOverlapFrames,35);
assert.equal(report.sourceProfile.cadReferenceOverlapFrames,0);
assert.equal(report.sourceProfile.totalFrameComparisons,98);
assert.equal(report.sourceProfile.denseTotalFrameComparisons,194);
assert.deepEqual(report.axialOffsetsStuds,[-.18,0,.18]);
assert.deepEqual(report.radialSamples,[360,720]);
assert(report.sourceProfile.denseMeshOverlapFrames>=report.sourceProfile.fineMeshOverlapFrames);
assert.equal(report.phasesDegrees['stage1-driven'],report.phasesDegrees['stage2-driver']);
assert.equal(report.parts[0].slices[0].polygon,undefined);
assert.equal(report.parts[0].slices[0].radii,undefined);
assert(report.parts.every(p=>p.licence.includes('CC BY 4.0')));
assert.equal(report.physicalVerification,'not-tested');
assert.equal(report.realToothDimensions,'not-measured');
assert.equal(report.dynamic3dCollision,'not-performed');
assert.equal(report.readyForPublicLearning,false);
assert.throws(()=>M.compareGearbox(placements,{'10928':meshes['10928']}),/does not match/);
const mix=S.generate({targetRatio:15,maxWidth:14,maxDepth:8,maxHeight:8}).proposals[0].placements;
assert.deepEqual(M.supportedGearboxIds(mix),['10928','3648b','3649']);
const mixed=M.compareGearbox(mix,meshes);
assert.equal(mixed.sourceProfile.cadReferenceOverlapFrames,null);
assert.equal(mixed.sourceProfile.landmarkStagesCompared,1);
assert.equal(mixed.stages[0].landmarkOverlapFrames!==null,true);
assert.equal(mixed.stages[1].landmarkOverlapFrames,null);
assert(mixed.parts.some(x=>x.id==='3649'&&x.slices[0].landmarkGap===null));
const fast=S.generate({targetRatio:.2,maxWidth:19,maxDepth:8,maxHeight:8,availableParts:'4019:2,3649:1,10928:1,40490:2,44294:3'}).proposals[0].placements;
const dense=M.compareGearbox(fast,meshes);
assert.deepEqual(M.supportedGearboxIds(fast),['10928','4019','3649']);
assert.equal(dense.stages[0].denseFramesTested,337);
assert.equal(dense.stages[1].denseFramesTested,577);
assert.equal(dense.stages[1].denseSamplingCapped,true);
assert(dense.stages[1].denseSamplesPerToothPitch<8);
assert.equal(dense.sourceProfile.denseTotalFrameComparisons,914);
assert.throws(()=>M.supportedGearboxIds(mix.map(p=>p.id==='stage1-driver'?{...p,part:'94925'}:p)),/supports only/);
const noncoplanar=placements.map(p=>p.id==='stage1-driver'?{...p,position:[...p.position.slice(0,2),p.position[2]+.1]}:p);
assert.throws(()=>M.compareGearbox(noncoplanar,meshes),/coplanar/);
const offset=S.generate({offsetOnly:true,targetRatio:4,maxWidth:15,maxHeight:8}).proposals[0].placements;
const offsetReport=M.compareGearbox(offset,meshes);
assert.equal(offsetReport.externalFixtureRequired,true);
assert.equal(offsetReport.supportLayout,'external-fixture-offset');
assert.deepEqual(offsetReport.stages.map(s=>s.centreDistanceStuds),[1.5,1.5]);
assert.equal(offsetReport.physicalVerification,'not-tested');
console.log('PASS CAD mesh section geometry, radial sampling, density checks, gaps, shared phases, export safety and explicit non-certification.');
// Optional integration test against the existing read-only project bundles.
// No actual CAD asset is checked into this repository or requested during CI.
if(process.env.LDRAW_GEAR_BUNDLE_DIR){
 const real=Object.fromEntries(ids.map(id=>[id,L.parse(JSON.parse(fs.readFileSync(path.join(process.env.LDRAW_GEAR_BUNDLE_DIR,id+'.json'),'utf8')))]));
 const r=M.compareGearbox(placements,real);
 assert.deepEqual(r.parts.map(p=>p.triangles),[544,2568]);
 assert.equal(M.extract('4019',real['4019']).triangles,1288);
 assert.equal(M.extract('3649',real['3649']).triangles,5440);
 assert.equal(M.extract('4019',real['4019']).shoulderSlices[0].coveredRays,428);
 assert.equal(r.parts[0].slices[1].maximumOuterRadiusStuds,.622353);
 assert.equal(r.parts[1].slices[1].maximumOuterRadiusStuds,1.619747);
 assert.equal(r.parts[1].shoulderSlices[0].coveredRays,630);
 assert.equal(r.sourceProfile.coarseMeshOverlapFrames,0);
 assert.equal(r.sourceProfile.fineMeshOverlapFrames,0);
 assert.equal(r.sourceProfile.denseMeshOverlapFrames,0);
 assert.equal(r.sourceProfile.resolutionDisagreementFrames,0);
 // Every unordered pair permitted by the current integer pitch-centre
 // grid is repeated on both stages of a supported original test layout.
 // This is a finite CAD benchmark, not all ordered gearbox combinations.
 const expected=[[8,8,0,194],[8,24,35,194],[8,40,45,194],[16,16,0,290],
   [24,24,0,386],[24,40,0,338],[40,40,0,674]],observed=[];
 for(let i=0;i<ids.length;i++)for(let j=i;j<ids.length;j++){
   const a=P.byId[ids[i]],b=P.byId[ids[j]];
   if(!Number.isInteger(a.pitchRadius+b.pitchRadius))continue;
   const p=S.build({stage1Driver:a,stage1Driven:b,stage2Driver:a,stage2Driven:b,
     bearing:P.byId['32278'],axle:P.byId['44294']});
   assert.equal(S.review(p).status,'nominal-preflight-pass');
   const result=M.compareGearbox(p,real),v=result.sourceProfile;
   observed.push([a.teeth,b.teeth,v.nominalOverlapFrames,v.denseTotalFrameComparisons]);
   assert.equal(v.fineMeshOverlapFrames,0);assert.equal(v.denseMeshOverlapFrames,0);
   assert.equal(v.resolutionDisagreementFrames,0);
 }
 assert.deepEqual(observed,expected);
 const fastReal=M.compareGearbox(fast,real);
 assert.equal(fastReal.sourceProfile.denseTotalFrameComparisons,914);
 assert.equal(fastReal.sourceProfile.denseMeshOverlapFrames,0);
 assert(fastReal.stages[1].denseSamplingCapped);
 const halfPairs=[['10928','4019',1.5,194],['4019','3648b',2.5,242],['4019','3649',3.5,242]];
 for(const [a,b,spacing,frames] of halfPairs){
   const p=S.build({stage1Driver:P.byId[a],stage1Driven:P.byId[b],stage2Driver:P.byId[a],stage2Driven:P.byId[b],
     bearing:P.byId['43857'],axle:P.byId['44294']});
   const r=M.compareGearbox(p,real);
   assert.equal(S.review(p).status,'nominal-preflight-pass');
   assert.equal(r.externalFixtureRequired,true);
   assert.deepEqual(r.stages.map(s=>s.centreDistanceStuds),[spacing,spacing]);
   assert.equal(r.sourceProfile.denseTotalFrameComparisons,frames);
   assert.equal(r.sourceProfile.denseMeshOverlapFrames,0);
   assert.equal(r.sourceProfile.resolutionDisagreementFrames,0);
 }
 for(const [a,b,spacing,frames] of halfPairs){
   const ratio=(P.byId[b].teeth/P.byId[a].teeth)**2;
   const p=S.generate({connectedFrameOnly:true,targetRatio:ratio,maxWidth:16,maxHeight:10,maxDepth:8}).proposals[0].placements;
   const r=M.compareGearbox(p,real);
   assert.equal(r.supportLayout,'studded-frame-offset');
   assert.equal(r.externalFixtureRequired,false);
   assert.deepEqual(r.stages.map(s=>s.centreDistanceStuds),[spacing,spacing]);
   assert.equal(r.sourceProfile.denseTotalFrameComparisons,frames);
   assert.equal(r.sourceProfile.denseMeshOverlapFrames,0);
 }
 console.log('PASS existing LDraw: three interconnected studded-frame compound prototypes, 678 dense CAD samples, zero warnings.');
 console.log('PASS existing LDraw: three repeated half-stud pairs, 678 dense samples, zero sampled overlaps (external fixture unverified).');
 console.log('PASS existing LDraw 2026-11: four meshes, seven unordered integer-grid repeated-pair examples (2,270 dense stage frames), and capped high-speed 40T input test.');
}
