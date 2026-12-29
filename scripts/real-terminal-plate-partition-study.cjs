/* Real-photo native role segmentation of terminal skin: no mask/threshold
 * change, no structural member replacement, no colour/material guarantee. */
'use strict';
const fs=require('node:fs'),P=require('node:path'),A=require('node:assert/strict'),crypto=require('node:crypto'),N=require('../car-nine-view-evaluation'),Role=require('../car-reviewed-role-projection'),Guard=require('../car-cabin-role-depth-guard'),Assets=require('../car-browser-native-assets'),E=require('../car-exact-source-evaluator'),Gap=require('../car-fixed-source-gap-study'),Part=require('../car-terminal-plate-partition'),B=require('../cad-bridge'),C=require('../connections'),Clash=require('../cad-graft-source-clash'),Access=require('../car-candidate-access'),Accuracy=require('../car-accuracy'),Skin=require('../car-exterior-skin'),Shape=require('../car-shape-review'),FV=require('../car-fascia-visibility'),Body=require('../car-scale-bodywork');
const dir=process.argv[2],file=n=>P.join(dir,n),read=n=>JSON.parse(fs.readFileSync(file(n+'.json'))),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),flags={releaseEligible:false,physicalFitCertified:false,independentCADAccepted:false,calibrated:false,overheadMissing:true,colourAvailabilityVerified:false,transparentGlassVerified:false};
const guard=s=>s.eligible&&s.guardedViews===3&&s.foreground?.eligible&&s.foreground.guardedViews===3&&s.unscoreableStraightOnViews===0&&s.foreground.unscoreableStraightOnViews===0;
const noSpill=(a,b)=>a.views.length===b.views.length&&a.views.every((v,i)=>v.view===b.views[i].view&&v.role===b.views[i].role&&b.views[i].outsidePixels<=v.outsidePixels);
(async()=>{
 const b=read('real-provisional-build'),a=read('real-role-annotations'),s=read('real-fixed-foreground-gap-study'),start=s.result;
 A.equal(start.placements.length,599);A(s.comparison.eligible&&s.sourceComparison.eligible&&s.gapComparison.eligible&&s.access.report.stats.residualParts===0);
 for(const f of a.views)A.equal(crypto.createHash('sha256').update(fs.readFileSync(file(f.view+'.rgba'))).digest('hex'),f.sourceSha256);
 const prepared=N.prepare(s.target,s.source),mesh=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(__dirname,'../cad-native-bundles',n.split('/').at(-1))))),ground=start.mount.groundPlaneStuds??0,d=Guard.create(b.base,s.source,a,s.guide,prepared),role=Role.create(prepared,s.source,a,mesh,ground,{orientationStrict:true,cabinDepthGuard:d,narrowVerticalGlazing:true,narrowVerticalTiles:true}),exact=E.create(prepared,mesh,ground),gap=Gap.create(prepared,mesh,ground),nominal=N.sourceEvaluator(prepared),clash=Clash.create(mesh),feature=FV.create(start,prepared,mesh),initial=role.score(start,s.roleMap);A.deepEqual(initial,s.finalRole);
 const observation=role.partEvidence(start,new Set(start.exteriorSkin.partIds.filter(id=>!s.roleMap[id]))),eligible=observation.filter(q=>q.roles.glass>=4&&q.glassPrecision>=.35&&q.glassPrecision<.70).sort((a,b)=>b.roles.glass-a.roles.glass),ranked=[],diagnostics=[];
 for(const q of eligible)for(const lengths of Part.options(start.placements.find(p=>p.id===q.id))){
  const row={id:q.id,part:q.part,lengths,oldEvidence:q};diagnostics.push(row);const n=Part.replace(start,q.id,lengths);
  if(!n){row.reason='unsafe terminal partition';continue;}
  try{
   const assigned=role.choose(n.candidate,{retain:s.roleMap,onlyIds:new Set(n.added.map(p=>p.id))}),change=role.compare(initial,assigned.result);row.roleGain=change.gain;row.labels=assigned.accepted;row.noSpill=noSpill(initial,assigned.result);
   // A zero-match row may retain IoU=0 even when incorrect paint increases.
   // The stronger per-view, per-role no-new-outside-pixels guard forbids it.
   if(!change.eligible||change.gain<=0||!row.noSpill||!assigned.accepted.some(v=>v.role==='glass')){row.reason='role outside or no gain';continue;}
   const fixed=exact.compare(start,n.candidate),g=gap.compare(start,n.candidate);
   if(!guard(fixed)||!g.eligible||!nominal.compare(start,n.candidate).eligible){row.reason='fixed source or gap';continue;}
   row.sourceEligible=true;ranked.push({row,n,assigned,fixed,g,change});
  }catch(e){row.reason=e.message;}
 }
 ranked.sort((a,b)=>b.change.gain-a.change.gain||a.n.added.length-b.n.added.length||a.row.lengths.join(',').localeCompare(b.row.lengths.join(',')));console.log('TERMINAL_PARTITION_RANK '+JSON.stringify({eligible:eligible.map(q=>q.id),diagnostics,ranked:ranked.map(q=>[q.row.id,q.row.lengths,q.change.gain])}));
 let result=start,map=s.roleMap,finish=initial,access=s.access,accepted=[];
 for(const q of ranked){
  const {n,assigned,fixed,g,change,row}=q,l=n.candidate;
  if(!B.audit(l.placements).complete||!B.verifyRoundTrip(l.placements).unchanged||!b.base.placements.every((p,i)=>same(p,l.placements[i]))||!n.added.every(p=>C.place(p).cells.every(c=>Body.reserveFits(start,c.box)))){row.reason='native inventory or static reservation';continue;}
  if(!Accuracy.protectExterior(start,l,Skin)||!Shape.preservesRegions(Shape.regionalReview(start).regions,Shape.regionalReview(l).regions)||!feature.compare(l).eligible){row.reason='regional/exterior/cue floor';continue;}
  const sc=clash.screen(n.remaining,l.placements);if(!sc.eligible){row.reason='source triangle clearance';continue;}
  const check=role.score(l,assigned.roleMap);if(!same(check,assigned.result)||!noSpill(initial,check)){row.reason='exact role parity';continue;}
  const review=await Access.review({id:'real-terminal-plate-partition',placements:l.placements},console.log);
  if(review.report.stats.residualParts||!review.chaptersLdr){row.reason='provisional assembly replay incomplete';continue;}
  result=l;map=assigned.roleMap;finish=check;access=review;accepted.push({removed:n.old,added:n.added,lengths:n.lengths,roots:n.roots,preservedMates:n.preservedMates,identicalNominalCells:n.identicalNominalCells,retainedAssemblyConnected:n.retainedAssemblyConnected,labels:assigned.accepted,sourceClash:sc,roleGain:change.gain,noNewOutsidePixels:true,chapters:review.report.chapters.length});break;
 }
 const report={schema:'technic-real-terminal-plate-partition-v1',narrowVerticalGlazing:true,narrowVerticalTiles:true,start,result,guide:s.guide,cabinPlan:s.cabinPlan,source:s.source,target:s.target,initialRole:initial,initialRoleMap:s.roleMap,finalRole:finish,roleMap:map,accepted,diagnostics,access,gapComparison:gap.compare(start,result),sourceComparison:exact.compare(start,result),comparison:role.compare(initial,finish),strictNoNewOutsidePixels:noSpill(initial,finish),...flags};
 fs.writeFileSync(file('real-terminal-plate-partition-study.json'),JSON.stringify(report));fs.writeFileSync(file('real-terminal-plate-partition-study.ldr'),B.exportModel(result.placements).ldr);fs.writeFileSync(file('real-terminal-plate-partition-chapters.ldr'),access.chaptersLdr);
 A(accepted.length&&report.comparison.gain>0&&report.comparison.eligible&&report.strictNoNewOutsidePixels&&guard(report.sourceComparison)&&report.gapComparison.eligible&&access.report.stats.residualParts===0);
 console.log('TERMINAL_PARTITION_FINAL '+JSON.stringify({parts:result.placements.length,from:start.placements.length,accepted:accepted.map(a=>({removed:a.removed.id,lengths:a.lengths,roles:a.labels,roots:a.roots.map(r=>r.contacts.length),preservedMates:a.preservedMates,roleGain:a.roleGain,chapters:a.chapters})),glass:finish.views.filter(v=>v.role==='glass').map(v=>[v.view,v.matchedPixels,v.outsidePixels]),source:report.sourceComparison.foreground.views,strictNoNewOutsidePixels:report.strictNoNewOutsidePixels,...flags}));
})().catch(e=>{console.error(e);process.exitCode=1});
