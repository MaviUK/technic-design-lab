const assert=require('node:assert/strict'),Rank=require('./car-assembly-candidate-ranking');
const flags={...Rank.flags,ordinaryAssemblyAccepted:false},schema='technic-registered-assembly-scope-v1',schemas={mechanical:'technic-registered-mechanical-source-peel-v1','wheel-group':'technic-registered-wheel-group-source-peel-v1','stopped-axle':'technic-registered-stopped-axle-continuation-v1','structural-group':'technic-registered-fixed-structural-group-v1','steering-link':'technic-registered-fixed-steering-link-v1'},keys={mechanical:'mechanicalPeel','wheel-group':'wheelGroupPeel','stopped-axle':'drivetrainPeel','structural-group':'structuralGroupPeel','steering-link':'steeringLinkPeel'};
const records=200,sourceOnlyIds=Array.from({length:7},(_,i)=>'core-'+i),changed=Array.from({length:5},(_,i)=>'phase-'+i),unresolvedSourceIds=[...sourceOnlyIds,...changed];
function study(stages){
 const q={schema,...flags,selectedIndex:0,nominalPlacementHash:'a'.repeat(64),sourceDiagnosticHash:'b'.repeat(64),relation:{sourceRecords:records,nominalPlacements:records-7,exactCorrespondingRecords:records-12,sourceOnlyIds:[...sourceOnlyIds],sourceTransformOrColourChangedIds:[...changed],nominalOnlyIds:[],mappingMismatchIds:[]},unresolvedSourceIds:[...unresolvedSourceIds],nominalStatus:'conditional-nominal-rigid-sequence-found',nominalRemovedParts:records-7,nominalResidualParts:0};
 let prev=null;
 for(const [stage,residual,limited=false] of stages){
  const v={schema:schemas[stage],...flags,status:limited?'surface-peel-budget-withheld':'surface-peel-contact-core',sourceRecords:records,unresolvedRecords:12,removedRecords:records-residual,residualRecords:residual,residualUnresolvedRecords:7,removedUnresolvedRecords:5,residualUnresolvedIds:[...sourceOnlyIds],removalReplayVerified:true,stats:{searchLimited:limited}};
  if(prev){Object.assign(v,{baseReplayVerified:true,baseRemovedRecords:prev.removedRecords,baseResidualRecords:prev.residualRecords});if(stage!=='wheel-group')v.baseStage=prev.stage;}
  q[keys[stage]]=v;prev={stage,...v};
 }return q;
}
function result(q,score,rowId){const a={index:0,sourceFiniteBodyClear:true,eligible:true,decision:{ok:true},visual:{valid:true,weightedIoUPercent:score},sourcePoseCount:15,physicalFitCertified:false,independentCADAccepted:false,sourceRecords:records,minimumGroundLdu:1},b={preferredIndex:0,diagnostic:{selectedIndex:0,sourceRecords:records},alternatives:[a],baseline:{weightedIoUPercent:40},reference:{views:[1]},nominalAssembly:q};return {rowId,shift:[0,0,0],report:{schema:'technic-whole-vehicle-local-research-v1',sourceGeometryComplete:true,physicalFitCertified:false,independentCADAccepted:false,preferred:{frontIndex:0,bodyIndex:0,weightedIoUPercent:score,baselineIoUPercent:40,sourceRecords:records,minimumGroundLdu:1},body:[{frontIndex:0,report:b}]}};}
function compare(a,b){const r={schema:'technic-automatic-vehicle-local-research-v1',results:[result(a,60,'a'),result(b,59.65,'b')]};r.assemblyComparison=Rank.decide(r);r.preferred=r.assemblyComparison.selected;assert(Rank.verify(r));return r;}
const sharedBase=[['mechanical',20],['wheel-group',16],['structural-group',12]],sharedAlt=[['mechanical',16],['wheel-group',12],['structural-group',7]];
const both=compare(study(sharedBase),study(sharedAlt));assert.equal(both.assemblyComparison.status,'engineering-preferred-selected');assert.equal(both.preferred.registrationIndex,1);assert.deepEqual(both.assemblyComparison.candidates[1].evidence.proofHorizon.map(x=>[x.stage,x.replayedRecords,x.searchLimited]),[['mechanical',184,false],['wheel-group',188,false],['structural-group',193,false]]);
assert(Object.keys(Rank.flags).every(k=>both.assemblyComparison[k]===false));
const mismatchFinal=compare(study([['mechanical',12]]),study([['mechanical',12],['structural-group',7]]));assert.equal(mismatchFinal.assemblyComparison.status,'comparison-withheld');assert.match(mismatchFinal.assemblyComparison.reason,/different replayed/);assert.equal(mismatchFinal.preferred.registrationIndex,0);
const mismatchIntermediate=compare(study(sharedBase),study([['mechanical',16],['structural-group',7]]));assert.equal(mismatchIntermediate.assemblyComparison.status,'comparison-withheld');assert.match(mismatchIntermediate.assemblyComparison.reason,/different replayed/);
for(const [a,b] of [[study([['mechanical',20,true],['wheel-group',16],['structural-group',12]]),study(sharedAlt)],[study(sharedBase),study([['mechanical',16],['wheel-group',12,true],['structural-group',7]])]]){
 const r=compare(a,b);assert.equal(r.assemblyComparison.status,'comparison-withheld');assert.match(r.assemblyComparison.reason,/earlier replay stage/);assert.equal(r.preferred.registrationIndex,0);
}
const finalLimited=compare(study(sharedBase),study([['mechanical',16],['wheel-group',12],['structural-group',7,true]]));assert.equal(finalLimited.assemblyComparison.status,'comparison-withheld');assert.equal(finalLimited.assemblyComparison.candidates[1].evidence.status,'withheld');
for(const mutate of [q=>delete q.structuralGroupPeel.baseStage,q=>q.structuralGroupPeel.baseStage='mechanical',q=>q.wheelGroupPeel.baseStage='conditional',q=>q.structuralGroupPeel.baseResidualRecords++,q=>q.structuralGroupPeel.removedRecords--]){
 const q=study(sharedAlt);mutate(q);const r=compare(study(sharedBase),q);assert.equal(r.assemblyComparison.candidates[1].evidence.status,'withheld');assert.equal(r.preferred.registrationIndex,0);
}
const sameStage=compare(study([['mechanical',12]]),study([['mechanical',7]]));assert.equal(sameStage.assemblyComparison.status,'engineering-preferred-selected');
const noGain=compare(study(sharedBase),study([['mechanical',16],['wheel-group',12],['structural-group',11]]));assert.equal(noGain.assemblyComparison.status,'visual-preferred-retained');
for(const mutate of [r=>r.assemblyComparison.candidates[1].evidence.proofHorizon.pop(),r=>r.assemblyComparison.candidates[1].evidence.proofHorizon[0].replayedRecords++,r=>r.assemblyComparison.candidates[1].evidence.proofHorizon[0].searchLimited=true,r=>r.assemblyComparison.candidates[1].evidence.stage='wheel-group',r=>r.assemblyComparison.physicalFitCertified=true]){
 const r=structuredClone(both);mutate(r);assert(!Rank.verify(r));
}
// Equal aggregate counts cannot conceal an identity regression. A newly
// changed nominal source record is not equivalent to an already changed one.
const switched=study(sharedAlt);switched.relation.sourceTransformOrColourChangedIds[0]='phase-9';switched.relation.sourceTransformOrColourChangedIds.sort();switched.unresolvedSourceIds=[...switched.relation.sourceOnlyIds,...switched.relation.sourceTransformOrColourChangedIds].sort();
const identityRegression=compare(study(sharedBase),switched);assert.equal(identityRegression.assemblyComparison.status,'visual-preferred-retained');assert.match(identityRegression.assemblyComparison.reason,/introduces an unresolved source identity/);assert.equal(identityRegression.preferred.registrationIndex,0);
assert.equal(identityRegression.assemblyComparison.candidates[1].evidence.unresolvedRecords,identityRegression.assemblyComparison.candidates[0].evidence.unresolvedRecords);
assert(identityRegression.assemblyComparison.candidates[1].evidence.unresolvedSourceIds.includes('phase-9'));
// Even with the same initial identity set and equal residual identity count,
// do not trade an extracted identity for a different trapped identity.
const trapped=study(sharedAlt);for(const key of ['mechanicalPeel','wheelGroupPeel','structuralGroupPeel'])trapped[key].residualUnresolvedIds=[...sourceOnlyIds.slice(0,6),'phase-0'];
const coreRegression=compare(study(sharedBase),trapped);assert.equal(coreRegression.assemblyComparison.status,'visual-preferred-retained');assert.equal(coreRegression.preferred.registrationIndex,0);assert.match(coreRegression.assemblyComparison.reason,/leaves one unextracted/);
// A strict subset is a meaningful improvement and remains eligible.
const improved=study(sharedAlt);improved.relation.sourceTransformOrColourChangedIds.pop();improved.relation.exactCorrespondingRecords++;improved.unresolvedSourceIds.pop();for(const key of ['mechanicalPeel','wheelGroupPeel','structuralGroupPeel']){improved[key].unresolvedRecords--;improved[key].removedUnresolvedRecords--;}
const subsetGain=compare(study(sharedBase),improved);assert.equal(subsetGain.assemblyComparison.status,'engineering-preferred-selected');assert.equal(subsetGain.preferred.registrationIndex,1);
for(const key of ['unresolvedSourceIds','residualUnresolvedIds']){const r=structuredClone(both);r.assemblyComparison.candidates[1].evidence[key][0]='tampered';assert(!Rank.verify(r));}
console.log('PASS comparable complete proof horizons, different terminal and intermediate stages, both earlier budgets, final budget, predecessor and count integrity, same-stage promotion, identity-set regressions, strict-subset improvement and browser replay tamper rejection.');
