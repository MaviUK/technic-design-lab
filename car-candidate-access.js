/* Browser-side restricted assembly review using the same core as the
 * independent Node CAD workflow. No photo, score or external CAD promotion. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports,api=factory(root,local?require('./cad-rigid-access'):root.TechnicCadRigidAccess,local?require('./cad-bridge'):root.TechnicCadBridge);
 if(local)module.exports=api;else root.TechnicCandidateAccess=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(root,R,B){
 'use strict';
 const schema='technic-local-candidate-access-v1',complete='conditional-nominal-rigid-sequence-found';
 const scope='Local bounded nominal assembly review. Exact rigid internal/external translation witnesses and native inventory only. No real assembly, actual mould/hand/tool clearances, deformation, load checks, independently rendered CAD acceptance or physical buildability.';
 async function review(design,progress=()=>{}){
   if(!design||typeof design.id!=='string'||!/^[a-zA-Z0-9_.:-]{1,100}$/.test(design.id)||!Array.isArray(design.placements)||!design.placements.length||design.placements.length>500)throw Error('Select 1–500 mapped candidate placements.');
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
 return Object.freeze({review,schema,scope,complete});
});
