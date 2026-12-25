const assert=require('node:assert/strict'),R=require('./car-differential-axial-search'),D=require('./car-differential-diagnostic'),C=require('./connections'),B=require('./cad-bridge'),W=require('./scripts/cad-differential-diagnostic.cjs');
const r=R.search();assert.equal(r.tested,2916);assert.equal(r.feasible,7);assert.equal(r.physicalFitCertified,false);
const best=r.selected,p=best.proof;assert.deepEqual(best.inputs,{negative:{tipLdu:10.5,inwardLdu:.5,outwardLdu:.5,caseGapLdu:.5},positive:{tipLdu:10.5,inwardLdu:.5,outwardLdu:.5,caseGapLdu:1}});
assert.equal(p.vertices.length,8);assert(p.fullShaftRectangleFeasible&&p.coupledLinearExtrema&&p.ok);
assert.deepEqual(p.caseShiftRangeLdu,[-1,1.5]);assert.equal(p.minimumCavityFreedomLdu,.5);
assert.deepEqual(p.seats.map(s=>[s.minTipLdu,s.maxTipLdu,s.minimumSampledBottomGapLdu,s.minimumKeyOverlapLdu]),[[10,12.5,.5,4.5],[9.5,12,1.5,5]]);
assert.equal(p.physicalFitCertified,false);
const legacy={negative:{tipLdu:10.5,inwardLdu:1,outwardLdu:1,caseGapLdu:0},positive:{tipLdu:10.5,inwardLdu:1,outwardLdu:1,caseGapLdu:2}};
assert(!R.evaluate(legacy).ok);assert(!R.evaluate({...best.inputs,negative:{...best.inputs.negative,caseGapLdu:0}}).ok);
assert(!R.evaluate({...best.inputs,positive:{...best.inputs.positive,outwardLdu:1.5}}).ok);
assert.throws(()=>R.evaluate({negative:{tipLdu:NaN},positive:best.inputs.positive}));
for(let n=-.5;n<=.5+.0001;n+=.05)for(let q=-.5;q<=.5+.0001;q+=.05){
 const lo=-.5-n,hi=1+q;assert(hi-lo>=.5-1e-8);
 for(let t=0;t<=1.0001;t+=.1){const h=lo+(hi-lo)*Math.min(1,t),nt=10.5+n+h,pt=10.5+q-h;
  assert(nt>=10-1e-8&&nt<=12.5+1e-8&&pt>=9.5-1e-8&&pt<=12+1e-8);
 }
}
// Fine collar settings are permitted only along the existing bore axis.
// Transverse precision and other structural component grids are unchanged.
const bush=(position,axis=[0,0,1],along=[1,0,0])=>({id:'b',part:'4265c',position,axis,along});
assert.deepEqual(C.place(bush([0,0,1.775])).position,[0,0,1.775]);
assert.deepEqual(C.place(bush([0,-1.775,0],[0,-1,0])).position,[0,-1.775,0]);
assert.throws(()=>C.place(bush([.025,0,1.775])),/position/);
assert.throws(()=>C.place(bush([0,0,1.777])),/position/);
assert.deepEqual(C.place({...bush([0,0,1.775]),part:'3737'}).position,[0,0,1.775]);
assert.throws(()=>C.place({...bush([.025,0,1.775]),part:'3737'}),/position/);
assert.throws(()=>C.place({...bush([0,0,1.775]),part:'32524'}),/position/);
for(const wheelDiameterMm of [56,81.6]){
 const d=D.generateRetained({wheelDiameterMm}),s=d.summary,old=D.generate({wheelDiameterMm});
 assert.equal(d.status,'retained-source-key-range-diagnostic');assert.equal(d.regularPlacements.length,110);assert.equal(d.records.length,117);
 assert(C.validateAssembly(d.regularPlacements).ok);assert(B.verifyRoundTrip(d.regularPlacements).unchanged);
 assert.equal(s.retainedMates,old.summary.retainedMates);
 const changed=d.regularPlacements.filter((q,i)=>JSON.stringify(q)!==JSON.stringify(old.regularPlacements[i])).map(q=>q.id).sort();
 assert.deepEqual(changed,['left-diff-stop','left-input-stop-0','left-input-stop-1','right-diff-stop','right-input-stop-0','right-input-stop-1']);
 assert.equal(s.caseOffsetNativeLdu,.25);assert(s.fullHardStopKeyRangePassesPolicy&&s.fullOutputInterfaceTravelPassesSampledPolicy);assert.equal(old.summary.fullHardStopKeyRangePassesPolicy,false);
 assert.deepEqual(s.seat.map(q=>q.hardStopMinimumKeyOverlapLdu),[5,4.5]);assert.deepEqual(s.seat.map(q=>q.hardStopSampledBottomGapLdu),[1.5,.5]);
 assert.equal(s.axialSearchEvidence.tested,2916);assert.deepEqual(s.axialSearchEvidence.proof,p);assert.deepEqual(s.axialSearchEvidence.fullCaseBlockers,[]);
 assert.equal(s.axialSearchEvidence.priorBoreCoverage.length,22);assert(Math.min(...s.axialSearchEvidence.priorBoreCoverage.map(q=>q.minimumAxialCoverageMarginLdu))>=3);
 assert.equal(s.motion.sides.left.minDegrees,-20);assert.equal(s.motion.sides.right.maxDegrees,20);
 for(const k of ['fullNominalAxialRangeAccepted','sourceRunningClearanceVerified','sourceInternalMeshVerified','differentialDriveVerified','pinionInstalled','physicalFitCertified'])assert.equal(s[k],false);
 const prepared=W.prepare('/tmp/differential-retained-test',wheelDiameterMm,'searched');assert.equal(prepared.expected.length,117);assert.equal(prepared.jobs.length,9);assert.equal(prepared.design.summary.fullOutputInterfaceTravelPassesSampledPolicy,true);
}
assert.throws(()=>D.generate({retentionMode:'bad'}));
console.log('2916 exact coupled axial configurations, seven pass; selected eight-vertex proof, fine axial-only collar settings, both complete source interface envelopes and mapped prior bore coverage, separate diagnostics; no overall running/physical certification.');
