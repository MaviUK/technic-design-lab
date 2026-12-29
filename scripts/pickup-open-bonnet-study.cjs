/* Original frozen pickup: rebuild the bonnet support architecture rather than
 * shifting trapped pins on the same two closed frames. The source-only
 * selection never sees held-out camera geometry. */
'use strict';
const fs=require('node:fs'),P=require('node:path'),A=require('node:assert/strict'),C=require('../connections'),B=require('../cad-bridge'),Accuracy=require('../car-accuracy'),Upper=require('../car-scale-upper'),Skin=require('../car-exterior-skin'),Fascia=require('../car-fascia'),Shape=require('../car-shape-review'),Access=require('../car-candidate-access'),N=require('../car-nine-view-evaluation'),Exact=require('../car-exact-source-evaluator'),Assets=require('../car-browser-native-assets'),Clash=require('../cad-graft-source-clash'),Role=require('../car-fascia-replacement');
const flags={physicalFitCertified:false,independentCADAccepted:false,structuralStrengthAccepted:false,heldOutUsedForSelection:false,calibratedCameraUsedForSelection:false,releaseEligible:false},same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),complete=r=>r.report.status===Access.complete&&r.report.stats.residualParts===0&&!!r.chaptersLdr;
const four=r=>r?.eligible&&r.guardedViews===4&&r.views?.filter(v=>!v.advisory&&v.nonRegression&&v.basis==='uploaded-photo').length===4,guard=r=>four(r)&&four(r.foreground);
function topology(q){return q.upperBodywork?.modules?.filter(m=>m.role==='bonnet'&&m.status==='nominal-connected').map(m=>({start:m.start,end:m.end,layers:m.towerLayers,support:m.supportPartIds,panels:m.panelIds}))??[];}
(async()=>{
 const dir=process.argv[2],read=n=>JSON.parse(fs.readFileSync(P.join(dir,n+'.json'))),b=read('model'),job=read('refinement-job'),parent=b.result,base=job.base,source=job.source;
 A.equal(b.profile,'pickup');A.equal(parent.placements.length,457);A(Accuracy.preservesSeed(base,parent));const old=await Access.review({id:'pickup-open-bonnet-original',placements:parent.placements});A.equal(old.report.stats.residualParts,38);A(C.validateAssembly(parent.placements).ok&&B.audit(parent.placements).complete);
 const frozen=JSON.stringify(parent),priorTopology=topology(parent);A(priorTopology.some(m=>m.layers.filter(t=>t.height>1).length>=2),'expected original double closed frame');
 const meshes=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(__dirname,'../cad-native-bundles',n.split('/').at(-1))))),prep=N.prepare(job.target,source),nominal=N.sourceEvaluator(prep),exact=Exact.create(prep,meshes,parent.mount.groundPlaneStuds??0),clash=Clash.create(meshes),role=Role.create(parent,prep,meshes),originalRegions=Shape.regionalReview(parent).regions;
 A.equal(prep.foregroundRegistered.filter(Boolean).length,4);A(guard(exact.compare(parent,parent)));
 const primary=source.uploadedEndRole,endProfiles={front:primary==='front'?source.front.profile:source.oppositeEnd.profile,rear:primary==='rear'?source.front.profile:source.oppositeEnd.profile,primary};
 const rows=[],accepted=[];
 for(const mode of ['single-frame','beam-stack']){
  const row={mode,...flags};rows.push(row);try{
   const seed={...base,constructionRecovery:{localFasciaAccess:true,wideFascia:true,endFrameSetback:2,bonnetTowerMode:mode}};
   const skeleton=Upper.assemble(seed,{preferPanels:true,bodyFirst:true}),skeletonTopology=topology(skeleton);
   row.skeletonParts=skeleton.placements.length;row.skeletonTopology=skeletonTopology;row.skeletonResidual=(await Access.review({id:'open-bonnet-'+mode+'-skeleton',placements:skeleton.placements})).report.stats.residualParts;
   console.log('PICKUP_OPEN_SKELETON '+JSON.stringify({mode,parts:row.skeletonParts,residual:row.skeletonResidual,bonnet:skeletonTopology}));
   const x=Accuracy.assembleBodyFirst(seed,Skin,job.cues,Fascia,{photoEvaluator:nominal,regionalRepair:true,continuityRepair:true,endProfiles,archArcRepair:true});
   row.parts=x.placements.length;row.topology=topology(x);row.seedPreserved=Accuracy.preservesSeed(base,x);row.valid=C.validateAssembly(x.placements).ok&&B.audit(x.placements).complete&&B.verifyRoundTrip(x.placements).unchanged;
   A(row.seedPreserved&&row.valid&&same(x.mount,parent.mount)&&same(x.featureCues,parent.featureCues),'original mounted seed, cue definitions or mapping changed');
   A(row.topology.length&&row.topology.every(t=>t.layers.filter(s=>s.height>1).length<=(mode==='single-frame'?1:0)),'open bonnet assembly has no actual changed module or violates requested architecture');
   const r=await Access.review({id:'pickup-open-bonnet-'+mode,placements:x.placements},console.log);row.access={status:r.report.status,residual:r.report.stats.residualParts,chapters:r.report.chapters.length,complete:complete(r),remaining:r.report.blockedCore?.flatMap(g=>g.partIds)??[]};
   row.source=exact.compare(parent,x);row.nominal=nominal.compare(parent,x);row.roles=role.compare(x);row.regions=Shape.preservesRegions(originalRegions,Shape.regionalReview(x).regions);row.exterior=Accuracy.protectExterior(parent,x,Skin);
   // Keep the mounted original prefix exactly, screen changed source body geometry.
   row.clash=clash.screen(base.placements,x.placements);
   row.passes=complete(r)&&guard(row.source)&&four(row.nominal)&&row.roles.eligible&&row.regions&&row.exterior&&row.clash.eligible;
   if(row.passes){A.equal(r.report.stats.removedParts,x.placements.length);A.deepEqual(B.parseLdr(r.chaptersLdr).inventory,r.report.nativeInventory);accepted.push({x,r,row});}
   else row.reason='At least one complete nominal sequence, raw source, nominal silhouette, protected role/region/exterior or native clash gate failed.';
  }catch(e){row.reason=e.message;}
  console.log('PICKUP_OPEN_ROW '+JSON.stringify({mode,parts:row.parts??null,topology:row.topology?.map(t=>t.layers),access:row.access,source:row.source?.foreground?.views,roles:row.roles?.eligible,regions:row.regions,exterior:row.exterior,clash:row.clash?.eligible,passes:!!row.passes,reason:row.reason??null}));
 }
 A.equal(JSON.stringify(parent),frozen);
 const score=t=>t.row.source.foreground.views.reduce((n,v)=>n+v.after,0),q=accepted.sort((a,b)=>score(b)-score(a)||a.x.placements.length-b.x.placements.length)[0],summary={schema:'technic-open-bonnet-pickup-study-v1',original:457,originalResidual:38,priorTopology,rows,selected:q?.row.mode??null,selectedParts:q?.x.placements.length??null,selectedResidual:q?.r.report.stats.residualParts??null,...flags};
 fs.writeFileSync(P.join(dir,'pickup-open-bonnet-report.json'),JSON.stringify(summary,null,2));
 if(q){fs.writeFileSync(P.join(dir,'pickup-open-bonnet-selected.json'),JSON.stringify({candidate:q.x,access:q.r,summary:q.row,...flags}));fs.writeFileSync(P.join(dir,'pickup-open-bonnet-chapters.ldr'),q.r.chaptersLdr);}
 console.log('PICKUP_OPEN_BONNET_RESULT '+JSON.stringify({original:457,selected:summary.selected,selectedParts:summary.selectedParts,selectedResidual:summary.selectedResidual,rows:rows.map(r=>({mode:r.mode,parts:r.parts,residual:r.access?.residual,passes:!!r.passes,reason:r.reason})),...flags}));
})().catch(e=>{console.error(e);process.exitCode=1});
