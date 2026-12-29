/* Optional exact neutral-rear registered steering diagnostic. The existing
 * frozen front/rear source screen remains required. No coupled rear motion,
 * vehicle acceptance or physical fit is inferred. */
(function(root,f){const l=typeof module==='object'&&module.exports,p=f(l?require('./car-registered-front-local-source'):root.TechnicRegisteredFrontLocalSource,l?require('./connections'):root.TechnicConnections,l?require('./car-source-invariant-boundary'):root.TechnicSourceInvariantBoundary);if(l)module.exports=p;else root.TechnicRegisteredContinuousSteering=p;})(typeof globalThis!=='undefined'?globalThis:this,function(Front,C,Boundary){
'use strict';
const schema='technic-registered-continuous-steering-research-v1',key=r=>JSON.stringify([r.id,r.modelId,r.part??null,r.position,r.matrix]),mateKey=m=>JSON.stringify(Object.keys(m).sort().map(k=>[k,m[k]])),sorted=a=>a.map(mateKey).sort();
function prepare(c,a,frozen){
 if(!c?.check?.sourceFiniteMountClear||!c.f?.alternatives?.includes(a)||frozen?.sourceFiniteFrontClear!==true||frozen.sourcePoseCount!==15||frozen.distinctPoseCount!==15||frozen.sourceRecords!==a.sourceRecordCount||frozen.nominalMateKey!==JSON.stringify(a.allNominalMates)||frozen.parentRecordKey!==c.check.sourceRecordKey||frozen.frontRecordKey!==JSON.stringify(a.frontSource.map(r=>[r.id,r.modelId,r.part??null,r.position,r.matrix])))throw Error('Exact finite screened registered candidate required.');
 const f=Front.factory(c,a),neutral=f.records({angle:0,axial:'neutral'}),expected=c.f.sourceParentRecordsList.concat(a.frontSource),srcKeys=new Map(neutral.map(r=>[r.id,key(r)])),raw=c.f.stationaryParentRaw.concat(a.frontRaw),v=C.validateAssembly(raw);
 if(neutral.length!==a.sourceRecordCount||expected.length!==neutral.length||srcKeys.size!==neutral.length||!expected.every(r=>srcKeys.get(r.id)===key(r))||raw.length!==a.partCount||!v.ok||v.components.length!==1||JSON.stringify(sorted(v.mates))!==JSON.stringify(sorted(a.allNominalMates))||!v.mates.every(m=>srcKeys.has(m.shaft)&&srcKeys.has(m.host)))throw Error('Exact neutral record or nominal mate accounting changed.');
 const frontIDs=new Set(a.frontSource.map(r=>r.id)),groups=a.kinematics.groups;
 if(Object.keys(groups).some(id=>!srcKeys.has(id))||a.frontSource.some(r=>!groups[r.id])||neutral.some(r=>!frontIDs.has(r.id)&&(groups[r.id]??'fixed')!=='fixed')||!a.frontSource.some(r=>groups[r.id]!=='fixed'))throw Error('Exact front-only kinematic scope changed.');
 return {records:neutral,kinematics:a.kinematics,motion:a.motion,mates:v.mates};
}
function review(c,a,frozen,meshes){
 const input=prepare(c,a,frozen),q=Boundary.review({...input,meshes});
 const strict=q.strictSourceSurfacePairs,boundary=q.exactSharedInvariantPlanePairs,pending=q.remainingUnclassifiedPairs,mates=q.exactMatingPairs,sameGroup=q.sameRigidGroupPairs,n=input.records.length;
 if(strict+boundary+pending!==q.nonMatingRelativePairs||q.nonMatingRelativePairs+mates+sameGroup!==n*(n-1)/2)throw Error('Continuous source pair coverage changed.');
 return {schema,sourceRecordCount:n,nominalPartCount:a.partCount,nominalMateCount:input.mates.length,angles:q.requestedDegrees,nonMatingRelativePairs:q.nonMatingRelativePairs,strictSourceSurfacePairs:strict,exactSharedInvariantPlanePairs:boundary,remainingUnclassifiedPairs:pending,sampledCoplanarFacePatchPairs:q.sampledCoplanarFacePatchPairs,exactMatingPairs:mates,sameRigidGroupPairs:sameGroup,rows:q.rows,frontRecordKey:frozen.frontRecordKey,parentRecordKey:frozen.parentRecordKey,nominalMateKey:frozen.nominalMateKey,scope:'Continuous source surface separation and exact zero-width invariant boundary classifications for front steering with neutral rear axle only. Exact mates and rigid groups are excluded from clearance; no solid noncontainment, coupled motion, independent CAD, working drive, ordinary assembly, vehicle installation or physical fit acceptance.',sourceContinuousMotionAccepted:false,sourceRunningFitCertified:false,physicalFitCertified:false,solidNoncontainmentCertified:false,independentCADAccepted:false,vehicleInstalled:false,ordinaryAssemblyAccepted:false,workingDriveAccepted:false,fullVehicleAccepted:false};
}
return Object.freeze({schema,prepare,review});
});
