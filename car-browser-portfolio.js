/* Original package competition for the photo workflow. Runs in a dedicated
 * local worker; these results are nominal candidates, never CAD acceptance. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports,
 api=factory(local?require('./car-vehicle-target'):root.TechnicVehicleTarget,local?require('./car-packaging'):root.TechnicCarPackaging,local?require('./car-mechanical-integration'):root.TechnicMechanicalIntegration,local?require('./car-nine-view-evaluation'):root.TechnicNineViewEvaluation,local?require('./car-visual-feedback'):root.TechnicVisualFeedback,local?require('./cad-bridge'):root.TechnicCadBridge,local?require('./cad-native-parts'):root.TechnicCadNativeParts,local?require('./cad-native-raster'):root.TechnicCADNativeRaster,local?require('./cad-feature-feedback'):root.TechnicCADFeatures,local?require('./cad-source-advisor'):root.TechnicCADSourceAdvisor,local?require('./car-coordinated-body'):root.TechnicCoordinatedBody,local?require('./car-fixed-view-visuals'):root.TechnicFixedViewVisuals,local?require('./cad-wheel-arch'):root.TechnicCADWheelArch,local?require('./car-candidate-access'):root.TechnicCandidateAccess,local?require('./cad-access-repair'):root.TechnicCADAccessRepair,local?require('./cad-continuity'):root.TechnicCADContinuity,local?require('./car-multiview-hull'):root.TechnicMultiviewHull);
 if(local)module.exports=api;else root.TechnicBrowserPortfolio=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(T,P,M,N,V,B,Native,R,X,A,Body,Visuals,Arch,Access,Repair,Continuity,MultiHull){
 'use strict';
 const optimisationPolicy=Object.freeze({maxPackageLanes:2,minimumGlobalGain:.15,minimumFocusedGain:.25});
 const shapePolicy=Object.freeze({maxParentLanes:1,maxFinalists:3,maxModules:20,maxExtraParts:20,palette:Object.freeze(['24119','4500','5427','42531','2509','42545'])});
 const scope='Local original package candidates with bounded source-guided body redesign; nominal stationary wheel and body envelope checks, with separately labelled hash-checked source triangles when available. No independent LeoCAD, actual motion or assembly, load, colour or physical buildability evidence.';
 // Same wire format as scripts/cad-fixed-frame.cjs. No source RGB pixels.
 function referencePack({target,frames,registered,refs}){
   const encode=mask=>typeof Buffer!=='undefined'?Buffer.from(mask).toString('base64'):btoa(String.fromCharCode(...mask));
   return {schema:'technic-cad-reference-pack-v1',dimensions:target.dimensions,frontEnd:target.frontEnd,views:frames.map((f,i)=>({id:f.pose.id,u:f.u,v:f.v,n:f.n,scale:f.scale,ox:f.ox,oy:f.oy,rect:f.rect,yaw:f.yaw,pitch:f.pitch,aspectErrorPercent:f.aspectErrorPercent,basis:refs[i]?.basis||null,mask:registered[i]&&!registered[i].clipped?encode(registered[i].mask):null}))};
 }
 function runCore({plan,reconstruction,source}={},progress=()=>{},meshes=null){
   progress('Reconstructing the reviewed parametric target…');
   const target=T.reconstruct(plan,reconstruction),prepared=N.prepare(target,source),advisor=V.prepare(prepared),reference=referencePack(prepared),native=meshes?R.createRasters(prepared,meshes):null;
   progress('Testing symmetric multiview envelope refinement against the same fixed cameras…');
   let hullRefinement;try{hullRefinement=MultiHull.refine(prepared,plan).report;}catch(e){hullRefinement={schema:MultiHull.schema,status:'withheld',reason:e.message,physicalFitCertified:false,calibrated:false};}
   progress('Searching independent chassis packages and body checkpoints…');
   const study=P.generate(target,plan),mechanical=M.generate(study,plan),portfolio=M.cadPackagePortfolio(mechanical,id=>Object.hasOwn(Native.parts,id));
   const candidates=[],diagnostics=portfolio.diagnostics.slice(),all=portfolio.families.flatMap(f=>f.designs.map(d=>({family:f,design:d})));
   for(const [i,{family,design}] of all.entries()){
     progress('Reviewing fixed-view candidate '+(i+1)+' of '+all.length+'…');
     try{
       if(!B.verifyRoundTrip(design.placements).unchanged)throw Error('Neutral CAD round trip changed placements.');
       const solid=N.geometry(design),models=prepared.frames.map(f=>N.raster(solid,f,true)),score=advisor.assessRasters(models).summary;
       let sourceScore=null,sourceRasters=null;
       if(native)try{sourceRasters=native.raster(design.placements);sourceScore=advisor.assessRasters(sourceRasters).summary;}catch(e){sourceRasters=null;diagnostics.push({candidateId:design.id,reason:'Native source diagnostic unavailable: '+e.message});}
       candidates.push({design,sourceScore,visuals:Visuals.pack(prepared.frames,models,sourceRasters),label:family.packageId+' / '+family.kind+' / '+design.moduleCount+' body modules',family:{id:family.id,kind:family.kind,packageId:family.packageId,architecture:family.architecture,changes:family.changes,mechanical:family.mechanical},score,physicalFitCertified:false});
     }catch(e){diagnostics.push({candidateId:design.id,reason:e.message});}
   }
   // A provisional comparison cannot name a preferred result. Even a ranked
   // candidate has only nominal source evidence, not independent acceptance.
   candidates.sort((a,b)=>Number(b.score.valid)-Number(a.score.valid)||(b.score.valid?b.score.weightedIoUPercent-a.score.weightedIoUPercent:0)||a.design.id.localeCompare(b.design.id));
   const sourceComplete=!!native&&candidates.length===all.length&&candidates.length>0&&candidates.every(c=>c.sourceScore!==null);
   const preferredSourceId=sourceComplete?candidates.filter(c=>c.score.valid&&c.sourceScore.valid).sort((a,b)=>b.sourceScore.weightedIoUPercent-a.sourceScore.weightedIoUPercent||a.design.id.localeCompare(b.design.id))[0]?.design.id??null:null;
   const result={schema:'technic-browser-portfolio-v1',sourceBasis:sourceComplete?R.BASIS:'unavailable',preferredSourceId,status:candidates.length?advisor.ready?'nominal-candidates':'provisional-candidates':'withheld',reference,hullRefinement,candidates,diagnostics,referenceEvidence:advisor.evidence,preferredNominalId:candidates.find(c=>c.score.valid)?.design.id??null,independentCADAccepted:false,physicalFitCertified:false,scope};
   return {prepared,portfolio,mechanical,result};
 }
 function run(input,progress,meshes){return runCore(input,progress,meshes).result;}
 // Independently recompute each proposed finalist, rather than trusting the
 // search's predicted gain or mixing geometry bases. The external LeoCAD
 // acceptance gate is still outside this browser.
 function reviewImprovement(parent,design,guide,familyContext,frames,archGuard=null){
   if(design.parentId!==parent.design.id||design.familyId!==parent.design.familyId||design.frontEnd!==parent.design.frontEnd||design.ground!==parent.design.ground||design.physicalFitCertified!==false||!design.sourceGateReady||!Number.isFinite(design.hullScore)||design.hullScore+1e-7<parent.design.hullScore||design.moduleCount!==design.bodyModules?.length)return {ok:false,reason:'Finalist changed the parent identity, hull or source gate.'};
   const audited=Body.verifyMounted(familyContext.target,familyContext.base,{placements:design.placements,modules:design.bodyModules},familyContext.verify);
   if(audited.review.outsideHullVoxels!==0||Math.abs(Body.hullScore(audited.review)-design.hullScore)>1e-7)return {ok:false,reason:'Finalist exact package or hull re-audit differs.'};
   if(!B.verifyRoundTrip(design.placements).unchanged)return {ok:false,reason:'Finalist CAD round trip changed placements.'};
   const measured=guide.assess(design.placements),focus=guide.focus.map(x=>x.id),decisions=[
     V.decision(guide.summary,measured.summary,optimisationPolicy.minimumGlobalGain),
     V.decision(guide.nominalSummary,measured.nominalSummary,optimisationPolicy.minimumGlobalGain),
     X.decision(guide.featureSummary,measured.features,focus),
     X.decision(guide.nominalFeatureSummary,measured.nominalFeatures,focus)
   ];
   const repeatedGate=Body.dualPanelDeficits(guide,measured);
   if(!repeatedGate.valid||!repeatedGate.gateReady)return {ok:false,reason:'Repeated dual source, nominal, trusted raw view or feature gate failed.'};
   if(decisions.some(d=>!d.ok))return {ok:false,reason:decisions.find(d=>!d.ok).reason};
   if(!Number.isFinite(design.predictedIoUPercent)||!Number.isFinite(design.predictedFeatureIoUPercent)||Math.abs(design.predictedIoUPercent-measured.summary.weightedIoUPercent)>1e-7||Math.abs(design.predictedFeatureIoUPercent-guide.featureScore(measured))>1e-7)return {ok:false,reason:'Finalist source prediction differs from the repeated exact measurement.'};
   const archPreservation=archGuard?archGuard(measured):null;
   if(archPreservation&&!archPreservation.ok)return {ok:false,reason:archPreservation.reason||'Measured wheel-adjacent sector regressed.'};
   return {ok:true,score:measured.nominalSummary,sourceScore:measured.summary,visuals:Visuals.pack(frames,measured.nominalMasks,measured.sourceMasks),comparison:{status:'local-source-improvement',parentId:parent.design.id,focus,featureSpecHash:guide.featureSummary.specHash,sourceGain:decisions[0].gain,nominalGain:decisions[1].gain,sourceFeatureGain:decisions[2].gain,nominalFeatureGain:decisions[3].gain,hullBefore:parent.design.hullScore,hullAfter:design.hullScore,...(archPreservation?{archPreservation}:{}),independentCADAccepted:false,physicalFitCertified:false}};
 }
 async function optimise(context,plan,meshes,progress=()=>{}){
   const {prepared,portfolio,mechanical,result}=context;
   const summary={status:'withheld',lanes:[],accepted:0,policy:optimisationPolicy,independentCADAccepted:false,physicalFitCertified:false};
   result.optimisation=summary;
   if(!meshes||result.sourceBasis!==R.BASIS||!result.preferredSourceId){summary.reason='Complete checked source and reliable reference views are required.';return result;}
   let features,referenceHash;
   try{features=await X.prepareAsync(prepared,plan);referenceHash=await X.digest(JSON.stringify(result.reference));}
   catch(e){summary.reason=e.message;return result;}
   const parents=[],seen=new Set(),ranked=result.candidates.filter(c=>c.design.moduleCount>0&&c.score.valid&&c.sourceScore?.valid).sort((a,b)=>b.sourceScore.weightedIoUPercent-a.sourceScore.weightedIoUPercent||a.design.id.localeCompare(b.design.id));
   for(const c of ranked){if(seen.has(c.family.packageId))continue;seen.add(c.family.packageId);parents.push(c);if(parents.length===optimisationPolicy.maxPackageLanes)break;}
   if(!parents.length){summary.reason='No reviewed connected body checkpoint is available.';return result;}
   summary.status='completed';
   for(const [i,parent] of parents.entries()){
     const lane={parentId:parent.design.id,packageId:parent.family.packageId,accepted:[],rejected:[],physicalFitCertified:false};summary.lanes.push(lane);
     progress('Optimising body package '+(i+1)+' of '+parents.length+' against checked source and nominal geometry…');
     try{
       const family=portfolio.families.find(f=>f.id===parent.family.id);
       if(!family)throw Error('Package family missing.');
       const guide=A.guidePrepared(prepared,parent.design,meshes,features,null,{referenceHash,designHash:await X.digest(JSON.stringify(parent.design))});
       if(JSON.stringify(guide.summary)!==JSON.stringify(parent.sourceScore)||JSON.stringify(guide.nominalSummary)!==JSON.stringify(parent.score))throw Error('Optimisation incumbent differs from reviewed candidate.');
       const mapped=id=>Object.hasOwn(Native.parts,id),revised=M.cadPortfolioOptimise(mechanical,family,parent.design,guide,mapped),familyContext=M.cadPortfolioContext(mechanical,family,mapped);
       lane.search={proposals:revised.stats.proposals,sourceTrials:revised.stats.sourceTrials,fullAudits:revised.stats.fullAudits,gateReady:revised.stats.gateReady,viable:revised.stats.viable,finalists:revised.designs.length};
       for(const design of revised.designs){
         let check;try{check=reviewImprovement(parent,design,guide,familyContext,prepared.frames);}catch(e){lane.rejected.push({id:design.id,reason:e.message});continue;}
         if(!check.ok){lane.rejected.push({id:design.id,reason:check.reason});continue;}
         result.candidates.push({design,score:check.score,sourceScore:check.sourceScore,visuals:check.visuals,comparison:check.comparison,label:parent.family.packageId+' / '+parent.family.kind+' / optimised body',family:parent.family,physicalFitCertified:false});
         lane.accepted.push(design.id);summary.accepted++;
       }
     }catch(e){lane.reason=e.message;result.diagnostics.push({candidateId:parent.design.id,reason:'Local source optimisation withheld: '+e.message});}
   }
   if(summary.lanes.every(l=>!l.search)){summary.status='withheld';summary.reason=summary.lanes.map(l=>l.reason).filter(Boolean).join('; ')||'No bounded redesign lane could be completed.';}
   result.candidates.sort((a,b)=>Number(b.score.valid)-Number(a.score.valid)||(b.score.valid?b.score.weightedIoUPercent-a.score.weightedIoUPercent:0)||a.design.id.localeCompare(b.design.id));
   result.preferredNominalId=result.candidates.find(c=>c.score.valid)?.design.id??null;
   result.preferredSourceId=result.candidates.filter(c=>c.score.valid&&c.sourceScore?.valid).sort((a,b)=>b.sourceScore.weightedIoUPercent-a.sourceScore.weightedIoUPercent||a.design.id.localeCompare(b.design.id))[0]?.design.id??null;
   return result;
 }
 function verifyShapedIdentity(parent,design,family){
   const retained=parent.bodyModules.filter(m=>!design.removedModules?.includes(m.id)),fresh=design.bodyModules?.slice(retained.length),palette=new Set(shapePolicy.palette);
   if(design.revisionKind!=='portfolio-shaped-skin'||!Array.isArray(design.removedModules)||!Array.isArray(fresh)||design.moduleCount!==design.bodyModules.length||design.moduleCount>shapePolicy.maxModules||design.placements.length>parent.placements.length+shapePolicy.maxExtraParts||JSON.stringify(design.bodyModules.slice(0,retained.length))!==JSON.stringify(retained)||JSON.stringify(design.placements)!==JSON.stringify([...family.designs[0].placements,...design.bodyModules.flatMap(m=>m.added)])||!fresh.some(m=>m.added.some(p=>palette.has(p.part))))throw Error('Shaped body module identity or newly mounted real panel changed.');
 }
 async function shapedSkin(context,plan,meshes,progress){
   const {prepared,portfolio,mechanical,result}=context,summary={status:'withheld',parentId:null,accepted:[],rejected:[],policy:shapePolicy,independentCADAccepted:false,physicalFitCertified:false};
   result.shapedSkin=summary;
   if(!meshes||result.sourceBasis!==R.BASIS||!result.preferredSourceId){summary.reason='Complete measured source and nominal geometry are required.';return result;}
   const parent=result.candidates.find(c=>c.design.id===result.preferredSourceId);
   if(!parent?.design.moduleCount){summary.reason='No ranked complete body checkpoint.';return result;}
   summary.parentId=parent.design.id;
   progress('Preparing curved and angled skin search with measured wheel-adjacent sectors…');
   try{
     const family=portfolio.families.find(f=>f.id===parent.family.id),mapped=id=>Object.hasOwn(Native.parts,id);
     if(!family)throw Error('Shaped skin family missing.');
     const features=await X.prepareAsync(prepared,plan),arch=await Arch.prepareAsync(prepared,plan),guide=A.guidePrepared(prepared,parent.design,meshes,features,null,{referenceHash:await X.digest(JSON.stringify(result.reference)),designHash:await X.digest(JSON.stringify(parent.design))});
     if(JSON.stringify(guide.summary)!==JSON.stringify(parent.sourceScore)||JSON.stringify(guide.nominalSummary)!==JSON.stringify(parent.score))throw Error('Shaped skin incumbent differs from reviewed visual candidate.');
     const before=arch.assess(guide.assess(parent.design.placements)),measured=before.sectors.filter(s=>s.source&&s.nominal);
     if(!['front','rear'].every(role=>measured.some(s=>s.role===role)))throw Error('Both axles need at least one measured wheel-adjacent sector.');
     summary.archSpecHash=arch.specHash;summary.measuredSectors=measured.map(s=>s.id);
     const accessBefore=await Access.review(parent.design);
     if(!accessBefore.report.staticValid||!accessBefore.report.nativeMapped)throw Error('Incumbent access review unavailable.');
     summary.parentResidualParts=accessBefore.report.stats.residualParts;
     progress('Searching original shaped skin modules and access-preserving alternatives…');
     const revised=M.cadPortfolioShapedSkin(mechanical,family,parent.design,guide,mapped),familyContext=M.cadPortfolioContext(mechanical,family,mapped);
     if(revised.designs.length>shapePolicy.maxFinalists)throw Error('Shaped skin finalist budget exceeded.');
     summary.search={proposals:revised.stats.proposals,sourceTrials:revised.stats.sourceTrials,fullAudits:revised.stats.fullAudits,gateReady:revised.stats.gateReady,viable:revised.stats.viable,finalists:revised.designs.length,partsUsed:revised.stats.partsUsed??[]};summary.status='completed';
     for(const design of revised.designs){
       try{
         verifyShapedIdentity(parent.design,design,family);
         const check=reviewImprovement(parent,design,guide,familyContext,prepared.frames,visual=>Arch.preserve(before,arch.assess(visual)));
         if(!check.ok){summary.rejected.push({id:design.id,reason:check.reason});continue;}
         const accessAfter=await Access.review(design),accessGate=Access.compareReviewed(accessBefore,accessAfter);
         if(!accessGate.ok){summary.rejected.push({id:design.id,reason:accessGate.reason,accessGate});continue;}
         check.comparison.revisionKind='portfolio-shaped-skin';check.comparison.accessGate=accessGate;check.comparison.archSpecHash=arch.specHash;
         result.candidates.push({design,score:check.score,sourceScore:check.sourceScore,visuals:check.visuals,comparison:check.comparison,label:parent.family.packageId+' / '+parent.family.kind+' / curved and angled skin',family:parent.family,physicalFitCertified:false});summary.accepted.push(design.id);
       }catch(e){summary.rejected.push({id:design.id,reason:e.message});}
     }
     if(!summary.accepted.length)summary.reason='No shaped finalist cleared every local visual, wheel-adjacent and assembly-access gate; incumbent retained.';
   }catch(e){summary.reason=e.message;result.diagnostics.push({candidateId:parent.design.id,reason:'Local shaped skin withheld: '+e.message});}
   result.candidates.sort((a,b)=>Number(b.score.valid)-Number(a.score.valid)||(b.score.valid?b.score.weightedIoUPercent-a.score.weightedIoUPercent:0)||a.design.id.localeCompare(b.design.id));
   result.preferredNominalId=result.candidates.find(c=>c.score.valid)?.design.id??null;
   result.preferredSourceId=result.candidates.filter(c=>c.score.valid&&c.sourceScore?.valid).sort((a,b)=>b.sourceScore.weightedIoUPercent-a.sourceScore.weightedIoUPercent||a.design.id.localeCompare(b.design.id))[0]?.design.id??null;
   return result;
 }
 function verifyContinuityIdentity(parent,design,family,focusPlan){
   const p=Body.continuityPolicy,removed=design.removedModules,retained=parent.bodyModules.filter(m=>!removed?.includes(m.id)),fresh=design.bodyModules?.slice(retained.length),target=focusPlan.report.targets.find(t=>t.id===design.continuity?.targetId);
   if(design.revisionKind!=='portfolio-continuity'||!Array.isArray(removed)||removed.length>p.maxCut||new Set(removed).size!==removed.length||removed.some(id=>!parent.bodyModules.some(m=>m.id===id))||!Array.isArray(fresh)||fresh.some(m=>parent.bodyModules.some(q=>q.id===m.id))||design.moduleCount!==design.bodyModules.length||design.moduleCount>p.maxModules||design.placements.length>parent.placements.length+p.maxExtraParts||JSON.stringify(design.bodyModules.slice(0,retained.length))!==JSON.stringify(retained)||JSON.stringify(fresh.map(m=>m.id))!==JSON.stringify(design.replacementModules)||JSON.stringify(design.placements)!==JSON.stringify([...family.designs[0].placements,...design.bodyModules.flatMap(m=>m.added)])||!target||design.continuity.repairHash!==focusPlan.report.repairHash)throw Error('Continuity assembly membership or fixed target identity changed.');
   const witness=Body.continuityWitness(design.bodyModules,target,fresh.map(m=>m.id));
   if(witness.length<2||JSON.stringify(witness)!==JSON.stringify(design.continuity.witness)||JSON.stringify(design.bodyPartIds)!==JSON.stringify([...new Set(design.bodyModules.flatMap(m=>m.mirrorPartId?[m.partId,m.mirrorPartId]:[m.partId]))].sort()))throw Error('Continuity needs actual distinct freshly mounted witnesses spanning both halves and exact inventory.');
 }
 async function continuitySkin(context,plan,meshes,progress){
   const {prepared,portfolio,mechanical,result}=context,summary={status:'withheld',parentId:null,accepted:[],rejected:[],policy:Body.continuityPolicy,independentCADAccepted:false,physicalFitCertified:false};
   result.continuitySkin=summary;
   if(!meshes||result.sourceBasis!==R.BASIS||!result.preferredSourceId){summary.reason='Complete measured source and nominal geometry are required.';return result;}
   const parent=result.candidates.find(c=>c.design.id===result.preferredSourceId);summary.parentId=parent?.design.id??null;
   if(!parent?.design.moduleCount){summary.reason='No ranked body checkpoint.';return result;}
   try{
     const family=portfolio.families.find(f=>f.id===parent.family.id),mapped=id=>Object.hasOwn(Native.parts,id);
     if(!family)throw Error('Continuity family missing.');
     const features=await X.prepareAsync(prepared,plan),arch=await Arch.prepareAsync(prepared,plan),continuity=await Continuity.prepareAsync(prepared,plan),guide=A.guidePrepared(prepared,parent.design,meshes,features,null,{referenceHash:await X.digest(JSON.stringify(result.reference)),designHash:await X.digest(JSON.stringify(parent.design))});
     if(JSON.stringify(guide.summary)!==JSON.stringify(parent.sourceScore)||JSON.stringify(guide.nominalSummary)!==JSON.stringify(parent.score))throw Error('Continuity incumbent differs from visual ranking.');
     const before=guide.assess(parent.design.placements),archBefore=arch.assess(before),contBefore=continuity.assess(before),ctx=M.cadPortfolioContext(mechanical,family,mapped);
     const focusPlan=await continuity.demandAsync(ctx.target,before);summary.specHash=continuity.specHash;summary.repairHash=focusPlan.report.repairHash;summary.targets=focusPlan.report.targets.map(t=>({id:t.id,residual:t.residual,stations:t.stations.length}));summary.status='completed';
     if(!summary.targets.length){summary.reason='No measured longitudinal join has recoverable demand on both halves.';return result;}
     const accessBefore=await Access.review(parent.design);if(!accessBefore.report.staticValid||!accessBefore.report.nativeMapped)throw Error('Incumbent access review unavailable.');
     progress('Searching coordinated roof, bonnet and rear transition joins across both measured halves…');
     const revised=M.cadPortfolioContinuity(mechanical,family,parent.design,guide,focusPlan,mapped);
     if(revised.designs.length>Body.continuityPolicy.maxDesigns)throw Error('Continuity finalist budget exceeded.');
     summary.search={proposals:revised.stats.proposals,sourceTrials:revised.stats.sourceTrials,fullAudits:revised.stats.fullAudits,composed:revised.stats.composed,gateReady:revised.stats.gateReady,finalists:revised.designs.length};
     for(const design of revised.designs){
       try{
         verifyContinuityIdentity(parent.design,design,family,focusPlan);
         const check=reviewImprovement(parent,design,guide,ctx,prepared.frames,visual=>Arch.preserve(archBefore,arch.assess(visual)));
         if(!check.ok)throw Error(check.reason);
         const continuityDecision=Continuity.decision(contBefore,continuity.assess(guide.assess(design.placements)),[design.continuity.targetId]);
         if(!continuityDecision.ok)throw Error(continuityDecision.reason);
         const accessAfter=await Access.review(design),accessGate=Access.compareReviewed(accessBefore,accessAfter);
         if(!accessGate.ok){summary.rejected.push({id:design.id,reason:accessGate.reason,accessGate});continue;}
         check.comparison.revisionKind='portfolio-continuity';check.comparison.continuity=continuityDecision;check.comparison.continuitySpecHash=continuity.specHash;check.comparison.repairHash=focusPlan.report.repairHash;check.comparison.accessGate=accessGate;
         result.candidates.push({design,score:check.score,sourceScore:check.sourceScore,visuals:check.visuals,comparison:check.comparison,label:parent.family.packageId+' / '+parent.family.kind+' / joined exterior transitions',family:parent.family,physicalFitCertified:false});summary.accepted.push(design.id);
       }catch(e){summary.rejected.push({id:design.id,reason:e.message});}
     }
     if(!summary.accepted.length)summary.reason=revised.stats.reason??'No continuity finalist cleared every local geometry and access gate.';
   }catch(e){summary.status='withheld';summary.reason=e.message;result.diagnostics.push({candidateId:parent.design.id,reason:'Local continuity search withheld: '+e.message});}
   result.candidates.sort((a,b)=>Number(b.score.valid)-Number(a.score.valid)||(b.score.valid?b.score.weightedIoUPercent-a.score.weightedIoUPercent:0)||a.design.id.localeCompare(b.design.id));
   result.preferredNominalId=result.candidates.find(c=>c.score.valid)?.design.id??null;
   result.preferredSourceId=result.candidates.filter(c=>c.score.valid&&c.sourceScore?.valid).sort((a,b)=>b.sourceScore.weightedIoUPercent-a.sourceScore.weightedIoUPercent||a.design.id.localeCompare(b.design.id))[0]?.design.id??null;
   return result;
 }
 async function repairAccess(context,plan,meshes,progress){
   const {prepared,portfolio,mechanical,result}=context,summary={status:'withheld',parentId:null,accepted:[],rejected:[],policy:Repair.projectedPolicy,independentCADAccepted:false,physicalFitCertified:false};
   result.accessRepair=summary;
   if(!meshes||result.sourceBasis!==R.BASIS||!result.preferredSourceId){summary.reason='Complete measured source and nominal geometry are required.';return result;}
   const parent=result.candidates.find(c=>c.design.id===result.preferredSourceId);summary.parentId=parent?.design.id??null;
   if(!parent?.design.moduleCount){summary.reason='No ranked body checkpoint to repair.';return result;}
   try{
     const family=portfolio.families.find(f=>f.id===parent.family.id),mapped=id=>Object.hasOwn(Native.parts,id);
     if(!family)throw Error('Access repair family missing.');
     const before=await Access.review(parent.design);summary.beforeResidual=before.report.stats.residualParts;
     if(!before.report.staticValid||!before.report.nativeMapped)throw Error('Incumbent access review unavailable.');
     if(!summary.beforeResidual){summary.status='not-needed';summary.reason='Visual leader has a complete bounded nominal sequence.';return result;}
     const features=await X.prepareAsync(prepared,plan),guide=A.guidePrepared(prepared,parent.design,meshes,features,null,{referenceHash:await X.digest(JSON.stringify(result.reference)),designHash:await X.digest(JSON.stringify(parent.design))}),ctx=M.cadPortfolioContext(mechanical,family,mapped);
     if(JSON.stringify(guide.summary)!==JSON.stringify(parent.sourceScore)||JSON.stringify(guide.nominalSummary)!==JSON.stringify(parent.score))throw Error('Access repair incumbent differs from visual ranking.');
     progress('Searching dependency-closed body cuts and fixed lost-pixel replacements…');
     const revised=await Repair.repairAsync(result.reference,prepared,plan,ctx,parent.design,guide,mapped,{projected:true,progress});summary.status='completed';summary.search=revised.stats;
     if(revised.designs.length>Repair.projectedPolicy.maxDesigns)throw Error('Access repair finalist budget exceeded.');
     for(const design of revised.designs){
       try{
         const measured=guide.assess(design.placements),after=await Access.review(design),gate=Access.compareReviewed(before,after);
         if(design.parentId!==parent.design.id||design.familyId!==parent.design.familyId||!gate.ok||gate.residualChange>=0||!gate.releasedRetainedIds.length||gate.newTrappedIds.length||JSON.stringify(measured.summary.weightedIoUPercent)!==JSON.stringify(design.predictedIoUPercent)||measured.nominalSummary.weightedIoUPercent!==design.predictedNominalIoUPercent)throw Error(gate.reason??'Strict repair replay or exact fixed projection changed.');
         result.candidates.push({design,score:measured.nominalSummary,sourceScore:measured.summary,visuals:Visuals.pack(prepared.frames,measured.nominalMasks,measured.sourceMasks),comparison:{status:'local-access-improvement',parentId:parent.design.id,accessGate:gate,independentCADAccepted:false,physicalFitCertified:false},label:parent.family.packageId+' / '+parent.family.kind+' / assembly-access repair',family:parent.family,physicalFitCertified:false});
         summary.accepted.push(design.id);
       }catch(e){summary.rejected.push({id:design.id,reason:e.message});}
     }
     if(!summary.accepted.length)summary.reason=revised.stats.reason??'No repair finalist cleared exact local assembly and visual gates.';
   }catch(e){summary.reason=e.message;result.diagnostics.push({candidateId:parent.design.id,reason:'Local access repair withheld: '+e.message});}
   // Keep visual ranks and separate access preference. A qualifying repair can
   // legitimately have slightly less overlap, or improve it.
   result.candidates.sort((a,b)=>Number(b.score.valid)-Number(a.score.valid)||(b.score.valid?b.score.weightedIoUPercent-a.score.weightedIoUPercent:0)||a.design.id.localeCompare(b.design.id));
   result.preferredNominalId=result.candidates.find(c=>c.score.valid)?.design.id??null;
   result.preferredSourceId=result.candidates.filter(c=>c.score.valid&&c.sourceScore?.valid).sort((a,b)=>b.sourceScore.weightedIoUPercent-a.sourceScore.weightedIoUPercent||a.design.id.localeCompare(b.design.id))[0]?.design.id??null;
   return result;
 }
 async function runOptimised(input,progress=()=>{},meshes=null,onBaseline=()=>{},onMixed=()=>{},onShaped=()=>{},onContinuity=()=>{}){
   const context=runCore(input,progress,meshes);onBaseline(context.result);
   await optimise(context,input?.plan,meshes,progress);onMixed(context.result);
   await shapedSkin(context,input?.plan,meshes,progress);onShaped(context.result);
   await continuitySkin(context,input?.plan,meshes,progress);onContinuity(context.result);
   return repairAccess(context,input?.plan,meshes,progress);
 }
 // Deliberate download only, no photos, no automatic upload. A later local
 // independent worker can consume the exact unmodified placement/reference pair.
 function handoff(result,id){
   if(result?.schema!=='technic-browser-portfolio-v1')throw Error('No local portfolio.');
   const c=result.candidates.find(c=>c.design.id===id);if(!c||!B.verifyRoundTrip(c.design.placements).unchanged)throw Error('Select an intact candidate.');
   return {schema:'technic-private-cad-request-v1',reference:result.reference,design:c.design,nominal:c.score,...(c.sourceScore?{sourceDiagnostic:{basis:R.BASIS,summary:c.sourceScore}}:{}),family:c.family,...(c.comparison?{localOptimisation:c.comparison}:{}),independentCADAccepted:false,physicalFitCertified:false,scope};
 }
 return Object.freeze({run,runOptimised,optimisationPolicy,shapePolicy,verifyShapedIdentity,verifyContinuityIdentity,continuitySkin,referencePack,handoff,scope});
});
