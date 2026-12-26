/* Monotone restricted source removal investigation. The final source
 * transforms are retained until a record leaves; a contact-free straight
 * cardinal translation cannot create a new obstruction for the survivors.
 * This is a surface-only diagnostic, not an instruction or solid-fit proof. */
(function(root,f){const l=typeof module==='object'&&module.exports,p=f(l?require('./cad-source-translation'):root.TechnicSourceTranslation,l?require('./car-registered-body-local-source'):root.TechnicRegisteredBodyLocalSource);if(l)module.exports=p;else root.TechnicRegisteredSourcePeel=p;})(typeof globalThis!=='undefined'?globalThis:this,function(T,L){'use strict';
const schema='technic-registered-source-peel-v1',flags=Object.freeze({...T.flags,buildingInstructionsAccepted:false,purchaseInventoryAccepted:false,ordinaryAssemblyAccepted:false}),policy=Object.freeze({maxRecords:300,maxSourceTriangles:800000,maxCachedTriangles:120000,maxTrianglePairs:2000000,maxSweepQueries:1200000,maxPairAudits:8000,maxPathAudits:4500,maxPairTriangleTests:100000}),scope='Restricted single-record source translation investigation: all remaining exact source records stay at their neutral transforms. A record is removed only if a straight cardinal path beyond the remaining assembly has no observed continuous nondegenerate triangle surface contact. No mating exemptions, rigid group or rotating removal, handling clearance, closed-solid containment, force or physical fit established.',dirs=[[-1,0,0],[1,0,0],[0,-1,0],[0,1,0],[0,0,-1],[0,0,1]],margin=1e-6,contact='source-surface-contact',clear='no-continuous-source-surface-contact-observed',withheld='budget-withheld';
const separate=(a,b)=>a.min.some((x,i)=>x>b.max[i]+margin||b.min[i]>a.max[i]+margin);
function inventory(records,unresolved,meshes){
 if(!Array.isArray(records)||!records.length||records.length>policy.maxRecords||new Set(records.map(r=>r.id)).size!==records.length||records.some(r=>typeof r.id!=='string'||!r.id)||!Array.isArray(unresolved)||new Set(unresolved).size!==unresolved.length||unresolved.some(id=>!records.some(r=>r.id===id))||typeof meshes?.get!=='function')throw Error('Bounded exact source records, unresolved identities and checked meshes required.');
 const shapes=records.map(r=>{const mesh=meshes.get(r.modelId),b=L.bounds(mesh,r);return {r,mesh,b,n:mesh.faces.length/12};});
 for(const q of shapes){const v=q.mesh.faces,a=q.r.matrix;const rows=[a.slice(0,3),a.slice(3,6),a.slice(6,9)],dot=(u,w)=>u.reduce((n,x,i)=>n+x*w[i],0);if(a.length!==9||rows.some((r,i)=>rows.some((w,j)=>Math.abs(dot(r,w)-(i===j?1:0))>1e-3)))throw Error('Invalid source transform.');let valid=false;for(let i=0;i<v.length;i+=12){const u=[v[i+3]-v[i],v[i+4]-v[i+1],v[i+5]-v[i+2]],w=[v[i+6]-v[i],v[i+7]-v[i+1],v[i+8]-v[i+2]];if(Math.hypot(u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0])>1e-8){valid=true;break;}}if(!valid)throw Error('No nondegenerate checked source mesh: '+q.r.id);}
 if(shapes.reduce((s,q)=>s+q.n,0)>policy.maxSourceTriangles)throw Error('Source peel triangle budget exceeded.');
 return shapes;
}
function engine(limits){
 const cache=new Map(),memo=new Map();let cached=0,pairs=0,trianglePairs=0,sweepQueries=0,paths=0,hits=0,broadphase=0;let limited=false;
 function index(q){if(cache.has(q.r.id)){const v=cache.get(q.r.id);cache.delete(q.r.id);cache.set(q.r.id,v);return v.index;}while(cache.size&&cached+q.n>policy.maxCachedTriangles){const id=cache.keys().next().value;cached-=cache.get(id).n;cache.delete(id);}const idx=T.prepare(L.triangles(q.mesh,q.r).t);cache.set(q.r.id,{index:idx,n:q.n});cached+=q.n;return idx;}
 const limit=()=>{limited=true;return {status:withheld};};
 function pair(m,f,k,triangles){
  const key=JSON.stringify([m.r.id,f.r.id,k]);if(memo.has(key)){hits++;return memo.get(key);}
  const d=dirs[k],ax=d.findIndex(n=>n!==0),plus=d[ax]>0,needed=plus?f.b.max[ax]-m.b.min[ax]+1:m.b.max[ax]-f.b.min[ax]+1,delta=d.map(n=>n*Math.max(1,needed));
  if(separate(T.sweptBox(m.b,delta),f.b)){broadphase++;return {status:clear};}
  const remaining=Math.min(limits.maxPairTriangleTests,limits.maxTrianglePairs-trianglePairs);
  const queryRemaining=limits.maxSweepQueries-sweepQueries;if(pairs>=limits.maxPairAudits||remaining<1||queryRemaining<1)return limit();
  pairs++;
  const v=T.examine(index(f),triangles(),delta,{maxPairTests:remaining,maxMovingTriangles:Math.min(queryRemaining,T.policy.maxTriangles)});trianglePairs+=v.testedPairs;sweepQueries+=v.movingTriangles;
  if(v.status===withheld)return limit();
  const r={status:v.status,contact:v.contact};memo.set(key,r);return r;
 }
 function path(m,k,remaining){
  if(paths>=limits.maxPathAudits)return limit();paths++;
  let t=null;const triangles=()=>t??(t=L.triangles(m.mesh,m.r).t);
  for(const f of remaining){if(f===m)continue;const r=pair(m,f,k,triangles);if(r.status!==clear)return {status:r.status,blockerId:r.status===contact?f.r.id:null};}
  return {status:clear,blockerId:null};
 }
 return {path,stats:()=>({pairAudits:pairs,trianglePairTests:trianglePairs,sweepQueries,pathAudits:paths,pairCacheHits:hits,broadphaseSeparatedPairs:broadphase,searchLimited:limited})};
}
function analyse(records,unresolved,meshes,progress=()=>{},overrides={}){
 const limits={...policy};for(const k of ['maxTrianglePairs','maxSweepQueries','maxPairAudits','maxPathAudits','maxPairTriangleTests'])if(Object.hasOwn(overrides,k)){const v=overrides[k];if(!Number.isInteger(v)||v<1||v>policy[k])throw Error('Invalid source peel budget: '+k);limits[k]=v;}
 const shapes=inventory(records,unresolved,meshes),ids=new Set(unresolved),remaining=new Set(shapes),r=engine(limits),witnesses=new Map(),removals=[];let firstPass=true,initiallyRemovable=0,blockedPaths=[];
 // The first pass measures every source record in the full model. Subsequent
 // passes reuse a positive witness only while its blocker is still present.
 while(remaining.size){
  const list=[...remaining],activeIds=new Set(list.map(q=>q.r.id)),ready=[];blockedPaths=[];
  progress('Investigating restricted source access with '+list.length+' records retained…');
  for(const [i,m] of list.entries()){
   if(i&&i%24===0)progress('Restricted source access checked '+i+' of '+list.length+' retained records…');
   let selected=null;
   for(let k=0;k<dirs.length;k++){
    const key=JSON.stringify([m.r.id,k]),cached=witnesses.get(key);let q;
    if(cached?.status===contact&&activeIds.has(cached.blockerId))q=cached;
    else if(cached?.status===clear)q=cached; // Removing other records is monotone.
    else {q=r.path(m,k,list);if(q.status!==withheld)witnesses.set(key,q);}
    if(q.status===clear){selected=k;break;}blockedPaths.push({id:m.r.id,directionIndex:k,status:q.status,blockerId:q.blockerId??null});
   }
   if(selected!==null)ready.push({shape:m,directionIndex:selected});
  }
  if(firstPass){initiallyRemovable=ready.length;firstPass=false;}
  if(!ready.length)break;
  // Every ready witness was verified against the entire pass-start inventory.
  // These records may be removed serially in deterministic order.
  for(const x of ready){const id=x.shape.r.id;if(!remaining.delete(x.shape))throw Error('Source peel duplicate removal.');removals.push({id,directionIndex:x.directionIndex,retainedRecords:remaining.size});}
 }
 const residualIds=[...remaining].map(q=>q.r.id),residualSet=new Set(residualIds),residualPaths=blockedPaths.filter(q=>residualSet.has(q.id)),s=r.stats(),removedUnresolved=unresolved.filter(id=>!residualSet.has(id)),residualUnresolved=unresolved.filter(id=>residualSet.has(id));
 if(removals.length+residualIds.length!==records.length||residualPaths.length!==residualIds.length*6||residualPaths.some(p=>p.status===contact&&!residualSet.has(p.blockerId)))throw Error('Source peel accounting failure.');
 const counts={contact:residualPaths.filter(x=>x.status===contact).length,withheld:residualPaths.filter(x=>x.status===withheld).length};
 return {schema,scope,sourceRecords:records.length,unresolvedRecords:ids.size,initiallyRemovable,removedRecords:removals.length,residualRecords:residualIds.length,removedUnresolvedRecords:removedUnresolved.length,residualUnresolvedRecords:residualUnresolved.length,residualContactPaths:counts.contact,residualWithheldPaths:counts.withheld,status:residualIds.length===0?'surface-peel-complete':counts.withheld?'surface-peel-budget-withheld':'surface-peel-contact-core',stats:s,residualUnresolvedIds:residualUnresolved,residualIds,removals,residualPaths,...flags};
}
function summary(q){const {residualIds,removals,residualPaths,...s}=q;return s;}
return Object.freeze({schema,flags,scope,policy,analyse,summary});
});
