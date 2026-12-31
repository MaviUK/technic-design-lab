/* Shared lightweight selected-source and parent identity contract. */
(function(root,f){const l=typeof module==='object'&&module.exports,api=f(l?require('./connections'):root.TechnicConnections,l?require('./car-nine-view-evaluation'):root.TechnicNineViewEvaluation,l?require('./car-access-sha256'):root.TechnicAccessSHA256);if(l)module.exports=api;else root.TechnicFinishedFrontSteeringContract=api;})(typeof globalThis!=='undefined'?globalThis:this,function(C,N,H){'use strict';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),schema='technic-selected-finished-front-steering-v1',flags={physicalFitCertified:false,heldOutUsedForSelection:false,independentCADAccepted:false,sourceContinuousMotionAccepted:false,sourceRunningFitCertified:false,transparentGlassVerified:false,releaseEligible:false},hash=v=>H.hash(JSON.stringify(v)),four=['front','left','rear','overhead'];
function identity(job,parent=job.parent??job.incumbent){return {parentHash:hash(parent.placements),baseHash:hash(job.base.placements),inputHash:hash({source:job.source,target:job.target})};}
function canAttempt(job,parent=job?.parent??job?.incumbent){try{
 const early=parent?.mechanismFirstStudy?.schema==='original-mounted-chassis-mechanism-first-v1'&&parent.mechanismFirstStudy.researchOnly===true&&job.base?.mount?.status==='nominal-mounted'&&same(parent.placements,job.base.placements)&&same(parent.mount,job.base.mount);
 if((!parent?.bodyFirstStudy&&!early)||parent.mount?.status!=='nominal-mounted'||parent.mount.mounts?.length!==4||!['left','right'].includes(parent.source?.frontEnd)||parent.researchSteering||!!parent.mechanicalResearch?.architecture||!job.base?.placements?.length||!same(parent.placements.slice(0,job.base.placements.length),job.base.placements)||parent.placements.length>C.MAX-20)return false;
 if(['side','front','oppositeEnd','top'].some(k=>job.source?.[k]?.profile?.outlineEvidence?.method?.startsWith('user-traced')))return false;
 const p=N.prepare(job.target,job.source);return four.every(id=>p.frames.some((f,i)=>f.pose.id===id&&p.refs[i]?.basis==='uploaded-photo'&&p.registered[i]&&!p.registered[i].clipped&&p.foregroundRegistered?.[i]&&!p.foregroundRegistered[i].clipped&&p.foregroundRegistered[i].mask.some(Boolean)));
}catch{return false;}}
const gated=s=>s?.eligible===true&&s.guardedViews===4&&s.unscoreableStraightOnViews===0&&s.foreground?.eligible===true&&s.foreground.guardedViews===4&&s.foreground.unscoreableStraightOnViews===0;

return Object.freeze({schema,flags,identity,canAttempt,gated});
});
