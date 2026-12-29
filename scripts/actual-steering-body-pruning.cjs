'use strict';
/* Diagnostic only. Remove conflicting body pieces and disconnected dependents,
 * never move or add pieces. Preserve exact chassis geometry, contacts and
 * nominal swept range. A source/shape/access review is still required. */
const A=require('node:assert/strict'),C=require('../connections'),Motion=require('../car-steering-motion');
const key=x=>JSON.stringify(x),same=(a,b)=>key(a)===key(b);
const flags={physicalFitCertified:false,sourceRunningFitCertified:false,workingVehicleInstalled:false};
function prune(original,oldChassis,c,{maxIterations=64,limit=25}={}){
 const chassis=c.placements,baseIds=new Set(chassis.map(p=>p.id)),oldIds=new Set(oldChassis.map(p=>p.id)),body=original.filter(p=>!oldIds.has(p.id)),bodyIds=new Set(body.map(p=>p.id)),active=new Set(bodyIds),removed=[],base=C.validateAssembly(chassis),prior=C.validateAssembly(original);
 A(base.ok&&base.components.length===1&&prior.ok&&prior.components.length===1);A(body.every(p=>!baseIds.has(p.id)));
 A(Number.isInteger(maxIterations)&&maxIterations>=1&&maxIterations<=128);
 const baseMates=new Set(base.mates.map(key)),jointMates=new Set(c.kinematics.joints.map(key)),group=id=>c.kinematics.groups[id]||'fixed',range=c.summary.motion;
 const remove=(ids,reason,details)=>{const fresh=[...new Set(ids)].filter(id=>active.has(id)).sort();for(const id of fresh){active.delete(id);removed.push({id,reason,details});}return fresh.length;};
 const result=(ok,reason,extra={})=>({ok,reason,retained:active.size,originalBodyParts:body.length,removed,...extra,...flags});
 for(let iteration=0;iteration<maxIterations;iteration++){
   const layout=chassis.concat(body.filter(p=>active.has(p.id))),v=C.validateAssembly(layout);
   if(!v.ok){
     const errors=v.issues.filter(x=>x.code!=='DISCONNECTED'),conflicts=errors.flatMap(e=>e.parts.filter(id=>active.has(id)));
     // A competing body pin may make a protected chassis pin appear unseated.
     // Revalidate after removing evidenced body conflicts, never waive errors.
     if(conflicts.length){remove(conflicts,'nominal-assembly-conflict',errors);continue;}
     if(errors.length)return result(false,'A chassis or unresolvable assembly issue remains',{iteration,issues:errors});
     const main=v.components.find(g=>g.includes(chassis[0].id));if(!main||[...baseIds].some(id=>!main.includes(id)))return result(false,'Chassis disconnected during body repair',{iteration});
     const orphan=[...active].filter(id=>!main.includes(id));if(!remove(orphan,'missing-support-path',null))return result(false,'Disconnection could not be isolated to body parts',{iteration});continue;
   }
   A(v.components.length===1&&layout.slice(0,chassis.length).every((p,i)=>same(p,chassis[i])));
   const mates=new Set(v.mates.map(key));if(!base.mates.every(m=>mates.has(key(m))))return result(false,'A protected chassis mate was lost',{iteration});
   const unexpected=v.mates.filter(m=>group(m.shaft)!==group(m.host)&&!jointMates.has(key(m))&&!baseMates.has(key(m)));
   if(unexpected.length){const ids=unexpected.flatMap(m=>[m.shaft,m.host]);if(!remove(ids,'unexpected-moving-contact',unexpected))return result(false,'Unexpected moving connection not isolated to body',{iteration});continue;}
   const retainedIds=new Set([...baseIds,...active]),missing=prior.mates.filter(m=>retainedIds.has(m.shaft)&&retainedIds.has(m.host)&&!mates.has(key(m)));
   if(missing.length){const ids=missing.flatMap(m=>[m.shaft,m.host]);if(!remove(ids,'lost-original-retained-contact',missing))return result(false,'An original retained contact was lost',{iteration});continue;}
   const motion=Motion.sweep(layout,c.kinematics,[],limit);
   const neg=motion.minDegrees<range.minDegrees-1e-7?null:motion.minDegrees>range.minDegrees+1e-7?motion.negativeBlocker:null,pos=motion.maxDegrees<range.maxDegrees-1e-7?motion.positiveBlocker:null;
   if(!motion.neutral||motion.minDegrees>range.minDegrees+1e-7||motion.maxDegrees<range.maxDegrees-1e-7){
     const blockers=[neg,pos,motion.neutral?null:motion.negativeBlocker,motion.neutral?null:motion.positiveBlocker].filter(Boolean);
     if(!remove(blockers.flatMap(x=>x.parts||[]),'reduces-nominal-steering-envelope',blockers))return result(false,'Reduced sweep could not be isolated to body parts',{iteration,motion});continue;
   }
   A.equal(removed.length+active.size,body.length);A(new Set(removed.map(x=>x.id)).size===removed.length);A(layout.slice(chassis.length).every(p=>bodyIds.has(p.id)&&same(p,body.find(q=>q.id===p.id))));
   return result(active.size>0,active.size>0?null:'No body pieces remain',{iteration,placements:layout,motion,retainedMates:v.mates.length,newMates:v.mates.filter(m=>!baseMates.has(key(m))).length,exactChassisMates:base.mates.length});
 }
 return result(false,'Bounded body repair iteration budget exhausted');
}
module.exports={prune};
