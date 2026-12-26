const assert=require('node:assert/strict'),R=require('./car-compact-shock-mount-review'),P=require('./car-compact-shock-mount-source-profile'),S=require('./car-compact-shock-mount-search');
for(const f of Object.values(P.fixtures)){
 const q=R.assess(f.fixture);assert.equal(q.status,'withheld');assert(q.sourceEvidence);assert(q.eligibleOptions>0);assert(q.sourceEvidence.ports.frameUnused>0);assert(q.sourceEvidence.search.stationarySourceBracketsChecked>0);assert(q.sourceEvidence.search.movingSourceBracketsChecked>0);
 for(const k of ['physicalFitCertified','vehicleInstalled','sourceMotionAccepted','groundClearanceAccepted','coilDeformationVerified','pairedSuspensionAccepted','exportAvailable'])assert.equal(q[k],false);
 assert.deepEqual(q.sourceEvidence,f);
 assert.equal(f.verticalScreen.screenedCount,q.neutralPasses);assert.equal(q.verticalCandidates,q.verticalPassBySide.negative+q.verticalPassBySide.positive);assert(q.verticalCandidates<=q.neutralPasses);assert(f.search.distinctNeutralEyePairs<=q.neutralPasses&&f.verticalScreen.distinctPassingEyePairs<=q.verticalCandidates);
 assert(f.verticalScreen.verticalWitnesses.every(x=>x.samples.length===5&&x.continuousRigidVerticalMarginLowerLdu<=Math.min(...x.samples.map(s=>s.marginLdu))+.001&&x.physicalFitCertified===false));
 assert.match(f.search.neutralPassDigest,/^[0-9a-f]{64}$/);assert.match(f.verticalScreen.screenDigest,/^[0-9a-f]{64}$/);
 const failures=f.search.observedFirstRejections;assert.equal(failures.reduce((n,row)=>n+row.count,0)+q.neutralPasses,q.eligibleOptions);assert(failures.every(x=>x.witness&&Array.isArray(x.witness.lowerEye)&&x.witness.span.ok));
 assert.equal(q.sourceEvidence.pinSource.id,'6558');assert.deepEqual(q.sourceEvidence.pinSource.bounds.min[0],-30);assert.deepEqual(q.sourceEvidence.pinSource.bounds.max[0],30);
 q.sourceEvidence.search.counters.direct.eligible=-1;assert.notEqual(R.assess(f.fixture).sourceEvidence.search.counters.direct.eligible,-1);
}
for(const f of [{wheelDiameterMm:56,trackStuds:24},{wheelDiameterMm:56,trackStuds:24,verticalTravelEachWayStuds:.55},{wheelDiameterMm:81.6,trackStuds:23},{wheelDiameterMm:56,trackStuds:23,verticalTravelEachWayStuds:.575}])assert.equal(R.assess(f).sourceEvidence,null);
assert.match(S.scope,/Compressed spring coil deformation/);
console.log('PASS exact source mount study binding, counts, frame ports, rejection witness, unsupported widths/travel, immutable evidence and no source/physical promotion.');
