/* Explicit alternative construction recovery on the immutable mounted
 * seed. Never overwrites the original candidate. No physical claim. */
(function(root,f){const node=typeof module==='object'&&module.exports,api=f(node?require('./car-accuracy'):root.TechnicCarAccuracy,node?require('./car-exterior-skin'):root.TechnicCarExteriorSkin,node?require('./car-fascia'):root.TechnicCarFascia,node?require('./car-nine-view-evaluation'):root.TechnicNineViewEvaluation,node?require('./car-exact-source-evaluator'):root.TechnicExactSourceEvaluator,node?require('./car-fascia-replacement'):root.TechnicFasciaReplacement,node?require('./cad-graft-source-clash'):root.TechnicGraftSourceClash,node?require('./car-candidate-access'):root.TechnicCandidateAccess,node?require('./cad-bridge'):root.TechnicCadBridge,node?require('./connections'):root.TechnicConnections,node?require('./car-shape-review'):root.TechnicCarShapeReview);if(node)module.exports=api;else root.TechnicConstructionRecovery=api;})(typeof globalThis!=='undefined'?globalThis:this,function(A,Skin,F,N,E,FR,Clash,Access,B,C,Shape){
'use strict';const schema='technic-construction-recovery-v1',same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),complete=r=>r?.report?.status===Access.complete&&r.report.stats.residualParts===0&&!!r.chaptersLdr,flags={physicalFitCertified:false,independentCADAccepted:false},required=['front','left','rear','overhead'];
async function run(job,meshes,progress=()=>{}){
 const {base,incumbent,target,source,cues}=job??{};if(!base||!incumbent||!target||!source||!cues||!Array.isArray(cues.features)||!A.preservesSeed(base,incumbent)||incumbent.placements.length>650||!incumbent.bodyFirstStudy)throw Error('An unchanged ordinary mounted body-first model and original detected cues are required.');
 const fixed=N.prepare(target,source);if(!required.every(id=>fixed.frames.some((f,i)=>f.pose.id===id&&fixed.refs[i]?.basis==='uploaded-photo'&&fixed.registered[i]&&!fixed.registered[i].clipped&&fixed.registered[i].mask.some(Boolean))))throw Error('Four explicitly assigned scoreable uploaded views required.');
 const summary={original:incumbent.placements.length,final:incumbent.placements.length,recovery:true,alternatives:[],...flags};
 progress('Checking whether the original already has a complete provisional sequence…');
 const initial=await Access.review({id:'construction-recovery-original',placements:incumbent.placements},progress);summary.originalAccess={status:initial.report.status,residual:initial.report.stats.residualParts};if(complete(initial))return {schema,candidate:null,access:null,summary:{...summary,reason:'Original already has a complete replayed provisional sequence.'},...flags};
 if(initial.report.status!=='nominal-rigid-sequence-incomplete'||!summary.originalAccess.residual)throw Error('Original must remain statically valid with unresolved provisional parts.');
 const exact=E.create(fixed,meshes,incumbent.mount.groundPlaneStuds??0),roles=FR.create(incumbent,fixed,meshes),sourceClash=Clash.create(meshes),primary=source.uploadedEndRole,endProfiles={front:primary==='front'?source.front.profile:source.oppositeEnd.profile,rear:primary==='rear'?source.front.profile:source.oppositeEnd.profile,primary};
 for(const setback of [2,0]){
   const route='recessed-end-frame-'+setback,row={route,...flags};summary.alternatives.push(row);
   progress('Rebuilding the original seed with locally replayable fascia supports (setback '+setback+')…');
   try{
     const x=A.assembleBodyFirst({...base,constructionRecovery:{localFasciaAccess:true,endFrameSetback:setback}},Skin,cues,F,{photoEvaluator:N.sourceEvaluator(fixed),regionalRepair:true,continuityRepair:true,endProfiles,archArcRepair:true});
     if(!A.preservesSeed(base,x)||x.placements.length>1000||!B.audit(x.placements).complete||!B.verifyRoundTrip(x.placements).unchanged)throw Error('Original mounted seed or mapped static geometry changed.');
     let n=0;while(n<Math.min(x.placements.length,incumbent.placements.length)&&same(x.placements[n],incumbent.placements[n]))n++;
     while(n>=base.placements.length&&!C.validateAssembly(incumbent.placements.slice(0,n)).ok)n--;
     if(n<base.placements.length)throw Error('No unchanged, connected original source prefix.');
     row.parts=x.placements.length;row.commonPrefix=n;row.exactSource=exact.compare(incumbent,x);row.retainedFeatures=roles.compare(x);row.sourceClash=sourceClash.screen(incumbent.placements.slice(0,n),x.placements);row.nominalRegions=Shape.preservesRegions(Shape.regionalReview(incumbent).regions,Shape.regionalReview(x).regions);row.nominalExterior=A.protectExterior(incumbent,x,Skin);
     if(!row.exactSource.eligible||row.exactSource.guardedViews!==4||!row.retainedFeatures.eligible||!row.sourceClash.eligible||!row.nominalRegions||!row.nominalExterior){row.reason='At least one exact source, cue, clash, or previously protected nominal region gate regressed.';continue;}
     progress('Replaying the complete alternative construction, while preserving the original…');const access=await Access.review({id:'construction-recovery-'+setback,placements:x.placements},progress);row.access={status:access.report.status,chapters:access.report.chapters.length,residual:access.report.stats.residualParts,replayed:complete(access)};
     if(!row.access.replayed){row.reason='Alternative still has unresolved provisional parts.';continue;}
     return {schema,candidate:x,access,summary:{...summary,final:x.placements.length,commonPrefix:n,selectedRoute:route,exactSource:row.exactSource,retainedFeatures:row.retainedFeatures,sourceClash:row.sourceClash,access:row.access,nominalRegions:row.nominalRegions,nominalExterior:row.nominalExterior,accepted:[{label:'access-aware alternative reconstruction',parts:x.placements.length-base.placements.length}]},...flags};
   }catch(e){row.reason=e.message;}
 }
 return {schema,candidate:null,access:null,summary:{...summary,reason:'No alternative passed every source, feature and complete nominal access gate; original retained.'},...flags};
}
return Object.freeze({schema,run});});
