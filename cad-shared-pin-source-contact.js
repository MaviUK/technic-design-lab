/* Research-only exact shared-pin seating-plane surface contact proof.
 * Positive source triangle intersections are NOT automatically collisions
 * or automatically acceptable contacts. Keep every unresolved pair. */
'use strict';
const A=require('node:assert/strict'),C=require('./connections'),B=require('./cad-bridge'),S=require('./cad-source-surface');
const E=1e-5,finite=x=>Number.isFinite(x),axisIndex=a=>a.findIndex(x=>Math.abs(x)===1),near=(a,b)=>Math.abs(a-b)<=E,same=(a,b)=>a.every((x,i)=>near(x,b[i]));
const F=[1,-1,-1],native=p=>p.map((n,k)=>n*20*F[k]),point=(r,v)=>r.position.map((x,i)=>x+v.reduce((a,k,j)=>a+r.matrix[i*3+j]*k,0));
const flags=Object.freeze({physicalFitCertified:false,closedSolidOverlapCertified:false,structuralStrengthCertified:false,ordinarySourceGateRelaxed:false,releaseEligible:false});
function seatPlanes(a,b,by,v){
 const ma=v.mates.filter(m=>m.host===a.id&&m.type==='pin-joint'),mb=v.mates.filter(m=>m.host===b.id&&m.type==='pin-joint'),aa=C.place(a),bb=C.place(b),out=[];
 for(const q of ma){const r=mb.find(m=>m.shaft===q.shaft&&m.friction===q.friction),pin=by.get(q.shaft);if(!r||pin?.part!=='2780'||!q.friction)continue;
  if(v.mates.filter(m=>m.type==='pin-joint'&&m.shaft===q.shaft).length!==2)continue;
  const x=aa.ports.find(p=>p.index===q.port),y=bb.ports.find(p=>p.index===r.port),j=axisIndex(x?.axis??[]);
  if(j<0||axisIndex(y?.axis??[])!==j||axisIndex(pin.axis)!==j||x.type!=='round'||y.type!=='round'||x.depth!==1||y.depth!==1||!near(Math.abs(x.center[j]-y.center[j]),1)||x.center.some((n,k)=>k!==j&&!near(n,y.center[k])))continue;
  const c=x.center.map((n,k)=>(n+y.center[k])/2);if(!same(c,C.place(pin).rod.center))continue;const at=native(x.center),bt=native(y.center),p=native(c);out.push({shaft:pin.id,axis:j,point:p,sideA:Math.sign(at[j]-p[j]),sideB:Math.sign(bt[j]-p[j]),nativeSeats:[at,bt],originalPortA:q.port,originalPortB:r.port});
 }
 return out;
}
function confined(a,b,p){
 const j=p.axis,v=p.point[j],inside=(t,side)=>t.v.every(x=>side*(x[j]-v)>=-E)&&t.v.some(x=>near(x[j],v));
 if(!inside(a,p.sideA)||!inside(b,p.sideB))return false;
 // A source seam is local to the two known occupied round seats. Require
 // the intersection AABB to stay within one nominal stud seat footprint.
 for(let k=0;k<3;k++)if(k!==j){const low=Math.max(a.min[k],b.min[k]),high=Math.min(a.max[k],b.max[k]);if(low<p.point[k]-10-E||high>p.point[k]+10+E||high<low-E)return false;}
 return true;
}
function mesh(r,assets){const f=assets.get(r.modelId)?.faces;A(f?.length&&f.length%12===0);const out=[];for(let i=0;i<f.length;i+=12)out.push([0,3,6].map(j=>point(r,[f[i+j],f[i+j+1],f[i+j+2]])));return out;}
function classifyTriangles(a,b,planes){
 const idx=S.index(a),counts=planes.map(p=>({shaft:p.shaft,intersections:0}));let observed=0,unresolved=0;const examples=[];
 for(const vs of b){const t=S.triangle(vs);for(const q of idx.query(t,0))if(S.intersects(q,t)){observed++;const k=planes.findIndex(p=>confined(q,t,p));if(k>=0)counts[k].intersections++;else{unresolved++;if(examples.length<2)examples.push({a:q.v,b:t.v});}}}
 return {observed,unresolved,counts,examples,planeConfined:observed>0&&unresolved===0};
}
function create(assets){
 const cache=new Map();
 function review(screen,placements){
  const v=C.validateAssembly(placements);A(v.ok&&B.audit(placements).complete);const by=new Map(placements.map(x=>[x.id,x])),records=new Map(B.exportModel(placements).records.map(x=>[x.id,x])),pairs=[];
  for(const hit of screen.nonMatingPositiveSurfaceIntersections){
   const [idA,idB]=hit.pair.split('/'),a=by.get(idA),b=by.get(idB),ra=records.get(idA),rb=records.get(idB);A(a&&b&&ra&&rb);
   const planes=seatPlanes(a,b,by,v),key=JSON.stringify([ra,rb,planes]);let geometry=cache.get(key);
   if(!geometry){geometry=planes.length?classifyTriangles(mesh(ra,assets),mesh(rb,assets),planes):{observed:null,unresolved:null,counts:[],examples:[],planeConfined:false};cache.set(key,geometry);}
   const status=planes.length&&geometry.planeConfined?'exact-shared-pin-plane-contact':'unresolved-positive-source-intersection';
   pairs.push({pair:hit.pair,sourceParts:hit.sourceParts,planes,geometry,status});
  }
  return {rawEligible:screen.eligible,rawPositivePairs:screen.nonMatingPositiveSurfaceIntersections.length,pairs,unresolved:pairs.filter(p=>p.status!=='exact-shared-pin-plane-contact').length,researchEligible:pairs.every(p=>p.status==='exact-shared-pin-plane-contact'),scope:'Source triangle contact classification only, at an explicit shared 2780 pin seat; no closed-solid, mould fit, structural or physical certification.',...flags};
 }
 return {review};
}
module.exports={seatPlanes,confined,classifyTriangles,create,flags};
