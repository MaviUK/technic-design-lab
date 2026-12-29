/* Source-only native contour refinement, exact stock seat roots and retained body. No physical or per-design independent CAD certification. */
(function(root,f){const l=typeof module==='object'&&module.exports,api=f(...(l?["connections","cad-bridge","car-nine-view-evaluation","car-exact-source-evaluator","cad-native-raster","cad-graft-source-clash","car-candidate-access","car-wheel-mount","car-fascia-visibility","car-shape-review","car-accuracy","car-exterior-skin","car-hull-surface-depth","car-selected-broad-shell","car-access-sha256","car-direct-instruction-evidence","car-fixed-view-visuals","car-nominal-support-paths","car-fixed-source-gap-study"].map(n=>require('./'+n)):[root.TechnicConnections,root.TechnicCadBridge,root.TechnicNineViewEvaluation,root.TechnicExactSourceEvaluator,root.TechnicCADNativeRaster,root.TechnicGraftSourceClash,root.TechnicCandidateAccess,root.TechnicCarMount,root.TechnicFasciaVisibility,root.TechnicCarShapeReview,root.TechnicCarAccuracy,root.TechnicCarExteriorSkin,root.TechnicHullSurfaceDepth,root.TechnicSelectedBroadShell,root.TechnicAccessSHA256,root.TechnicDirectInstructionEvidence,root.TechnicFixedViewVisuals,root.TechnicNominalSupportPaths,root.TechnicFixedSourceGap ]));if(l)module.exports=api;else root.TechnicSelectedSupportLoops=api;})(typeof globalThis!=='undefined'?globalThis:this,function(C,B,N,Exact,R,Clash,Access,Mount,FV,Shape,Accuracy,Skin,Depth,Broad,H,I,V,Support,Gap){ 'use strict';
const schema='technic-selected-support-loops-v1',flags={sourceRunningFitCertified:false,topologyCertified:false,physicalFitCertified:false,heldOutUsedForSelection:false,independentCADAccepted:false,sourceContinuousMotionAccepted:false,transparentGlassVerified:false},
same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),eps=1e-6,normalKey=(p,n)=>p.map(v=>Math.round(v*1e5)).join('/')+'|'+n.join('/'),mirror=p=>[p[0],p[1],p[2]===0?0:-p[2]],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),dirs=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],gated=s=>s?.eligible&&s.guardedViews===4&&s.unscoreableStraightOnViews===0&&s.foreground?.eligible&&s.foreground.guardedViews===4&&s.foreground.unscoreableStraightOnViews===0,gain=s=>s.foreground.views.reduce((n,v)=>n+v.after-v.before,0)/4;
const hash=o=>H.hash(JSON.stringify(o)),four=['front','left','rear','overhead'];
function validIdentity(job,parent){return !!parent?.bodyFirstStudy&&parent.mount?.status==='nominal-mounted'&&Array.isArray(parent.placements)&&!!job?.base?.placements?.length&&!!job.target&&!!job.source&&same(parent.placements.slice(0,job.base.placements.length),job.base.placements);}
function identity(job,p=job.parent??job.incumbent){return {parentHash:hash(p.placements),baseHash:hash(job.base.placements),inputHash:hash({target:job.target,source:job.source})};}
function canAttempt(job,parent=job?.parent??job?.incumbent){try{if(!validIdentity(job,parent)||parent.placements.length>=C.MAX||parent.researchSupportLoops||['side','front','oppositeEnd','top'].some(k=>job.source[k]?.profile?.outlineEvidence?.method?.startsWith('user-traced')))return false;const p=N.prepare(job.target,job.source);return four.every(id=>p.frames.some((f,i)=>f.pose.id===id&&p.refs[i]?.basis==='uploaded-photo'&&p.registered[i]&&!p.registered[i].clipped&&p.foregroundRegistered?.[i]&&!p.foregroundRegistered[i].clipped&&p.foregroundRegistered[i].mask.some(Boolean)));}catch{return false;}}
const Reservation=require('./car-steered-body-reservation-research');
async function run(job={},mesh,progress=()=>{}){
 const start=job.parent??job.incumbent;if(!validIdentity(job,start))throw Error('Select an exactly retained mounted body.');
 const ids=identity(job,start),withheld=(reason,diagnostics=[])=>({schema,candidate:null,access:null,instructionEvidence:null,summary:{...ids,starting:start.placements.length,reason,diagnostics,...flags},...flags});
 if(!canAttempt(job,start))return withheld('Four actual assigned foreground views and a selected unrefined parent are required.');
 const roots=job.base.placements.map(p=>p.id),base=Support.graph(start.placements,roots),prep=N.prepare(job.target,job.source),ground=start.mount.groundPlaneStuds,exact=Exact.create(prep,mesh,ground),nominal=N.sourceEvaluator(prep),gap=Gap.create(prep,mesh,ground),depth=Depth.ranker(prep,mesh,ground),roles=FV.create(start,prep,mesh),glass=Broad.makeGlassGuard(start,prep,mesh),clash=Clash.create(mesh),diagnostics=[],accepted=[];
 const reserve=Reservation.create(start);let parent=start,g=base;
 if(!C.validateAssembly(start.placements).ok||!B.audit(start.placements).complete||!B.verifyRoundTrip(start.placements).unchanged)throw Error('Original assembly or native mapping is invalid.');
 for(let pass=0;pass<2;pass++){
   const proposals=Support.proposals(parent,g,'support-loop-'+parent.placements.length+'-'+pass,{limit:180}),d={pass,...proposals.stats,rejected:{},ranked:0,full:0},reject=k=>d.rejected[k]=(d.rejected[k]??0)+1;diagnostics.push(d);
   progress('Checking '+proposals.groups.length+' real alternate support paths (pass '+(pass+1)+' of 2)…');
   const ranked=[];for(const o of proposals.groups){
     if(!reserve.group(o)){reject('continuous steering reservation');continue;}
     if(parent.placements.length+o.added.length>C.MAX){reject('part capacity');continue;}
     if(!Mount.screenCladding(parent,o.added).ok){reject('static wheel reserve');continue;}
     if(!nominal.rankAdditions(parent,o.added).eligible||!gated(exact.rankAdditions(parent,o.added))){reject('raw source or nominal envelope regression');continue;}
     if(!depth.rankAdditions(parent,o.added).eligible||!gap.rankAdditions(parent,o.added).eligible){reject('estimated depth or occupied gap regression');continue;}
     ranked.push(o);
   }
   ranked.sort((a,b)=>b.risk.part-a.risk.part||b.risk.count-a.risk.count||a.added.length-b.added.length||a.n-b.n||a.added[0].id.localeCompare(b.added[0].id));d.ranked=ranked.length;
   let next=null;for(const o of ranked.slice(0,60)){d.full++;
     const c=Support.merge(parent,g,o);if(!c){reject('exact nominal seats or old mates');continue;}
     const q=Support.graph(c.placements,roots,base.targets),gain=Support.compare(g,q);if(!gain.eligible){reject('exact root path improvement');continue;}
     if(!gated(exact.compare(parent,c))||!gated(exact.compare(start,c))||!nominal.compare(parent,c).eligible||!nominal.compare(start,c).eligible||!depth.compare(parent,c).eligible||!depth.compare(start,c).eligible||!gap.compare(start,c).eligible){reject('full source/depth regression');continue;}
     if(!Accuracy.protectExterior(start,c,Skin)||!Shape.preservesRegions(Shape.regionalReview(start).regions,Shape.regionalReview(c).regions)||!roles.compare(c).eligible||!glass(c).eligible){reject('protected regional shape or visible features');continue;}
     if(!reserve.full(c)){reject('full moving-group geometry or retained mate');continue;}
     const sourceClash=clash.screen(parent.placements,c.placements);if(!sourceClash.eligible){reject('new native source triangle collision');continue;}
     next={c,q,gain,o,sourceClash};break;
   }
   if(!next)break;
   accepted.push({pass,added:next.o.added,roots:next.o.roots,hosts:next.o.hosts,braces:next.o.braces,gain:next.gain.gain,sourceClash:next.sourceClash});parent=next.c;g=next.q;
 }
 const topology=Support.compare(base,g);
 if(parent===start||!topology.eligible)return withheld('No alternate nominal support path preserves the four uploaded views.',diagnostics);
 progress('Replaying every retained connection and the provisional build sequence…');
 const whole=clash.screen(Reservation.sourceBaseline(job,start),parent.placements),access=await Access.review({id:'support-loop-'+ids.parentHash.slice(0,16),placements:parent.placements},progress),source=exact.compare(start,parent),gapProof=gap.compare(start,parent),depthProof=depth.compare(start,parent),sequence=access.report.stats.residualParts===0&&access.report.stats.removedParts===parent.placements.length&&!!access.chaptersLdr&&same(B.parseLdr(access.chaptersLdr).inventory,access.report.nativeInventory)&&access.placementHash===H.hash(JSON.stringify(parent.placements));
 if(!whole.eligible||!sequence||!gated(source)||!gapProof.eligible||!depthProof.eligible)return withheld('Whole native geometry or complete provisional extraction gate failed.',diagnostics);
 const summary={...ids,starting:start.placements.length,ending:parent.placements.length,diagnostics,accepted,topology,whole,source,gap:gapProof,depth:depthProof,access:{status:access.report.status,residual:access.report.stats.residualParts,chapters:access.report.chapters.length},chapterCount:access.report.chapters.length,...flags},instructionEvidence=I.build(parent,access,prep,mesh),parentSourceViews=V.packViews(prep.frames,R.createRasters(prep,mesh,ground).raster(start.placements));
 return {schema,candidate:parent,access,summary,instructionEvidence,parentSourceViews,...flags};
}
return Object.freeze({schema,flags,identity,validIdentity,canAttempt,run,gated,gain});
});
