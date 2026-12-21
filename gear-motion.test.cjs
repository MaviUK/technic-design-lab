const assert=require('node:assert/strict');
const Motion=require('./gear-motion.js'),S=require('./two-stage-gearbox.js'),
  C=require('./connections.js');
assert.equal(Motion.schema,'technic-original-gear-motion-v1');
const proposal=S.generate().proposals[0],original=JSON.stringify(proposal.placements);
const prepared=Motion.prepare(proposal.placements);
assert.equal(prepared.ratio,9);
assert.equal(prepared.staticReview,'nominal-preflight-pass');
assert.equal(prepared.schema,Motion.schema);
assert.equal(prepared.approximateMotion,true);
assert.equal(prepared.physicalClearance,'not-verified');
assert.equal(prepared.independentToothReview,'not-reviewed');
assert.equal(prepared.physicalVerification,'not-tested');
assert.equal(prepared.readyForPublicLearning,false);
assert.equal(prepared.envelope.status,'no-static-envelope-warning');
assert.deepEqual(prepared.envelope.issues,[]);
assert.equal(prepared.envelope.minimumSampledSupportGapStuds,1);
assert.equal(prepared.toothPhase.totalFramesTested,98);
assert.equal(prepared.toothPhase.status,'sampled-2d-overlap-warning');
assert(prepared.toothPhase.totalOverlapFrames>0);
assert.equal(prepared.toothPhase.phasesDegrees['stage1-driven'],
 prepared.toothPhase.phasesDegrees['stage2-driver']);
for(const degrees of [0,45,90,180,360,-90,720]){
 const frame=Motion.sample(prepared,degrees);
 assert.equal(frame.inputDegrees,degrees);
 assert(Math.abs(frame.intermediateDegrees-(-degrees/3))<.00001);
 assert(Math.abs(frame.outputDegrees-degrees/9)<.00001);
 assert.equal(frame.placements.length,9);
 assert.equal(frame.physicalClearance,'not-verified');
 assert.equal(frame.status,'nominal-render-pose-only');
 assert.equal(frame.readyForPublicLearning,false);
 const map=Object.fromEntries(frame.placements.map(p=>[p.id,p]));
 assert.equal(map['stage1-driver'].along.length,3);
 assert.deepEqual(map['stage1-driven'].along,map['stage2-driver'].along);
 assert.deepEqual(map['intermediate-axle'].along,map['stage1-driven'].along);
 assert.deepEqual(map['output-axle'].along,map['stage2-driven'].along);
 assert.deepEqual(map['input-axle'].along,map['stage1-driver'].along);
 assert.deepEqual(map['support-front'].along,[1,0,0]);
 assert.deepEqual(map['support-back'].along,[1,0,0]);
 for(const id of ['stage1-driver','stage1-driven','stage2-driver','stage2-driven',
  'input-axle','intermediate-axle','output-axle']){
   const p=map[id];
   assert(Math.abs(Math.hypot(...p.along)-1)<1e-10);
   assert(Math.abs(p.along[2])<1e-10);
 }
}
assert.equal(Motion.sample(prepared,90).intermediateDegrees,-30);
assert.equal(Motion.sample(prepared,90).outputDegrees,10);
assert.equal(Motion.sample(prepared,360).intermediateDegrees,-120);
assert.equal(Motion.sample(prepared,360).outputDegrees,40);
assert.equal(Motion.sample(prepared,360).meshAngles['stage2-driver'],-120);
assert.equal(Motion.sample(prepared,360).meshAngles['stage2-driven'],40);
assert.equal(JSON.stringify(proposal.placements),original,'Animation must not modify editable snap-grid model');
const frame=Motion.sample(prepared,90);
const expected=frame.placements.find(p=>p.id==='stage1-driver');
const offset=(90+prepared.toothPhase.phasesDegrees['stage1-driver'])*Math.PI/180;
assert(Math.abs(expected.along[0]-Math.cos(offset))<1e-10);
assert(Math.abs(expected.along[1]-Math.sin(offset))<1e-10);
assert.throws(()=>C.place(expected),/cardinal|direction/i,
 'Non-cardinal animation poses must never go through static connection validation');
const alternate=S.generate({targetRatio:15,maxWidth:14,maxDepth:8,maxHeight:8}).proposals[0];
assert(alternate);
const second=Motion.prepare(alternate.placements);
assert.equal(second.ratio,15);
assert.equal(Motion.sample(second,360).outputDegrees,24);
assert.equal(Motion.sample(second,360).intermediateDegrees,-120);
const warnings=Motion.analyse(proposal.placements,{inputDegrees:360});
assert.equal(warnings.totalReduction,9);
assert.equal(warnings.pose.inputDegrees,360);
assert.equal(warnings.pose.outputDegrees,40);
assert.equal(warnings.dynamicCollisionSimulation,'sampled-2d-nominal-polygon-overlap-only');
assert.equal(warnings.toothPhase,'modelled-not-calibrated');
assert.equal(warnings.sampledToothInterference.totalFramesTested,98);
assert.equal(warnings.sampledToothInterference.readyForPublicLearning,false);
assert.equal(warnings.physicalVerification,'not-tested');
assert.equal(warnings.readyForPublicLearning,false);
assert.equal(warnings.nominalEnvelope.physicalClearance,'not-verified');
assert(warnings.warnings.some(w=>w.includes('not verified against genuine')));
assert(!JSON.stringify(warnings).includes('verified-tooth-phase'));
const displaced=proposal.placements.map(p=>p.id==='stage2-driven'?
 {...p,position:[p.position[0]+.5,p.position[1],p.position[2]]}:p);
const possible=Motion.envelope(proposal.placements.map(p=>p.id==='support-front'?
 {...p,position:[...p.position.slice(0,2),2]}:p));
assert.equal(possible.status,'possible-interference');
assert(possible.issues.some(i=>i.code==='ROTATING_ENVELOPE_OVERLAP'));
assert(possible.issues.every(i=>i.staticPartId==='support-front'));
assert.equal(possible.physicalClearance,'not-verified');
assert.throws(()=>Motion.prepare(displaced),/must pass/);
assert.throws(()=>Motion.prepare(proposal.placements.filter(x=>x.id!=='support-front')),/nine-piece/);
assert.throws(()=>Motion.sample(null,90),/Prepare/);
assert.throws(()=>Motion.sample(prepared,Infinity),/angle/);
assert.throws(()=>Motion.sample(prepared,36001),/angle/);
console.log('PASS two-stage ideal motion: tooth-count rotations, shared shaft phase, stationary supports, independent render poses, envelope screen and explicit physical limits.');