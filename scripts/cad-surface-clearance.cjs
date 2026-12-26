// Source triangle-to-triangle distance and indexed clearance query.
// A numerical surface test; no closed-solid containment or physical part fit.
const M=require('./cad-bevel-mesh.cjs'),assert=require('node:assert/strict');
const E=1e-12,sub=(a,b)=>a.map((v,i)=>v-b[i]),add=(a,b)=>a.map((v,i)=>v+b[i]),scale=(a,s)=>a.map(v=>v*s),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),sq=a=>dot(a,a),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
function segmentSq(p1,q1,p2,q2){
 const d1=sub(q1,p1),d2=sub(q2,p2),r=sub(p1,p2),a=sq(d1),e=sq(d2),f=dot(d2,r);let s=0,t=0;
 if(a<=E&&e<=E)return sq(r);
 if(a<=E)t=clamp(f/e);
 else {const c=dot(d1,r);if(e<=E)s=clamp(-c/a);else{
   const b=dot(d1,d2),n=cross(d1,d2),den=sq(n);if(den>E*E*a*e)s=clamp(dot(cross(d2,r),n)/den);
   t=(b*s+f)/e;if(t<0){t=0;s=clamp(-c/a);}else if(t>1){t=1;s=clamp((b-c)/a);}
 }}
 let result=sq(sub(add(p1,scale(d1,s)),add(p2,scale(d2,t))));
 // Endpoint projections also cover exactly parallel/degenerate edges and
 // avoid depending on an unstable denominator near parallelism.
 const point=(p,a,b)=>{const d=sub(b,a),l=sq(d);return sq(sub(p,add(a,scale(d,l>E?clamp(dot(sub(p,a),d)/l):0))));};
 result=Math.min(result,point(p1,p2,q2),point(q1,p2,q2),point(p2,p1,q1),point(q2,p1,q1));
 return Math.max(0,result);
}
function triangleSq(a,b){
 assert(a.valid&&b.valid,'Nondegenerate source triangles required');
 if(M.intersects(a,b))return 0;
 let min=Infinity;
 for(const [u,v] of [[a,b],[b,a]])for(const p of u.v)min=Math.min(min,M.pointTriangleSq(p,v));
 for(let i=0;i<3;i++)for(let j=0;j<3;j++)min=Math.min(min,segmentSq(a.v[i],a.v[(i+1)%3],b.v[j],b.v[(j+1)%3]));
 assert(Number.isFinite(min)&&min>=0);return min;
}
function boxDistanceSq(a,b){return a.min.reduce((s,v,i)=>s+Math.max(0,v-b.max[i],b.min[i]-a.max[i])**2,0);}
const distanceBelow=(fixed,moving,{thresholdLdu,guardLdu=.001,includeTriangles=false}={})=>{
 assert(Number.isFinite(thresholdLdu)&&thresholdLdu>=0&&Number.isFinite(guardLdu)&&guardLdu>=0);
 const gap=thresholdLdu+guardLdu,gapSq=gap*gap+E;let candidates=0,tested=0,degenerate=0;
 for(const [i,v] of moving.entries()){const b=M.triangle(v);if(!b.valid){degenerate++;continue;}
   for(const a of fixed.query(b,gap)){if(boxDistanceSq(a,b)>gapSq)continue;candidates++;const d=triangleSq(a,b);tested++;if(d<=gapSq)return {clear:false,witnessLdu:Math.sqrt(d),movingTriangle:i,candidates,tested,degenerate,thresholdLdu,guardLdu,surfaceOnly:true,...(includeTriangles?{fixedTriangle:a.v,movingTriangleVertices:b.v,triangleIntersection:M.intersects(a,b)}:{})};}}
 return {clear:true,witnessLdu:null,candidates,tested,degenerate,thresholdLdu,guardLdu,surfaceOnly:true};
};
module.exports={segmentSq,triangleSq,boxDistanceSq,distanceBelow};
