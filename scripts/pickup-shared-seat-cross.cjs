/* Source-gated local pickup panel/support substitution using exact prior
 * four-photo body and original lower frame candidate portfolio. */
'use strict';
const fs=require('node:fs'),P=require('node:path'),A=require('node:assert/strict'),C=require('../connections'),B=require('../cad-bridge'),Accuracy=require('../car-accuracy'),Skin=require('../car-exterior-skin'),Shape=require('../car-shape-review'),Access=require('../car-candidate-access'),N=require('../car-nine-view-evaluation'),Exact=require('../car-exact-source-evaluator'),Assets=require('../car-browser-native-assets'),Clash=require('../cad-graft-source-clash'),Role=require('../car-fascia-replacement'),Local=require('../car-pickup-local-support'),Panel=require('../car-pickup-cross-panel-repair');
const Seat=require('../cad-shared-pin-source-contact');
const flags=Panel.flags,same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),complete=r=>r.report.status===Access.complete&&r.report.stats.residualParts===0&&!!r.chaptersLdr;
const four=r=>r?.eligible&&r.guardedViews===4&&r.views?.filter(v=>!v.advisory&&v.nonRegression&&v.basis==='uploaded-photo').length===4,guard=r=>four(r)&&four(r.foreground);
(async()=>{
 const dir=process.argv[2],read=n=>JSON.parse(fs.readFileSync(P.join(dir,n+'.json'))),b=read('model'),job=read('refinement-job'),historical=read('previous-lower-report'),parent=b.result,base=job.base;
 A.equal(b.profile,'pickup');A.equal(parent.placements.length,457);A.equal(historical.stats.enumerated,72);A.equal(historical.stats.rawSourcePassed,72);A.equal(historical.stats.allSourcePassed,0);A(Accuracy.preservesSeed(base,parent));const frozen=JSON.stringify(parent);
 const g=Local.prepare(parent),lower=Local.enumerate(g);A.equal(lower.results.length,72);
 for(const [i,p] of lower.results.entries()){A.deepEqual(p.rows,historical.rows[i].rows);A.deepEqual(p.joins,historical.rows[i].joins);}
 const mesh=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(__dirname,'../cad-native-bundles',n.split('/').at(-1))))),prep=N.prepare(job.target,job.source),nominal=N.sourceEvaluator(prep),exact=Exact.create(prep,mesh,parent.mount.groundPlaneStuds??0),clash=Clash.create(mesh),role=Role.create(parent,prep,mesh),seat=Seat.create(mesh),originalRegions=Shape.regionalReview(parent).regions;
 A.equal(prep.foregroundRegistered.filter(Boolean).length,4);A(guard(exact.compare(parent,parent)));
 const stats={panelPlanOptions:0,visited:0,nominalAssemblyPassed:0,clashPassed:0,rawSourcePassed:0,allSourcePassed:0,accessReviewed:0,complete:0},rows=[],survivors=[],reusable=[];
 const removed=new Set([...g.frames.map(p=>p.id),...Panel.IDS]),fixedOriginal=parent.placements.filter(p=>!removed.has(p.id)),sum=r=>r.foreground.views.reduce((n,v)=>n+v.after,0),signature=p=>JSON.stringify([p.rows,p.joins]);
 function test(i,lowerLayout,spec,p,j){
  const row={lower:i,panel:j,rows:p.rows,joins:p.joins,...flags},x=Panel.apply(lowerLayout,spec,p);rows.push(row);stats.visited++;
  if(!x){row.reason='Nominal assembly or exact original joint preservation failed.';return null;}stats.nominalAssemblyPassed++;row.parts=x.placements.length;
  A(Accuracy.preservesSeed(base,x)&&same(x.mount,parent.mount)&&same(x.featureCues,parent.featureCues));A.deepEqual(x.placements.slice(0,fixedOriginal.length),fixedOriginal);
  row.clash=clash.screen(base.placements,x.placements);row.sharedSeat=seat.review(row.clash,x.placements);if(i===0&&j===0){A.equal(row.clash.nonMatingPositiveSurfaceIntersections.length,4);console.log('PICKUP_STRICT_JOINT_CONTACT '+JSON.stringify(row.sharedSeat));}if(!row.sharedSeat.researchEligible){row.reason='New or inherited positive non-mating source surface intersections.';return null;}stats.clashPassed++;
  row.source=exact.compare(parent,x);if(!guard(row.source)){row.reason='Exact original raw or nominal source regression.';return null;}stats.rawSourcePassed++;
  row.nominal=nominal.compare(parent,x);row.roles=role.compare(x);row.regions=Shape.preservesRegions(originalRegions,Shape.regionalReview(x).regions);row.exterior=Accuracy.protectExterior(parent,x,Skin);
  if(!four(row.nominal)||!row.roles.eligible||!row.regions||!row.exterior){row.reason='Original nominal, protected feature, region or exterior regression.';return null;}
  stats.allSourcePassed++;survivors.push({row,x});return {row,x};
 }
 const initial=Local.apply(parent,g,lower.results[0]);A(initial);const firstSpec=Panel.prepare(initial),plans=Panel.enumerate(firstSpec,{maxPlans:42});stats.panelPlanOptions=plans.results.length;
 console.log('CROSS_PANEL_ENUMERATED '+JSON.stringify({stats:plans.stats,candidates:plans.results.length,required:firstSpec.required.map(r=>r.center)}));
 for(const [j,p] of plans.results.entries()){const q=test(0,initial,firstSpec,p,j);if(q)reusable.push({j,p,q});}
 reusable.sort((a,b)=>sum(b.q.row.source)-sum(a.q.row.source)||a.q.row.parts-b.q.row.parts||a.j-b.j);
 // Explore different lower rows and join patterns with only the top
 // source-eligible panel plans. Every combined candidate is rechecked.
 const chosen=[];for(const item of reusable){const k=JSON.stringify(item.p.rows);if(!chosen.some(x=>x.k===k))chosen.push({...item,k});if(chosen.length===3)break;}
 for(const i of [3,8,17,29,41,53,64,71]){
  if(!chosen.length)break;const x=Local.apply(parent,g,lower.results[i]);if(!x)continue;const spec=Panel.prepare(x),choices=Panel.enumerate(spec,{maxPlans:42}).results,by=new Map(choices.map(p=>[signature(p),p]));
  for(const q of chosen){const p=by.get(signature(q.p));if(p)test(i,x,spec,p,q.j);}
 }
 survivors.sort((a,b)=>sum(b.row.source)-sum(a.row.source)||a.row.parts-b.row.parts||a.row.lower-b.row.lower||a.row.panel-b.row.panel);
 const first=[],rest=[];for(const q of survivors){if(first.some(v=>v.row.lower===q.row.lower))rest.push(q);else first.push(q);}let accepted=null;
 for(const q of first.concat(rest).slice(0,12)){const {row,x}=q;stats.accessReviewed++;const r=await Access.review({id:'pickup-cross-panel-'+row.lower+'-'+row.panel,placements:x.placements},console.log);row.access={status:r.report.status,residual:r.report.stats.residualParts,chapters:r.report.chapters.length,complete:complete(r)};row.passes=complete(r);
  console.log('CROSS_PANEL_ACCESS '+JSON.stringify({lower:row.lower,panel:row.panel,parts:row.parts,access:row.access}));
  if(row.passes){A.equal(r.report.stats.removedParts,x.placements.length);A.deepEqual(B.parseLdr(r.chaptersLdr).inventory,r.report.nativeInventory);stats.complete++;accepted={row,x,r};break;}else row.reason='Complete provisional assembly sequence not found.';
 }
 A.equal(JSON.stringify(parent),frozen);const summary={schema:'technic-pickup-cross-panel-shared-seat-research-v1',original:457,originalResidual:38,stats,rows,selected:accepted?{lower:accepted.row.lower,panel:accepted.row.panel}:null,selectedParts:accepted?.x.placements.length??null,selectedResidual:accepted?.r.report.stats.residualParts??null,...flags};
 fs.writeFileSync(P.join(dir,'pickup-shared-seat-cross-report.json'),JSON.stringify(summary,null,2));
 if(accepted){const q=accepted;fs.writeFileSync(P.join(dir,'pickup-open-bonnet-selected.json'),JSON.stringify({candidate:q.x,access:q.r,summary:q.row,...flags}));fs.writeFileSync(P.join(dir,'pickup-open-bonnet-chapters.ldr'),q.r.chaptersLdr);}
 console.log('CROSS_PANEL_RESULT '+JSON.stringify({stats,selected:summary.selected,selectedParts:summary.selectedParts,selectedResidual:summary.selectedResidual,reasonCounts:Object.fromEntries([...new Set(rows.map(r=>r.reason??'passed'))].map(x=>[x,rows.filter(r=>(r.reason??'passed')===x).length])),...flags}));
})().catch(e=>{console.error(e);process.exitCode=1});
