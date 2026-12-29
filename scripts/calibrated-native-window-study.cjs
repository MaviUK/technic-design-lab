/* Only observed RGB sources and the four extracted foreground masks
 * drive selection. Separately run all fixed-camera and CAD checks afterward. */
'use strict';
const fs=require('node:fs'),P=require('node:path'),A=require('node:assert/strict'),crypto=require('node:crypto'),F=require('./original-mesh-vehicle-fixtures'),Core=require('../car-photo-model'),Features=require('../car-feature-reference'),Mask=require('../car-observed-window-mask'),Owner=require('../car-calibrated-glass-ownership'),N=require('../car-nine-view-evaluation'),Rank=require('../car-calibrated-append-ranker'),E=require('../car-exact-source-evaluator'),Gap=require('../car-fixed-source-gap-study'),Depth=require('../car-hull-surface-depth'),Assets=require('../car-browser-native-assets'),C=require('../connections'),B=require('../cad-bridge'),Courses=require('../car-cabin-native-courses-precise'),Accuracy=require('../car-accuracy'),Skin=require('../car-exterior-skin'),Shape=require('../car-shape-review'),FV=require('../car-fascia-visibility'),Clash=require('../cad-graft-source-clash'),Access=require('../car-candidate-access'),Overlay=require('../car-cabin-overlay-courses'),Caps=require('../car-cabin-window-edge-caps');
const mode=process.env.NATIVE_WINDOW_MODE==='overlay'?'overlay':'direct',dir=process.argv[2],read=n=>JSON.parse(fs.readFileSync(P.join(dir,n+'.json'))),write=(n,o)=>fs.writeFileSync(P.join(dir,n+'.json'),JSON.stringify(o)),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),sha=x=>crypto.createHash('sha256').update(x).digest('hex'),counts=s=>s.views.map(({id,target,match,spill,uncertain})=>({id,target,match,spill,uncertain})),guard=s=>s.eligible&&s.guardedViews===4&&s.foreground?.eligible&&s.foreground.guardedViews===4&&s.unscoreableStraightOnViews===0&&s.foreground.unscoreableStraightOnViews===0,flags={physicalFitCertified:false,transparentGlassVerified:false,colourAvailabilityVerified:false,semanticRecognitionCertified:false,independentCADAccepted:false,releaseEligible:false,heldOutUsedForSelection:false};
(async()=>{
 const b=read('model'),job=read('refinement-job'),seed=read('calibrated-large-append-study'),start=seed.candidate,manifest=read('mesh-source-report').manifest,source=job.source,cams=['left','front','rear','top'].map(id=>manifest.find(m=>m.view===id&&m.usedForBuild)),prep=N.prepare(job.target,source),mesh=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(__dirname,'../cad-native-bundles',n.split('/').at(-1))))),ground=start.mount.groundPlaneStuds??0,scale=b.plan.scale.requestedRatio*.008;
 A(start&&seed.access.report.stats.residualParts===0&&seed.access.chaptersLdr&&seed.access.report.stats.removedParts===start.placements.length);A(C.validateAssembly(start.placements).ok&&B.audit(start.placements).complete&&B.verifyRoundTrip(start.placements).unchanged);
 // Re-render EXACT observed RGB references only; don't pass source mesh,
 // role-map, labels, other views or truth mask into any selector.
 const refs={},obs=Object.create(null),mapping=[['left','side','side'],['front','front','front'],['rear','rear','oppositeEnd'],['top','top','top']];
 for(const [id,view,key] of mapping){const m=manifest.find(c=>c.view===id&&c.usedForBuild),img=F.render(F.mesh(b.profile),id,{background:'studio'}),pixels={width:img.width,height:img.height,data:img.data},profile=Core.foregroundRuns.attach(Core.analyse(pixels,{view:view==='side'?'side':view==='top'?'top':'front',includeMask:true}));
  A.equal(sha(pixels.data),m.rgbaSha256);A.deepEqual(profile,source[key].profile);refs[view]={pixels,profile};obs[view]=m;}
 const paint=refs.side.profile.colour,cues=Features.inspect({...refs,paint}).features,views=mapping.map(([id,view])=>({id,...obs[view],evidence:view==='top'?{accepted:false,reason:'Native overhead glazing orientation not certified; no exposed labelled top pixels permitted.'}:Mask.expand({...refs[view],paint,cue:cues.find(c=>c.view===view&&['side-window','windscreen','rear-window'].includes(c.role)),view})}));
 if(!views[0].evidence.accepted){console.log('WITHHELD: No side window evidence.');return;}
 const side=views[0].evidence,width=side.width,bounds=refs.side.profile.bounds,xs=[];for(let i=0;i<side.mask.length;i++)if(side.mask[i])xs.push(i%width);
 const guide={windowSpanStuds:[(Math.min(...xs)-bounds.left)/bounds.width*start.dimensions.lengthStuds,(Math.max(...xs)+1-bounds.left)/bounds.width*start.dimensions.lengthStuds],plan:start.upperBodywork.plan},cabin={plan:start.bodyFirstCabin.plan};
 const owner=Owner.create(start,views,mesh,scale),rank=Rank.create(source,cams,mesh,ground,start.dimensions.lengthStuds,scale),exact=E.create(prep,mesh,ground),gap=Gap.create(prep,mesh,ground),depth=Depth.ranker(prep,mesh,ground),nominal=N.sourceEvaluator(prep),clash=Clash.create(mesh),feature=FV.create(start,prep,mesh),initial=owner.score(start),diagnostics=[],accepted=[],checkpoints=[];
 let current=start,role=initial;
 console.log('NATIVE_WINDOW_INITIAL '+JSON.stringify({parts:start.placements.length,roles:counts(initial),labeled:initial.accepted,leading:initial.partEvidence.sort((a,b)=>b.matched-a.matched).slice(0,12)}));
 // No pre-existing semantic labels are overwritten; the strict evidence
 // labels only describe previously unassigned opaque skin surfaces.
 const priorAppearance={...start.featureBodywork?.appearance,...start.fascia?.appearance,...start.cabinGlazing?.appearance,...start.endGlazing?.appearance};
 A(Object.keys(initial.appearance).every(id=>!priorAppearance[id]||priorAppearance[id]==='glass'));
 for(let pass=0;pass<4;pass++){
  const prev=current,options=Courses.proposals(prev,guide,cabin,'rgb-native-window-'+pass,{narrowVerticalGlazing:true}),row={pass,mode,parts:prev.placements.length,groups:options.groups.length,rootFamilies:options.stats,rejected:{},roleEligible:0,ranked:0,fullChecks:0,leading:[]},reject=k=>row.rejected[k]=(row.rejected[k]??0)+1,ranked=[];diagnostics.push(row);
  let groups=options.groups;
  if(mode==='overlay'){
   // First rank whole carrier candidates only by exact observed physical
   // side-pixel support. They remain body paint, not glass. Use a bounded
   // selection of diverse carriers, never the independent hold-out images.
   const carriers=[];
   for(const o of groups){if(o.view!=='side'||o.added.length+prev.placements.length>C.MAX)continue;
    const s=rank.rankAdditions(prev,o.added);if(!s.eligible)continue;
    const preview={...prev,placements:prev.placements.concat(o.added)},q=owner.score(preview,{prior:prev,retain:role.appearance,onlyIds:new Set(o.skins)}),best=q.partEvidence.sort((a,b)=>b.matched-a.matched)[0];if(best?.matched>=40)carriers.push({o,best});
   }
   const unique=new Set(),selected=[];
   carriers.sort((a,b)=>b.best.matched-a.best.matched||a.best.spill-b.best.spill);
   for(const r of carriers){const k=[r.o.part,...r.o.positions[0].map(x=>Math.round(x/2))].join(',');if(unique.has(k))continue;unique.add(k);selected.push(r);if(selected.length===16)break;}
   groups=[];
   for(const [i,c] of selected.entries())for(const o of Overlay.overlays(prev,c.o,'window-overlay-'+pass+'-'+i,{smoothTilesOnly:true})){
    groups.push(o);groups.push(...Caps.caps(prev,o,'window-edge-cap-'+pass+'-'+i+'-'+groups.length));
   }
   row.eligibleCarriers=carriers.length;row.selectedCarriers=selected.length;row.overlayGroups=groups.length;console.log('NATIVE_WINDOW_OVERLAY_OPTIONS '+JSON.stringify({pass,carriers:carriers.length,selected:selected.length,groups:groups.length}));
  }
  for(const o of groups){if(prev.placements.length+o.added.length>C.MAX){reject('capacity');continue;}
   const s=rank.rankAdditions(prev,o.added);if(!s.eligible){reject('four observed silhouette');continue;}
   const n={...prev,placements:prev.placements.concat(o.added)},q=owner.score(n,{prior:prev,retain:role.appearance,onlyIds:new Set(o.skins)}),delta=owner.compare(role,q);
   if(!delta.eligible||delta.gain<=0||!q.accepted.length){const best=q.partEvidence.sort((a,b)=>b.matched-a.matched)[0];if(best){row.leading.push({view:o.view,part:o.part,positions:o.positions,best});row.leading.sort((a,b)=>b.best.matched-a.best.matched);row.leading=row.leading.slice(0,12);}reject('no strict owner window gain');continue;}row.roleEligible++;
   const e=exact.rankAdditions(prev,o.added);if(!guard(e)||!depth.rankAdditions(prev,o.added).eligible||!gap.rankAdditions(prev,o.added).eligible){reject('exact contour/depth');continue;}ranked.push({o,s,delta,q});
  }
  row.ranked=ranked.length;ranked.sort((a,b)=>b.delta.gain-a.delta.gain||b.s.gain-a.s.gain||a.o.added.length-b.o.added.length);console.log('NATIVE_WINDOW_RANK '+JSON.stringify(row));
  for(const q of ranked.slice(0,48)){row.fullChecks++;const n=Courses.merge(prev,q.o);if(!n||!prev.placements.every((p,i)=>same(p,n.placements[i]))||!B.audit(n.placements).complete||!B.verifyRoundTrip(n.placements).unchanged){reject('native assembly');continue;}
   if(!rank.compare(prev,n).eligible||!rank.compare(start,n).eligible||!guard(exact.compare(prev,n))||!guard(exact.compare(start,n))||!depth.compare(prev,n).eligible||!depth.compare(start,n).eligible||!gap.compare(prev,n).eligible||!gap.compare(start,n).eligible||!nominal.compare(prev,n).eligible||!Accuracy.protectExterior(prev,n,Skin)||!Accuracy.protectExterior(start,n,Skin)||!Shape.preservesRegions(Shape.regionalReview(prev).regions,Shape.regionalReview(n).regions)||!feature.compare(n).eligible||!FV.create(prev,prep,mesh).compare(n).eligible){reject('complete geometry/feature');continue;}
   const cl=clash.screen(prev.placements,n.placements);if(!cl.eligible){reject('source clash');continue;}
   // Full projection recomputed without the incremental seed.
   const r=owner.score(n,{retain:role.appearance,onlyIds:new Set(q.o.skins)}),delta=owner.compare(role,r);A.deepEqual(delta,q.delta);A.deepEqual(r.appearance,q.q.appearance);
   if(!delta.eligible||!owner.compare(initial,r).eligible||delta.gain<=0){reject('full owner nonregression');continue;}
   current=n;role=r;checkpoints.push({layout:n,role:r});accepted.push({view:q.o.view,part:q.o.part,positions:q.o.positions,parts:n.placements.length,added:q.o.added.length,roots:q.o.roots,roleGain:delta,labels:r.accepted,sourceClash:cl});console.log('NATIVE_WINDOW_ACCEPT '+JSON.stringify({parts:n.placements.length,role:counts(r),gain:delta.gain,added:q.o.added.length}));break;
  }
  if(current===prev)break;
 }
 const report={schema:'technic-calibrated-native-window-v1',mode,start,result:current,sourceMasks:views.map(v=>({id:v.id,accepted:v.evidence.accepted,count:v.evidence.count,reason:v.evidence.reason})),guide,originalRoles:counts(initial),finalRoles:counts(role),appearance:role.appearance,comparison:owner.compare(initial,role),accepted,diagnostics,...flags};write('calibrated-window-overhead-'+mode+'-provisional',report);
 const accessTrials=[];let choice=null;
 for(let i=checkpoints.length-1;i>=0;i--){const q=checkpoints[i],a=await Access.review({id:'calibrated-native-window-'+b.profile+'-'+i,placements:q.layout.placements},console.log),row={parts:q.layout.placements.length,residual:a.report.stats.residualParts,chapters:a.report.chapters.length,complete:a.report.stats.residualParts===0&&!!a.chaptersLdr};accessTrials.push(row);console.log('NATIVE_WINDOW_ACCESS '+JSON.stringify(row));if(row.complete){A.equal(a.report.stats.removedParts,q.layout.placements.length);choice={...q,access:a,index:i};break;}}
 if(!choice){write('calibrated-window-overhead-'+mode+'-withheld',{...report,accessTrials});console.log('NATIVE_WINDOW_WITHHELD '+JSON.stringify({parts:start.placements.length,geometryGroups:accepted.length,labels:initial.accepted.length,...flags}));return;}
 const result={...choice.layout,cabinGlazing:{...choice.layout.cabinGlazing,appearance:{...choice.layout.cabinGlazing?.appearance,...choice.role.appearance},researchOpaquePreviewOnly:true,transparentGlassVerified:false,colourAvailabilityVerified:false}};
 const final={...report,result,candidate:result,accepted:accepted.slice(0,choice.index+1),finalRoles:counts(choice.role),appearance:choice.role.appearance,comparison:owner.compare(initial,choice.role),accessTrials,access:choice.access,sourceComparison:rank.compare(start,result)};
 A(final.comparison.eligible&&final.comparison.gain>0&&final.sourceComparison.eligible);write('calibrated-window-overhead-'+mode+'-study',final);fs.writeFileSync(P.join(dir,'calibrated-window-overhead-'+mode+'-chapters.ldr'),choice.access.chaptersLdr);console.log('NATIVE_WINDOW_FINAL '+JSON.stringify({parts:result.placements.length,roles:final.finalRoles,chapters:choice.access.report.chapters.length,...flags}));
})().catch(e=>{console.error(e);process.exitCode=1});
