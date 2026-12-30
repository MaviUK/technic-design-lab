/* Independent replay of the original largest-enclosed-gap experiment.
 * The verifier consumes exact frozen uploaded source and native triangles;
 * no hidden-camera evidence is used to select or modify the result.
 * A successful replay is not physical fit, motion or assembly certification. */
(function(root,f){const local=typeof module==='object'&&module.exports,api=f(...(local?[
'connections','cad-bridge','car-nine-view-evaluation','cad-native-raster','car-exact-source-evaluator','car-fixed-source-gap-study','car-observed-gap-components','car-hull-surface-depth','car-fascia-visibility','car-selected-broad-shell','cad-graft-source-clash','car-wheel-mount','car-accuracy','car-shape-review','car-exterior-skin','car-nominal-support-paths','car-access-sha256','car-direct-instruction-evidence','car-direct-broad-shell','car-two-rail-shell','car-three-hole-native-portfolio','car-expanded-native-portfolio','car-bent-native-corner-carriers','car-shallow-bent-native-corner-carriers'].map(n=>require('./'+n)):[
root.TechnicConnections,root.TechnicCadBridge,root.TechnicNineViewEvaluation,root.TechnicCADNativeRaster,root.TechnicExactSourceEvaluator,root.TechnicFixedSourceGap,root.TechnicObservedGapComponents,root.TechnicHullSurfaceDepth,root.TechnicFasciaVisibility,root.TechnicSelectedBroadShell,root.TechnicGraftSourceClash,root.TechnicCarMount,root.TechnicCarAccuracy,root.TechnicCarShapeReview,root.TechnicCarExteriorSkin,root.TechnicNominalSupportPaths,root.TechnicAccessSHA256,root.TechnicDirectInstructionEvidence,root.TechnicDirectBroadShell,root.TechnicTwoRailShell,root.TechnicThreeHoleNativePortfolio,root.TechnicExpandedNativePortfolio,root.TechnicBentNativeCornerCarriers,root.TechnicShallowBentCornerCarriers]));if(local)module.exports=api;else root.TechnicObservedGapReplay=api;})(typeof globalThis!=='undefined'?globalThis:this,function(C,B,N,R,Exact,Gap,G,Depth,FV,Broad,Clash,Mount,Accuracy,Shape,Skin,Support,H,I,Direct,Rail,Three,Expanded,Bent,Shallow){'use strict';
const schema='technic-largest-observed-native-gap-research-v1',same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),hash=x=>H.hash(JSON.stringify(x)),flags={releaseEligible:false,sourceRunningFitCertified:false,topologyCertified:false,physicalFitCertified:false,heldOutUsedForSelection:false,independentCADAccepted:false,sourceContinuousMotionAccepted:false,transparentGlassVerified:false};
const route=new Map([['direct',[Direct,{limit:240}]],['rail',[Rail,{limit:240,pairLimit:240}]],['three',[Three,{limit:300,carrierLimit:300}]],['expanded',[Expanded,{limit:300,carrierLimit:300}]],['bent',[Bent,{primaryLimit:400,bridgeLimit:600,groupLimit:200}]],['shallow',[Shallow,{primaryLimit:500,groupLimit:200}]]]);
const scope=q=>q&&Object.entries(flags).every(([k,v])=>q[k]===v);
const gated=s=>s?.eligible&&s.guardedViews===4&&s.unscoreableStraightOnViews===0&&s.foreground?.eligible&&s.foreground.guardedViews===4&&s.foreground.unscoreableStraightOnViews===0;
const gain=s=>s.foreground.views.reduce((n,r)=>n+r.after-r.before,0)/4;
function need(x,m){if(!x)throw Error('Observed gap withheld: '+m);}
function chapters(a,rows){
 const h=hash(rows),q=a?.report;need(a?.schema==='technic-local-candidate-access-v1'&&a.physicalFitCertified===false&&a.independentCADAccepted===false&&a.placementHash===h&&q?.designHash===h&&q.status==='conditional-nominal-rigid-sequence-found'&&q.partCount===rows.length&&q.stats.residualParts===0&&q.stats.removedParts===rows.length&&same(a.placements,rows)&&typeof a.chaptersLdr==='string','exact complete provisional sequence missing');
 const c=q.chapters,flat=c.flat(),parsed=B.parseLdr(a.chaptersLdr),by=new Map(B.exportModel(rows).records.map(z=>[z.id,z]));
 need(c.every(z=>Array.isArray(z)&&z.length>=1&&z.length<=24)&&flat.length===rows.length&&new Set(flat).size===rows.length&&flat.every(id=>by.has(id))&&parsed.steps===c.length&&same(parsed.inventory,q.nativeInventory)&&same(parsed.records.map(z=>z.id),flat)&&parsed.records.every(z=>{const t=by.get(z.id);return t&&z.modelId===t.modelId&&z.colour===t.colour&&same(z.position,t.position)&&same(z.matrix,t.matrix);}), 'chapter stock, order or exact native transform differs');
}
function bindings(job,parent,result,report,component){
 const p=parent?.candidate,q=result?.candidate,s=result?.summary,m=q?.researchLargestObservedGap;
 need(p&&q&&s&&m&&scope(result)&&scope(q)&&scope(s)&&scope(m)&&scope(report)&&report.schema===schema,'candidate or research scope missing');
 const sourceHash=hash({target:job.target,source:job.source}),parentHash=hash(p.placements);
 need(report.sourceHash===sourceHash&&report.parentHash===parentHash&&component.sourceHash===sourceHash&&component.parentHash===parentHash&&m.parentHash===parentHash,'source or retained parent changed');
 need(report.starting===p.placements.length&&s.starting===p.placements.length&&s.ending===q.placements.length&&s.ending>s.starting&&s.ending<=Math.min(C.MAX,s.starting+96)&&report.budget===Math.min(C.MAX,s.starting+96)&&Accuracy.preservesSeed(job.base,p)&&same(q.placements.slice(0,s.starting),p.placements),'original retained placement prefix or budget changed');
 need(['side','front','oppositeEnd','top'].every(k=>job.source[k]?.basis==='uploaded-photo'&&job.source[k].profile?.foregroundRuns),'four original observed masks required');
 need(same(s,report.selected)&&same(s.target,m.target)&&same(s.target,report.target)&&same(s.accepted,m.groups)&&same(s.accepted,report.accepted.slice(0,s.accepted.length))&&s.targetRecovered===m.recovered,'summary or selected bounded prefix changed');
 need(s.target.id===component.id&&s.target.internal===true&&s.target.size===component.pixels.length&&s.target.size>=16&&s.target.pixelHash===hash(component.pixels)&&s.target.required===Math.max(48,Math.ceil(s.target.size*.04)),'frozen component identity or required recovery changed');
 let offset=s.starting,recovered=0;need(s.accepted.length>=1&&s.accepted.length<=4,'bounded route sequence missing');
 for(const [i,a] of s.accepted.entries()){
  need(a.pass===i&&route.has(a.route)&&typeof a.part==='string'&&Array.isArray(a.added)&&a.added.length>0&&a.starting===offset&&a.ending===offset+a.added.length&&same(a.added,q.placements.slice(offset,a.ending))&&Number.isInteger(a.targetRecovered)&&a.targetRecovered>=4&&gated(a.source)&&gain(a.source)>0,'exact selected route placement or per-group evidence differs');
  offset=a.ending;recovered+=a.targetRecovered;need(a.remaining===s.target.size-recovered,'recovered target pixels counted twice or omitted');
 }
 need(offset===s.ending&&recovered===s.targetRecovered&&recovered>=s.target.required&&gated(s.source)&&gain(s.source)>0,'final fixed-target recovery or source result differs');
 chapters(parent.access,p.placements);chapters(result.access,q.placements);
 need(s.placementHash===result.access.placementHash&&s.chapterCount===result.access.report.chapters.length&&result.instructionEvidence?.placementHash===s.placementHash,'source and chapter binding differs');
 return p;
}
function verify(job,parent,result,report,component,mesh){
 const start=bindings(job,parent,result,report,component),s=result.summary,prep=N.prepare(job.target,job.source),ground=start.mount.groundPlaneStuds;
 const specs=prep.frames.flatMap((f,i)=>!f.pose.oblique&&prep.refs[i]?.basis==='uploaded-photo'&&prep.foregroundRegistered[i]&&!prep.foregroundRegistered[i].clipped?[{id:f.pose.id,frame:f,mask:prep.foregroundRegistered[i].mask}]:[]);
 need(specs.length===4,'source camera registration missing');
 const rasters=R.createRasters({frames:specs.map(q=>q.frame)},mesh,ground),initial=rasters.raster(start.placements);need(initial.every(q=>!q.clipped),'parent native source clipped');
 const components=specs.map((q,i)=>({id:q.id,groups:G.components(q.mask,initial[i].mask,N.WIDTH,N.HEIGHT)})),target=G.priority(components),compact=q=>({size:q.size,internal:q.internal,referenceFraction:q.referenceFraction,bounds:q.bounds,pixelHash:hash(q.pixels)});
 need(target&&same(s.target,{id:target.id,...compact(target),required:Math.max(48,Math.ceil(target.size*.04))})&&same(component.pixels,target.pixels)&&same(report.components,components.map(x=>({id:x.id,total:x.groups.length,largest:x.groups.slice(0,6).map(compact)}))),'original largest normalized enclosed component was not independently reproduced');
 const focus=specs.findIndex(q=>q.id===target.id);need(same(component.frame,specs[focus].frame),'frozen source camera differs');
 const native=R.createRasters({frames:[specs[focus].frame]},mesh,ground),exact=Exact.create(prep,mesh,ground),gap=Gap.create(prep,mesh,ground),nominal=N.sourceEvaluator(prep),depth=Depth.ranker(prep,mesh,ground),roles=FV.create(start,prep,mesh,{protectEstimated:true}),glass=Broad.makeGlassGuard(start,prep,mesh),clash=Clash.create(mesh),roots=job.base.placements.map(q=>q.id),graph=Support.graph(start.placements,roots),regions=Shape.regionalReview(start).regions;
 let prior=start;
 for(const a of s.accepted){
  const [engine,options]=route.get(a.route),g=engine.proposals(prior,'target-body-gap-'+a.pass+'-'+a.route,options).groups.find(o=>o.part===a.part&&same(o.added,a.added));
  need(g&&Mount.screenCladding(prior,g.added).ok,'selected native stock group not independently reproducible');
  const c=engine.merge(prior,g,a.pass);need(c,'exact native attachment failed');
  const rows=c.placements,old=C.validateAssembly(prior.placements),v=C.validateAssembly(rows),mates=new Set(v.mates.map(JSON.stringify));
  need(same(rows,prior.placements.concat(a.added))&&old.ok&&v.ok&&v.components.length===1&&old.mates.every(m=>mates.has(JSON.stringify(m)))&&B.audit(rows).complete&&B.verifyRoundTrip(rows).unchanged,'retained native mates or source round-trip changed');
  const before=native.raster(prior.placements)[0],after=native.raster(rows)[0],src=exact.compare(prior,c),total=exact.compare(start,c),dg=gap.compare(start,c),increment=G.remaining(target,before.mask)-G.remaining(target,after.mask);
  need(!before.clipped&&!after.clipped&&increment===a.targetRecovered&&G.remaining(target,after.mask)===a.remaining&&gated(src)&&gain(src)>0&&same(src,a.source)&&gated(total)&&dg.eligible&&dg.deepRecovered>0&&nominal.compare(prior,c).eligible&&nominal.compare(start,c).eligible&&depth.compare(start,c).eligible,'per-group exact original source coverage, gap or nominal envelope changed');
  need(Accuracy.protectExterior(start,c,Skin)&&Shape.preservesRegions(regions,Shape.regionalReview(c).regions)&&roles.compare(c).eligible&&glass(c).eligible,'retained exterior or feature/glass guard changed');
  need(Support.compare(graph,Support.graph(rows,roots,graph.targets)).nonRegression&&clash.screen(prior.placements,rows).eligible,'retained support or non-mating surface changed');prior=c;
 }
 const rows=prior.placements,coverage=target.size-G.remaining(target,native.raster(rows)[0].mask),g=gap.compare(start,prior),focusMetrics=g.rows.find(q=>q.id===target.id),whole=clash.screen(start.placements,rows),support=Support.compare(graph,Support.graph(rows,roots,graph.targets));
 need(coverage===s.targetRecovered&&focusMetrics.after.largestInternal<focusMetrics.before.largestInternal&&whole.eligible&&support.nonRegression&&same(g,s.gap)&&same(support,s.support)&&same(whole.stats,s.surfaces)&&same(exact.compare(start,prior),s.source),'whole candidate fixed-source repair, path or surface proof differs');
 const candidate={...prior,researchLargestObservedGap:{target:s.target,recovered:coverage,groups:s.accepted,parentHash:report.parentHash,...flags},...flags};
 need(same(candidate,result.candidate)&&same(I.build(candidate,result.access,prep,mesh),result.instructionEvidence),'candidate metadata, fixed-camera evidence or provisional instruction binding differs');
 return {schema:'technic-observed-gap-replay-v1',starting:s.starting,ending:s.ending,target:s.target.id,targetPixels:s.target.size,recovered:coverage,chapterCount:s.chapterCount,sourceHash:report.sourceHash,placementHash:s.placementHash,physicalFitCertified:false,independentCADAccepted:false,heldOutUsedForSelection:false};
}
return Object.freeze({schema,bindings,verify});
});