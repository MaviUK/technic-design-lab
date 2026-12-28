/* Native mirror-paired side windows with fully seated body-coloured edge trim.
 * A source-visible window tile is retained only if adding actual trim preserves
 * every existing role and exact silhouette. No projection-only masks or relaxed gates. */
'use strict';
const fs=require('node:fs'),P=require('node:path'),A=require('node:assert/strict'),crypto=require('node:crypto'),N=require('../car-nine-view-evaluation'),Guard=require('../car-cabin-role-depth-guard'),Role=require('../car-reviewed-role-projection'),Assets=require('../car-browser-native-assets'),E=require('../car-exact-source-evaluator'),Courses=require('../car-cabin-native-courses-precise'),Overlay=require('../car-cabin-overlay-courses'),Caps=require('../car-cabin-window-edge-caps'),C=require('../connections'),Clash=require('../cad-graft-source-clash'),B=require('../cad-bridge'),Accuracy=require('../car-accuracy'),Skin=require('../car-exterior-skin'),Shape=require('../car-shape-review'),FV=require('../car-fascia-visibility'),Access=require('../car-candidate-access');
const dir=process.argv[2],file=n=>P.join(dir,n),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),flags={releaseEligible:false,physicalFitCertified:false,independentCADAccepted:false,calibrated:false,overheadMissing:true,transparentGlassVerified:false,colourAvailabilityVerified:false},guard=s=>s.eligible&&s.guardedViews===3&&s.unscoreableStraightOnViews===0&&s.foreground?.eligible&&s.foreground.guardedViews===3&&s.foreground.unscoreableStraightOnViews===0,glass=r=>r.views.filter(v=>v.role==='glass').map(v=>[v.view,v.matchedPixels]);
(async()=>{
 const b=JSON.parse(fs.readFileSync(file('real-provisional-build.json'))),a=JSON.parse(fs.readFileSync(file('real-role-annotations.json'))),s=JSON.parse(fs.readFileSync(file('real-native-smooth-cabin-study.json'))),start=s.result;
 A.equal(start.placements.length,412);A(s.accepted.length===1&&s.narrowVerticalTiles&&s.sourceComparison.eligible&&s.comparison.eligible&&s.access.report.stats.residualParts===0);for(const v of a.views)A.equal(crypto.createHash('sha256').update(fs.readFileSync(file(v.view+'.rgba'))).digest('hex'),v.sourceSha256);
 const prepared=N.prepare(b.target,b.source),meshes=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(__dirname,'../cad-native-bundles',n.split('/').at(-1))))),depth=Guard.create(b.base,b.source,a,s.guide,prepared),ground=start.mount.groundPlaneStuds,r=Role.create(prepared,b.source,a,meshes,ground,{orientationStrict:true,cabinDepthGuard:depth,narrowVerticalGlazing:true,narrowVerticalTiles:true}),exact=E.create(prepared,meshes,ground),nominal=N.sourceEvaluator(prepared),clash=Clash.create(meshes),fv=FV.create(start,prepared,meshes),initial=r.score(start,s.roleMap),orig=r.choose(b.result);
 A.deepEqual(initial,s.finalRole);let current=start,map=s.roleMap,score=initial,access=s.access;const accepted=[],diagnostics=[];
 for(let pass=0;pass<3;pass++){
  const prev=current,byPrev=FV.create(prev,prepared,meshes),coarse=Courses.proposals(prev,s.guide,depth,'edge-carrier-'+pass,{narrowVerticalGlazing:true}).groups.filter(q=>q.view==='side'),row={pass,starting:prev.placements.length,coarse:coarse.length,carrierEligible:0,tileCandidates:0,precisionEligible:0,capCandidates:0,capRoleEligible:0,fullChecks:0,rejected:{},sample:[]};diagnostics.push(row);const reject=k=>row.rejected[k]=(row.rejected[k]??0)+1,ranked=[];
  for(const q of coarse){
   if(prev.placements.length+q.added.length+4>C.MAX){reject('capacity');continue;}
   const preview={...prev,placements:prev.placements.concat(q.added)};r.primeAppend(prev,preview);
   if(!r.partEvidence(preview,new Set(q.skins)).some(t=>t.roles.glass>=4)){reject('carrier not source-visible');continue;}
   if(!Courses.merge(prev,q)||!guard(exact.rankAdditions(prev,q.added))){reject('carrier roots or silhouette');continue;}
   row.carrierEligible++;
   const ops=Overlay.overlays(prev,q,'edge-tile-'+pass+'-'+row.carrierEligible,{smoothTilesOnly:true});
   for(const o of ops){
    row.tileCandidates++;if(prev.placements.length+o.added.length+2>C.MAX){reject('capacity');continue;}
    const n={...prev,placements:prev.placements.concat(o.added)};r.primeAppend(prev,n);
    if(!r.partEvidence(n,new Set(o.skins)).some(t=>t.glassPrecision>=.70&&t.roles.glass>=4))continue;
    const noCap=r.choose(n,{retain:map,onlyIds:new Set(o.skins)}),without=r.compare(score,noCap.result),side=without.rows.find(v=>v.view==='left'&&v.role==='glass');
    // Target the diagnosed problem, not an arbitrary cosmetic part: only a
    // useful side window whose sole role regression is the front glass edge.
    if(side.nextMatched<=side.priorMatched||without.eligible||without.rows.filter(v=>!v.eligible).some(v=>v.view!=='front'||v.role!=='glass'||v.nextMatched!==v.priorMatched||v.nextOutside<=v.priorOutside))continue;
    row.precisionEligible++;
    for(const cap of Caps.caps(prev,o,'edge-cap-'+pass+'-'+row.precisionEligible)){
     row.capCandidates++;const m={...prev,placements:prev.placements.concat(cap.added)};r.primeAppend(prev,m);const assigned=r.choose(m,{retain:map,onlyIds:new Set(cap.skins)}),comparison=r.compare(score,assigned.result),src=exact.rankAdditions(prev,cap.added),left=comparison.rows.find(v=>v.view==='left'&&v.role==='glass');
     if(!comparison.eligible||left.nextMatched<=left.priorMatched||!guard(src)||!r.compare(initial,assigned.result).eligible||!r.compare(orig.result,assigned.result).eligible){reject('complete role/source rank');continue;}
     row.capRoleEligible++;ranked.push({cap,assigned,comparison,src,without});
    }
   }
  }
  ranked.sort((a,b)=>b.comparison.gain-a.comparison.gain||b.src.gain-a.src.gain||a.cap.added.length-b.cap.added.length||a.cap.skins[0].localeCompare(b.cap.skins[0]));row.sample=ranked.slice(0,8).map(q=>({positions:q.cap.positions,caps:q.cap.capPositions,part:q.cap.capPart,glassGain:q.comparison.gain,sourceGain:q.src.gain}));
  console.log('EDGE_CAP_RANK '+JSON.stringify(row));
  for(const q of ranked.slice(0,24)){
   row.fullChecks++;const o=q.cap,n=Courses.merge(prev,o);if(!n||!prev.placements.every((v,i)=>same(v,n.placements[i]))||!B.audit(n.placements).complete||!B.verifyRoundTrip(n.placements).unchanged){reject('nominal/native identity');continue;}
   const fixed=[exact.compare(prev,n),exact.compare(start,n),exact.compare(b.result,n)];if(!fixed.every(guard)||!nominal.compare(prev,n).eligible||!nominal.compare(start,n).eligible){reject('complete fixed source');continue;}
   if(!Accuracy.protectExterior(prev,n,Skin)||!Accuracy.protectExterior(start,n,Skin)||!Shape.preservesRegions(Shape.regionalReview(prev).regions,Shape.regionalReview(n).regions)||!Shape.preservesRegions(Shape.regionalReview(start).regions,Shape.regionalReview(n).regions)||!fv.compare(n).eligible||!byPrev.compare(n).eligible){reject('protected regions/features');continue;}
   const sourceClash=clash.screen(prev.placements,n.placements);if(!sourceClash.eligible){reject('changed source triangle intersection');continue;}
   const final=r.score(n,q.assigned.roleMap);if(!same(final,q.assigned.result)||!r.compare(score,final).eligible){reject('exact role parity');continue;}
   const review=await Access.review({id:'edge-cap-'+pass,placements:n.placements},console.log);if(review.report.stats.residualParts||!review.chaptersLdr){reject('instruction replay');continue;}
   const item={pass,part:o.part,capPart:o.capPart,view:'side',positions:o.positions,capPositions:o.capPositions,capIds:o.capIds,carrierRoots:o.rootCount,windowContacts:o.overlayContacts,capContacts:o.capContacts,capCosmeticOnly:o.cosmeticOnly,added:o.added.length,parts:n.placements.length,glassGain:q.comparison.gain,uncappedFrontRegression:q.without.rows.find(v=>!v.eligible),exactRole:q.comparison,source:fixed[0],sourceClash,chapters:review.report.chapters.length};
   current=n;map=q.assigned.roleMap;score=final;access=review;accepted.push(item);console.log('EDGE_CAP_ACCEPT '+JSON.stringify({parts:item.parts,added:item.added,capPart:item.capPart,glassGain:item.glassGain,carrierRoots:item.carrierRoots,windowContacts:item.windowContacts,capContacts:item.capContacts,chapters:item.chapters}));break;
  }
  if(current===prev)break;
 }
 const out={schema:'technic-real-native-cabin-edge-cap-study-v1',narrowVerticalGlazing:true,narrowVerticalTiles:true,start,result:current,guide:s.guide,cabinPlan:s.cabinPlan,source:b.source,target:b.target,initialRole:initial,initialRoleMap:s.roleMap,finalRole:score,roleMap:map,accepted,diagnostics,access,sourceComparison:exact.compare(start,current),comparison:r.compare(initial,score),...flags};
 A(guard(out.sourceComparison)&&out.comparison.eligible&&access.report.stats.residualParts===0&&access.chaptersLdr);
 fs.writeFileSync(file('real-native-cabin-edge-cap-study.json'),JSON.stringify(out));fs.writeFileSync(file('real-native-cabin-edge-cap-study.ldr'),B.exportModel(current.placements).ldr);fs.writeFileSync(file('real-native-cabin-edge-cap-chapters.ldr'),access.chaptersLdr);
 console.log('EDGE_CAP_FINAL '+JSON.stringify({parts:current.placements.length,initial:glass(initial),final:glass(score),accepted:accepted.length,source:out.sourceComparison.foreground.views,chapters:access.report.chapters.length,...flags}));
})().catch(e=>{console.error(e);process.exitCode=1});
