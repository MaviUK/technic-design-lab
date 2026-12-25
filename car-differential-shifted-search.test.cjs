const assert=require('node:assert/strict'),T=require('./car-differential-shifted-search'),P=require('./car-differential-offset-profile'),R=require('./car-differential-axial-search'),Old=require('./car-differential-pinion-profile'),D=require('./car-differential-diagnostic'),C=require('./connections'),B=require('./cad-bridge'),W=require('./scripts/cad-differential-diagnostic.cjs');
const s=T.search(),q=s.selected;
assert.deepEqual(P.parts,Old.parts);assert.equal(P.cells.length,135);assert.equal(P.poseCount,1620);assert.equal(P.passingCells,101);
assert.equal(s.tested,147);assert.equal(s.axialPassed,49);assert.equal(s.feasible,2);
assert.equal(q.translationLdu,1.5);assert.equal(q.baseIndex,0);assert.equal(q.pinionCentreXLdu,40.5);assert.deepEqual(q.proof.caseShiftRangeLdu,[.5,3]);assert.deepEqual(q.mesh.pinionXRangeLdu,[40,41]);assert.equal(q.mesh.cellCount,55);assert.equal(q.mesh.finitePoseCount,660);assert.equal(q.mesh.failedCellCount,0);
assert.equal(q.mesh.fullContinuousMeshAccepted,false);assert.equal(q.mesh.physicalFitCertified,false);
const base=R.search();
for(const candidate of base.candidates)for(const delta of T.policy.translationsLdu){
 const moved=R.evaluate(T.translate(candidate.inputs,delta)),before=candidate.proof;assert(moved.ok);assert.deepEqual(moved.seats,before.seats);
 assert.deepEqual(moved.caseShiftRangeLdu,before.caseShiftRangeLdu.map(v=>v+delta));
 assert.deepEqual(moved.vertices.map(v=>[v.negativeTipLdu,v.positiveTipLdu]),before.vertices.map(v=>[v.negativeTipLdu,v.positiveTipLdu]));
}
assert.throws(()=>T.translate(base.selected.inputs,.35));assert(!T.meshWindow(base.selected.proof,q.pinionCentreXLdu).ok);
const corrupt=JSON.parse(JSON.stringify(P)),match=corrupt.cells.find(c=>c.h===.5&&c.x===40);match.crossPoses=1;
assert(!T.meshWindow(q.proof,q.pinionCentreXLdu,corrupt).ok);assert(!T.meshWindow(q.proof,q.pinionCentreXLdu,{...P,cells:P.cells.filter(c=>c.h!==.5)}).ok);
assert(!T.meshWindow(q.proof,q.pinionCentreXLdu,{...P,cells:P.cells.concat(P.cells[0])}).ok);assert(!T.meshWindow(q.proof,q.pinionCentreXLdu,{...P,policy:{...P.policy,phaseDeg:0}}).ok);assert(!T.meshWindow(q.proof,q.pinionCentreXLdu,{...P,policy:{...P.policy,nearWitnessLdu:9}}).ok);
assert(s.cycleEvidence?.passed);assert.equal(s.cycleEvidence.poseCount,3360);assert.equal(s.cycleEvidence.crownRevolutions,3);assert.equal(s.cycleEvidence.pinionRevolutions,7);
assert.deepEqual(s.cycleEvidence.cases.map(c=>[c.h,c.x]),[[.5,40],[.5,41],[3,40],[3,41],[1.75,40.5]]);
assert(s.cycleEvidence.cases.every(c=>c.poses===672&&c.sampledPolicyPassed&&c.crossPoses===0&&c.noWitnessPoses===0));
const badCycle={...P,cycle:{...P.cycle,cases:P.cycle.cases.map((c,i)=>i?c:{...c,noWitnessPoses:1})}};assert.equal(T.search(badCycle).cycleEvidence.passed,false);
for(const axis of [[1,0,0],[0,-1,0],[0,0,1]]){
 const along=axis[0]?[0,1,0]:[1,0,0],p={id:'axle',part:'3737',position:axis.map(a=>a*5.575),axis,along};
 assert.deepEqual(C.place(p).position,p.position);assert.throws(()=>C.place({...p,position:p.position.map((v,i)=>v+along[i]*.025)}),/position/);assert.throws(()=>C.place({...p,position:axis.map(a=>a*5.576)}),/position/);
}
for(const wheelDiameterMm of [56,81.6]){
 const a=D.generateRetained({wheelDiameterMm}),b=D.generateShifted({wheelDiameterMm});assert.equal(b.status,'shifted-source-mesh-window-diagnostic');assert.equal(b.regularPlacements.length,110);assert.equal(b.records.length,117);
 assert(C.validateAssembly(b.regularPlacements).ok);assert(B.verifyRoundTrip(b.regularPlacements).unchanged);
 assert.deepEqual(C.validateAssembly(b.regularPlacements).mates,C.validateAssembly(a.regularPlacements).mates);
 assert.deepEqual(b.regularPlacements.filter((p,i)=>JSON.stringify(p)!==JSON.stringify(a.regularPlacements[i])).map(p=>p.id).sort(),['left-diff-stop','left-input','right-diff-stop','right-input']);
 assert.deepEqual(b.summary.axialSearchEvidence.proof,q.proof);
 assert.deepEqual(b.summary.seat.map(x=>[x.hardStopMinimumKeyOverlapLdu,x.hardStopSampledBottomGapLdu]),[[5,1.5],[4.5,.5]]);
 assert.equal(b.summary.axialSearchEvidence.priorBoreCoverage.length,22);assert.equal(Math.min(...b.summary.axialSearchEvidence.priorBoreCoverage.map(x=>x.minimumAxialCoverageMarginLdu)),1.5);assert.deepEqual(b.summary.axialSearchEvidence.fullCaseBlockers,[]);
 assert.equal(b.summary.motion.sides.left.minDegrees,-20);assert.equal(b.summary.motion.sides.right.maxDegrees,20);
 assert.equal(b.summary.caseOffsetNativeLdu,1.75);assert.deepEqual(b.summary.shiftedMeshWindowEvidence.cycle,s.cycleEvidence);
 for(const k of ['sourceRunningClearanceVerified','sourceInternalMeshVerified','differentialDriveVerified','pinionInstalled','physicalFitCertified','fullNominalAxialRangeAccepted'])assert.equal(b.summary[k],false);
 const w=W.prepare('/tmp/offset-study',wheelDiameterMm,'shifted');assert.equal(w.expected.length,117);assert.equal(w.jobs.length,9);
}
console.log('Translated co-designed source window: 147 competing configurations, 55 retained cells/660 finite poses, 3:7 full-cycle finite samples, all previous geometry and output mates preserved, no installed pinion/continuous mesh/physical certification.');
