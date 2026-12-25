#!/usr/bin/env node
// Synthetic-only multi-package comparison. Every family is regenerated and
// audited against its own complete package before any external CAD scoring.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),ME=require('../car-mechanical-integration'),F=require('./cad-fixed-frame.cjs'),Features=require('./cad-feature-feedback.cjs'),V=require('../car-visual-feedback'),B=require('../cad-bridge'),N=require('../car-nine-view-evaluation'),W=require('./leocad-worker.cjs'),Source=require('./cad-source-guide.cjs'),Arch=require('./cad-wheel-arch.cjs'),Continuity=require('./cad-continuity.cjs'),Access=require('./cad-assembly-sequence.cjs'),Rigid=require('./cad-rigid-sequence.cjs'),AccessRepair=require('./cad-access-repair.cjs'),fixture=require('./cad-portfolio-fixture.cjs'),{syntheticPrepared}=require('./cad-feedback-benchmark.cjs');
const types=['coupe','pickup','estate'],mapped=id=>!!require('../cad-native-parts').parts[id],signature=(p)=>F.hash(JSON.stringify(p));
function context(type){
 if(!types.includes(type))throw Error('Unknown synthetic portfolio family.');
 const {pack,plan,target}=fixture(type),study=ME.generate(pack,plan),portfolio=ME.cadPackagePortfolio(study,mapped),reference=F.pack(syntheticPrepared(target)),features=Features.prepare(F.unpack(reference),plan);
 return {reference,portfolio,features,mechanical:study,originalPackageId:study.candidates.find(c=>c.id===study.summary.preferredId)?.pkg.id??null};
}
function comparableMechanical(a,b){
 const aSpent=new Set(a.mechanical.consumedBays.map(z=>z.id)),bSpent=new Set(b.mechanical.consumedBays.map(z=>z.id)),corridor=f=>f.mechanical.remainingZones.find(z=>z.id==='transmission'),length=f=>{const c=corridor(f);return c?c.box.max[0]-c.box.min[0]:0;};
 const offsets=f=>f.mechanical.mounts.map(m=>Math.max(...m.offsetFromReferenceStuds.map(Math.abs))),as=offsets(a),bs=offsets(b);
 return b.mechanical.bearingContacts>=a.mechanical.bearingContacts&&[...bSpent].every(id=>aSpent.has(id))&&length(b)+1e-7>=length(a)&&bs.every((x,i)=>x<=as[i]+1e-7);
}
function crossGate(parent,next,features){
 const {family:a,design:d,result:b}=parent,{family:c,design:e,result:r}=next;
 if(!comparableMechanical(a,c)||e.hullScore+1e-7<d.hullScore)return 'Mechanical reservations, wheel contacts, offsets or hull regressed.';
 const va=V.decision(b.actual,r.actual),vn=V.decision(b.nominal,r.nominal);
 if(!va.ok||!vn.ok)return va.reason??('Nominal: '+vn.reason);
 if(!b.actual.views.filter(v=>v.weight===1).every(v=>Number.isFinite(v.rawIoUPercent)&&Number.isFinite(r.actual.views.find(q=>q.id===v.id)?.rawIoUPercent)&&r.actual.views.find(q=>q.id===v.id).rawIoUPercent+V.policy.maxTrustedViewLoss+1e-6>=v.rawIoUPercent))return 'Reviewed raw silhouette regressed.';
 if(b.features?.actual?.specHash!==features.specHash||r.features?.actual?.specHash!==features.specHash||b.features?.nominal?.specHash!==features.specHash||r.features?.nominal?.specHash!==features.specHash)throw Error('Portfolio feature reference changed.');
 const ids=Features.focus(b.features.actual).map(q=>q.id),fa=Features.decision(b.features.actual,r.features.actual,ids),fn=Features.decision(b.features.nominal,r.features.nominal,ids);
 return !fa.ok?fa.reason:!fn.ok?'Nominal feature: '+fn.reason:null;
}
function select(reference,portfolio,results,features,originalPackageId){
 const designs=portfolio.families.flatMap(f=>f.designs),ids=new Set(designs.map(d=>d.id));
 if(portfolio.physicalFitCertified!==false||ids.size!==designs.length||results.length!==designs.length||new Set(results.map(x=>x.id)).size!==results.length||results.some(x=>!ids.has(x.id)))throw Error('Invalid package evidence family.');
 const rows=[],eligible=[];
 for(const family of portfolio.families){
   if(!family.designs.length||family.designs.some(d=>d.familyId!==family.id||d.physicalFitCertified!==false)||family.mechanical.mounts.length!==4||family.zones.some(z=>z.status!=='reserved'))throw Error('Incomplete portfolio family.');
   const rs=family.designs.map(d=>results.find(x=>x.id===d.id));
   if(rs.some(r=>!r?.actual.valid||!r.nominal.valid||r.actual.scoredViews!==9||r.features?.actual?.specHash!==features.specHash||r.features?.nominal?.specHash!==features.specHash))throw Error('Missing independent nine-view evidence.');
   const choice=F.choose(reference,family.designs,rs),design=family.designs.find(d=>d.id===choice.preferredId),result=rs.find(r=>r.id===design.id);
   rows.push({id:family.id,kind:family.kind,packageId:family.packageId,config:family.config,changes:family.changes,choice,bodyStudy:choice.improved,physicalFitCertified:false});
   if(choice.improved)eligible.push({family,design,result});
 }
 const incumbent=eligible.find(x=>x.family.kind==='original'&&x.family.packageId===originalPackageId),rank=(a,b)=>b.result.actual.weightedIoUPercent-a.result.actual.weightedIoUPercent||b.result.nominal.weightedIoUPercent-a.result.nominal.weightedIoUPercent||a.design.placements.length-b.design.placements.length||a.design.id.localeCompare(b.design.id),
   comparisons=eligible.filter(x=>x!==incumbent).map(x=>({id:x.design.id,reason:incumbent?crossGate(incumbent,x,features):'No previously verified original body incumbent for this fixture.'})),
   improved=incumbent?eligible.filter(x=>comparisons.some(c=>c.id===x.design.id&&c.reason===null)).sort(rank)[0]:null;
 // New cases with no original body are exploratory verified alternatives,
 // not evidence that an existing design was improved or a physical build.
 const best=improved??incumbent??eligible.slice().sort(rank)[0];
 return {schema:'technic-cad-package-portfolio-review-v1',referenceHash:signature(reference),originalId:incumbent?.design.id??null,preferredId:best?.design.id??null,status:improved?'verified-cross-package-improvement':incumbent?'verified-original-retained':best?'verified-exploratory-body-study':'withheld',families:rows,comparisons,physicalFitCertified:false,completedVehicle:false};
}
 const optimisationPolicy=Object.freeze({maxFamilyLanes:2,maxExternalFinalistsPerFamily:3});
 function lanePlan(portfolio,review,results){
   const eligible=review.families.filter(f=>f.bodyStudy).map(f=>{
     const family=portfolio.families.find(q=>q.id===f.id),parent=family?.designs.find(d=>d.id===f.choice.preferredId),evidence=results.find(r=>r.id===parent?.id);
     if(!family||!parent||!evidence||parent.familyId!==f.id)throw Error('Missing verified portfolio parent.');
     return {family,parent,evidence};
   });
   const selected=eligible.find(x=>x.parent.id===review.preferredId);
   if(!selected){if(review.preferredId!==null)throw Error('Portfolio incumbent is not a verified family winner.');return [];}
   return [selected,...eligible.filter(x=>x!==selected).sort((a,b)=>b.evidence.actual.weightedIoUPercent-a.evidence.actual.weightedIoUPercent||b.evidence.nominal.weightedIoUPercent-a.evidence.nominal.weightedIoUPercent||a.parent.id.localeCompare(b.parent.id))].slice(0,optimisationPolicy.maxFamilyLanes);
 }
 function chooseOptimised(reference,portfolio,review,baseline,features,lanes){
   const planned=lanePlan(portfolio,review,baseline);
   if(review.referenceHash!==signature(reference)||lanes.length!==planned.length||new Set(lanes.map(l=>l.familyId)).size!==lanes.length||lanes.some(l=>!planned.some(p=>p.family.id===l.familyId)))throw Error('Invalid portfolio optimisation lanes.');
   const rows=[],verified=[];
   for(const {family,parent,evidence} of planned){
     const lane=lanes.find(l=>l.familyId===family.id),ds=lane.designs,rs=lane.results;
     if(lane.parentId!==parent.id||ds.length>optimisationPolicy.maxExternalFinalistsPerFamily||ds.some(d=>d.familyId!==family.id||d.parentId!==parent.id||d.revisionKind!=='portfolio-mixed-support-skin'||d.physicalFitCertified!==false))throw Error('Portfolio revision identity changed.');
     const featureChoice=F.chooseFeatureRevision(reference,family.designs[0],parent,evidence,ds,rs,features),
      candidates=featureChoice.candidates.map(c=>{
       const a=V.decision(evidence.actual,c.actual),n=V.decision(evidence.nominal,c.nominal),ok=c.status==='external-cad-feature-improved-revision'&&a.ok&&n.ok;
       return {...c,status:ok?'external-cad-portfolio-improved-revision':'withheld',reason:ok?null:c.reason||a.reason||('Nominal: '+n.reason)};
      }),winner=candidates.filter(c=>c.status==='external-cad-portfolio-improved-revision').sort((a,b)=>b.actual.weightedIoUPercent-a.actual.weightedIoUPercent||b.featureGain-a.featureGain||a.parts-b.parts||a.id.localeCompare(b.id))[0],
      choice={...featureChoice,schema:'technic-portfolio-family-optimisation-v1',candidates,preferredId:winner?.id??parent.id,improved:!!winner},
      design=winner?ds.find(d=>d.id===winner.id):parent,result=winner?rs.find(r=>r.id===design.id):evidence;
     rows.push({familyId:family.id,parentId:parent.id,initialIoUPercent:evidence.actual.weightedIoUPercent,finalIoUPercent:result.actual.weightedIoUPercent,choice,physicalFitCertified:false});
     verified.push({family,design,result,improved:choice.improved});
   }
   const original=planned[0],parent=verified[0];
   if(!parent)return {schema:'technic-portfolio-optimisation-v1',preferredId:null,improved:false,initialIoUPercent:null,finalIoUPercent:null,lanes:rows,comparisons:[],physicalFitCertified:false,completedVehicle:false};
   const previous={family:original.family,design:original.parent,result:original.evidence};
   const comparisons=verified.slice(1).map(x=>({id:x.design.id,reason:!x.improved?'No independently improved alternative in this family.':crossGate(parent,x,features)??crossGate(previous,x,features)})),
    winner=verified.slice(1).filter(x=>comparisons.some(q=>q.id===x.design.id&&q.reason===null)).sort((a,b)=>b.result.actual.weightedIoUPercent-a.result.actual.weightedIoUPercent||a.design.id.localeCompare(b.design.id))[0]??parent;
   const initial=original.evidence.actual.weightedIoUPercent,final=winner.result.actual.weightedIoUPercent;
   if(final+1e-7<initial)throw Error('Portfolio incumbent regressed.');
   return {schema:'technic-portfolio-optimisation-v1',referenceHash:signature(reference),parentId:original.parent.id,preferredId:winner.design.id,improved:winner.design.id!==original.parent.id,initialIoUPercent:initial,finalIoUPercent:final,lanes:rows,comparisons,physicalFitCertified:false,completedVehicle:false};
 }
// The expanded palette is exploratory until the same fixed-frame independent
// global, feature, chassis and arch protections accept a complete assembly.
const supportPaletteIds=new Set(['32009','32140','32348']),shapePaletteIds=new Set(['24119','4500','5427','42531','2509','42545']);
function choosePalette(reference,family,parent,parentEvidence,designs,results,features,before,after,skin=false){
 const paletteIds=skin?shapePaletteIds:supportPaletteIds;
 if(!Array.isArray(after)||after.length!==designs.length||new Set(after.map(a=>a.id)).size!==after.length||designs.some(d=>d.familyId!==family.id||d.parentId!==parent.id||d.revisionKind!==(skin?'portfolio-shaped-skin':'portfolio-expanded-palette')||d.physicalFitCertified!==false||d.moduleCount!==d.bodyModules.length||d.moduleCount>(skin?20:18)||d.placements.length>parent.placements.length+20||!d.placements.some(p=>paletteIds.has(p.part))))throw Error('Expanded palette candidate identity changed.');
 for(const d of designs){
   const retained=parent.bodyModules.filter(m=>!d.removedModules.includes(m.id));
   assert.deepEqual(d.bodyModules.slice(0,retained.length),retained,'Expanded palette changed retained modules.');
   assert.deepEqual(d.placements,[...family.designs[0].placements,...d.bodyModules.flatMap(m=>m.added)],'Expanded palette assembly/module membership changed.');
   assert(d.bodyModules.slice(retained.length).some(m=>m.added.some(p=>paletteIds.has(p.part))),'Expanded palette has no newly attached part.');

 }
 const chosen=F.chooseFeatureRevision(reference,family.designs[0],parent,parentEvidence,designs,results,features);
 const candidates=chosen.candidates.map(c=>{
   const m=after.find(q=>q.id===c.id);
   if(!m||m.objHash!==c.objHash||m.basis!=='verified-leocad-fixed-arch-sectors-and-nominal')throw Error('Mismatched independent palette arch evidence.');
   const a=V.decision(parentEvidence.actual,c.actual),n=V.decision(parentEvidence.nominal,c.nominal),arch=Arch.preserve(before,m.report),ok=c.status==='external-cad-feature-improved-revision'&&a.ok&&n.ok&&arch.ok;
   return {...c,archPreservation:arch,status:ok?(skin?'external-cad-shaped-skin-improved-revision':'external-cad-palette-improved-revision'):'withheld',reason:ok?null:c.reason||a.reason||n.reason||arch.reason};
 });
 const winner=candidates.filter(c=>c.status===(skin?'external-cad-shaped-skin-improved-revision':'external-cad-palette-improved-revision')).sort((a,b)=>b.actual.weightedIoUPercent-a.actual.weightedIoUPercent||a.parts-b.parts||a.id.localeCompare(b.id))[0];
 return {...chosen,schema:skin?'technic-cad-shaped-skin-choice-v1':'technic-cad-palette-choice-v1',preferredId:winner?.id??parent.id,improved:!!winner,candidates,physicalFitCertified:false};
}
function chooseShapedSkin(reference,family,parent,parentEvidence,designs,results,features,before,after){
 return choosePalette(reference,family,parent,parentEvidence,designs,results,features,before,after,true);
}
// Require a measured improvement in at least one sector of the exact
// mounted axle, not a global-only silhouette improvement elsewhere.
function mudguardArchDecision(before,after,role){
 if(!['front','rear'].includes(role))throw Error('Invalid mounted axle role.');
 const protectedSectors=Arch.preserve(before,after);
 const rows=before.sectors.filter(s=>s.id.startsWith(role+'-arch-')&&s.source&&s.nominal).map(s=>({id:s.id,...Arch.decision(before,after,[s.id])}));
 const winner=rows.find(x=>x.ok);
 return {ok:protectedSectors.ok&&!!winner,targetId:winner?.id??null,protectedSectors,rows,reason:!protectedSectors.ok?protectedSectors.reason:!winner?'No independently improved measured sector of the mounted axle.':null,physicalFitCertified:false};
}
function chooseMudguards(reference,family,parent,parentEvidence,designs,results,features,before,after){
 const ids=new Set(['42531','2509','42545']);
 if(!Array.isArray(after)||after.length!==designs.length||new Set(after.map(a=>a.id)).size!==after.length)throw Error('Mudguard evidence membership changed.');
 for(const d of designs){
   const m=d.bodyModules?.find(x=>x.id===d.mudguard?.moduleId),retained=parent.bodyModules.filter(x=>!d.removedModules?.includes(x.id));
   if(d.familyId!==family.id||d.parentId!==parent.id||d.revisionKind!=='portfolio-axle-mudguard'||d.physicalFitCertified!==false||d.moduleCount!==d.bodyModules?.length||d.moduleCount>23||d.placements.length>parent.placements.length+22||!ids.has(d.mudguard?.part)||!m||m.kind!=='mirror'||m.partId!==d.mudguard.part||m.added.filter(p=>p.part===m.partId).length!==2||!m.added.some(p=>p.part===m.partId&&JSON.stringify(p.position)===JSON.stringify(d.mudguard.position))||m.expected?.length!==4||retained.some(x=>x.id===m.id)||!d.replacementModules?.includes(m.id))throw Error('Mudguard candidate identity changed.');
   const axles=family.config?.axles?.slice().sort((a,b)=>a-b),roleIndex=(d.frontEnd==='left')===(d.mudguard.role==='front')?0:1,
    skins=m.added.filter(p=>p.part===m.partId),pos=skins.find(p=>p.position[2]>0),neg=skins.find(p=>p.position[2]<0);
   if(!axles||axles.length!==2||!['front','rear'].includes(d.mudguard.role)||d.mudguard.axle!==axles[roleIndex]||!pos||!neg||Math.abs(pos.position[0]-d.mudguard.axle)>.75||pos.axis[2]!==1||pos.along[0]!==1||neg.axis[2]!==-1||neg.along[0]!==-1||JSON.stringify(pos.position)!==JSON.stringify([neg.position[0],neg.position[1],-neg.position[2]]))throw Error('Mudguard mounted axle identity changed.');
   assert.deepEqual(d.bodyModules.slice(0,retained.length),retained,'Mudguard retained dependencies changed.');
   assert.deepEqual(d.placements,[...family.designs[0].placements,...d.bodyModules.flatMap(x=>x.added)],'Mudguard assembly membership changed.');
 }
 const chosen=F.chooseFeatureRevision(reference,family.designs[0],parent,parentEvidence,designs,results,features),candidates=chosen.candidates.map(c=>{
   const d=designs.find(x=>x.id===c.id),m=after.find(q=>q.id===c.id);
   if(!m||m.objHash!==c.objHash||m.basis!=='verified-leocad-fixed-arch-sectors-and-nominal')throw Error('Mismatched independent mudguard arch evidence.');
   const a=V.decision(parentEvidence.actual,c.actual),n=V.decision(parentEvidence.nominal,c.nominal),arch=mudguardArchDecision(before,m.report,d.mudguard.role),ok=c.status==='external-cad-feature-improved-revision'&&a.ok&&n.ok&&arch.ok;
   return {...c,archDecision:arch,status:ok?'external-cad-axle-mudguard-improved-revision':'withheld',reason:ok?null:c.reason||a.reason||n.reason||arch.reason};
 }),winner=candidates.filter(c=>c.status==='external-cad-axle-mudguard-improved-revision').sort((a,b)=>b.actual.weightedIoUPercent-a.actual.weightedIoUPercent||a.parts-b.parts||a.id.localeCompare(b.id))[0];
 return {...chosen,schema:'technic-cad-axle-mudguard-choice-v1',preferredId:winner?.id??parent.id,improved:!!winner,candidates,physicalFitCertified:false};
}
function chooseSegmentedArches(reference,family,parent,parentEvidence,designs,results,features,before,after,focusPlan,ctx){
 const Body=require('../car-coordinated-body'),arcs=Body.installedArcs(ctx.target,ctx.reserved),policy=Body.segmentedArchPolicy;
 if(focusPlan.report.schema!=='technic-arch-segment-demand-v1'||!Array.isArray(after)||after.length!==designs.length||new Set(after.map(a=>a.id)).size!==after.length)throw Error('Segmented arch evidence membership changed.');
 for(const d of designs){
   if(d.familyId!==family.id||d.parentId!==parent.id||d.revisionKind!=='portfolio-segmented-arch'||d.physicalFitCertified!==false||d.moduleCount!==d.bodyModules?.length||d.moduleCount>policy.maxModules||d.placements.length>parent.placements.length+policy.maxExtraParts||!Array.isArray(d.removedModules)||d.removedModules.length>policy.maxCut||!Array.isArray(d.replacementModules)||d.archSegments?.repairHash!==focusPlan.report.repairHash)throw Error('Segmented arch candidate identity changed.');
   const retained=parent.bodyModules.filter(x=>!d.removedModules.includes(x.id)),fresh=d.bodyModules.slice(retained.length),target=focusPlan.report.targets.find(t=>t.id===d.archSegments.targetId);
   assert.deepEqual(d.bodyModules.slice(0,retained.length),retained,'Segmented arch retained modules changed.');
   assert.deepEqual(d.placements,[...family.designs[0].placements,...d.bodyModules.flatMap(x=>x.added)],'Segmented arch assembly membership changed.');
   assert.deepEqual(fresh.map(m=>m.id),d.replacementModules);
   if(!target||new Set(d.removedModules).size!==d.removedModules.length||d.removedModules.some(id=>!parent.bodyModules.some(q=>q.id===id))||fresh.some(m=>parent.bodyModules.some(q=>q.id===m.id)||!Body.segmentModuleAllowed(m)))throw Error('Segmented arch target or new module identity changed.');
   const verified=Body.verifyMounted(ctx.target,ctx.base,{placements:d.placements,modules:d.bodyModules},ctx.verify);
   if(verified.review.outsideHullVoxels!==0||Body.hullScore(verified.review)!==d.hullScore)throw Error('Segmented arch hull evidence changed.');
   const e=Body.segmentedArchEvidence(d.bodyModules,arcs.filter(a=>a.role===target.role),fresh.map(m=>m.id));
   assert.deepEqual(e,d.archSegments.evidence,'Segmented arch physical footprint witness changed.');
   if(e.length!==1||!e[0].targetSectors.includes(target.id.split('-').at(-1)))throw Error('Segmented arch target has no fresh component witness.');
 }
 const chosen=F.chooseFeatureRevision(reference,family.designs[0],parent,parentEvidence,designs,results,features),candidates=chosen.candidates.map(c=>{
   const d=designs.find(x=>x.id===c.id),m=after.find(q=>q.id===c.id);
   if(!m||m.objHash!==c.objHash||m.basis!=='verified-leocad-fixed-arch-sectors-and-nominal')throw Error('Mismatched independent segmented arch evidence.');
   const a=V.decision(parentEvidence.actual,c.actual),n=V.decision(parentEvidence.nominal,c.nominal),arch=Arch.decision(before,m.report,[d.archSegments.targetId]),ok=c.status==='external-cad-feature-improved-revision'&&a.ok&&n.ok&&arch.ok;
   return {...c,archDecision:arch,status:ok?'external-cad-segmented-arch-improved-revision':'withheld',reason:ok?null:c.reason||a.reason||n.reason||arch.reason};
 }),winner=candidates.filter(c=>c.status==='external-cad-segmented-arch-improved-revision').sort((a,b)=>b.actual.weightedIoUPercent-a.actual.weightedIoUPercent||a.parts-b.parts||a.id.localeCompare(b.id))[0];
 return {...chosen,schema:'technic-cad-segmented-arch-choice-v1',preferredId:winner?.id??parent.id,improved:!!winner,candidates,physicalFitCertified:false};
}
function chooseHandedSkin(reference,family,parent,parentEvidence,designs,results,features,before,after,ctx){
 const Body=require('../car-coordinated-body'),parts=require('../parts').byId,policy={...Body.portfolioSearchPolicy,maxModules:28,maxExtraParts:20};
 if(!Array.isArray(after)||after.length!==designs.length||new Set(after.map(a=>a.id)).size!==after.length)throw Error('Handed skin evidence membership changed.');
 for(const d of designs){
   if(d.familyId!==family.id||d.parentId!==parent.id||d.revisionKind!=='portfolio-handed-skin'||d.physicalFitCertified!==false||d.moduleCount!==d.bodyModules?.length||d.moduleCount>policy.maxModules||d.placements.length>parent.placements.length+policy.maxExtraParts||!Array.isArray(d.removedModules)||d.removedModules.length>policy.maxCut||!Array.isArray(d.replacementModules))throw Error('Handed skin candidate identity changed.');
   const retained=parent.bodyModules.filter(x=>!d.removedModules.includes(x.id)),fresh=d.bodyModules.slice(retained.length);
   assert.deepEqual(d.bodyModules.slice(0,retained.length),retained,'Handed skin retained modules changed.');
   assert.deepEqual(d.placements,[...family.designs[0].placements,...d.bodyModules.flatMap(x=>x.added)],'Handed skin assembly membership changed.');
   assert.deepEqual(fresh.map(m=>m.id),d.replacementModules);
   if(new Set(d.removedModules).size!==d.removedModules.length||d.removedModules.some(id=>!parent.bodyModules.some(q=>q.id===id))||fresh.some(m=>parent.bodyModules.some(q=>q.id===m.id)))throw Error('Handed skin target or new module identity changed.');
   const verified=Body.verifyMounted(ctx.target,ctx.base,{placements:d.placements,modules:d.bodyModules},ctx.verify);
   if(verified.review.outsideHullVoxels!==0||Body.hullScore(verified.review)!==d.hullScore)throw Error('Handed skin hull evidence changed.');
   const pairs=fresh.filter(m=>m.mirrorPartId&&parts[m.partId]?.cadHandedMate===m.mirrorPartId&&parts[m.mirrorPartId]?.cadHandedMate===m.partId);
   if(!pairs.length)throw Error('Handed skin has no fresh genuine counterpart pair.');
   assert.deepEqual(d.bodyPartIds,[...new Set(d.bodyModules.flatMap(m=>m.mirrorPartId?[m.partId,m.mirrorPartId]:[m.partId]))].sort(),'Handed skin real-part inventory changed.');
 }
 const chosen=F.chooseFeatureRevision(reference,family.designs[0],parent,parentEvidence,designs,results,features),candidates=chosen.candidates.map(c=>{
   const d=designs.find(x=>x.id===c.id),m=after.find(q=>q.id===c.id);
   if(!m||m.objHash!==c.objHash||m.basis!=='verified-leocad-fixed-arch-sectors-and-nominal')throw Error('Mismatched independent handed skin evidence.');
   const a=V.decision(parentEvidence.actual,c.actual),n=V.decision(parentEvidence.nominal,c.nominal),arch=Arch.preserve(before,m.report),ok=c.status==='external-cad-feature-improved-revision'&&a.ok&&n.ok&&arch.ok;
   return {...c,archDecision:arch,status:ok?'external-cad-handed-skin-improved-revision':'withheld',reason:ok?null:c.reason||a.reason||n.reason||arch.reason};
 }),winner=candidates.filter(c=>c.status==='external-cad-handed-skin-improved-revision').sort((a,b)=>b.actual.weightedIoUPercent-a.actual.weightedIoUPercent||a.parts-b.parts||a.id.localeCompare(b.id))[0];
 return {...chosen,schema:'technic-cad-handed-skin-choice-v1',preferredId:winner?.id??parent.id,improved:!!winner,candidates,physicalFitCertified:false};
}
function choosePanelCarriers(reference,family,parent,parentEvidence,designs,results,features,before,after,ctx){
 const Body=require('../car-coordinated-body'),policy=Body.panelCarrierPolicy;
 if(!Array.isArray(after)||after.length!==designs.length||new Set(after.map(a=>a.id)).size!==after.length)throw Error('Panel carrier evidence membership changed.');
 for(const d of designs){
   if(d.familyId!==family.id||d.parentId!==parent.id||d.revisionKind!=='portfolio-panel-carrier'||d.physicalFitCertified!==false||d.moduleCount!==d.bodyModules?.length||d.moduleCount>policy.maxModules||d.placements.length>parent.placements.length+policy.maxExtraParts||!Array.isArray(d.removedModules)||d.removedModules.length>policy.maxCut||!Array.isArray(d.replacementModules))throw Error('Panel carrier candidate identity changed.');
   const retained=parent.bodyModules.filter(x=>!d.removedModules.includes(x.id)),fresh=d.bodyModules.slice(retained.length);
   assert.deepEqual(d.bodyModules.slice(0,retained.length),retained,'Panel carrier retained modules changed.');
   assert.deepEqual(d.placements,[...family.designs[0].placements,...d.bodyModules.flatMap(x=>x.added)],'Panel carrier assembly membership changed.');
   assert.deepEqual(fresh.map(m=>m.id),d.replacementModules);
   if(new Set(d.removedModules).size!==d.removedModules.length||d.removedModules.some(id=>!parent.bodyModules.some(q=>q.id===id))||fresh.some(m=>parent.bodyModules.some(q=>q.id===m.id)))throw Error('Panel carrier target or new module identity changed.');
   const verified=Body.verifyMounted(ctx.target,ctx.base,{placements:d.placements,modules:d.bodyModules},ctx.verify);
   if(verified.review.outsideHullVoxels!==0||Body.hullScore(verified.review)!==d.hullScore)throw Error('Panel carrier hull evidence changed.');
   const witness=Body.carrierSkinWitness(d.bodyModules,fresh.map(m=>m.id));
   if(witness.length!==1)throw Error('Panel carrier has no new genuine handed-skin carrier path.');
   assert.deepEqual(d.carrier,witness[0],'Panel carrier seat witness changed.');
   assert.deepEqual(d.bodyPartIds,[...new Set(d.bodyModules.flatMap(m=>m.mirrorPartId?[m.partId,m.mirrorPartId]:[m.partId]))].sort(),'Panel carrier real-part inventory changed.');
 }
 const chosen=F.chooseFeatureRevision(reference,family.designs[0],parent,parentEvidence,designs,results,features),candidates=chosen.candidates.map(c=>{
   const d=designs.find(x=>x.id===c.id),m=after.find(q=>q.id===c.id);
   if(!m||m.objHash!==c.objHash||m.basis!=='verified-leocad-fixed-arch-sectors-and-nominal')throw Error('Mismatched independent panel carrier evidence.');
   const a=V.decision(parentEvidence.actual,c.actual),n=V.decision(parentEvidence.nominal,c.nominal),arch=Arch.preserve(before,m.report),ok=c.status==='external-cad-feature-improved-revision'&&a.ok&&n.ok&&arch.ok;
   return {...c,archDecision:arch,status:ok?'external-cad-panel-carrier-improved-revision':'withheld',reason:ok?null:c.reason||a.reason||n.reason||arch.reason};
 }),winner=candidates.filter(c=>c.status==='external-cad-panel-carrier-improved-revision').sort((a,b)=>b.actual.weightedIoUPercent-a.actual.weightedIoUPercent||a.parts-b.parts||a.id.localeCompare(b.id))[0];
 return {...chosen,schema:'technic-cad-panel-carrier-choice-v1',preferredId:winner?.id??parent.id,improved:!!winner,candidates,physicalFitCertified:false};
}
function chooseContinuity(reference,family,parent,parentEvidence,designs,results,features,before,after,focusPlan,ctx){
 const Body=require('../car-coordinated-body'),policy=Body.continuityPolicy;
 if(focusPlan.report.schema!=='technic-continuity-demand-v1'||!Array.isArray(after)||after.length!==designs.length||new Set(after.map(a=>a.id)).size!==after.length)throw Error('Continuity evidence membership changed.');
 for(const d of designs){
   if(d.familyId!==family.id||d.parentId!==parent.id||d.revisionKind!=='portfolio-continuity'||d.physicalFitCertified!==false||d.moduleCount!==d.bodyModules?.length||d.moduleCount>policy.maxModules||d.placements.length>parent.placements.length+policy.maxExtraParts||!Array.isArray(d.removedModules)||d.removedModules.length>policy.maxCut||!Array.isArray(d.replacementModules))throw Error('Continuity candidate identity changed.');
   const retained=parent.bodyModules.filter(x=>!d.removedModules.includes(x.id)),fresh=d.bodyModules.slice(retained.length);
   assert.deepEqual(d.bodyModules.slice(0,retained.length),retained,'Continuity retained modules changed.');
   assert.deepEqual(d.placements,[...family.designs[0].placements,...d.bodyModules.flatMap(x=>x.added)],'Continuity assembly membership changed.');
   assert.deepEqual(fresh.map(m=>m.id),d.replacementModules);
   if(new Set(d.removedModules).size!==d.removedModules.length||d.removedModules.some(id=>!parent.bodyModules.some(q=>q.id===id))||fresh.some(m=>parent.bodyModules.some(q=>q.id===m.id)))throw Error('Continuity target or new module identity changed.');
   const verified=Body.verifyMounted(ctx.target,ctx.base,{placements:d.placements,modules:d.bodyModules},ctx.verify);
   if(verified.review.outsideHullVoxels!==0||Body.hullScore(verified.review)!==d.hullScore)throw Error('Continuity hull evidence changed.');
   const target=focusPlan.report.targets.find(t=>t.id===d.continuity?.targetId);
   if(!target||d.continuity.repairHash!==focusPlan.report.repairHash)throw Error('Continuity fixed target identity changed.');
   const witness=Body.continuityWitness(d.bodyModules,target,fresh.map(m=>m.id));
   if(witness.length<2)throw Error('Continuity has no two freshly mounted opposite-half witnesses.');
   assert.deepEqual(d.continuity.witness,witness,'Continuity physical footprint witness changed.');
   assert.deepEqual(d.bodyPartIds,[...new Set(d.bodyModules.flatMap(m=>m.mirrorPartId?[m.partId,m.mirrorPartId]:[m.partId]))].sort(),'Continuity real-part inventory changed.');
 }
 const chosen=F.chooseFeatureRevision(reference,family.designs[0],parent,parentEvidence,designs,results,features),candidates=chosen.candidates.map(c=>{
   const d=designs.find(x=>x.id===c.id),m=after.find(q=>q.id===c.id);
   if(!m||m.objHash!==c.objHash||m.basis!=='verified-leocad-fixed-continuity-arch-and-nominal')throw Error('Mismatched independent continuity evidence.');
   const a=V.decision(parentEvidence.actual,c.actual),n=V.decision(parentEvidence.nominal,c.nominal),arch=Arch.preserve(before.arch,m.report.arch),continuity=Continuity.decision(before.continuity,m.report.continuity,[d.continuity.targetId]),ok=c.status==='external-cad-feature-improved-revision'&&a.ok&&n.ok&&arch.ok&&continuity.ok;
   return {...c,archDecision:arch,continuityDecision:continuity,status:ok?'external-cad-continuity-improved-revision':'withheld',reason:ok?null:c.reason||a.reason||n.reason||arch.reason||continuity.reason};
 }),winner=candidates.filter(c=>c.status==='external-cad-continuity-improved-revision').sort((a,b)=>b.actual.weightedIoUPercent-a.actual.weightedIoUPercent||a.parts-b.parts||a.id.localeCompare(b.id))[0];
 return {...chosen,schema:'technic-cad-continuity-choice-v1',preferredId:winner?.id??parent.id,improved:!!winner,candidates,physicalFitCertified:false};
}
function selectedTypes(type){if(type==null)return types;if(!types.includes(type))throw Error('Unknown synthetic portfolio shard.');return [type];}
function prepare(out,selected=null){
 fs.mkdirSync(out,{recursive:true});
 for(const type of selectedTypes(selected)){
  const {reference,portfolio,originalPackageId}=context(type),dir=path.join(out,type);fs.mkdirSync(dir,{recursive:true});
  fs.writeFileSync(path.join(dir,'portfolio.json'),JSON.stringify({reference,portfolio,originalPackageId}));
  console.log(type,JSON.stringify({originalPackageId,families:portfolio.families.map(f=>({id:f.id,config:f.config,changes:f.changes,designs:f.designs.map(d=>[d.id,d.placements.length,d.moduleCount])})),diagnostics:portfolio.diagnostics}));
 }
}
function run(input,out,sourceDir=null,selected=null){
 const meshes=sourceDir?Source.load(sourceDir):null;
 for(const type of selectedTypes(selected)){
  const data=JSON.parse(fs.readFileSync(path.join(input,type,'portfolio.json'),'utf8')),fresh=context(type),dir=path.join(out,type);fs.mkdirSync(dir,{recursive:true});
  assert.equal(signature(data),signature({reference:fresh.reference,portfolio:fresh.portfolio,originalPackageId:fresh.originalPackageId}),'Saved package, chassis, bay or body differs from regenerated audited search.');
  const {reference,portfolio,originalPackageId}=data,results=[],seen=new Map();
  fs.copyFileSync(path.join(input,type,'portfolio.json'),path.join(dir,'portfolio.json'));
  function render(d){
   const file=path.join(dir,d.id+'.json'),folder=path.join(dir,d.id),key=signature(B.exportModel(d.placements).ldr);
   fs.writeFileSync(file,JSON.stringify(d));
   if(seen.has(key))fs.cpSync(seen.get(key),folder,{recursive:true});else{W.run(file,folder);seen.set(key,folder);}
   return F.evaluate(reference,d,F.loadVerified(d,folder),fresh.features);
  }
  for(const d of portfolio.families.flatMap(f=>f.designs))results.push(render(d));
  const result=select(reference,portfolio,results,fresh.features,originalPackageId);
  fs.writeFileSync(path.join(dir,'review.json'),JSON.stringify(result,null,2)+'\n');
  console.log(JSON.stringify({type,status:result.status,preferredId:result.preferredId,originalId:result.originalId,comparisons:result.comparisons,candidates:result.families.map(f=>({id:f.id,preferredId:f.choice.preferredId,choices:f.choice.candidates.map(c=>({id:c.id,status:c.status,actual:c.actual.weightedIoUPercent,nominal:c.nominal.weightedIoUPercent,reason:c.reason}))}))}));
  // Use two genuinely independent mechanical contexts; never redefine the
  // previously verified family-specific wheel/chassis base.
  if(meshes){
   const lanes=[],search=[];
   for(const {family,parent,evidence} of lanePlan(portfolio,result,results)){
     const focus=Features.focus(evidence.features.actual),guide=Source.guide(reference,parent,meshes,fresh.features,focus);
     assert.equal(guide.designHash,signature(parent));assert.equal(guide.basis,Source.BASIS);
     const trial=ME.cadPortfolioOptimise(fresh.mechanical,family,parent,guide,mapped);
     assert(trial.designs.length<=trial.policy.maxDesigns&&trial.designs.every(d=>B.audit(d.placements).complete&&d.hullScore+1e-7>=parent.hullScore&&d.moduleCount<=trial.policy.maxModules&&d.placements.length<=parent.placements.length+trial.policy.maxExtraParts));
     for(const d of trial.designs){const retained=parent.bodyModules.filter(m=>!d.removedModules.includes(m.id));assert.deepEqual(d.bodyModules.slice(0,retained.length),retained);assert.equal(d.familyId,family.id);}
     lanes.push({familyId:family.id,parentId:parent.id,designs:trial.designs,results:trial.designs.map(render)});search.push({familyId:family.id,parentId:parent.id,focus,stats:trial.stats});
   }
   const optimised=chooseOptimised(reference,portfolio,result,results,fresh.features,lanes);
   fs.writeFileSync(path.join(dir,'optimisation.json'),JSON.stringify({...optimised,search},null,2)+'\n');
   console.log(JSON.stringify({type,phase:'portfolio-optimisation',parentId:optimised.parentId,preferredId:optimised.preferredId,initialIoUPercent:optimised.initialIoUPercent,finalIoUPercent:optimised.finalIoUPercent,improved:optimised.improved,lanes:optimised.lanes.map(l=>({familyId:l.familyId,parentId:l.parentId,initialIoUPercent:l.initialIoUPercent,finalIoUPercent:l.finalIoUPercent,candidates:l.choice.candidates.map(c=>({id:c.id,actual:c.actual.weightedIoUPercent,status:c.status,reason:c.reason}))})),comparisons:optimised.comparisons}));
   // Independently registered, tyre-excluding arch sectors on the latest
   // verified portfolio incumbent (not the local source prediction).
   if(optimised.preferredId){
    const all=[...portfolio.families.flatMap(f=>f.designs),...lanes.flatMap(l=>l.designs)],allResults=[...results,...lanes.flatMap(l=>l.results)],
     incumbent=all.find(d=>d.id===optimised.preferredId),incumbentEvidence=allResults.find(r=>r.id===incumbent.id),family=portfolio.families.find(f=>f.id===incumbent.familyId),
     prepared=F.unpack(reference),arch=Arch.prepare(prepared,fresh.mechanical.plan),
     actualVisual=d=>{const mesh=F.loadVerified(d,path.join(dir,d.id)),nominal=N.geometry({placements:d.placements,ground:d.ground});return {sourceMasks:prepared.frames.map(f=>F.project(mesh,f)),nominalMasks:prepared.frames.map(f=>N.raster(nominal,f,true))};},
     baseline=actualVisual(incumbent),before=arch.assess(baseline),focusPlan=arch.demand(fresh.mechanical.study.target,baseline);
    let paletteParent=incumbent,paletteEvidence=incumbentEvidence;
    let report={schema:'technic-cad-portfolio-arch-report-v1',parentId:incumbent.id,initialIoUPercent:incumbentEvidence.actual.weightedIoUPercent,finalIoUPercent:incumbentEvidence.actual.weightedIoUPercent,plan:focusPlan.report,before,physicalFitCertified:false};
    if(focusPlan.report.targets.length){
     const guide=Source.guide(reference,incumbent,meshes,fresh.features,Features.focus(incumbentEvidence.features.actual)),
      trial=ME.cadPortfolioArchCompensation(fresh.mechanical,family,incumbent,guide,focusPlan,mapped);
     for(const d of trial.designs){assert(B.audit(d.placements).complete&&d.hullScore+1e-7>=incumbent.hullScore&&d.placements.length<=incumbent.placements.length+28&&d.moduleCount<=17);assert.equal(d.arch.repairHash,focusPlan.report.repairHash);for(const id of d.arch.retained)assert.deepEqual(d.bodyModules.find(m=>m.id===id),incumbent.bodyModules.find(m=>m.id===id));}
     const verified=trial.designs.map(render),choice=F.chooseFeatureRevision(reference,family.designs[0],incumbent,incumbentEvidence,trial.designs,verified,fresh.features),measurements=trial.designs.map(d=>({id:d.id,parentId:incumbent.id,repairHash:focusPlan.report.repairHash,targetIds:d.arch.targetIds,basis:'verified-leocad-fixed-arch-sectors-and-nominal',after:arch.assess(actualVisual(d))})),
      accepted=Arch.select(choice,trial.designs,measurements,focusPlan.report,before);
     if(accepted.improved){paletteParent=trial.designs.find(d=>d.id===accepted.preferredId);paletteEvidence=verified.find(r=>r.id===accepted.preferredId);}
     report={...report,search:trial.stats,comparison:accepted,finalIoUPercent:accepted.improved?verified.find(r=>r.id===accepted.preferredId).actual.weightedIoUPercent:report.initialIoUPercent};
    }else report.reason='No measurable unresolved arch sectors.';
    assert(report.finalIoUPercent>=report.initialIoUPercent);
    fs.writeFileSync(path.join(dir,'arch-compensation.json'),JSON.stringify(report,null,2)+'\n');
    console.log(JSON.stringify({type,phase:'portfolio-arch',parentId:report.parentId,initialIoUPercent:report.initialIoUPercent,finalIoUPercent:report.finalIoUPercent,preferredId:report.comparison?.preferredId??report.parentId,targets:focusPlan.report.targets.map(t=>({id:t.id,stations:t.stations.length})),candidates:report.comparison?.candidates.map(c=>({id:c.id,actual:c.actual.weightedIoUPercent,reason:c.reason,status:c.status,arch:c.archDecision}))}));
    // Compete only after the prior arch choice, protecting its measured sectors.
    const paletteBefore=arch.assess(actualVisual(paletteParent)),
     paletteGuide=Source.guide(reference,paletteParent,meshes,fresh.features,Features.focus(paletteEvidence.features.actual)),
     palette=ME.cadPortfolioPalette(fresh.mechanical,family,paletteParent,paletteGuide,mapped),
     paletteResults=palette.designs.map(render),
     paletteAfter=palette.designs.map((d,i)=>({id:d.id,objHash:paletteResults[i].objHash,basis:'verified-leocad-fixed-arch-sectors-and-nominal',report:arch.assess(actualVisual(d))})),
     paletteChoice=choosePalette(reference,family,paletteParent,paletteEvidence,palette.designs,paletteResults,fresh.features,paletteBefore,paletteAfter),
     finalScore=paletteChoice.improved?paletteResults.find(r=>r.id===paletteChoice.preferredId).actual.weightedIoUPercent:paletteEvidence.actual.weightedIoUPercent;
    assert(finalScore>=paletteEvidence.actual.weightedIoUPercent);
    fs.writeFileSync(path.join(dir,'palette.json'),JSON.stringify({before:paletteBefore,after:paletteAfter,choice:paletteChoice,search:palette.stats,initialIoUPercent:paletteEvidence.actual.weightedIoUPercent,finalIoUPercent:finalScore,physicalFitCertified:false},null,2)+'\n');
    console.log(JSON.stringify({type,phase:'expanded-palette',parentId:paletteParent.id,preferredId:paletteChoice.preferredId,initialIoUPercent:paletteEvidence.actual.weightedIoUPercent,finalIoUPercent:finalScore,partsUsed:palette.stats.partsUsed,candidates:paletteChoice.candidates.map(c=>({id:c.id,actual:c.actual.weightedIoUPercent,status:c.status,reason:c.reason}))}));
    const skinParent=paletteChoice.improved?palette.designs.find(d=>d.id===paletteChoice.preferredId):paletteParent,
     skinEvidence=paletteChoice.improved?paletteResults.find(r=>r.id===skinParent.id):paletteEvidence,
     skinBefore=arch.assess(actualVisual(skinParent)),skinGuide=Source.guide(reference,skinParent,meshes,fresh.features,Features.focus(skinEvidence.features.actual)),
     skin=ME.cadPortfolioShapedSkin(fresh.mechanical,family,skinParent,skinGuide,mapped),skinResults=skin.designs.map(render),
     skinAfter=skin.designs.map((d,i)=>({id:d.id,objHash:skinResults[i].objHash,basis:'verified-leocad-fixed-arch-sectors-and-nominal',report:arch.assess(actualVisual(d))})),
     skinChoice=chooseShapedSkin(reference,family,skinParent,skinEvidence,skin.designs,skinResults,fresh.features,skinBefore,skinAfter),
     skinScore=skinChoice.improved?skinResults.find(r=>r.id===skinChoice.preferredId).actual.weightedIoUPercent:skinEvidence.actual.weightedIoUPercent;
    assert(skinScore>=skinEvidence.actual.weightedIoUPercent);
    fs.writeFileSync(path.join(dir,'shaped-skin.json'),JSON.stringify({before:skinBefore,after:skinAfter,choice:skinChoice,search:skin.stats,initialIoUPercent:skinEvidence.actual.weightedIoUPercent,finalIoUPercent:skinScore,physicalFitCertified:false},null,2)+'\n');
    console.log(JSON.stringify({type,phase:'shaped-skin',parentId:skinParent.id,preferredId:skinChoice.preferredId,initialIoUPercent:skinEvidence.actual.weightedIoUPercent,finalIoUPercent:skinScore,partsUsed:skin.stats.partsUsed,candidates:skinChoice.candidates.map(c=>({id:c.id,actual:c.actual.weightedIoUPercent,status:c.status,reason:c.reason}))}));
    const mountParent=skinChoice.improved?skin.designs.find(d=>d.id===skinChoice.preferredId):skinParent,mountEvidence=skinChoice.improved?skinResults.find(r=>r.id===mountParent.id):skinEvidence,
     mountBefore=arch.assess(actualVisual(mountParent)),mountGuide=Source.guide(reference,mountParent,meshes,fresh.features,Features.focus(mountEvidence.features.actual)),
     mount=ME.cadPortfolioMudguards(fresh.mechanical,family,mountParent,mountGuide,mapped),mountResults=mount.designs.map(render),
     mountAfter=mount.designs.map((d,i)=>({id:d.id,objHash:mountResults[i].objHash,basis:'verified-leocad-fixed-arch-sectors-and-nominal',report:arch.assess(actualVisual(d))})),
     mountChoice=chooseMudguards(reference,family,mountParent,mountEvidence,mount.designs,mountResults,fresh.features,mountBefore,mountAfter),
     mountScore=mountChoice.improved?mountResults.find(r=>r.id===mountChoice.preferredId).actual.weightedIoUPercent:mountEvidence.actual.weightedIoUPercent;
    assert(mountScore>=mountEvidence.actual.weightedIoUPercent);
    fs.writeFileSync(path.join(dir,'axle-mudguard.json'),JSON.stringify({before:mountBefore,after:mountAfter,choice:mountChoice,search:mount.stats,initialIoUPercent:mountEvidence.actual.weightedIoUPercent,finalIoUPercent:mountScore,physicalFitCertified:false},null,2)+'\n');
    console.log(JSON.stringify({type,phase:'axle-mudguard',parentId:mountParent.id,preferredId:mountChoice.preferredId,initialIoUPercent:mountEvidence.actual.weightedIoUPercent,finalIoUPercent:mountScore,posed:mount.stats.rows.reduce((n,q)=>n+q.clear,0),attached:mount.stats.attached,candidates:mountChoice.candidates.map(c=>({id:c.id,actual:c.actual.weightedIoUPercent,status:c.status,reason:c.reason}))}));
    const segmentParent=mountChoice.improved?mount.designs.find(d=>d.id===mountChoice.preferredId):mountParent,segmentEvidence=mountChoice.improved?mountResults.find(r=>r.id===mountChoice.preferredId):mountEvidence,
     segmentBefore=arch.assess(actualVisual(segmentParent)),segmentGuide=Source.guide(reference,segmentParent,meshes,fresh.features,Features.focus(segmentEvidence.features.actual)),
     segmentDemand=arch.demand(fresh.mechanical.study.target,segmentGuide.assess(segmentParent.placements),true),
     segment=ME.cadPortfolioSegmentedArches(fresh.mechanical,family,segmentParent,segmentGuide,segmentDemand,mapped),segmentResults=segment.designs.map(render),
     segmentAfter=segment.designs.map((d,i)=>({id:d.id,objHash:segmentResults[i].objHash,basis:'verified-leocad-fixed-arch-sectors-and-nominal',report:arch.assess(actualVisual(d))})),
     segmentChoice=chooseSegmentedArches(reference,family,segmentParent,segmentEvidence,segment.designs,segmentResults,fresh.features,segmentBefore,segmentAfter,segmentDemand,ME.cadPortfolioContext(fresh.mechanical,family,mapped)),
     segmentScore=segmentChoice.improved?segmentResults.find(r=>r.id===segmentChoice.preferredId).actual.weightedIoUPercent:segmentEvidence.actual.weightedIoUPercent;
    assert(segmentScore>=segmentEvidence.actual.weightedIoUPercent);
    fs.writeFileSync(path.join(dir,'segmented-arch.json'),JSON.stringify({before:segmentBefore,after:segmentAfter,choice:segmentChoice,search:segment.stats,initialIoUPercent:segmentEvidence.actual.weightedIoUPercent,finalIoUPercent:segmentScore,physicalFitCertified:false},null,2)+'\n');
    console.log(JSON.stringify({type,phase:'segmented-arch',parentId:segmentParent.id,preferredId:segmentChoice.preferredId,initialIoUPercent:segmentEvidence.actual.weightedIoUPercent,finalIoUPercent:segmentScore,composed:segment.stats.composed,candidates:segmentChoice.candidates.map(c=>({id:c.id,actual:c.actual.weightedIoUPercent,status:c.status,reason:c.reason}))}));
    const handedParent=segmentChoice.improved?segment.designs.find(d=>d.id===segmentChoice.preferredId):segmentParent,handedEvidence=segmentChoice.improved?segmentResults.find(r=>r.id===segmentChoice.preferredId):segmentEvidence,
     handedBefore=arch.assess(actualVisual(handedParent)),handedGuide=Source.guide(reference,handedParent,meshes,fresh.features,Features.focus(handedEvidence.features.actual)),
     handed=ME.cadPortfolioHandedSkin(fresh.mechanical,family,handedParent,handedGuide,mapped),handedResults=handed.designs.map(render),
     handedAfter=handed.designs.map((d,i)=>({id:d.id,objHash:handedResults[i].objHash,basis:'verified-leocad-fixed-arch-sectors-and-nominal',report:arch.assess(actualVisual(d))})),
     handedChoice=chooseHandedSkin(reference,family,handedParent,handedEvidence,handed.designs,handedResults,fresh.features,handedBefore,handedAfter,ME.cadPortfolioContext(fresh.mechanical,family,mapped)),
     handedScore=handedChoice.improved?handedResults.find(r=>r.id===handedChoice.preferredId).actual.weightedIoUPercent:handedEvidence.actual.weightedIoUPercent;
    assert(handedScore>=handedEvidence.actual.weightedIoUPercent);
    fs.writeFileSync(path.join(dir,'handed-skin.json'),JSON.stringify({before:handedBefore,after:handedAfter,choice:handedChoice,search:handed.stats,initialIoUPercent:handedEvidence.actual.weightedIoUPercent,finalIoUPercent:handedScore,physicalFitCertified:false},null,2)+'\n');
    console.log(JSON.stringify({type,phase:'handed-skin',parentId:handedParent.id,preferredId:handedChoice.preferredId,initialIoUPercent:handedEvidence.actual.weightedIoUPercent,finalIoUPercent:handedScore,partsUsed:handed.stats.partsUsed,candidates:handedChoice.candidates.map(c=>({id:c.id,actual:c.actual.weightedIoUPercent,status:c.status,reason:c.reason}))}));
    const carrierParent=handedChoice.improved?handed.designs.find(d=>d.id===handedChoice.preferredId):handedParent,carrierEvidence=handedChoice.improved?handedResults.find(r=>r.id===carrierParent.id):handedEvidence,
     carrierBefore=arch.assess(actualVisual(carrierParent)),carrierGuide=Source.guide(reference,carrierParent,meshes,fresh.features,Features.focus(carrierEvidence.features.actual)),
     carrier=ME.cadPortfolioPanelCarriers(fresh.mechanical,family,carrierParent,carrierGuide,mapped),carrierResults=carrier.designs.map(render),
     carrierAfter=carrier.designs.map((d,i)=>({id:d.id,objHash:carrierResults[i].objHash,basis:'verified-leocad-fixed-arch-sectors-and-nominal',report:arch.assess(actualVisual(d))})),
     carrierChoice=choosePanelCarriers(reference,family,carrierParent,carrierEvidence,carrier.designs,carrierResults,fresh.features,carrierBefore,carrierAfter,ME.cadPortfolioContext(fresh.mechanical,family,mapped)),
     carrierScore=carrierChoice.improved?carrierResults.find(r=>r.id===carrierChoice.preferredId).actual.weightedIoUPercent:carrierEvidence.actual.weightedIoUPercent;
    assert(carrierScore>=carrierEvidence.actual.weightedIoUPercent);
    fs.writeFileSync(path.join(dir,'panel-carrier.json'),JSON.stringify({before:carrierBefore,after:carrierAfter,choice:carrierChoice,search:carrier.stats,initialIoUPercent:carrierEvidence.actual.weightedIoUPercent,finalIoUPercent:carrierScore,physicalFitCertified:false},null,2)+'\n');
    console.log(JSON.stringify({type,phase:'panel-carrier',parentId:carrierParent.id,preferredId:carrierChoice.preferredId,initialIoUPercent:carrierEvidence.actual.weightedIoUPercent,finalIoUPercent:carrierScore,mounted:carrier.stats.mounted,candidates:carrierChoice.candidates.map(c=>({id:c.id,actual:c.actual.weightedIoUPercent,status:c.status,reason:c.reason}))}));
    const continuityParent=carrierChoice.improved?carrier.designs.find(d=>d.id===carrierChoice.preferredId):carrierParent,continuityEvidence=carrierChoice.improved?carrierResults.find(r=>r.id===continuityParent.id):carrierEvidence,
     continuityMetric=Continuity.prepare(F.unpack(reference),fresh.mechanical.plan),continuityVisual=actualVisual(continuityParent),continuityBefore={arch:arch.assess(continuityVisual),continuity:continuityMetric.assess(continuityVisual)},continuityGuide=Source.guide(reference,continuityParent,meshes,fresh.features,Features.focus(continuityEvidence.features.actual)),
     continuityPlan=continuityMetric.demand(fresh.mechanical.study.target,continuityGuide.assess(continuityParent.placements)),
     continuity=ME.cadPortfolioContinuity(fresh.mechanical,family,continuityParent,continuityGuide,continuityPlan,mapped),continuityResults=continuity.designs.map(render),
     continuityAfter=continuity.designs.map((d,i)=>{const v=actualVisual(d);return {id:d.id,objHash:continuityResults[i].objHash,basis:'verified-leocad-fixed-continuity-arch-and-nominal',report:{arch:arch.assess(v),continuity:continuityMetric.assess(v)}};}),
     continuityChoice=chooseContinuity(reference,family,continuityParent,continuityEvidence,continuity.designs,continuityResults,fresh.features,continuityBefore,continuityAfter,continuityPlan,ME.cadPortfolioContext(fresh.mechanical,family,mapped)),
     continuityScore=continuityChoice.improved?continuityResults.find(r=>r.id===continuityChoice.preferredId).actual.weightedIoUPercent:continuityEvidence.actual.weightedIoUPercent;
    assert(continuityScore>=continuityEvidence.actual.weightedIoUPercent);
    fs.writeFileSync(path.join(dir,'continuity.json'),JSON.stringify({before:continuityBefore,after:continuityAfter,choice:continuityChoice,search:continuity.stats,initialIoUPercent:continuityEvidence.actual.weightedIoUPercent,finalIoUPercent:continuityScore,physicalFitCertified:false},null,2)+'\n');
    console.log(JSON.stringify({type,phase:'continuity',parentId:continuityParent.id,preferredId:continuityChoice.preferredId,initialIoUPercent:continuityEvidence.actual.weightedIoUPercent,finalIoUPercent:continuityScore,composed:continuity.stats.composed,candidates:continuityChoice.candidates.map(c=>({id:c.id,actual:c.actual.weightedIoUPercent,status:c.status,reason:c.reason}))}));
    // Independent visual acceptance is necessary, never sufficient for an
    // access-aware recommendation. Keep the earlier visual report separate.
    const rigid=Rigid.select(reference,continuityParent,continuityEvidence,continuity.designs,continuityChoice),access=rigid.cardinal,accessDesign=access.improved?continuity.designs.find(d=>d.id===access.preferredId):continuityParent,
     sequence=Access.verify(accessDesign.placements,access.selectedReport),rigidDesign=rigid.improved?continuity.designs.find(d=>d.id===rigid.preferredId):continuityParent,
     hierarchical=Rigid.verify(rigidDesign.placements,rigid.selectedReport);
    let illustration={status:'withheld-no-complete-nominal-rigid-sequence',physicalFitCertified:false};
    if(hierarchical.status==='conditional-nominal-rigid-sequence-found'){
     const sequenceInput=path.join(dir,'sequence-chapters.json'),sequenceDir=path.join(dir,'sequence-illustrations');
     fs.writeFileSync(sequenceInput,JSON.stringify({...rigidDesign,cadStepGroups:hierarchical.chapters}));
     const verified=W.run(sequenceInput,sequenceDir);
     assert.equal(verified.status,'external-cad-evidence-verified');assert.equal(verified.partCount,rigidDesign.placements.length);assert.equal(verified.artifactEvidence.images.filter(i=>i.file.startsWith('step-')).length,hierarchical.chapters.length);
     illustration={status:'verified-provisional-hierarchical-chapter-renders',chapterCount:hierarchical.chapters.length,artifactHashes:verified.artifactHashes,physicalFitCertified:false};
    }
    fs.writeFileSync(path.join(dir,'sequence-access.json'),JSON.stringify({...access,illustration:{status:sequence.status==='conditional-nominal-cardinal-sequence-found'?'see-hierarchical-sequence-report':'withheld-no-complete-nominal-sequence',physicalFitCertified:false}},null,2)+'\n');
    const {cardinal,...hierarchicalReport}=rigid;
    fs.writeFileSync(path.join(dir,'rigid-sequence.json'),JSON.stringify({...hierarchicalReport,illustration},null,2)+'\n');
    console.log(JSON.stringify({type,phase:'sequence-access',visualPreferredId:access.visualPreferredId,preferredId:access.preferredId,score:access.score,residualBefore:access.before.stats.residualParts,residualAfter:sequence.stats.residualParts,status:sequence.status,physicalFitCertified:false}));
    console.log(JSON.stringify({type,phase:'rigid-sequence',visualPreferredId:rigid.visualPreferredId,cardinalPreferredId:rigid.cardinalPreferredId,preferredId:rigid.preferredId,score:rigid.score,singletonResidual:hierarchical.stats.singletonResidualParts,residual:hierarchical.stats.residualParts,rigidOperations:hierarchical.stats.rigidOperations,status:hierarchical.status,candidates:rigid.candidates.map(c=>({id:c.id,score:c.score,access:c.access,eligible:c.eligible})),illustration:illustration.status,physicalFitCertified:false}));
    const rigidEvidence=rigid.improved?continuityResults.find(r=>r.id===rigid.preferredId):continuityEvidence,
     repairGuide=Source.guide(reference,rigidDesign,meshes,fresh.features,Features.focus(rigidEvidence.features.actual)),
     accessCtx=ME.cadPortfolioContext(fresh.mechanical,family,mapped),
     repair=AccessRepair.repair(reference,fresh.mechanical.plan,accessCtx,rigidDesign,repairGuide,mapped),
     accessMeasurements=(d,r)=>{const v=actualVisual(d);return {id:d.id,basis:'verified-leocad-fixed-arch-continuity',objHash:r.objHash,arch:arch.assess(v),continuity:continuityMetric.assess(v)};},
     accessBefore=accessMeasurements(rigidDesign,rigidEvidence),
     independentlyChoose=search=>{const results=search.designs.map(render);return AccessRepair.choose(reference,accessCtx,rigidDesign,rigidEvidence,search.designs,results,accessBefore,search.designs.map((d,i)=>accessMeasurements(d,results[i])));},
     primaryRepairChoice=independentlyChoose(repair),
     projectedRepair=!primaryRepairChoice.improved&&primaryRepairChoice.before.stats.residualParts?AccessRepair.repair(reference,fresh.mechanical.plan,accessCtx,rigidDesign,repairGuide,mapped,{projected:true}):null,
     repairChoice=projectedRepair?independentlyChoose(projectedRepair):primaryRepairChoice,
     repairDesign=repairChoice.improved?(projectedRepair??repair).designs.find(d=>d.id===repairChoice.preferredId):rigidDesign,
     repairSequence=Rigid.verify(repairDesign.placements,repairChoice.selectedReport);
    let repairIllustration={status:'withheld-no-complete-nominal-rigid-sequence',physicalFitCertified:false};
    if(repairSequence.status==='conditional-nominal-rigid-sequence-found'){
     if(!repairChoice.improved)repairIllustration={status:'see-hierarchical-sequence-report',physicalFitCertified:false};
     else {
      const input=path.join(dir,'access-repair-chapters.json'),output=path.join(dir,'access-repair-illustrations');
      fs.writeFileSync(input,JSON.stringify({...repairDesign,cadStepGroups:repairSequence.chapters}));
      const verified=W.run(input,output);
      assert.equal(verified.status,'external-cad-evidence-verified');assert.equal(verified.partCount,repairDesign.placements.length);assert.equal(verified.artifactEvidence.images.filter(i=>i.file.startsWith('step-')).length,repairSequence.chapters.length);
      repairIllustration={status:'verified-provisional-hierarchical-chapter-renders',chapterCount:repairSequence.chapters.length,artifactHashes:verified.artifactHashes,physicalFitCertified:false};
     }
    }
    fs.writeFileSync(path.join(dir,'access-repair.json'),JSON.stringify({...repairChoice,search:repair.stats,projectionSearch:projectedRepair?.stats??null,primaryChoice:projectedRepair?primaryRepairChoice:null,illustration:repairIllustration},null,2)+'\n');
    console.log(JSON.stringify({type,phase:'access-repair',projectionFallback:!!projectedRepair,parentId:rigidDesign.id,preferredId:repairChoice.preferredId,initialScore:repairChoice.initialScore,score:repairChoice.score,residualBefore:repairChoice.before.stats.residualParts,residualAfter:repairSequence.stats.residualParts,status:repairSequence.status,candidates:repairChoice.candidates.map(c=>({id:c.id,score:c.score,access:c.access,mode:c.mode,status:c.status,reason:c.reason})),illustration:repairIllustration.status,physicalFitCertified:false}));



   }
  }else fs.writeFileSync(path.join(dir,'optimisation.json'),JSON.stringify({reason:'Pinned source triangles not supplied.',physicalFitCertified:false},null,2)+'\n');

 }
}
if(require.main===module){const [mode,input,out,sourceDir,selected]=process.argv.slice(2);if(mode==='prepare'&&input)prepare(input,out);else if(mode==='run'&&input&&out)run(input,out,sourceDir,selected);else throw Error('Usage: cad-package-portfolio.cjs prepare <inputs> [vehicle] | run <inputs> <evidence> [pinned-source-dir] [vehicle]');}
module.exports={types,selectedTypes,context,select,crossGate,comparableMechanical,lanePlan,chooseOptimised,choosePalette,chooseShapedSkin,chooseMudguards,mudguardArchDecision,chooseSegmentedArches,chooseHandedSkin,choosePanelCarriers,chooseContinuity,optimisationPolicy,prepare,run};
