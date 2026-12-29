/* Source-priority second finishing pass. Preserve every incumbent part,
 * mate, accepted coverage and visible appearance metadata. */
(function(root,f){const local=typeof module==='object'&&module.exports,api=f(local?require('./connections'):root.TechnicConnections,local?require('./cad-bridge'):root.TechnicCadBridge,local?require('./car-exterior-skin'):root.TechnicCarExteriorSkin,local?require('./car-accuracy'):root.TechnicCarAccuracy,local?require('./car-shape-review'):root.TechnicCarShapeReview,local?require('./car-nine-view-evaluation'):root.TechnicNineViewEvaluation,local?require('./car-exact-source-evaluator'):root.TechnicExactSourceEvaluator,local?require('./cad-graft-source-clash'):root.TechnicGraftSourceClash,local?require('./car-candidate-access'):root.TechnicCandidateAccess,local?require('./car-roof-skin'):root.TechnicCarRoofSkin,local?require('./car-cabin-glazing'):root.TechnicCarGlazing);if(local)module.exports=api;else root.TechnicSelectedBodyRepeat=api;})(typeof globalThis!=='undefined'?globalThis:this,function(C,B,Skin,Accuracy,Shape,N,Exact,Clash,Access,Roof,Windows){'use strict';
const stages=[['exteriorSkin','refine'],['sideRelaySkin','refineRelays'],['surfaceExtension','refineExtensions'],['halfPinSkin','refineHalfPins'],['flankSkin','refineFlanks'],['shapedSkin','refineShaped'],['supportedArches','refineArchSupports'],['widerRoof','refineWiderRoof'],['widerDecks','refineWiderDecks'],['taperedContours','refineTapered'],['supportedContours','refineSupportedContours'],['quarterSkin','refineQuarters'],['transitionSkin','refineTransitions'],['crossSectionSkin','refineCrossSections'],['archArcSkin','refineArchArcs']];
function restore(x,old,field){
 const n={...x},r=n[field];delete n.retainedContourPaint;delete n.retainedContourExtensionDepths;
 if(old){n[field]={...old,...r,before:old.before,arcBefore:old.arcBefore,appearance:{...old.appearance,...r?.appearance},groups:[...(old.groups??[]),...(r?.groups??[])],partIds:[...(old.partIds??[]),...(r?.partIds??[])],addedParts:(old.partIds?.length??0)+(r?.partIds?.length??0),extensionDepths:{...old.extensionDepths,...r?.extensionDepths}};if(old.status&&r?.status==='withheld'&&old.groups?.length)n[field].status=old.status;}return n;
}
const Reservation=require('./car-steered-body-reservation-research');
async function run(original,starting,prepared,meshes,source,progress=()=>{},featureGuard=null,options={}){
 if(!Accuracy.preservesSeed(original,starting)||!Accuracy.protectExterior(original,starting,Skin))throw Error('Validated unchanged original and accepted starting geometry required.');
 const exact=Exact.create(prepared,meshes,original.mount.groundPlaneStuds??0),nominal=N.sourceEvaluator(prepared),clash=Clash.create(meshes),continuity=Skin.continuityEvaluator(starting),accepted=[],stats={};
 const depth=options.depthRanker??null,tag=options.prefix??'repeat-',primary=source.uploadedEndRole,endProfiles={front:primary==='front'?source.front.profile:source.oppositeEnd.profile,rear:primary==='rear'?source.front.profile:source.oppositeEnd.profile,primary};
 const baseScore=exact.score(original);if(!['front','left','rear','overhead'].every(id=>baseScore.views.some(v=>v.id===id&&v.basis==='uploaded-photo'&&v.overlapPixels!==null&&Number.isFinite(v.iouPercent))))throw Error('Original clips a required fixed source view.');
 const reserve=Reservation.create(starting);let current=starting;
 for(const [i,[field,method]] of stages.entries()){
   const previous=current,old=previous[field],l={...previous,retainedContourPaint:{...old?.appearance},retainedContourExtensionDepths:Object.assign({},...stages.map(([k])=>previous[k]?.extensionDepths??{}))};delete l[field];
   const guard=(_a,x)=>{const n=restore(x,old,field);const d=depth?.rankAdditions(previous,n.placements.slice(previous.placements.length));return reserve.full(n)&&(!d||d.eligible)&& Accuracy.preservesSeed(previous,n)&&Accuracy.protectExterior(starting,n,Skin)&&Accuracy.protectExterior(previous,n,Skin)&&Shape.preservesRegions(Shape.regionalReview(previous).regions,Shape.regionalReview(n).regions)&&continuity.compare(starting,n,{exact:false}).eligible&&nominal.compare(previous,n).eligible&&exact.compare(previous,n).eligible&&(!featureGuard||featureGuard.compare(n).eligible)&&clash.screen(previous.placements,n.placements).eligible;};
   try{
     const evaluator={...exact,rankAdditions:(seed,added)=>{const e=exact.rankAdditions(seed,added),d=depth?.rankAdditions(seed,added);return {...e,eligible:e.eligible&&(!d||d.eligible)&&reserve.group({added}),gain:e.gain>0?e.gain:Math.max(0,d?.gain??0),depthGain:d?.gain??0};}};
     const x=Skin[method](l,starting.featureCues??{features:[]},{repeatContourPrefix:tag+i+'-',allStagesSource:true,allowNeutralSourceRecovery:!!depth,largeContours:true,maxGroups:3,maxParts:Math.min(C.MAX,previous.placements.length+90),sourceEvaluator:evaluator,candidateGuard:guard,roofReview:Roof.roofReview,windowReview:Windows.review,endProfiles}),n=restore(x,old,field),gate=exact.compare(previous,n);
     if(n.placements.length>previous.placements.length&&(gate.views.some(v=>v.after>v.before)||(depth?.rankAdditions(previous,n.placements.slice(previous.placements.length)).gain??0)>0)&&guard(previous,x)&&B.audit(n.placements).complete&&B.verifyRoundTrip(n.placements).unchanged){
       accepted.push({label:field,parts:n.placements.length-previous.placements.length,gate,search:x[field].sourceSearch,guard:x[field].candidateGuard});current=n;progress('Repeated source-priority contour '+field+' · '+current.placements.length+' parts');
     }else stats[field]={reason:x[field]?.reason??'Protected final candidate withheld',source:x[field]?.sourceSearch,guard:x[field]?.candidateGuard,partsAdded:n.placements.length-previous.placements.length};
   }catch(e){stats[field]={reason:e.message};}
 }
 const gate=exact.compare(original,current),increment=exact.compare(starting,current),sourceClash=clash.screen(original.placements,current.placements);
 const summary={original:original.placements.length,starting:starting.placements.length,donor:null,final:current.placements.length,groups:stages.length,accepted,stats,exactSource:gate,repeatSource:increment,sourceClash,physicalFitCertified:false,releaseEligible:false};
 if(!accepted.length||!gate.eligible||gate.guardedViews!==4||!increment.eligible||!Accuracy.preservesSeed(original,current)||!sourceClash.eligible||!Accuracy.protectExterior(original,current,Skin))return {candidate:null,summary};
 const access=await Access.review({id:'large-body-repeat-refinement',placements:current.placements},progress),replayed=access.report.status===Access.complete&&access.report.stats.residualParts===0&&!!access.chaptersLdr;
 summary.access={status:access.report.status,chapters:access.report.chapters.length,replayed};
 return {candidate:replayed?current:null,access:replayed?access:null,summary};
}
return Object.freeze({run,restore});
});
