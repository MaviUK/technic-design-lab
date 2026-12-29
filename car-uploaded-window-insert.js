/* Dedicated research worker route. Uses four actual uploaded image
 * observations, never raw RGB images or synthetic truth. No public fit or
 * buildability claim. The separate result needs independent CAD review. */
'use strict';
(function(root,f){const local=typeof module==='object'&&module.exports,api=f(...(local?['car-registered-window-colour','car-source-window-insert-research','car-nine-view-evaluation','car-direct-instruction-evidence','car-access-sha256','connections','cad-bridge'].map(n=>require('./'+n)):[root.TechnicRegisteredWindowColour,root.TechnicSourceWindowInsert,root.TechnicNineViewEvaluation,root.TechnicDirectInstructionEvidence,root.TechnicAccessSHA256,root.TechnicConnections,root.TechnicCadBridge]));if(local)module.exports=api;else root.TechnicUploadedWindowInsert=api;})(typeof globalThis!=='undefined'?globalThis:this,function(Window,Insert,N,I,H,C,B){'use strict';
const schema='technic-uploaded-window-insert-research-v1',flags={physicalFitCertified:false,independentCADAccepted:false,semanticRecognitionCertified:false,transparentGlassVerified:false,colourAvailabilityVerified:false,heldOutUsedForSelection:false,calibratedCameraUsedForSelection:false,releaseEligible:false};
async function run(job,meshes,log=()=>{}){
 const p=job?.incumbent;if(!p?.placements?.length||!C.validateAssembly(p.placements).ok||!B.audit(p.placements).complete||!B.verifyRoundTrip(p.placements).unchanged)throw Error('Exact original connected candidate required.');
 const hash=H.hash(JSON.stringify(p.placements)),prep=N.prepare(job.target,job.source),evidence=Window.fromIntake(job.source,job.observedWindows,prep),sourceViews=evidence.views.map(v=>({id:v.id,count:v.count,observedColour:v.observedColour,sourceBasis:v.sourceBasis})),empty=reason=>({schema,candidate:null,access:null,instructionEvidence:null,summary:{starting:p.placements.length,parentHash:hash,observationIdentity:job.observedWindows.observationIdentity,sourceViews,reason},...flags});
 if(!evidence.views[0].count||!evidence.views.slice(1,3).some(v=>v.count))return empty('No corroborated window colour from different actual image views.');
 const r=await Insert.run(p,prep,evidence,meshes,log);
 if(!r.candidate)return {...empty('No supported non-regressing window surface with a complete provisional sequence.'),summary:{...r.summary,...empty('').summary,reason:'No supported non-regressing window surface with a complete provisional sequence.'}};
 if(H.hash(JSON.stringify(p.placements))!==hash||JSON.stringify(r.candidate.placements.slice(0,p.placements.length))!==JSON.stringify(p.placements)||JSON.stringify(r.candidate.mount)!==JSON.stringify(p.mount)||JSON.stringify(r.candidate.featureCues)!==JSON.stringify(p.featureCues))throw Error('Original placement identity or mounted photo evidence changed.');
 if(!r.summary.sourceColour.eligible||!r.summary.source.eligible||r.summary.source.guardedViews!==4||!r.summary.source.foreground?.eligible||r.summary.source.foreground.guardedViews!==4||!r.summary.source.foreground.views.every(v=>v.basis==='uploaded-photo'&&v.nonRegression))throw Error('Four actual source non-regression evidence is incomplete.');
 if(r.access.report.status!=='conditional-nominal-rigid-sequence-found'||r.access.report.stats.residualParts!==0||r.access.report.stats.removedParts!==r.candidate.placements.length||r.access.placementHash!==H.hash(JSON.stringify(r.candidate.placements)))throw Error('Exact provisional candidate instructions are missing.');
 const instructionEvidence=I.build(r.candidate,r.access,prep,meshes);
 return {schema,candidate:r.candidate,access:r.access,instructionEvidence,summary:{...r.summary,parentHash:hash,observationIdentity:job.observedWindows.observationIdentity,sourceViews},...flags};
}
return Object.freeze({schema,run});});
