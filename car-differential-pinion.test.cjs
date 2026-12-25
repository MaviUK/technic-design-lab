const assert=require('node:assert/strict'),M=require('./scripts/cad-bevel-mesh.cjs'),P=require('./car-differential-pinion-profile'),S=require('./scripts/cad-differential-pinion.cjs'),D=require('./scripts/cad-differential-pinion-diagnostic.cjs'),R=require('./car-differential-axial-search'),Native=require('./cad-native-parts'),Crown=require('./car-differential-source-profile');
const t=M.triangle([[0,0,0],[4,0,0],[0,4,0]]);
assert(M.intersects(t,M.triangle([[1,1,-1],[1,1,1],[2,2,0]])));
assert(!M.intersects(t,M.triangle([[3,3,0],[4,3,0],[3,4,0]])),'Coplanar overlapping bounding boxes can be disjoint');
assert(M.intersects(t,M.triangle([[1,1,0],[2,1,0],[1,2,0]])));
assert(M.intersects(t,M.triangle([[4,0,0],[4,1,0],[5,0,0]])),'Even point touch is counted as a source intersection');
assert(!M.intersects(t,M.triangle([[0,0,.01],[4,0,.01],[0,4,.01]])));
assert(!M.intersects(t,M.triangle([[0,0,0],[1,1,0],[2,2,0]])));
assert.equal(M.pointTriangleSq([1,1,3],t),9);assert.equal(M.pointTriangleSq([5,0,0],t),1);
const index=M.index([t.v]);
let e=M.examine(index,[[[1,1,.5],[2,1,.5],[1,2,.5]]],{gap:1});assert.equal(e.intersectingPairs,0);assert.equal(e.nearWitnessLdu,.5);
e=M.examine(index,[[[1,1,3],[2,1,3],[1,2,3]]],{gap:1});assert.equal(e.nearWitnessLdu,null);
e=M.examine(index,[[[1,1,-1],[1,1,1],[2,2,0]]],{gap:1});assert.equal(e.intersectingPairs,1);
const q=R.search().selected.proof;assert.deepEqual(P.caseRangeFromRetainedOutputLdu,q.caseShiftRangeLdu);assert.deepEqual(P.caseOffsetsLdu,[q.caseShiftRangeLdu[0],q.nominalCaseOffsetLdu,q.caseShiftRangeLdu[1]]);
assert.deepEqual(P.policy,S.policy);assert.equal(P.parts['65413'].rootSha256,Crown.parts['65413'].rootSha256);assert.equal(P.parts['32270'].bundleSha256,Native.parts['32270'].sourceBundleSha256);
assert.equal(P.candidateCount,128);assert.equal(P.initialPoseCount,2304);assert.equal(P.rows.length,P.candidateCount);assert.equal(new Set(P.rows.map(r=>[r.xLdu,r.zLdu,r.phaseDeg].join('/'))).size,P.rows.length);
function summary(s){assert.equal(s.failedPoses,s.crossPoses+s.noWitnessPoses);assert.equal(s.sampledPolicyPassed,s.failedPoses===0);assert(s.intersectionPairs>=s.crossPoses);assert(s.failedPoses<=s.poses);assert(s.maximumNearWitnessLdu===null||s.maximumNearWitnessLdu<=P.policy.proximityWitnessLdu+1e-6);}
for(const r of P.rows){assert.equal(r.ratio,r.zLdu===0?-28/12:28/12);assert.deepEqual(r.states.map(s=>s.caseOffsetLdu),P.caseOffsetsLdu);r.states.forEach(summary);summary(r.full);for(const key of ['poses','crossPoses','noWitnessPoses','failedPoses','intersectionPairs'])assert.equal(r.full[key],r.states.reduce((s,q)=>s+q[key],0));}
assert.equal(P.fullSamplePassingCandidates,P.rows.filter(r=>r.full.sampledPolicyPassed).length);
assert.equal(P.neutralPassingCandidates,P.rows.filter(r=>r.states[1].sampledPolicyPassed).length);
assert.equal(P.neutralPassingCandidates,25);assert.equal(P.fullSamplePassingCandidates,0,'Full retained output travel must not be upgraded without genuine mesh proof');
assert(P.rows.some(r=>r.full.crossPoses>0));assert(P.rows.some(r=>r.full.noWitnessPoses>0));
assert(P.rows.some(r=>JSON.stringify(r)===JSON.stringify(P.bestNeutral)));assert(P.rows.some(r=>JSON.stringify(r)===JSON.stringify(P.bestFull)));
assert.equal(P.refinement.length,11);P.refinement.forEach(s=>{assert.equal(s.allThreePass,s.states.every(r=>r.sampledPolicyPassed));assert.deepEqual(s.states.map(r=>r.pinionShiftLdu),P.policy.refinePinionShiftsLdu);s.states.forEach(summary);});
summary(P.wholeTurn);assert.equal(P.wholeTurn.poses,168);assert.equal(P.wholeTurn.sampledPolicyPassed,true);assert.deepEqual([P.bestNeutral.xLdu,P.bestNeutral.zLdu,P.bestNeutral.phaseDeg],[40,0,15]);assert.equal(P.refinement.some(q=>q.allThreePass),false);
assert.deepEqual(P.coupon.map(q=>q.modelId),['65413','32270']);assert.deepEqual(P.coupon[0].position,[0,0,20+q.nominalCaseOffsetLdu]);assert.deepEqual(P.coupon[1].position,[P.bestNeutral.xLdu,0,P.bestNeutral.zLdu]);assert.deepEqual(P.coupon[1].matrix,S.pinionMatrix(P.bestNeutral.phaseDeg).map(n=>Math.round(n*1e6)/1e6||0));
const d=D.prepare('/tmp/gear-coupon');assert.equal(d.expected.length,2);assert.equal(d.jobs.length,9);assert.equal(new Set(d.jobs.map(j=>j.id)).size,9);assert.match(d.ldr,/UNSUPPORTED/);assert.match(d.ldr,/No assembly/);assert.equal(d.ldr.split('\n').filter(l=>l.startsWith('1 ')).length,2);
for(const k of ['pinionInstalled','completeAxialRangeAccepted','fullContinuousMeshAccepted','physicalFitCertified'])assert.equal(P[k],false);
console.log('Finite source SAT, separation witnesses, 128 opposing input geometry/phase configurations, full retained axial samples and independent unsupported CAD coupon; no mesh certification.');
