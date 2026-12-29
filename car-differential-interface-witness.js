/* Research only: exact transverse source-triangle witnesses on retained
 * axle / differential interfaces. A witness is polygon intersection in
 * stored source geometry, NOT physical penetration, actual mould fit,
 * tooth load, or a continuous shaft-rotation proof. Absence is unknown. */
'use strict';
const Boundary=require('./car-source-invariant-boundary'),BVH=require('./car-source-continuous-steering-bvh'),Coupled=require('./car-coupled-axial-steering-source-research');
const ex=Boundary.exact,ea=Boundary.add,es=Boundary.sub,em=Boundary.mul,ec=Boundary.cmp,z=ex(0),ne=x=>es(z,x),abs=x=>ec(x,z)<0?ne(x):x,add=(a,b)=>a.map((x,i)=>ea(x,b[i])),sub=(a,b)=>a.map((x,i)=>es(x,b[i])),mul=(a,k)=>a.map(x=>em(x,k)),dot=(a,b)=>a.reduce((s,x,i)=>ea(s,em(x,b[i])),z),cross=(a,b)=>[es(em(a[1],b[2]),em(a[2],b[1])),es(em(a[2],b[0]),em(a[0],b[2])),es(em(a[0],b[1]),em(a[1],b[0]))],ep=a=>a.map(ex),approx=q=>Number(q.n)*2**q.e,world=[[1,0,0],[0,1,0],[0,0,1]],E=1e-8,flags={physicalFitCertified:false,sourceContinuousMotionAccepted:false,sourceRunningFitCertified:false,solidNoncontainmentCertified:false,workingDriveAccepted:false,independentCADAccepted:false,gearRotationReviewed:false,retentionUnderLoadAccepted:false};
const tr=(r,p)=>r.position.map((x,i)=>x+r.matrix[i*3]*p[0]+r.matrix[i*3+1]*p[1]+r.matrix[i*3+2]*p[2]),trExact=(r,p)=>r.position.map((x,i)=>ea(ex(x),dot(ep(r.matrix.slice(i*3,i*3+3)),ep(p)))),d=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),bounds=xs=>[Math.min(...xs),Math.max(...xs)],negZero=x=>x||0,same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function edgeWitness(a,b){
 const n=cross(sub(b[1],b[0]),sub(b[2],b[0])),an=cross(sub(a[1],a[0]),sub(a[2],a[0]));if(n.every(x=>!x.n)||an.every(x=>!x.n))return null;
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
function run(c,a,frozen,meshes,report){
 const front=require('./car-registered-continuous-steering').prepare(c,a,frozen),axial=Coupled.axialInput(c,front.records),by=new Map(front.records.map(r=>[r.id,r])),rows=[],trees=new Map(),tree=r=>{if(!trees.has(r.modelId))trees.set(r.modelId,BVH.build(meshes.get(r.modelId)));return trees.get(r.modelId);};
 if(!report||report.schema!=='technic-coupled-axial-steering-source-research-v1'||report.records!==front.records.length||!axial.exactReplay)throw Error('Exact retained continuous source review required.');
 for(const u of report.rows.filter(x=>x.status==='unresolved')){
   const [x,y]=u.ids.map(id=>by.get(id));if(!x||!y)throw Error('Unresolved source ID missing');const q=Coupled.exactRange(axial.coeff.get(x.id),axial.coeff.get(y.id),axial.vertices),vertices=axial.vertices.map(v=>({v,t:v.reduce((s,n,i)=>s+n*(axial.coeff.get(y.id)[i]-axial.coeff.get(x.id)[i]),0)}));
   const r=witnessPair(x,y,tree(x),tree(y),q);let feasibleWitness=null;
   if(r.witness){const t=r.witness.relativeShiftLdu,lo=vertices.reduce((a,b)=>b.t<a.t?b:a),hi=vertices.reduce((a,b)=>b.t>a.t?b:a),u=hi.t===lo.t?0:(t-lo.t)/(hi.t-lo.t);
     if(u<0||u>1||Math.abs((lo.t+(hi.t-lo.t)*u)-t)>1e-8)throw Error('Witness outside retained affine polytope');feasibleWitness={endpointA:lo,endpointB:hi,interpolant:u,exactRelativeShift:r.witness.exactShift};
   }
   rows.push({ids:u.ids,models:[x.modelId,y.modelId],exactInterval:q.map(Boundary.describe),...r,feasibleWitness});
 }
 return {schema:'technic-retained-differential-interface-witness-v1',records:front.records.length,reviewed:rows.length,exactTransverseWitnesses:rows.filter(r=>r.witness).length,unresolvedNoWitness:rows.filter(r=>!r.witness).length,rows,scope:'Each accepted witness is a strict exact dyadic edge-to-interior transverse polygon crossing at a relative axial parameter inside the reported feasible convex polytope, with fixed neutral shaft orientation. It is NOT a source solid Boolean, physical mould tolerance or load test. No witness is not evidence of separation.',...flags};
}
module.exports=Object.freeze({edgeWitness,transverse,choices,witnessPair,run,flags});
