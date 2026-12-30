/* Browser-side restricted assembly review using the same core as the
 * independent Node CAD workflow. No photo, score or external CAD promotion. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports,api=factory(root,local?require('./cad-rigid-access-small-exact-research'):root.TechnicCadRigidAccess,local?require('./cad-bridge'):root.TechnicCadBridge,local?require('./connections'):root.TechnicConnections);
 if(local)module.exports=api;else root.TechnicCandidateAccess=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(root,R,B,C){
 'use strict';
 const schema='technic-local-candidate-access-v1',complete='conditional-nominal-rigid-sequence-found';
 const scope='Research-only nominal assembly review with bounded exhaustive residual subset search. Exact rigid internal/external translation witnesses and native inventory only. No real assembly, actual mould/hand/tool clearances, deformation, load checks, independently rendered CAD acceptance or physical buildability.';
 async function review(design,progress=()=>{}){
   if(!design||typeof design.id!=='string'||!/^[a-zA-Z0-9_.:-]{1,100}$/.test(design.id)||!Array.isArray(design.placements)||!design.placements.length||design.placements.length>C.MAX)throw Error('Select 1–'+C.MAX+' mapped candidate placements.');
   if(!root.crypto?.subtle)throw Error('Secure fingerprinting unavailable.');
   const raw=JSON.stringify(design.placements),placements=JSON.parse(raw),hash=Array.from(new Uint8Array(await root.crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw))),b=>b.toString(16).padStart(2,'0')).join('');
   // The core may only fingerprint the exact submitted placements. Independent
   // evidence selection is maintained in separate Node-only adapters.
   const core=R.create(s=>{if(s!==raw)throw Error('Placement identity changed during access review.');return hash;});
   progress('Checking exact nominal mates and bounded hierarchical assembly paths…');
   const report=core.analyse(placements);
   if(report.designHash!==hash||report.partCount!==placements.length||report.physicalFitCertified!==false)throw Error('Access report identity changed.');
   let chaptersLdr=null;
   if(report.status===complete){
     progress('Replaying the complete sequence and validating native chapter inventory…');
     const verified=core.verify(placements,report);
     if(verified.status!==complete||verified.stats.residualParts!==0||!verified.chapters.length||verified.chapters.some(c=>!c.length||c.length>core.policy.chapterMaxParts))throw Error('Complete sequence replay failed.');
     chaptersLdr=B.exportModel(placements,{steps:verified.chapters}).ldr;
   }else if(report.steps.length||report.chapters.length)throw Error('Incomplete review exposed construction chapters.');
   return {schema,candidateId:design.id,placementHash:hash,placements,report,chaptersLdr,scope,independentCADAccepted:false,physicalFitCertified:false};
 }
 function compareReviewed(before,after){
   if(!before||!after||before.schema!==schema||after.schema!==schema||before.physicalFitCertified!==false||after.physicalFitCertified!==false||before.independentCADAccepted!==false||after.independentCADAccepted!==false||![before,after].every(r=>/^[a-f0-9]{64}$/.test(r.placementHash)&&r.report?.designHash===r.placementHash&&r.report.partCount===r.placements?.length))throw Error('Exact local access evidence required.');
   const hashes=new Map([[JSON.stringify(before.placements),before.placementHash],[JSON.stringify(after.placements),after.placementHash]]),core=R.create(s=>{if(!hashes.has(s))throw Error('Unreviewed placement identity.');return hashes.get(s);});
   const gate=core.compareReports(before.placements,after.placements,before.report,after.report),ok=gate.ok&&!gate.newTrappedIds.length;
   return {...gate,ok,parentId:before.candidateId,reason:ok?null:gate.reason??'Redesign introduces unresolved new placements.'};
 }
 return Object.freeze({review,compareReviewed,schema,scope,complete});
});
