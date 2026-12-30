/* Research-only continuous source-envelope test. A strictly positive
 * separating projection of the convex hull of every checked native vertex
 * is a closed-solid conservative envelope separation, not physical fit.
 * This refines only independently proven non-mating pair constraints. */
(function(root,f){const local=typeof module==='object'&&module.exports,api=f(local?require('./connections'):root.TechnicConnections,local?require('./cad-bridge'):root.TechnicCadBridge,local?require('./car-access-sha256'):root.TechnicAccessSHA256);if(local)module.exports=api;else root.TechnicSteeringSourceHullMotion=api;})(typeof globalThis!=='undefined'?globalThis:this,function(C,B,H){'use strict';
const EPS=0.0002, RAD=Math.PI/180;
const pair=(a,b)=>[a,b].sort().join('/');
const cross=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);
function hull(points){
 const a=[...new Map(points.map(p=>[p.join('/'),p])).values()].sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
 if(a.length<=2)return a;
 const lower=[],upper=[];
 for(const p of a){while(lower.length>1&&cross(lower.at(-2),lower.at(-1),p)<=0)lower.pop();lower.push(p);}
 for(const p of a.slice().reverse()){while(upper.length>1&&cross(upper.at(-2),upper.at(-1),p)<=0)upper.pop();upper.push(p);}
 return lower.slice(0,-1).concat(upper.slice(0,-1));
}
function shape(record,mesh,k){
 const f=mesh?.faces;if(!f?.length||f.length%12)throw Error('Missing complete pinned native source triangles');
 const vertices=[],triangles=[];for(let i=0;i<f.length;i+=12){const t=[];for(const j of [0,3,6]){
  const p=[f[i+j],f[i+j+1],f[i+j+2]],v=record.position.map((x,a)=>x+p.reduce((n,y,b)=>n+y*record.matrix[a*3+b],0));
  if(v.some(x=>!Number.isFinite(x)))throw Error('Nonfinite transformed source coordinate');vertices.push(v);t.push(v);
 }triangles.push(t);}
 const points=hull(vertices.map(p=>[p[0],p[2]])),y=vertices.reduce((a,p)=>[Math.min(a[0],p[1]),Math.max(a[1],p[1])],[Infinity,-Infinity]),group=k.groups[record.id]||'fixed';
 if(points.length<3)throw Error('Source hull degenerate');
 const pivot=group==='fixed'||group==='tie'?null:[k.pivots[group][0]*20,-k.pivots[group][2]*20];
 const speed=group==='fixed'?0:group==='tie'?Math.abs(k.lever)*20:Math.max(...points.map(p=>Math.hypot(p[0]-pivot[0],p[1]-pivot[1])));
 return {id:record.id,model:record.modelId,points,y,group,pivot,speed,triangles};
}
function transformed(s,k,angle){
 if(s.group==='fixed')return s.points;
 const cs=Math.cos(angle),sn=Math.sin(angle);
 if(s.group==='tie')return s.points.map(p=>[p[0]+(cs-1)*k.lever*20,p[1]+sn*k.lever*20]);
 const [x,z]=s.pivot; return s.points.map(p=>{const a=p[0]-x,b=p[1]-z;return [x+cs*a-sn*b,z+sn*a+cs*b];});
}
function projectionGap(a,b){
 let best=-Infinity;
 for(const i of [0,1]){const u=a.map(p=>p[i]),v=b.map(p=>p[i]);best=Math.max(best,Math.min(...v)-Math.max(...u),Math.min(...u)-Math.max(...v));}
 for(const h of [a,b])for(let i=0;i<h.length;i++){
  const p=h[i],q=h[(i+1)%h.length],dx=q[0]-p[0],dz=q[1]-p[1],l=Math.hypot(dx,dz);if(l<=1e-12)continue;
  const x=-dz/l,z=dx/l,project=t=>t.map(v=>v[0]*x+v[1]*z),u=project(a),v=project(b);
  best=Math.max(best,Math.min(...v)-Math.max(...u),Math.min(...u)-Math.max(...v));
 }
 return best;
}
// Pure yaw/translation preserves Y. Clip every source triangle to a pinned
// horizontal slab before projecting. A disjoint convex envelope on every
// slab proves separation of the complete stored surfaces, not running fit.
function clip(poly,y,low){
 const out=[],inside=p=>low?p[1]>=y:p[1]<=y;
 for(let i=0;i<poly.length;i++){
  const a=poly[i],b=poly[(i+1)%poly.length],u=inside(a),v=inside(b);
  if(u)out.push(a);
  if(u!==v){const t=(y-a[1])/(b[1]-a[1]);out.push([a[0]+(b[0]-a[0])*t,y,a[2]+(b[2]-a[2])*t]);}
 }
 return out;
}
function slabShape(s,lo,hi){
 const points=[];for(const t of s.triangles){if(t.every(p=>p[1]<lo)||t.every(p=>p[1]>hi))continue;for(const p of clip(clip(t,lo,true),hi,false))points.push([p[0],p[2]]);}
 if(!points.length)return null;const h=hull(points),speed=s.group==='fixed'?0:s.group==='tie'?s.speed:Math.max(...h.map(p=>Math.hypot(p[0]-s.pivot[0],p[1]-s.pivot[1])));
 return {...s,points:h,y:[lo,hi],speed};
}
function proveShapes(a,b,k,limit,{maxDepth=12,minDegrees=.003}={}){
 if(!Number.isFinite(limit)||limit<0||limit>12||a.id===b.id||a.group===b.group)throw Error('Invalid distinct relative source pair');
 const yGap=Math.max(b.y[0]-a.y[1],a.y[0]-b.y[1]);let count=0,least=Infinity;
 function interval(lo,hi,depth){
  count++;const mid=(lo+hi)*RAD/2,half=(hi-lo)*RAD/2;
  const g=projectionGap(transformed(a,k,mid),transformed(b,k,mid)),margin=g-(a.speed+b.speed)*half;
  if(margin>EPS){least=Math.min(least,margin);return {ok:true};}
  if(depth>=maxDepth||hi-lo<=minDegrees)return {ok:false,blocker:{degrees:[lo,hi],midGapLdu:g,conservativeMarginLdu:margin}};
  const p=interval(lo,(lo+hi)/2,depth+1);return p.ok?interval((lo+hi)/2,hi,depth+1):p;
 }
 let q;if(yGap>EPS){q={ok:true};least=yGap;count=1;}else q=interval(-limit,limit,0);
 return {pair:[a.id,b.id].sort(),parts:[a.model,b.model],rangeDegrees:[-limit,limit],eligible:q.ok,intervals:count,minimumCertifiedMarginLdu:q.ok?least:null,blocker:q.blocker??null,method:'complete source vertex convex support, continuous yaw displacement bound',physicalFitCertified:false,sourceMatedContactMotionAccepted:false};
}
function proveSlabs(a,b,k,limit,step=2){
 const lo=Math.max(a.y[0],b.y[0]),hi=Math.min(a.y[1],b.y[1]);if(hi<lo||!a.triangles||!b.triangles)return {eligible:false,reason:'Missing overlapping source slab geometry'};
 const count=Math.max(1,Math.ceil((hi-lo)/step));if(count>160)throw Error('Too many bounded source slabs');
 let intervals=0,margin=Infinity;const rows=[];
 for(let i=0;i<count;i++){
  const y0=lo+(hi-lo)*i/count,y1=lo+(hi-lo)*(i+1)/count,x=slabShape(a,y0,y1),y=slabShape(b,y0,y1);
  if(!x||!y)return {eligible:false,reason:'Source slab does not enclose both source intersections',blockedSlabLdu:[y0,y1]};
  const p=proveShapes(x,y,k,limit);intervals+=p.intervals;
  if(!p.eligible)return {...p,blockedSlabLdu:[y0,y1],slabsChecked:i+1,totalSlabs:count,method:'complete source triangle clipping, invariant Y slab envelopes, continuous yaw displacement bound'};
  margin=Math.min(margin,p.minimumCertifiedMarginLdu);rows.push({y:[y0,y1],margin:p.minimumCertifiedMarginLdu,intervals:p.intervals});
 }
 return {pair:[a.id,b.id].sort(),parts:[a.model,b.model],rangeDegrees:[-limit,limit],eligible:true,intervals,minimumCertifiedMarginLdu:margin,slabsChecked:count,totalSlabs:count,method:'complete source triangle clipping, invariant Y slab envelopes, continuous yaw displacement bound',physicalFitCertified:false,sourceMatedContactMotionAccepted:false,slabs:rows};
}
// Optional research-only stricter resolution of a withheld coarse source
// slab. Every finer slab independently encloses the full clipped source
// triangles. Exact strict positive displacement margins remain mandatory.
function proveFinerSlabs(a,b,k,limit,coarse){
 if(coarse.eligible)return coarse;
 const overlap=Math.min(a.y[1],b.y[1])-Math.max(a.y[0],b.y[0]);
 if(overlap<0||!Number.isFinite(overlap)||!a.triangles||!b.triangles)return coarse;
 const attempts=[];
 for(const step of [1,.5,.25]){
  if(Math.ceil(overlap/step)>160)continue;
  const p=proveSlabs(a,b,k,limit,step);attempts.push({stepLdu:step,eligible:p.eligible,slabsChecked:p.slabsChecked??0,blockedSlabLdu:p.blockedSlabLdu??null,blocker:p.blocker??null});
  if(p.eligible&&p.minimumCertifiedMarginLdu>EPS)return {...p,finerSourceSlabs:true,slabStepLdu:step,coarseSourceSlab:coarse,refinementAttempts:attempts};
 }
 return {...coarse,finerSourceSlabs:false,refinementAttempts:attempts};
}
function create(placements,k,meshes,{refineSlabs=false}={}){
 const val=C.validateAssembly(placements);if(!val.ok||!B.verifyRoundTrip(placements).unchanged)throw Error('Exact nominal native candidate required');
 const mates=new Set(val.mates.map(m=>pair(m.shaft,m.host))),records=new Map(B.exportModel(placements).records.map(r=>[r.id,r])),cache=new Map(),placementHash=H.hash(JSON.stringify(placements));
 const get=id=>{const r=records.get(id);if(!r)throw Error('Missing candidate source record');if(!cache.has(id))cache.set(id,shape(r,meshes.get(r.modelId),k));return cache.get(id);};
 function prove(ids,limit){if(!Array.isArray(ids)||ids.length!==2||mates.has(pair(...ids)))return {eligible:false,reason:'Relative exact mating pairs are not exempted as whole-part hulls.'};const a=get(ids[0]),b=get(ids[1]),whole=proveShapes(a,b,k,limit);if(whole.eligible)return {...whole,placementHash};const sliced=proveSlabs(a,b,k,limit),proof=refineSlabs&&!sliced.eligible?proveFinerSlabs(a,b,k,limit,sliced):sliced;return {...proof,initialWholeHull:whole,placementHash};}
 return {prove,placementHash};
}
return Object.freeze({hull,shape,projectionGap,proveShapes,slabShape,proveSlabs,proveFinerSlabs,create});
});
