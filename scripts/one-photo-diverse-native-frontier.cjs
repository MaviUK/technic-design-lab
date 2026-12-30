'use strict';
// Bounded research after a proven one-photo provisional sequence.
// Only assigned side source and conservative nominal volume may rank a group.
// Other original cameras are reserved for the separate independent gate.
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),C=require('../connections'),B=require('../cad-bridge'),N=require('../car-nine-view-evaluation'),Assets=require('../car-browser-native-assets'),Exact=require('../car-exact-source-evaluator'),G=require('../car-fixed-source-gap-study'),FV=require('../car-fascia-visibility'),Clash=require('../cad-graft-source-clash'),Mount=require('../car-wheel-mount'),Accuracy=require('../car-accuracy'),Shape=require('../car-shape-review'),Skin=require('../car-exterior-skin'),Support=require('../car-nominal-support-paths'),Access=require('../car-candidate-access'),H=require('../car-access-sha256'),I=require('../car-direct-instruction-evidence'),Select=require('../car-provisional-single-photo-native-panels'),Direct=require('../car-direct-broad-shell'),Rail=require('../car-two-rail-shell'),Three=require('../car-three-hole-native-portfolio'),Expanded=require('../car-expanded-native-portfolio'),Bent=require('../car-bent-native-corner-carriers'),Shallow=require('../car-shallow-bent-native-corner-carriers');
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),hash=x=>H.hash(JSON.stringify(x)),flags={singleActualPhotoOnly:true,unobservedGeometryEstimated:true,releaseEligible:false,sourceRunningFitCertified:false,topologyCertified:false,physicalFitCertified:false,heldOutUsedForSelection:false,independentCADAccepted:false,sourceContinuousMotionAccepted:false,transparentGlassVerified:false};
const excess=v=>v.modelPixels-v.overlapPixels;
function preservesSide(exact,a,b,positive=true){
 const s=exact.compare(a,b),r=exact.score(a),q=exact.score(b);
 return Select.gated(s)&&(!positive||Select.gain(s)>0)&&r.views.length===1&&r.foreground.views.length===1&&q.views.length===1&&q.foreground.views.length===1&&r.views[0].id==='left'&&q.views[0].id==='left'&&excess(q.views[0])<=excess(r.views[0])&&excess(q.foreground.views[0])<=excess(r.foreground.views[0]);
}
function complete(access,rows){return access?.report.status===Access.complete&&access.report.stats.residualParts===0&&access.report.stats.removedParts===rows.length&&new Set(access.report.chapters.flat()).size===rows.length&&access.placementHash===hash(rows)&&same(access.placements,rows)&&!!access.chaptersLdr&&same(B.parseLdr(access.chaptersLdr).inventory,access.report.nativeInventory);}
(async()=>{
 const [jobFile,parentFile,out]=process.argv.slice(2),job=JSON.parse(fs.readFileSync(jobFile)),parentResult=JSON.parse(fs.readFileSync(parentFile)),start=parentResult.candidate,mesh=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(__dirname,'..',n))));
 A(Select.validIdentity(job,start)&&complete(parentResult.access,start.placements)&&job.source.side.basis==='uploaded-photo'&&job.source.side.profile.foregroundRuns&&!job.source.front?.profile&&!job.source.top?.profile&&!job.source.oppositeEnd);fs.mkdirSync(out,{recursive:true});
 const prep=N.prepare(job.target,job.source),exact=Exact.create(prep,mesh,start.mount.groundPlaneStuds),gap=G.create(prep,mesh,start.mount.groundPlaneStuds),nominal=N.sourceEvaluator(prep),roles=FV.create(start,prep,mesh,{protectEstimated:true}),clash=Clash.create(mesh),roots=job.base.placements.map(p=>p.id),graph=Support.graph(start.placements,roots),regions=Shape.regionalReview(start).regions,sourceBaseline=exact.score(start);
 A(exact.hardSourceViews===1&&sourceBaseline.foreground.views.length===1&&sourceBaseline.foreground.views[0].id==='left'&&sourceBaseline.foreground.views[0].basis==='uploaded-photo');
 const routes=[['direct',Direct,{limit:120,carrierLimit:120,pairLimit:120}],['rail',Rail,{limit:120,carrierLimit:120,pairLimit:120}],['three',Three,{limit:180,carrierLimit:180}],['expanded',Expanded,{limit:120,carrierLimit:120}],['bent',Bent,{primaryLimit:250,bridgeLimit:480,groupLimit:128}],['shallow',Shallow,{primaryLimit:400,groupLimit:160}]];
 const report={schema:'technic-provisional-one-photo-diverse-native-research-v1',sourceHash:hash({target:job.target,source:job.source}),parentHash:hash(start.placements),starting:start.placements.length,sourceBaseline,budget:Math.min(C.MAX,start.placements.length+72),diagnostics:[],accepted:[],accessTrials:[],...flags},models=[start];
 const save=()=>fs.writeFileSync(P.join(out,'report.json'),JSON.stringify(report));
 let current=start;
 for(let pass=0;pass<6;pass++){
   const prior=current,old=C.validateAssembly(prior.placements),ranked=[],stats={pass,byRoute:{},ranked:0,rejected:{}},reject=k=>stats.rejected[k]=(stats.rejected[k]??0)+1;report.diagnostics.push(stats);
   for(const [name,engine,options] of routes){
     const p=engine.proposals(prior,'one-photo-diverse-'+pass+'-'+name,options);stats.byRoute[name]={proposals:p.groups.length,ranked:0};
     for(const o of p.groups){
       if(!o.added.length||prior.placements.length+o.added.length>report.budget||!Mount.screenCladding(prior,o.added).ok){reject('bounded parts or reserved volume');continue;}
       if(!nominal.rankAdditions(prior,o.added).eligible){reject('nominal stored envelope');continue;}
       const src=exact.rankAdditions(prior,o.added);
       if(!Select.gated(src)||Select.gain(src)<=0||src.addedExcessPixels!==0){reject('assigned raw or foreground source');continue;}
       const d=gap.rankAdditions(prior,o.added);if(!d.eligible||d.deepRecovered<=0){reject('observed interior gaps');continue;}
       ranked.push({name,engine,o,deep:d.deepRecovered,weighted:d.weightedRecovered,gain:Select.gain(src)});stats.byRoute[name].ranked++;
     }
   }
   ranked.sort((a,b)=>b.deep-a.deep||b.weighted-a.weighted||b.gain-a.gain||a.o.added.length-b.o.added.length||a.name.localeCompare(b.name));stats.ranked=ranked.length;console.log('ONE_PHOTO_DIVERSE_FRONTIER '+JSON.stringify(stats));save();
   const counts=new Map();for(const q of ranked.filter(({name,o})=>{const key=name+':'+o.part,n=counts.get(key)??0;counts.set(key,n+1);return n<12;}).slice(0,96)){
     const c=q.engine.merge(prior,q.o,pass);if(!c){reject('exact native group seats');continue;}
     const rows=c.placements,v=C.validateAssembly(rows),mates=new Set(v.mates.map(JSON.stringify));
     if(!same(rows.slice(0,prior.placements.length),prior.placements)||!v.ok||v.components.length!==1||!old.mates.every(m=>mates.has(JSON.stringify(m)))||rows.length>report.budget||!B.audit(rows).complete||!B.verifyRoundTrip(rows).unchanged){reject('retained native connections');continue;}
     if(!preservesSide(exact,prior,c)||!preservesSide(exact,start,c)||!nominal.compare(prior,c).eligible||!nominal.compare(start,c).eligible){reject('full observed source and nominal envelope');continue;}
     const d=gap.compare(start,c),increment=gap.compare(prior,c);if(!d.eligible||!increment.eligible||increment.deepRecovered<=0){reject('full observed gap recovery');continue;}
     if(!Accuracy.protectExterior(start,c,Skin)||!Shape.preservesRegions(regions,Shape.regionalReview(c).regions)||!roles.compare(c).eligible){reject('retained original shape or protected roles');continue;}
     const support=Support.compare(graph,Support.graph(rows,roots,graph.targets));if(!support.nonRegression){reject('retained target support');continue;}
     const surfaces=clash.screen(prior.placements,rows);if(!surfaces.eligible){reject('positive nonmating source');continue;}
     report.accepted.push({pass,route:q.name,part:q.o.part,added:q.o.added,starting:prior.placements.length,ending:rows.length,deepRecovered:increment.deepRecovered,weightedRecovered:increment.weightedRecovered,gain:q.gain,source:exact.compare(prior,c)});current=c;models.push(c);save();break;
   }
   if(current===prior)break;
 }
 let result=null;
 // A blocked last addition never invalidates a previously qualified prefix.
 // Recheck each prefix from scratch before making even a provisional output.
 for(let i=models.length-1;i>=1;i--){
   const c=models[i],rows=c.placements,whole=clash.screen(start.placements,rows),support=Support.compare(graph,Support.graph(rows,roots,graph.targets));
   if(!whole.eligible||!support.nonRegression)continue;
   const access=await Access.review({id:'one-photo-diverse-'+hash(rows).slice(0,16),placements:rows},console.log);
   report.accessTrials.push({prefix:i,parts:rows.length,status:access.report.status,residual:access.report.stats.residualParts});save();
   if(!complete(access,rows))continue;
   const candidate={...c,researchDiverseSinglePhotoNative:{groups:report.accepted.slice(0,i),parentHash:report.parentHash,...flags},...flags};
   result={candidate,access,instructionEvidence:I.build(candidate,access,prep,mesh),summary:{starting:start.placements.length,ending:rows.length,accepted:report.accepted.slice(0,i),source:exact.compare(start,c),gap:gap.compare(start,c),support,surfaces:whole.stats,chapterCount:access.report.chapters.length,placementHash:access.placementHash,...flags},...flags};break;
 }
 report.selected=result?.summary??null;save();console.log('ONE_PHOTO_DIVERSE_RESULT '+JSON.stringify({profile:'original assigned side only',diagnostics:report.diagnostics,accessTrials:report.accessTrials,selected:report.selected&&{parts:[report.starting,report.selected.ending],groups:report.selected.accepted.map(x=>[x.route,x.part,x.deepRecovered]),source:report.selected.source.foreground.views,chapters:report.selected.chapterCount}}));if(result)fs.writeFileSync(P.join(out,'result.json'),JSON.stringify(result));else fs.writeFileSync(P.join(out,'withheld.json'),JSON.stringify(report));
})().catch(e=>{console.error(e);process.exitCode=1});
