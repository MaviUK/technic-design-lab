// Finite whole-route source pair observations on public synthetic fixtures.
// Intended interface contacts and differential-core observations are not
// counted as automatic collisions; no closed-solid or physical pass.
const fs=require('node:fs'),assert=require('node:assert/strict'),S=require('./cad-differential-source.cjs'),M=require('./cad-bevel-mesh.cjs'),L=require('../ldraw-preview'),A=require('../car-articulated-drive-search');
const fixtures=[{id:'large-synthetic',wheelDiameterMm:81.6,trackStuds:21.5},{id:'wide-utility-synthetic',wheelDiameterMm:56,trackStuds:25}],
  side=id=>id.startsWith('negative-')?'negative':id.startsWith('positive-')?'positive':null;
function classify(a,b,family){
 const da=a.startsWith('differential-'),db=b.startsWith('differential-');if(da&&db)return 'previous-differential-core';
 if(da||db){const id=da?b:a;if(family==='universal-3l'&&/-input-axle$/.test(id)||family!=='universal-3l'&&/-inner-female$/.test(id))return 'unverified-differential-input-interface';return 'non-mating';}
 if(side(a)!==side(b))return 'non-mating';
 const s=side(a)+'-',x=a.slice(s.length),y=b.slice(s.length),pair=[x,y].sort().join('/');
 if(pair==='rim/tyre'||pair==='rim/wheel-axle')return 'intended-wheel-interface';
 if(family==='universal-3l'){
   for(const j of ['inner','outer'])if(pair===[j+'-cross',j+'-input-yoke'].sort().join('/')||pair===[j+'-cross',j+'-output-yoke'].sort().join('/'))return 'intended-joint-surface';
   for(const [k,v] of [['input-axle','inner-input-yoke'],['middle-axle','inner-output-yoke'],['middle-axle','outer-input-yoke'],['wheel-axle','outer-output-yoke']])if(pair===[k,v].sort().join('/'))return 'sampled-key-interface';
 }else{
   for(const j of ['inner','outer'])if(pair===j+'-female/'+j+'-male')return 'intended-joint-surface';
   for(const [k,v] of [['inner-male','outer-female'],['wheel-axle','outer-male']])if(pair===[k,v].sort().join('/'))return 'sampled-key-interface';
 }
 return 'non-mating';
}
function analyse(d,mesh){
 const tri=d.records.map(r=>{const t=S.triangles(mesh(r.modelId),r);return {id:r.id,triangles:t,bounds:S.bounds(t),index:M.index(t)};}),rows=[],counts={},E=2e-6;
 for(let i=0;i<tri.length;i++)for(let j=i+1;j<tri.length;j++){
   const a=tri[i],b=tri[j],kind=classify(a.id,b.id,d.family),q=counts[kind]??={pairs:0,overlappingBoundsPairs:0,intersectingSourcePairs:0,intersectingTrianglePairs:0};q.pairs++;
   if(a.bounds.min.some((n,k)=>n>b.bounds.max[k]+E||b.bounds.min[k]>a.bounds.max[k]+E))continue;
   q.overlappingBoundsPairs++;const hit=M.examine(a.index,b.triangles,{gap:0}).intersectingPairs;if(hit){q.intersectingSourcePairs++;q.intersectingTrianglePairs+=hit;rows.push({pair:[a.id,b.id],kind,intersectingTrianglePairs:hit});}
 }
 return {family:d.family,pose:d.pose,componentCount:tri.length,allPairs:tri.length*(tri.length-1)/2,counts,intersectingPairs:rows,sourceRunningClearanceAccepted:false,physicalFitCertified:false,vehicleInstalled:false};
}
function generate(folder){const meshes=new Map(),mesh=id=>{if(!meshes.has(id))meshes.set(id,L.parse(S.bundle(folder,id)));return meshes.get(id);},cases=[];
 for(const f of fixtures)for(const familyId of ['universal-3l','cv-4.8'])for(const pose of ['neutral','bump']){
   const d=A.routeDiagnostic({...f,familyId,pose});cases.push({...f,...analyse(d,mesh)});
 }
 return {schema:'technic-articulated-route-source-observations-v1',cases,sourceRunningClearanceAccepted:false,physicalFitCertified:false,scope:'Eight finite synthetic-only unsupported route snapshots. Exact source triangle intersections including potential tangencies; actual intended mating contacts, previous differential core and unverified differential interfaces separate from non-mating source observations. No continuous solid clearance, axle support or physical fit acceptance.'};
}
if(require.main===module){const [folder,mode]=process.argv.slice(2);assert(folder&&mode);const p=generate(folder);if(mode==='--verify'){assert.deepEqual(p,require('../car-articulated-route-source-profile'));console.log('Verified eight complete synthetic route source-pair observations, classified interfaces and non-mating pairs; no running clearance acceptance.');}else{fs.writeFileSync(mode,'/* Generated finite public synthetic articulated route source observations. */\n(function(r,f){const p=f();if(typeof module==="object"&&module.exports)module.exports=p;else r.TechnicArticulatedRouteSourceProfile=p;})(typeof globalThis!=="undefined"?globalThis:this,function(){return '+JSON.stringify(p)+';});\n');console.log(JSON.stringify(p.cases.map(q=>({id:q.id,family:q.family,pose:q.pose,nonMating:q.counts['non-mating'],nonMatingPairs:q.intersectingPairs.filter(x=>x.kind==='non-mating'),other:q.counts})),null,2));}}
module.exports={generate,analyse,classify,fixtures};
