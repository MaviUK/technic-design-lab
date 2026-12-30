(function(root,f){const l=typeof module==='object'&&module.exports,api=f(...(l?["connections","cad-bridge","car-nine-view-evaluation","car-exact-source-evaluator","car-fascia-visibility","car-steering-motion","car-steering-proven-hull-motion","car-source-invariant-boundary","car-selected-direct-rear-axle","car-selected-segmented-rear-axle","car-rear-coupling-evidence","car-steering-instruction-checkpoints","car-accuracy","car-exterior-skin","car-shape-review","car-finished-front-steering-contract","car-direct-instruction-evidence","car-rear-after-steering-body-evidence","car-cross-group-source-envelopes"].map(n=>require('./'+n)):[root.TechnicConnections,root.TechnicCadBridge,root.TechnicNineViewEvaluation,root.TechnicExactSourceEvaluator,root.TechnicFasciaVisibility,root.TechnicSteeringMotion,root.TechnicSteeringProvenHullNominalMotion,root.TechnicSourceInvariantBoundary,root.TechnicSelectedDirectRearAxle,root.TechnicSelectedSegmentedRearAxle,root.TechnicRearCouplingEvidence,root.TechnicSteeringInstructionCheckpoints,root.TechnicCarAccuracy,root.TechnicCarExteriorSkin,root.TechnicCarShapeReview,root.TechnicFinishedFrontSteeringContract,root.TechnicDirectInstructionEvidence,root.TechnicRearAfterSteeringBodyEvidence,root.TechnicCrossGroupSourceEnvelopes ]));if(l)module.exports=api;else root.TechnicSelectedRearAfterSteeringBody=api;})(typeof globalThis!=='undefined'?globalThis:this,function(C,B,N,Exact,FV,Motion,Refined,Boundary,Direct,Segment,RearE,Checkpoint,Accuracy,Skin,Shape,Front,I,E,Cross){'use strict';
const {schema,flags}=E,same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const motionReview=(rows,k,mesh)=>{let m=Motion.sweep(rows,k,[],12);if(m.neutral&&Math.min(-m.minDegrees,m.maxDegrees)<8)m=Refined.sweep(rows,k,mesh,8);return m;};
function range(m){return m?.neutral&&m.physicalFitCertified===false&&m.minDegrees<=-8&&m.maxDegrees>=8&&m.minDegrees>=-12&&m.maxDegrees<=12&&m.certifiedIntervals>0&&m.checkedPairs>0&&m.uniquePairs>0&&m.closure==='identical parallel cranks; translating rigid tie rod';}
function motionBoundary(b){return {strict:b.strictSourceSurfacePairs,exactPlane:b.exactSharedInvariantPlanePairs,remaining:b.remainingUnclassifiedPairs,conditionalFacePatches:b.sampledCoplanarFacePatchPairs,exactMates:b.exactMatingPairs,physicalFitCertified:false,sourceContinuousMotionAccepted:false};}
function boundaryOK(b,k){return b.remaining===0&&Number.isInteger(b.strict)&&b.strict>0&&Number.isInteger(b.exactPlane)&&b.exactPlane>=0&&Number.isInteger(b.exactMates)&&b.exactMates>=k.joints.length&&b.conditionalFacePatches>=0;}
async function run(j,mesh,progress=()=>{}){
 if(!E.canAttempt(j))throw Error('Exact original neutral, steering and complete retained carrier proofs required.');
 const ids=E.identity(j),original=j.neutral,start=j.late.candidate,withheld=(reason,diagnostics={})=>({schema,candidate:null,access:null,instructionEvidence:null,summary:{...ids,reason,...diagnostics,...flags},...flags});
 const prep=N.prepare(j.target,j.source),exact=Exact.create(prep,mesh,start.mount.groundPlaneStuds),k=start.researchSteering.kinematics,priorMotion=motionReview(start.placements,k,mesh),old=C.validateAssembly(start.placements),priorBoundary=motionBoundary(Boundary.review({records:B.exportModel(start.placements).records,kinematics:k,motion:priorMotion,mates:old.mates,meshes:mesh}));
 if(!range(priorMotion)||!boundaryOK(priorBoundary,k))return withheld('Prior isolated steering model did not independently replay.');
 const diagnostics=[];
 for(const [route,engine] of [['direct',Direct],['segmented',Segment]]){
  progress('Checking '+route+' rear coupling while retaining all late bodywork...');
  const rear=await engine.run({...j,parent:start},mesh,progress);
  if(!rear.candidate){diagnostics.push({route,reason:rear.summary.reason});continue;}
  try{
   if(!RearE.verify(start,rear))throw Error('Exact rear-only proof did not replay');
   const end=rear.candidate,removed=rear.summary.removedShaftIds,allRemoved=[...new Set([...start.researchSteering.removed,...removed])],v=C.validateAssembly(end.placements),by=new Map(end.placements.map(p=>[p.id,p]));
   if(!v.ok||v.components.length!==1||!B.audit(end.placements).complete||!B.verifyRoundTrip(end.placements).unchanged||!same(start.researchSteering,end.researchSteering)||!same(start.researchBodyAfterSteering,end.researchBodyAfterSteering)||!same(start.mount.staticArchReservations,end.mount.staticArchReservations))throw Error('Retained body and steering identity changed');
   if(removed.length!==2||!start.placements.every(p=>removed.includes(p.id)?!by.has(p.id):same(by.get(p.id),p)))throw Error('Unexpected placement changed');
   const preserved=new Set(v.mates.map(JSON.stringify));if(!old.mates.filter(m=>!removed.includes(m.host)&&!removed.includes(m.shaft)).every(m=>preserved.has(JSON.stringify(m))))throw Error('Previously retained mate changed');
   const {risk,fullRisk}=E.risks(j,end,removed);if(!risk.nonRegression||!fullRisk.nonRegression)throw Error('Retained nominal target support regressed');
   const sourceBeforeRear=exact.compare(start,end),sourceCombined=exact.compare(original,end),visibility=FV.create(start,prep,mesh,{protectEstimated:true}).compare(end,removed),originalVisibility=FV.create(original,prep,mesh,{protectEstimated:true}).compare(end,allRemoved);
   if(!Front.gated(sourceBeforeRear)||!Front.gated(sourceCombined)||!visibility.eligible||!originalVisibility.eligible||!Accuracy.protectExterior(start,end,Skin)||!Shape.preservesRegions(Shape.regionalReview(start).regions,Shape.regionalReview(end).regions))throw Error('Four original source or protected detail role regressed');
   progress('Replaying isolated front steering clearance with the rear coupling installed...');
   const motion=motionReview(end.placements,k,mesh),boundary=motionBoundary(Boundary.review({records:B.exportModel(end.placements).records,kinematics:k,motion,mates:v.mates,meshes:mesh}));
   if(!range(motion)||!boundaryOK(boundary,k))throw Error('Prior isolated front steering clearance or source boundary regressed');
   progress('Checking analytically separated moving front and rear source envelopes...');const crossGroup=Cross.build(end,motion,mesh);if(!Cross.verify(end,motion,crossGroup))throw Error('Exact cross-group moving source separation withheld');
   const candidate=E.candidate(j,rear,motion,boundary,crossGroup),checkpoints=Checkpoint.build(candidate,rear.access);
   if(!Checkpoint.verify(candidate,rear.access,checkpoints)||!same(I.build(candidate,rear.access,prep,mesh),rear.instructionEvidence))throw Error('Exact steering or source instruction checkpoint identity changed');
   const result={schema,candidate,rear,access:rear.access,instructionEvidence:rear.instructionEvidence,checkpoints,summary:{...ids,starting:original.placements.length,steered:start.placements.length,ending:candidate.placements.length,placementHash:rear.access.placementHash,chapters:rear.access.report.chapters.length,motion,boundary,crossGroup,sourceBeforeRear,sourceCombined,visibility,originalVisibility,risk,fullRisk,selectedRoute:route,removedShaftIds:removed,...flags},...flags};
   if(!E.verifyNew(j,result))throw Error('Independent exact result contract rejected the proof');
   return result;
  }catch(e){diagnostics.push({route,reason:e.message});}
 }
 return withheld('No independently source- and mechanism-qualified rear coupling on the exact late steered body.',{diagnostics});
}
return Object.freeze({schema,run});
});