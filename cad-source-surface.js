/* Browser-local finite source triangle intersection kernel. Same SAT axes as
 * the isolated source checker; this copy is cross-checked independently.
 * Never a closed-solid, continuous motion or manufactured-fit proof. */
(function(root,f){const p=f();if(typeof module==='object'&&module.exports)module.exports=p;else root.TechnicSourceSurface=p;})(typeof globalThis!=='undefined'?globalThis:this,function(){'use strict';
const E=1e-8,sub=(a,b)=>a.map((x,i)=>x-b[i]),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],
 cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],mul=(a,s)=>a.map(x=>x*s),add=(a,b)=>a.map((x,i)=>x+b[i]),
 clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),sq=a=>dot(a,a);
function triangle(v){
 const edges=v.map((a,i)=>sub(v[(i+1)%3],a)),normal=cross(edges[0],edges[1]),min=[0,1,2].map(i=>Math.min(...v.map(p=>p[i]))),max=[0,1,2].map(i=>Math.max(...v.map(p=>p[i])));
 return {v,edges,normal,min,max,valid:sq(normal)>E*E};
}
function separate(a,b,axis){
 const s=sq(axis);if(s<E*E)return false;
 const av=a.v.map(v=>dot(v,axis)),bv=b.v.map(v=>dot(v,axis)),epsilon=E*Math.sqrt(s);
 return Math.max(...av)<Math.min(...bv)-epsilon||Math.max(...bv)<Math.min(...av)-epsilon;
}
function intersects(a,b){
 if(!a.valid||!b.valid)return false;
 if(a.min.some((x,i)=>x>b.max[i]+E||b.min[i]>a.max[i]+E))return false;
 if(separate(a,b,a.normal)||separate(a,b,b.normal))return false;
 for(const u of a.edges)for(const v of b.edges)if(separate(a,b,cross(u,v)))return false;
 // The edge-cross-edge axes alone miss some disjoint coplanar triangles.
 for(const u of a.edges)if(separate(a,b,cross(a.normal,u)))return false;
 for(const v of b.edges)if(separate(a,b,cross(b.normal,v)))return false;
 return true;
}
function pointSegmentSq(p,a,b){const d=sub(b,a),q=sq(d);return sq(sub(p,add(a,mul(d,q>0?clamp(dot(sub(p,a),d)/q,0,1):0))));}
function pointTriangleSq(p,t){
 const [a,b,c]=t.v,n=t.normal,den=sq(n);if(den<E*E)return Infinity;
 const delta=sub(p,a),h=dot(delta,n),proj=sub(p,mul(n,h/den));
 if(t.edges.every((e,i)=>dot(cross(e,sub(proj,t.v[i])),n)>=-E*Math.sqrt(den)))return h*h/den;
 return Math.min(pointSegmentSq(p,a,b),pointSegmentSq(p,b,c),pointSegmentSq(p,c,a));
}
const boxDistanceSq=(a,b)=>a.min.reduce((n,x,i)=>n+Math.max(0,x-b.max[i],b.min[i]-a.max[i])**2,0);
function index(vs,step=5){
 const triangles=vs.map(triangle).filter(t=>t.valid),bins=new Map();
 const cells=(min,max,gap,fn)=>{
  const lo=min.map(n=>Math.floor((n-gap)/step)),hi=max.map(n=>Math.floor((n+gap)/step));
  for(let x=lo[0];x<=hi[0];x++)for(let y=lo[1];y<=hi[1];y++)for(let z=lo[2];z<=hi[2];z++)fn(x+','+y+','+z);
 };
 triangles.forEach((t,i)=>cells(t.min,t.max,0,k=>{if(!bins.has(k))bins.set(k,[]);bins.get(k).push(i);}));
 return {triangles,query(t,gap){const ids=new Set();cells(t.min,t.max,gap,k=>{for(const id of bins.get(k)||[])ids.add(id);});return [...ids].map(i=>triangles[i]);}};
}
function examine(fixed,moving,{gap=1,stopAfterFirstIntersection=false}={}){
 let intersectingPairs=0,nearSq=gap*gap+E,nearWitness=null,testedPairs=0;
 for(const v of moving){
  const b=triangle(v);if(!b.valid)continue;
  for(const a of fixed.query(b,gap)){
   const bbox=boxDistanceSq(a,b);if(bbox>gap*gap+E)continue;
   testedPairs++;
   if(bbox<=E&&intersects(a,b)){intersectingPairs++;if(stopAfterFirstIntersection)return {intersectingPairs,nearWitnessLdu:0,testedPairs};continue;}
   if(intersectingPairs||bbox>nearSq)continue;
   // A vertex-to-triangle distance is a real surface-distance upper bound.
   // No witness means unestablished proximity; it does not prove separation.
   for(const [u,t] of [[b,a],[a,b]])for(const p of u.v){
     const d=pointTriangleSq(p,t);if(d<nearSq){nearSq=d;nearWitness=d;}
   }
  }
 }
 return {intersectingPairs,nearWitnessLdu:intersectingPairs?0:nearWitness===null?null:Math.sqrt(nearWitness),testedPairs};
}
return Object.freeze({triangle,intersects,pointTriangleSq,index,examine});

});