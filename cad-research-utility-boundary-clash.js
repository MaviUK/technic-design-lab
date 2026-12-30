/* Research only: exact original-frame/known carrier pair contact classification.
 * This is not a general collision exemption or closed-solid/physical certification. */
'use strict';
const C=require('./connections'),B=require('./cad-bridge'),S=require('./cad-source-surface'),Clash=require('./cad-frame-replacement-clash');
const E=1e-6,sub=(a,b)=>a.map((x,i)=>x-b[i]),dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0),norm=a=>Math.sqrt(dot(a,a)),cad=p=>[20*p[0],-20*p[1],-20*p[2]],round=p=>p.map(x=>Math.round(x*1e4)/1e4||0),key=JSON.stringify;
const cases=[{"sourceOK":false,"frameId":"upper-bonnet-support-0--1","part":"32271","position":[7,7,-8],"axis":[0,1,0],"along":[0,0,1]},{"sourceOK":false,"frameId":"upper-bonnet-support-0-1","part":"32271","position":[7,7,8],"axis":[0,-1,0],"along":[0,0,-1]},{"sourceOK":true,"frameId":"upper-bonnet-support-0--1","part":"32524","position":[7,7,-7],"axis":[0,1,0],"along":[0,0,1]},{"sourceOK":true,"frameId":"upper-bonnet-support-0-1","part":"32524","position":[7,7,1],"axis":[0,1,0],"along":[0,0,1]},{"sourceOK":false,"frameId":"upper-bonnet-support-0--1","part":"32524","position":[7,7,-8],"axis":[0,1,0],"along":[0,0,1]},{"sourceOK":false,"frameId":"upper-bonnet-support-0-1","part":"32524","position":[7,7,2],"axis":[0,1,0],"along":[0,0,1]},{"sourceOK":true,"frameId":"upper-bonnet-support-0--1","part":"32526","position":[7,7,-3],"axis":[0,1,0],"along":[1,0,0]},{"sourceOK":true,"frameId":"upper-bonnet-support-0-1","part":"32526","position":[7,7,3],"axis":[0,-1,0],"along":[1,0,0]},{"sourceOK":true,"frameId":"upper-bonnet-support-0--1","part":"32526","position":[7,7,-2],"axis":[0,1,0],"along":[1,0,0]},{"sourceOK":true,"frameId":"upper-bonnet-support-0-1","part":"32526","position":[7,7,2],"axis":[0,-1,0],"along":[1,0,0]},{"sourceOK":true,"frameId":"upper-bonnet-support-0-1","part":"32526","position":[7,7,6],"axis":[0,1,0],"along":[1,0,0]},{"sourceOK":true,"frameId":"upper-bonnet-support-0--1","part":"32526","position":[7,7,-6],"axis":[0,-1,0],"along":[1,0,0]},{"sourceOK":true,"frameId":"upper-bonnet-support-0-1","part":"32526","position":[7,7,7],"axis":[0,1,0],"along":[1,0,0]},{"sourceOK":true,"frameId":"upper-bonnet-support-0--1","part":"32526","position":[7,7,-7],"axis":[0,-1,0],"along":[1,0,0]},{"sourceOK":true,"frameId":"upper-bonnet-support-0--1","part":"32316","position":[7,7,-6],"axis":[0,1,0],"along":[0,0,1]},{"sourceOK":true,"frameId":"upper-bonnet-support-0-1","part":"32316","position":[7,7,2],"axis":[0,1,0],"along":[0,0,1]}];
function boxes(p){const x=C.place(p);if(x.rod||!x.cells.length||x.cells.some(c=>c.obb||c.radial||c.rimRecess))return null;return x.cells.map(c=>{const a=cad(c.box.min),b=cad(c.box.max);return {min:a.map((x,i)=>Math.min(x,b[i])),max:a.map((x,i)=>Math.max(x,b[i]))};});}
function source(p,mesh){const r=B.exportModel([p]).records[0],f=mesh.get(r.modelId)?.faces;if(!f?.length||f.length%12)throw Error('Missing exact source triangles');const ts=[];for(let i=0;i<f.length;i+=12)ts.push([0,3,6].map(j=>r.position.map((v,a)=>v+[0,1,2].reduce((n,k)=>n+r.matrix[a*3+k]*f[i+j+k],0))));return ts;}
function clipProof(ts,cc){
 const planes=[0,1,2].map(i=>[...new Set(cc.flatMap(b=>[b.min[i],b.max[i]]).map(x=>Math.round(x*1e7)/1e7))].sort((a,b)=>a-b));
 const tol=1e-6,inside=(p,c)=>p.every((v,i)=>v>=c.min[i]-tol&&v<=c.max[i]+tol);
 const unique=v=>v.filter((p,i)=>!i||norm(sub(p,v[i-1]))>tol).filter((p,i,a)=>i!==a.length-1||norm(sub(p,a[0]))>tol);
 function partition(poly,axis,v){
   const low=[],high=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],x=a[axis]-v,y=b[axis]-v;
     if(x<=tol)low.push(a);if(x>=-tol)high.push(a);
     if(x<-tol&&y>tol||x>tol&&y<-tol){const f=x/(x-y),q=a.map((n,k)=>n+(b[k]-n)*f);q[axis]=v;low.push(q);high.push(q);}
   }return [unique(low),unique(high)].filter(p=>p.length>=3);
 }
 let pieces=0,uncovered=0,triangles=0,degenerate=0,maxFragments=0,examples=[];
 for(const t of ts){if(!S.triangle(t).valid){degenerate++;continue;}triangles++;let ps=[t];
   for(let i=0;i<3;i++)for(const v of planes[i]){const next=[];for(const p of ps){const q=p.map(x=>x[i]-v);if(Math.min(...q)<-tol&&Math.max(...q)>tol)next.push(...partition(p,i,v));else next.push(p);}if(!next.length)throw Error('Source polygon lost during partition');ps=next;}
   maxFragments=Math.max(maxFragments,ps.length);for(const p of ps){pieces++;if(!cc.some(c=>p.every(v=>inside(v,c)))){uncovered++;if(examples.length<6)examples.push(p.map(round));}}
 }
 return {triangles,degenerate,pieces,uncovered,examples,maxFragments,complete:uncovered===0,scope:'Full source triangle partition by nominal AABB cell planes; epsilon 1e-6 LDU.'};
}
function boxInteriorIntersection(a,b){return a.min.every((x,i)=>Math.min(a.max[i],b.max[i])-Math.max(x,b.min[i])>1e-6);}
function positiveSharedBoxes(a,b){return a.reduce((n,c)=>n+b.filter(d=>boxInteriorIntersection(c,d)).length,0);}


/* Independent alternative: subtract each convex box from the remaining
 * triangle polygons one half-space at a time. No use of the grid partition.
 * Any positive remaining polygon is rejected, even if triangle samples fit. */
function subtractCoverage(ts,cc){
 function clean(p){return p.filter((v,i)=>!i||norm(sub(v,p[i-1]))>E).filter((v,i,a)=>i!==a.length-1||norm(sub(v,a[0]))>E);}
 function surfaceArea(p){let a=0;for(let j=1;j+1<p.length;j++){const u=sub(p[j],p[0]),v=sub(p[j+1],p[0]),c=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];a+=norm(c)/2;}return a;}
 function split(p,i,h,sign){const inside=[],outside=[];for(let j=0;j<p.length;j++){const a=p[j],b=p[(j+1)%p.length],x=sign*(a[i]-h),y=sign*(b[i]-h);if(x<=E)inside.push(a);if(x>=-E)outside.push(a);if(x<-E&&y>E||x>E&&y<-E){const q=a.map((v,k)=>v+(b[k]-v)*x/(x-y));q[i]=h;inside.push(q);outside.push(q);}}return [clean(inside),clean(outside)];}
 function subtract(poly,box){let inside=poly,out=[];for(let i=0;i<3;i++)for(const [h,sign] of [[box.min[i],-1],[box.max[i],1]]){if(inside.length<3)break;const ds=inside.map(p=>sign*(p[i]-h));if(ds.every(x=>x<=E))continue;if(ds.every(x=>x>=-E)){out.push(inside);return out;}const [a,b]=split(inside,i,h,sign);if(b.length>=3&&surfaceArea(b)>1e-10)out.push(b);inside=a;}return out;}
 let uncovered=0,residualArea=0,triangles=0;
 for(const t of ts){if(!S.triangle(t).valid)continue;triangles++;let remains=[t];const tb=S.triangle(t);for(const box of cc){if(!remains.length)break;if(tb.min.some((x,i)=>x>box.max[i]+E||tb.max[i]<box.min[i]-E))continue;remains=remains.flatMap(p=>subtract(p,box));}for(const p of remains){const a=surfaceArea(p);if(a>1e-10){uncovered++;residualArea+=a;}}}
 return {complete:uncovered===0,triangles,uncovered,residualArea,scope:'Independent sequential convex box subtraction, residual source-triangle polygon area.'};
}
function allowed(f,b){return f?.part==='39794'&&f.position[0]===7&&f.position[1]===9&&Math.abs(f.position[2])===6&&key(f.axis)===key([0,0,1])&&key(f.along)===key([1,0,0])&&cases.some(q=>q.frameId===f.id&&q.part===b?.part&&key(q.position)===key(b.position)&&key(q.axis)===key(b.axis)&&key(q.along)===key(b.along));}
function create(mesh){
 const raw=Clash.create(mesh),cache=new Map();
 function certificate(p){const sig=key([p.part,p.position,p.axis,p.along]);if(cache.has(sig))return cache.get(sig);const cc=boxes(p);if(!cc){cache.set(sig,null);return null;}const ts=source(p,mesh),partition=clipProof(ts,cc),subtraction=subtractCoverage(ts,cc),q={cc,partition,subtraction};cache.set(sig,q);return q;}
 function screen(after,changed){const base=raw.screen(after,changed),placements=new Map(after.map(p=>[p.id,p])),proved=[],unproved=[];
  for(const c of base.nonMatingPositiveSurfaceIntersections){const [a,b]=c.pair.split('/').map(id=>placements.get(id)),f=a?.part==='39794'?a:b,carrier=f===a?b:a;if(!allowed(f,carrier)){unproved.push(c);continue;}
   const u=certificate(f),v=certificate(carrier),positive=u&&v?positiveSharedBoxes(u.cc,v.cc):null;
   if(!u||!v||positive!==0||![u.partition,u.subtraction,v.partition,v.subtraction].every(x=>x.complete)){unproved.push({...c,boundaryProofRejected:true});continue;}
   proved.push({...c,frame:f.id,carrier:carrier.id,framePose:[f.part,f.position,f.axis,f.along],carrierPose:[carrier.part,carrier.position,carrier.axis,carrier.along],positiveSharedBoxes:positive,framePartition:u.partition,carrierPartition:v.partition,frameSubtraction:u.subtraction,carrierSubtraction:v.subtraction});
  }
  return {...base,eligible:unproved.length===0,nonMatingPositiveSurfaceIntersections:unproved,unclassifiedOriginalIntersections:base.nonMatingPositiveSurfaceIntersections.length,provedBoundaryContacts:proved,boundaryProofResearchOnly:true,physicalFitCertified:false,wholeAssemblyMouldFitAccepted:false,sourceContinuousMotionAccepted:false};
 }
 return {screen};
}
module.exports={create,clipProof,subtractCoverage,positiveSharedBoxes,allowed};
