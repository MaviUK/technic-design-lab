/* Original real-photo study; fixed source and cabin placement, from free native
 * ports/studs to separately checked symmetric window geometry. */
'use strict';
const fs=require('node:fs'),P=require('node:path'),A=require('node:assert/strict'),crypto=require('node:crypto'),N=require('../car-nine-view-evaluation'),Role=require('../car-reviewed-role-projection'),Guard=require('../car-cabin-role-depth-guard'),E=require('../car-exact-source-evaluator'),Assets=require('../car-browser-native-assets'),B=require('../cad-bridge'),C=require('../connections'),Accuracy=require('../car-accuracy'),Skin=require('../car-exterior-skin'),Shape=require('../car-shape-review'),Clash=require('../cad-graft-source-clash'),Access=require('../car-candidate-access'),Courses=require('../car-cabin-native-courses'),Editor=require('../editor-model'),FV=require('../car-fascia-visibility');
const narrow=process.env.NARROW_VERTICAL_GLAZING==='1',dir=process.argv[2],file=n=>P.join(dir,n),flags={releaseEligible:false,physicalFitCertified:false,independentCADAccepted:false,calibrated:false,overheadMissing:true,transparentGlassVerified:false,colourAvailabilityVerified:false};
(async()=>{
 const b=JSON.parse(fs.readFileSync(file('real-provisional-build.json'))),a=JSON.parse(fs.readFileSync(file('real-role-annotations.json'))),s=JSON.parse(fs.readFileSync(file('real-guided-cabin-glazing.json')));
 for(const v of a.views)A.equal(crypto.createHash('sha256').update(fs.readFileSync(file(v.view+'.rgba'))).digest('hex'),v.sourceSha256);
 const prepared=N.prepare(b.target,b.source),meshes=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(__dirname,'../cad-native-bundles',n.split('/').at(-1))))),ground=b.base.mount.groundPlaneStuds??0,guard=Guard.create(b.base,b.source,a,s.guide,prepared),role=Role.create(prepared,b.source,a,meshes,ground,{orientationStrict:true,cabinDepthGuard:guard,narrowVerticalGlazing:narrow}),exact=E.create(prepared,meshes,ground),nominal=N.sourceEvaluator(prepared),clash=Clash.create(meshes);
 const horizontal={id:'horizontal',part:'3023',position:[20,15,7],axis:[0,0,1],along:[1,0,0],colour_key:'unspecified'},sideStrip={...horizontal,id:'sideStrip',axis:[0,-1,0]},endStrip={...horizontal,id:'endStrip',axis:[0,1,0],along:[0,0,1]};
 A(!role.orientation(horizontal,'left','glass'));A(!role.orientation(horizontal,'front','glass'));A.equal(role.orientation(sideStrip,'left','glass'),narrow);A(!role.orientation(sideStrip,'front','glass'));A.equal(role.orientation(endStrip,'front','glass'),narrow);A(!role.orientation(endStrip,'left','glass'));
 const start=s.result,initial=role.choose(start),original=role.choose(b.result),features=FV.create(start,prepared,meshes),diagnostic=[],accepted=[];let current=start,roleMap=initial.roleMap,roleScore=initial.result,access=null;
 function counts(s){return Object.fromEntries(s.views.filter(v=>v.role==='glass').map(v=>[v.view,v.matchedPixels]));}
 for(let pass=0;pass<5;pass++){
  const prior=current,options=Courses.proposals(prior,s.guide,guard,'native-cabin-'+pass,{narrowVerticalGlazing:narrow}),ranked=[],row={pass,parts:prior.placements.length,rootFamilies:options.stats,proposals:options.groups.length,roleImprovement:0,diagnosticBest:[],silhouetteEligible:0,fullChecks:0,reject:{},byView:Object.fromEntries(['side','front','rear'].map(v=>[v,options.groups.filter(g=>g.view===v).length]))};diagnostic.push(row);
  const reject=r=>{row.reject[r]=(row.reject[r]??0)+1;};
  for(const o of options.groups){if(prior.placements.length+o.added.length>Editor.MAX){reject('capacity');continue;}
   // Approximate role paint never drives topology. Native visibility decides
   // each part independently; no forced label for the unsupported far side.
   const preview={...prior,placements:prior.placements.concat(o.added)};
   let assigned,rg;try{role.primeAppend(prior,preview);assigned=role.choose(preview,{retain:roleMap,onlyIds:new Set(o.skins)});rg=role.compare(roleScore,assigned.result);}catch{reject('role projection');continue;}
   const glass=counts(assigned.result),old=counts(roleScore),view=o.view==='side'?'left':o.view;
   if(!rg.eligible||!assigned.accepted.some(x=>x.role==='glass')||glass[view]<=old[view]){
     const stats=role.partEvidence(preview,new Set(o.skins)).filter(x=>x.roles.glass>0).sort((a,b)=>b.glassPrecision-a.glassPrecision||b.roles.glass-a.roles.glass);if(stats.length){row.diagnosticBest.push({view:o.view,part:o.part,positions:o.positions,stats});row.diagnosticBest.sort((a,b)=>b.stats[0].glassPrecision-a.stats[0].glassPrecision||b.stats[0].roles.glass-a.stats[0].roles.glass);row.diagnosticBest=row.diagnosticBest.slice(0,12);}
     reject('no exact visible glass improvement');continue;}
   row.roleImprovement++;
   const x=exact.rankAdditions(prior,o.added);if(!x.eligible){reject('source mask regression');continue;}row.silhouetteEligible++;
   ranked.push({o,assigned,rg,sourceGain:x.gain,glassGain:glass[view]-old[view]});
  }
  ranked.sort((a,b)=>b.glassGain-a.glassGain||b.rg.gain-a.rg.gain||b.sourceGain-a.sourceGain||a.o.added.length-b.o.added.length);
  console.log('NATIVE_CABIN_RANK '+JSON.stringify({...row,leading:ranked.slice(0,5).map(x=>[x.o.view,x.o.part,x.o.positions,x.glassGain,x.sourceGain])}));
  for(const q of ranked.slice(0,48)){row.fullChecks++;const o=q.o,n=Courses.merge(prior,o);if(!n){reject('nominal assembly or missing exact root mate');continue;}
   if(!B.audit(n.placements).complete||!B.verifyRoundTrip(n.placements).unchanged||!prior.placements.every((v,i)=>JSON.stringify(v)===JSON.stringify(n.placements[i]))){reject('source audit or original placement change');continue;}
   const fixed=[exact.compare(prior,n),exact.compare(start,n),exact.compare(b.result,n)];if(!fixed.every(v=>v.eligible&&v.guardedViews===3&&v.foreground?.eligible&&v.foreground?.guardedViews===3)||!nominal.compare(prior,n).eligible||!nominal.compare(start,n).eligible){reject('fixed raw or nominal mask regression');continue;}
   if(!Accuracy.protectExterior(prior,n,Skin)||!Shape.preservesRegions(Shape.regionalReview(prior).regions,Shape.regionalReview(n).regions)||!features.compare(n).eligible){reject('protected geometry/feature regression');continue;}
   const screening=clash.screen(prior.placements,n.placements);if(!screening.eligible){reject('added native source intersection');continue;}
   const assigned=role.choose(n,{retain:roleMap,onlyIds:new Set(o.skins)}),rg=role.compare(roleScore,assigned.result);if(!rg.eligible||!role.compare(original.result,assigned.result).eligible||rg.gain!==q.rg.gain){reject('full exact role parity');continue;}
   const review=await Access.review({id:'native-glazing-'+pass,placements:n.placements},console.log);if(review.report.stats.residualParts||!review.chaptersLdr){reject('instruction access');continue;}
   current=n;roleMap=assigned.roleMap;roleScore=assigned.result;access=review;const hit={view:o.view,part:o.part,positions:o.positions,added:o.added.length,roots:o.rootCount,roleGain:rg.gain,glassGain:q.glassGain,labels:assigned.accepted,sourceComparison:fixed[0],sourceClash:screening,chapters:review.report.chapters.length};accepted.push(hit);console.log('NATIVE_CABIN_ACCEPT '+JSON.stringify({parts:n.placements.length,view:hit.view,placed:hit.part,positions:hit.positions,roots:hit.roots,glassGain:hit.glassGain,chapters:hit.chapters}));break;
  }
  if(current===prior)break;
 }
 const report={schema:'technic-real-native-cabin-courses-study-v1',narrowVerticalGlazing:narrow,start,result:current,guide:s.guide,cabinPlan:s.cabinPlan,source:b.source,target:b.target,initialRole:initial.result,initialRoleMap:initial.roleMap,finalRole:roleScore,roleMap,accepted,diagnostic,access,sourceComparison:exact.compare(start,current),comparison:role.compare(initial.result,roleScore),...flags};fs.writeFileSync(file(narrow?'real-native-narrow-cabin-course-study.json':'real-native-cabin-course-study.json'),JSON.stringify(report));fs.writeFileSync(file(narrow?'real-native-narrow-cabin-course-study.ldr':'real-native-cabin-course-study.ldr'),B.exportModel(current.placements).ldr);if(access)fs.writeFileSync(file(narrow?'real-native-narrow-cabin-course-chapters.ldr':'real-native-cabin-course-chapters.ldr'),access.chaptersLdr);
 console.log('NATIVE_CABIN_FINAL '+JSON.stringify({parts:current.placements.length,initial:counts(initial.result),final:counts(roleScore),accepted:accepted.length,source:report.sourceComparison.foreground.views,...flags}));
})().catch(e=>{console.error(e);process.exitCode=1});
