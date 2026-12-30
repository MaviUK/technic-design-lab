/* Bounded continuation from an exact accepted one-photo model only.
 * Uses the six source-selected native stock routes already independently benchmarked.
 * No generated or withheld camera is treated as a photograph. */
(function(root,f){const node=typeof module==='object'&&module.exports,api=f(...(node?["connections","cad-bridge","car-nine-view-evaluation","car-exact-source-evaluator","car-fixed-source-gap-study","car-fascia-visibility","cad-graft-source-clash","car-wheel-mount","car-accuracy","car-shape-review","car-exterior-skin","car-nominal-support-paths","car-candidate-access","car-access-sha256","car-direct-instruction-evidence","car-provisional-single-photo-native-panels","car-provisional-single-photo-native-panel-evidence","car-one-photo-front-relay-evidence","car-direct-broad-shell","car-two-rail-shell","car-three-hole-native-portfolio","car-expanded-native-portfolio","car-bent-native-corner-carriers","car-shallow-bent-native-corner-carriers","cad-native-raster","car-fixed-view-visuals"].map(n=>require('./'+n)):[root.TechnicConnections,root.TechnicCadBridge,root.TechnicNineViewEvaluation,root.TechnicExactSourceEvaluator,root.TechnicFixedSourceGap,root.TechnicFasciaVisibility,root.TechnicGraftSourceClash,root.TechnicCarMount,root.TechnicCarAccuracy,root.TechnicCarShapeReview,root.TechnicCarExteriorSkin,root.TechnicNominalSupportPaths,root.TechnicCandidateAccess,root.TechnicAccessSHA256,root.TechnicDirectInstructionEvidence,root.TechnicProvisionalSinglePhotoNativePanels,root.TechnicProvisionalSinglePhotoNativePanelEvidence,root.TechnicOnePhotoFrontRelayEvidence,root.TechnicDirectBroadShell,root.TechnicTwoRailShell,root.TechnicThreeHoleNativePortfolio,root.TechnicExpandedNativePortfolio,root.TechnicBentNativeCornerCarriers,root.TechnicShallowBentCornerCarriers,root.TechnicCADNativeRaster,root.TechnicFixedViewVisuals]));if(node)module.exports=api;else root.TechnicDiverseSinglePhotoNative=api;})(typeof globalThis!=='undefined'?globalThis:this,function(C,B,N,Exact,G,FV,Clash,Mount,Accuracy,Shape,Skin,Support,Access,H,I,Select,SingleEvidence,RelayEvidence,Direct,Rail,Three,Expanded,Bent,Shallow,R,V){'use strict';
const schema='technic-diverse-single-photo-native-v1';
const stockRoutesReady=()=>[Direct,Rail,Three,Expanded,Bent,Shallow].every(x=>typeof x?.proposals==='function'&&typeof x?.merge==='function');

const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),hash=x=>H.hash(JSON.stringify(x)),flags={singleActualPhotoOnly:true,unobservedGeometryEstimated:true,releaseEligible:false,sourceRunningFitCertified:false,topologyCertified:false,physicalFitCertified:false,heldOutUsedForSelection:false,independentCADAccepted:false,sourceContinuousMotionAccepted:false,transparentGlassVerified:false};
const excess=v=>v.modelPixels-v.overlapPixels;
function preservesSide(exact,a,b,positive=true){
 const s=exact.compare(a,b),r=exact.score(a),q=exact.score(b);
 return Select.gated(s)&&(!positive||Select.gain(s)>0)&&r.views.length===1&&r.foreground.views.length===1&&q.views.length===1&&q.foreground.views.length===1&&r.views[0].id==='left'&&q.views[0].id==='left'&&excess(q.views[0])<=excess(r.views[0])&&excess(q.foreground.views[0])<=excess(r.foreground.views[0]);
}
function complete(access,rows){return access?.report.status===Access.complete&&access.report.stats.residualParts===0&&access.report.stats.removedParts===rows.length&&new Set(access.report.chapters.flat()).size===rows.length&&access.placementHash===hash(rows)&&same(access.placements,rows)&&!!access.chaptersLdr&&same(B.parseLdr(access.chaptersLdr).inventory,access.report.nativeInventory);}

function canAttempt(job,parentResult=job?.prior){try{
 const p=parentResult?.candidate;if(!stockRoutesReady()||!p||!Select.validIdentity(job,p)||!p.researchSinglePhotoNativePanel||p.researchDiverseSinglePhotoNative||p.placements.length>=C.MAX||p.mechanicalResearch?.architecture||p.researchSteering||![SingleEvidence.schema,RelayEvidence.schema].includes(parentResult.schema)||parentResult.physicalFitCertified!==false||parentResult.independentCADAccepted!==false||!complete(parentResult.access,p.placements)||job.source.side?.basis!=='uploaded-photo'||!job.source.side.profile?.foregroundRuns||job.source.front?.profile||job.source.top?.profile||job.source.oppositeEnd||job.source.side.profile?.outlineEvidence?.method?.startsWith('user-traced'))return false;
 const prep=N.prepare(job.target,job.source);return prep.foregroundRegistered.filter(Boolean).length===1&&prep.frames.some((f,i)=>f.pose.id==='left'&&prep.refs[i]?.basis==='uploaded-photo'&&prep.registered[i]&&!prep.registered[i].clipped&&prep.foregroundRegistered[i]&&!prep.foregroundRegistered[i].clipped&&prep.foregroundRegistered[i].mask.some(Boolean));
 }catch{return false;}}
async function run(job,mesh,progress=()=>{}){
 const parentResult=job.prior,start=parentResult?.candidate;if(!canAttempt(job,parentResult)||!same(job.parent?.placements,start.placements))throw Error('Select the exact checked one-photo model before dense refinement.');
 const ids=Select.identity(job,start),original={...job,parent:job.incumbent};if(!(parentResult.schema===RelayEvidence.schema?RelayEvidence.verify(original,parentResult):SingleEvidence.verify(original,parentResult)))throw Error('Previous checked source or construction identity did not replay.');
 const withheld=(reason,diagnostics=[])=>({schema,candidate:null,access:null,instructionEvidence:null,summary:{...ids,starting:start.placements.length,reason,diagnostics,...flags},...flags});
 progress('Checking diverse rooted native groups against only the uploaded side. Hidden geometry remains estimated.');
 const prep=N.prepare(job.target,job.source),exact=Exact.create(prep,mesh,start.mount.groundPlaneStuds),gap=G.create(prep,mesh,start.mount.groundPlaneStuds),nominal=N.sourceEvaluator(prep),roles=FV.create(start,prep,mesh,{protectEstimated:true}),clash=Clash.create(mesh),roots=job.base.placements.map(p=>p.id),graph=Support.graph(start.placements,roots),regions=Shape.regionalReview(start).regions,sourceBaseline=exact.score(start);
 if(!(exact.hardSourceViews===1&&sourceBaseline.foreground.views.length===1&&sourceBaseline.foreground.views[0].id==='left'&&sourceBaseline.foreground.views[0].basis==='uploaded-photo'))throw Error('Exactly one actual assigned side source required.');
 const routes=[['direct',Direct,{limit:120,carrierLimit:120,pairLimit:120}],['rail',Rail,{limit:120,carrierLimit:120,pairLimit:120}],['three',Three,{limit:180,carrierLimit:180}],['expanded',Expanded,{limit:120,carrierLimit:120}],['bent',Bent,{primaryLimit:250,bridgeLimit:480,groupLimit:128}],['shallow',Shallow,{primaryLimit:400,groupLimit:160}]];
 const report={schema:'technic-provisional-one-photo-diverse-native-research-v1',sourceHash:hash({target:job.target,source:job.source}),parentHash:hash(start.placements),starting:start.placements.length,sourceBaseline,budget:Math.min(C.MAX,start.placements.length+72),diagnostics:[],accepted:[],accessTrials:[],...flags},models=[start];
 const save=()=>{};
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
   ranked.sort((a,b)=>b.deep-a.deep||b.weighted-a.weighted||b.gain-a.gain||a.o.added.length-b.o.added.length||a.name.localeCompare(b.name));stats.ranked=ranked.length;progress('Pass '+(pass+1)+' of 6: '+ranked.length+' ranked native groups; preserving exact original side and supports.');save();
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
   const access=await Access.review({id:'one-photo-diverse-'+hash(rows).slice(0,16),placements:rows},progress);
   report.accessTrials.push({prefix:i,parts:rows.length,status:access.report.status,residual:access.report.stats.residualParts});save();
   if(!complete(access,rows))continue;
   const candidate={...c,researchDiverseSinglePhotoNative:{groups:report.accepted.slice(0,i),parentHash:report.parentHash,...flags},...flags};
   const rasters=R.createRasters(prep,mesh,start.mount.groundPlaneStuds);result={schema,candidate,access,parentSourceViews:V.packViews(prep.frames,rasters.raster(start.placements)),groupSourceViews:models.slice(1,i+1).map(m=>V.packViews(prep.frames,rasters.raster(m.placements))),instructionEvidence:I.build(candidate,access,prep,mesh),summary:{...ids,starting:start.placements.length,ending:rows.length,accepted:report.accepted.slice(0,i),source:exact.compare(start,c),gap:gap.compare(start,c),support,surfaces:whole.stats,whole,diagnostics:report.diagnostics,accessTrials:report.accessTrials,chapterCount:access.report.chapters.length,placementHash:access.placementHash,...flags},...flags};break;
 }

 return result??withheld('No additional native group sequence passed every observed source and complete provisional construction gate.',report.diagnostics);
}
return Object.freeze({schema,flags,stockRoutesReady,canAttempt,run});
});
