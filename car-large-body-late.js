/* Fill remaining accessible contour ports on an unchanged original. Only
 * retry previously withheld stages; no accepted groups or parts are replaced. */
(function(root,f){const local=typeof module==='object'&&module.exports,api=f(local?require('./connections'):root.TechnicConnections,local?require('./cad-bridge'):root.TechnicCadBridge,local?require('./car-exterior-skin'):root.TechnicCarExteriorSkin,local?require('./car-shape-review'):root.TechnicCarShapeReview,local?require('./car-accuracy'):root.TechnicCarAccuracy,local?require('./car-nine-view-evaluation'):root.TechnicNineViewEvaluation,local?require('./car-exact-source-evaluator'):root.TechnicExactSourceEvaluator,local?require('./cad-graft-source-clash'):root.TechnicGraftSourceClash,local?require('./car-candidate-access'):root.TechnicCandidateAccess);if(local)module.exports=api;else root.TechnicLargeBodyLate=api;})(typeof globalThis!=='undefined'?globalThis:this,function(C,B,S,Shape,A,N,E,Clash,Access){'use strict';
 const stages=[['halfPinSkin','refineHalfPins'],['flankSkin','refineFlanks'],['shapedSkin','refineShaped'],['supportedArches','refineArchSupports'],['widerRoof','refineWiderRoof'],['widerDecks','refineWiderDecks'],['taperedContours','refineTapered'],['supportedContours','refineSupportedContours'],['quarterSkin','refineQuarters'],['transitionSkin','refineTransitions'],['crossSectionSkin','refineCrossSections'],['archArcSkin','refineArchArcs']];
 async function run(original,prepared,meshes,source,progress=()=>{},featureGuard=null){
   if(!A.protectExterior(original,original,S)||!C.validateAssembly(original.placements).ok)throw Error('Validated original body required.');
   const exact=E.create(prepared,meshes,original.mount.groundPlaneStuds??0),clash=Clash.create(meshes),continuity=S.continuityEvaluator(original),nominal=N.sourceEvaluator(prepared),accepted=[],stats={};
   const primary=source.uploadedEndRole,endProfiles={front:primary==='front'?source.front.profile:source.oppositeEnd.profile,rear:primary==='rear'?source.front.profile:source.oppositeEnd.profile,primary};
   const baseScore=exact.score(original);if(!['front','left','rear','overhead'].every(id=>baseScore.views.some(v=>v.id===id&&v.basis==='uploaded-photo'&&v.overlapPixels!==null&&Number.isFinite(v.iouPercent))))throw Error('Original clips a required fixed source view.');
   let current=original;
   for(const [field,method] of stages){
     // The original stage's reported groups and actual parts must both be empty.
     const prior=current[field];if(prior&&(prior.groups?.length||prior.partIds?.length||prior.addedParts))continue;
     const l={...current};delete l[field];
     const guard=(_before,after)=>A.preservesSeed(current,after)&&A.protectExterior(original,after,S)&&A.protectExterior(current,after,S)&&Shape.preservesRegions(Shape.regionalReview(current).regions,Shape.regionalReview(after).regions)&&continuity.compare(original,after,{exact:false}).eligible&&nominal.compare(current,after).eligible&&exact.compare(current,after).eligible&&(!featureGuard||featureGuard.compare(after).eligible)&&clash.screen(current.placements,after.placements).eligible;
     try{
       const x=S[method](l,original.featureCues??{features:[]},{maxParts:Math.min(current.placements.length+90,C.LEGACY_GENERATION_MAX),largeContours:true,sourceEvaluator:exact,candidateGuard:guard,endProfiles}),gate=exact.compare(current,x);
       if(x.placements.length>current.placements.length&&gate.views.some(v=>v.after>v.before)&&guard(current,x)&&B.audit(x.placements).complete&&B.verifyRoundTrip(x.placements).unchanged){
         accepted.push({label:field,parts:x.placements.length-current.placements.length,gate});current=x;progress('Accepted late contour '+field+' · '+current.placements.length+' parts');
       }else stats[field]=x.placements.length>current.placements.length?'protected final comparison withheld':x[field]?.reason??'no eligible additions';
     }catch(e){stats[field]=e.message;}
   }
   const final=exact.compare(original,current),sourceClash=clash.screen(original.placements,current.placements),summary={original:original.placements.length,donor:null,final:current.placements.length,groups:stages.length,accepted,stats,exactSource:final,sourceClash,physicalFitCertified:false,releaseEligible:false};
   if(!accepted.length||!final.eligible||!sourceClash.eligible||!A.protectExterior(original,current,S))return {candidate:null,summary};
   const access=await Access.review({id:'large-body-late-refinement',placements:current.placements},progress),replayed=access.report.status===Access.complete&&!!access.chaptersLdr;
   summary.access={status:access.report.status,chapters:access.report.chapters.length,replayed};
   return {candidate:replayed?current:null,access:replayed?access:null,summary};
 }
 return Object.freeze({run});
});
