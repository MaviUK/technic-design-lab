(function(root,f){const l=typeof module==='object'&&module.exports,p=f(l?require('./car-source-continuous-steering'):root.TechnicSourceContinuousSteering,l?require('./car-registered-front-steering'):root.TechnicRegisteredFrontSteering);if(l)module.exports=p;else root.TechnicSourceContinuousSteeringBVH=p;})(typeof globalThis!=='undefined'?globalThis:this,function(Planes,Pose){
/* Research only: conservative swept source-triangle BVH separation for
 * pairs not resolved by whole-part exact support planes. This can prove
 * surface separation for concave source geometry; it never proves solid
 * noncontainment, accepted running fits, tooth contacts or physical fit. */
'use strict';
const EPS=Planes.EPS,RAD=Math.PI/180,world=[[1,0,0],[0,1,0],[0,0,1]];
const dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0),sub=(a,b)=>a.map((x,i)=>x-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=v=>{const n=Math.hypot(...v);return n>1e-11?v.map(x=>x/n):null;},transform=(r,p)=>r.position.map((x,i)=>x+r.matrix[i*3]*p[0]+r.matrix[i*3+1]*p[1]+r.matrix[i*3+2]*p[2]),gap=(a,b)=>Math.max(b[0]-a[1],a[0]-b[1]),extent=n=>n.max.map((x,i)=>x-n.min[i]),range=points=>{const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];for(const p of points)for(let i=0;i<3;i++){min[i]=Math.min(min[i],p[i]);max[i]=Math.max(max[i],p[i]);}return {min,max};};
function build(mesh){
 const p=mesh?.faces;if(!p?.length||p.length%12)throw Error('Missing actual source triangles');
 const triangles=[];
 for(let i=0;i<p.length;i+=12){const points=[0,3,6].map(j=>[p[i+j],p[i+j+1],p[i+j+2]]);if(!points.flat().every(Number.isFinite))throw Error('Invalid source triangle');const bounds=range(points);triangles.push({index:i/12,points,...bounds,centre:bounds.min.map((x,j)=>(x+bounds.max[j])/2)});}
 function tree(list){
  const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];for(const t of list)for(let i=0;i<3;i++){min[i]=Math.min(min[i],t.min[i]);max[i]=Math.max(max[i],t.max[i]);}
  const n={min,max,count:list.length};if(list.length===1)return {...n,triangle:list[0]};
  const ext=extent(n),axis=ext.indexOf(Math.max(...ext));list.sort((a,b)=>a.centre[axis]-b.centre[axis]||a.index-b.index);const mid=Math.floor(list.length/2);
  return {...n,children:[tree(list.slice(0,mid)),tree(list.slice(mid))]};
 }
 return tree(triangles);
}
function boxSupport(r,n,axis){
 const local=[0,1,2].map(i=>axis[0]*r.matrix[i]+axis[1]*r.matrix[i+3]+axis[2]*r.matrix[i+6]),offset=dot(r.position,axis);let min=offset,max=offset;
 for(let i=0;i<3;i++){const a=local[i]*n.min[i],b=local[i]*n.max[i];min+=Math.min(a,b);max+=Math.max(a,b);}return [min,max];
}
function corners(n){return [n.min[0],n.max[0]].flatMap(x=>[n.min[1],n.max[1]].flatMap(y=>[n.min[2],n.max[2]].map(z=>[x,y,z])));}
function speed(record,tree,group,k){
 if(group==='fixed')return 0;
 if(group==='tie')return Math.abs(k.lever)*20;
 const pivot=k.pivots[group].map((x,i)=>x*20*(i===0?1:-1));
 // A convex norm has its maximum over an oriented box at a vertex.
 return Math.max(...corners(tree).map(p=>{const w=transform(record,p);return Math.hypot(w[0]-pivot[0],w[2]-pivot[2]);}));
}
function triangleAxes(a,b){
 const edges=t=>[sub(t[1],t[0]),sub(t[2],t[1]),sub(t[0],t[2])],x=edges(a),y=edges(b),nx=cross(x[0],x[1]),ny=cross(y[0],y[1]);
 // Additional in-plane edge normals resolve coplanar separated triangles.
 // Any axis is safe: only a positive projection gap is a certificate.
 return [nx,ny,...x.flatMap(e=>y.map(f=>cross(e,f))),...x.map(e=>cross(nx,e)),...y.map(e=>cross(ny,e)),...world];
}
function triSupport(points,axis){const a=points.map(p=>dot(p,axis));return [Math.min(...a),Math.max(...a)];}
function review({records,kinematics,motion,mates,meshes,maxTimeDepth=8,minIntervalDegrees=.04,maxNodeChecks=300000,totalNodeBudget=4000000}){
 if(!Number.isInteger(maxTimeDepth)||maxTimeDepth<1||maxTimeDepth>12||!Number.isFinite(minIntervalDegrees)||minIntervalDegrees<=0||!Number.isInteger(maxNodeChecks)||maxNodeChecks<1||maxNodeChecks>2000000||!Number.isInteger(totalNodeBudget)||totalNodeBudget<1||totalNodeBudget>30000000)throw Error('Invalid bounded BVH limits');
 // Recompute the prior pair classification from the exact inputs; no caller
 // may silently omit a troublesome pair or declare it already separated.
 const planes=Planes.review({records,kinematics,motion,mates,meshes}),by=new Map(records.map(r=>[r.id,r])),trees=new Map(),poseCache=new Map(),moving=records.filter(r=>(kinematics.groups[r.id]||'fixed')!=='fixed'),rows=[];
 const treeFor=r=>{if(!trees.has(r.modelId))trees.set(r.modelId,build(meshes.get(r.modelId)));return trees.get(r.modelId);},poseAt=a=>{if(!poseCache.has(a))poseCache.set(a,new Map(Pose.sourcePose({frontSource:moving,kinematics,motion},a).map(r=>[r.id,r])));return poseCache.get(a);};
 let totalChecks=0,additional=0,remaining=0;
 for(const prior of planes.rows){
  if(prior.status==='strict')continue;
  const [a,b]=prior.ids.map(id=>by.get(id)),[ga,gb]=prior.groups,ta=treeFor(a),tb=treeFor(b),sa=speed(a,ta,ga,kinematics),sb=speed(b,tb,gb,kinematics);
  let checks=0,leafChecks=0,intervalChecks=0,minMargin=Infinity,budget=false;
  const spend=()=>{if(checks>=maxNodeChecks||totalChecks>=totalNodeBudget){budget=true;return false;}checks++;totalChecks++;return true;};
  function interval(lo,hi,depth=0){
   intervalChecks++;const mid=(lo+hi)/2,half=Math.abs(hi-lo)*RAD/2,map=poseAt(mid),x=ga==='fixed'?a:map.get(a.id),y=gb==='fixed'?b:map.get(b.id);if(!x||!y)throw Error('Missing exact relative source pose');
   const travel=axis=>(sa+sb)*half*Math.hypot(axis[0],axis[2]);
   function tree(u,v){
    if(!spend())return {ok:false,reason:'bounded node budget'};
    for(const axis of world){const d=gap(boxSupport(x,u,axis),boxSupport(y,v,axis))-travel(axis);if(d>EPS)return {ok:true,margin:d};}
    if(u.triangle&&v.triangle){
     leafChecks++;const aa=u.triangle.points.map(p=>transform(x,p)),bb=v.triangle.points.map(p=>transform(y,p));let largest=-Infinity;
     for(const raw of triangleAxes(aa,bb)){const n=unit(raw);if(!n)continue;const m=gap(triSupport(aa,n),triSupport(bb,n))-travel(n);largest=Math.max(largest,m);if(m>EPS)return {ok:true,margin:m};}
     return {ok:false,reason:'no strict triangle support plane',triangles:[u.triangle.index,v.triangle.index],bestConservativeMarginLdu:Number.isFinite(largest)?largest:null};
    }
    // Partition one source subtree. Both branches must be separated; this
    // covers the complete Cartesian product with no omitted triangles.
    const splitU=!!u.children&&(!v.children||u.count>=v.count),children=splitU?u.children:v.children;
    const l=splitU?tree(children[0],v):tree(u,children[0]);if(!l.ok)return l;
    const r=splitU?tree(children[1],v):tree(u,children[1]);return r.ok?{ok:true,margin:Math.min(l.margin,r.margin)}:r;
   }
   const q=tree(ta,tb);if(q.ok)return {ok:true,subintervals:1,margin:q.margin};
   if(budget||depth>=maxTimeDepth||hi-lo<=minIntervalDegrees)return {ok:false,blocker:{lowDegrees:lo,highDegrees:hi,...q}};
   const l=interval(lo,mid,depth+1);if(!l.ok)return l;
   const r=interval(mid,hi,depth+1);return r.ok?{ok:true,subintervals:l.subintervals+r.subintervals,margin:Math.min(l.margin,r.margin)}:r;
  }
  const q=interval(motion.minDegrees,motion.maxDegrees);if(q.ok){additional++;minMargin=q.margin;}else remaining++;
  rows.push({ids:prior.ids,groups:prior.groups,previousStatus:prior.status,status:q.ok?'strict-source-surface-separation':budget?'unresolved-budget':'unresolved',subintervals:q.subintervals??0,minMarginLdu:Number.isFinite(minMargin)?minMargin:null,blocker:q.blocker??null,nodeChecks:checks,leafChecks,intervalChecks});
 }
 if(rows.length!==planes.invariantNearBoundaryPairs+planes.unresolvedPairs||rows.length!==additional+remaining||planes.nonMatingRelativePairs!==planes.strictPlanePairs+additional+remaining)throw Error('Relative pair coverage mismatch');
 return {schema:'technic-experimental-continuous-source-surface-bvh-v1',requestedDegrees:planes.requestedDegrees,allPairs:planes.allPairs,sameRigidGroupPairs:planes.sameRigidGroupPairs,exactMatingPairs:planes.exactMatingPairs,nonMatingRelativePairs:planes.nonMatingRelativePairs,strictWholePartPlanePairs:planes.strictPlanePairs,additionalStrictSourceSurfacePairs:additional,remainingUnresolvedPairs:remaining,allRelativeNonMatingSourceSurfacesSeparated:remaining===0,totalNodeChecks:totalChecks,poseSamples:poseCache.size,rows,initialPlanes:planes,physicalFitCertified:false,sourceContinuousMotionAccepted:false,sourceRunningFitCertified:false,solidNoncontainmentCertified:false,explanation:'Complete source-triangle Cartesian partition and conservative continuous interval bounds. Surface separation is not solid noncontainment. Exact mating pairs, same-group members, unresolved pairs and physical mould/operation remain uncertified.'};
}
return Object.freeze({review,build,boxSupport,triangleAxes});

});
