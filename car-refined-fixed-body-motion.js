/* Refine inconclusive coordinate-axis source bounds using conservative
 * analytic separating projections on additional fixed directions. This
 * certifies no overlap between these swept source convex enclosures in
 * a proved subinterval, not a complete physical or moving-contact model. */
(function(root,f){const local=typeof module==='object'&&module.exports,api=f(...(local?['cad-bridge','car-cross-group-source-envelopes','car-incremental-fixed-body-motion'].map(n=>require('./'+n)):[root.TechnicCadBridge,root.TechnicCrossGroupSourceEnvelopes,root.TechnicIncrementalMotionClearance]));if(local)module.exports=api;else root.TechnicRefinedBodyMotionClearance=api;})(typeof globalThis!=='undefined'?globalThis:this,function(B,X,G){'use strict';
const schema='technic-refined-fixed-body-source-motion-v1',EPS=1e-5,rad=Math.PI/180,flags={...G.flags},scope='Analytic convex-enclosure separating projections for fixed native-source geometry and specified front steering yaw or rear equal-rate rotor source geometry on each continuous interval. Inconclusive convex enclosures are not collisions. Source mated contacts, front wheel rolling spin, actual tolerances, simultaneous loaded motion and complete mechanism remain uncertified.';
const ensure=(x,m)=>{if(!x)throw Error('Refined body motion clearance withheld: '+m);},finite3=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),unit=a=>{const n=Math.hypot(...a);return n>1e-10?a.map(x=>x/n):null;},center=b=>b.min.map((x,i)=>(x+b.max[i])/2),axisKey=a=>a.map(x=>x===0?0:x).join(','),gap=(a,b)=>Math.max(b[0]-a[1],a[0]-b[1]);
function canonical(a){const u=unit(a);if(!u)return null;const i=u.findIndex(x=>Math.abs(x)>1e-10);return u.map(x=>u[i]<0?-x:x);}
const dirs=[];{
 const used=new Set();for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++)for(let c=-2;c<=2;c++){
 const v=canonical([a,b,c]);if(!v||v.filter(x=>Math.abs(x)>1e-8).length<2)continue;const key=axisKey(v);if(used.has(key))continue;used.add(key);dirs.push(v);}
 dirs.sort((a,b)=>a.filter(x=>Math.abs(x)>1e-8).length-b.filter(x=>Math.abs(x)>1e-8).length||Math.max(...b.map(Math.abs))-Math.max(...a.map(Math.abs))||axisKey(a).localeCompare(axisKey(b)));
}
function stationaryProjection(vertices,u){ensure(vertices.length&&finite3(u),'complete fixed vertices and axis required');let lo=Infinity,hi=-Infinity;for(const p of vertices){const v=dot(p,u);lo=Math.min(lo,v);hi=Math.max(hi,v);}ensure(Number.isFinite(lo)&&Number.isFinite(hi),'nonfinite fixed projection');return [lo-EPS,hi+EPS];}
function sweptProjection(vertices,kind,pivot,lever,range,u){
 ensure(vertices.length&&finite3(u)&&Math.abs(Math.hypot(...u)-1)<1e-8&&(['left','right','rear'].includes(kind)?finite3(pivot):kind==='tie'&&[-1,1].includes(lever))&&Array.isArray(range)&&range.length===2&&range.every(Number.isFinite)&&range[0]<=range[1]&&range[1]-range[0]<=360,'invalid motion projection');
 const [lo,hi]=range.map(x=>x*rad),[ux,uy,uz]=u;let min=Infinity,max=-Infinity;
 for(const p of vertices){const [x,y,z]=p;let a,b,o;
  if(kind==='tie'){a=ux*lever*20;b=uz*lever*20;o=dot(p,u)-a;}
  else if(kind==='rear'){const d=x-pivot[0],e=y-pivot[1];a=ux*d+uy*e;b=-ux*e+uy*d;o=ux*pivot[0]+uy*pivot[1]+uz*z;}
  else{const d=x-pivot[0],e=z-pivot[2];a=ux*d+uz*e;b=-ux*e+uz*d;o=ux*pivot[0]+uy*y+uz*pivot[2];}
  const r=X.trigRange(a,b,lo,hi);min=Math.min(min,o+r[0]);max=Math.max(max,o+r[1]);}
 ensure(Number.isFinite(min)&&Number.isFinite(max),'nonfinite swept projection');return [min-EPS,max+EPS];
}
function unique(v){const m=new Map();for(const p of v)m.set(p.join(','),p);return [...m.values()];}
function movingData(id,meshes){
 return [...id.front.map(r=>({record:r,kind:id.k.groups[r.id],pivot:id.k.groups[r.id]==='tie'?null:id.k.pivots[id.k.groups[r.id]].map((v,d)=>v*(d===0?20:-20)),lever:id.k.lever})),...id.rear.map(r=>({record:r,kind:'rear',pivot:[...id.pivot,0],lever:0}))].map(m=>({...m,vertices:unique(X.worldVertices(m.record,meshes.get(m.record.modelId))),cache:new Map()}));
}
function provePair(fixed,moving,interval,{maxDepth=3,maxAxes=dirs.length+1}={},stats={}) {
 ensure(Number.isInteger(maxDepth)&&maxDepth>=0&&maxDepth<=5&&Number.isInteger(maxAxes)&&maxAxes>=0&&maxAxes<=dirs.length+1,'invalid refinement budget');
 const found=[],unresolved=[],baseRange=interval.range;
 const count=k=>stats[k]=(stats[k]??0)+1;
 function fixedProj(u){const key=axisKey(u);let r=fixed.cache.get(key);if(!r){r=stationaryProjection(fixed.vertices,u);fixed.cache.set(key,r);}return r;}
 function movingProj(u,range){const key=range.join(',')+'|'+axisKey(u);let r=moving.cache.get(key);if(!r){r=sweptProjection(moving.vertices,moving.kind,moving.pivot,moving.lever,range,u);if(moving.cache.size<150000)moving.cache.set(key,r);}return r;}
 function visit(range,box,depth){
  count('subintervals');const cart=G.margin(fixed.box,box);if(cart>0){found.push({range,method:'coordinate-axis',marginLdu:cart});count('coordinateSeparated');return;}
  const aim=canonical(center(box).map((x,i)=>x-center(fixed.box)[i])),axes=[...(aim?[aim]:[]),...dirs],used=new Set();let attempts=0;
  for(const u of axes){const k=axisKey(u);if(used.has(k))continue;used.add(k);if(attempts++>=maxAxes)break;const m=gap(fixedProj(u),movingProj(u,range));count('projectionTests');if(m>0){found.push({range,method:'analytic-projection',axis:u,marginLdu:m});count('projectionSeparated');return;}}
  if(depth>=maxDepth){unresolved.push({range});count('unresolvedLeaves');return;}
  const mid=(range[0]+range[1])/2;for(const next of [[range[0],mid],[mid,range[1]]])visit(next,G.sweptBox(moving.vertices,moving.kind,moving.pivot,moving.lever,next),depth+1);
 }
 visit(baseRange,interval.box,0);
 const spans=found.concat(unresolved).map(x=>x.range).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);ensure(spans.length&&spans[0][0]===baseRange[0]&&spans.at(-1)[1]===baseRange[1]&&spans.every((q,i)=>q[0]<=q[1]&&(!i||spans[i-1][1]===q[0])),'continuous interval partition changed');
 return {range:baseRange,strictlySeparated:!unresolved.length,found,unresolved};
}
function refine(fixedRecords,identity,meshes,{maxDepth=3,maxAxes=dirs.length+1,skipExistingPairs=new Set()}={}){
 const sweep=G.sweep(identity,meshes),before=G.screen(fixedRecords,sweep,meshes),swept=new Map(sweep.map(x=>[x.id,x])),moving=new Map(movingData(identity,meshes).map(x=>[x.record.id,x])),records=new Map(fixedRecords.map(x=>[x.id,x])),stats={baseUnresolvedIntervals:0,baseUnresolvedPairs:0,subintervals:0,projectionTests:0,coordinateSeparated:0,projectionSeparated:0,unresolvedLeaves:0,withheldExistingMatedPairs:0},rows=[];
 for(const prior of before.rows.filter(r=>!r.separated)){
   const record=records.get(prior.id),vertices=unique(X.worldVertices(record,meshes.get(record.modelId))),fixed={record,vertices,box:G.bounds(vertices),cache:new Map()},pairs=[];
   for(const u of prior.unresolved){const m=moving.get(u.movingId),s=swept.get(u.movingId);ensure(m&&s,'missing exact moving record');const ranges=s.intervals.filter(i=>G.margin(fixed.box,i.box)<=0);ensure(ranges.length===u.unresolvedIntervals,'coarse interval identity changed');
    ++stats.baseUnresolvedPairs;stats.baseUnresolvedIntervals+=ranges.length;if(skipExistingPairs.has(prior.id+'|'+u.movingId)){++stats.withheldExistingMatedPairs;pairs.push({movingId:m.record.id,group:m.kind,strictlySeparated:false,withheldExistingMate:true,ranges:ranges.map(x=>x.range)});continue;}const proofs=ranges.map(i=>provePair(fixed,m,i,{maxDepth,maxAxes},stats));pairs.push({movingId:m.record.id,group:m.kind,strictlySeparated:proofs.every(p=>p.strictlySeparated),proofs});}
   rows.push({id:prior.id,modelId:prior.modelId,strictlySeparated:pairs.every(p=>p.strictlySeparated),pairs});
 }
 const recovered=rows.filter(r=>r.strictlySeparated).length;return {schema,coarseFixedRecords:before.fixedRecords,coarseSeparated:before.strictlySeparated,coarseUnresolved:before.unresolved,recovered,strictlySeparated:before.strictlySeparated+recovered,unresolved:before.unresolved-recovered,stats,rows,scope,...flags};
}
function guardAdditions(parent,motion,proof,candidate,meshes,options={}){
 const original=G.guardAdditions(parent,motion,proof,candidate,meshes),x=X.identity(parent,motion),added=B.exportModel(candidate.placements.slice(parent.placements.length)).records;
 if(original.eligible)return {...original,schema,coarseOnly:true,scope};
 const refined=refine(added,x,meshes,{maxDepth:options.maxDepth,maxAxes:options.maxAxes});return {...original,schema,eligible:refined.unresolved===0,coarseOnly:false,refined,scope,...flags};
}
return Object.freeze({schema,scope,flags,dirs,stationaryProjection,sweptProjection,provePair,refine,guardAdditions});
});