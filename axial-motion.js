/* v0.42 illustrative rotation/translation viewer over the shared axial-range core. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports;
 const api=factory(local?require('./axial-range-core'):root.TechnicAxialRange,
   local?require('./gear-motion'):root.TechnicGearMotion);
 if(local)module.exports=api;else root.TechnicAxialMotion=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(Core,Motion){
 'use strict';
 const EPS=1e-7,round=n=>Math.round(n*1e6)/1e6,fail=s=>{throw Error(s);};
 const {checkedOffsets,components,shift,face,key}=Core;
 const preparedSet=new WeakMap();
 function prepare(raw){
   const motion=Motion.prepare(raw),{report,watch}=Core.analyse(motion),result={motion,report};
   preparedSet.set(result,watch);return result;
 }
 function sample(prepared,offsets={},inputDegrees=0){
   if(!preparedSet.has(prepared))fail('Prepare a checked axial range model.');
   const r=prepared.report,values=checkedOffsets(r.coordinates,offsets),
     frame=Motion.sample(prepared.motion,inputDegrees),placements=frame.placements.map(p=>({...p,position:[p.position[0],p.position[1],
       round(p.position[2]+shift(components(p.id,r.coordinates),values))]})),byId=new Map(placements.map(p=>[p.id,p]));
   const engagement=r.engagement.map(m=>({stage:m.stage,faceOverlapStuds:round(Math.max(0,1-Math.abs(byId.get(m.gearIds[0]).position[2]-byId.get(m.gearIds[1]).position[2])))}));
   const active=new Map();
   for(const {a,b,bore} of preparedSet.get(prepared)){
     const k=key(a.id,b.id),d=shift(b.keys,values)-shift(a.keys,values);
     const volume=bore?Math.max(0,a.minZ-b.portMin-d,b.portMax+d-a.maxZ):face(a,b,values);
     if(volume>EPS&&(!active.has(k)||active.get(k).axialExtentStuds<volume))active.set(k,{
       code:bore?'POSSIBLE_BORE_WITHDRAWAL':'POSSIBLE_AXIAL_ENVELOPE_INTERFERENCE',partIds:[a.id,b.id],axialExtentStuds:round(volume)});
   }
   return {...frame,placements,offsets:values,engagement,activeWarnings:[...active.values()],status:'axial-range-render-pose-only',physicalVerification:'not-tested'};
 }
 function safeExport(prepared,offsets={},inputDegrees=0){
   if(!preparedSet.has(prepared))fail('Prepare a checked axial range model.');
   // Recalculate from the original nominal placements, not derived UI claims.
   const fresh=prepare(prepared.motion.base),pose=sample(fresh,offsets,inputDegrees);
   return {...fresh.report,selectedPose:{inputDegrees:pose.inputDegrees,offsets:pose.offsets,engagement:pose.engagement,activeWarnings:pose.activeWarnings},
     physicalVerification:'not-tested',readyForPublicLearning:false,buildabilityPromoted:false};
 }
 return Object.freeze({schema:Core.schema,prepare,sample,safeExport});
});
