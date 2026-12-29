/* Research-only known-camera control of the existing original connected
 * contour generators. Both normalized source and exact physical camera
 * constraints are required; the three holdouts stay outside selection. */
'use strict';
const fs=require('node:fs'),P=require('node:path'),A=require('node:assert/strict'),N=require('../car-nine-view-evaluation'),Rank=require('../car-calibrated-append-ranker'),E=require('../car-exact-source-evaluator'),Gap=require('../car-fixed-source-gap-study'),Depth=require('../car-hull-surface-depth'),Assets=require('../car-browser-native-assets'),C=require('../connections'),B=require('../cad-bridge'),Body=require('../car-scale-bodywork'),Accuracy=require('../car-accuracy'),Skin=require('../car-exterior-skin'),Shape=require('../car-shape-review'),FV=require('../car-fascia-visibility'),Clash=require('../cad-graft-source-clash'),Access=require('../car-candidate-access'),Roof=require('../car-roof-skin'),Windows=require('../car-cabin-glazing'),Repeat=require('../car-large-body-repeat');
const dir=process.argv[2],read=n=>JSON.parse(fs.readFileSync(P.join(dir,n+'.json'))),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),guard=s=>s.eligible&&s.guardedViews===4&&s.foreground?.eligible&&s.foreground.guardedViews===4&&s.unscoreableStraightOnViews===0&&s.foreground.unscoreableStraightOnViews===0,flags={physicalFitCertified:false,independentCADAccepted:false,releaseEligible:false,heldOutUsedForSelection:false};
const stages=[['widerRoof','refineWiderRoof'],['widerDecks','refineWiderDecks'],['flankSkin','refineFlanks'],['exteriorSkin','refine'],['crossSectionSkin','refineCrossSections'],['sideRelaySkin','refineRelays'],['surfaceExtension','refineExtensions'],['halfPinSkin','refineHalfPins'],['shapedSkin','refineShaped'],['supportedContours','refineSupportedContours'],['transitionSkin','refineTransitions'],['archArcSkin','refineArchArcs']];
(async()=>{
 const original=read('model'),job=read('refinement-job'),s=read('calibrated-append-study'),start=s.candidate,source=job.source,manifest=read('mesh-source-report').manifest,cams=['left','front','rear','top'].map(id=>manifest.find(m=>m.view===id&&m.usedForBuild));
 A(start&&s.access.report.stats.residualParts===0&&s.access.chaptersLdr&&s.comparison.eligible&&s.heldOutUsedForSelection===false);
 A(original.result.placements.every((p,i)=>same(p,start.placements[i]))&&C.validateAssembly(start.placements).ok&&B.audit(start.placements).complete);
 A.deepEqual(start.mount,original.result.mount);
 const prep=N.prepare(job.target,source),mesh=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(__dirname,'../cad-native-bundles',n.split('/').at(-1))))),ground=start.mount.groundPlaneStuds??0,rank=Rank.create(source,cams,mesh,ground,start.dimensions.lengthStuds,original.plan.scale.requestedRatio*.008),exact=E.create(prep,mesh,ground),gap=Gap.create(prep,mesh,ground),depth=Depth.ranker(prep,mesh,ground),nominal=N.sourceEvaluator(prep),clash=Clash.create(mesh),feature=FV.create(start,prep,mesh),continuity=Skin.continuityEvaluator(start),accepted=[],diagnostics=[];
 const comparison=(a,b)=>{const e=exact.compare(a,b),c=rank.compare(a,b),d=depth.compare(a,b),g=gap.compare(a,b);return {eligible:guard(e)&&c.eligible&&d.eligible&&g.eligible,calibrated:c,exact:e,depth:d,gap:g};};
 const combined={score:exact.score,rankAdditions(a,p){const e=exact.rankAdditions(a,p);if(!guard(e))return {...e,eligible:false};const c=rank.rankAdditions(a,p);if(!c.eligible||c.gain<=0)return {...e,eligible:false};const d=depth.rankAdditions(a,p),g=gap.rankAdditions(a,p);return {...e,eligible:d.eligible&&g.eligible,gain:c.gain/4,calibrated:c};},compare(a,b){const x=comparison(a,b);return {...x.exact,eligible:x.eligible&&x.calibrated.gain>0,gain:x.calibrated.gain/4,calibrated:x.calibrated};}};
 const primary=source.uploadedEndRole,endProfiles={front:primary==='front'?source.front.profile:source.oppositeEnd.profile,rear:primary==='rear'?source.front.profile:source.oppositeEnd.profile,primary};
 let current=start;
 function checkpoint(){const x={schema:'technic-calibrated-contour-expansion-v1',profile:original.profile,start,result:current,candidate:accepted.length?current:null,accepted,diagnostics,comparison:comparison(start,current),cache:rank.stats(),...flags};A(x.comparison.eligible);fs.writeFileSync(P.join(dir,'calibrated-contour-provisional.json'),JSON.stringify(x));return x;}
 for(const [i,[field,method]] of stages.entries()){
  if(current.placements.length>=C.MAX-4)break;
  const prev=current,old=prev[field],l={...prev,retainedContourPaint:{...old?.appearance},retainedContourExtensionDepths:Object.assign({},...stages.map(([k])=>prev[k]?.extensionDepths??{}))};delete l[field];
  const row={stage:field,starting:prev.placements.length,rejected:{},guards:0};diagnostics.push(row);const reject=k=>{row.rejected[k]=(row.rejected[k]??0)+1;return false;};
  function valid(_a,x){row.guards++;const n=Repeat.restore(x,old,field);
   if(!Accuracy.preservesSeed(prev,n)||!Accuracy.protectExterior(start,n,Skin)||!Accuracy.protectExterior(prev,n,Skin)||!Shape.preservesRegions(Shape.regionalReview(prev).regions,Shape.regionalReview(n).regions)||!continuity.compare(start,n,{exact:false}).eligible)return reject('protected region or continuity');
   if(n.placements.slice(prev.placements.length).some(p=>C.place(p).cells.some(c=>!Body.reserveFits(prev,c.box))))return reject('mechanical reservation');
   if(!nominal.compare(prev,n).eligible||!comparison(start,n).eligible||!comparison(prev,n).eligible||!feature.compare(n).eligible||!FV.create(prev,prep,mesh).compare(n).eligible)return reject('fixed camera, depth, gaps or role floor');
   if(!clash.screen(prev.placements,n.placements).eligible)return reject('source triangle clash');return true;
  }
  try{
   const x=Skin[method](l,start.featureCues??{features:[]},{repeatContourPrefix:'calibrated-contour-'+i+'-',allStagesSource:true,largeContours:true,maxGroups:3,maxParts:Math.min(C.MAX,prev.placements.length+90),sourceEvaluator:combined,candidateGuard:valid,roofReview:Roof.roofReview,windowReview:Windows.review,endProfiles}),n=Repeat.restore(x,old,field);
   row.proposed=n.placements.length;row.search=x[field]?.sourceSearch;row.reason=x[field]?.reason;
   if(n.placements.length>prev.placements.length){const v=comparison(prev,n);if(v.eligible&&v.calibrated.gain>0&&valid(prev,x)&&B.audit(n.placements).complete&&B.verifyRoundTrip(n.placements).unchanged&&C.validateAssembly(n.placements).ok){
    current=n;accepted.push({stage:field,parts:n.placements.length,added:n.placements.length-prev.placements.length,...v});checkpoint();console.log('CALIBRATED_CONTOUR_ACCEPT '+JSON.stringify({stage:field,parts:n.placements.length,added:n.placements.length-prev.placements.length,known:v.calibrated.rows.map(r=>[r.id,r.after.iouPercent]),cache:rank.stats()}));}
   }
  }catch(e){row.reason=e.message;}
  console.log('CALIBRATED_CONTOUR_STAGE '+JSON.stringify({stage:field,starting:row.starting,proposed:row.proposed,guards:row.guards,rejected:row.rejected,reason:row.reason,ranked:row.search?.evaluated,sourceRejected:row.search?.rejectedBySource}));
 }
 const result=checkpoint();
 if(!accepted.length){console.log('CALIBRATED_CONTOUR_WITHHELD no eligible new groups');return;}
 const access=await Access.review({id:'calibrated-contour-'+original.profile,placements:current.placements},console.log);A.equal(access.report.stats.residualParts,0);A(access.chaptersLdr);A.equal(access.report.stats.removedParts,current.placements.length);
 result.access=access;fs.writeFileSync(P.join(dir,'calibrated-contour-study.json'),JSON.stringify(result));fs.writeFileSync(P.join(dir,'calibrated-contour-chapters.ldr'),access.chaptersLdr);
 // Preserve the previous fully replayed result as the comparison incumbent.
 fs.writeFileSync(P.join(dir,'calibrated-prior-selection.json'),JSON.stringify({candidate:start}));fs.writeFileSync(P.join(dir,'large-study.json'),JSON.stringify({candidate:current,incumbent:start}));
 console.log('CALIBRATED_CONTOUR_FINAL '+JSON.stringify({profile:original.profile,from:start.placements.length,parts:current.placements.length,chapters:access.report.chapters.length,...flags}));
})().catch(e=>{console.error(e);process.exitCode=1});
