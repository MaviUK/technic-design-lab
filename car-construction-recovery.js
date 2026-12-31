/* Explicit alternative construction recovery on the immutable mounted
 * seed. Never overwrites the original candidate. No physical claim. */
(function(root,f){const node=typeof module==='object'&&module.exports,api=f(node?require('./car-accuracy'):root.TechnicCarAccuracy,node?require('./car-exterior-skin'):root.TechnicCarExteriorSkin,node?require('./car-fascia'):root.TechnicCarFascia,node?require('./car-nine-view-evaluation'):root.TechnicNineViewEvaluation,node?require('./car-exact-source-evaluator'):root.TechnicExactSourceEvaluator,node?require('./car-fascia-replacement'):root.TechnicFasciaReplacement,node?require('./cad-graft-source-clash'):root.TechnicGraftSourceClash,node?require('./car-candidate-access'):root.TechnicCandidateAccess,node?require('./cad-bridge'):root.TechnicCadBridge,node?require('./connections'):root.TechnicConnections,node?require('./car-shape-review'):root.TechnicCarShapeReview,node?require('./car-fascia-carrier-recovery'):root.TechnicFasciaCarrierRecovery,node?require('./car-protected-deck-recovery'):root.TechnicProtectedDeckRecovery,node?require('./car-large-body-repeat'):root.TechnicLargeBodyRepeat,node?require('./car-fascia-visibility'):root.TechnicFasciaVisibility,node?require('./car-four-photo-end-relay'):root.TechnicFourPhotoEndRelay);if(node)module.exports=api;else root.TechnicConstructionRecovery=api;})(typeof globalThis!=='undefined'?globalThis:this,function(A,Skin,F,N,E,FR,Clash,Access,B,C,Shape,Carrier,Deck,Repeat,FV,EndRelay){
'use strict';const schema='technic-construction-recovery-v1',same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),complete=r=>r?.report?.status===Access.complete&&r.report.stats.residualParts===0&&!!r.chaptersLdr,flags={physicalFitCertified:false,independentCADAccepted:false},required=['front','left','rear','overhead'];
async function run(job,meshes,progress=()=>{}){
 const {base,incumbent,target,source,cues}=job??{};if(!base||!incumbent||!target||!source||!cues||!Array.isArray(cues.features)||!A.preservesSeed(base,incumbent)||incumbent.placements.length>650||!incumbent.bodyFirstStudy)throw Error('An unchanged ordinary mounted body-first model and original detected cues are required.');
 const fixed=N.prepare(target,source);if(!required.every(id=>fixed.frames.some((f,i)=>f.pose.id===id&&fixed.refs[i]?.basis==='uploaded-photo'&&fixed.registered[i]&&!fixed.registered[i].clipped&&fixed.registered[i].mask.some(Boolean))))throw Error('Four explicitly assigned scoreable uploaded views required.');
 const summary={original:incumbent.placements.length,final:incumbent.placements.length,recovery:true,alternatives:[],...flags};
 progress('Checking whether the original already has a complete provisional sequence…');
 const initial=await Access.review({id:'construction-recovery-original',placements:incumbent.placements},progress);summary.originalAccess={status:initial.report.status,residual:initial.report.stats.residualParts};if(complete(initial))return {schema,candidate:null,access:null,summary:{...summary,reason:'Original already has a complete replayed provisional sequence.'},...flags};
 if(initial.report.status!=='nominal-rigid-sequence-incomplete'||!summary.originalAccess.residual)throw Error('Original must remain statically valid with unresolved provisional parts.');
 // Try only the exact measured local interlock before the legacy full-body alternatives.
 if(EndRelay){const relay=await EndRelay.run(job,meshes,initial,progress);if(relay)return relay;}
 const exact=E.create(fixed,meshes,incumbent.mount.groundPlaneStuds??0),roles=FR.create(incumbent,fixed,meshes),sourceClash=Clash.create(meshes),primary=source.uploadedEndRole,endProfiles={front:primary==='front'?source.front.profile:source.oppositeEnd.profile,rear:primary==='rear'?source.front.profile:source.oppositeEnd.profile,primary};
 const eligible=[],score=row=>row.exactSource.views.filter(v=>!v.advisory).reduce((n,v)=>n+v.after,0);
 async function check(x,route,detail){const row={route,detail,...flags};summary.alternatives.push(row);try{if(!x||!A.preservesSeed(base,x)||x.placements.length>1000||!B.audit(x.placements).complete||!B.verifyRoundTrip(x.placements).unchanged)throw Error('Original mounted seed or mapped static geometry changed.');
 let n=0;while(n<Math.min(x.placements.length,incumbent.placements.length)&&same(x.placements[n],incumbent.placements[n]))n++;while(n>=base.placements.length&&!C.validateAssembly(incumbent.placements.slice(0,n)).ok)n--;if(n<base.placements.length)throw Error('No unchanged, connected original source prefix.');
 row.parts=x.placements.length;row.commonPrefix=n;row.exactSource=exact.compare(incumbent,x);row.retainedFeatures=roles.compare(x);row.sourceClash=sourceClash.screen(incumbent.placements.slice(0,n),x.placements);row.nominalRegions=Shape.preservesRegions(Shape.regionalReview(incumbent).regions,Shape.regionalReview(x).regions);row.nominalExterior=A.protectExterior(incumbent,x,Skin);
 if(!row.exactSource.eligible||row.exactSource.guardedViews!==4||!row.retainedFeatures.eligible||!row.sourceClash.eligible||!row.nominalRegions||!row.nominalExterior){row.reason='At least one exact source, cue, clash, or previously protected nominal region gate regressed.';return;}
 const access=await Access.review({id:'construction-recovery-'+route,placements:x.placements},progress);row.access={status:access.report.status,chapters:access.report.chapters.length,residual:access.report.stats.residualParts,replayed:complete(access)};if(!row.access.replayed){row.reason='Alternative still has unresolved provisional parts.';return;}eligible.push({x,row,access});
 }catch(e){row.reason=e.message;}}
 for(const setback of [2,0]){
   const route='recessed-end-frame-'+setback;progress('Rebuilding the immutable original seed with access-aware fascia supports: '+setback+' stud setback.');
   try{
     const x=A.assembleBodyFirst({...base,constructionRecovery:{localFasciaAccess:true,wideFascia:true,endFrameSetback:setback}},Skin,cues,F,{photoEvaluator:N.sourceEvaluator(fixed),regionalRepair:true,continuityRepair:true,endProfiles,archArcRepair:true});
     await check(x,route,'initial');
     const initialAlternative=await Access.review({id:route+'-intermediate',placements:x.placements},progress);if(!complete(initialAlternative))continue;
     const role=roles.compare(x);if(!role.eligible){
       const repaired=await Carrier.repair({base,original:incumbent,start:x,prepared:fixed,meshes,source},progress);if(repaired.candidate)await check(repaired.candidate,route+'-carrier',repaired.summary.accepted);
     }else{
       const repeat=await Repeat.run(x,x,fixed,meshes,source,progress,FV.create(x,fixed,meshes));const y=repeat.candidate??x;await check(y,route+'-repeat','source-priority connected contour refinement');
       if(!A.protectExterior(incumbent,y,Skin)){
         const d=await Deck.run({original:incumbent,start:y,prepared:fixed,meshes,source},progress);if(d.candidate.placements.length>y.placements.length)await check(d.candidate,route+'-protected-deck',d.rows.filter(r=>r.accepted).map(r=>({role:r.role,field:r.field,parts:r.partsAdded})));
       }
     }
   }catch(e){summary.alternatives.push({route,reason:e.message,...flags});}
 }
 if(eligible.length){eligible.sort((a,b)=>score(b.row)-score(a.row)||a.row.parts-b.row.parts);const {x,row,access}=eligible[0];return {schema,candidate:x,access,summary:{...summary,final:x.placements.length,commonPrefix:row.commonPrefix,selectedRoute:row.route,exactSource:row.exactSource,retainedFeatures:row.retainedFeatures,sourceClash:row.sourceClash,access:row.access,nominalRegions:row.nominalRegions,nominalExterior:row.nominalExterior,accepted:[{label:'access-aware alternative reconstruction',parts:x.placements.length-base.placements.length}]},...flags};}
 return {schema,candidate:null,access:null,summary:{...summary,reason:'No alternative passed every source, feature and complete nominal access gate; original retained.'},...flags};
}
return Object.freeze({schema,run});});
