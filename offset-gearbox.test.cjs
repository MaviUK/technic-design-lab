const assert=require('node:assert/strict');
const G=require('./mechanism-generator'),S=require('./two-stage-gearbox'),
 P=require('./parts'),D=require('./drivetrain-preflight'),C=require('./connections'),
 M=require('./gear-motion'),T=require('./gear-profile'),Mesh=require('./gear-mesh-section');
const cases=[
 {ids:['10928','4019'],ratio:2,spacing:1.5},
 {ids:['4019','3648b'],ratio:1.5,spacing:2.5},
 {ids:['4019','3649'],ratio:2.5,spacing:3.5}
];
for(const {ids:[a,b],ratio,spacing} of cases){
 const result=G.generate({offsetOnly:true,targetRatio:ratio,maxDepth:8,maxWidth:15,
   availableParts:a+':1,'+b+':1,43857:4,4519:2'});
 const p=result.proposals[0];assert(p);
 assert.equal(p.ratio,ratio);assert.equal(p.shaftCentreStuds,spacing);
 assert.equal(p.driverId,a);assert.equal(p.drivenId,b);
 assert.equal(p.placements.length,8);
 assert.equal(p.bom.find(row=>row.id==='43857').quantity,4);
 assert(p.preflight.support.every(s=>s.bilateral&&s.roundBearingCount===2));
 assert.equal(p.externalFixtureRequired,true);
 assert.equal(G.safeExport(result).externalFixtureRequired,true);
 assert.equal(p.physicalVerification,'not-tested');assert.equal(p.readyForPublicLearning,false);
 assert.equal(G.generate({offsetOnly:true,targetRatio:ratio,availableParts:a+':1,'+b+':1,43857:3,4519:2'}).proposals.length,0);
 assert.equal(G.generate({offsetOnly:false,targetRatio:ratio,availableParts:a+':1,'+b+':1,43857:4,4519:2'}).proposals.length,0);
 const compound=S.generate({offsetOnly:true,targetRatio:ratio*ratio,maxWidth:15,maxDepth:8,maxHeight:8,
   availableParts:a+':2,'+b+':2,43857:6,44294:3'});
 const q=compound.proposals[0];assert(q);
 assert.equal(q.ratio,ratio*ratio);assert.equal(q.placements.length,13);
 assert.deepEqual(q.stages.map(s=>s.pitch.actualCentreStuds),[spacing,spacing]);
 assert.equal(q.preflight.bearingCount,6);assert.equal(q.externalFixtureRequired,true);
 assert(q.preflight.axles.every(s=>s.bilateral&&s.roundBearingCount===2));
 assert.equal(C.validateAssembly(q.placements).ok,true);
 assert.equal(S.safeExport(compound).externalFixtureRequired,true);
 assert.deepEqual(Mesh.supportedGearboxIds(q.placements),[a,b]);
 assert.equal(T.twoStageLayout(q.placements),'external-fixture-offset');
 const prepared=M.prepare(q.placements),motion=M.sample(prepared,360);
 assert.equal(prepared.envelope.status,'no-static-envelope-warning');
 assert.equal(prepared.envelope.minimumSampledSupportGapStuds,1);
 assert.equal(prepared.externalFixtureRequired,true);
 assert.equal(motion.placements.length,13);
 assert(Math.abs(motion.outputDegrees-360/(ratio*ratio))<1e-6);
 assert.equal(M.analyse(q.placements).externalFixtureRequired,true);
 const bad=q.placements.map(p=>p.id==='support-front-input'?{...p,position:[p.position[0]+.5,0,0]}:p);
 assert.equal(S.review(bad).status,'review-needed');
 assert(S.review(bad).issues.some(i=>i.code==='OFFSET_SUPPORT_POSITION'));
 assert.throws(()=>M.prepare(bad),/preflight/);
 assert.throws(()=>S.review(q.placements.slice(1)),/nine named/);
 assert.equal(S.generate({offsetOnly:true,targetRatio:ratio*ratio,availableParts:a+':2,'+b+':2,43857:5,44294:3'}).proposals.length,0);
}
const mixed=S.generate({offsetOnly:true,targetRatio:7.5,maxWidth:15,maxDepth:8,maxHeight:8}).proposals[0];
assert.equal(mixed.ratio,7.5);assert(mixed.stages.some(s=>G.halfSpacing(s.pitch.actualCentreStuds)));
assert(mixed.stages.some(s=>Number.isInteger(s.pitch.actualCentreStuds)));
assert.equal(S.generate().proposals[0].placements.length,9);
assert.equal(G.generate().proposals[0].placements.length,6);
assert.equal(S.generate({offsetOnly:true,targetRatio:4,maxHeight:6}).proposals.length,0);
assert.equal(G.generate({offsetOnly:true,targetRatio:2,availableParts:'10928:1,94925:1,43857:4,4519:2'}).proposals.length,0);
console.log('PASS experimental half-stud pair and compound layouts, supported exact variants, 4/6 independent bearings, fixture warnings, stock and space limits, mixed spacing, motion, invalid offset rejection and legacy regressions.');
