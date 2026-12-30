/* Source-only original mounted seed recovery followed by a hidden bounded
 * additive chain. No benchmark names or placements are supplied to selection,
 * and the intermediate repaired seed cannot be exported or put in history.
 * Every final candidate must satisfy the untouched original reference,
 * protected roles, geometry, support and complete provisional access. */
(function(root,f){const local=typeof module==='object'&&module.exports,api=f(...(local?[...["connections","cad-bridge","car-construction-frame-panel-recovery","car-nine-view-evaluation","car-exact-source-evaluator","car-fascia-replacement","car-fascia-visibility","car-source-role-visibility-sweep","car-accuracy","car-exterior-skin","car-shape-review","car-nominal-support-paths","cad-graft-source-clash","car-candidate-access","car-direct-instruction-evidence","car-access-sha256"].map(n=>require('./'+n)),n=>require('./'+n)]:[...[root.TechnicConnections,root.TechnicCadBridge,root.TechnicConstructionFramePanelRecovery,root.TechnicNineViewEvaluation,root.TechnicExactSourceEvaluator,root.TechnicFasciaReplacement,root.TechnicFasciaVisibility,root.TechnicSourceRoleVisibilitySweep,root.TechnicCarAccuracy,root.TechnicCarExteriorSkin,root.TechnicCarShapeReview,root.TechnicNominalSupportPaths,root.TechnicGraftSourceClash,root.TechnicCandidateAccess,root.TechnicDirectInstructionEvidence,root.TechnicAccessSHA256],n=>({"car-selected-deeper-contours":root.TechnicSelectedDeeperContours,"car-selected-end-surface":root.TechnicSelectedEndSurface,"car-selected-detail-surface":root.TechnicSelectedDetailSurface,"car-selected-broad-shell":root.TechnicSelectedBroadShell,"car-selected-cross-span-deck":root.TechnicSelectedCrossSpanDeck,"car-selected-stepped-seat-skin":root.TechnicSelectedSteppedSeatSkin,"car-selected-support-loops":root.TechnicSelectedSupportLoops,"car-selected-wide-native-slopes":root.TechnicSelectedWideNativeSlopes,"car-selected-mixed-slope-seats":root.TechnicSelectedMixedSlopeSeats,"car-selected-compact-native-panels":root.TechnicSelectedCompactNativePanels,"car-selected-perpendicular-frame-skins":root.TechnicSelectedPerpendicularFrameSkins,"car-selected-expanded-native-portfolio":root.TechnicSelectedExpandedNativePortfolio,"car-selected-three-hole-native-portfolio":root.TechnicSelectedThreeHoleNativePortfolio})[n]]));if(local)module.exports=api;else root.TechnicFramePanelSourceFinish=api;})(typeof globalThis!=='undefined'?globalThis:this,function(C,B,Frame,N,Exact,FR,FV,Sweep,Accuracy,Skin,Shape,Support,Clash,Access,Direct,H,stageEngine){
'use strict';

const schema='technic-hidden-frame-panel-source-finish-v1',flags={physicalFitCertified:false,independentCADAccepted:false,heldOutUsedForSelection:false,releaseEligible:false},same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),hash=a=>H.hash(JSON.stringify(a)),gate=x=>!!(x?.eligible&&x.guardedViews===4&&x.foreground?.eligible&&x.foreground.guardedViews===4),assert=(v,m)=>{if(!v)throw Error(m);};
const stages=[
 ['deeper','car-selected-deeper-contours','prior'],['end','car-selected-end-surface','prior'],['detail','car-selected-detail-surface','prior'],
 ['broad','car-selected-broad-shell','body'],['deck','car-selected-cross-span-deck','body'],['post-deck-broad','car-selected-broad-shell','body'],
 ['stepped','car-selected-stepped-seat-skin','body'],['support','car-selected-support-loops','body'],['wide','car-selected-wide-native-slopes','body'],['mixed','car-selected-mixed-slope-seats','body'],
 ['repeat-broad-first','car-selected-broad-shell','body'],['repeat-broad-second','car-selected-broad-shell','body'],['compact','car-selected-compact-native-panels','body'],['frame','car-selected-perpendicular-frame-skins','body'],['expanded','car-selected-expanded-native-portfolio','body'],['three','car-selected-three-hole-native-portfolio','body']
 ];
function complete(access,n){return access?.report?.status===Access.complete&&access.report.stats.residualParts===0&&access.report.stats.removedParts===n.placements.length&&access.chaptersLdr&&same(access.placements,n.placements)&&access.placementHash===hash(n.placements)&&same(B.parseLdr(access.chaptersLdr).inventory,access.report.nativeInventory);}
async function run(job,mesh,progress=()=>{}){
 const original=job?.incumbent,base=job?.base,sourceHash=hash({target:job?.target,source:job?.source}),originalHash=original&&hash(original.placements),report={sourceHash,originalHash,originalParts:original?.placements?.length,stages:[],...flags},withheld=reason=>({schema,candidate:null,access:null,summary:{...report,reason},...flags});
 if(!original?.bodyFirstStudy||!base?.placements?.length||original.placements.length>650||!['side','front','oppositeEnd','top'].every(k=>job.source?.[k]?.basis==='uploaded-photo'&&job.source[k].profile?.foregroundRuns&&!job.source[k].profile?.outlineEvidence?.method?.startsWith('user-traced')))return withheld('Exact ordinary untraced four-photo mounted source required.');
 const recovery=await Frame.run(job,mesh,progress);if(recovery.status!=='source-recovery-intermediate'||!recovery.seed||!complete(recovery.access,recovery.seed)){report.recovery={status:recovery.status,reason:recovery.reason,diagnostics:recovery.diagnostics};return withheld('No exact source-derived frame/panel recovery.');}
 const seed=recovery.seed,prep=N.prepare(job.target,job.source),exact=Exact.create(prep,mesh,original.mount.groundPlaneStuds),clash=Clash.create(mesh),roots=base.placements.map(p=>p.id),sourceRoles=FR.create(original,prep,mesh),seedRoles=FR.create(seed,prep,mesh),originalPreview=FV.createEstimatedPreviewGuard(original,prep,mesh),seedPreview=FV.createEstimatedPreviewGuard(seed,prep,mesh),originalSweep=Sweep.create(original,mesh),seedSweep=Sweep.create(seed,mesh),retainedIds=new Set(seed.placements.map(p=>p.id)),originalTargets=Support.graph(original.placements,roots).targets.filter(id=>retainedIds.has(id)),originalSupport=Support.graph(original.placements,roots,originalTargets),seedSupport=Support.graph(seed.placements,roots);
 const removed=new Set(original.placements.filter(p=>!retainedIds.has(p.id)).map(p=>p.id)),old=original.placements.filter(p=>!removed.has(p.id)),oldMates=C.validateAssembly(original.placements).mates.filter(m=>!removed.has(m.host)&&!removed.has(m.shaft)),seedHash=hash(seed.placements);
 assert(hash(original.placements)===originalHash,'Original source mutated during repair');report.recovery=recovery.report;
 function retained(n){const map=new Map(n.placements.map(p=>[p.id,p])),v=C.validateAssembly(n.placements),keys=new Set(v.mates.map(m=>JSON.stringify(m)));return v.ok&&v.components.length===1&&old.every(p=>same(p,map.get(p.id)))&&oldMates.every(m=>keys.has(JSON.stringify(m)))&&same(n.placements.slice(0,base.placements.length),base.placements)&&B.audit(n.placements).complete&&B.verifyRoundTrip(n.placements).unchanged;}
 function gates(n,prior){
  const originalSource=exact.compare(original,n),priorSource=exact.compare(prior,n),seedSource=exact.compare(seed,n),region=Shape.regionalReview(n).regions,originalBody=Accuracy.protectExterior(original,n,Skin),originalRegions=Shape.preservesRegions(Shape.regionalReview(original).regions,region);
  const checks={originalSource:gate(originalSource),priorSource:gate(priorSource),seedSource:gate(seedSource),originalRoles:sourceRoles.compare(n).eligible,seedRoles:seedRoles.compare(n).eligible,originalPreview:originalPreview.full(n).eligible,seedPreview:seedPreview.full(n).eligible,originalEstimatedRoles:originalSweep.compare(n).eligible,seedEstimatedRoles:seedSweep.compare(n).eligible,seedExterior:Accuracy.protectExterior(seed,n,Skin)&&Accuracy.protectExterior(prior,n,Skin),seedRegions:Shape.preservesRegions(Shape.regionalReview(seed).regions,region)&&Shape.preservesRegions(Shape.regionalReview(prior).regions,region),originalRegions,originalSupport:Support.compare(originalSupport,Support.graph(n.placements,roots,originalTargets)).nonRegression,seedSupport:Support.compare(seedSupport,Support.graph(n.placements,roots,seedSupport.targets)).nonRegression,sourceClash:clash.screen(base.placements,n.placements).eligible,originalRetained:retained(n)};
  return {checks,originalBody,eligible:Object.values(checks).every(Boolean),finalEligible:originalBody&&Object.values(checks).every(Boolean),source:originalSource.foreground.views,prior:priorSource.foreground.views};
 }
 // The source-derived seed can be used internally only if all retained
 // original identities and role/geometry gates pass. Missing original
 // nominal exterior is the very defect the additive chain must restore.
 const initial=gates(seed,seed);report.seed={hash:seedHash,parts:seed.placements.length,checks:initial.checks,originalExterior:initial.originalBody};
 if(!initial.eligible)return withheld('Recovered internal seed did not preserve original retained gates.');
 let current=seed,retainedResult={candidate:seed,access:recovery.access},best=null;
 for(const [route,name,kind] of stages){
   const row={route,starting:current.placements.length,accepted:false};report.stages.push(row);
   if(current.placements.length>=C.MAX||route==='post-deck-broad'&&!current.researchCrossSpanDeck){row.reason='Source policy withheld this route';continue;}
   const engine=stageEngine(name),input={...job,parent:current,incumbent:kind==='prior'?seed:current,prior:retainedResult};if(engine.canAttempt&&!engine.canAttempt(input,current)){row.reason='Source stage not eligible';continue;}
   progress('Hidden source refinement '+route+' from '+current.placements.length+' mapped parts…');
   let r;try{r=await engine.run(input,mesh,progress);}catch(e){row.reason=e.message;continue;}
   if(!r?.candidate){row.reason=r?.summary?.reason??'No complete source-qualified addition';continue;}
   const n=r.candidate;if(n.placements.length<=current.placements.length||!same(n.placements.slice(0,current.placements.length),current.placements)||!complete(r.access,n)){row.reason='Candidate was not a complete exact additive construction';continue;}
   const proof=gates(n,current);row.checks=proof.checks;row.originalExterior=proof.originalBody;
   if(!proof.eligible){row.reason='Original or retained source/geometry/support gate rejected';continue;}
   // Once the original exterior is fully restored, never accept a later
   // stage that loses it. Earlier candidates remain source-bound internally.
   if(best&&!proof.finalEligible){row.reason='Would lose restored original exterior';continue;}
   current=n;retainedResult=r;Object.assign(row,{accepted:true,ending:n.placements.length,hash:r.access.placementHash,source:proof.source,prior:proof.prior,chapters:r.access.report.chapters.length,originalExterior:proof.originalBody});
   if(proof.finalEligible)best={candidate:n,access:r.access,sourceProof:proof,stage:route};
 }
 assert(hash(original.placements)===originalHash&&hash(seed.placements)===seedHash&&hash({target:job.target,source:job.source})===sourceHash,'Original or internal seed mutated');
 if(!best||best.candidate.placements.length<=original.placements.length||!complete(best.access,best.candidate))return withheld('No final source-refined model restored all untouched original exterior and construction gates; intermediate never exposed.');
 const n=best.candidate,proof=gates(n,n);
 if(!proof.finalEligible||!proof.source.some(x=>x.after>x.before))return withheld('Final strict original source gate or genuine gain missing.');
 const instructionEvidence=Direct.build(n,best.access,prep,mesh),summary={...report,final:n.placements.length,finalHash:best.access.placementHash,selectedStage:best.stage,checks:proof.checks,originalExterior:true,source:proof.source,chapters:best.access.report.chapters.length,hiddenIntermediateNeverPublished:true};
 return {schema,candidate:n,access:best.access,instructionEvidence,summary,...flags};
}
return Object.freeze({schema,run});

});
