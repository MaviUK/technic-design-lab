/* Audit the boundary of exact precomputed spring-mount geometry research.
 * No unsupported mount is exported from this review. */
(function(root,factory){const l=typeof module==='object'&&module.exports,p=factory(l?require('./car-compact-swing-input'):root.TechnicCompactSwingInput,l?require('./car-compact-shock-mount-search'):root.TechnicCompactShockMountSearch,l?require('./car-compact-shock-mount-source-profile'):root.TechnicCompactShockMountSourceProfile);if(l)module.exports=p;else root.TechnicCompactShockMountReview=p;})(typeof globalThis!=='undefined'?globalThis:this,function(A,Q,P){
'use strict';
const copy=x=>JSON.parse(JSON.stringify(x)),schema='technic-compact-shock-mount-review-v1',route='side-local-stopped';
function assess(o={}){
 const travel=o.verticalTravelEachWayStuds??.75,base={schema,scope:Q.scope,requestedWheelDiameterMm:o.wheelDiameterMm??null,requestedTrackStuds:o.trackStuds??null,requestedTravelEachWayStuds:travel,sourceEvidence:null,physicalFitCertified:false,vehicleInstalled:false,sourceMotionAccepted:false,groundClearanceAccepted:false,coilDeformationVerified:false,pairedSuspensionAccepted:false,exportAvailable:false};
 const r=Object.values(P.fixtures).find(x=>x.fixture.wheelDiameterMm===o.wheelDiameterMm&&x.fixture.trackStuds===o.trackStuds&&x.fixture.verticalTravelEachWayStuds===travel);
 if(!r)return {...base,status:'withheld',reason:'No exact same-wheel, same-track, same-travel shock mounting search evidence.'};
 const d=A.diagnostic({...o,verticalTravelEachWayStuds:travel},'neutral',null,route),counters=Object.values(r.search.counters),n=counters.reduce((s,x)=>s+x.eligible,0),passed=counters.reduce((s,x)=>s+x.neutralPass,0);
 if(d.candidate.id!==r.baseCandidate||d.records.length!==r.baseSourcePartCount||counters.some(x=>x.eligible!==x.stationaryRejected+x.movingRejected+x.rigidRejected+x.neutralPass)||r.search.neutralPassesTotal!==passed||r.verticalScreen.screenedCount!==passed||r.search.neutralWitnesses.length>4||r.verticalScreen.verticalWitnesses.length>4||!/^[0-9a-f]{64}$/.test(r.search.neutralPassDigest)||!/^[0-9a-f]{64}$/.test(r.verticalScreen.screenDigest)||r.search.neutralPassBySide.negative+r.search.neutralPassBySide.positive!==passed||r.physicalFitCertified!==false||r.pairedSuspensionAccepted!==false||r.sourceMotionAccepted!==false)return {...base,status:'withheld',reason:'Exact source mount study no longer matches the retained parent or review counts.'};
 const vertical=r.verticalScreen.passesBySide,verticalCandidates=vertical.negative+vertical.positive;
 if(!Number.isInteger(verticalCandidates)||verticalCandidates<0||vertical.negative>r.search.neutralPassBySide.negative||vertical.positive>r.search.neutralPassBySide.positive)return {...base,status:'withheld',reason:'Invalid exact ground-envelope evidence.'};
 const reason=passed===0?'No single-side candidate survived the bounded neutral rigid source search.':verticalCandidates===0?'Neutral rigid-source witnesses exist, but none meets the conservative added-hardware vertical design reserve.':!vertical.negative||!vertical.positive?'Only one side retains neutral rigid source and conservative vertical bounds. The opposite-side support requires replanning.':'Both sides have independent neutral/vertical witnesses, but no paired assembly or swept source collision test is established.';
 return {...base,status:'withheld',reason:reason+' No spring or mounting components added.',sourceEvidence:copy(r),eligibleOptions:n,neutralPasses:passed,verticalCandidates,verticalPassBySide:copy(vertical)};
}
return Object.freeze({schema,assess});
});
