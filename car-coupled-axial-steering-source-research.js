/* Research-only coupled steering / rear axial source sweep. The rear
 * retention polytope is affine, with independent conservative +/-0.5 LDU
 * wheel float; no rotation of the shafts, tooth contact or physical fit. */
'use strict';
const D=require('./car-source-rigid-axle'),Front=require('./car-registered-continuous-steering'),Boundary=require('./car-source-invariant-boundary'),BVH=require('./car-source-continuous-steering-bvh');
const EPS=1e-5,RAD=Math.PI/180,world=[[1,0,0],[0,1,0],[0,0,1]],zero=[0,0,0,0,0],same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0),sub=(a,b)=>a.map((x,i)=>x-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=v=>{const n=Math.hypot(...v);return n>1e-11?v.map(x=>x/n):null;},pair=(a,b)=>[a,b].sort().join('\0'),transform=(r,p)=>r.position.map((n,i)=>n+r.matrix[3*i]*p[0]+r.matrix[3*i+1]*p[1]+r.matrix[3*i+2]*p[2]),range=a=>[Math.min(...a),Math.max(...a)],gap=(a,b)=>Math.max(a[0]-b[1],b[0]-a[1]),shifted=(b,n,lo,hi)=>[b[0]+Math.min(n[2]*lo,n[2]*hi),b[1]+Math.max(n[2]*lo,n[2]*hi)],flags={physicalFitCertified:false,sourceContinuousMotionAccepted:false,sourceRunningFitCertified:false,solidNoncontainmentCertified:false,workingDriveAccepted:false,vehicleInstalled:false,independentCADAccepted:false,gearRotationReviewed:false,retentionUnderLoadAccepted:false};
function checkR(r){if(!r||typeof r.id!=='string'||!r.id||r.position?.length!==3||r.matrix?.length!==9||!r.position.concat(r.matrix).every(Number.isFinite))throw Error('Invalid native source record');}
function coefficients(id){
 if(id.startsWith('differential-'))return [1,0,0,0,0];
 for(const [side,i,sgn,extra] of [['left',2,1,3],['right',1,-1,4]]){
   if(id===side+'-input'||id.startsWith(side+'-input-stop-')||id===side+'-diff-stop'||id.startsWith(side+'-wheel-')){const a=zero.slice();a[i]=sgn;if(/-wheel-(?:rim|tyre)$/.test(id))a[extra]=sgn;return a;}
 }return zero.slice();
}
function axialInput(c,records){
 const q=c.rear.q,p=q.proof;if(!p?.ok||p.fullShaftRectangleFeasible!==true||p.coupledLinearExtrema!==true||!Number.isFinite(p.nominalCaseOffsetLdu)||!Array.isArray(p.vertices)||p.vertices.length!==8)throw Error('Exact eight-vertex axle retention proof required');
 const vectors=p.vertices.map(v=>[v.caseShiftLdu-p.nominalCaseOffsetLdu,v.negativeShaftShiftLdu,v.positiveShaftShiftLdu]);if(vectors.some(v=>!v.every(Number.isFinite))||new Set(vectors.map(v=>JSON.stringify(v))).size!==8)throw Error('Invalid retention polytope');
 const vertices=vectors.flatMap(v=>[-.5,.5].flatMap(a=>[-.5,.5].map(b=>v.concat(a,b))));vertices.push(zero.slice());
 const rear=new Map(q.records.map(r=>[r.id,r])),by=new Map(records.map(r=>[r.id,r]));if(rear.size!==q.records.length||q.records.some(r=>!same([r.modelId,r.position,r.matrix],[by.get(r.id)?.modelId,by.get(r.id)?.position,by.get(r.id)?.matrix])))throw Error('Exact retained axle records changed');
 const coeff=new Map(records.map(r=>[r.id,rear.has(r.id)?coefficients(r.id):zero.slice()]));let exactReplay=true;
 // Replay every previously verified finite configuration, including wheel
 // float extremes. The affine rule is identical to the source dispatcher;
 // any changed identity, axis, record matrix or motion invalidates the study.
 for(const pose of D.poses){const a=D.poseRecords(q,pose),v=pose==='neutral'?zero:vectors[+pose.split('-').at(-1)].concat(a.wheelFloatLdu,a.wheelFloatLdu);if(!v?.every(Number.isFinite)||a.records.length!==rear.size)throw Error('Axial source sample identity changed');
  for(const r of a.records){const base=rear.get(r.id),k=coeff.get(r.id);if(!base||!k||r.modelId!==base.modelId||!same(r.matrix,base.matrix)||r.position[0]!==base.position[0]||r.position[1]!==base.position[1]||Math.abs(r.position[2]-base.position[2]-dot(k,v))>2e-6)throw Error('Source axial transform is not the declared affine rule: '+r.id);if(ec(ex(r.position[2]),ea(ex(base.position[2]),exactDot(k,v)))!==0)exactReplay=false;}
 }
 return {coeff,vertices,polytopeVertices:vectors.length,expandedVertices:vertices.length,sourcePoseChecks:D.poses.length,exactReplay};
}
function relativeRange(a,b,vertices){const k=sub(b,a),r=range(vertices.map(v=>dot(k,v)));return [r[0]-5e-6,r[1]+5e-6];}
function pairSweep(a,b,ta,tb,lo,hi,spend){
 if(!Number.isFinite(lo)||!Number.isFinite(hi)||lo>hi)throw Error('Invalid axial interval');let checks=0,leaves=0;
 function visit(u,v){
  if(!spend())return {ok:false,reason:'bounded source node budget'};checks++;
  for(const n of world){const m=gap(BVH.boxSupport(a,u,n),shifted(BVH.boxSupport(b,v,n),n,lo,hi));if(m>EPS)return {ok:true,margin:m};}
  if(u.triangle&&v.triangle){
   leaves++;const x=u.triangle.points.map(p=>transform(a,p)),y=v.triangle.points.map(p=>transform(b,p)),edges=t=>[sub(t[1],t[0]),sub(t[2],t[1]),sub(t[0],t[2])],z=world[2],xx=edges(x),yy=edges(y),nx=cross(xx[0],xx[1]),ny=cross(yy[0],yy[1]);let strongest=-Infinity;
   const axes=[...BVH.triangleAxes(x,y),...xx.map(e=>cross(e,z)),...yy.map(e=>cross(e,z)),cross(nx,z),cross(ny,z)];
   for(const raw of axes){const n=unit(raw);if(!n)continue;const m=gap(range(x.map(p=>dot(p,n))),shifted(range(y.map(p=>dot(p,n))),n,lo,hi));strongest=Math.max(strongest,m);if(m>EPS)return {ok:true,margin:m};}
   return {ok:false,reason:'no strict swept triangle support plane',triangles:[u.triangle.index,v.triangle.index],bestMarginLdu:Number.isFinite(strongest)?strongest:null};
  }
  const split=!!u.children&&(!v.children||u.count>=v.count),children=split?u.children:v.children,l=split?visit(children[0],v):visit(u,children[0]);if(!l.ok)return l;
  const r=split?visit(children[1],v):visit(u,children[1]);return r.ok?{ok:true,margin:Math.min(l.margin,r.margin)}:r;
 }
 const out=visit(ta,tb);return {...out,nodeChecks:checks,leafChecks:leaves};
}

// Exact dyadic source support along Z. This fallback proves opposing
// CLOSED half-spaces, not positive clearance or which surfaces contact.
const ex=Boundary.exact,ea=Boundary.add,es=Boundary.sub,em=Boundary.mul,ec=Boundary.cmp,ez=ex(0);
function exactDot(a,b){return a.reduce((s,x,i)=>ea(s,em(ex(x),ex(b[i]))),ez);}
function exactExtrema(x){return x.reduce((r,t)=>[ec(t,r[0])<0?t:r[0],ec(t,r[1])>0?t:r[1]],[x[0],x[0]]);}
function exactRange(a,b,vertices){return exactExtrema(vertices.map(v=>exactDot(sub(b,a),v)));}
function exactZ(r,t){const axis=r.matrix.slice(6,9),offset=ex(r.position[2]);if(t.triangle)return exactExtrema(t.triangle.points.map(p=>ea(offset,exactDot(axis,p))));let lo=offset,hi=offset;for(let i=0;i<3;i++){const a=em(ex(axis[i]),ex(t.min[i])),b=em(ex(axis[i]),ex(t.max[i]));lo=ea(lo,ec(a,b)<0?a:b);hi=ea(hi,ec(a,b)>0?a:b);}return [lo,hi];}

function exactV(v){return v.map(ex);}
const evsub=(a,b)=>a.map((v,i)=>es(v,b[i])),evcross=(a,b)=>[es(em(a[1],b[2]),em(a[2],b[1])),es(em(a[2],b[0]),em(a[0],b[2])),es(em(a[0],b[1]),em(a[1],b[0]))],evdot=(a,b)=>a.reduce((n,x,i)=>ea(n,em(x,b[i])),ez),evzero=a=>a.every(x=>!x.n);
function exactWorld(r,p){return [0,1,2].map(i=>ea(ex(r.position[i]),evdot(exactV(r.matrix.slice(i*3,i*3+3)),exactV(p))));}
function exactTriangleSweep(a,b,lo,hi){
 const edges=t=>[evsub(t[1],t[0]),evsub(t[2],t[1]),evsub(t[0],t[2])],x=edges(a),y=edges(b),nx=evcross(x[0],x[1]),ny=evcross(y[0],y[1]),z=exactV([0,0,1]),swept=y.concat([z]),nSwept=[ny,...y.map(v=>evcross(v,z))],axes=[nx,...nSwept,...x.flatMap(e=>swept.map(f=>evcross(e,f))),...x.map(e=>evcross(nx,e)),...y.map(e=>evcross(ny,e)),...world.map(exactV)];
 let closed=false,tested=0;
 for(const n of axes){if(evzero(n))continue;tested++;const j=exactExtrema(a.map(p=>evdot(p,n))),k=exactExtrema(b.map(p=>evdot(p,n))),u=exactExtrema([em(lo,n[2]),em(hi,n[2])]),d1=es(ea(k[0],u[0]),j[1]),d2=es(j[0],ea(k[1],u[1])),d=ec(d1,d2)>=0?d1:d2,s=ec(d,ez);if(s>0)return {ok:true,closed:false,tested};if(s===0)closed=true;}
 return {ok:closed,closed,tested};
}

function closedSweep(a,b,ta,tb,bounds,spend){
 const [lo,hi]=bounds;let checks=0,exactPlanes=0,closedPlanes=0,strictPlanes=0,exactTriangleTests=0;const x=new Map(),y=new Map(),px=new Map(),py=new Map(),points=(m,r,t)=>{if(!m.has(t))m.set(t,t.triangle.points.map(p=>exactWorld(r,p)));return m.get(t);},gets=(m,r,t)=>{if(!m.has(t))m.set(t,exactZ(r,t));return m.get(t);};
 function visit(u,v){
  if(!spend())return {ok:false,reason:'bounded exact closed source node budget'};checks++;
  const sa=gets(x,a,u),sb=gets(y,b,v),d1=es(ea(sb[0],lo),sa[1]),d2=es(sa[0],ea(sb[1],hi)),d=ec(d1,d2)>=0?d1:d2,sign=ec(d,ez);if(sign>=0){exactPlanes++;if(sign===0)closedPlanes++;else strictPlanes++;return {ok:true};}
  // Y and X are both translation-invariant, independent of the signed
  // axial parameter; floating checks use a strict positive guard band.
  for(const n of world.slice(0,2))if(gap(BVH.boxSupport(a,u,n),BVH.boxSupport(b,v,n))>EPS){strictPlanes++;return {ok:true};}
  if(u.triangle&&v.triangle){
   const p=u.triangle.points.map(t=>transform(a,t)),q=v.triangle.points.map(t=>transform(b,t));let best=-Infinity;
   // Conservative padded range only for non-Z supporting axes. This
   // never turns a near boundary into an exact equality.
   const approx=t=>Number(t.n)*2**t.e,l=approx(lo)-5e-6,h=approx(hi)+5e-6;
   for(const raw of BVH.triangleAxes(p,q)){const n=unit(raw);if(!n)continue;const m=gap(range(p.map(v=>dot(v,n))),shifted(range(q.map(v=>dot(v,n))),n,l,h));best=Math.max(best,m);if(m>EPS){strictPlanes++;return {ok:true};}}
   const sat=exactTriangleSweep(points(px,a,u),points(py,b,v),lo,hi);exactTriangleTests+=sat.tested;if(sat.ok){exactPlanes++;if(sat.closed)closedPlanes++;else strictPlanes++;return {ok:true};}
   return {ok:false,reason:'no exact closed axis or strict swept triangle plane',triangles:[u.triangle.index,v.triangle.index],bestMarginLdu:Number.isFinite(best)?best:null};
  }
  const split=!!u.children&&(!v.children||u.count>=v.count),c=split?u.children:v.children,l=split?visit(c[0],v):visit(u,c[0]);if(!l.ok)return l;return split?visit(c[1],v):visit(u,c[1]);
 }
 const q=visit(ta,tb);return {...q,nodeChecks:checks,exactPlanes,strictPlanes,closedPlanes,exactTriangleTests};
}

function frontStatuses(q){const m=new Map();for(const r of q.source.initialPlanes.rows){if(r.status==='strict')m.set(pair(...r.ids),'strict');}
 for(const r of q.source.rows)if(r.status==='strict-source-surface-separation')m.set(pair(...r.ids),'strict');
 for(const r of q.rows)m.set(pair(...r.ids),r.status==='strict-invariant-plane'?'strict':r.status==='exact-shared-invariant-plane'?'shared':'unresolved');
 if(m.size!==q.nonMatingRelativePairs)throw Error('Neutral steering classification is incomplete');return m;
}
function review(c,a,frozen,meshes,{nodeLimit=12000000,pairLimit=350000}={}){
 if(!(meshes instanceof Map)||!Number.isSafeInteger(nodeLimit)||nodeLimit<1||nodeLimit>30000000||!Number.isSafeInteger(pairLimit)||pairLimit<1||pairLimit>1000000)throw Error('Invalid bounded source study');
 const input=Front.prepare(c,a,frozen),records=input.records;records.forEach(checkR);const axial=axialInput(c,records),front=Boundary.review({...input,meshes}),prior=frontStatuses(front),mates=new Set(input.mates.map(m=>pair(m.host,m.shaft))),trees=new Map(),exactY=new Map(),rows=[],counts={sameRigidMotion:0,exactMatingPairs:0,strictFrontOnly:0,sharedFrontOnly:0,strictAxialOnly:0,sharedAxialOnly:0,closedAxialOnly:0,strictCoupled:0,sharedCoupled:0,unresolved:0};let nodeChecks=0;
 const group=r=>input.kinematics.groups[r.id]||'fixed',motion=r=>group(r)!=='fixed',movingAxial=r=>!same(axial.coeff.get(r.id),zero),tree=r=>{const k=r.modelId;if(!trees.has(k))trees.set(k,BVH.build(meshes.get(k)));return trees.get(k);},support=r=>{if(!exactY.has(r.id))exactY.set(r.id,Boundary.support(r,meshes.get(r.modelId)));return exactY.get(r.id);};
 const add=(x,y,status,details={})=>{counts[status]++;rows.push({ids:[x.id,y.id],status,...details});};
 function maxXTravel(r){if(group(r)==='fixed')return 0;const t=tree(r),k=input.kinematics,p=group(r)==='tie'?null:k.pivots[group(r)]?.map((x,i)=>x*20*(i===0?1:-1));if(group(r)!=='tie'&&!p)throw Error('Missing steering pivot');const speed=group(r)==='tie'?Math.abs(k.lever)*20:Math.max(...[t.min[0],t.max[0]].flatMap(x=>[t.min[1],t.max[1]].flatMap(y=>[t.min[2],t.max[2]].map(z=>{const q=transform(r,[x,y,z]);return Math.hypot(q[0]-p[0],q[2]-p[2]);}))));return speed*Math.max(-input.motion.minDegrees,input.motion.maxDegrees)*RAD;}
 for(let i=0;i<records.length;i++)for(let j=i+1;j<records.length;j++){
  const x=records[i],y=records[j],k=pair(x.id,y.id),cx=axial.coeff.get(x.id),cy=axial.coeff.get(y.id),diffA=!same(cx,cy),diffF=group(x)!==group(y);
  if((motion(x)&&movingAxial(x))||(motion(y)&&movingAxial(y)))throw Error('One record belongs to two unrelated moving scopes');
  if(!diffA&&!diffF){counts.sameRigidMotion++;continue;}if(mates.has(k)){counts.exactMatingPairs++;continue;}
  if(!diffA){const result=prior.get(k);if(!result)throw Error('Missing unchanged neutral steering classification');add(x,y,result==='strict'?'strictFrontOnly':result==='shared'?'sharedFrontOnly':'unresolved',{method:'exact existing front sweep, no relative axial translation'});continue;}
  const interval=relativeRange(cx,cy,axial.vertices),coupled=diffF;
  // Rear axial shifts preserve world X and Y; front yaw has a conservative
  // maximum X-displacement, so this plane covers simultaneous motion.
  if(coupled){const d=gap(BVH.boxSupport(x,tree(x),world[0]),BVH.boxSupport(y,tree(y),world[0]))-maxXTravel(x)-maxXTravel(y);if(d>EPS){add(x,y,'strictCoupled',{method:'whole simultaneous longitudinal separating plane',marginLdu:d});continue;}}
  else{let per=0;const result=pairSweep(x,y,tree(x),tree(y),interval[0],interval[1],()=>{if(per>=pairLimit||nodeChecks>=nodeLimit)return false;per++;nodeChecks++;return true;});if(result.ok){add(x,y,'strictAxialOnly',{method:'complete swept native triangle tree Cartesian product',relativeShiftLdu:interval,minMarginLdu:result.margin,nodeChecks:result.nodeChecks});continue;}if(axial.exactReplay){let extra=0;const q=closedSweep(x,y,tree(x),tree(y),exactRange(cx,cy,axial.vertices),()=>{if(extra>=pairLimit||nodeChecks>=nodeLimit)return false;extra++;nodeChecks++;return true;});if(q.ok){add(x,y,q.closedPlanes>0?'closedAxialOnly':'strictAxialOnly',{method:'complete exact closed support or strict separating source tree',relativeShiftLdu:interval,closedPlanes:q.closedPlanes,exactPlanes:q.exactPlanes,strictPlanes:q.strictPlanes,exactTriangleTests:q.exactTriangleTests,nodeChecks:q.nodeChecks});continue;}}}
  // Exact stored Y supporting half-spaces are invariant under BOTH
  // transformations. Zero width is classified separately, not clearance.
  const b=Boundary.pairBoundary(support(x),support(y));if(b.status==='strict-invariant-plane'){add(x,y,coupled?'strictCoupled':'strictAxialOnly',{method:'exact invariant vertical source plane',gap:Boundary.describe(b.gap)});continue;}if(b.status==='exact-shared-invariant-plane'){add(x,y,coupled?'sharedCoupled':'sharedAxialOnly',{method:'exact shared invariant Y plane',gap:Boundary.describe(b.gap)});continue;}
  add(x,y,'unresolved',{method:coupled?'no simultaneous longitudinal or invariant vertical plane':'no full conservative axial separation',relativeShiftLdu:interval});
 }
 const total=records.length*(records.length-1)/2;if(Object.values(counts).reduce((a,b)=>a+b,0)!==total||rows.length!==total-counts.sameRigidMotion-counts.exactMatingPairs)throw Error('Coupled source pair coverage mismatch');
 return {schema:'technic-coupled-axial-steering-source-research-v1',records:records.length,nominalMates:input.mates.length,totalPairs:total,polytopeVertices:axial.polytopeVertices,expandedVertices:axial.expandedVertices,existingFiniteAxialChecks:axial.sourcePoseChecks,exactReplay:axial.exactReplay,frontDegrees:[input.motion.minDegrees,input.motion.maxDegrees],nodeChecks,counts,rows,scope:'Continuous front steering plus affine rear shaft/case axial shifts over the retained eight-vertex polytope and independent conservative wheel float. Exact mates and same relative rigid motion excluded; unresolved is not collision; shared boundary is not positive clearance. No shaft/tooth rotation, load, solid noncontainment, physical or vehicle acceptance.',...flags};
}
module.exports=Object.freeze({coefficients,relativeRange,pairSweep,closedSweep,exactRange,axialInput,review,flags});
