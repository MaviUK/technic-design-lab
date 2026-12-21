const assert=require('node:assert/strict');
const T=require('./gear-tooth-study.js'),Motion=require('./gear-motion.js'),
  S=require('./two-stage-gearbox.js'),C=require('./connections.js');
assert.equal(T.schema,'technic-experimental-tooth-study-v1');
assert.equal(T.model.pressureAngleDegrees,20);
assert.equal(T.model.moduleStuds,.125);
assert.equal(T.model.physicalProfile,'not-verified');
for(const teeth of [8,16,24,40]){
 const outline=T.profile(teeth);
 assert.equal(outline.teeth,teeth);
 assert.equal(outline.angularPitchDegrees,360/teeth);
 assert.equal(outline.pitchRadiusStuds,teeth/16);
 assert(outline.rootRadiusStuds<outline.baseRadiusStuds);
 assert(outline.baseRadiusStuds<outline.pitchRadiusStuds);
 assert(outline.tipRadiusStuds>outline.pitchRadiusStuds);
 assert(outline.points.length>teeth*10);
 assert(outline.points.every(p=>p.length===2&&p.every(Number.isFinite)));
 const mesh=T.meshFromProfile(outline);
 assert(mesh.positions instanceof Float32Array);
 assert(mesh.normals instanceof Float32Array);
 assert(mesh.positions.length===mesh.normals.length);
 assert.equal(mesh.positions.length%9,0);
 assert(mesh.positions.every(Number.isFinite));
 assert(mesh.normals.every(Number.isFinite));
 assert(mesh.provenance.includes('Unverified'));
}
const a=T.profile(8),b=T.profile(24);
assert.equal(T.contact(a,b,2,0,0),true,
 'An intentionally misphased nominal 8T/24T pair must flag approximate tooth overlap.');
assert.equal(T.contact(a,b,2,0,7.5),false,
 'Chosen starting 7.5-degree offset should avoid a 2D polygon overlap at this angle.');
assert.equal(T.contact(a,b,10,0,0),false);
assert.equal(T.contact(a,b,.2,0,0),true);
assert.throws(()=>T.contact(a,b,0),/Invalid gear outline/);
assert.throws(()=>T.profile(7),/8–40/);
assert.throws(()=>T.profile(41),/8–40/);
assert.throws(()=>T.meshFromProfile(null),/Cannot create/);
assert.throws(()=>T.scanPair(a,b,2,{samples:2}),/5–72/);
assert.throws(()=>T.scanPair(a,b,2,{phaseTrials:99}),/2–48/);
const originals=S.generate().proposals[0],input=JSON.stringify(originals.placements),
 prepared=Motion.prepare(originals.placements);
const t0=Date.now(),study=T.study(prepared);
assert(Date.now()-t0<8000,'Default sampled screening must finish within bounded time');
assert.equal(study.schema,T.schema);
assert.equal(study.profileModel.pressureAngleDegrees,20);
assert(study.profileModel.source.includes('not official'));
assert.equal(study.stages.length,2);
assert.deepEqual(study.stages.map(s=>s.driverTeeth),[8,8]);
assert.deepEqual(study.stages.map(s=>s.drivenTeeth),[24,24]);
assert.equal(study.phaseOffsets.inputDegrees,0);
assert.equal(study.phaseOffsets.intermediateDegrees,7.5);
assert.equal(study.phaseOffsets.outputDegrees,5);
assert.equal(study.status,'no-overlap-at-sampled-assumed-phases');
assert.equal(study.totalApproximateOverlapFrames,0);
assert(study.stages.every(s=>s.testedFrames===25));
assert(study.stages.every(s=>s.overlapFrames===0));
assert(study.notes.some(n=>n.includes('cannot be independently rotated')));
assert(study.notes.some(n=>n.includes('false positive')));
assert.equal(study.physicalVerification,'not-tested');
assert.equal(study.physicalToothGeometry,'not-measured');
assert.equal(study.dynamicCollisionSimulation,'approximate-2d-sampled-only');
assert.equal(study.readyForPublicLearning,false);
const frame=Motion.sample(prepared,90),pose=T.poseWithPhase(frame,study);
assert.equal(pose.status,'nominal-render-pose-only');
assert.equal(pose.phaseStatus,'assumed-tooth-profile-only');
assert.equal(pose.readyForPublicLearning,false);
assert.equal(pose.physicalClearance,'not-verified');
assert.equal(frame.inputDegrees,90);assert.equal(frame.outputDegrees,10);
const byId=Object.fromEntries(pose.placements.map(p=>[p.id,p]));
assert.deepEqual(byId['stage1-driven'].along,byId['stage2-driver'].along);
assert.deepEqual(byId['stage1-driven'].along,byId['intermediate-axle'].along);
assert.deepEqual(byId['stage2-driven'].along,byId['output-axle'].along);
assert(Math.abs(Math.atan2(byId['intermediate-axle'].along[1],
 byId['intermediate-axle'].along[0])*(-180/Math.PI)-22.5)<1e-7);
assert.equal(JSON.stringify(originals.placements),input,
 'Rendering and phase search must not change canonical cardinal editor placements.');
assert.throws(()=>C.place(byId['stage2-driver']),/cardinal|direction/i);
const actualZero=Motion.sample(prepared,0);
const initial=T.poseWithPhase(actualZero,study);
assert.deepEqual(initial.placements.find(p=>p.id==='support-front').along,[1,0,0]);
const alt=S.generate({targetRatio:15,maxWidth:14,maxDepth:8,maxHeight:8}).proposals[0];
const altStudy=T.study(Motion.prepare(alt.placements),{samples:15,phaseTrials:8});
assert.equal(altStudy.stages[1].drivenTeeth,40);
assert.equal(altStudy.stages[0].testedFrames,15);
assert(altStudy.stages.every(s=>s.overlapFrames>=0));
assert.throws(()=>T.study({}),/Prepare a static-valid/);
assert.throws(()=>T.poseWithPhase(null,study),/valid motion frame/);
assert.throws(()=>T.poseWithPhase(frame,{}),/valid motion frame/);
const catalogue=T.previewMeshes();
assert(Object.keys(catalogue).length>=4);
assert(catalogue['10928'].positions.length>2000);
assert(catalogue['3648b'].positions.length>10000);
assert(!Object.hasOwn(catalogue,'3648'),
 'Pitch-only parts must not receive an experimental mechanically modelled mesh.');
console.log('PASS v0.30 tooth study: assumed involute polygons, real misphase detection, two keyed stage offsets, bounded sampled screening, visual meshes, no editor mutations or physical certification.');