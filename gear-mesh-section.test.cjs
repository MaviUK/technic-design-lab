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
const ids=['10928','3648b'],meshes=Object.fromEntries(ids.map(id=>[id,prism(T.polygon(P.byId[id]))]));
for(const id of ids){
 const p=M.extract(id,meshes[id]);
 assert.equal(p.sections.length,3);assert.equal(p.shoulderSlices.length,2);
 assert(p.sections.every(s=>s.polygon.length===720&&s.radii.every(Number.isFinite)));
 assert(p.sections.every(s=>s.nominalGap.maximumRadialDifferenceStuds<1e-6));
 assert(p.shoulderSlices.every(s=>s.coveredRays===720));
}
assert.throws(()=>M.extract('unknown',square),/supports only/);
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
const noncoplanar=placements.map(p=>p.id==='stage1-driver'?{...p,position:[...p.position.slice(0,2),p.position[2]+.1]}:p);
assert.throws(()=>M.compareGearbox(noncoplanar,meshes),/coplanar/);
console.log('PASS CAD mesh section geometry, radial sampling, density checks, gaps, shared phases, export safety and explicit non-certification.');
// Optional integration test against the existing read-only project bundles.
// No actual CAD asset is checked into this repository or requested during CI.
if(process.env.LDRAW_GEAR_BUNDLE_DIR){
 const real=Object.fromEntries(ids.map(id=>[id,L.parse(JSON.parse(fs.readFileSync(path.join(process.env.LDRAW_GEAR_BUNDLE_DIR,id+'.json'),'utf8')))]));
 const r=M.compareGearbox(placements,real);
 assert.deepEqual(r.parts.map(p=>p.triangles),[544,2568]);
 assert.equal(r.parts[0].slices[1].maximumOuterRadiusStuds,.622353);
 assert.equal(r.parts[1].slices[1].maximumOuterRadiusStuds,1.619747);
 assert.equal(r.parts[1].shoulderSlices[0].coveredRays,630);
 assert.equal(r.sourceProfile.coarseMeshOverlapFrames,0);
 assert.equal(r.sourceProfile.fineMeshOverlapFrames,0);
 assert.equal(r.sourceProfile.denseMeshOverlapFrames,0);
 assert.equal(r.sourceProfile.resolutionDisagreementFrames,0);
 console.log('PASS existing LDraw 2026-11 gear bundles: both meshes, 98 paired and 194 dense stage frames, shoulder coverage.');
}
