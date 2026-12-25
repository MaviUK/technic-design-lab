const assert=require('node:assert/strict'),C=require('./connections'),P=require('./parts'),G=require('./car-gear-transmission'),D=require('./car-supported-driveline'),M=require('./editor-model');
const X=[1,0,0],Y=[0,1,0],Z=[0,0,1],part=(id,part,position,axis=Y,along=X)=>({id,part,position,axis,along,colour_key:'unspecified'}),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
// Original independent engineering coupon. Two connected spliced rails,
// retained primary shaft in a transverse frame, and a pivoting outboard
// beam to exercise the conservative swept-obstruction gate. No photo data.
const raw=[];
for(const z of [-5,5]){
 raw.push(part('rail-a-'+z,'32278',[20.5,4,z]),part('rail-b-'+z,'32278',[35.5,4,z]),part('splice-'+z,'32316',[32.5,5,z]));
 for(const x of [33.5,34.5,35.5,36.5])raw.push(part('splice-pin-'+z+'-'+x,'2780',[x,4.5,z]));
 for(const x of [37.5,43.5])raw.push(part('rear-frame-pin-'+z+'-'+x,'2780',[x,4.5,z]));
}
raw.push(part('drive-frame','39794',[40.5,5,0],Y,Z),part('drive-shaft','3708',[40.5,5,0],X,Z),part('drive-low-stop','4265c',[36.7,5,0],X,Z),part('drive-high-stop','4265c',[44.3,5,0],X,Z),
 part('moving-arm','32523',[20.5,5,-5],Y,[0,0,-1]),part('arm-pin','3673',[20.5,4.5,-5]));
const v=C.validateAssembly(raw);assert(v.ok&&v.components.length===1,JSON.stringify(v.issues));
const frame=C.place(raw.find(p=>p.id==='drive-frame')),bearing=frame.ports.filter(p=>p.center[2]===0&&p.axis[0]===1);
const motion={front:{minDegrees:-18,maxDegrees:18},rear:{sides:{left:{minDegrees:-20,maxDegrees:20},right:{minDegrees:-20,maxDegrees:20}}}},
 parent={id:'coupon',label:'Original gear coupon',placements:raw,kinematics:{front:{groups:{'moving-arm':'left'},pivots:{left:[20.5,5,-5]},lever:2},rear:{groups:{},pivots:{}}},pairs:[],summary:{packageId:'coupon',motion,bearingSpanStuds:6,bearings:bearing.map(q=>({centre:q.center,port:q.index,partId:'drive-frame'})),interfaces:[{role:'transmission-facing-input',side:'low-x'},{role:'rear-facing-output',side:'high-x',stationaryExposedKeyRangeStuds:[44.6,46.45]}],remainingZones:[{id:'rear-drive',status:'reserved',box:{min:[39,5,-1.5],max:[42,7,1.5]}},{id:'transmission',status:'reserved',box:{min:[20,5,-1.5],max:[34,6.5,1.5]}}]}},
 target={dimensions:{lengthStuds:55,widthStuds:24,heightStuds:16}},before=JSON.stringify(parent),r=G.solve(parent,target);
assert(r.ok,r.reason);assert.equal(JSON.stringify(parent),before);assert(r.validation.ok&&r.validation.components.length===1);
const s=r.summary;assert.equal(s.gearPart,'4019');assert.equal(s.ratio,-1);assert.equal(s.centreDistanceStuds,2);assert.equal(s.minimumAxialFaceOverlapStuds,.8);assert.equal(s.maximumIndependentGearShiftStuds,.2);assert.equal(s.phase.trial.framesTested,49);assert.equal(s.phase.trial.overlapFrames,0);assert.equal(s.inputFrameAnchorPins.length,4);assert.equal(s.inputBearingSpanStuds,6);assert(s.inputExposedKeyStuds>=.5&&s.rearExposedKeyStuds>=.5&&s.sweptClearanceStuds>=G.policy.minimumSweptGapStuds);assert(s.transmissionReallocated.after.max[0]-s.transmissionReallocated.after.min[0]>=3);assert(!s.driveToWheelsVerified&&!s.engineCoupled&&!s.physicalFitCertified&&s.targetEvidence==='dimensional-bench-envelope');
assert(v.mates.every(m=>r.validation.mates.some(q=>same(m,q))));
for(const id of ['drive-shaft','train-input-shaft']){const mates=r.validation.mates.filter(m=>m.shaft===id);assert.equal(mates.filter(m=>m.type==='free-rotation').length,2);assert.equal(mates.filter(m=>m.type==='keyed').length,5);}
assert.equal(r.validation.mates.filter(m=>m.type==='gear-pitch').length,1);
assert.equal(M.bom(r.placements).reduce((n,p)=>n+p.quantity,0),r.placements.length);
const c={...parent,placements:r.placements,summary:{...parent.summary,...s}},neutral=G.pose(c,{front:0});assert.deepEqual(neutral,r.placements);
const preview=G.pose(c,{input:90,front:12,left:0,right:0}),main=preview.find(p=>p.id==='drive-shaft'),input=preview.find(p=>p.id==='train-input-shaft'),expected=(s.phase.outputPhaseDegrees-90)*Math.PI/180;
assert(Math.abs(input.along[1]+1)<1e-8&&Math.abs(input.along[2])<1e-8);assert(Math.abs(main.along[1]+Math.sin(expected))<1e-8&&Math.abs(main.along[2]-Math.cos(expected))<1e-8);
assert.deepEqual(preview.find(p=>p.id==='moving-arm'),D.pose(c,{front:12,left:0,right:0}).find(p=>p.id==='moving-arm'));assert.deepEqual(c.placements,r.placements);
assert.throws(()=>G.pose(c,{input:361}),/outside/);assert.throws(()=>G.pose(c,{input:NaN}),/outside/);
assert(!G.solve(parent,{dimensions:{...target.dimensions,heightStuds:4}}).ok);
const blocked={...parent,summary:{...parent.summary,remainingZones:[...parent.summary.remainingZones,{id:'interior',status:'reserved',box:{min:[20,0,-6],max:[38,10,6]}}]}};assert(!G.solve(blocked,target).ok);
const withheld=G.generate({parent:{mechanical:{study:{target}}},candidates:[{...parent,placements:[]}]});assert.equal(withheld.candidates[0].summary.installedGears,0);assert.throws(()=>G.exportStudy(withheld,withheld.candidates[0].id),/Choose/);
console.log('PASS v1.03 original retained 16T stage coupon, exact pin and shaft mates, independent gear float, phase preview, neutral BOM, protected-bay and envelope withholding.',r.placements.length,'parts');
