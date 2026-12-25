/* Joint, add-only original module search driven by measured estimated
 * exterior feature-surface demand. Never alters the incumbent chassis. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports,api=factory(local?require('./car-feature-demand'):root.TechnicFeatureDemand,local?require('./connections'):root.TechnicConnections,local?require('./car-coordinated-body'):root.TechnicCoordinatedBody,local?require('./car-visual-feedback'):root.TechnicVisualFeedback,local?require('./cad-feature-feedback'):root.TechnicCADFeatures,local?require('./cad-wheel-arch'):root.TechnicCADWheelArch,local?require('./cad-continuity'):root.TechnicCADContinuity,local?require('./car-candidate-access'):root.TechnicCandidateAccess,local?require('./car-fixed-view-visuals'):root.TechnicFixedViewVisuals,local?require('./cad-bridge'):root.TechnicCadBridge);
 if(local)module.exports=api;else root.TechnicFeatureRepair=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(F,C,Body,V,X,Arch,Continuity,Access,Visuals,B){
 'use strict';
 const policy=Object.freeze({maxLanes:2,maxStationSamples:96,maxTrialsPerLane:14,maxRegions:20,maxPerLane:3,maxCompositions:9,maxExtraParts:12,minNewPixels:4,minGainPercentagePoints:.5,maxOtherLossPoints:.25,maxNewProtrusionPixels:0,maxNewAmbiguousPixels:0}),schema='technic-joint-feature-surface-repair-v1';
 const scope='Joint candidate using two distinct newly mounted symmetric real body modules and two independently measured estimated cue regions, with exact fixed source depth, nominal geometry, static package and bounded access checks. Contrast cues are not semantic truth; no transparent mould, colour, actual lights or physical buildability evidence.';
 function gain(a,b){return 100*(b.tally.supported-a.tally.supported)/a.estimatedSurfacePixels;}
 function requirements(before,after,ids,membership=null){
   if(!Array.isArray(before?.regions)||!Array.isArray(after?.regions)||before.regions.length!==after.regions.length||new Set(ids).size!==ids.length||!ids.length||ids.some(id=>!before.regions.some(r=>r.id===id)))return {ok:false,reason:'Incomplete fixed feature evidence.'};
   if(membership){const groups=ids.map(id=>membership.get(id));if(groups.some(g=>!(g instanceof Set)||!g.size)||new Set(groups.flatMap(g=>[...g])).size!==groups.reduce((n,g)=>n+g.size,0))return {ok:false,reason:'Fresh module witness identities overlap or are missing.'};}
   const gains=[];
   for(const a of before.regions){
     const b=after.regions.find(r=>r.id===a.id);
     if(!b||a.estimatedSurfacePixels!==b.estimatedSurfacePixels||a.estimatedSurfacePixels<=0||!['supported','missing','recessed','nonBody','protruding','ambiguous'].every(k=>Number.isInteger(a.tally[k])&&Number.isInteger(b.tally[k])&&a.tally[k]>=0&&b.tally[k]>=0)||Object.values(a.tally).reduce((s,n)=>s+n,0)!==a.estimatedSurfacePixels||Object.values(b.tally).reduce((s,n)=>s+n,0)!==b.estimatedSurfacePixels)return {ok:false,reason:'Estimated feature pixel membership changed.'};
     const g=gain(a,b),fresh=ids.includes(a.id)&&membership?b.visibleBodyParts.filter(p=>membership.get(a.id)?.has(p.placementId)).reduce((s,p)=>s+p.pixels,0):0;
     gains.push({id:a.id,gain:g,newSupportedPixels:b.tally.supported-a.tally.supported,newWitnessPixels:fresh});
     if(b.tally.protruding>a.tally.protruding+policy.maxNewProtrusionPixels||b.tally.ambiguous>a.tally.ambiguous+policy.maxNewAmbiguousPixels)return {ok:false,reason:'Protruding or ambiguous surface ownership increased: '+a.id,gains};
     if(ids.includes(a.id)){if(g+1e-7<policy.minGainPercentagePoints||b.tally.supported-a.tally.supported<policy.minNewPixels||membership&&fresh<policy.minNewPixels)return {ok:false,reason:'Distinct targeted real surface gain not demonstrated: '+a.id,gains};}
     else if(g+1e-7< -policy.maxOtherLossPoints)return {ok:false,reason:'Other estimated cue lost supported pixels: '+a.id,gains};
   }
   return {ok:true,gains,physicalFitCertified:false};
 }
 function lanes(before){
   return before.regions.map(r=>({...r,recoverable:r.demandSamples.filter(s=>['missing','recessed','nonBody'].includes(s.reason))})).filter(r=>r.recoverable.length>=2&&r.tally.missing+r.tally.recessed+r.tally.nonBody>=policy.minNewPixels*2).sort((a,b)=>(b.tally.missing+b.tally.recessed+b.tally.nonBody)-(a.tally.missing+a.tally.recessed+a.tally.nonBody)||a.id.localeCompare(b.id)).slice(0,policy.maxLanes).map(r=>({id:r.id,stations:r.recoverable.slice(0,policy.maxStationSamples).map(s=>s.position)}));
 }
 function outlinePreservation(guide,measured){
   for(const [a,b] of [[guide.summary,measured.summary],[guide.nominalSummary,measured.nominalSummary]]){
     if(!V.decision(a,b,0).ok||a.views.some((v,i)=>v.weight&&(!Number.isFinite(v.rawIoUPercent)||!Number.isFinite(b.views[i]?.rawIoUPercent)||b.views[i].rawIoUPercent+(v.weight===1?V.policy.maxTrustedViewLoss:V.policy.maxObliqueLoss)+1e-6<v.rawIoUPercent)))return false;
   }
   for(const [a,b] of [[guide.featureSummary,measured.features],[guide.nominalFeatureSummary,measured.nominalFeatures]]){
     if(!a||!b||a.specHash!==b.specHash||a.regions.some(r=>r.status==='measured-outline-region'&&!b.regions.some(q=>q.id===r.id&&q.status===r.status&&Number.isFinite(q.iouPercent)&&q.iouPercent+X.policy.maxOtherLoss+1e-6>=r.iouPercent)))return false;
   }
   return true;
 }
 async function search({study,prepared,parent,ctx,meshes,guide,arch,continuity,mapped,progress=()=>{}}){
   const stats={schema,status:'withheld',lanes:[],atlasPoses:0,proposals:0,screenRejected:0,cleared:0,fullAudits:0,depthTrials:0,composed:0,qualified:0,physicalFitCertified:false,independentCADAccepted:false},out=[];
   const d=parent.design,original=Body.verifyMounted(ctx.target,ctx.base,{placements:d.placements,modules:d.bodyModules},ctx.verify);
   if(original.review.outsideHullVoxels!==0||Body.hullScore(original.review)!==d.hullScore||!d.bodyModules.length||!d.placements.every(p=>mapped(p.part)))throw Error('Exact original package or hull changed.');
   const initial=F.depthOwners(d,prepared,parent.visuals,meshes,[...new Set(study.regions.map(r=>r.index))]),before=F.assess(study,initial.parts,initial.maps),jobs=lanes(before);
   if(jobs.length!==2){stats.reason='Two distinct measured cue regions with recoverable surface demand are required.';return {stats,candidates:out};}
   stats.status='completed';const accessBefore=await Access.review(d);
   if(!accessBefore.report.staticValid||!accessBefore.report.nativeMapped)throw Error('Original assembly-access evidence unavailable.');
   const beforeVisual=guide.assess(d.placements),archBefore=arch.assess(beforeVisual),continuityBefore=continuity.assess(beforeVisual),pools=[];
   for(const [i,j] of jobs.entries()){
     progress('Searching actual compatible paired anchors for feature '+(i+1)+' of 2…');
     const row={id:j.id,stations:j.stations.length,trials:0,qualified:0};stats.lanes.push(row);
     const atlas=Body.accessReplacementAtlas(ctx.target,ctx.reserved,d.placements.map(C.place),original.validation,j.stations,new Set(),new Set(),mapped,stats,'body-feature-demand-'+i);
     const candidates=[],seen=new Set(),short=[];
     for(const q of atlas){const k=q.m.partId+'|'+q.axis;if(seen.has(k))continue;seen.add(k);short.push(q);if(short.length===policy.maxTrialsPerLane)break;}
     for(const q of atlas){if(short.length===policy.maxTrialsPerLane)break;if(!short.includes(q))short.push(q);}
     for(const q of short){
       try{
         const raw=[...d.placements,...q.m.added],modules=[...d.bodyModules,q.m];if(raw.length>d.placements.length+policy.maxExtraParts)continue;
         stats.fullAudits++;Body.verifyMounted(ctx.target,ctx.base,{placements:raw,modules},ctx.verify);
         const state=F.extendOwners(initial,prepared,q.m.added,meshes,d.ground),after=F.assess(study,state.parts,state.maps);stats.depthTrials++;row.trials++;
         const membership=new Map([[j.id,new Set(q.m.added.map(p=>p.id))]]),gate=requirements(before,after,[j.id],membership);
         if(gate.ok)candidates.push({m:q.m,gain:gate.gains.find(g=>g.id===j.id).gain,key:q.key});
       }catch(e){/* exact nominal or depth rejection */}
     }
     candidates.sort((a,b)=>b.gain-a.gain||a.key.localeCompare(b.key));row.qualified=candidates.length;pools.push(candidates.slice(0,policy.maxPerLane));
   }
   if(pools.some(p=>!p.length)){stats.reason='At least one cue region has no qualifying compatible real module.';return {stats,candidates:out};}
   for(const a of pools[0])for(const b of pools[1]){
     stats.composed++;
     try{
       const modules=[...d.bodyModules,a.m,b.m],placements=[...d.placements,...a.m.added,...b.m.added];if(placements.length>d.placements.length+policy.maxExtraParts)continue;
       stats.fullAudits++;
       const audit=Body.verifyMounted(ctx.target,ctx.base,{placements,modules},ctx.verify),hullScore=Body.hullScore(audit.review);if(audit.review.outsideHullVoxels!==0||hullScore+1e-7<d.hullScore||!B.verifyRoundTrip(placements).unchanged)continue;
       const visual=guide.assess(placements);if(!outlinePreservation(guide,visual))continue;
       const archGate=Arch.preserve(archBefore,arch.assess(visual)),continuityGate=Continuity.preserve(continuityBefore,continuity.assess(visual));if(!archGate.ok||!continuityGate.ok)continue;
       const design={id:d.id+'-feature-'+stats.composed,familyId:d.familyId,parentId:d.id,revisionKind:'portfolio-feature-surface',frontEnd:d.frontEnd,ground:d.ground,placements,moduleCount:modules.length,bodyModules:modules,bodyPartIds:[...new Set(modules.flatMap(m=>m.mirrorPartId?[m.partId,m.mirrorPartId]:[m.partId]))].sort(),hullScore,featureModuleIds:[a.m.id,b.m.id],physicalFitCertified:false},visuals=Visuals.pack(prepared.frames,visual.nominalMasks,visual.sourceMasks),candidate={design,visuals,score:visual.nominalSummary,sourceScore:visual.summary};
       // Independent full source ownership replay and independently composed
       // delta must produce identical feature evidence, not predicted gains.
       const state=F.extendOwners(initial,prepared,[...a.m.added,...b.m.added],meshes,d.ground),delta=F.assess(study,state.parts,state.maps),full=F.review(study,prepared,candidate,meshes);
       if(JSON.stringify(delta.regions)!==JSON.stringify(full.regions)||JSON.stringify(delta.hints)!==JSON.stringify(full.hints)||JSON.stringify(delta.conflicts)!==JSON.stringify(full.conflicts))throw Error('Exact full and incremental source ownership differ.');
       const ids=jobs.map(j=>j.id),membership=new Map([[ids[0],new Set(a.m.added.map(p=>p.id))],[ids[1],new Set(b.m.added.map(p=>p.id))]]),featureGate=requirements(before,full,ids,membership);if(!featureGate.ok)continue;
       const accessGate=Access.compareReviewed(accessBefore,await Access.review(design));if(!accessGate.ok||accessGate.residualChange>0||accessGate.newTrappedIds.length)continue;
       stats.qualified++;
       out.push({...candidate,comparison:{status:'local-feature-surface-improvement',parentId:d.id,revisionKind:design.revisionKind,featureGate,archGate,continuityGate,accessGate,independentCADAccepted:false,physicalFitCertified:false},featureStudy:full,quality:Math.min(...featureGate.gains.filter(g=>ids.includes(g.id)).map(g=>g.gain)),physicalFitCertified:false});
     }catch(e){stats.lastRejected=e.message;}
   }
   out.sort((a,b)=>b.quality-a.quality||b.sourceScore.weightedIoUPercent-a.sourceScore.weightedIoUPercent||a.design.id.localeCompare(b.design.id));
   if(!out.length)stats.reason='No joint two-module design cleared the exact surface, fixed outline, mechanical package and access gates.';
   return {stats,candidates:out.slice(0,1)};
 }
 return Object.freeze({schema,scope,policy,requirements,lanes,outlinePreservation,search});
});
