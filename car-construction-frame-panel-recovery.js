/* Original four-source recovery of an invalid symmetric frame/panel seed.
 * Never publish this intermediate. Final exterior and independent evidence
 * must be rechecked against the untouched original, not the repaired seed. */

(function(root,f){const local=typeof module==='object'&&module.exports,api=f(...(local?["connections","cad-bridge","car-static-frame-course-repair","car-access-panel-relocation","car-nine-view-evaluation","car-exact-source-evaluator","car-fascia-replacement","car-fascia-visibility","car-source-role-visibility-sweep","car-accuracy","car-exterior-skin","car-shape-review","cad-graft-source-clash","car-nominal-support-paths","car-candidate-access","car-access-sha256"].map(n=>require('./'+n)):[root.TechnicConnections,root.TechnicCadBridge,root.TechnicStaticFrameCourseRepair,root.TechnicAccessPanelRelocation,root.TechnicNineViewEvaluation,root.TechnicExactSourceEvaluator,root.TechnicFasciaReplacement,root.TechnicFasciaVisibility,root.TechnicSourceRoleVisibilitySweep,root.TechnicCarAccuracy,root.TechnicCarExteriorSkin,root.TechnicCarShapeReview,root.TechnicGraftSourceClash,root.TechnicNominalSupportPaths,root.TechnicCandidateAccess,root.TechnicAccessSHA256]));if(local)module.exports=api;else root.TechnicConstructionFramePanelRecovery=api;})(typeof globalThis!=='undefined'?globalThis:this,function(C,B,Frames,Panel,N,Exact,FR,FV,Sweep,Acc,Skin,Shape,Clash,Support,Access,H){
'use strict';

const flags={physicalFitCertified:false,independentCADAccepted:false,heldOutUsedForSelection:false,releaseEligible:false,intermediateOnly:true},same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),gated=x=>x?.eligible&&x.guardedViews===4&&x.foreground?.eligible&&x.foreground.guardedViews===4,score=x=>x.foreground.views.filter(v=>!v.advisory).reduce((s,v)=>s+v.after,0),rootIds=base=>base.map(x=>x.id),audit=(base,n)=>C.validateAssembly(n.placements).ok&&C.validateAssembly(n.placements).components.length===1&&base.every(p=>n.placements.some(q=>same(p,q)))&&B.audit(n.placements).complete&&B.verifyRoundTrip(n.placements).unchanged;
function replacement(parent,row,c){
 const gone=new Set(row.removed),placements=row.kept.concat(c.extra),validation=C.validateAssembly(placements),regional=parent.regionalBodywork,appearance=Object.fromEntries(Object.entries(regional.appearance).filter(([id])=>!gone.has(id))),panels=regional.panels.filter(p=>!gone.has(p.id));
 for(let i=0;i<2;i++){
  const panel=c.extra[i*3],pins=c.extra.slice(i*3+1,i*3+3),roots=pins.map(p=>{const pair=c.expected.filter(m=>m.shaft===p.id),h=pair.find(m=>m.host!==panel.id),s=pair.find(m=>m.host===panel.id);return {pinId:p.id,hostPort:h.host+':'+h.port,panelPort:s.host+':'+s.port};});
  appearance[panel.id]='body';for(const p of pins)appearance[p.id]='pin';panels.push({...row.group[i],id:panel.id,pins:pins.map(p=>p.id),roots});
 }
 return {...parent,placements,validation,bom:C.billOfMaterials(placements),regionalBodywork:{...regional,panels,partIds:regional.partIds.filter(id=>!gone.has(id)).concat(c.extra.map(p=>p.id)),appearance},researchAccessPanelRelocation:{removed:row.removed,added:c.extra.map(p=>p.id),...flags}};
}
function checks(original,n,prep,mesh,base,exact,clash){
 const roots=rootIds(base),retained=new Set(n.placements.map(p=>p.id)),targets=Support.graph(original.placements,roots).targets.filter(id=>retained.has(id)),risk=Support.compare(Support.graph(original.placements,roots,targets),Support.graph(n.placements,roots,targets)),source=exact.compare(original,n),body=Shape.preservesRegions(Shape.regionalReview(original).regions,Shape.regionalReview(n).regions)&&Acc.protectExterior(original,n,Skin);
 return {source,body,role:FR.create(original,prep,mesh).compare(n).eligible,preview:FV.createEstimatedPreviewGuard(original,prep,mesh).full(n).eligible,estimated:Sweep.create(original,mesh).compare(n).eligible,regions:Shape.preservesRegions(Shape.regionalReview(original).regions,Shape.regionalReview(n).regions),support:risk.nonRegression,clash:clash.screen(base,n.placements),audit:audit(base,n)};
}
async function run(job,mesh,progress=()=>{}){
 const original=job?.incumbent,base=job?.base?.placements,withheld=(reason,diagnostics={})=>({status:'withheld',reason,diagnostics,seed:null,access:null,...flags});
 if(!original||!Array.isArray(base)||!audit(base,original))return withheld('invalid original seed');
 const prep=N.prepare(job.target,job.source),exact=Exact.create(prep,mesh,original.mount.groundPlaneStuds),clash=Clash.create(mesh);
 progress('Checking native symmetric frame and beam conflicts…');const frame=Frames.derive(base,original,mesh);if(!frame.eligibleIntermediate)return withheld('no bounded exact frame repair');
 const parent=frame.candidate,g=checks(original,parent,prep,mesh,base,exact,clash);
 if(!gated(g.source)||!g.body||!g.role||!g.preview||!g.estimated||!g.regions||!g.support||!g.audit)return withheld('frame repair changed original exterior or retained interfaces');
 const first=await Access.review({id:'automatic-source-frame-course-repair',placements:parent.placements},progress);
 if(first.report.status!=='nominal-rigid-sequence-incomplete'||!first.report.stats.residualParts)return withheld('no exact trapped panel blocker after paired frame repair');
 progress('Deriving mirrored trapped panels from the fresh assembly access proof…');
 const a=Panel.atlas(parent,first,base),scored=[],diagnostics={groups:a.length,nominal:0,source:0,originalBody:0,strictPrior:0,role:0,preview:0,estimated:0,support:0,clash:0,access:0};
 for(const row of a){
  let count=0;const seen=new Set(),keep=row.validation.mates;
  for(const c of row.pairs.slice(0,2000)){
   const sig=JSON.stringify(c.extra);if(seen.has(sig))continue;seen.add(sig);
   const n=replacement(parent,row,c),v=n.validation;if(!v.ok||v.components.length!==1||keep.some(m=>!v.mates.some(x=>same(x,m)))||c.expected.some(m=>!v.mates.some(x=>same(x,m)))||v.mates.length!==keep.length+c.expected.length||!B.audit(c.extra).complete||!B.verifyRoundTrip(n.placements).unchanged)continue;
   if(++count>128)break;diagnostics.nominal++;
   const source=exact.compare(original,n),priorSource=exact.compare(parent,n);if(!gated(source))continue;diagnostics.source++;
   const region=Shape.regionalReview(n).regions,originalRegions=Shape.preservesRegions(Shape.regionalReview(original).regions,region),originalBody=originalRegions&&Acc.protectExterior(original,n,Skin),priorBody=Shape.preservesRegions(Shape.regionalReview(parent).regions,region)&&Acc.protectExterior(parent,n,Skin),strictPrior=gated(priorSource)&&priorBody;
   if(originalBody)diagnostics.originalBody++;if(strictPrior)diagnostics.strictPrior++;scored.push({n,c,source,priorSource,originalRegions,originalBody,strictPrior,removed:row.removed});
  }
 }
 scored.sort((a,b)=>Number(b.strictPrior)-Number(a.strictPrior)||Number(b.originalBody)-Number(a.originalBody)||score(b.source)-score(a.source)||score(b.priorSource)-score(a.priorSource)||b.c.facing-a.c.facing||a.c.delta-b.c.delta);
 const role=FR.create(parent,prep,mesh),preview=FV.createEstimatedPreviewGuard(parent,prep,mesh),sweep=Sweep.create(parent,mesh),roots=rootIds(base);
 for(const t of scored.slice(0,40)){
  const n=t.n;if(!t.originalRegions||!audit(base,n))continue;if(!role.compare(n).eligible)continue;diagnostics.role++;if(!preview.full(n).eligible)continue;diagnostics.preview++;if(!sweep.compare(n).eligible)continue;diagnostics.estimated++;
  const targets=Support.graph(parent.placements,roots).targets.filter(id=>!t.removed.includes(id)),risk=Support.compare(Support.graph(parent.placements,roots,targets),Support.graph(n.placements,roots,targets));
  if(!risk.nonRegression)continue;diagnostics.support++;if(!clash.screen(base,n.placements).eligible)continue;diagnostics.clash++;
  const access=await Access.review({id:'automatic-native-frame-panel-recovery',placements:n.placements},progress);diagnostics.access++;
  if(access.report.status!==Access.complete||access.report.stats.residualParts||!access.chaptersLdr||access.placementHash!==H.hash(JSON.stringify(n.placements))||!same(B.parseLdr(access.chaptersLdr).inventory,access.report.nativeInventory))continue;
  const report={status:'source-recovery-intermediate',originalHash:H.hash(JSON.stringify(original.placements)),frameHash:first.placementHash,seedHash:access.placementHash,parts:n.placements.length,chapters:access.report.chapters.length,residual:0,frameInitial:frame.initial.length,frameRemaining:frame.remaining.length,frameResidual:first.report.stats.residualParts,source:t.source.foreground.views,priorSource:t.priorSource.foreground.views,originalRegions:t.originalRegions,originalBody:t.originalBody,strictPrior:t.strictPrior,diagnostics,...flags};
  return {status:report.status,seed:n,access,report,...flags};
 }
 return withheld('no exact connected assembly after trapped-panel search',diagnostics);
}
return Object.freeze({run,flags});

});
