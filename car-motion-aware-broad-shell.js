/* Research-only fork of broad-shell selection. Adds motion and source-derived estimated
 * diagonal gates; no calibrated camera or physical fit claim. */
const Motion=require('./car-steering-motion');
/* Actual selected body broad shell worker: pinned seats and same four
 * original occupied-image frames; no known camera, learned real-set
 * geometry or physical assembly claim. Preserve exact parent geometry. */
(function(root,f){const l=typeof module==='object'&&module.exports,api=f(...(l?["connections","cad-bridge","car-nine-view-evaluation","cad-native-raster","cad-fixed-projection","car-exact-source-evaluator","car-fixed-source-gap-study","car-hull-surface-depth","car-accuracy","car-exterior-skin","car-shape-review","car-fascia-visibility","cad-graft-source-clash","car-candidate-access","car-direct-instruction-evidence","car-access-sha256","car-two-rail-shell","car-direct-broad-shell","car-fixed-view-visuals"].map(n=>require('./'+n)):[root.TechnicConnections,root.TechnicCadBridge,root.TechnicNineViewEvaluation,root.TechnicCADNativeRaster,root.TechnicCADFixedProjection,root.TechnicExactSourceEvaluator,root.TechnicFixedSourceGap,root.TechnicHullSurfaceDepth,root.TechnicCarAccuracy,root.TechnicCarExteriorSkin,root.TechnicCarShapeReview,root.TechnicFasciaVisibility,root.TechnicGraftSourceClash,root.TechnicCandidateAccess,root.TechnicDirectInstructionEvidence,root.TechnicAccessSHA256,root.TechnicTwoRailShell,root.TechnicDirectBroadShell,root.TechnicFixedViewVisuals]));if(l)module.exports=api;else root.TechnicMotionAwareBroadShell=api;})(typeof globalThis!=='undefined'?globalThis:this,function(C,B,N,R,Projection,Exact,Gap,Depth,Accuracy,Skin,Shape,FV,Clash,Access,I,SHA,Rail,Direct,V){'use strict';
const schema='technic-motion-aware-broad-shell-research-v1',same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),flags={physicalFitCertified:false,independentCADAccepted:false,calibratedCameraUsedForSelection:false,heldOutUsedForSelection:false},guard=s=>s?.eligible&&s.guardedViews===4&&s.unscoreableStraightOnViews===0&&s.foreground?.eligible&&s.foreground.guardedViews===4&&s.foreground.unscoreableStraightOnViews===0,rawGain=s=>s.foreground.views.reduce((n,v)=>n+v.after-v.before,0)/4;
const roles=l=>({...l.featureBodywork?.appearance,...l.fascia?.appearance,...l.cabinGlazing?.appearance,...l.endGlazing?.appearance}),isGlass=r=>['glass','side-window','windscreen','rear-window'].includes(r);
function makeGlassGuard(start,prep,meshes){
 const prior=roles(start),ids=new Set(Object.keys(prior).filter(id=>isGlass(prior[id]))),records=B.exportModel(start.placements).records,ground=start.mount.groundPlaneStuds??0,S=N.WIDTH*N.HEIGHT,specs=[],insertIds=start.researchWindowInsert?.skinIds??[],insertSet=new Set(insertIds);
 if(start.researchWindowInsert&&(!Array.isArray(insertIds)||!insertIds.length||insertSet.size!==insertIds.length||insertIds.some(id=>!ids.has(id)||!records.some(r=>r.id===id))))throw Error('Observed insert identities do not match retained window roles.');
 for(const [i,f] of prep.frames.entries()){if(f.pose.oblique||!prep.foregroundRegistered?.[i]||prep.refs[i]?.basis!=='uploaded-photo')continue;
  const depth=new Float64Array(S).fill(-Infinity),owner=new Int32Array(S).fill(-1),ambiguous=new Uint8Array(S),data=new Uint8ClampedArray(S*4);
  for(const [j,r] of records.entries())if(Projection.project(R.recordMesh(r,meshes.get(r.modelId),ground),f,{depth,owner,ambiguous,data,ownerId:j,colour:[150,160,175]}).clipped)throw Error('Existing window owner projection clips.');
  const protectedPixels=[],insertPixels=[];for(let k=0;k<S;k++)if(owner[k]>=0&&!ambiguous[k]&&ids.has(records[owner[k]].id)){protectedPixels.push(k);if(insertSet.has(records[owner[k]].id))insertPixels.push(k);}
  specs.push({id:f.pose.id,f,depth,protectedPixels,insertPixels});
 }
 if(specs.length!==4)throw Error('Four exact uploaded window owner frames required.');
 return candidate=>{
  if(!start.placements.every((p,i)=>same(p,candidate.placements[i]))||[...ids].some(id=>roles(candidate)[id]!==prior[id]))return {eligible:false,reason:'prior label identity changed'};
  const extra=B.exportModel(candidate.placements.slice(start.placements.length)).records,views=[];
  for(const s of specs){const depth=new Float64Array(S).fill(-Infinity),data=new Uint8ClampedArray(S*4);for(const r of extra)if(Projection.project(R.recordMesh(r,meshes.get(r.modelId),ground),s.f,{depth,data,colour:[150,160,175]}).clipped)return {eligible:false,reason:'source clipping'};
   const loss=s.protectedPixels.filter(i=>depth[i]>=s.depth[i]-1e-6).length;views.push({id:s.id,protected:s.protectedPixels.length,lost:loss,...(insertIds.length?{insertProtected:s.insertPixels.length,insertLost:s.insertPixels.filter(i=>depth[i]>=s.depth[i]-1e-6).length}:{})});}
  return {eligible:views.every(v=>v.lost===0)&&(!insertIds.length||views.some(v=>v.insertProtected>0)&&views.every(v=>v.insertLost===0)),views,...(insertIds.length?{insertIds:insertIds.slice()}:{}),physicalFitCertified:false};
 };
}

async function run({parent,incumbent,target,source,strategy='portfolio',kinematics,estimated,original}={},meshes,progress=()=>{}){
 const start=parent??incumbent;if(!kinematics||!estimated||!original)throw Error('Source-derived diagonal and mechanical gate required.');if(!['portfolio','two-rail','direct'].includes(strategy)||!start?.bodyFirstStudy||!Array.isArray(start.placements)||!target||!source||!start.mount?.mounts||!C.validateAssembly(start.placements).ok||!B.audit(start.placements).complete||!B.verifyRoundTrip(start.placements).unchanged)throw Error('Select a complete mapped mounted vehicle first.');
 const prepared=N.prepare(target,source),keys=['front','left','rear','overhead'],parentRaw=JSON.stringify(start.placements),parentHash=SHA.hash(parentRaw),inputHash=SHA.hash(JSON.stringify({target,source}));
 const withheld=(reason,detail={})=>({schema,candidate:null,access:null,instructionEvidence:null,summary:{strategy,reason,parentHash,inputHash,starting:start.placements.length,...detail},...flags});
 if(!keys.every(id=>prepared.frames.some((f,i)=>f.pose.id===id&&prepared.refs[i]?.basis==='uploaded-photo'&&prepared.registered[i]&&!prepared.registered[i].clipped&&prepared.foregroundRegistered?.[i]&&!prepared.foregroundRegistered[i].clipped&&prepared.foregroundRegistered[i].mask.some(Boolean))))return withheld('Four actual labelled uploaded foreground masks are required.');
 const ground=start.mount.groundPlaneStuds??0,exact=Exact.create(prepared,meshes,ground),gap=Gap.create(prepared,meshes,ground),depth=Depth.ranker(prepared,meshes,ground),nominal=N.sourceEvaluator(prepared),clash=Clash.create(meshes),fascia=FV.create(start,prepared,meshes),glass=makeGlassGuard(start,prepared,meshes),accepted=[],diagnostics=[],checkpoints=[];
 let current=start;
 for(let pass=0;pass<2;pass++){
  const prev=current,sourceGroups=[],stats={};
  if(strategy!=='direct'){const railTag=start.placements.some(p=>p.id.startsWith('two-rail-'))?'two-rail-'+parentHash.slice(0,16)+'-'+pass:'two-rail-'+pass;const r=Rail.proposals(prev,railTag);stats.twoRail=r.stats;sourceGroups.push(...r.groups.map(o=>({o,route:'two-rail',engine:Rail})));}
  if(strategy!=='two-rail'){const r=Direct.proposals(prev,'broad-direct-'+start.placements.length+'-'+pass);stats.direct=r.stats;sourceGroups.push(...r.groups.map(o=>({o,route:'direct',engine:Direct})));}
  const row={pass,starting:prev.placements.length,stats,ranked:0,completeChecks:0,rejected:{}},reject=k=>row.rejected[k]=(row.rejected[k]??0)+1,ranked=[];diagnostics.push(row);progress('Checking '+sourceGroups.length+' real mirrored broad panel seat groups…');
  for(const q of sourceGroups){const {o}=q,s=exact.rankAdditions(prev,o.added);if(!guard(s)||rawGain(s)<=0){reject('raw foreground / envelope');continue;}ranked.push({...q,s,gain:rawGain(s)});}
  row.ranked=ranked.length;ranked.sort((a,b)=>b.gain-a.gain||b.o.span-a.o.span||a.o.added.length-b.o.added.length);
  const fine=[];for(const q of ranked.slice(0,96)){const d=depth.rankAdditions(prev,q.o.added),g=gap.rankAdditions(prev,q.o.added);if(!d.eligible||!g.eligible||g.deepRecovered<=0){reject('estimated hull depth or deep occupied opening');continue;}fine.push({...q,d,g});}
  fine.sort((a,b)=>b.g.deepRecovered-a.g.deepRecovered||b.gain-a.gain||b.o.span-a.o.span||a.o.added.length-b.o.added.length);
  const diagonal=[];for(const q of fine.slice(0,48)){const e=estimated.rankAdditions(prev,q.o.added);if(!e.eligible){reject('estimated diagonal envelope');continue;}diagonal.push({...q,e});}
  diagonal.sort((a,b)=>b.e.gain-a.e.gain||b.g.deepRecovered-a.g.deepRecovered||b.gain-a.gain||b.o.span-a.o.span||a.o.added.length-b.o.added.length);
  for(const q of diagonal.slice(0,36)){row.completeChecks++;const n=q.engine.merge(prev,q.o);if(!n||!B.verifyRoundTrip(n.placements).unchanged||!B.audit(n.placements).complete){reject('exact seats / native source');continue;}
   if(!prev.placements.every((p,i)=>same(p,n.placements[i]))||!same(n.mount,start.mount)||!same(n.featureCues,start.featureCues)||!Accuracy.protectExterior(prev,n,Skin)||!Accuracy.protectExterior(start,n,Skin)||!Shape.preservesRegions(Shape.regionalReview(start).regions,Shape.regionalReview(n).regions)||!fascia.compare(n).eligible||!FV.create(prev,prepared,meshes).compare(n).eligible||!glass(n).eligible||!guard(exact.compare(prev,n))||!guard(exact.compare(start,n))||!nominal.compare(prev,n).eligible||!depth.compare(start,n).eligible||!depth.compare(prev,n).eligible||!gap.compare(start,n).eligible){reject('full geometry, protected roles, or raw sources');continue;}
   const cl=clash.screen(prev.placements,n.placements);if(!cl.eligible){reject('native source triangle clash');continue;}
   const e=estimated.compare(prev,n),e0=estimated.compare(start,n);if(!e.eligible||!e0.eligible){reject('full estimated diagonal envelope');continue;}
   const motion=Motion.sweep(n.placements,kinematics,[],25);if(!motion.neutral||motion.minDegrees> -8||motion.maxDegrees<8){reject('nominal steering envelope');continue;}
   current=n;checkpoints.push(n);accepted.push({pass,route:q.route,parts:n.placements.length,added:q.o.added.length,part:q.o.part,contacts:q.o.contacts,pinCount:q.o.pinCount??null,occupiedGain:q.gain,deepRecovered:q.g.deepRecovered,depthGain:q.d.gain,rootMates:q.o.roots.length,sourceClash:cl,estimatedDiagonal:e,motion});break;
  }
  if(current===prev)break;
 }
 const accessTrials=[];for(let i=checkpoints.length-1;i>=0;i--){const n=checkpoints[i],fromOriginal=estimated.compare(original,n);if(!fromOriginal.eligible){accessTrials.push({parts:n.placements.length,complete:false,reason:'Estimated diagonal envelope regressed from pre-steering body',estimatedDiagonal:fromOriginal});continue;}const a=await Access.review({id:'broad-shell-'+parentHash.slice(0,16)+'-'+i,placements:n.placements},progress),complete=a.report.stats.residualParts===0&&a.report.stats.removedParts===n.placements.length&&!!a.chaptersLdr;accessTrials.push({parts:n.placements.length,chapters:a.report.chapters.length,residual:a.report.stats.residualParts,complete});if(!complete)continue;
   const sourceProof=exact.compare(start,n),gapProof=gap.compare(start,n),depthProof=depth.compare(start,n),glassProof=glass(n),role=fascia.compare(n);if(!guard(sourceProof)||rawGain(sourceProof)<=0||!gapProof.eligible||gapProof.deepRecovered<=0||!depthProof.eligible||!glassProof.eligible||!role.eligible||SHA.hash(JSON.stringify(n.placements))!==a.placementHash||parentRaw!==JSON.stringify(start.placements))throw Error('Candidate source, geometry or assembly identity changed.');
   const instructionEvidence=I.build(n,a,prepared,meshes),summary={strategy,parentHash,inputHash,starting:start.placements.length,ending:n.placements.length,accepted:accepted.slice(0,i+1),diagnostics,accessTrials,source:sourceProof,gap:gapProof,depth:depthProof,glass:glassProof,role,chapterCount:a.report.chapters.length,estimatedDiagonal:fromOriginal,estimatedStats:estimated.stats(),...flags};
   const parentSourceViews=V.packViews(prepared.frames,R.createRasters(prepared,meshes,ground).raster(start.placements));return {schema,candidate:n,access:a,instructionEvidence,parentSourceViews,summary,...flags};
 }
 return withheld('No fully replayed broad panel alternative improves all actual source checks.',{accepted,diagnostics,accessTrials});
}
return Object.freeze({schema,run,guard,makeGlassGuard});
});
