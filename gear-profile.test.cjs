const assert=require('node:assert/strict');
const T=require('./gear-profile.js'),P=require('./parts.js'),
 M=require('./editor-model.js'),S=require('./two-stage-gearbox.js');
const a=P.byId['10928'],b=P.byId['3648b'],c=P.byId['3649'];
assert.equal(T.schema,'technic-nominal-tooth-profile-v1');
for(const d of [a,b,c]){
 const t=T.descriptor(d);
 assert.equal(t.pressureAngleDegrees,20);
 assert.equal(t.model,'involute-inspired-flanks-not-measured-lego');
 assert.equal(t.undercutTreatment,'not-calibrated');
 assert(t.rootRadius<t.pitchRadius&&t.tipRadius>t.pitchRadius);
 const shape=T.outline(d);
 assert(shape.length>=d.teeth*10);
 assert(Object.isFrozen(shape));
 assert(shape.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.radius>0));
 assert.strictEqual(T.outline(d),shape,'Local immutable profile cache must be stable');
 const poly=T.polygon(d,90,[2,3]);
 assert.equal(poly.length,shape.length);
 assert(Math.abs(poly[0][0]-(2-shape[0].y))<.0000001);
 assert(Math.abs(poly[0][1]-(3+shape[0].x))<.0000001);
 const mesh=M.mesh(d);
 assert(mesh.positions.length>100);
 assert.equal(mesh.positions.length,shape.length*72,
  'Each displayed nominal tooth outline segment should match the tested profile polygon');
 assert(Math.abs(mesh.positions[0]-shape[0].x)<.00001);
 assert(Math.abs(mesh.positions[1]-shape[0].y)<.00001);
}
assert.equal(T.overlaps(T.polygon(a,0,[0,0]),T.polygon(b,0,[10,0])),false);
assert.equal(T.overlaps(T.polygon(a,0,[0,0]),T.polygon(a,0,[0,0])),true);
assert.throws(()=>T.outline(P.byId['32270']),/Only supported/);
assert.throws(()=>T.outline(P.byId['2780']),/Only supported/);
assert.throws(()=>T.polygon(a,Infinity,[0,0]),/Invalid nominal polygon/);
assert.throws(()=>T.polygon(a,0,[NaN,0]),/Invalid nominal polygon/);
assert.throws(()=>T.stageTrial(a,b,[[0,0],[2,0]],0,0,1,-1/3,{frames:200}),/Invalid bounded/);
const broken=T.stageTrial(a,b,[[0,0],[2,0]],0,0,1,-1/3,{frames:49});
const offset=T.stageTrial(a,b,[[0,0],[2,0]],0,7.5,1,-1/3,{frames:49});
assert(broken.overlapFrames>offset.overlapFrames,'Nominal phase matters for tapered tooth polygons');
assert.equal(broken.framesTested,49);
assert.equal(broken.result,'model-overlap-detected');
const g=S.generate().proposals[0];
assert(g);
const study=T.phaseStudy(g.placements,P.byId);
assert.equal(study.schema,T.schema);
assert.equal(study.model,'unverified-involute-inspired-2d-tooth-polygons');
assert.equal(study.pressureAngleDegrees,20);
assert.equal(study.stages.length,2);
assert.equal(study.framesPerStage,49);
assert.equal(study.totalFramesTested,98);
assert.equal(study.totalOverlapFrames,
 study.stages[0].trial.overlapFrames+study.stages[1].trial.overlapFrames);
assert(study.totalOverlapFrames>0,'Uncalibrated model must not silently report perfect real-life fit');
assert.equal(study.status,'sampled-2d-overlap-warning');
assert.equal(study.phasesDegrees['stage1-driven'],study.phasesDegrees['stage2-driver']);
assert.equal(study.phasesDegrees['intermediate-axle'],study.phasesDegrees['stage2-driver']);
assert.equal(study.phasesDegrees['input-axle'],study.phasesDegrees['stage1-driver']);
assert.equal(study.phasesDegrees['output-axle'],study.phasesDegrees['stage2-driven']);
assert.equal(study.realToothProfile,'not-measured');
assert.equal(study.dynamic3dCollision,'not-performed');
assert.equal(study.physicalVerification,'not-tested');
assert.equal(study.readyForPublicLearning,false);
assert(!Object.hasOwn(study,'verifiedClearance'));
assert.throws(()=>T.phaseStudy([],P.byId),/original nine-piece/);
assert.throws(()=>T.phaseStudy(g.placements,P.byId,{frames:200}),/exceeds bounded/);
assert.throws(()=>T.phaseStudy(g.placements.map(p=>p.id==='stage2-driven'?
 {...p,position:[p.position[0],p.position[1]+1,p.position[2]]}:p),P.byId),
 /horizontal gear centre lines/);

const alt=S.generate({targetRatio:15,maxWidth:14,maxDepth:8,maxHeight:8}).proposals[0];
assert(alt);
const studyAlt=T.phaseStudy(alt.placements,P.byId,{frames:25,phaseSteps:6});
assert.equal(studyAlt.totalFramesTested,50);
assert.equal(studyAlt.readyForPublicLearning,false);
console.log('PASS nominal involute-inspired profile, matching 3D gear mesh, phase-sensitive polygon overlap and coupled two-stage phase search with explicit non-physical status.');