/* Frozen original pickup, local topology substitution only. Selection never
 * sees independent original camera geometry; full native/assembly gates. */
'use strict';
const fs=require('node:fs'),P=require('node:path'),A=require('node:assert/strict'),C=require('../connections'),B=require('../cad-bridge'),Accuracy=require('../car-accuracy'),Skin=require('../car-exterior-skin'),Shape=require('../car-shape-review'),Access=require('../car-candidate-access'),N=require('../car-nine-view-evaluation'),Exact=require('../car-exact-source-evaluator'),Assets=require('../car-browser-native-assets'),Clash=require('../cad-graft-source-clash'),Role=require('../car-fascia-replacement'),Local=require('../car-pickup-local-support');
const Seat=require('../cad-shared-pin-source-contact');
const flags=Local.flags,same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),complete=r=>r.report.status===Access.complete&&r.report.stats.residualParts===0&&!!r.chaptersLdr;
const four=r=>r?.eligible&&r.guardedViews===4&&r.views?.filter(v=>!v.advisory&&v.nonRegression&&v.basis==='uploaded-photo').length===4,guard=r=>four(r)&&four(r.foreground);
(async()=>{
 const dir=process.argv[2],read=n=>JSON.parse(fs.readFileSync(P.join(dir,n+'.json'))),b=read('model'),job=read('refinement-job'),parent=b.result,base=job.base;
 A.equal(b.profile,'pickup');A.equal(parent.placements.length,457);A(Accuracy.preservesSeed(base,parent));A.equal(read('previous-lower-report').originalResidual,38);A(C.validateAssembly(parent.placements).ok&&B.audit(parent.placements).complete);
 const frozen=JSON.stringify(parent),g=Local.prepare(parent),plans=Local.enumerate(g),stats={...plans.stats,enumerated:plans.results.length,nominalAssemblyPassed:0,rawSourcePassed:0,allSourcePassed:0,accessReviewed:0,complete:0};
 console.log('PICKUP_LOCAL_ENUMERATED '+JSON.stringify({stats,required:g.required.map(r=>r.centre)}));
 const mesh=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(__dirname,'../cad-native-bundles',n.split('/').at(-1))))),prep=N.prepare(job.target,job.source),nominal=N.sourceEvaluator(prep),exact=Exact.create(prep,mesh,parent.mount.groundPlaneStuds??0),clash=Clash.create(mesh),role=Role.create(parent,prep,mesh),seat=Seat.create(mesh),originalRegions=Shape.regionalReview(parent).regions;
 A.equal(prep.foregroundRegistered.filter(Boolean).length,4);A(guard(exact.compare(parent,parent)));
 const rows=[],survivors=[],removed=new Set(g.frames.map(p=>p.id)),unchanged=parent.placements.filter(p=>!removed.has(p.id)),sum=r=>r.foreground.views.reduce((n,v)=>n+v.after,0);
 for(const [i,p] of plans.results.entries()){
  const row={i,rows:p.rows,joins:p.joins,...flags},x=Local.apply(parent,g,p);rows.push(row);
  if(!x){row.reason='Unresolved ordinary assembly or original joint changed.';continue;}
  stats.nominalAssemblyPassed++;row.parts=x.placements.length;A(Accuracy.preservesSeed(base,x)&&same(x.mount,parent.mount)&&same(x.featureCues,parent.featureCues));A.deepEqual(x.placements.slice(0,unchanged.length),unchanged);row.source=exact.compare(parent,x);if(!guard(row.source)){row.reason='Raw foreground or exact nominal source regression.';continue;}stats.rawSourcePassed++;
  row.nominal=nominal.compare(parent,x);row.roles=role.compare(x);row.regions=Shape.preservesRegions(originalRegions,Shape.regionalReview(x).regions);row.exterior=Accuracy.protectExterior(parent,x,Skin);row.clash=clash.screen(base.placements,x.placements);row.sharedSeat=seat.review(row.clash,x.placements);if(i===0){A.equal(row.clash.nonMatingPositiveSurfaceIntersections.length,2);console.log('PICKUP_STRICT_JOINT_CONTACT '+JSON.stringify(row.sharedSeat));}
  if(!four(row.nominal)||!row.roles.eligible||!row.regions||!row.exterior||!row.sharedSeat.researchEligible){row.reason='Nominal/protected role/region/exterior/native clash gate failed.';continue;}stats.allSourcePassed++;survivors.push({row,x});
 }
 survivors.sort((a,b)=>sum(b.row.source)-sum(a.row.source)||a.row.parts-b.row.parts||a.row.i-b.row.i);
 const checked=[],deferred=[];for(const q of survivors){const k=JSON.stringify(q.row.rows);if(checked.some(c=>c.k===k))deferred.push(q);else checked.push({...q,k});}
 const accepted=[];
 for(const q of checked.concat(deferred).slice(0,12)){const {row,x}=q;stats.accessReviewed++;const r=await Access.review({id:'pickup-local-support-'+row.i,placements:x.placements},console.log);row.access={status:r.report.status,residual:r.report.stats.residualParts,chapters:r.report.chapters.length,complete:complete(r)};row.passes=complete(r);if(row.passes){stats.complete++;A.equal(r.report.stats.removedParts,x.placements.length);A.deepEqual(B.parseLdr(r.chaptersLdr).inventory,r.report.nativeInventory);accepted.push({row,x,r});}else row.reason='Complete provisional removal sequence not found.';
   console.log('PICKUP_LOCAL_ACCESS '+JSON.stringify({i:row.i,parts:row.parts,rows:row.rows,access:row.access,passes:row.passes}));
   if(row.passes)break;
 }
 A.equal(JSON.stringify(parent),frozen);const q=accepted[0],summary={schema:'technic-local-pickup-shared-seat-contact-research-v1',original:457,originalResidual:38,stats,rows,selected:q?.row.i??null,selectedParts:q?.x.placements.length??null,selectedResidual:q?.r.report.stats.residualParts??null,...flags};
 fs.writeFileSync(P.join(dir,'pickup-shared-seat-lower-report.json'),JSON.stringify(summary,null,2));
 if(q){fs.writeFileSync(P.join(dir,'pickup-open-bonnet-selected.json'),JSON.stringify({candidate:q.x,access:q.r,summary:q.row,...flags}));fs.writeFileSync(P.join(dir,'pickup-open-bonnet-chapters.ldr'),q.r.chaptersLdr);}
 console.log('PICKUP_LOCAL_RESULT '+JSON.stringify({stats,selected:summary.selected,selectedParts:summary.selectedParts,selectedResidual:summary.selectedResidual,source:q?.row.source.foreground.views??null,...flags}));
})().catch(e=>{console.error(e);process.exitCode=1});
