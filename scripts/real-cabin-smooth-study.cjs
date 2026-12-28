/* Research-only source-visible two-level glazing study on the exact prior using smooth dual-seated 1×2 tiles.
 * Ranking may use a weak uncommitted carrier. The final candidate must
 * independently clear every original source, geometry and access check. */
'use strict';
const fs=require('node:fs'),P=require('node:path'),A=require('node:assert/strict'),crypto=require('node:crypto'),N=require('../car-nine-view-evaluation'),Role=require('../car-reviewed-role-projection'),Guard=require('../car-cabin-role-depth-guard'),E=require('../car-exact-source-evaluator'),Assets=require('../car-browser-native-assets'),B=require('../cad-bridge'),C=require('../connections'),Accuracy=require('../car-accuracy'),Skin=require('../car-exterior-skin'),Shape=require('../car-shape-review'),Clash=require('../cad-graft-source-clash'),Access=require('../car-candidate-access'),Courses=require('../car-cabin-native-courses-precise'),Overlay=require('../car-cabin-overlay-courses'),Editor=require('../editor-model'),FV=require('../car-fascia-visibility');
const dir=process.argv[2],file=n=>P.join(dir,n),flags={releaseEligible:false,physicalFitCertified:false,independentCADAccepted:false,calibrated:false,overheadMissing:true,transparentGlassVerified:false,colourAvailabilityVerified:false};
const counts=s=>Object.fromEntries(s.views.filter(v=>v.role==='glass').map(v=>[v.view,v.matchedPixels])),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
(async()=>{
 const b=JSON.parse(fs.readFileSync(file('real-provisional-build.json'))),a=JSON.parse(fs.readFileSync(file('real-role-annotations.json'))),s=JSON.parse(fs.readFileSync(file('real-native-narrow-cabin-course-study.json')));
 A(s.narrowVerticalGlazing&&s.accepted.length&&s.comparison.eligible&&s.sourceComparison.eligible);A.equal(s.result.placements.length,410);A.equal(s.accepted[0].glassGain,140);A(s.access.report.stats.residualParts===0&&s.access.chaptersLdr);
 for(const v of a.views)A.equal(crypto.createHash('sha256').update(fs.readFileSync(file(v.view+'.rgba'))).digest('hex'),v.sourceSha256);
 const prepared=N.prepare(b.target,b.source),meshes=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(__dirname,'../cad-native-bundles',n.split('/').at(-1))))),ground=b.base.mount.groundPlaneStuds??0,guard=Guard.create(b.base,b.source,a,s.guide,prepared),oldRole=Role.create(prepared,b.source,a,meshes,ground,{orientationStrict:true,cabinDepthGuard:guard,narrowVerticalGlazing:true}),role=Role.create(prepared,b.source,a,meshes,ground,{orientationStrict:true,cabinDepthGuard:guard,narrowVerticalGlazing:true,narrowVerticalTiles:true}),exact=E.create(prepared,meshes,ground),nominal=N.sourceEvaluator(prepared),clash=Clash.create(meshes);
 const start=s.result,initial=role.score(start,s.roleMap),original=role.choose(b.result),features=FV.create(start,prepared,meshes),diagnostic=[],accepted=[];A.deepEqual(oldRole.score(start,s.roleMap),s.finalRole);A.deepEqual(initial.views,s.finalRole.views);A.notEqual(initial.fixedHash,s.finalRole.fixedHash);let current=start,roleMap=s.roleMap,roleScore=initial,access=s.access;
 for(let pass=0;pass<3;pass++){
  const prior=current,options=Courses.proposals(prior,s.guide,guard,'carrier-'+pass,{narrowVerticalGlazing:true}),row={pass,starting:prior.placements.length,coarseCandidates:options.groups.length,visibleCarrierRanked:0,carrierFullChecks:0,carriersSelected:0,overlayCandidates:0,directTileCandidates:0,overlayRoleEligible:0,maxTilePrecision:0,topTileEvidence:[],fullChecks:0,rejected:{},selected:[]},reject=r=>{row.rejected[r]=(row.rejected[r]??0)+1;};diagnostic.push(row);
  const carriers=[];
  // Rank prospective carriers, not accepted glazing. No threshold change.
  for(const o of options.groups){
   if(prior.placements.length+o.added.length+2>Editor.MAX){reject('capacity');continue;}
   const preview={...prior,placements:prior.placements.concat(o.added)};let ev;
   try{role.primeAppend(prior,preview);ev=role.partEvidence(preview,new Set(o.skins)).sort((a,b)=>b.glassPrecision-a.glassPrecision||b.roles.glass-a.roles.glass)[0];}catch{reject('carrier source projection');continue;}
   if(!ev||ev.roles.glass<4){reject('no guide-visible carrier');continue;}
   const p=o.positions[0],bucket=o.view+'|'+Math.floor((o.view==='side'?p[0]:Math.abs(p[2]))/4)+'|'+Math.round(p[1]);
   carriers.push({o,ev,bucket,value:ev.glassPrecision+.001*Math.min(ev.roles.glass,100)});
  }
  carriers.sort((a,b)=>b.value-a.value||a.o.added.length-b.o.added.length||a.o.skins[0].localeCompare(b.o.skins[0]));row.visibleCarrierRanked=carriers.length;
  const selected=[],buckets=new Map(),byView={side:0,front:0,rear:0};
  for(const q of carriers){if(selected.length>=36)break;if((buckets.get(q.bucket)??0)>=3||byView[q.o.view]>=(q.o.view==='side'?22:8))continue;row.carrierFullChecks++;
   // This geometry is never published on its own. Early exact nominal checks
   // avoid spending time on carriers with inaccessible or conflicting roots.
   const x=Courses.merge(prior,q.o);if(!x){reject('invalid carrier root or assembly');continue;}
   const score=exact.rankAdditions(prior,q.o.added);if(!score.eligible){reject('carrier silhouette');continue;}
   if(!B.audit(q.o.added).complete)continue;
   selected.push(q);buckets.set(q.bucket,(buckets.get(q.bucket)??0)+1);byView[q.o.view]++;
  }
  row.carriersSelected=selected.length;row.selected=selected.map(x=>({view:x.o.view,part:x.o.part,positions:x.o.positions,visible:x.ev.visible,hit:x.ev.roles.glass,precision:x.ev.glassPrecision}));
  const ranked=[],evidence=[];
  const consider=(o,mode)=>{
   if(prior.placements.length+o.added.length>Editor.MAX){reject('capacity');return;}
   const preview={...prior,placements:prior.placements.concat(o.added)};let assigned,rg;
   try{role.primeAppend(prior,preview);const parts=role.partEvidence(preview,new Set(o.skins));for(const t of parts)if(t.roles.glass) evidence.push({mode,view:o.view,part:t.part,positions:o.positions,visible:t.visible,hit:t.roles.glass,precision:t.glassPrecision});assigned=role.choose(preview,{retain:roleMap,onlyIds:new Set(o.skins)});rg=role.compare(roleScore,assigned.result);}catch{reject('tile owner projection');return;}
   const glass=counts(assigned.result),old=counts(roleScore),view=o.view==='side'?'left':o.view;
   if(!rg.eligible||!assigned.accepted.some(v=>v.role==='glass')||glass[view]<=old[view]){reject('no exact visible role gain');return;}
   const source=exact.rankAdditions(prior,o.added);if(!source.eligible){reject('tile silhouette');return;}
   row.overlayRoleEligible++;ranked.push({o,mode,rg,glassGain:glass[view]-old[view],sourceGain:source.gain});
  };
  const direct=Courses.proposals(prior,s.guide,guard,'smooth-direct-'+pass,{narrowVerticalGlazing:true,smoothTilesOnly:true}).groups;
  row.directTileCandidates=direct.length;for(const o of direct)consider(o,'direct-tile');
  for(const [i,q] of selected.entries()){
   const groups=Overlay.overlays(prior,q.o,'smooth-overlay-'+pass+'-'+i,{smoothTilesOnly:true});row.overlayCandidates+=groups.length;
   for(const o of groups)consider(o,'carrier-tile');
  }
  evidence.sort((a,b)=>b.precision-a.precision||b.hit-a.hit||a.view.localeCompare(b.view));
  row.topTileEvidence=evidence.slice(0,8);row.maxTilePrecision=evidence[0]?.precision??0;
  ranked.sort((a,b)=>b.glassGain-a.glassGain||b.rg.gain-a.rg.gain||b.sourceGain-a.sourceGain||a.o.added.length-b.o.added.length);
  console.log('CABIN_SMOOTH_RANK '+JSON.stringify({...row,leading:ranked.slice(0,6).map(q=>({view:q.o.view,part:q.o.part,carrier:q.o.carrierPart,positions:q.o.positions,glassGain:q.glassGain,sourceGain:q.sourceGain}))}));
  for(const q of ranked.slice(0,48)){
   row.fullChecks++;const o=q.o,n=Courses.merge(prior,o);if(!n){reject('final exact roots or assembly');continue;}
   if(!B.audit(n.placements).complete||!B.verifyRoundTrip(n.placements).unchanged||!prior.placements.every((v,i)=>same(v,n.placements[i]))){reject('source audit or identity');continue;}
   const fixed=[exact.compare(prior,n),exact.compare(start,n),exact.compare(s.start,n),exact.compare(b.result,n)];if(!fixed.every(v=>v.eligible&&v.guardedViews===3&&v.foreground?.eligible&&v.foreground.guardedViews===3)||!nominal.compare(prior,n).eligible||!nominal.compare(start,n).eligible){reject('complete fixed source mask');continue;}
   if(!Accuracy.protectExterior(prior,n,Skin)||!Shape.preservesRegions(Shape.regionalReview(prior).regions,Shape.regionalReview(n).regions)||!features.compare(n).eligible){reject('protected geometry or detail');continue;}
   const screening=clash.screen(prior.placements,n.placements);if(!screening.eligible){reject('changed source triangle intersection');continue;}
   const assigned=role.choose(n,{retain:roleMap,onlyIds:new Set(o.skins)}),rg=role.compare(roleScore,assigned.result);if(!rg.eligible||!role.compare(original.result,assigned.result).eligible||rg.gain!==q.rg.gain){reject('complete exact role parity');continue;}
   const review=await Access.review({id:'native-smooth-tile-'+pass,placements:n.placements},console.log);if(review.report.stats.residualParts||!review.chaptersLdr){reject('instruction replay');continue;}
   // All carrier and overlay parts are exact native components; role labels
   // apply only to independently visible upper-surface parts.
   current=n;roleMap=assigned.roleMap;roleScore=assigned.result;access=review;
   const item={mode:q.mode,view:o.view,carrierPart:o.carrierPart??null,part:o.part,carrierPositions:o.carrierPositions??[],positions:o.positions,added:o.added.length,carrierRoots:o.rootCount,overlayContacts:o.overlayContacts??null,roleGain:rg.gain,glassGain:q.glassGain,labels:assigned.accepted,sourceComparison:fixed[0],sourceClash:screening,chapters:review.report.chapters.length};accepted.push(item);
   console.log('CABIN_SMOOTH_ACCEPT '+JSON.stringify({parts:n.placements.length,...item,sourceClash:screening.stats}));break;
  }
  if(current===prior)break;
 }
 const result={schema:'technic-real-native-smooth-cabin-study-v1',narrowVerticalGlazing:true,narrowVerticalTiles:true,start,result:current,guide:s.guide,cabinPlan:s.cabinPlan,source:b.source,target:b.target,initialRole:initial,initialRoleMap:s.roleMap,finalRole:roleScore,roleMap,accepted,diagnostic,access,sourceComparison:exact.compare(start,current),comparison:role.compare(initial,roleScore),...flags};
 A(result.sourceComparison.eligible&&result.sourceComparison.foreground.eligible&&result.sourceComparison.guardedViews===3&&result.comparison.eligible);A(result.access.report.stats.residualParts===0&&result.access.chaptersLdr);
 fs.writeFileSync(file('real-native-smooth-cabin-study.json'),JSON.stringify(result));fs.writeFileSync(file('real-native-smooth-cabin-study.ldr'),B.exportModel(current.placements).ldr);fs.writeFileSync(file('real-native-smooth-cabin-chapters.ldr'),access.chaptersLdr);
 console.log('CABIN_SMOOTH_FINAL '+JSON.stringify({parts:current.placements.length,initial:counts(initial),final:counts(roleScore),accepted:accepted.length,source:result.sourceComparison.foreground.views,...flags}));
})().catch(e=>{console.error(e);process.exitCode=1});
