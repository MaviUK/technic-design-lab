'use strict';
// Focus on the largest original enclosed missing region, not total score alone.
// All existing four-source, estimated depth, feature, native geometry, connection,
// construction and independent hold-out gates remain unchanged.
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),C=require('../connections'),B=require('../cad-bridge'),N=require('../car-nine-view-evaluation'),R=require('../cad-native-raster'),Assets=require('../car-browser-native-assets'),Exact=require('../car-exact-source-evaluator'),G=require('../car-fixed-source-gap-study'),Component=require('../car-observed-gap-components'),Depth=require('../car-hull-surface-depth'),FV=require('../car-fascia-visibility'),Broad=require('../car-selected-broad-shell'),Clash=require('../cad-graft-source-clash'),Mount=require('../car-wheel-mount'),Accuracy=require('../car-accuracy'),Shape=require('../car-shape-review'),Skin=require('../car-exterior-skin'),Support=require('../car-nominal-support-paths'),Access=require('../car-candidate-access'),H=require('../car-access-sha256'),I=require('../car-direct-instruction-evidence'),Direct=require('../car-direct-broad-shell'),Rail=require('../car-two-rail-shell'),Three=require('../car-three-hole-native-portfolio'),Expanded=require('../car-expanded-native-portfolio'),Bent=require('../car-bent-native-corner-carriers'),Shallow=require('../car-shallow-bent-native-corner-carriers');
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),hash=x=>H.hash(JSON.stringify(x)),flags={releaseEligible:false,sourceRunningFitCertified:false,topologyCertified:false,physicalFitCertified:false,heldOutUsedForSelection:false,independentCADAccepted:false,sourceContinuousMotionAccepted:false,transparentGlassVerified:false};
const gated=s=>s?.eligible&&s.guardedViews===4&&s.unscoreableStraightOnViews===0&&s.foreground?.eligible&&s.foreground.guardedViews===4&&s.foreground.unscoreableStraightOnViews===0,gain=s=>s.foreground.views.reduce((n,r)=>n+r.after-r.before,0)/4;
const routes=[['direct',Direct,{limit:240}],['rail',Rail,{limit:240,pairLimit:240}],['three',Three,{limit:300,carrierLimit:300}],['expanded',Expanded,{limit:300,carrierLimit:300}],['bent',Bent,{primaryLimit:400,bridgeLimit:600,groupLimit:200}],['shallow',Shallow,{primaryLimit:500,groupLimit:200}]];
function complete(a,rows){return a?.report.status===Access.complete&&a.report.stats.residualParts===0&&a.report.stats.removedParts===rows.length&&new Set(a.report.chapters.flat()).size===rows.length&&a.placementHash===hash(rows)&&same(a.placements,rows)&&!!a.chaptersLdr&&same(B.parseLdr(a.chaptersLdr).inventory,a.report.nativeInventory);}
(async()=>{
 const [jobFile,parentFile,out]=process.argv.slice(2),job=JSON.parse(fs.readFileSync(jobFile)),parent=JSON.parse(fs.readFileSync(parentFile)),start=parent.candidate,mesh=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(__dirname,'..',n))));fs.mkdirSync(out,{recursive:true});
 A(Accuracy.preservesSeed(job.base,start)&&start.researchShallowBentCornerCarrier?.groups?.length&&complete(parent.access,start.placements)&&['side','front','oppositeEnd','top'].every(k=>job.source[k]?.basis==='uploaded-photo'&&job.source[k].profile?.foregroundRuns));
 const prep=N.prepare(job.target,job.source),ground=start.mount.groundPlaneStuds,specs=prep.frames.flatMap((f,i)=>!f.pose.oblique&&prep.refs[i]?.basis==='uploaded-photo'&&prep.foregroundRegistered[i]&&!prep.foregroundRegistered[i].clipped?[{id:f.pose.id,frame:f,mask:prep.foregroundRegistered[i].mask}]:[]);
 A.equal(specs.length,4);const raster=R.createRasters({frames:specs.map(q=>q.frame)},mesh,ground),initial=raster.raster(start.placements);A(initial.every(q=>!q.clipped));
 const components=specs.map((q,i)=>({id:q.id,groups:Component.components(q.mask,initial[i].mask,N.WIDTH,N.HEIGHT)})),target=Component.priority(components);
 A(target&&target.size>=16,'No original enclosed gap to target');const focus=specs.findIndex(q=>q.id===target.id),required=Math.max(48,Math.ceil(target.size*.04)),native=R.createRasters({frames:[specs[focus].frame]},mesh,ground);
 const exact=Exact.create(prep,mesh,ground),gap=G.create(prep,mesh,ground),nominal=N.sourceEvaluator(prep),depth=Depth.ranker(prep,mesh,ground),roles=FV.create(start,prep,mesh,{protectEstimated:true}),glass=Broad.makeGlassGuard(start,prep,mesh),clash=Clash.create(mesh),roots=job.base.placements.map(q=>q.id),graph=Support.graph(start.placements,roots),regions=Shape.regionalReview(start).regions;
 const compact=q=>({size:q.size,internal:q.internal,referenceFraction:q.referenceFraction,bounds:q.bounds,pixelHash:hash(q.pixels)}),report={schema:'technic-largest-observed-native-gap-research-v1',sourceHash:hash({target:job.target,source:job.source}),parentHash:hash(start.placements),starting:start.placements.length,components:components.map(x=>({id:x.id,total:x.groups.length,largest:x.groups.slice(0,6).map(compact)})),target:{id:target.id,...compact(target),required},budget:Math.min(C.MAX,start.placements.length+96),diagnostics:[],accepted:[],accessTrials:[],...flags};
 const save=()=>fs.writeFileSync(P.join(out,'report.json'),JSON.stringify(report));save();fs.writeFileSync(P.join(out,'target-component.json'),JSON.stringify({id:target.id,pixels:target.pixels,frame:specs[focus].frame,sourceHash:report.sourceHash,parentHash:report.parentHash}));
 console.log('LARGEST_OBSERVED_GAP_TARGET '+JSON.stringify({target:report.target,components:report.components}));
 let current=start;const models=[start];
 for(let pass=0;pass<4;pass++){
  const prior=current,before=native.raster(prior.placements)[0],old=C.validateAssembly(prior.placements),ranked=[],stat={pass,byRoute:{},ranked:0,rejected:{}},reject=k=>stat.rejected[k]=(stat.rejected[k]??0)+1;report.diagnostics.push(stat);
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
  ranked.sort((a,b)=>b.n-a.n||b.deep-a.deep||b.score-a.score||a.o.added.length-b.o.added.length||a.name.localeCompare(b.name));stat.ranked=ranked.length;console.log('LARGEST_OBSERVED_GAP_FRONTIER '+JSON.stringify(stat));save();
  const counts=new Map(),trials=ranked.filter(a=>{const k=a.name+':'+a.o.part,n=counts.get(k)??0;counts.set(k,n+1);return n<16;}).slice(0,100);
  for(const x of trials){
   const c=x.engine.merge(prior,x.o,pass);if(!c){reject('exact real stock roots');continue;}
   const rows=c.placements,v=C.validateAssembly(rows),mates=new Set(v.mates.map(JSON.stringify));
   if(!same(rows.slice(0,prior.placements.length),prior.placements)||!v.ok||v.components.length!==1||!old.mates.every(m=>mates.has(JSON.stringify(m)))||!B.audit(rows).complete||!B.verifyRoundTrip(rows).unchanged){reject('retained exact native assembly');continue;}
   const a=native.raster(rows)[0],increment=Component.remaining(target,before.mask)-Component.remaining(target,a.mask),src=exact.compare(prior,c),total=exact.compare(start,c),dg=gap.compare(start,c);
   if(a.clipped||increment!==x.n||increment<4||!gated(src)||gain(src)<=0||!gated(total)||!dg.eligible||dg.deepRecovered<=0||!nominal.compare(prior,c).eligible||!nominal.compare(start,c).eligible||!depth.compare(start,c).eligible){reject('exact full original source or depth');continue;}
   if(!Accuracy.protectExterior(start,c,Skin)||!Shape.preservesRegions(regions,Shape.regionalReview(c).regions)||!roles.compare(c).eligible||!glass(c).eligible){reject('retained original roles, glazing or region');continue;}
   const support=Support.compare(graph,Support.graph(rows,roots,graph.targets)),surface=clash.screen(prior.placements,rows);if(!support.nonRegression||!surface.eligible){reject('retained support or nonmating source');continue;}
   report.accepted.push({pass,route:x.name,part:x.o.part,added:x.o.added,starting:prior.placements.length,ending:rows.length,targetRecovered:increment,remaining:Component.remaining(target,a.mask),source:src});current=c;models.push(c);save();break;
  }
  if(current===prior)break;
 }
 let result=null;
 for(let i=models.length-1;i>=1;i--){
  const c=models[i],rows=c.placements,coverage=target.size-Component.remaining(target,native.raster(rows)[0].mask),g=gap.compare(start,c),focusMetrics=g.rows.find(q=>q.id===target.id),whole=clash.screen(start.placements,rows),support=Support.compare(graph,Support.graph(rows,roots,graph.targets));
  if(coverage<required||!focusMetrics||focusMetrics.after.largestInternal>=focusMetrics.before.largestInternal||!whole.eligible||!support.nonRegression)continue;
  const access=await Access.review({id:'largest-observed-gap-'+hash(rows).slice(0,16),placements:rows},console.log);
  report.accessTrials.push({prefix:i,parts:rows.length,status:access.report.status,residual:access.report.stats.residualParts,targetRecovered:coverage});save();
  if(!complete(access,rows))continue;
  const selected=report.accepted.slice(0,i),candidate={...c,researchLargestObservedGap:{target:report.target,recovered:coverage,groups:selected,parentHash:report.parentHash,...flags},...flags};
  result={candidate,access,instructionEvidence:I.build(candidate,access,prep,mesh),summary:{starting:start.placements.length,ending:rows.length,target:report.target,targetRecovered:coverage,accepted:selected,source:exact.compare(start,c),gap:g,support,surfaces:whole.stats,chapterCount:access.report.chapters.length,placementHash:access.placementHash,...flags},...flags};break;
 }
 report.selected=result?.summary??null;save();console.log('LARGEST_OBSERVED_GAP_RESULT '+JSON.stringify({target:report.target,attempted:report.accepted.map(a=>[a.route,a.part,a.targetRecovered,a.remaining]),access:report.accessTrials,selected:report.selected&&{parts:[report.starting,report.selected.ending],recovered:report.selected.targetRecovered,source:report.selected.source.foreground.views,chapters:report.selected.chapterCount}}));
 if(result)fs.writeFileSync(P.join(out,'result.json'),JSON.stringify(result));else fs.writeFileSync(P.join(out,'withheld.json'),JSON.stringify(report));
})().catch(e=>{console.error(e);process.exitCode=1});
