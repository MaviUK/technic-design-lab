/* Original four-view mounted vehicle mechanism-first research. Source-only local evidence.
 * Never silently replaces the original body; never claims physical buildability or loaded motion. */
(function(root,f){const local=typeof module==='object'&&module.exports,api=f(...(local?["connections","cad-bridge","car-nine-view-evaluation","car-access-sha256","car-selected-finished-front-steering","car-finished-front-steering-evidence","car-exact-source-evaluator","car-hull-surface-depth","car-fascia-replacement","cad-assembly-access","car-refined-fixed-body-motion","car-source-invariant-boundary","car-nominal-support-paths","cad-graft-source-clash","car-candidate-access"].map(n=>require('./'+n)):[root.TechnicConnections,root.TechnicCadBridge,root.TechnicNineViewEvaluation,root.TechnicAccessSHA256,root.TechnicSelectedFinishedFrontSteering,root.TechnicFinishedFrontSteeringEvidence,root.TechnicExactSourceEvaluator,root.TechnicHullSurfaceDepth,root.TechnicFasciaReplacement,root.TechnicCadAssemblyAccess,root.TechnicRefinedBodyMotionClearance,root.TechnicSourceInvariantBoundary,root.TechnicNominalSupportPaths,root.TechnicGraftSourceClash,root.TechnicCandidateAccess ]));if(local)module.exports=api;else root.TechnicMechanismFirstBody=api;})(typeof globalThis!=='undefined'?globalThis:this,function(C,B,N,H,Front,Evidence,Exact,D,FR,Assembly,Refine,Boundary,Support,Clash,Access){'use strict';
const schema='technic-mechanism-first-body-worker-v1',hash=x=>H.hash(JSON.stringify(x)),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),flags={releaseEligible:false,physicalFitCertified:false,physicalStrengthCertified:false,loadedMotionCertified:false,sourceMatedContactMotionAccepted:false,sourceContinuousMotionAccepted:false,independentCADAccepted:false,heldOutUsedForSelection:false,partialBodyOnly:true},good=s=>s.eligible&&s.guardedViews===4&&s.unscoreableStraightOnViews===0&&s.foreground?.eligible&&s.foreground.guardedViews===4&&s.foreground.unscoreableStraightOnViews===0,A=(x,m)=>{if(!x)throw Error(m??'Mechanism-first invariant failed');},Full=Assembly.create(H.hash);A.equal=(a,b)=>A(a===b);
function paint(body,ids){const out={};for(const k of ['featureBodywork','fascia','cabinGlazing','endGlazing','exteriorSkin','upperBodywork','shellBodywork']){if(!body[k]?.appearance)continue;out[k]={status:'partial-original-body-replay',appearance:Object.fromEntries(Object.entries(body[k].appearance).filter(([id])=>ids.has(id))),physicalFitCertified:false};}return out;}
function layout(seed,body,placements){const v=C.validateAssembly(placements),ids=new Set(placements.map(p=>p.id));return {...seed,...paint(body,ids),featureCues:body.featureCues,placements,validation:v,bom:C.billOfMaterials(placements),mechanismFirstStudy:{...seed.mechanismFirstStudy,partialBodyReplay:true,physicalFitCertified:false},...flags};}

function start(input){
 const body=input?.incumbent,base=input?.base;A(body?.bodyFirstStudy&&base?.placements?.length&&base.placements.length<body.placements.length,'Original mounted chassis and body required');
 A(base.mount?.status==='nominal-mounted'&&same(base.mount.mounts,body.mount?.mounts)&&same(body.placements.slice(0,base.placements.length),base.placements),'Original mounted identity changed');
 A(C.validateAssembly(base.placements).ok&&C.validateAssembly(body.placements).ok&&B.verifyRoundTrip(base.placements).unchanged&&B.verifyRoundTrip(body.placements).unchanged,'Original assembly invalid');
 const parent={...base,mechanismFirstStudy:{schema:'original-mounted-chassis-mechanism-first-v1',researchOnly:true,originalBodyHash:hash(body.placements),originalBodyParts:body.placements.length,baseHash:hash(base.placements),physicalFitCertified:false}},job={...input,parent};
 A(Front.canAttempt(job,parent),'Four assigned original photo views and supported mounted geometry required');
 return {job,body,base,parent,identity:{schema,baseHash:hash(base.placements),originalBodyHash:hash(body.placements),sourceHash:hash({target:input.target,source:input.source}),originalParts:body.placements.length,baseParts:base.placements.length,...flags}};
}
function withheld(identity,reason,stats={}){return {...identity,status:'withheld',candidate:null,access:null,reason,stats};}
async function run(input,meshes,progress=()=>{}){
 let ctx;try {ctx=start(input);}catch(e){return withheld({schema,...flags},e.message);}
 const {job,body,base,parent,identity}=ctx,prep=N.prepare(job.target,job.source),ground=parent.mount.groundPlaneStuds,source=Exact.create(prep,meshes,ground),depth=D.ranker(prep,meshes,ground),priorStrict=Full.analyse(parent.placements);
 progress('Searching steering on the original mounted chassis before adding its body…');
 const extra={tested:0,passed:0,sourceRejected:0,depthRejected:0,strictRejected:0,examples:[]};
 const acceptCandidate=q=>{
   extra.tested++;const sc=source.compare(parent,q),de=depth.compare(parent,q);
   let reason=null,residual=null,comparison=null;
   if(!good(sc)){extra.sourceRejected++;reason='source';}
   else if(!de.eligible){extra.depthRejected++;reason='estimated-depth';}
   else{const sr=Full.analyse(q.placements);residual=sr.stats.residualParts;comparison=Full.compareReports(parent.placements,q.placements,priorStrict,sr);if(residual!==0||!comparison.ok){extra.strictRejected++;reason='strict-access';}}
   if(reason){if(extra.examples.length<12)extra.examples.push({reason,hash:hash(q.placements),source:sc.views,estimatedDepth:de.views,strictResidual:residual,strictComparison:comparison});return false;}
   extra.passed++;return true;
 };
 // Continue through the bounded original steering atlas when the first
 // otherwise valid alternative fails the additional strict chassis gates.
 const r=await Front.run(job,meshes,progress,{acceptCandidate});
 if(!r.candidate){
   A(Evidence.withheld(job,r),'Invalid withheld steering evidence');
   const stat={steeringSearch:extra,originalSteeringDiagnostic:r.summary?.diag,retainedStoppedDiagnostic:r.summary?.retainedStoppedDiagnostic?.diag};
   if(!extra.depthRejected)return withheld(identity,r.summary?.reason??'No steering alternative accepted',stat);
   // A bare intermediate chassis can have an estimated surface deficit.
   // It is never independently exposed as accepted. Attempt full original
   // body replay on a bounded portfolio; require the final model to recover
   // every original mounted-chassis source and depth view plus all old gates.
   const recovery={tested:0,strictRejected:0,attempted:0,accepted:0,trials:[]},limit=4;let recovered=null;
   progress('No bare steering chassis preserved every estimated depth. Testing fully connected body compensation under the unchanged final gates…');
   const strictOnly=q=>{if(recovery.attempted>=limit)return false;recovery.tested++;if(!good(source.compare(parent,q)))return false;const sr=Full.analyse(q.placements);if(sr.stats.residualParts!==0||!Full.compareReports(parent.placements,q.placements,priorStrict,sr).ok){recovery.strictRejected++;return false;}return true;};
   const finishBody=async proposal=>{recovery.attempted++;A(recovery.attempted<=limit);const candidate=await replay(input,proposal,meshes,progress,{allowIntermediateDepthRecovery:true});recovery.trials.push({seedHash:proposal.access.placementHash,status:candidate.status,reason:candidate.reason??null,seedDepth:depth.compare(parent,proposal.candidate).views,finalChassisDepth:candidate.chassisDepth?.views??null,passes:candidate.status==='candidate'?undefined:candidate.stats?.passes});
     if(candidate.status!=='candidate')return false;recovery.accepted++;recovered=candidate;return true;};
   const alternative=await Front.run(job,meshes,progress,{acceptCandidate:strictOnly,acceptResult:finishBody});
   if(alternative.candidate){A(recovered?.status==='candidate'&&recovered.seedHash===alternative.access.placementHash&&recovered.chassisDepth.eligible&&good(recovered.chassisSource));return {...recovered,stats:{...recovered.stats,...stat,bodyCompensation:recovery}};}
   A(Evidence.withheld(job,alternative),'Invalid withheld compensation evidence');return withheld(identity,'No complete steering-compatible body recovered every original mounted-chassis depth and source gate',{...stat,bodyCompensation:recovery});
 }
 A(Evidence.verify(job,r),'Steering identity or evidence changed');const q=r.candidate,strict=Full.analyse(q.placements);
 A(good(source.compare(parent,q))&&depth.compare(parent,q).eligible&&strict.stats.residualParts===0&&Full.compareReports(parent.placements,q.placements,priorStrict,strict).ok,'Accepted steering failed exact chassis replay');
 const result=await replay(input,r,meshes,progress);return {...result,stats:{...result.stats,steeringSearch:extra}};
}
async function replay(input,r,meshes,progress=()=>{},{allowIntermediateDepthRecovery=false}={}){
 const {job,body,base,identity:inputIdentity}=start(input);A(Evidence.verify(job,r),'Steering identity or evidence changed');const seed=r.candidate,k=seed.researchSteering.kinematics,motion=r.summary.motion,raw=seed.placements,expectedHash=hash(raw);A.equal(r.access.placementHash,expectedHash);A(r.summary.boundary.remaining===0&&motion.neutral&&motion.minDegrees<=-8&&motion.maxDegrees>=8);
 const prep=N.prepare(job.target,job.source),ground=seed.mount.groundPlaneStuds,source=Exact.create(prep,meshes,ground),depth=D.ranker(prep,meshes,ground),clash=Clash.create(meshes),seedV=C.validateAssembly(raw),strict0=Full.analyse(raw),seedIds=new Set(raw.map(p=>p.id)),movingIds=new Set(raw.filter(p=>k.groups[p.id]&&k.groups[p.id]!=='fixed').map(p=>p.id)),front=B.exportModel(raw).records.filter(p=>movingIds.has(p.id)),identity={front,rear:[],k,range:[motion.minDegrees,motion.maxDegrees]},roots=base.placements.filter(p=>seedIds.has(p.id)).map(p=>p.id),support=Support.graph(raw,roots),originalBody=body.placements.slice(base.placements.length),bodyIds=new Set(originalBody.map(p=>p.id)),originalIndex=new Map(originalBody.map((p,i)=>[p.id,i]));
 A.equal(strict0.stats.residualParts,0);A(front.length&&originalBody.every(p=>!seedIds.has(p.id)));const seedChassisDepth=depth.compare(job.parent,seed);A(good(source.compare(job.parent,seed))&&(seedChassisDepth.eligible||allowIntermediateDepthRecovery)&&Full.compareReports(job.parent.placements,raw,Full.analyse(job.parent.placements),strict0).ok);
 const initial={...inputIdentity,seedHash:expectedHash,seedParts:raw.length,originalBodyParts:originalBody.length,steeringRange:identity.range};
 const key=m=>JSON.stringify(m),matesKept=v=>seedV.mates.every(m=>v.mates.some(q=>key(q)===key(m))),newMovingMates=v=>v.mates.filter(m=>bodyIds.has(m.host)&&movingIds.has(m.shaft)||bodyIds.has(m.shaft)&&movingIds.has(m.host));
 progress('Checking continuous source-enclosure separation for original body panels…');
  const motionClear=Refine.refine(B.exportModel(originalBody).records,identity,meshes,{maxDepth:3,maxAxes:47}),unresolved=new Set(motionClear.rows.filter(x=>!x.strictlySeparated).map(x=>x.id)),omitted=new Map([...unresolved].map(id=>[id,'unresolved-motion-envelope'])),passes=[];
  const drop=(ids,why)=>{let count=0;for(const id of ids)if(bodyIds.has(id)&&!omitted.has(id)){omitted.set(id,why);count++;}return count;};let q=null,strict=null,afterMotion=null,boundary=null,retainedSupport=false;
  for(let i=0;i<25;i++){const added=originalBody.filter(p=>!omitted.has(p.id));if(!added.length)break;progress('Reconnecting original body: pass '+(i+1)+', '+added.length+' body parts');const placements=raw.concat(added),v=C.validateAssembly(placements),row={pass:i,parts:placements.length,issues:{}};passes.push(row);
   if(!v.ok){let n=0;for(const z of v.issues.filter(z=>z.code!=='DISCONNECTED')){row.issues[z.code]=(row.issues[z.code]??0)+1;n+=drop(z.parts,'nominal-'+z.code);}const component=v.components.find(g=>g.includes(raw[0].id));A(component&&raw.every(p=>component.includes(p.id)),'Seed connectivity changed');n+=drop(v.components.filter(g=>g!==component).flat(),'disconnected-root');if(!n)break;continue;}
   if(!matesKept(v)) {row.issues.seedMates=1;break;}const moving=newMovingMates(v);if(moving.length){drop(moving.flatMap(m=>[m.host,m.shaft]),'new-moving-contact');continue;}
   const clean=clash.screen(raw,placements);if(!clean.eligible){row.issues.sourceClash=clean.nonMatingPositiveSurfaceIntersections.length;const remove=clean.nonMatingPositiveSurfaceIntersections.map(z=>z.pair.split('/').filter(id=>bodyIds.has(id)).sort((a,b)=>originalIndex.get(b)-originalIndex.get(a))[0]).filter(Boolean);if(!drop(remove,'native-source-clash'))break;continue;}
   const sr=Full.analyse(placements);if(sr.stats.residualParts){row.issues.cardinalResidual=sr.stats.residualParts;if(!drop(sr.blockedCore.flatMap(g=>g.partIds),'cardinal-assembly-residual'))break;continue;}
   A(Full.compareReports(raw,placements,strict0,sr).ok&&Full.verify(placements,sr).designHash===hash(placements));const candidate=layout(seed,body,placements),sc=source.compare(seed,candidate),de=depth.compare(seed,candidate);if(!good(sc)||!de.eligible){row.issues.sourceOrDepth=1;break;}const chassisSource=source.compare(job.parent,candidate),chassisDepth=depth.compare(job.parent,candidate);if(!good(chassisSource)||!chassisDepth.eligible){row.issues.finalChassisSource=chassisSource.views;row.issues.finalChassisDepth=chassisDepth.views;break;}
   const risk=Support.compare(support,Support.graph(placements,roots,support.targets));if(!risk.nonRegression){row.issues.support=1;break;}const swept=Refine.refine(B.exportModel(added).records,identity,meshes,{maxDepth:3,maxAxes:47});A(swept.unresolved===0);const bb=Boundary.review({records:B.exportModel(placements).records,kinematics:k,motion,mates:v.mates,meshes});if(bb.remainingUnclassifiedPairs!==0){row.issues.remainingSourceMotion=bb.remainingUnclassifiedPairs;break;}
   q=candidate;strict=sr;afterMotion=swept;boundary=bb;retainedSupport=true;break;
  }

 const stats={coarseUnresolved:motionClear.coarseUnresolved,refinedRecovered:motionClear.recovered,continuousUnresolved:motionClear.unresolved,omitted:[...omitted].map(([id,reason])=>({id,reason})),passes};
 if(!q)return withheld(initial,'No reconnected original body passed every gate',stats);
 const access=await Access.review({id:'mechanism-first-body-'+expectedHash.slice(0,12),placements:q.placements},progress),sourceDelta=source.compare(seed,q),historical=source.compare(body,q),historicalDepth=depth.compare(body,q),chassisSource=source.compare(job.parent,q),chassisDepth=depth.compare(job.parent,q);A(good(chassisSource)&&chassisDepth.eligible);
 if(access.report.status!==Access.complete||access.report.stats.residualParts||!access.chaptersLdr||!Access.compareReviewed(r.access,access).ok||access.placementHash!==hash(q.placements))return withheld(initial,'Complete hierarchical replay withheld',stats);
 const roleBefore=FR.maps(body,prep,meshes),roleAfter=FR.maps(q,prep,meshes),roles=roleBefore.map(x=>({id:x.id,original:x.indices.length,partial:roleAfter.find(z=>z.id===x.id)?.indices.length??0}));
 return {...initial,status:'candidate',candidate:q,steering:r,access,placementHash:hash(q.placements),parts:q.placements.length,bodyRetained:q.placements.length-raw.length,bodyCompleteness:(q.placements.length-raw.length)/originalBody.length,source:sourceDelta,sourceAgainstCompleteOriginal:historical,historicalDepth,chassisSource,chassisDepth,seedChassisDepth,intermediateDepthCompensated:!seedChassisDepth.eligible,knownVisibleRolePixels:roles,strictResidual:[0,strict.stats.residualParts],continuousNewBodyClearance:afterMotion.unresolved===0,remainingSourceMotion:boundary.remainingUnclassifiedPairs,retainedSupport,seedMatesRetained:true,noNewMovingMates:true,chapters:access.report.chapters.length,stats,...flags};
}
return Object.freeze({schema,start,run,replay});});
