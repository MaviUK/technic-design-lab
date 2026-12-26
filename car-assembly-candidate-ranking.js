/* A bounded comparison of complete automatic research candidates on the same
 * fixed reference registration. Only replayed source evidence can influence
 * the visual winner; no physical, global optimality or instruction claim. */
(function(root,f){const p=f();if(typeof module==='object'&&module.exports)module.exports=p;else root.TechnicAssemblyCandidateRanking=p;})(typeof globalThis!=='undefined'?globalThis:this,function(){'use strict';
const schema='technic-assembly-aware-candidate-ranking-v1',flags=Object.freeze({physicalFitCertified:false,independentCADAccepted:false,sourceAssemblyAccepted:false,buildingInstructionsAccepted:false,purchaseInventoryAccepted:false,globalOptimumAccepted:false}),scope='Bounded comparison of the visual winner and at most one near-visual alternative with replayed restricted source removal evidence. Counts measure evidence obtained within the same budgets, not the impossibility of unexamined paths or physical buildability.',policy=Object.freeze({maxCandidates:2,maxVisualLossPoints:1,minimumResidualImprovement:2});
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),finite=x=>typeof x==='number'&&Number.isFinite(x),int=(v,lo=0,hi=300)=>Number.isInteger(v)&&v>=lo&&v<=hi,hash=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x),uniqueIds=x=>Array.isArray(x)&&x.length<=300&&new Set(x).size===x.length&&x.every(id=>typeof id==='string'&&id.length>0&&id.length<=160),order=(a,b)=>b.weightedIoUPercent-a.weightedIoUPercent||b.minimumGroundLdu-a.minimumGroundLdu||a.sourceRecords-b.sourceRecords||a.registrationIndex-b.registrationIndex;
const researchKeys=['physicalFitCertified','independentCADAccepted','sourceAssemblyAccepted','buildingInstructionsAccepted','purchaseInventoryAccepted','ordinaryAssemblyAccepted'];
function candidate(p){return {registrationIndex:p.registrationIndex,rowId:p.rowId,shift:p.shift,frontIndex:p.frontIndex,bodyIndex:p.bodyIndex,weightedIoUPercent:p.weightedIoUPercent,baselineIoUPercent:p.baselineIoUPercent,sourceRecords:p.sourceRecords,minimumGroundLdu:p.minimumGroundLdu};}
function bodyFor(result,p){return result.results[p.registrationIndex]?.report?.body?.find(e=>e.frontIndex===p.frontIndex)?.report??null;}
function plan(result){
 if(result?.schema!=='technic-automatic-vehicle-local-research-v1'||!Array.isArray(result.results)||result.results.length>4)throw Error('Exact bounded automatic vehicle portfolio required.');
 const choices=[],references=[];
 for(const [i,x] of result.results.entries()){const r=x.report,p=r?.preferred;if(!p)continue;const b=bodyFor(result,{registrationIndex:i,frontIndex:p.frontIndex}),a=b?.alternatives?.[p.bodyIndex];
  if(r.schema!=='technic-whole-vehicle-local-research-v1'||r.sourceGeometryComplete!==true||r.physicalFitCertified!==false||r.independentCADAccepted!==false||!b||b.preferredIndex!==p.bodyIndex||b.diagnostic?.selectedIndex!==p.bodyIndex||a?.index!==p.bodyIndex||a.sourceFiniteBodyClear!==true||a.eligible!==true||a.decision?.ok!==true||a.visual?.valid!==true||a.sourcePoseCount!==15||a.physicalFitCertified!==false||a.independentCADAccepted!==false||p.weightedIoUPercent!==a.visual.weightedIoUPercent||p.minimumGroundLdu!==a.minimumGroundLdu||p.sourceRecords!==a.sourceRecords||p.baselineIoUPercent!==b.baseline?.weightedIoUPercent||b.diagnostic.sourceRecords!==a.sourceRecords||!finite(p.weightedIoUPercent)||!finite(p.baselineIoUPercent)||!finite(p.minimumGroundLdu)||!int(p.sourceRecords,1)||!int(p.frontIndex,0,3)||!int(p.bodyIndex,0,7)||typeof x.rowId!=='string'||!Array.isArray(x.shift)||x.shift.length!==3||!x.shift.every(finite)||!b.reference)throw Error('Complete candidate source or reference identity changed.');
  choices.push(candidate({registrationIndex:i,rowId:x.rowId,shift:x.shift,...p}));references.push(b.reference);
 }
 if(choices.length>2||!references.every(r=>same(r,references[0])))throw Error('Complete candidates must share one fixed reference registration.');
 choices.sort(order);const visual=choices[0]??null,shortlist=visual?choices.filter(p=>visual.weightedIoUPercent-p.weightedIoUPercent<=policy.maxVisualLossPoints+1e-9).slice(0,policy.maxCandidates):[];
 return {visual,shortlist,completeCandidates:choices.length,excludedVisualCandidates:choices.length-shortlist.length};
}
const stageDefs=[['conditional','conditionalPeel','technic-registered-pin-aware-source-peel-v1'],['mechanical','mechanicalPeel','technic-registered-mechanical-source-peel-v1'],['wheel-group','wheelGroupPeel','technic-registered-wheel-group-source-peel-v1'],['stopped-axle','drivetrainPeel','technic-registered-stopped-axle-continuation-v1'],['differential-output','differentialOutputPeel','technic-registered-differential-output-continuation-v1'],['structural-group','structuralGroupPeel','technic-registered-fixed-structural-group-v1'],['steering-link','steeringLinkPeel','technic-registered-fixed-steering-link-v1'],['input-module','inputModulePeel','technic-registered-captured-input-module-v1']];
function evidence(body,p){
 const absent=reason=>({status:'withheld',reason}),q=body?.nominalAssembly,a=q?.relation;
 if(!q||q.schema!=='technic-registered-assembly-scope-v1'||q.selectedIndex!==p.bodyIndex||!researchKeys.every(k=>q[k]===false)||q.nominalStatus!=='conditional-nominal-rigid-sequence-found'||q.nominalResidualParts!==0||!a||a.sourceRecords!==p.sourceRecords||q.nominalRemovedParts!==a.nominalPlacements||!int(a.nominalPlacements,1)||!uniqueIds(a.sourceOnlyIds)||!uniqueIds(a.sourceTransformOrColourChangedIds)||!same(a.sourceOnlyIds,[...a.sourceOnlyIds].sort())||!same(a.sourceTransformOrColourChangedIds,[...a.sourceTransformOrColourChangedIds].sort())||!same(a.nominalOnlyIds,[])||!same(a.mappingMismatchIds,[])||a.nominalPlacements+a.sourceOnlyIds.length!==p.sourceRecords||a.exactCorrespondingRecords+a.sourceTransformOrColourChangedIds.length!==a.nominalPlacements||!uniqueIds(q.unresolvedSourceIds)||!same(q.unresolvedSourceIds,[...a.sourceOnlyIds,...a.sourceTransformOrColourChangedIds].sort())||!hash(q.nominalPlacementHash)||!hash(q.sourceDiagnosticHash))return absent('No complete replayed nominal identity and access study.');
 // The conditional study is an independent weaker branch, not the base of
 // the mechanical chain. Once the mechanical branch exists, compare that.
 const seen=stageDefs.filter(([,key],i)=>q[key]!=null&&(i!==0||q.mechanicalPeel==null));
 if(!seen.length)return absent('No replayed restricted source removal study.');
 let prev=null;let earlierBudgetLimitedStages=0;
 for(const [name,key,schema] of seen){const v=q[key],stats=v.stats??v.continuation?.stats;
  if(v.schema!==schema||v.status==='withheld'||!researchKeys.every(k=>v[k]===false)||v.removalReplayVerified!==true||v.sourceRecords!==p.sourceRecords||v.unresolvedRecords!==q.unresolvedSourceIds.length||!int(v.removedRecords)||!int(v.residualRecords)||v.removedRecords+v.residualRecords!==p.sourceRecords||!int(v.residualUnresolvedRecords,0,v.residualRecords)||!int(v.removedUnresolvedRecords,0,v.removedRecords)||v.removedUnresolvedRecords+v.residualUnresolvedRecords!==v.unresolvedRecords||!uniqueIds(v.residualUnresolvedIds)||v.residualUnresolvedIds.length!==v.residualUnresolvedRecords||v.residualUnresolvedIds.some(id=>!q.unresolvedSourceIds.includes(id))||typeof stats?.searchLimited!=='boolean'||typeof v.status!=='string')return absent('A source sequence stage is missing or withheld.');
  if(prev){if(v.baseStage!==undefined&&v.baseStage!==prev.name||v.baseReplayVerified!==true||v.baseRemovedRecords!==prev.v.removedRecords||v.baseResidualRecords!==prev.v.residualRecords||v.removedRecords<prev.v.removedRecords||v.residualUnresolvedIds.some(id=>!prev.v.residualUnresolvedIds.includes(id)))return absent('Source sequence continuation identity changed.');}
  else if(name!=='mechanical'&&name!=='conditional')return absent('Source sequence lacks a verified base.');
  if(stats.searchLimited)earlierBudgetLimitedStages++;prev={name,v,stats};
 }
 // A bounded earlier stage can be followed by valid replayed removals. Keep
 // that limitation in the metrics; do not equate residuals with impossibility.
 if(prev.stats.searchLimited||/withheld/.test(prev.v.status))return absent('The latest source study exhausted its search scope.');
 const v=prev.v;return {status:'verified',stage:prev.name,nominalRecords:a.nominalPlacements,sourceRecords:p.sourceRecords,sourceOnlyRecords:a.sourceOnlyIds.length,unresolvedRecords:q.unresolvedSourceIds.length,replayedRecords:v.removedRecords,residualRecords:v.residualRecords,residualUnresolvedRecords:v.residualUnresolvedRecords,earlierBudgetLimitedStages,nominalPlacementHash:q.nominalPlacementHash,sourceDiagnosticHash:q.sourceDiagnosticHash};
}
function decide(result,p=plan(result)){
 if(!p.visual)return null;
 const candidates=p.shortlist.map(x=>({registrationIndex:x.registrationIndex,frontIndex:x.frontIndex,bodyIndex:x.bodyIndex,weightedIoUPercent:x.weightedIoUPercent,visualLossPoints:Math.round((p.visual.weightedIoUPercent-x.weightedIoUPercent)*10000)/10000,sourceRecords:x.sourceRecords,evidence:evidence(bodyFor(result,x),x)}));
 let selected=p.visual,status='no-comparable-alternative',reason='No alternative is within the visual quality tolerance.';
 if(candidates.length===2){const [base,alt]=candidates,b=base.evidence,a=alt.evidence,baseBody=bodyFor(result,p.shortlist[0]),altBody=bodyFor(result,p.shortlist[1]);
  if(b.status!=='verified'||a.status!=='verified'){status='comparison-withheld';reason='Both candidates require complete replayed evidence at their final bounded stage.';}
  else if(!same(baseBody.nominalAssembly.relation.sourceOnlyIds,altBody.nominalAssembly.relation.sourceOnlyIds)){status='comparison-withheld';reason='Candidate source-only identity scopes differ.';}
  else if(b.residualRecords-a.residualRecords>=policy.minimumResidualImprovement&&a.residualRecords*b.sourceRecords<b.residualRecords*a.sourceRecords&&a.unresolvedRecords<=b.unresolvedRecords&&a.residualUnresolvedRecords<=b.residualUnresolvedRecords){selected=p.shortlist[1];status='engineering-preferred-selected';reason='The near-visual alternative has at least two fewer residual records, a smaller residual fraction and no increased unresolved identity counts.';}
  else {status='visual-preferred-retained';reason='The near-visual alternative did not establish the required engineering improvement.';}
 }
 return {schema,scope,policy:{...policy},visualPreferred:p.visual,selected,completeCandidates:p.completeCandidates,excludedVisualCandidates:p.excludedVisualCandidates,candidates,status,reason,...flags};
}
function verify(result){try{const p=plan(result),actual=decide(result,p);return same(result.assemblyComparison,actual)&&same(result.preferred,actual?.selected??null);}catch(e){return false;}}
return Object.freeze({schema,flags,policy,plan,bodyFor,evidence,decide,verify});
});
