'use strict';
// Source-only stock skin swap on exact retained original vehicle geometry.
// No held-out camera, CAD external score, or physical fit claim enters choice.
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),C=require('../connections'),B=require('../cad-bridge'),N=require('../car-nine-view-evaluation'),Assets=require('../car-browser-native-assets'),Exact=require('../car-exact-source-evaluator'),Gap=require('../car-fixed-source-gap-study'),Depth=require('../car-hull-surface-depth'),FV=require('../car-fascia-visibility'),Clash=require('../cad-graft-source-clash'),Mount=require('../car-wheel-mount'),Accuracy=require('../car-accuracy'),Shape=require('../car-shape-review'),Skin=require('../car-exterior-skin'),Support=require('../car-nominal-support-paths'),Access=require('../car-candidate-access'),H=require('../car-access-sha256'),I=require('../car-direct-instruction-evidence'),Front=require('../car-finished-front-steering-contract'),Direct=require('../car-direct-broad-shell'),Rail=require('../car-two-rail-shell'),Three=require('../car-three-hole-native-portfolio'),Expanded=require('../car-expanded-native-portfolio');
const markers={'direct-four-zone-broad-shell':'researchDirectBroadShell','two-independent-rail-broad-shell':'researchTwoRailShell','alternate-two-of-three-bore-native-panel':'researchThreeHoleNativePortfolio','two-seat-expanded-native-panel':'researchExpandedNativePortfolio','two-seat-compact-native-panel':'researchCompactNativePanels','two-layer-independent-native-carriers':'researchTwoLevelCarrier'};
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),hash=x=>H.hash(JSON.stringify(x)),flags={physicalFitCertified:false,heldOutUsedForSelection:false,independentCADAccepted:false,releaseEligible:false,loadedMotionCertified:false};
function prune(start,group,base){
 const key=markers[group.mode],marker=start[key],ext=start.exteriorSkin,ids=group.partIds??[],drop=new Set(ids),old=C.validateAssembly(start.placements),by=new Map(start.placements.map(p=>[p.id,p])),baseIds=new Set(base.placements.map(p=>p.id)),roles={...ext.appearance,...start.featureBodywork?.appearance,...start.fascia?.appearance,...start.cabinGlazing?.appearance,...start.endGlazing?.appearance};
 if(!key||!ids.length||drop.size!==ids.length||ids.some(id=>!by.has(id)||baseIds.has(id)||roles[id]&&roles[id]!=='body')||!marker?.groups?.some(g=>same(g,group))||!old.ok)return null;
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
 const [jobFile,parentFile,out]=process.argv.slice(2),job=JSON.parse(fs.readFileSync(jobFile)),start=JSON.parse(fs.readFileSync(parentFile)).candidate,mesh=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(__dirname,'..',n))));
 A(start.placements.length>500&&job.base.placements.length&&['side','front','oppositeEnd','top'].every(k=>job.source[k]?.basis==='uploaded-photo'&&job.source[k].profile?.foregroundRuns));fs.mkdirSync(out,{recursive:true});
 const prep=N.prepare(job.target,job.source),g=start.mount.groundPlaneStuds,exact=Exact.create(prep,mesh,g),gap=Gap.create(prep,mesh,g),depth=Depth.ranker(prep,mesh,g),nominal=N.sourceEvaluator(prep),roles=FV.create(start,prep,mesh,{protectEstimated:true}),clash=Clash.create(mesh),baseRoots=job.base.placements.map(p=>p.id),graph=Support.graph(start.placements,baseRoots),regions=Shape.regionalReview(start).regions,oldScore=exact.score(start),oldGap=gap.score(start).views,diagnostics=[],routes=[['direct',Direct,180],['rail',Rail,180],['three',Three,180],['expanded',Expanded,180]];
 const removals=start.exteriorSkin.groups.flatMap((group,i)=>{const z=prune(start,group,job.base);if(!z)return [];const n=exact.score(z.candidate),loss=oldScore.foreground.views.reduce((a,p,j)=>a+p.overlapPixels-n.foreground.views[j].overlapPixels,0);return [{...z,i,loss,score:loss/Math.max(1,z.removed.length)}];}).sort((a,b)=>a.score-b.score||a.loss-b.loss||b.removed.length-a.removed.length||a.i-b.i);
 let selected=null;const report={schema:'technic-native-stock-skin-swap-research-v1',parentHash:hash(start.placements),sourceHash:hash({target:job.target,source:job.source}),starting:start.placements.length,removable:removals.map(x=>({index:x.i,mode:x.group.mode,parts:x.removed.length,loss:x.loss})),diagnostics,...flags};
 for(const z of removals.slice(0,6)){
   const prior=z.candidate,stats={index:z.i,removed:z.removed.length,mode:z.group.mode,loss:z.loss,groups:0,ranked:0,rejected:{}},reject=k=>stats.rejected[k]=(stats.rejected[k]??0)+1;diagnostics.push(stats);const ranked=[];
   for(const [name,engine,limit] of routes){const p=engine.proposals(prior,'stock-swap-'+z.i+'-'+name,{limit,carrierLimit:180,pairLimit:180});stats.groups+=p.groups.length;
     for(const o of p.groups){if(o.added.length>z.removed.length+4||prior.placements.length+o.added.length>C.MAX||!Mount.screenCladding(prior,o.added).ok){reject('capacity and reserved volume');continue;}
       const src=exact.rankAdditions(prior,o.added);if(!Front.gated(src)){reject('source repair regression');continue;}const k=gap.rankAdditions(prior,o.added),deep=k.rows.reduce((n,r,i)=>n+oldGap[i].deep-r.after.deep,0);if(!k.eligible||deep<=0){reject('no new deep source recovery');continue;}
       ranked.push({name,engine,o,deep,gain:src.gain,partDelta:o.added.length-z.removed.length});
     }
   }
   ranked.sort((a,b)=>b.deep-a.deep||a.partDelta-b.partDelta||b.gain-a.gain);stats.ranked=ranked.length;
   for(const q of ranked.slice(0,64)){
     const c=q.engine.merge(prior,q.o,0);if(!c){reject('exact replacement root seats');continue;}const newIds=q.o.added.map(p=>p.id),rows=c.placements;
     if(!same(rows.slice(0,prior.placements.length),prior.placements)||!C.validateAssembly(rows).ok||!B.audit(rows).complete||!B.verifyRoundTrip(rows).unchanged){reject('retained exact native placement sequence');continue;}
     const src=exact.compare(start,c),d=gap.compare(start,c);if(!Front.gated(src)||!d.eligible||d.deepRecovered<=0||!nominal.compare(start,c).eligible||!depth.compare(start,c).eligible||!Shape.preservesRegions(regions,Shape.regionalReview(c).regions)||!Accuracy.protectExterior(start,c,Skin)){reject('all original four source or body regions');continue;}
     const protectedRoles=roles.compare(c,z.removed);if(!protectedRoles.eligible){reject('protected original role pixels');continue;}
     const retainedTargets=graph.targets.filter(id=>!z.removed.includes(id)),support=Support.compare(Support.graph(start.placements,baseRoots,retainedTargets),Support.graph(rows,baseRoots,retainedTargets));if(!support.nonRegression){reject('retained original nominal support paths');continue;}
     const surfaces=clash.screen(prior.placements,rows);if(!surfaces.eligible){reject('new nonmating pinned source');continue;}
     const candidate={...c,researchPanelSwapHistory:[...(start.researchPanelSwapHistory??[]),...(start.researchPanelSwap?[start.researchPanelSwap]:[])],researchPanelSwap:{removedGroup:z.group,removedIds:z.removed,newIds,route:q.name,parentHash:report.parentHash,...flags},...flags},access=await Access.review({id:'native-stock-skin-swap-'+hash(rows).slice(0,16),placements:rows},console.log);
     if(access.report.status!==Access.complete||access.report.stats.residualParts!==0||access.report.stats.removedParts!==rows.length||access.placementHash!==hash(rows)||!same(B.parseLdr(access.chaptersLdr).inventory,access.report.nativeInventory)){reject('complete provisional extraction');continue;}
     selected={candidate,access,instructionEvidence:I.build(candidate,access,prep,mesh),summary:{starting:start.placements.length,ending:rows.length,source:src,gap:d,support,surfaces:surfaces.stats,removedIds:z.removed,newIds,newStock:q.name,partDelta:q.partDelta,chapters:access.report.chapters.length,placementHash:access.placementHash,...flags},...flags};break;
   }
   if(selected)break;
 }
 report.selected=selected?.summary??null;fs.writeFileSync(P.join(out,'report.json'),JSON.stringify(report));console.log('NATIVE_STOCK_SWAP_FRONTIER '+JSON.stringify(report));
 if(selected)fs.writeFileSync(P.join(out,'result.json'),JSON.stringify(selected));else fs.writeFileSync(P.join(out,'withheld.json'),JSON.stringify(report));
})().catch(e=>{console.error(e);process.exitCode=1});
