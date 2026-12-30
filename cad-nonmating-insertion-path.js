/* Continuous translation separation for non-mating checked native source
 * triangle boundaries. This is a conservative geometry certificate only:
 * direct mating pairs, material, clutch, containment, tolerances, hand
 * approach, deformation, and physical fit are not certified. */
'use strict';
const B=require('./cad-bridge'),C=require('./connections'),R=require('./cad-native-raster');
const E=1e-7,TE=1e-10,flags={physicalFitCertified:false,sourceContinuousMotionAccepted:false,loadedMotionCertified:false,matingSurfaceClearanceCertified:false,solidContainmentCertified:false,releaseEligible:false},scope='Conservative continuous separating-axis interval and swept source-triangle bounding-box proof for non-mating boundaries along the exact replayed nominal straight insertion. Ambiguous/contact and budget-limited pairs are withheld, not asserted colliding.';
const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,s)=>a.map(x=>x*s),dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>Math.hypot(...a),bounds=v=>({min:[0,1,2].map(i=>Math.min(...v.map(x=>x[i]))),max:[0,1,2].map(i=>Math.max(...v.map(x=>x[i])))}),union=(a,b)=>({min:a.min.map((x,i)=>Math.min(x,b.min[i])),max:a.max.map((x,i)=>Math.max(x,b.max[i]))}),overlap=(a,b)=>[0,1,2].every(i=>a.max[i]>=b.min[i]-E&&b.max[i]>=a.min[i]-E),swept=(b,v)=>({min:b.min.map((x,i)=>Math.min(x,x-v[i])),max:b.max.map((x,i)=>Math.max(x,x-v[i]))}),interval=(verts,a)=>{const v=verts.map(x=>dot(x,a));return [Math.min(...v),Math.max(...v)];};
const triangleEdges=t=>[sub(t[1],t[0]),sub(t[2],t[1]),sub(t[0],t[2])];
/* For each fixed candidate separating direction, collision requires
 * overlapping projection intervals at the SAME t in [0,1]. Intersect
 * necessary time intervals. Empty intersection is a continuous proof;
 * a surviving interval is not a collision claim. Added coplanar axes
 * improve completeness but are not needed for a sound separation. */
function separated(a,b,velocity){
 if(!Array.isArray(a)||a.length!==3||!Array.isArray(b)||b.length!==3||!Array.isArray(velocity)||velocity.length!==3)throw Error('Invalid translated triangle query.');
 if(!overlap(swept(bounds(a),velocity),bounds(b)))return {separated:true,method:'swept-box'};
 const ae=triangleEdges(a),be=triangleEdges(b),an=cross(ae[0],ae[1]),bn=cross(be[0],be[1]),axes=[an,bn,...ae.flatMap(x=>be.map(y=>cross(x,y))),...ae.flatMap(x=>[cross(an,x),cross(bn,x)]),...be.flatMap(x=>[cross(an,x),cross(bn,x)])];
 let lo=0,hi=1,usable=0;
 for(const k of axes){const len=norm(k);if(len<1e-12||!Number.isFinite(len))continue;const ax=mul(k,1/len),[af,al]=interval(a,ax),[bf,bl]=interval(b,ax),speed=dot(velocity,ax),min=af-speed,max=al-speed;usable++;
  if(Math.abs(speed)<1e-12){if(max<bf-E||min>bl+E)return {separated:true,method:'projection-interval',usable};continue;}
  const x=(bf-E-max)/speed,y=(bl+E-min)/speed,first=Math.min(x,y),last=Math.max(x,y);lo=Math.max(lo,first);hi=Math.min(hi,last);if(lo>hi+TE)return {separated:true,method:'projection-time-interval',usable};
 }
 return {separated:false,method:'unresolved-continuous-boundary',interval:[Math.max(0,lo),Math.min(1,hi)],usable};
}
// A closed subinterval [start,end] of the original full translation.
// The original final vertices are shifted to the subinterval endpoint;
// subtracting the new travel recovers exactly the subinterval start.
function translationRange(v,start,end){
 if(!Array.isArray(v)||v.length!==3||v.some(x=>!Number.isFinite(x))||!Number.isFinite(start)||!Number.isFinite(end)||start<0||end>1||start>end)throw Error('Invalid source translation interval.');
 return {travel:start===0&&end===1?v:mul(v,end-start),endOffset:mul(v,end-1),translated:end!==1};
}
function volume(records){return records.reduce((b,x)=>b?union(b,x.box):x.box,null);}
function tree(rows){const box=volume(rows);if(rows.length<=12)return {box,rows};const k=[0,1,2].sort((a,b)=>(box.max[b]-box.min[b])-(box.max[a]-box.min[a]))[0];rows.sort((a,b)=>(a.box.min[k]+a.box.max[k])-(b.box.min[k]+b.box.max[k]));const mid=rows.length>>1;return {box,left:tree(rows.slice(0,mid)),right:tree(rows.slice(mid))};}
function query(t,b,visit){if(!overlap(t.box,b))return true;if(t.rows){for(const x of t.rows)if(overlap(x.box,b)&&visit(x)===false)return false;return true;}return query(t.left,b,visit)&&query(t.right,b,visit);}
function create(placements,meshes,{maxTriangleChecks=3000000,maxCacheParts=32,maxPairChecks=35000}={}){
 const validation=C.validateAssembly(placements);if(!validation.ok||!B.audit(placements).complete||!B.verifyRoundTrip(placements).unchanged)throw Error('Exact connected source-mapped immutable assembly required.');
 const records=B.exportModel(placements).records,by=new Map(records.map(r=>[r.id,r])),local=new Map(),boxes=new Map(),cache=new Map(),mates=new Map(),pairKey=(a,b)=>a<b?a+'|'+b:b+'|'+a;
 for(const m of validation.mates){const k=pairKey(m.shaft,m.host);if(!mates.has(k))mates.set(k,[]);mates.get(k).push(m.type);}
 function recordBounds(r){if(boxes.has(r.id))return boxes.get(r.id);let b=local.get(r.modelId);if(!b){const m=meshes.get(r.modelId);if(!m?.faces?.length||m.faces.length%12)throw Error('Missing pinned native source geometry.');const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];for(let j=0;j<m.faces.length;j+=12)for(let k=0;k<9;k+=3)for(let i=0;i<3;i++){const q=m.faces[j+k+i];min[i]=Math.min(min[i],q);max[i]=Math.max(max[i],q);}b={min,max};local.set(r.modelId,b);}
  const vs=[];for(const x of [b.min[0],b.max[0]])for(const y of [b.min[1],b.max[1]])for(const z of [b.min[2],b.max[2]]){const p=[x,y,z],q=r.position.map((v,a)=>v+p.reduce((s,n,l)=>s+n*r.matrix[a*3+l],0));vs.push([q[0]/20,-q[1]/20,-q[2]/20]);}const q=bounds(vs);boxes.set(r.id,q);return q;
 }
 function source(r){if(cache.has(r.id)){const q=cache.get(r.id);cache.delete(r.id);cache.set(r.id,q);return q;}const m=R.recordMesh(r,meshes.get(r.modelId),0),tri=[];for(let i=0;i<m.triangles.length;i+=3){const v=[m.vertices[m.triangles[i]],m.vertices[m.triangles[i+1]],m.vertices[m.triangles[i+2]]];tri.push({v,box:bounds(v)});}const q={tri,tree:tree(tri.slice())};cache.set(r.id,q);while(cache.size>maxCacheParts)cache.delete(cache.keys().next().value);return q;}
 let used=0,pairTests=0;
 function pairRange(a,b,full,start=0,end=1){
  if(!Array.isArray(full)||full.length!==3||full.some(x=>!Number.isFinite(x))||!Number.isFinite(start)||!Number.isFinite(end)||start<0||end>1||start>end)throw Error('Invalid source translation interval.');
  const x=by.get(a),y=by.get(b);if(!x||!y)throw Error('Operation references an unknown source record.');
  if(mates.has(pairKey(a,b)))return {status:'intentional-mating-pair-not-certified',types:mates.get(pairKey(a,b))};
  const motion=translationRange(full,start,end),v=motion.travel,offset=motion.endOffset,translated=motion.translated,shiftBox=b=>translated?{min:add(b.min,offset),max:add(b.max,offset)}:b;
  if(!overlap(swept(shiftBox(recordBounds(x)),v),recordBounds(y)))return {status:'separated-swept-part-bounds',triangleChecks:0};
  if(used>=maxTriangleChecks||pairTests>=maxPairChecks)return {status:'withheld-budget',triangleChecks:0};pairTests++;
  const p=source(x),q=source(y),before=used;let result=null;
  for(const t of p.tri){const s=swept(shiftBox(t.box),v);if(!overlap(s,q.tree.box))continue;const complete=query(q.tree,s,u=>{if(used>=maxTriangleChecks){result={status:'withheld-budget'};return false;}used++;const moving=translated?t.v.map(x=>add(x,offset)):t.v,z=separated(moving,u.v,v);if(!z.separated){result={status:'withheld-boundary-interval',interval:z.interval,movingTriangle:moving,fixedTriangle:u.v};return false;}return true;});if(!complete)break;}
  return {...(result??{status:'separated-swept-source-triangles'}),triangleChecks:used-before};
 }
 function pair(a,b,v){return pairRange(a,b,v);}
 function audit(steps,{progress=()=>{},limitOperations=Infinity,captureAllWithheld=false}={}){
  const rows=[],all=new Set(placements.map(p=>p.id)),counts={},samples=[],withheldPairs=[];let audited=0;
  function walk(list,expected,path=[]){const prefix=new Set();if(!Array.isArray(list)||!list.length)throw Error('Empty guide family.');
   for(const [i,s] of list.entries()){const ids=s.placementIds,key=path.concat(i+1).join('.');if(s.number!==i+1||s.physicalFitCertified!==false||!Array.isArray(ids)||!ids.length||new Set(ids).size!==ids.length||ids.some(id=>prefix.has(id)||!expected.has(id))||!Array.isArray(s.insertionDirection)||s.insertionDirection.length!==3||s.insertionDirection.filter(x=>Math.abs(x)===1).length!==1||s.insertionDirection.some(x=>![-1,0,1].includes(x))||!Number.isFinite(s.travelStuds)||s.travelStuds<0)throw Error('Exact nominal guide identity changed at '+key);
    if(s.internalSteps)walk(s.internalSteps,new Set(ids),path.concat(i+1));const r={key,scope:path.length?'subassembly':'vehicle',added:ids.length,prior:prefix.size,direction:s.insertionDirection,travelStuds:s.travelStuds,pairs:{},status:'not-audited',...flags};rows.push(r);
    if(audited++<limitOperations){const v=mul(s.insertionDirection,s.travelStuds);for(const a of ids)for(const b of prefix){const x=pair(a,b,v);r.pairs[x.status]=(r.pairs[x.status]??0)+1;counts[x.status]=(counts[x.status]??0)+1;if(x.status.startsWith('withheld-')){if(samples.length<50)samples.push({key,moving:a,fixed:b,...x});if(captureAllWithheld)withheldPairs.push({key,moving:a,fixed:b,direction:s.insertionDirection.slice(),travelStuds:s.travelStuds,status:x.status,interval:x.interval});}}
    r.status=Object.keys(r.pairs).some(k=>k.startsWith('withheld-'))?'nonmating-boundaries-withheld':prefix.size===0?'no-prior-parts':Object.keys(r.pairs).every(k=>k==='intentional-mating-pair-not-certified')?'no-nonmating-pairs':'nonmating-boundaries-separated';if(rows.length%80===0)progress('Continuous nonmating boundaries · '+rows.length+' operations, '+used+' triangle interval checks…');}
    for(const id of ids)prefix.add(id);
   }if(prefix.size!==expected.size)throw Error('Guide family changed membership.');
  }
  walk(steps,all);return {schema:'technic-native-nonmating-insertion-path-v1',scope,rows,counts,samples,trianglesChecked:used,closePartPairsTested:pairTests,operations:rows.length,audited:Math.min(audited,limitOperations),sourceGeometryUnchanged:true,...(captureAllWithheld?{withheldPairs}:{}),...flags};
 }
 return Object.freeze({pair,pairRange,audit,flags,scope});
}
module.exports=Object.freeze({separated,translationRange,create,flags,scope});
