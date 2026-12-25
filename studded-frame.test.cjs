const assert=require('node:assert/strict'),P=require('./parts'),C=require('./connections'),
 G=require('./mechanism-generator'),S=require('./two-stage-gearbox'),Motion=require('./gear-motion'),T=require('./gear-profile'),Mesh=require('./gear-mesh-section');
const def=id=>P.byId[id],place=(id,part,position,axis=[0,0,1],along=[1,0,0])=>({id,part,position,axis,along});
const plate=place('plate','3034',[0,-.7,0]),brick=place('brick','3700',[.5,0,0]);
let check=C.validateAssembly([plate,brick]);
assert.equal(check.ok,true);assert.equal(check.mates.filter(m=>m.type==='stud-clutch').length,2);
assert.equal(C.validateAssembly([plate,{...brick,position:[1,0,0]}]).ok,false);
assert.equal(C.validateAssembly([plate,{...brick,position:[.5,.1,0]}]).ok,false);
assert.equal(C.validateAssembly([plate,{...brick,position:[.5,0,0],axis:[0,0,-1]}]).ok,false);
for(const [a,b,spacing] of [['10928','4019',1.5],['4019','3648b',2.5],['4019','3649',3.5]]){
 const ratio=def(b).teeth/def(a).teeth;
 const pair=G.generate({connectedFrameOnly:true,targetRatio:ratio,maxWidth:16,maxHeight:6,maxDepth:8,availableParts:a+':1,'+b+':1,3034:2,3832:2,2445:2,4282:2,32000:2,3700:2,3666:2,4519:2'}); 
 const p=pair.proposals[0];assert(p);assert.equal(p.ratio,ratio);assert.equal(p.placements.length,12);
 assert.equal(p.externalFixtureRequired,false);assert.equal(p.frameReview.status,'nominal-frame-connected');
 assert.equal(p.frameReview.studContacts,16);assert.equal(p.frameReview.twoStudJoints,8);
 assert.equal(G.safeExport(pair).externalFixtureRequired,false);
 assert.equal(p.physicalVerification,'not-tested');
 const cmp=S.generate({connectedFrameOnly:true,targetRatio:ratio*ratio,maxWidth:16,maxDepth:8,maxHeight:10});
 const q=cmp.proposals[0];assert(q);assert.equal(q.ratio,ratio*ratio);
 assert.equal(q.placements.length,17);assert.equal(q.externalFixtureRequired,false);
 assert.deepEqual(q.stages.map(s=>s.pitch.actualCentreStuds),[spacing,spacing]);
 assert(q.preflight.axles.every(s=>s.bilateral&&s.roundBearingCount===2));
 assert.equal(q.frameReview.componentCount,1);assert.equal(q.frameReview.twoStudJoints,10);assert.equal(q.frameReview.studContacts,20);
 assert.equal(C.validateAssembly(q.placements.filter(p=>/^support-|^frame-/.test(p.id))).ok,true);
 assert.equal(S.safeExport(cmp).frameReview.status,'nominal-frame-connected');
 assert.equal(T.twoStageLayout(q.placements),'studded-frame-offset');assert.deepEqual(Mesh.supportedGearboxIds(q.placements),[a,b]);
 const m=Motion.prepare(q.placements);assert.equal(m.envelope.status,'no-static-envelope-warning');assert.equal(m.externalFixtureRequired,false);
 assert.equal(m.frameReview.twoStudJoints,10);assert.equal(Motion.sample(m,360).placements.length,17);
 const bad=q.placements.map(p=>p.id==='frame-rail-left'?{...p,position:[p.position[0],p.position[1],p.position[2]+1]}:p);
 assert.equal(S.review(bad).status,'review-needed');
 assert(S.review(bad).issues.some(i=>i.code==='FRAME_JOINT_INCOMPLETE'));
 assert.throws(()=>Motion.prepare(bad),/preflight/);
}
const narrow=S.generate({connectedFrameOnly:true,targetRatio:4,maxWidth:6,maxHeight:10});assert.equal(narrow.proposals.length,0);
const missing=S.generate({connectedFrameOnly:true,targetRatio:4,maxWidth:16,maxHeight:10,availableParts:'10928:2,4019:2,3034:2,32000:4,3700:2,4477:1,44294:3'});assert.equal(missing.proposals.length,0);
assert.equal(S.generate().proposals[0].placements.length,9);assert.equal(S.generate({offsetOnly:true,targetRatio:4}).proposals[0].placements.length,13);
console.log('PASS nominal interconnected studded frames: exact mounting patterns, multi-stud joints, independent structural graph, fixture-free topology, stock/space checks, broken-joint rejection, motion and legacy layouts.');
