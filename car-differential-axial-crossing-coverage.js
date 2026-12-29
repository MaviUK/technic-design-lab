/* Research only: exact transverse source-triangle witnesses on retained
 * axle / differential interfaces. A witness is polygon intersection in
 * stored source geometry, NOT physical penetration, actual mould fit,
 * tooth load, or a continuous shaft-rotation proof. Absence is unknown. */
'use strict';
const Boundary=require('./car-source-invariant-boundary'),BVH=require('./car-source-continuous-steering-bvh'),Coupled=require('./car-coupled-axial-steering-source-research');
const ex=Boundary.exact,ea=Boundary.add,es=Boundary.sub,em=Boundary.mul,ec=Boundary.cmp,z=ex(0),ne=x=>es(z,x),abs=x=>ec(x,z)<0?ne(x):x,add=(a,b)=>a.map((x,i)=>ea(x,b[i])),sub=(a,b)=>a.map((x,i)=>es(x,b[i])),mul=(a,k)=>a.map(x=>em(x,k)),dot=(a,b)=>a.reduce((s,x,i)=>ea(s,em(x,b[i])),z),cross=(a,b)=>[es(em(a[1],b[2]),em(a[2],b[1])),es(em(a[2],b[0]),em(a[0],b[2])),es(em(a[0],b[1]),em(a[1],b[0]))],ep=a=>a.map(ex),approx=q=>Number(q.n)*2**q.e,world=[[1,0,0],[0,1,0],[0,0,1]],E=1e-8,flags={physicalFitCertified:false,sourceContinuousMotionAccepted:false,sourceRunningFitCertified:false,solidNoncontainmentCertified:false,workingDriveAccepted:false,independentCADAccepted:false,gearRotationReviewed:false,retentionUnderLoadAccepted:false};
const tr=(r,p)=>r.position.map((x,i)=>x+r.matrix[i*3]*p[0]+r.matrix[i*3+1]*p[1]+r.matrix[i*3+2]*p[2]),trExact=(r,p)=>r.position.map((x,i)=>ea(ex(x),dot(ep(r.matrix.slice(i*3,i*3+3)),ep(p)))),d=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),bounds=xs=>[Math.min(...xs),Math.max(...xs)],negZero=x=>x||0,same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function edgeWitness(a,b){
 const n=cross(sub(b[1],b[0]),sub(b[2],b[0]));if(n.every(x=>!x.n))return null;
 for(let i=0;i<3;i++){const p=a[i],q=a[(i+1)%3],h=dot(n,sub(p,b[0])),j=dot(n,sub(q,b[0]));if(ec(h,z)*ec(j,z)!==-1)continue;
  const aa=abs(j),bb=abs(h),den=ea(aa,bb),num=add(mul(p,aa),mul(q,bb)),signs=b.map((v,k)=>dot(cross(sub(b[(k+1)%3],v),sub(num,mul(v,den))),n));
  if(signs.every(x=>ec(x,z)>0))return {edge:i,denominator:Boundary.describe(den),signedPlane:[h,j].map(Boundary.describe),strictInteriorSigns:signs.map(Boundary.describe)};
 }return null;
}
function transverse(a,b,shift){
 const q=b.map(v=>[v[0],v[1],ea(v[2],shift)]),x=edgeWitness(a,q);if(x)return {edgeOf:'fixed',...x};const y=edgeWitness(q,a);return y?{edgeOf:'moving',...y}:null;
}
// A floating SAT interval is used ONLY to choose candidate test values;
// all accepted witnesses below are independently exact dyadic arithmetic.
function choices(a,b,lo,hi){
 let l=lo,h=hi;for(const raw of BVH.triangleAxes(a,b)){const n=Math.hypot(...raw);if(n<=1e-12)continue;const u=raw.map(v=>v/n),x=bounds(a.map(p=>d(p,u))),y=bounds(b.map(p=>d(p,u))),k=u[2];
  if(Math.abs(k)<=1e-12){if(x[0]>y[1]+E||y[0]>x[1]+E)return [];continue;}
  const r=[(x[0]-y[1]-E)/k,(x[1]-y[0]+E)/k].sort((a,b)=>a-b);l=Math.max(l,r[0]);h=Math.min(h,r[1]);if(l>h+E)return [];
 }
 const a0=Math.max(lo,l),b0=Math.min(hi,h),raw=[0,lo,hi,a0,b0,(a0+b0)/2,(3*a0+b0)/4,(a0+3*b0)/4].filter(x=>x>=lo-E&&x<=hi+E);
 return [...new Set(raw.map(x=>negZero(Math.round(x*2**24)/2**24)).filter(x=>x>=lo&&x<=hi))];
}
function witnessPair(a,b,ta,tb,boundsExact,{budget=600000}={}){
 const lo=approx(boundsExact[0]),hi=approx(boundsExact[1]);if(!Number.isFinite(lo)||!Number.isFinite(hi)||lo>hi)throw Error('Invalid exact relative interval');let nodes=0,leaves=0,values=0,limited=false;const ca=new Map(),cb=new Map(),points=(cache,r,t)=>{if(!cache.has(t))cache.set(t,{approx:t.triangle.points.map(p=>tr(r,p)),exact:t.triangle.points.map(p=>trExact(r,p))});return cache.get(t);};
 function visit(u,v){
  if(nodes>=budget){limited=true;return null;}nodes++;
  for(const n of world){const x=BVH.boxSupport(a,u,n),y=BVH.boxSupport(b,v,n),z0=Math.min(n[2]*lo,n[2]*hi),z1=Math.max(n[2]*lo,n[2]*hi);if(x[0]>y[1]+z1+E||y[0]+z0>x[1]+E)return null;}
  if(u.triangle&&v.triangle){leaves++;const x=points(ca,a,u),y=points(cb,b,v);
   for(const t of choices(x.approx,y.approx,lo,hi)){const exact=ex(t);if(ec(exact,boundsExact[0])<0||ec(exact,boundsExact[1])>0)continue;values++;const proof=transverse(x.exact,y.exact,exact);if(proof)return {relativeShiftLdu:t,exactShift:Boundary.describe(exact),triangles:[u.triangle.index,v.triangle.index],proof};}
   return null;
  }
  const split=!!u.children&&(!v.children||u.count>=v.count),c=split?u.children:v.children;
  const x=split?visit(c[0],v):visit(u,c[0]);if(x||limited)return x;return split?visit(c[1],v):visit(u,c[1]);
 }
 const witness=visit(ta,tb);return {status:witness?'exact-transverse-source-triangle-crossing':limited?'unresolved-budget':'unresolved-no-witness',witness,nodes,leaves,values,physicalFitCertified:false};
}

// For an unchanged pair of triangles under pure relative z translation,
// the edge direction, receiving face normal and opposite-sign plane
// difference are constant. With the same plane-sign orientation, the
// positive rational intersection denominator is constant and each
// numerator/strict triangle side sign is affine in t. Exact strict signs
// at both endpoints therefore prove a crossing throughout that segment.
function edgeAt(a,b,i){
 const n=cross(sub(b[1],b[0]),sub(b[2],b[0]));if(n.every(x=>!x.n))return null;
 const p=a[i],q=a[(i+1)%3],h=dot(n,sub(p,b[0])),j=dot(n,sub(q,b[0]));if(ec(h,z)*ec(j,z)!==-1)return null;
 const aa=abs(j),bb=abs(h),den=ea(aa,bb),num=add(mul(p,aa),mul(q,bb)),signs=b.map((v,k)=>dot(cross(sub(b[(k+1)%3],v),sub(num,mul(v,den))),n));
 if(!signs.every(x=>ec(x,z)>0))return null;return {orientation:ec(h,z),den,planes:[h,j],signs};
}
function endpoint(a,b,t,side,edge){const q=b.map(v=>[v[0],v[1],ea(v[2],t)]);return side==='fixed'?edgeAt(a,q,edge):edgeAt(q,a,edge);}
function continuousWitness(a,b,q,side,edge){
 const left=endpoint(a,b,q[0],side,edge),right=endpoint(a,b,q[1],side,edge);
 if(!left||!right||left.orientation!==right.orientation||ec(left.den,right.den)!==0)return null;
 const describe=x=>({orientation:x.orientation,denominator:Boundary.describe(x.den),planes:x.planes.map(Boundary.describe),strictInteriorSigns:x.signs.map(Boundary.describe)});
 return {edgeOf:side,edge,left:describe(left),right:describe(right),exactInterval:q.map(Boundary.describe)};
}
function byIndex(root){const map=new Map(),walk=n=>{if(n.triangle)map.set(n.triangle.index,n.triangle.points);else for(const c of n.children)walk(c);};walk(root);return map;}
function coverPair(a,b,ta,tb,q,{maxDepth=7,maxQueries=120}={}){
 const ia=byIndex(ta),ib=byIndex(tb),covered=[],unknown=[];let queries=0,nodes=0;
 const check=(range,depth)=>{
  if(queries>=maxQueries){unknown.push({exactInterval:range.map(Boundary.describe),reason:'query-budget'});return;}
  const mid=em(ea(range[0],range[1]),ex(.5)),candidatePoints=[mid,range[0],range[1]];
  for(const t of candidatePoints){
   if(queries>=maxQueries)break;queries++;const r=witnessPair(a,b,ta,tb,[t,t],{budget:140000});nodes+=r.nodes;
   if(!r.witness)continue;const [i,j]=r.witness.triangles,pa=ia.get(i).map(v=>trExact(a,v)),pb=ib.get(j).map(v=>trExact(b,v)),{edgeOf,edge}=r.witness.proof;
   const proof=continuousWitness(pa,pb,range,edgeOf,edge);if(proof){covered.push({triangles:[i,j],...proof});return;}
  }
  if(depth>=maxDepth||ec(range[0],range[1])===0){unknown.push({exactInterval:range.map(Boundary.describe),reason:'no same-edge continuous certificate within budget'});return;}
  check([range[0],mid],depth+1);check([mid,range[1]],depth+1);
 };
 check(q,0);return {status:unknown.length?'partial-source-crossing-coverage':'continuous-source-crossing-covered',covered,unknown,queries,nodes,physicalFitCertified:false};
}
function run(c,a,frozen,meshes,report){
 const front=require('./car-registered-continuous-steering').prepare(c,a,frozen),axial=Coupled.axialInput(c,front.records),by=new Map(front.records.map(r=>[r.id,r])),trees=new Map(),tree=r=>{if(!trees.has(r.modelId))trees.set(r.modelId,BVH.build(meshes.get(r.modelId)));return trees.get(r.modelId);};
 if(!report||report.schema!=='technic-coupled-axial-steering-source-research-v1'||report.records!==front.records.length||!axial.exactReplay)throw Error('Exact retained polytope required.');
 const rows=report.rows.filter(x=>x.status==='unresolved').map(u=>{const [x,y]=u.ids.map(id=>by.get(id)),q=Coupled.exactRange(axial.coeff.get(x.id),axial.coeff.get(y.id),axial.vertices);return {ids:u.ids,models:[x.modelId,y.modelId],interval:q.map(Boundary.describe),...coverPair(x,y,tree(x),tree(y),q)};});
 return {schema:'technic-differential-continuous-source-crossing-coverage-v1',records:front.records.length,reviewed:rows.length,fullCoverage:rows.filter(r=>!r.unknown.length).length,rows,scope:'Exact transverse stored source polygon crossing throughout the covered neutral-phase relative axial interval. Endpoint strict signs plus constant edge direction and face normal establish affine signs on each closed subinterval. Does not establish real mould penetration or safety, running rotation or fit. Uncovered intervals are unknown, not clearance.',...flags};
}
module.exports=Object.freeze({continuousWitness,coverPair,run,flags});
