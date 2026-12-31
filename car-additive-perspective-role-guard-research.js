'use strict';
/* Source-derived, additive-only role protection. Each native added part is
 * screened independently against the immutable estimated-camera baseline.
 * This is a conservative search preflight; final exact role sweeps remain
 * mandatory. No hidden reference pixels, physical fit or real oblique photos. */
const B=require('./cad-bridge'),R=require('./cad-native-raster'),Cam=require('./car-calibrated-holdout-projection'),Sweep=require('./car-source-role-visibility-sweep'),FV=require('./car-fascia-visibility'),H=require('./car-access-sha256'),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),roles=Sweep.roles;
const role=(l,id)=>{const x={...l.featureBodywork?.appearance,...l.fascia?.appearance,...l.cabinGlazing?.appearance,...l.endGlazing?.appearance}[id];return roles.indexOf(['side-window','rear-window','windscreen'].includes(x)?'glass':x)+2;};
function strictMap(a,b){
 if(a.clipped||b.clipped||a.roles.length!==b.roles.length)return {eligible:false,lost:0,gained:0,newAmbiguous:0,clipped:true};
 let lost=0,gained=0,newAmbiguous=0;
 for(let i=0;i<a.roles.length;i++){
   const ar=a.roles[i]>=2&&!a.ambiguous[i]?a.roles[i]:0,br=b.roles[i]>=2&&!b.ambiguous[i]?b.roles[i]:0;
   if(ar!==br){lost+=+(ar!==0);gained+=+(br!==0);}
   if(b.roles[i]>=2&&b.ambiguous[i]&&!(a.ambiguous[i]&&a.roles[i]===b.roles[i]))newAmbiguous++;
 }
 return {eligible:lost===0&&gained===0&&newAmbiguous===0,lost,gained,newAmbiguous,clipped:false};
}
function singleAddition(spec,seed,mesh,label){const d=Cam.create(spec.camera,spec.width,spec.height,{ownerIds:true,seed});d.draw(mesh,v=>v,label);return strictMap(seed,d.result());}
function create(original,prepared,meshes){
 const views=Sweep.specs(original.dimensions),ground=original.mount.groundPlaneStuds,identity=H.hash(JSON.stringify([original.placements,original.dimensions,ground,original.placements.map(p=>role(original,p.id))])),rolesById=new Map(original.placements.map(p=>[p.id,role(original,p.id)])),priorRaw=original.placements.map(p=>JSON.stringify(p)),base=FV.create(original,prepared,meshes,{protectEstimated:true}),ds=views.map(v=>Cam.create(v.camera,v.width,v.height,{ownerIds:true}));
 for(const [i,r] of B.exportModel(original.placements).records.entries()){const m=R.recordMesh(r,meshes.get(r.modelId),ground),label=role(original,original.placements[i].id);for(const d of ds)d.draw(m,v=>v,label);}
 const seeds=ds.map(x=>x.result()),protectedViews=seeds.map(s=>s.roles.some(x=>x>=2)),cache=new Map(),counts={comparisons:0,individualRenders:0,cacheHits:0,blocked:0,retainedChanged:0},worst=new Map();
 function part(record,label){
   const key=JSON.stringify([record.modelId,record.position,record.matrix,label]);if(cache.has(key)){counts.cacheHits++;return cache.get(key);}
   const m=R.recordMesh(record,meshes.get(record.modelId),ground),failures=[];
   for(let i=0;i<views.length;i++){if(label===1&&!protectedViews[i])continue;counts.individualRenders++;const r=singleAddition(views[i],seeds[i],m,label);if(!r.eligible)failures.push({view:views[i].id,...r});}
   const r={eligible:failures.length===0,failures};if(cache.size>=4096)cache.delete(cache.keys().next().value);cache.set(key,r);return r;
 }
 function neutralPlacements(rows){if(!Array.isArray(rows))throw Error('Native neutral donor placement list required');if(!rows.length)return [];return B.exportModel(rows).records.map((r,i)=>({...part(r,1),id:rows[i].id,partId:r.part}));}
 function compare(candidate,replaceIds=[]){
   counts.comparisons++;const rows=candidate?.placements;
   if(!Array.isArray(rows)||replaceIds.length||!same(candidate.dimensions,original.dimensions)||candidate.mount?.groundPlaneStuds!==ground||rows.length<priorRaw.length||!priorRaw.every((p,i)=>p===JSON.stringify(rows[i]))||original.placements.some(p=>role(candidate,p.id)!==rolesById.get(p.id))){counts.retainedChanged++;return {eligible:false,status:'retained-source-placement-or-role-identity-changed',physicalFitCertified:false};}
   const extra=rows.slice(priorRaw.length),bad=[];
   if(extra.length)for(const [i,r] of B.exportModel(extra).records.entries()){const p=extra[i],q=part(r,role(candidate,p.id));if(!q.eligible){bad.push({id:p.id,partId:r.part,failures:q.failures});if(worst.size<256&&!worst.has(p.id))worst.set(p.id,bad.at(-1));}}
   if(bad.length){counts.blocked++;return {eligible:false,status:'estimated-perspective-role-addition-withheld',offenders:bad.slice(0,12),offendingParts:bad.length,physicalFitCertified:false};}
   const q=base.compare(candidate,replaceIds);if(!q.eligible)counts.blocked++;return {...q,perspectiveAdditive:{eligible:true,identity,views:views.length,extraParts:extra.length},eligible:q.eligible,physicalFitCertified:false};
 }
 function compareExact(candidate){const a=base.compareExact?.(candidate),b=Sweep.create(original,meshes).compare(candidate);return {eligible:(!a||a.eligible)&&b.eligible,estimatedPreview:a??null,dimensionSweep:b,summary:diagnostics(),physicalFitCertified:false,heldOutUsedForSelection:false};}
 function diagnostics(){return {identity,views:views.length,protectedViews:protectedViews.filter(Boolean).length,counts:{...counts},offenders:[...worst.values()].slice(0,40),physicalFitCertified:false};}
 return Object.freeze({active:true,compare,compareExact,diagnostics,neutralPlacements});
}
module.exports=Object.freeze({create,strictMap,singleAddition});
