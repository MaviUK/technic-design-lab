/* Diagnostic extraction investigation of only the unresolved records from
 * the selected neutral registered source model. No assumed mating exclusions,
 * no final instruction sequence, no physical or closed-solid acceptance. */
(function(root,f){const l=typeof module==='object'&&module.exports,p=f(l?require('./cad-source-translation'):root.TechnicSourceTranslation,l?require('./car-registered-body-local-source'):root.TechnicRegisteredBodyLocalSource);if(l)module.exports=p;else root.TechnicRegisteredSourceExtraction=p;})(typeof globalThis!=='undefined'?globalThis:this,function(T,L){'use strict';
const schema='technic-registered-source-extraction-v1',flags=Object.freeze({...T.flags,buildingInstructionsAccepted:false,purchaseInventoryAccepted:false,ordinaryAssemblyAccepted:false}),policy=Object.freeze({maxUnresolvedRecords:16,maxTotalPairs:2000000,maxPathPairs:250000,maxCachedTriangles:120000,maxSourceTriangles:800000}),directions=[[-1,0,0],[1,0,0],[0,-1,0],[0,1,0],[0,0,-1],[0,0,1]],margin=1e-6,overlap=(a,b)=>a.min.every((x,i)=>x<=b.max[i]+margin&&b.min[i]<=a.max[i]+margin),scope='Unresolved records tested individually from the complete neutral source model, against all other retained records, along six single straight cardinal translations to a separated bounding box. No contact exemptions; any triangle contact (including intended mates or tangency) withholds that direction. No sequence, rotation, solid containment or physical fit established.';
function inspect(records,unresolved,meshes,progress=()=>{}){
 if(!Array.isArray(records)||records.length<2||records.length>300||new Set(records.map(r=>r.id)).size!==records.length||!Array.isArray(unresolved)||!unresolved.length||unresolved.length>policy.maxUnresolvedRecords||new Set(unresolved).size!==unresolved.length||unresolved.some(id=>!records.some(r=>r.id===id)))throw Error('Bounded exact unresolved source record list required.');
 if(typeof meshes?.get!=='function')throw Error('Hash-checked source mesh collection unavailable.');
 const rs=records.map(r=>{const mesh=meshes.get(r.modelId),b=L.bounds(mesh,r);return {r,mesh,b,n:mesh.faces.length/12};});
 if(rs.reduce((n,r)=>n+r.n,0)>policy.maxSourceTriangles)throw Error('Source extraction triangle budget exceeded.');
 const cache=new Map(),rows=[];let cached=0,total=0;
 function indexed(q){if(cache.has(q.r.id)){const v=cache.get(q.r.id);cache.delete(q.r.id);cache.set(q.r.id,v);return v.index;}while(cache.size&&cached+q.n>policy.maxCachedTriangles){const id=cache.keys().next().value;cached-=cache.get(id).n;cache.delete(id);}const index=T.prepare(L.triangles(q.mesh,q.r).t);cache.set(q.r.id,{index,n:q.n});cached+=q.n;return index;}
 for(const id of unresolved){
  progress('Checking straight-line source surface extraction for '+id+'…');
  const m=rs.find(x=>x.r.id===id),others=rs.filter(q=>q!==m),ts=L.triangles(m.mesh,m.r).t;
  for(const direction of directions){
   const axis=direction.findIndex(x=>x!==0),plus=direction[axis]>0,edge=plus?Math.max(...others.map(q=>q.b.max[axis])):Math.min(...others.map(q=>q.b.min[axis])),travel=Math.max(1,plus?edge-m.b.min[axis]+1:m.b.max[axis]-edge+1),delta=direction.map(x=>x*travel),swept=T.sweptBox(m.b,delta),candidates=others.filter(q=>overlap(swept,q.b));let testedPairs=0,checked=0,status='no-continuous-source-surface-contact-observed',blocker=null,contact=null;
   for(const q of candidates){const remaining=Math.min(policy.maxPathPairs-testedPairs,policy.maxTotalPairs-total);if(remaining<1){status='budget-withheld';break;}const v=T.examine(indexed(q),ts,delta,{maxPairTests:remaining});checked++;testedPairs+=v.testedPairs;total+=v.testedPairs;if(v.status!=='no-continuous-source-surface-contact-observed'){status=v.status;blocker=q.r.id;contact=v.contact;break;}}
   rows.push({id,direction,status,blocker,contact,testedPairs,checked,broadphaseRecords:candidates.length});
  }
 }
 const count=s=>rows.filter(x=>x.status===s).length;
 return {schema,scope,sourceRecords:records.length,unresolvedRecords:unresolved.length,paths:rows.length,contactPaths:count('source-surface-contact'),clearSurfacePaths:count('no-continuous-source-surface-contact-observed'),budgetWithheldPaths:count('budget-withheld'),testedPairs:total,rows,...flags};
}
return Object.freeze({schema,flags,policy,scope,inspect});
});
