/* Research-only real-photo detail coverage directly from existing stud
 * owners; every accepted tile is exactly two-seated and mirror-paired.
 * Source, prior role, gap, geometry and access guards remain in force. */
'use strict';
const fs=require('node:fs'),P=require('node:path'),A=require('node:assert/strict'),crypto=require('node:crypto'),N=require('../car-nine-view-evaluation'),Role=require('../car-reviewed-role-projection'),Guard=require('../car-cabin-role-depth-guard'),Assets=require('../car-browser-native-assets'),E=require('../car-exact-source-evaluator'),Gap=require('../car-fixed-source-gap-study'),Tiles=require('../car-native-direct-detail-tiles'),B=require('../cad-bridge'),C=require('../connections'),Clash=require('../cad-graft-source-clash'),Access=require('../car-candidate-access'),Accuracy=require('../car-accuracy'),Skin=require('../car-exterior-skin'),Shape=require('../car-shape-review'),FV=require('../car-fascia-visibility');
const dir=process.argv[2],file=n=>P.join(dir,n),read=n=>JSON.parse(fs.readFileSync(file(n+'.json'))),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),flags={releaseEligible:false,physicalFitCertified:false,independentCADAccepted:false,calibrated:false,overheadMissing:true,colourAvailabilityVerified:false,transparentGlassVerified:false};
const guard=s=>s.eligible&&s.guardedViews===3&&s.foreground?.eligible&&s.foreground.guardedViews===3&&s.unscoreableStraightOnViews===0&&s.foreground.unscoreableStraightOnViews===0,noSpill=(a,b)=>a.views.length===b.views.length&&a.views.every((v,i)=>v.view===b.views[i].view&&v.role===b.views[i].role&&b.views[i].outsidePixels<=v.outsidePixels);
(async()=>{
 const b=read('real-provisional-build'),a=read('real-role-annotations'),s=read('real-terminal-plate-partition-study'),start=s.result;
 A.equal(start.placements.length,601);A(s.comparison.eligible&&s.strictNoNewOutsidePixels&&s.sourceComparison.eligible&&s.access.report.stats.residualParts===0);
 for(const f of a.views)A.equal(crypto.createHash('sha256').update(fs.readFileSync(file(f.view+'.rgba'))).digest('hex'),f.sourceSha256);
 const prepared=N.prepare(s.target,s.source),mesh=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(__dirname,'../cad-native-bundles',n.split('/').at(-1))))),ground=start.mount.groundPlaneStuds??0,d=Guard.create(b.base,s.source,a,s.guide,prepared),role=Role.create(prepared,s.source,a,mesh,ground,{orientationStrict:true,cabinDepthGuard:d,narrowVerticalGlazing:true,narrowVerticalTiles:true}),exact=E.create(prepared,mesh,ground),gap=Gap.create(prepared,mesh,ground),nominal=N.sourceEvaluator(prepared),clash=Clash.create(mesh),feature=FV.create(start,prepared,mesh),initial=role.score(start,s.roleMap);A.deepEqual(initial,s.finalRole);
 let current=start,map=s.roleMap,score=initial,access=s.access,accepted=[],diagnostics=[];
 for(let pass=0;pass<8;pass++){
  const prev=current,groups=Tiles.proposals(prev,'direct-tile-'+pass),ranked=[],row={pass,parts:prev.placements.length,groups:groups.length,roleRanked:0,fullChecks:0,rejected:{},leading:[]};diagnostics.push(row);const reject=k=>row.rejected[k]=(row.rejected[k]??0)+1;
  for(const o of groups){
   if(prev.placements.length+o.added.length>C.MAX){reject('capacity');continue;}
   const preview=Tiles.preview(prev,o);let assigned,change;
   try{
    role.primeAppend(prev,preview);
    const proposed=role.choose(preview,{retain:map,onlyIds:new Set(o.skins)}),unassigned=role.score(preview,map),kept=[],nextMap={...map};
    // A part's visible edge in an unrelated view is not meaningful fascia or glazing.
    for(const v of proposed.accepted){
     const p=o.added.find(p=>p.id===v.id),normal=C.place(p).sockets[0].normal,one=role.score(preview,{...map,[v.id]:v.role});
     const gains=one.views.filter((r,i)=>r.role===v.role&&r.matchedPixels>unassigned.views[i].matchedPixels);
     if(!gains.length||gains.some(r=>{const f=prepared.frames.find(f=>f.pose.id===r.view);return !f||normal.reduce((n,x,i)=>n+x*f.n[i],0)<.9||(v.role==='grille'&&r.view!=='front');})){reject('edge-only or misoriented role');continue;}
     nextMap[v.id]=v.role;kept.push({...v,alignedViews:gains.map(r=>r.view)});
    }
    assigned={roleMap:nextMap,accepted:kept,result:role.score(preview,nextMap)};change=role.compare(score,assigned.result);
   }catch(e){reject('role projection');continue;}
   if(!change.eligible||change.gain<=0||!noSpill(score,assigned.result)||!noSpill(initial,assigned.result)||!assigned.accepted.length){reject('no gain or role spill');continue;}
   const source=exact.rankAdditions(prev,o.added),g=gap.rankAdditions(prev,o.added);
   if(!guard(source)||!g.eligible){reject('fixed source or gap');continue;}
   row.roleRanked++;ranked.push({o,assigned,change,source,g});
  }
  ranked.sort((a,b)=>b.change.gain-a.change.gain||b.g.deepRecovered-a.g.deepRecovered||b.source.gain-a.source.gain||a.o.added.length-b.o.added.length||a.o.skins[0].localeCompare(b.o.skins[0]));row.leading=ranked.slice(0,12).map(q=>({positions:q.o.positions,labels:q.assigned.accepted,gain:q.change.gain,sourceGain:q.source.gain,roots:q.o.roots}));console.log('DIRECT_TILE_RANK '+JSON.stringify(row));
  for(const q of ranked.slice(0,48)){
   row.fullChecks++;const o=q.o,n=Tiles.merge(prev,o);
   if(!n||!B.audit(n.placements).complete||!B.verifyRoundTrip(n.placements).unchanged||!prev.placements.every((p,i)=>same(p,n.placements[i]))){reject('native inventory or exact existing roots');continue;}
   if(!Accuracy.protectExterior(start,n,Skin)||!Accuracy.protectExterior(prev,n,Skin)||!Shape.preservesRegions(Shape.regionalReview(start).regions,Shape.regionalReview(n).regions)||!Shape.preservesRegions(Shape.regionalReview(prev).regions,Shape.regionalReview(n).regions)||!feature.compare(n).eligible||!FV.create(prev,prepared,mesh).compare(n).eligible){reject('retained exterior or cue floor');continue;}
   const fixed=exact.compare(prev,n),g=gap.compare(prev,n);if(!guard(fixed)||!guard(exact.compare(start,n))||!g.eligible||!gap.compare(start,n).eligible||!nominal.compare(prev,n).eligible){reject('complete source or gap');continue;}
   const sc=clash.screen(prev.placements,n.placements);if(!sc.eligible){reject('native source triangle intersection');continue;}
   const check=role.score(n,q.assigned.roleMap);if(!same(check,q.assigned.result)||!noSpill(score,check)||!noSpill(initial,check)||!role.compare(initial,check).eligible){reject('exact role parity');continue;}
   const review=await Access.review({id:'direct-native-tile-'+pass,placements:n.placements},console.log);if(review.report.stats.residualParts||!review.chaptersLdr){reject('incomplete instruction replay');continue;}
   current=n;score=check;map=q.assigned.roleMap;access=review;const item={pass,parts:current.placements.length,added:o.added,roots:o.roots,labels:q.assigned.accepted,roleGain:q.change.gain,source:fixed,gap:g,sourceClash:sc,chapters:review.report.chapters.length,noNewOutsidePixels:true};accepted.push(item);console.log('DIRECT_TILE_ACCEPT '+JSON.stringify({pass,parts:item.parts,roleGain:item.roleGain,labels:item.labels,chapters:item.chapters}));break;
  }
  if(current===prev)break;
 }
 const report={schema:'technic-real-direct-native-tile-study-v1',narrowVerticalGlazing:true,narrowVerticalTiles:true,start,result:current,guide:s.guide,cabinPlan:s.cabinPlan,source:s.source,target:s.target,initialRole:initial,initialRoleMap:s.roleMap,finalRole:score,roleMap:map,accepted,diagnostics,access,gapComparison:gap.compare(start,current),sourceComparison:exact.compare(start,current),comparison:role.compare(initial,score),strictNoNewOutsidePixels:noSpill(initial,score),faceAlignedRoleEvidence:true,...flags};
 A(report.comparison.eligible&&report.strictNoNewOutsidePixels&&guard(report.sourceComparison)&&report.gapComparison.eligible&&access.report.stats.residualParts===0);
 fs.writeFileSync(file('real-direct-native-tile-study.json'),JSON.stringify(report));fs.writeFileSync(file('real-direct-native-tile-study.ldr'),B.exportModel(current.placements).ldr);fs.writeFileSync(file('real-direct-native-tile-chapters.ldr'),access.chaptersLdr);
 console.log('DIRECT_TILE_FINAL '+JSON.stringify({parts:current.placements.length,from:start.placements.length,gain:report.comparison.gain,accepted:accepted.map(x=>({parts:x.parts,roleGain:x.roleGain,labels:x.labels,chapters:x.chapters})),views:score.views.filter(v=>v.targetPixels).map(v=>[v.view,v.role,v.matchedPixels,v.outsidePixels]),source:report.sourceComparison.foreground.views,...flags}));
})().catch(e=>{console.error(e);process.exitCode=1});
