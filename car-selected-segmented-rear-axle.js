/* Source-only segmented rear alternative on an exact selected photo model.
 * Independent CAD release evidence is tested separately; no fit claim. */
(function(root,f){const l=typeof module==='object'&&module.exports,p=f(...(l?['connections','cad-bridge','car-native-segmented-rear-axle','car-nine-view-evaluation','car-exact-source-evaluator','car-fascia-visibility','car-candidate-access','car-direct-instruction-evidence','car-access-sha256','car-selected-direct-rear-axle'].map(n=>require('./'+n)):[root.TechnicConnections,root.TechnicCadBridge,root.TechnicNativeSegmentedRearAxle,root.TechnicNineViewEvaluation,root.TechnicExactSourceEvaluator,root.TechnicFasciaVisibility,root.TechnicCandidateAccess,root.TechnicDirectInstructionEvidence,root.TechnicAccessSHA256,root.TechnicSelectedDirectRearAxle]));if(l)module.exports=p;else root.TechnicSelectedSegmentedRearAxle=p;})(typeof globalThis!=='undefined'?globalThis:this,function(C,B,D,N,E,V,A,I,H,Direct){'use strict';
const schema='technic-selected-segmented-rear-axle-v1',same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),flags=Object.freeze({physicalFitCertified:false,independentCADAccepted:false,runningDriveAccepted:false,differentialMotionAccepted:false,sourceMatedContactMotionAccepted:false,axialRetentionCertified:false,releaseEligible:false});
async function run({parent,incumbent,target,source}={},meshes,progress=()=>{}){
 const start=parent??incumbent;if(!start||!Array.isArray(start.placements)||!start.bodyFirstStudy||!target||!source||!C.validateAssembly(start.placements).ok||!B.verifyRoundTrip(start.placements).unchanged)throw Error('Exact selected body-first model required before a rear rotor check.');
 const json=JSON.stringify(start.placements),parentHash=H.hash(json),prepared=N.prepare(target,source),withheld=(reason,diagnostics={})=>({schema,candidate:null,access:null,summary:{rearAxle:true,segmented:true,reason,parentHash,starting:start.placements.length,...diagnostics},...flags});
 if(!Direct.eligible(prepared))return withheld('Four actual source views and raw foreground are necessary.');
 progress('Searching real stock segmented rear shafts and distinct keyed stops within the original wheel footprint…');
 const options=D.generate(start,meshes),rejected={};if(!options.alternatives.length)return withheld(options.reason,options.diagnostics);
 const nominalEvaluator=N.sourceEvaluator(prepared),exact=E.create(prepared,meshes,start.mount.groundPlaneStuds??0),guard=V.create(start,prepared,meshes,{protectEstimated:true});
 for(const s of options.alternatives){
  const candidate={...start,placements:s.placements,validation:s.validation,bom:s.bom,mount:s.mount,mechanicalResearch:{architecture:'segmented-coaxial',stage:'replace-only-rear-stub-axles',removedShaftIds:s.removedShaftIds,shafts:s.shafts,joiners:s.joiners,segments:s.segments,sourceJoinerProof:s.proof,powerRoute:s.powerRoute,sourceRotorSweep:s.rotor,...flags}};
  if(!same(candidate.dimensions,start.dimensions)||!same(candidate.featureCues,start.featureCues)||!same(s.placements.slice(0,-s.additions.length),start.placements.filter(p=>!s.removedShaftIds.includes(p.id)))||!same(s.placements.slice(-s.additions.length),s.additions))throw Error('Selected body identity changed.');
  const nominal=nominalEvaluator.compare(start,candidate),sourceExact=exact.compare(start,candidate),visibility=guard.compare(candidate,s.removedShaftIds);
  if(!Direct.four(nominal)||!Direct.four(sourceExact)||!Direct.four(sourceExact.foreground)||!visibility.eligible){rejected.source=(rejected.source??0)+1;continue;}
  progress('Checking exact native assembly sequence for the segmented rear coupling…');
  const access=await A.review({id:'segmented-rear-axle-'+parentHash.slice(0,16),placements:candidate.placements},progress);
  if(access.report.status!==A.complete||access.report.stats.residualParts!==0||access.report.stats.removedParts!==candidate.placements.length||!access.chaptersLdr){rejected.access=(rejected.access??0)+1;continue;}
  if(s.placementHash!==access.placementHash||s.rotor.placementSha256!==access.placementHash||json!==JSON.stringify(start.placements))throw Error('Segmented rotor or retained parent identity changed.');
  const instructionEvidence=I.build(candidate,access,prepared,meshes);
  return {schema,candidate,access,instructionEvidence,summary:{rearAxle:true,segmented:true,starting:start.placements.length,final:candidate.placements.length,parentHash,removedShaftIds:s.removedShaftIds,nominal,sourceExact,visibility,rotor:s.rotor.added,sourceJoinerProof:s.proof,chapterCount:access.report.chapters.length,sourceStockPart:'59443',diagnostics:options.diagnostics,...flags},...flags};
 }
 return withheld('No source-checked stock partition retained the complete exterior and provisional assembly order.',{diagnostics:options.diagnostics,rejected});
}
return Object.freeze({schema,run,flags});
});