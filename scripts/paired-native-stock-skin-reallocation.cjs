'use strict';
// Source-only stock skin swap on exact retained original vehicle geometry.
// No held-out camera, CAD external score, or physical fit claim enters choice.
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),C=require('../connections'),B=require('../cad-bridge'),N=require('../car-nine-view-evaluation'),Assets=require('../car-browser-native-assets'),Exact=require('../car-exact-source-evaluator'),Gap=require('../car-fixed-source-gap-study'),Depth=require('../car-hull-surface-depth'),FV=require('../car-fascia-visibility'),Clash=require('../cad-graft-source-clash'),Mount=require('../car-wheel-mount'),Accuracy=require('../car-accuracy'),Shape=require('../car-shape-review'),Skin=require('../car-exterior-skin'),Support=require('../car-nominal-support-paths'),Access=require('../car-candidate-access'),H=require('../car-access-sha256'),I=require('../car-direct-instruction-evidence'),Front=require('../car-finished-front-steering-contract'),Direct=require('../car-direct-broad-shell'),Rail=require('../car-two-rail-shell'),Three=require('../car-three-hole-native-portfolio'),Expanded=require('../car-expanded-native-portfolio'),Shallow=require('../car-shallow-bent-native-corner-carriers');
const markers={'direct-four-zone-broad-shell':'researchDirectBroadShell','two-independent-rail-broad-shell':'researchTwoRailShell','alternate-two-of-three-bore-native-panel':'researchThreeHoleNativePortfolio','two-seat-expanded-native-panel':'researchExpandedNativePortfolio','two-seat-compact-native-panel':'researchCompactNativePanels','two-layer-independent-native-carriers':'researchTwoLevelCarrier','two-layer-bent-native-corner-carriers':'researchBentNativeCornerCarrier'};
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),hash=x=>H.hash(JSON.stringify(x)),flags={physicalFitCertified:false,heldOutUsedForSelection:false,independentCADAccepted:false,releaseEligible:false,loadedMotionCertified:false};
function prune(start,group,base){
 const key=markers[group.mode],marker=start[key],ext=start.exteriorSkin,ids=group.partIds??[],drop=new Set(ids),old=C.validateAssembly(start.placements),by=new Map(start.placements.map(p=>[p.id,p])),baseIds=new Set(base.placements.map(p=>p.id)),roles={...ext.appearance,...start.featureBodywork?.appearance,...start.fascia?.appearance,...start.cabinGlazing?.appearance,...start.endGlazing?.appearance};
 if(!key||!ext?.partIds||!ids.every(id=>ext.partIds.includes(id))||!ids.length||drop.size!==ids.length||ids.some(id=>!by.has(id)||baseIds.has(id)||roles[id]&&roles[id]!=='body')||!marker?.groups?.some(g=>same(g,group))||!old.ok)return null;
 // No retained shaft/skin may rely on a removed group host. Only its own
 // original root pins may be removed. All other group records stay exact.
 if(old.mates.some(m=>drop.has(m.host)&&!drop.has(m.shaft)))return null;
 if(ext.groups.some(g=>g!==group&&ids.some(id=>JSON.stringify(g).includes('"'+id+'"'))))return null;
 const rows=start.placements.filter(p=>!drop.has(p.id)),v=C.validateAssembly(rows),mates=new Set(v.mates.map(JSON.stringify)),kept=old.mates.filter(m=>!drop.has(m.host)&&!drop.has(m.shaft));
 if(!v.ok||v.components.length!==1||v.mates.length!==kept.length||!kept.every(m=>mates.has(JSON.stringify(m)))||!B.audit(rows).complete||!B.verifyRoundTrip(rows).unchanged)return null;
 const partIds=ext.partIds.filter(id=>!drop.has(id)),appearance=Object.fromEntries(Object.entries(ext.appearance??{}).filter(([id])=>!drop.has(id))),groups=ext.groups.filter(g=>g!==group),rest=marker.groups.filter(g=>!same(g,group));
 const result={...start,placements:rows,validation:v,bom:C.billOfMaterials(rows),exteriorSkin:{...ext,partIds,groups,appearance,addedParts:partIds.length}};
 if(rest.length)result[key]={...marker,groups:rest};else delete result[key];
 return {candidate:result,removed:ids,group,key};
}

(async()=>{
 const [jobFile,parentFile,out]=process.argv.slice(2),job=JSON.parse(fs.readFileSync(jobFile)),parentResult=JSON.parse(fs.readFileSync(parentFile)),start=parentResult.candidate,mesh=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(__dirname,'..',n))));
 A(start.placements.length>500&&job.base.placements.length&&parentResult.access.report.stats.residualParts===0&&['side','front','oppositeEnd','top'].every(k=>job.source[k]?.basis==='uploaded-photo'&&job.source[k].profile?.foregroundRuns));fs.mkdirSync(out,{recursive:true});
 const prep=N.prepare(job.target,job.source),g=start.mount.groundPlaneStuds,exact=Exact.create(prep,mesh,g),gap=Gap.create(prep,mesh,g),depth=Depth.ranker(prep,mesh,g),nominal=N.sourceEvaluator(prep),roles=FV.create(start,prep,mesh,{protectEstimated:true}),clash=Clash.create(mesh),baseRoots=job.base.placements.map(p=>p.id),graph=Support.graph(start.placements,baseRoots),regions=Shape.regionalReview(start).regions,oldScore=exact.score(start),oldGap=gap.score(start).views;
 A(oldScore.foreground.views.length===4&&oldScore.foreground.views.every(v=>Number.isFinite(v.iouPercent)&&v.referencePixels>0));A(oldGap.length===4);
 // The weakest observed source view and per-view normalisation are frozen
 // before enumerating candidates. Original independent cameras never enter choice.
 const ordered=[...oldScore.foreground.views].sort((a,b)=>a.iouPercent-b.iouPercent||a.id.localeCompare(b.id)),weak=ordered[0].id,weight=new Map(ordered.map((r,i)=>[r.id,(i===0?3:i===1?2:1)/r.referencePixels])),originalBy=new Map(oldGap.map(r=>[r.id,r])),weakIndex=oldGap.findIndex(r=>r.id===weak);
 const weightedGap=rows=>rows.reduce((n,r)=>n+weight.get(r.id)*(originalBy.get(r.id).weighted-r.after.weighted),0);
 const weightedLoss=(before,after)=>before.foreground.views.reduce((n,r,i)=>n+weight.get(r.id)*(r.overlapPixels-after.foreground.views[i].overlapPixels),0);
 const routes=[['direct',Direct,{limit:96,carrierLimit:96,pairLimit:96}],['rail',Rail,{limit:96,carrierLimit:96,pairLimit:96}],['three',Three,{limit:96,carrierLimit:96,pairLimit:96}],['expanded',Expanded,{limit:96,carrierLimit:96,pairLimit:96}],['shallow',Shallow,{primaryLimit:360,groupLimit:128}]];
 const position=ids=>{const rows=start.placements.filter(p=>ids.includes(p.id));return rows.reduce((s,p)=>s+p.position[0],0)/rows.length;};
 const removals=start.exteriorSkin.groups.flatMap((group,i)=>{const z=prune(start,group,job.base);if(!z)return [];const q=exact.score(z.candidate),loss=weightedLoss(oldScore,q);return [{...z,i,loss,score:loss/z.removed.length,x:position(z.removed)}];}).sort((a,b)=>a.score-b.score||a.loss-b.loss||b.removed.length-a.removed.length||a.i-b.i);
 const diagnostics=[],report={schema:'technic-paired-native-skin-reallocation-research-v1',parentHash:hash(start.placements),sourceHash:hash({target:job.target,source:job.source}),weakSourceView:weak,sourceBaseline:ordered,budget:start.placements.length+4,starting:start.placements.length,removable:removals.map(x=>({index:x.i,mode:x.group.mode,parts:x.removed.length,weightedLoss:x.loss,x:x.x})),diagnostics,...flags};
 function persist(){fs.writeFileSync(P.join(out,'report.json'),JSON.stringify(report));}
 // Pair distinct, independently removable leaf modules, favouring distant
 // longitudinal positions; no dependency or overlap between the removed sets.
 const pairs=[];const picks=removals.slice(0,12);
 for(let i=0;i<picks.length;i++)for(let j=i+1;j<picks.length;j++){const a=picks[i],b=picks[j];if(a.removed.some(id=>b.removed.includes(id))||Math.abs(a.x-b.x)<1.5)continue;const q=prune(a.candidate,b.group,job.base);if(!q)continue;const removed=[...a.removed,...b.removed],loss=weightedLoss(oldScore,exact.score(q.candidate));pairs.push({a,b,removed,prior:q.candidate,loss,score:loss/removed.length});}
 pairs.sort((a,b)=>a.score-b.score||a.loss-b.loss||b.removed.length-a.removed.length||a.a.i-b.a.i||a.b.i-b.b.i);report.pairs=pairs.map(p=>({indices:[p.a.i,p.b.i],parts:p.removed.length,loss:p.loss}));persist();console.log('PAIRED_SWAP_FRONTIER '+JSON.stringify({weak,removals:removals.length,pairs:pairs.length,first:report.pairs.slice(0,4)}));
 function rank(prior,tag,budget,stats){
   const ranked=[],reject=k=>stats.rejected[k]=(stats.rejected[k]??0)+1;
   for(const [name,engine,options] of routes){
     const p=engine.proposals(prior,tag+'-'+name,options);stats.groups+=p.groups.length;
     for(const o of p.groups){if(o.added.length>budget||prior.placements.length+o.added.length>C.MAX||!Mount.screenCladding(prior,o.added).ok){reject('capacity or reserved volume');continue;}
       const src=exact.rankAdditions(prior,o.added);if(!Front.gated(src)){reject('source repair regression');continue;}
       const k=gap.rankAdditions(prior,o.added);if(!k.eligible||k.deepRecovered<=0){reject('no source gap recovery');continue;}
       ranked.push({name,engine,o,quality:weightedGap(k.rows),weakDeep:originalBy.get(weak).deep-k.rows[weakIndex].after.deep,weakWeighted:originalBy.get(weak).weighted-k.rows[weakIndex].after.weighted,deep:k.deepRecovered,gain:src.gain});
     }
   }
   ranked.sort((a,b)=>b.quality-a.quality||b.weakDeep-a.weakDeep||b.weakWeighted-a.weakWeighted||b.deep-a.deep||a.o.added.length-b.o.added.length||b.gain-a.gain);
   stats.ranked+=ranked.length;return ranked;
 }
 function merge(prior,q,stats){
   const c=q.engine.merge(prior,q.o,0);if(!c){stats.mergedRejected++;return null;}
   const rows=c.placements,newIds=q.o.added.map(p=>p.id);if(!same(rows.slice(0,prior.placements.length),prior.placements)||!C.validateAssembly(rows).ok||!B.audit(rows).complete||!B.verifyRoundTrip(rows).unchanged||newIds.some(id=>!rows.some(p=>p.id===id))){stats.mergedRejected++;return null;}return c;
 }
 let selected=null;
 for(const [index,p] of pairs.slice(0,3).entries()){
   const prior=p.prior,budget=p.removed.length+4,stats={indices:[p.a.i,p.b.i],removed:p.removed.length,loss:p.loss,groups:0,ranked:0,mergedRejected:0,finalChecked:0,rejected:{}};diagnostics.push(stats);const reject=k=>stats.rejected[k]=(stats.rejected[k]??0)+1;
   const first=rank(prior,'pair-swap-'+index+'-first',budget-3,stats);let explored=0;
   for(const q1 of first.slice(0,24)){
     const one=merge(prior,q1,stats);if(!one)continue;if(++explored>3)break;
     const second=rank(one,'pair-swap-'+index+'-'+explored+'-second',budget-q1.o.added.length,stats);
     for(const q2 of second.slice(0,12)){
       const c=merge(one,q2,stats);if(!c)continue;stats.finalChecked++;const rows=c.placements,newIds=[...q1.o.added,...q2.o.added].map(p=>p.id),removed=new Set(p.removed),retained=start.placements.filter(p=>!removed.has(p.id));
       if(!same(rows.slice(0,retained.length),retained)||rows.length>report.budget||new Set(newIds).size!==newIds.length||rows.length!==retained.length+newIds.length||rows.some(p=>removed.has(p.id))){reject('original retained coordinate identity and budget');continue;}
       const src=exact.compare(start,c),d=gap.compare(start,c),w=d.rows.find(r=>r.id===weak);
       if(!Front.gated(src)||!d.eligible||d.deepRecovered<=0||!(w.after.deep<w.before.deep&&w.after.weighted<w.before.weighted)||!nominal.compare(start,c).eligible||!depth.compare(start,c).eligible||!Shape.preservesRegions(regions,Shape.regionalReview(c).regions)||!Accuracy.protectExterior(start,c,Skin)){reject('original four source and weakest-view strict recovery or nominal regions');continue;}
       const protectedRoles=roles.compare(c,p.removed);if(!protectedRoles.eligible){reject('protected original role pixels');continue;}
       const retainedTargets=graph.targets.filter(id=>!removed.has(id)),support=Support.compare(Support.graph(start.placements,baseRoots,retainedTargets),Support.graph(rows,baseRoots,retainedTargets));if(!support.nonRegression){reject('retained original nominal support paths');continue;}
       const surfaces=clash.screen(prior.placements,rows);if(!surfaces.eligible){reject('new nonmating pinned source');continue;}
       const candidate={...c,researchPairedSkinSwap:{removedGroups:[p.a.group,p.b.group],removedIds:p.removed,newIds,route:[q1.name,q2.name],parentHash:report.parentHash,weakSourceView:weak,...flags},...flags},access=await Access.review({id:'paired-stock-swap-'+hash(rows).slice(0,16),placements:rows},console.log);
       if(access.report.status!==Access.complete||access.report.stats.residualParts!==0||access.report.stats.removedParts!==rows.length||access.placementHash!==hash(rows)||!same(B.parseLdr(access.chaptersLdr).inventory,access.report.nativeInventory)){reject('complete provisional extraction');continue;}
       selected={candidate,access,instructionEvidence:I.build(candidate,access,prep,mesh),summary:{starting:start.placements.length,ending:rows.length,source:src,gap:d,support,surfaces:surfaces.stats,removedIds:p.removed,newIds,newStock:[q1.name,q2.name],partDelta:rows.length-start.placements.length,weakSourceView:weak,weakDeepRecovered:w.before.deep-w.after.deep,chapters:access.report.chapters.length,placementHash:access.placementHash,...flags},...flags};break;
     }
     persist();if(selected)break;
   }
   persist();if(selected)break;
 }
 report.selected=selected?.summary??null;persist();console.log('NATIVE_PAIRED_STOCK_SWAP_RESULT '+JSON.stringify({weak,diagnostics,selected:report.selected}));if(selected)fs.writeFileSync(P.join(out,'result.json'),JSON.stringify(selected));else fs.writeFileSync(P.join(out,'withheld.json'),JSON.stringify(report));
})().catch(e=>{console.error(e);process.exitCode=1});
