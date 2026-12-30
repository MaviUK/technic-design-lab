/* Bounded source-only repair of the largest original enclosed foreground gap.
 * Accepted geometry comes from the same real stock routes as the independent
 * research gate. Hidden reference views never select candidates. */
(function(root,f){const local=typeof module==='object'&&module.exports,api=f(...(local?["connections","cad-bridge","car-nine-view-evaluation","cad-native-raster","car-exact-source-evaluator","car-fixed-source-gap-study","car-observed-gap-components","car-hull-surface-depth","car-fascia-visibility","car-selected-broad-shell","cad-graft-source-clash","car-wheel-mount","car-accuracy","car-shape-review","car-exterior-skin","car-nominal-support-paths","car-candidate-access","car-access-sha256","car-direct-instruction-evidence","car-direct-broad-shell","car-two-rail-shell","car-three-hole-native-portfolio","car-expanded-native-portfolio","car-bent-native-corner-carriers","car-shallow-bent-native-corner-carriers","car-fixed-view-visuals"].map(n=>require('./'+n)):[root.TechnicConnections,root.TechnicCadBridge,root.TechnicNineViewEvaluation,root.TechnicCADNativeRaster,root.TechnicExactSourceEvaluator,root.TechnicFixedSourceGap,root.TechnicObservedGapComponents,root.TechnicHullSurfaceDepth,root.TechnicFasciaVisibility,root.TechnicSelectedBroadShell,root.TechnicGraftSourceClash,root.TechnicCarMount,root.TechnicCarAccuracy,root.TechnicCarShapeReview,root.TechnicCarExteriorSkin,root.TechnicNominalSupportPaths,root.TechnicCandidateAccess,root.TechnicAccessSHA256,root.TechnicDirectInstructionEvidence,root.TechnicDirectBroadShell,root.TechnicTwoRailShell,root.TechnicThreeHoleNativePortfolio,root.TechnicExpandedNativePortfolio,root.TechnicBentNativeCornerCarriers,root.TechnicShallowBentCornerCarriers,root.TechnicFixedViewVisuals]));if(local)module.exports=api;else root.TechnicSelectedObservedGap=api;})(typeof globalThis!=='undefined'?globalThis:this,function(C,B,N,R,Exact,G,Component,Depth,FV,Broad,Clash,Mount,Accuracy,Shape,Skin,Support,Access,H,I,Direct,Rail,Three,Expanded,Bent,Shallow,V){'use strict';
const schema='technic-selected-largest-observed-gap-v1';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),hash=x=>H.hash(JSON.stringify(x)),flags={releaseEligible:false,sourceRunningFitCertified:false,topologyCertified:false,physicalFitCertified:false,heldOutUsedForSelection:false,independentCADAccepted:false,sourceContinuousMotionAccepted:false,transparentGlassVerified:false};
const gated=s=>s?.eligible&&s.guardedViews===4&&s.unscoreableStraightOnViews===0&&s.foreground?.eligible&&s.foreground.guardedViews===4&&s.foreground.unscoreableStraightOnViews===0,gain=s=>s.foreground.views.reduce((n,r)=>n+r.after-r.before,0)/4;
const routes=[['direct',Direct,{limit:240}],['rail',Rail,{limit:240,pairLimit:240}],['three',Three,{limit:300,carrierLimit:300}],['expanded',Expanded,{limit:300,carrierLimit:300}],['bent',Bent,{primaryLimit:400,bridgeLimit:600,groupLimit:200}],['shallow',Shallow,{primaryLimit:500,groupLimit:200}]];
function complete(a,rows){return a?.report.status===Access.complete&&a.report.stats.residualParts===0&&a.report.stats.removedParts===rows.length&&new Set(a.report.chapters.flat()).size===rows.length&&a.placementHash===hash(rows)&&same(a.placements,rows)&&!!a.chaptersLdr&&same(B.parseLdr(a.chaptersLdr).inventory,a.report.nativeInventory);}
const ready=()=>routes.every(([,engine])=>typeof engine?.proposals==='function'&&typeof engine?.merge==='function');
function identity(job,p){return {sourceHash:hash({target:job.target,source:job.source}),parentHash:hash(p.placements)};}
function canAttempt(job,p=job?.prior?.candidate){try{return ready()&&!!p&&same(job.parent,p)&&same(job.prior?.candidate,p)&&!!p.researchShallowBentCornerCarrier?.groups?.length&&!p.researchLargestObservedGap&&!p.researchSteering&&!p.mechanicalResearch?.architecture&&p.placements.length<C.MAX&&Accuracy.preservesSeed(job.base,p)&&job.prior?.physicalFitCertified===false&&job.prior?.independentCADAccepted===false&&!!job.prior.access?.chaptersLdr&&job.prior.access.placementHash===hash(p.placements)&&['side','front','oppositeEnd','top'].every(k=>job.source[k]?.basis==='uploaded-photo'&&job.source[k].profile?.foregroundRuns&&!job.source[k].profile?.outlineEvidence);}catch{return false;}}
function ensure(x,m){if(!x)throw Error('Observed native gap withheld: '+m);}
async function search(job,mesh,progress,firstSkip){
 const parent=job?.prior,start=parent?.candidate;
 ensure(canAttempt(job,start)&&complete(parent.access,start.placements),'Select a checked retained shallow body with four actual source views and a complete provisional sequence.');
 const ids=identity(job,start),withheld=(reason,diagnostics=[])=>({schema,candidate:null,access:null,instructionEvidence:null,summary:{...ids,starting:start.placements.length,reason,diagnostics,...flags},...flags});
 progress('Locating the largest enclosed missing area on the four original uploaded masks…');
 const prep=N.prepare(job.target,job.source),ground=start.mount.groundPlaneStuds,specs=prep.frames.flatMap((f,i)=>!f.pose.oblique&&prep.refs[i]?.basis==='uploaded-photo'&&prep.foregroundRegistered[i]&&!prep.foregroundRegistered[i].clipped?[{id:f.pose.id,frame:f,mask:prep.foregroundRegistered[i].mask}]:[]);
 ensure(specs.length===4,'Exactly four scoreable uploaded masks required.');const raster=R.createRasters({frames:specs.map(q=>q.frame)},mesh,ground),initial=raster.raster(start.placements);ensure(initial.every(q=>!q.clipped),'Initial fixed native geometry clipped.');
 const components=specs.map((q,i)=>({id:q.id,groups:Component.components(q.mask,initial[i].mask,N.WIDTH,N.HEIGHT)})),target=Component.priority(components);
 if(!target||target.size<16)return withheld('No original enclosed gap to target.');const focus=specs.findIndex(q=>q.id===target.id),required=Math.max(48,Math.ceil(target.size*.04)),native=R.createRasters({frames:[specs[focus].frame]},mesh,ground);
 const exact=Exact.create(prep,mesh,ground),gap=G.create(prep,mesh,ground),nominal=N.sourceEvaluator(prep),depth=Depth.ranker(prep,mesh,ground),roles=FV.create(start,prep,mesh,{protectEstimated:true}),glass=Broad.makeGlassGuard(start,prep,mesh),clash=Clash.create(mesh),roots=job.base.placements.map(q=>q.id),graph=Support.graph(start.placements,roots),regions=Shape.regionalReview(start).regions;
 const compact=q=>({size:q.size,internal:q.internal,referenceFraction:q.referenceFraction,bounds:q.bounds,pixelHash:hash(q.pixels)}),report={schema:'technic-largest-observed-native-gap-research-v1',sourceHash:hash({target:job.target,source:job.source}),parentHash:hash(start.placements),starting:start.placements.length,components:components.map(x=>({id:x.id,total:x.groups.length,largest:x.groups.slice(0,6).map(compact)})),target:{id:target.id,...compact(target),required},budget:Math.min(C.MAX,start.placements.length+96),diagnostics:[],accepted:[],accessTrials:[],...flags};
 const save=()=>{},targetComponent={id:target.id,pixels:target.pixels,frame:specs[focus].frame,sourceHash:report.sourceHash,parentHash:report.parentHash};
 progress('Targeting '+target.size+' original enclosed '+target.id+' foreground samples; all four views remain protected.');
 let current=start;const models=[start];
 for(let pass=0;pass<4;pass++){
  const prior=current,before=native.raster(prior.placements)[0],old=C.validateAssembly(prior.placements),ranked=[],stat={pass,byRoute:{},ranked:0,rejected:{},firstEligibleSkipped:0},reject=k=>stat.rejected[k]=(stat.rejected[k]??0)+1;report.diagnostics.push(stat);
  for(const [name,engine,options] of routes){
   const p=engine.proposals(prior,'target-body-gap-'+pass+'-'+name,options);stat.byRoute[name]={groups:p.groups.length,targeting:0,ranked:0,bestTarget:0};
   for(const o of p.groups){
    if(!o.added.length||prior.placements.length+o.added.length>report.budget||!Mount.screenCladding(prior,o.added).ok){reject('parts or reserved motion');continue;}
    if(!nominal.rankAdditions(prior,o.added).eligible){reject('nominal envelope');continue;}
    const a=native.raster(o.added)[0],n=Component.newlyCovered(target,before.mask,a.mask);
    if(a.clipped||n<4){reject('no meaningful target coverage');continue;}stat.byRoute[name].targeting++;stat.byRoute[name].bestTarget=Math.max(stat.byRoute[name].bestTarget,n);
    const s=exact.rankAdditions(prior,o.added),d=gap.rankAdditions(prior,o.added),estimated=depth.rankAdditions(prior,o.added);
    if(!gated(s)||gain(s)<=0||!d.eligible||d.deepRecovered<=0||!estimated.eligible){reject('all assigned source, gap or estimated depth');continue;}
    ranked.push({name,engine,o,n,deep:d.deepRecovered,score:gain(s)});stat.byRoute[name].ranked++;
   }
  }
  ranked.sort((a,b)=>b.n-a.n||b.deep-a.deep||b.score-a.score||a.o.added.length-b.o.added.length||a.name.localeCompare(b.name));stat.ranked=ranked.length;progress('Pass '+(pass+1)+': '+ranked.length+' source-qualified native groups; checking exact connections.');save();
  const counts=new Map(),trials=ranked.filter(a=>{const k=a.name+':'+a.o.part,n=counts.get(k)??0;counts.set(k,n+1);return n<16;}).slice(0,100);
  for(const x of trials){
   const c=x.engine.merge(prior,x.o,pass);if(!c){reject('exact real stock roots');continue;}
   const rows=c.placements,v=C.validateAssembly(rows),mates=new Set(v.mates.map(JSON.stringify));
   if(!same(rows.slice(0,prior.placements.length),prior.placements)||!v.ok||v.components.length!==1||!old.mates.every(m=>mates.has(JSON.stringify(m)))||!B.audit(rows).complete||!B.verifyRoundTrip(rows).unchanged){reject('retained exact native assembly');continue;}
   const a=native.raster(rows)[0],increment=Component.remaining(target,before.mask)-Component.remaining(target,a.mask),src=exact.compare(prior,c),total=exact.compare(start,c),dg=gap.compare(start,c);
   if(a.clipped||increment!==x.n||increment<4||!gated(src)||gain(src)<=0||!gated(total)||!dg.eligible||dg.deepRecovered<=0||!nominal.compare(prior,c).eligible||!nominal.compare(start,c).eligible||!depth.compare(start,c).eligible){reject('exact full original source or depth');continue;}
   if(!Accuracy.protectExterior(start,c,Skin)||!Shape.preservesRegions(regions,Shape.regionalReview(c).regions)||!roles.compare(c).eligible||!glass(c).eligible){reject('retained original roles, glazing or region');continue;}
   const support=Support.compare(graph,Support.graph(rows,roots,graph.targets)),surface=clash.screen(prior.placements,rows);if(!support.nonRegression||!surface.eligible){reject('retained support or nonmating source');continue;}
   if(pass===0&&stat.firstEligibleSkipped<firstSkip){stat.firstEligibleSkipped++;continue;}
   report.accepted.push({pass,route:x.name,part:x.o.part,added:x.o.added,starting:prior.placements.length,ending:rows.length,targetRecovered:increment,remaining:Component.remaining(target,a.mask),source:src});current=c;models.push(c);save();break;
  }
  if(current===prior)break;
 }
 let result=null;
 for(let i=models.length-1;i>=1;i--){
  const c=models[i],rows=c.placements,coverage=target.size-Component.remaining(target,native.raster(rows)[0].mask),g=gap.compare(start,c),focusMetrics=g.rows.find(q=>q.id===target.id),whole=clash.screen(start.placements,rows),support=Support.compare(graph,Support.graph(rows,roots,graph.targets));
  if(coverage<required||!focusMetrics||focusMetrics.after.largestInternal>=focusMetrics.before.largestInternal||!whole.eligible||!support.nonRegression)continue;
  const access=await Access.review({id:'largest-observed-gap-'+hash(rows).slice(0,16),placements:rows},progress);
  report.accessTrials.push({prefix:i,parts:rows.length,status:access.report.status,residual:access.report.stats.residualParts,targetRecovered:coverage});save();
  if(!complete(access,rows))continue;
  const selected=report.accepted.slice(0,i),candidate={...c,researchLargestObservedGap:{target:report.target,recovered:coverage,groups:selected,parentHash:report.parentHash,...flags},...flags};
  const all=R.createRasters(prep,mesh,ground),parentSourceViews=V.packViews(prep.frames,all.raster(start.placements)),groupSourceViews=models.slice(1,i+1).map(q=>V.packViews(prep.frames,all.raster(q.placements)));
  result={schema,candidate,access,instructionEvidence:I.build(candidate,access,prep,mesh),parentSourceViews,groupSourceViews,wholeSourceClash:whole,targetComponent,summary:{...ids,starting:start.placements.length,ending:rows.length,target:report.target,targetRecovered:coverage,accepted:selected,source:exact.compare(start,c),gap:g,support,surfaces:whole.stats,chapterCount:access.report.chapters.length,placementHash:access.placementHash,...flags},...flags};break;
 }
 report.selected=result?.summary??null;
 if(!result)return withheld('No bounded source-only repair passed every target, retained geometry and conditional sequence gate.',report.diagnostics.concat([{terminal:{target:report.target,accepted:report.accepted.map(x=>({pass:x.pass,route:x.route,starting:x.starting,ending:x.ending,targetRecovered:x.targetRecovered,remaining:x.remaining})),accessTrials:report.accessTrials,firstSkip}}]));
 result.report=report;return result;
}
// First retain the existing greedy policy. If it is withheld after at least
// one fully valid placement group, try at most three other fully checked
// first groups without changing any target, reserve, source or access gate.
// No hidden reference inputs participate in this bounded branch search.
async function run(job,mesh,progress=()=>{}){
 const first=await search(job,mesh,progress,0);if(first.candidate)return first;
 const stats=first.summary.diagnostics??[],terminal=stats.at(-1)?.terminal,max=Math.min(3,Math.max(0,(stats[0]?.ranked??0)-1));
 if(!terminal?.accepted?.length||!max)return first;
 const attempts=[terminal];
 for(let skip=1;skip<=max;skip++){
  progress('Original gap path withheld; checking exact alternate first group '+skip+' of '+max+'…');
  const next=await search(job,mesh,progress,skip);
  if(next.candidate){next.report.searchPath={firstGroupSkip:skip,priorWithheldAttempts:attempts};return next;}
  const t=next.summary.diagnostics?.at(-1)?.terminal;if(t)attempts.push(t);
  if(!t?.accepted?.length)break;
 }
 return {...first,summary:{...first.summary,diagnostics:stats.concat([{alternateFirstGroups:{attempts,allWithheld:true}}])}};
}
return Object.freeze({schema,flags,ready,identity,canAttempt,gated,gain,run});
});