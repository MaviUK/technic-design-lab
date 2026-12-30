/* Independent replay of the original largest-enclosed-gap experiment.
 * The verifier consumes exact frozen uploaded source and native triangles;
 * no hidden-camera evidence is used to select or modify the result.
 * A successful replay is not physical fit, motion or assembly certification. */
(function(root,f){const local=typeof module==='object'&&module.exports,api=f(...(local?[
'connections','cad-bridge','car-nine-view-evaluation','cad-native-raster','car-exact-source-evaluator','car-fixed-source-gap-study','car-observed-gap-components','car-hull-surface-depth','car-fascia-visibility','car-selected-broad-shell','cad-graft-source-clash','car-wheel-mount','car-accuracy','car-shape-review','car-exterior-skin','car-nominal-support-paths','car-access-sha256','car-direct-instruction-evidence','car-direct-broad-shell','car-two-rail-shell','car-three-hole-native-portfolio','car-expanded-native-portfolio','car-bent-native-corner-carriers','car-shallow-bent-native-corner-carriers','car-fixed-view-visuals','car-selected-observed-gap','car-observed-gap-support-routes'].map(n=>require('./'+n)):[
root.TechnicConnections,root.TechnicCadBridge,root.TechnicNineViewEvaluation,root.TechnicCADNativeRaster,root.TechnicExactSourceEvaluator,root.TechnicFixedSourceGap,root.TechnicObservedGapComponents,root.TechnicHullSurfaceDepth,root.TechnicFasciaVisibility,root.TechnicSelectedBroadShell,root.TechnicGraftSourceClash,root.TechnicCarMount,root.TechnicCarAccuracy,root.TechnicCarShapeReview,root.TechnicCarExteriorSkin,root.TechnicNominalSupportPaths,root.TechnicAccessSHA256,root.TechnicDirectInstructionEvidence,root.TechnicDirectBroadShell,root.TechnicTwoRailShell,root.TechnicThreeHoleNativePortfolio,root.TechnicExpandedNativePortfolio,root.TechnicBentNativeCornerCarriers,root.TechnicShallowBentCornerCarriers,root.TechnicFixedViewVisuals,root.TechnicSelectedObservedGap,root.TechnicObservedGapSupportRoutes]));if(local)module.exports=api;else root.TechnicObservedGapReplay=api;})(typeof globalThis!=='undefined'?globalThis:this,function(C,B,N,R,Exact,Gap,G,Depth,FV,Broad,Clash,Mount,Accuracy,Shape,Skin,Support,H,I,Direct,Rail,Three,Expanded,Bent,Shallow,V,Stock,Supplement){'use strict';
const schema='technic-largest-observed-native-gap-research-v1',same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),hash=x=>H.hash(JSON.stringify(x)),flags={releaseEligible:false,sourceRunningFitCertified:false,topologyCertified:false,physicalFitCertified:false,heldOutUsedForSelection:false,independentCADAccepted:false,sourceContinuousMotionAccepted:false,transparentGlassVerified:false};
const route=new Map([['direct',[Direct,{limit:240}]],['rail',[Rail,{limit:240,pairLimit:240}]],['three',[Three,{limit:900,carrierLimit:600}]],['expanded',[Expanded,{limit:900,carrierLimit:600}]],['bent',[Bent,{primaryLimit:500,bridgeLimit:1200,groupLimit:480}]],['shallow',[Shallow,{primaryLimit:1600,groupLimit:640}]],...Supplement.routes().map(([name,engine,options])=>[name,[engine,options]])]);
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
 let offset=s.starting,recovered=0,focusedSeen=false;need(s.accepted.length>=1&&s.accepted.length<=8,'bounded route sequence missing');
 for(const [i,a] of s.accepted.entries()){
  need(a.pass===i&&route.has(a.route)&&typeof a.part==='string'&&Array.isArray(a.added)&&a.added.length>0&&a.starting===offset&&a.ending===offset+a.added.length&&same(a.added,q.placements.slice(offset,a.ending))&&Number.isInteger(a.targetRecovered)&&a.targetRecovered>=4&&gated(a.source)&&gain(a.source)>0,'exact selected route placement or per-group evidence differs');
  const focused=a.proposalMode==='focused';need((a.proposalMode===undefined||focused)&&(!focusedSeen||focused)&&((i<4&&!focused)||recovered<s.target.required),'bounded focus mode or unchanged recovery gate changed');focusedSeen=focusedSeen||focused;offset=a.ending;recovered+=a.targetRecovered;need(a.remaining===s.target.size-recovered,'recovered target pixels counted twice or omitted');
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
  const [engine,options]=route.get(a.route),focused=a.proposalMode==='focused'&&['three','expanded'].includes(a.route),hint=(focused||Supplement.isSupplementary(a.route))?G.focus(target,native.raster(prior.placements)[0].mask,specs[focus].frame,ground,N.WIDTH,N.HEIGHT):null,g=engine.proposals(prior,'target-body-gap-'+a.pass+'-'+a.route,hint?{...options,focus:hint}:options).groups.find(o=>o.part===a.part&&same(o.added,a.added));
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

function encode(a){return typeof Buffer!=='undefined'?Buffer.from(a).toString('base64'):btoa(String.fromCharCode(...a));}
function reference(prep){
 const {target,frames,registered,refs}=prep;return {schema:'technic-cad-reference-pack-v1',dimensions:target.dimensions,frontEnd:target.frontEnd,views:frames.map((f,i)=>({id:f.pose.id,u:f.u,v:f.v,n:f.n,scale:f.scale,ox:f.ox,oy:f.oy,rect:f.rect,yaw:f.yaw,pitch:f.pitch,aspectErrorPercent:f.aspectErrorPercent,basis:refs[i]?.basis||null,mask:registered[i]&&!registered[i].clipped?encode(registered[i].mask):null}))};
}
function unpack(rows,prep){
 need(Array.isArray(rows)&&rows.length===9&&rows.every((r,i)=>r.id===prep.frames[i].pose.id&&r.clipped===false),'fixed browser source masks missing, unordered or clipped');
 return rows.map(r=>({id:r.id,clipped:r.clipped,mask:V.unpackMask(r.bits)}));
}
function scores(prep,models,occupancy,scope){
 const rows=[];for(const [i,f] of prep.frames.entries()){
  if(f.pose.oblique)continue;const q=occupancy?prep.foregroundRegistered[i]:prep.registered[i],m=models[i];if(!q)continue;
  need(!q.clipped&&!m.clipped&&q.mask.some(Boolean)&&q.mask.length===m.mask.length,'fixed observed masks differ');
  let t=0,n=0,o=0;for(let j=0;j<q.mask.length;j++){t+=q.mask[j]?1:0;n+=m.mask[j]?1:0;o+=q.mask[j]&&m.mask[j]?1:0;}
  rows.push({id:f.pose.id,basis:prep.refs[i].basis,advisory:false,referencePixels:t,modelPixels:n,overlapPixels:o,iouPercent:Math.round(10000*(100*o/(t+n-o)))/10000});
 }
 need(rows.length===4&&rows.every(v=>v.basis==='uploaded-photo'),'four actual source rows required');
 return {views:rows,scope,physicalFitCertified:false};
}
function compareMasks(prep,a,b,source){
 const before=scores(prep,a,false,source.scope),after=scores(prep,b,false,source.scope);
 before.foreground=scores(prep,a,true,source.foreground.scope);after.foreground=scores(prep,b,true,source.foreground.scope);
 const exact=N.compareSourceScores(before,after);need(gated(exact)&&gain(exact)>0&&same(exact,source),'exact raw and nominal source mask arithmetic changed');return exact;
}
function gapMasks(specs,a,b){
 const fixedHash=hash(specs.map(q=>[q.id,q.frame,Array.from(q.mask)])),rows=specs.map(q=>{const d=Gap._distance(q.mask),before={id:q.id,...Gap._metrics(q.mask,a[q.index].mask,d)},after={id:q.id,...Gap._metrics(q.mask,b[q.index].mask,d)};return {id:q.id,before,after,eligible:after.missed<=before.missed&&after.deep<=before.deep&&after.weighted<=before.weighted&&after.largest<=before.largest};});
 return {eligible:rows.every(q=>q.eligible),deepRecovered:rows.reduce((n,q)=>n+q.before.deep-q.after.deep,0),weightedRecovered:rows.reduce((n,q)=>n+q.before.weighted-q.after.weighted,0),rows,fixedHash};
}
function runtimeIdentity(job,r){
 const p=job?.prior?.candidate;
 need(Stock.canAttempt(job,p)&&Stock.ready()&&r?.schema===Stock.schema&&scope(r)&&scope(r.summary)&&r.summary.starting===p.placements.length&&Object.entries(Stock.identity(job,p)).every(([k,v])=>r.summary[k]===v),'exact retained shallow body or source identity changed');
 return p;
}
function noClash(q){return q?.eligible===true&&q.physicalFitCertified===false&&q.wholeAssemblyMouldFitAccepted===false&&q.sourceContinuousMotionAccepted===false&&Array.isArray(q.nonMatingPositiveSurfaceIntersections)&&q.nonMatingPositiveSurfaceIntersections.length===0;}
function verifyRuntime(job,r){
 const p=runtimeIdentity(job,r);bindings(job,job.prior,r,r.report,r.targetComponent);
 const s=r.summary,q=r.candidate,e=r.instructionEvidence,prep=N.prepare(job.target,job.source),first=unpack(r.parentSourceViews,prep),end=unpack(e.visuals.source,prep);
 need(e.schema==='technic-direct-instruction-source-v1'&&e.candidateId===r.access.candidateId&&e.physicalFitCertified===false&&e.independentCADAccepted===false&&same(e.reference,reference(prep))&&Array.isArray(r.groupSourceViews)&&r.groupSourceViews.length===s.accepted.length&&same(r.groupSourceViews.at(-1),e.visuals.source)&&noClash(r.wholeSourceClash)&&same(r.wholeSourceClash.stats,s.surfaces),'original fixed cameras, source mask or full native scope changed');unpack(e.visuals.nominal,prep);
 const specs=prep.frames.flatMap((f,i)=>{const u=prep.foregroundRegistered?.[i];return !f.pose.oblique&&u&&!u.clipped&&prep.refs[i]?.basis==='uploaded-photo'?[{frame:JSON.parse(JSON.stringify(f)),id:f.pose.id,mask:Uint8Array.from(u.mask),index:i}]:[];});
 need(specs.length===4,'four source roles missing');
 const components=specs.map(x=>({id:x.id,groups:G.components(x.mask,first[x.index].mask,N.WIDTH,N.HEIGHT)})),target=G.priority(components),compact=x=>({size:x.size,internal:x.internal,referenceFraction:x.referenceFraction,bounds:x.bounds,pixelHash:hash(x.pixels)});
 need(target&&same(s.target,{id:target.id,...compact(target),required:Math.max(48,Math.ceil(target.size*.04))})&&same(r.targetComponent.pixels,target.pixels)&&same(r.report.components,components.map(x=>({id:x.id,total:x.groups.length,largest:x.groups.slice(0,6).map(compact)}))),'largest original enclosed normalized component changed');
 const focus=specs.find(x=>x.id===target.id);need(same(r.targetComponent.frame,focus.frame),'original target camera changed');
 const nominal=N.sourceEvaluator(prep),roots=job.base.placements.map(x=>x.id),graph=Support.graph(p.placements,roots),regions=Shape.regionalReview(p).regions;
 let model=p,from=first;
 for(const a of s.accepted){
  const [engine,options]=route.get(a.route),focused=a.proposalMode==='focused'&&['three','expanded'].includes(a.route),hint=(focused||Supplement.isSupplementary(a.route))?G.focus(target,from[focus.index].mask,focus.frame,model.mount.groundPlaneStuds,N.WIDTH,N.HEIGHT):null,group=engine.proposals(model,'target-body-gap-'+a.pass+'-'+a.route,hint?{...options,focus:hint}:options).groups.find(o=>o.part===a.part&&same(o.added,a.added));
  need(group&&Mount.screenCladding(model,group.added).ok&&nominal.rankAdditions(model,group.added).eligible,'native stock group or motion reservation changed');
  const c=engine.merge(model,group,a.pass);need(c&&same(c.placements,model.placements.concat(a.added)),'retained exact native recipe differs');
  const old=C.validateAssembly(model.placements),v=C.validateAssembly(c.placements),mates=new Set(v.mates.map(JSON.stringify)),risk=Support.compare(graph,Support.graph(c.placements,roots,graph.targets));
  need(old.ok&&v.ok&&v.components.length===1&&old.mates.every(m=>mates.has(JSON.stringify(m)))&&B.audit(c.placements).complete&&B.verifyRoundTrip(c.placements).unchanged&&risk.nonRegression&&nominal.compare(model,c).eligible&&nominal.compare(p,c).eligible&&Shape.preservesRegions(regions,Shape.regionalReview(c).regions)&&Accuracy.protectExterior(p,c,Skin),'retained exact connections, support or nominal exterior changed');
  const to=unpack(r.groupSourceViews[a.pass],prep);compareMasks(prep,from,to,a.source);
  const increment=G.remaining(target,from[focus.index].mask)-G.remaining(target,to[focus.index].mask),g=gapMasks(specs,first,to);
  need(increment===a.targetRecovered&&G.remaining(target,to[focus.index].mask)===a.remaining&&g.eligible&&g.deepRecovered>0,'original target recovery counted incorrectly');
  model=c;from=to;
 }
 const expected={...model,researchLargestObservedGap:{target:s.target,recovered:s.targetRecovered,groups:s.accepted,parentHash:r.report.parentHash,...flags},...flags};
 compareMasks(prep,first,end,s.source);const g=gapMasks(specs,first,end),risk=Support.compare(graph,Support.graph(q.placements,roots,graph.targets)),focusGap=g.rows.find(x=>x.id===target.id);
 need(same(expected,q)&&g.eligible&&g.deepRecovered>0&&same(g,s.gap)&&focusGap.after.largestInternal<focusGap.before.largestInternal&&risk.nonRegression&&same(risk,s.support)&&target.size-G.remaining(target,end[focus.index].mask)===s.targetRecovered,'whole exact native assembly, component or retained support differs');
 return true;
}
function withheld(job,r){runtimeIdentity(job,r);need(r.candidate===null&&r.access===null&&r.instructionEvidence===null&&!r.parentSourceViews&&!r.groupSourceViews&&!r.targetComponent&&typeof r.summary.reason==='string'&&r.summary.reason.length>0,'withheld reply exposed provisional geometry');return true;}
// A production selection may only extend the same genuine shallow-stage
// evidence retained by the current upload. Offline research imports can use
// the lower-level canAttempt/verifyRuntime API after external authentication.
function matchesSelectedPrior(job,p=job?.prior?.candidate){
 try{const q=job.prior,a=q.access,m=q.summary;return q.schema==='technic-selected-shallow-bent-corner-carrier-v1'&&same(q.candidate,p)&&same(job.parent,p)&&scope(q)&&scope(m)&&m.inputHash===hash({target:job.target,source:job.source})&&m.baseHash===hash(job.base.placements)&&m.ending===p.placements.length&&m.chapterCount===a.report.chapters.length&&a.placementHash===hash(p.placements)&&same(a.placements,p.placements)&&q.instructionEvidence?.candidateId===a.candidateId&&q.instructionEvidence?.placementHash===a.placementHash;}catch{return false;}
}
function canAttemptSelected(job,p=job?.prior?.candidate){return matchesSelectedPrior(job,p)&&Stock.canAttempt(job,p);}
return Object.freeze({schema:Stock.schema,reportSchema:schema,bindings,verify,verifyRuntime,withheld,canAttempt:Stock.canAttempt,matchesSelectedPrior,canAttemptSelected});
});