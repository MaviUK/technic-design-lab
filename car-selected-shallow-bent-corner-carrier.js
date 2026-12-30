/* Source-only native contour refinement, exact stock seat roots and retained body. No physical or per-design independent CAD certification. */
(function(root,f){const l=typeof module==='object'&&module.exports,api=f(...(l?["connections","cad-bridge","car-nine-view-evaluation","car-exact-source-evaluator","cad-native-raster","cad-graft-source-clash","car-candidate-access","car-wheel-mount","car-fascia-visibility","car-shape-review","car-accuracy","car-exterior-skin","car-hull-surface-depth","car-selected-broad-shell","car-access-sha256","car-direct-instruction-evidence","car-fixed-view-visuals","car-shallow-bent-native-corner-carriers","car-fixed-source-gap-study","car-nominal-support-paths"].map(n=>require('./'+n)):[root.TechnicConnections,root.TechnicCadBridge,root.TechnicNineViewEvaluation,root.TechnicExactSourceEvaluator,root.TechnicCADNativeRaster,root.TechnicGraftSourceClash,root.TechnicCandidateAccess,root.TechnicCarMount,root.TechnicFasciaVisibility,root.TechnicCarShapeReview,root.TechnicCarAccuracy,root.TechnicCarExteriorSkin,root.TechnicHullSurfaceDepth,root.TechnicSelectedBroadShell,root.TechnicAccessSHA256,root.TechnicDirectInstructionEvidence,root.TechnicFixedViewVisuals,root.TechnicShallowBentCornerCarriers,root.TechnicFixedSourceGap,root.TechnicNominalSupportPaths ]));if(l)module.exports=api;else root.TechnicSelectedShallowBentCornerCarrier=api;})(typeof globalThis!=='undefined'?globalThis:this,function(C,B,N,Exact,R,Clash,Access,Mount,FV,Shape,Accuracy,Skin,Depth,Broad,H,I,V,Deck,Gap,Support){ 'use strict';
const schema='technic-selected-shallow-bent-corner-carrier-v1',flags={releaseEligible:false,sourceRunningFitCertified:false,topologyCertified:false,physicalFitCertified:false,heldOutUsedForSelection:false,independentCADAccepted:false,sourceContinuousMotionAccepted:false,transparentGlassVerified:false},
same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),eps=1e-6,normalKey=(p,n)=>p.map(v=>Math.round(v*1e5)).join('/')+'|'+n.join('/'),mirror=p=>[p[0],p[1],p[2]===0?0:-p[2]],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),dirs=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],gated=s=>s?.eligible&&s.guardedViews===4&&s.unscoreableStraightOnViews===0&&s.foreground?.eligible&&s.foreground.guardedViews===4&&s.foreground.unscoreableStraightOnViews===0,gain=s=>s.foreground.views.reduce((n,v)=>n+v.after-v.before,0)/4;
const hash=o=>H.hash(JSON.stringify(o)),four=['front','left','rear','overhead'];
function validIdentity(job,parent){return !!parent?.bodyFirstStudy&&parent.mount?.status==='nominal-mounted'&&Array.isArray(parent.placements)&&!!job?.base?.placements?.length&&!!job.target&&!!job.source&&same(parent.placements.slice(0,job.base.placements.length),job.base.placements);}
function identity(job,p=job.parent??job.incumbent){return {parentHash:hash(p.placements),baseHash:hash(job.base.placements),inputHash:hash({target:job.target,source:job.source})};}
function canAttempt(job,parent=job?.parent??job?.incumbent){try{if(!validIdentity(job,parent)||parent.placements.length>=C.MAX||!parent.researchBentNativeCornerCarrier?.groups?.length||parent.researchShallowBentCornerCarrier||parent.mechanicalResearch?.architecture||parent.researchSteering||['side','front','oppositeEnd','top'].some(k=>job.source[k]?.profile?.outlineEvidence?.method?.startsWith('user-traced')))return false;const p=N.prepare(job.target,job.source);return four.every(id=>p.frames.some((f,i)=>f.pose.id===id&&p.refs[i]?.basis==='uploaded-photo'&&p.registered[i]&&!p.registered[i].clipped&&p.foregroundRegistered?.[i]&&!p.foregroundRegistered[i].clipped&&p.foregroundRegistered[i].mask.some(Boolean)));}catch{return false;}}
async function run(job={},mesh,progress=()=>{}){
 const parent=job.parent??job.incumbent,base=job.base;if(!validIdentity(job,parent))throw Error('Select an exact mounted body with its retained base.');
 const ids=identity(job,parent),withheld=(reason,diagnostics=[])=>({schema,candidate:null,access:null,instructionEvidence:null,summary:{...ids,starting:parent.placements.length,reason,diagnostics,...flags},...flags});
 if(!canAttempt(job,parent))return withheld('Four assigned original foreground views and an unrefined mounted body are required.');
 const p=N.prepare(job.target,job.source),ground=parent.mount.groundPlaneStuds,exact=Exact.create(p,mesh,ground),nominal=N.sourceEvaluator(p),depth=Depth.ranker(p,mesh,ground),gap=Gap.create(p,mesh,ground),roles=FV.create(parent,p,mesh,{protectEstimated:true}),glass=Broad.makeGlassGuard(parent,p,mesh),clash=Clash.create(mesh),accepted=[],diagnostics=[],start=parent;
 if(!C.validateAssembly(parent.placements).ok||!B.audit(parent.placements).complete||!B.verifyRoundTrip(parent.placements).unchanged)throw Error('Original assembly or native mapping is invalid.');let current=parent,finalAccess=null;const baseRoots=base.placements.map(p=>p.id),rootGraph=Support.graph(start.placements,baseRoots);
 for(let pass=0;pass<2;pass++){
  const prior=current,old=C.validateAssembly(prior.placements),portfolio=Deck.proposals(prior,'shallow-bent-corner-'+pass+'-'+prior.placements.length),candidateGroups=portfolio.groups.filter(o=>prior.placements.length+o.added.length<=C.MAX),ranked=[],routes=[...new Set(candidateGroups.map(o=>o.part))],stats={pass,groups:candidateGroups.length,portfolio:portfolio.stats,byStock:Object.fromEntries(routes.map(id=>[id,candidateGroups.filter(o=>o.part===id).length])),ranked:0,rejected:{}};diagnostics.push(stats);const reject=k=>stats.rejected[k]=(stats.rejected[k]??0)+1;
  progress('Checking '+candidateGroups.length+' shallow bent native corner support and stock panel groups (pass '+(pass+1)+' of 2)…');
  for(const o of candidateGroups){
   if(!Mount.screenCladding(prior,o.added).ok){reject('reserved volume');continue;}
   const proxy=nominal.rankAdditions(prior,o.added);if(!proxy.eligible){reject('nominal envelope');continue;}
   const source=exact.rankAdditions(prior,o.added);if(!gated(source)||gain(source)<=0){reject('raw/outline source');continue;}
   const d=depth.rankAdditions(prior,o.added),gaps=gap.rankAdditions(prior,o.added);if(!d.eligible||!gaps.eligible||gaps.deepRecovered<=0){reject('estimated depth or deep occupied gap');continue;}ranked.push({o,source,d,proxy,g:gain(source),gaps});
  }
  const regionGain=q=>Math.max(...q.gaps.rows.map(r=>r.before.largest-r.after.largest));ranked.sort((a,b)=>regionGain(b)-regionGain(a)||b.gaps.deepRecovered-a.gaps.deepRecovered||b.g-a.g||b.d.gain-a.d.gain||a.o.added.length-b.o.added.length);stats.ranked=ranked.length;stats.rankedByStock=Object.fromEntries(routes.map(id=>[id,ranked.filter(o=>o.o.part===id).length]));
  const counts=new Map(),full=ranked.filter(q=>{const n=counts.get(q.o.part)??0;counts.set(q.o.part,n+1);return n<20;});
  for(const {o} of full){
   const rows=prior.placements.concat(o.added),v=C.validateAssembly(rows),mates=new Set(v.mates.map(m=>JSON.stringify(m)));
   if(!v.ok||v.components.length!==1||!old.mates.every(m=>mates.has(JSON.stringify(m)))||rows.length>C.MAX||!B.audit(rows).complete||!B.verifyRoundTrip(rows).unchanged){reject('nominal/native assembly');continue;}
   const c=Deck.merge(prior,o,pass);if(!c){reject('exact curved panel and carrier roots');continue;}
   const s=exact.compare(prior,c),combined=exact.compare(start,c),gaps=gap.compare(start,c);
   if(!gated(s)||gain(s)<=0||!gated(combined)){reject('full raw/outline source');continue;}
   if(!nominal.compare(prior,c).eligible||!nominal.compare(start,c).eligible){reject('full nominal envelope');continue;}
   if(!depth.compare(start,c).eligible||!gaps.eligible||gaps.deepRecovered<=0){reject('full estimated depth or deep occupied gap');continue;}
   if(!Accuracy.protectExterior(start,c,Skin)){reject('exterior protection');continue;}
   if(!Shape.preservesRegions(Shape.regionalReview(start).regions,Shape.regionalReview(c).regions)){reject('regional shape');continue;}
   if(!roles.compare(c).eligible||!glass(c).eligible){reject('protected glass/roles');continue;}
   const sourceClash=clash.screen(prior.placements,c.placements);if(!sourceClash.eligible||!clash.screen(start.placements,c.placements).eligible){reject('positive nonmating source');continue;}
   const support=Support.compare(rootGraph,Support.graph(rows,baseRoots,rootGraph.targets));if(!support.nonRegression){reject('retained support');continue;}
   const a=await Access.review({id:'native-shallow-bent-'+pass+'-'+hash(rows).slice(0,12),placements:rows},progress);if(a.report.status!==Access.complete||a.report.stats.residualParts!==0||a.report.stats.removedParts!==rows.length||a.placementHash!==hash(rows)||!same(a.placements,rows)||!same(B.parseLdr(a.chaptersLdr).inventory,a.report.nativeInventory)){reject('provisional extraction');continue;}
   accepted.push({pass,parts:rows.length,part:o.part,added:o.added,roots:o.roots,layer:o.layer,originalHosts:o.originalHosts,rootIds:o.rootIds,mirrored:o.mirrored,skins:o.skins,deepRecovered:gaps.deepRecovered,source:s,sourceClash});current=c;finalAccess=a;break;
  }
  if(current===prior)break;
 }
 if(current===start)return withheld('No source-qualified independently rooted shallow bent native panel group.',diagnostics);
 progress('Replaying retained connections and provisional build sequence…');
 const roots=base.placements.map(p=>p.id),oldGraph=Support.graph(start.placements,roots),support=Support.compare(oldGraph,Support.graph(current.placements,roots,oldGraph.targets));if(!support.nonRegression)return withheld('Original nominal target connectivity regressed.',diagnostics);
 const whole=clash.screen(start.placements,current.placements),a=finalAccess;const summary={...ids,starting:start.placements.length,ending:current.placements.length,diagnostics,accepted,whole,support,access:{status:a.report.status,residual:a.report.stats.residualParts,chapters:a.report.chapters.length},source:exact.compare(start,current),gap:gap.compare(start,current),chapterCount:a.report.chapters.length,...flags};
 if(!whole.eligible||a.report.status!==Access.complete||a.report.stats.residualParts!==0||a.report.stats.removedParts!==current.placements.length||!a.chaptersLdr||!same(B.parseLdr(a.chaptersLdr).inventory,a.report.nativeInventory)||a.placementHash!==H.hash(JSON.stringify(current.placements)))return withheld('Whole native source or provisional extraction gate failed.',diagnostics);
 const instructionEvidence=I.build(current,a,p,mesh),parentSourceViews=V.packViews(p.frames,R.createRasters(p,mesh,ground).raster(start.placements));
 return {schema,candidate:current,access:a,summary,instructionEvidence,parentSourceViews,...flags};
}

return Object.freeze({schema,flags,identity,validIdentity,canAttempt,run,gated,gain});
});
