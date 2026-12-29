(function(root,f){const l=typeof module==='object'&&module.exports,p=f(l?require('./car-source-continuous-steering-bvh'):root.TechnicSourceContinuousSteeringBVH,l?require('./car-registered-front-steering'):root.TechnicRegisteredFrontSteering);if(l)module.exports=p;else root.TechnicSourceInvariantBoundary=p;})(typeof globalThis!=='undefined'?globalThis:this,function(BVH,Pose){
/* Research only: classify zero-width Y support boundaries in the exact
 * stored source mesh under the existing pure-yaw/translation steering
 * model. Dyadic arithmetic proves support using the stored binary64
 * values, not rounded tolerances. Face patches are sampled diagnostics;
 * neither zero separation nor contact certifies physical running fit. */
'use strict';
const view=new DataView(new ArrayBuffer(8));
function normal(n,e){if(n===0n)return {n:0n,e:0};while((n&1n)===0n){n>>=1n;e++;}return {n,e};}
function exact(x){if(!Number.isFinite(x))throw Error('Nonfinite source coordinate');view.setFloat64(0,x,false);const hi=view.getUint32(0,false),lo=view.getUint32(4,false),exp=(hi>>>20)&2047,frac=(BigInt(hi&0xfffff)<<32n)|BigInt(lo),m=exp?frac+(1n<<52n):frac;return normal((hi>>>31)?-m:m,exp?exp-1075:-1074);}
function add(a,b){if(!a.n)return b;if(!b.n)return a;const e=Math.min(a.e,b.e);return normal((a.n<<BigInt(a.e-e))+(b.n<<BigInt(b.e-e)),e);}
const neg=a=>({n:-a.n,e:a.e}),sub=(a,b)=>add(a,neg(b)),mul=(a,b)=>normal(a.n*b.n,a.e+b.e),cmp=(a,b)=>{const n=sub(a,b).n;return n<0n?-1:n>0n?1:0;},describe=a=>({numerator:a.n.toString(),powerOfTwo:a.e}),approx=a=>{if(!a.n)return 0;const abs=a.n<0n?-a.n:a.n,k=Math.max(0,abs.toString(2).length-53),n=Number(abs>>BigInt(k))*2**(a.e+k);return a.n<0n?-n:n;};
function support(record,mesh){
 const a=mesh?.faces;if(!a?.length||a.length%12)throw Error('Missing source triangles for '+record.modelId);
 const y=record.matrix.slice(3,6).map(exact),t=exact(record.position[1]),terms=y.map((v,i)=>[v,i]).filter(([v])=>v.n!==0n),cache=new Map(),triangles=[];let min=null,max=null;
 function ordinate(p){const k=p.join('/');if(cache.has(k))return cache.get(k);let v=t;for(const [b,i] of terms)v=add(v,mul(b,exact(p[i])));cache.set(k,v);if(min===null||cmp(v,min)<0)min=v;if(max===null||cmp(v,max)>0)max=v;return v;}
 for(let i=0;i<a.length;i+=12){const points=[0,3,6].map(j=>[a[i+j],a[i+j+1],a[i+j+2]]);triangles.push({index:i/12,points,y:points.map(ordinate)});}
 return {min,max,triangles};
}
function pairBoundary(a,b){
 const ab=sub(b.min,a.max),ba=sub(a.min,b.max),first=cmp(ab,ba)>=0,gap=first?ab:ba,planeA=first?a.max:a.min,planeB=first?b.min:b.max;
 const sign=cmp(gap,exact(0)),status=sign>0?'strict-invariant-plane':sign===0?'exact-shared-invariant-plane':'invariant-support-overlap';
 function fragments(s,plane){const rows=[];for(const t of s.triangles){const count=t.y.filter(x=>cmp(x,plane)===0).length;if(count)rows.push({index:t.index,count,points:t.points});}return {faces:rows.filter(x=>x.count===3),edgeCount:rows.filter(x=>x.count===2).length,vertexCount:rows.filter(x=>x.count===1).length};}
 return {status,gap,planeA,planeB,a:sign===0?fragments(a,planeA):null,b:sign===0?fragments(b,planeB):null};
}
const xz=(r,p)=>[0,2].map(i=>r.position[i]+r.matrix[i*3]*p[0]+r.matrix[i*3+1]*p[1]+r.matrix[i*3+2]*p[2]),cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]),area=p=>Math.abs(p.reduce((n,a,i)=>{const b=p[(i+1)%p.length];return n+a[0]*b[1]-b[0]*a[1];},0))/2,box=p=>[Math.min(...p.map(x=>x[0])),Math.min(...p.map(x=>x[1])),Math.max(...p.map(x=>x[0])),Math.max(...p.map(x=>x[1]))];
function overlap(a,b){
 if(Math.abs(cross(...a))<=1e-10||Math.abs(cross(...b))<=1e-10)return 0;let q=a.map(x=>x.slice()),sign=Math.sign(cross(...b));
 for(let i=0;i<3;i++){const x=b[i],y=b[(i+1)%3],out=[];for(let j=0;j<q.length;j++){const p=q[j],r=q[(j+1)%q.length],dp=sign*cross(x,y,p),dr=sign*cross(x,y,r),inside=dp>=0,next=dr>=0;if(inside)out.push(p);if(inside!==next){const t=dp/(dp-dr);out.push(p.map((v,k)=>v+t*(r[k]-v)));}}q=out;if(!q.length)return 0;}
 return area(q);
}
function sampledContact(a,b,r,s,maxPairs=2000000){
 const A=a.faces.map(t=>{const p=t.points.map(x=>xz(r,x));return {index:t.index,p,box:box(p)};}),B=b.faces.map(t=>{const p=t.points.map(x=>xz(s,x));return {index:t.index,p,box:box(p)};});let tested=0,positiveTrianglePairs=0,maxTriangleOverlapAreaLdu2=0,maxPair=null;
 for(const x of A)for(const y of B){
  if(x.box[2]<=y.box[0]||x.box[0]>=y.box[2]||x.box[3]<=y.box[1]||x.box[1]>=y.box[3])continue;
  if(tested>=maxPairs)return {complete:false,tested,positiveTrianglePairs,maxTriangleOverlapAreaLdu2,maxPair};
  tested++;const z=overlap(x.p,y.p);if(z>1e-7){positiveTrianglePairs++;if(z>maxTriangleOverlapAreaLdu2){maxTriangleOverlapAreaLdu2=z;maxPair=[x.index,y.index];}}
 }
 return {complete:true,tested,positiveTrianglePairs,maxTriangleOverlapAreaLdu2,maxPair};
}
function review({records,kinematics,motion,mates,meshes,maxSamplePairs=2000000}){
 if(!Number.isInteger(maxSamplePairs)||maxSamplePairs<1||maxSamplePairs>10000000)throw Error('Invalid face contact sample budget');
 const source=BVH.review({records,kinematics,motion,mates,meshes}),by=new Map(records.map(r=>[r.id,r])),cache=new Map(),rows=[],moving=records.filter(r=>(kinematics.groups[r.id]||'fixed')!=='fixed'),angles=[...new Set([motion.minDegrees,-8,0,8,motion.maxDegrees].filter(x=>x>=motion.minDegrees&&x<=motion.maxDegrees))].sort((a,b)=>a-b);
 const poses=angles.map(d=>new Map(Pose.sourcePose({frontSource:moving,motion,kinematics},d).map(r=>[r.id,r])));
 // The model uses only Y-preserving transforms. Check its actual emitted
 // records at each spot-check as a fail-closed regression guard.
 for(const [i,m] of poses.entries())for(const r of moving){const p=m.get(r.id);if(!p||p.position[1]!==r.position[1]||p.matrix.slice(3,6).some((x,j)=>x!==r.matrix[j+3]))throw Error('Steering transform no longer preserves the exact Y plane at '+angles[i]);}
 const get=r=>{if(!cache.has(r.id))cache.set(r.id,support(r,meshes.get(r.modelId)));return cache.get(r.id);};let exactPlane=0,positiveExtra=0,remaining=0,faceContactObserved=0;
 for(const row of source.rows.filter(r=>r.status!=='strict-source-surface-separation')){
  const [r,s]=row.ids.map(id=>by.get(id)),q=pairBoundary(get(r),get(s)),entry={ids:row.ids,groups:row.groups,status:q.status,exactGapLdu:describe(q.gap),approximateGapLdu:approx(q.gap),planeA:describe(q.planeA),planeB:describe(q.planeB),priorStatus:row.status};
  if(q.status==='exact-shared-invariant-plane'){
   exactPlane++;entry.fragments=[q.a,q.b].map(p=>({faces:p.faces.length,edges:p.edgeCount,vertices:p.vertexCount}));entry.samples=angles.map((angle,i)=>({angle,...sampledContact(q.a,q.b,poses[i].get(r.id)??r,poses[i].get(s.id)??s,maxSamplePairs)}));entry.sampledCoplanarFacePatch=entry.samples.some(p=>p.positiveTrianglePairs>0);if(entry.sampledCoplanarFacePatch)faceContactObserved++;entry.note='Exact source vertices remain in opposing closed Y half-spaces for the modeled steering motion. Zero separation; face patch diagnostic at listed samples only; no physical running fit or friction clearance.';
  }else if(q.status==='strict-invariant-plane')positiveExtra++;else remaining++;
  rows.push(entry);
 }
 if(rows.length!==source.remainingUnresolvedPairs||rows.length!==exactPlane+positiveExtra+remaining)throw Error('Unresolved boundary coverage mismatch');
 return {schema:'technic-experimental-invariant-source-boundary-v1',requestedDegrees:source.requestedDegrees,nonMatingRelativePairs:source.nonMatingRelativePairs,strictSourceSurfacePairs:source.strictWholePartPlanePairs+source.additionalStrictSourceSurfacePairs+positiveExtra,exactSharedInvariantPlanePairs:exactPlane,remainingUnclassifiedPairs:remaining,sampledCoplanarFacePatchPairs:faceContactObserved,exactMatingPairs:source.exactMatingPairs,sameRigidGroupPairs:source.sameRigidGroupPairs,rows,source,physicalFitCertified:false,sourceRunningFitCertified:false,sourceContinuousMotionAccepted:false,solidNoncontainmentCertified:false,explanation:'Stored binary vertex coordinates and rigid transforms are checked via exact dyadic arithmetic. Zero-width separating support plane is not positive clearance; sampled patches are not continuous contact proof or physical fit. Relative mating pairs are excluded from nonmating proof.'};
}
return Object.freeze({exact,add,sub,mul,cmp,describe,support,pairBoundary,sampledContact,review,overlap});

});
