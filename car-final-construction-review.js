/* A terminal checked construction refinement on the exact retained body.
 * First add finite source-safe support paths, then optionally replace only
 * observed outward wheel-stop intersections. The body remains unchanged.
 * Nominal graph vulnerability is not real strength or retention. */
(function(root,f){const node=typeof module==='object'&&module.exports,api=f(...(node?['connections','cad-bridge','car-nine-view-evaluation','car-exact-source-evaluator','car-hull-surface-depth','car-fascia-replacement','car-fascia-visibility','car-accuracy','car-exterior-skin','car-shape-review','cad-graft-source-clash','car-candidate-access','car-support-graph','car-support-bracing','car-source-wheel-stop-repair','car-end-surface-cladding','car-wide-surface-cladding','car-curved-surface-cladding'].map(x=>require('./'+x)):[root.TechnicConnections,root.TechnicCadBridge,root.TechnicNineViewEvaluation,root.TechnicExactSourceEvaluator,root.TechnicHullSurfaceDepth,root.TechnicFasciaReplacement,root.TechnicFasciaVisibility,root.TechnicCarAccuracy,root.TechnicCarExteriorSkin,root.TechnicCarShapeReview,root.TechnicGraftSourceClash,root.TechnicCandidateAccess,root.TechnicSupportGraph,root.TechnicSupportBracing,root.TechnicSourceWheelStopRepair,root.TechnicEndSurfaceCladding,root.TechnicWideSurfaceCladding,root.TechnicCurvedSurfaceCladding]));if(node)module.exports=api;else root.TechnicFinalConstructionReview=api;})(typeof globalThis!=='undefined'?globalThis:this,function(C,B,N,E,D,FR,FV,A,Skin,Shape,Clash,Access,G,Brace,Repair,End,Wide,Curved){
'use strict';const schema='technic-final-construction-review-v1',flags={physicalFitCertified:false,physicalStrengthVerified:false,physicalRetentionAccepted:false,continuousMotionAccepted:false,independentCADAccepted:false},eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const graphOK=(before,after)=>after.largestPartCut<=before.largestPartCut&&after.largestSeatCut<=before.largestSeatCut&&after.criticalPartCuts<=before.criticalPartCuts&&after.unanchored.length<=before.unanchored.length&&after.pinStudUnanchored.length<=before.pinStudUnanchored.length&&after.singlePartVulnerableIds.filter(id=>before.structuralIds.includes(id)).every(id=>before.singlePartVulnerableIds.includes(id))&&after.singleSeatVulnerableIds.filter(id=>before.structuralIds.includes(id)).every(id=>before.singleSeatVulnerableIds.includes(id));
async function run({base,incumbent:original,prior,target,source,requireForeground=false}={},meshes,progress=()=>{}){
 const start=prior?.candidate,previous=prior?.access;if(!start||!original||!base||!previous||previous.report?.status!==Access.complete||previous.report.stats.residualParts!==0||!previous.chaptersLdr||!previous.placementHash||!previous.candidateId||!eq(previous.placements,start.placements)||!eq(start.placements.slice(0,base.placements.length),base.placements)||!eq(start.mount,original.mount)||!eq(start.featureCues,original.featureCues)||!C.validateAssembly(start.placements).ok||!B.verifyRoundTrip(start.placements).unchanged)throw Error('Exact retained model, original mounted anchors and complete provisional access required.');
 const p=N.prepare(target,source),e=E.create(p,meshes,start.mount.groundPlaneStuds??0),d=D.ranker(p,meshes,start.mount.groundPlaneStuds??0),role=FR.create(original,p,meshes),priorRole=FR.create(start,p,meshes),clash=Clash.create(meshes),before=G.inspect(start,base),sourceOK=g=>g.eligible&&g.guardedViews===4&&(!requireForeground||g.foreground?.eligible&&g.foreground.guardedViews===4);
 if(!sourceOK(e.compare(original,start))||!role.compare(start).eligible)throw Error('Retained model no longer preserves the original reference and visible roles.');
 const summary={original:original.placements.length,starting:start.placements.length,final:start.placements.length,constructionReview:true,priorIdentity:{candidateId:previous.candidateId,placementHash:previous.placementHash,parts:start.placements.length},before:G.summary(before),...flags};
 let current=start,access=previous,braced=false,repaired=false;
 progress('Searching additional nominal support routes without changing existing geometry…');const q=await Brace.run(start,base,p,meshes,progress);
 summary.bracing={accepted:false,diagnostic:q.summary};
 if(q.candidate){const x=q.candidate,g=G.inspect(x,base),guard=e.compare(start,x),all=e.compare(original,x),dep=d.compare(start,x),c=clash.screen(start.placements,x.placements),accepted=graphOK(before,g)&&g.singlePartVulnerableIds.filter(id=>before.structuralIds.includes(id)).length<before.singlePartVulnerableIds.length&&sourceOK(guard)&&sourceOK(all)&&dep.eligible&&role.compare(x).eligible&&priorRole.compare(x).eligible&&c.eligible&&eq(x.placements.slice(0,start.placements.length),start.placements)&&eq(x.mount,start.mount)&&eq(x.featureCues,start.featureCues)&&C.validateAssembly(x.placements).ok&&B.verifyRoundTrip(x.placements).unchanged&&q.access?.report?.status===Access.complete&&q.access.report.stats.residualParts===0&&!!q.access.chaptersLdr&&eq(q.access.placements,x.placements);
  Object.assign(summary.bracing,{accepted,increment:guard,depth:dep,sourceClash:c});if(accepted){current=x;access=q.access;braced=true;}}
 progress('Checking actual outward wheel-stop source surfaces…');const repair=await Repair.run({start:current,original,prepared:p,meshes,requireForeground},progress);summary.wheelStops={accepted:!!repair.candidate,...repair.summary};
 if(repair.candidate){if(!Repair.verifyReplacement(current,repair.candidate,repair.summary.changes))throw Error('Corrected wheel-stop identity changed.');current=repair.candidate;access=repair.access;repaired=true;}
 // Keep the complete original non-regression gates for each candidate.
 // If combined bracing and repaired stops conflict, attempt the same exact
 // repair independently on the unchanged prior. Never force a repair,
 // discard an existing mate, or accept a lower scoring candidate.
 const evaluate=(x,a,rep,braceWasAccepted,label)=>{
  if(!x||!a||!rep?.candidate)return {label,eligible:false,reason:'No exact four-stop source correction and complete replay.'};
  const updatedBase={...base,placements:x.placements.slice(0,base.placements.length)},after=G.inspect(x,updatedBase),exactSource=e.compare(original,x),increment=e.compare(start,x),depth=d.compare(start,x),retainedFeatures=role.compare(x),priorFeatures=priorRole.compare(x),nominalExterior=A.protectExterior(original,x,Skin),nominalRegions=Shape.preservesRegions(Shape.regionalReview(original).regions,Shape.regionalReview(x).regions),replay={status:a.report.status,chapters:a.report.chapters.length,replayed:a.report.status===Access.complete&&a.report.stats.residualParts===0&&!!a.chaptersLdr},sourceClash=rep.summary.sourceClash,changedStopIds=rep.summary.changes.map(c=>c.id),expected=Repair.propose(start);
  const checks={nominalGraph:graphOK(before,after),exactOriginal:sourceOK(exactSource),exactPrior:sourceOK(increment),estimatedDepth:depth.eligible,retainedFeatures:retainedFeatures.eligible,priorFeatures:priorFeatures.eligible,nominalExterior,nominalRegions,replay:replay.replayed,changedSourcePairs:!!sourceClash?.eligible,exactAccessIdentity:eq(a.placements,x.placements),featureIdentity:eq(x.featureCues,original.featureCues),nativeRoundTrip:B.verifyRoundTrip(x.placements).unchanged,stopCount:changedStopIds.length===4&&rep.summary.removedRimStopPairs?.length===4,exactMountedRepair:!!expected&&eq(x.placements.slice(0,start.placements.length),expected.placements)&&eq(x.mount,expected.mount),appendBraceSource:!braceWasAccepted||!!summary.bracing.sourceClash?.eligible};
  return {label,eligible:Object.values(checks).every(Boolean),checks,final:x.placements.length,after:G.summary(after),exactSource,increment,depth,retainedFeatures,priorFeatures,nominalExterior,nominalRegions,access:replay,sourceClash,changedStopIds};
 };
 const first=evaluate(repaired?current:null,access,repair,braced,'combined-or-original-repair');
 const attempts=[first],completionSeeds=first.checks&&Object.entries(first.checks).every(([k,v])=>k==='estimatedDepth'||v)&&!first.checks.estimatedDepth?[{x:current,a:access,rep:repair,brace:braced,label:'combined'}]:[];let chosen=first,selectedRepair=repair,selectedBrace=braced;
 if(!first.eligible&&braced){
  progress('Combined construction was withheld; checking exact source repair on the unmodified prior…');
  const independent=await Repair.run({start,original,prepared:p,meshes,requireForeground},progress);
  const other=evaluate(independent.candidate,independent.access,independent,false,'repair-without-added-bracing');
  attempts.push({...other,wheelStops:{accepted:!!independent.candidate,...independent.summary}});if(other.checks&&Object.entries(other.checks).every(([k,v])=>k==='estimatedDepth'||v)&&!other.checks.estimatedDepth)completionSeeds.push({x:independent.candidate,a:independent.access,rep:independent,brace:false,label:'repair-only'});
  if(other.eligible){current=independent.candidate;access=independent.access;chosen=other;selectedRepair=independent;selectedBrace=false;}
 }
 // A real body addition must improve at least one measured silhouette
 // and the four-view depth objective, retain the original features/regions,
 // and remain independently rooted. Merely adding ballast to offset a
 // mechanical score is not permitted. Keep the complete original gates.
 summary.completion=[];
 if(!chosen.eligible)for(const seed of completionSeeds){
  let x=seed.x,a=seed.a,improved=false;
  for(const [kind,engine] of [['end',End],['wide',Wide],['curved',Curved]]){
   progress('Searching independently useful '+kind+' body coverage on the exact source-corrected '+seed.label+' assembly…');
   const stage=await engine.run(x,p,meshes,progress),log={seed:seed.label,kind,starting:x.placements.length,offered:stage.candidate?.placements.length??x.placements.length,diagnostic:stage.summary?.diagnostic??[],retained:false};summary.completion.push(log);
   if(!stage.candidate||!stage.access){log.reason='No independently supported candidate';continue;}
   const n=stage.candidate,ns=e.compare(x,n),nd=d.compare(x,n),newAccess=stage.access;
   const sourceGain=ns.views.some(v=>!v.advisory&&v.after>v.before),rawGain=!requireForeground||ns.foreground?.views.some(v=>!v.advisory&&v.after>v.before);
   const completeStage=sourceOK(ns)&&sourceGain&&rawGain&&nd.eligible&&nd.gain>1e-8&&eq(n.placements.slice(0,x.placements.length),x.placements)&&eq(n.mount,x.mount)&&eq(n.featureCues,x.featureCues)&&role.compare(n).eligible&&priorRole.compare(n).eligible&&newAccess.report.stats.residualParts===0&&!!newAccess.chaptersLdr&&eq(newAccess.placements,n.placements);
   log.sourceGain=sourceGain;log.depthGain=nd.gain;
   if(!completeStage){log.reason='Independent body coverage did not improve both fixed image and depth scores or retained evidence';continue;}
   const test=evaluate(n,newAccess,seed.rep,seed.brace,'source-corrected-'+seed.label+'-'+kind);
   const changed=new Set(seed.rep.summary.changes.map(c=>c.id)),unchanged=start.placements.filter(v=>!changed.has(v.id)),whole=clash.screen(unchanged,n.placements);
   test.sourceClash=whole;test.checks.completeChangedPairs=whole.eligible;test.eligible=Object.values(test.checks).every(Boolean);
   attempts.push(test);log.checks=test.checks;log.depthViews=test.depth.views;log.sourceClash=whole.stats;
   if(!Object.entries(test.checks).every(([k,v])=>k==='estimatedDepth'||v)){log.reason='New body coverage regressed a non-depth retained construction gate';continue;}
   x=n;a=newAccess;improved=true;log.retained=true;
   if(test.eligible){current=n;access=newAccess;chosen=test;selectedRepair=seed.rep;selectedBrace=seed.brace;break;}
  }
  if(chosen.eligible)break;
  if(improved)progress('Source-corrected body coverage improved, but did not clear the complete prior depth gate; withheld.');
 }
 summary.attempts=attempts.map(a=>({label:a.label,eligible:a.eligible,checks:a.checks??null,depthViews:a.depth?.views??null,reason:a.reason??null,final:a.final??start.placements.length,wheelStopReason:a.wheelStops?.reason??null}));
 // Retain complete diagnostics even for a rejected class. Do not certify
 // either a brace-only model or a partial correction.
 if(!chosen.eligible)return {schema,candidate:null,summary:{...summary,reason:'No four-stop correction cleared the exact retained construction gates.',rejectedAlternatives:attempts},...flags};
 if(!selectedBrace&&summary.bracing.accepted)summary.bracing={...summary.bracing,accepted:false,withheldReason:'Combined bracing and stop repair failed the complete retained-model gates.'};
 summary.wheelStops={accepted:true,...selectedRepair.summary};
 Object.assign(summary,{...chosen,constructionReview:true,selectedAlternative:chosen.label});
 return {schema,candidate:current,access,summary,...flags};
}
return Object.freeze({schema,run,graphOK});});
