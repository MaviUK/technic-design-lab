/* Original photo-derived maximal visual hull vs actual checked source surface.
 * Orthographic cardinal views only. This is a diagnostic of envelope proximity,
 * not recovered observed depth or a photometric, buildability or fit gate. */
(function(root,factory){const local=typeof module==='object'&&module.exports,api=factory(local?require('./car-nine-view-evaluation'):root.TechnicNineViewEvaluation,local?require('./car-vehicle-target'):root.TechnicVehicleTarget,local?require('./cad-bridge'):root.TechnicCadBridge,local?require('./cad-native-raster'):root.TechnicCADNativeRaster,local?require('./cad-fixed-projection'):root.TechnicCADFixedProjection,local?require('./parts'):root.TechnicParts);if(local)module.exports=api;else root.TechnicHullSurfaceDepth=api;})(typeof globalThis!=='undefined'?globalThis:this,function(N,V,B,R,P,Parts){
 'use strict';const W=N.WIDTH,H=N.HEIGHT,size=W*H,pitch=V.PITCH,eps=1e-7,round=n=>Math.round(n*10000)/10000,
 scope='Nearest visible whole-source-triangle surface versus the outermost occupied voxel of a maximal estimated orthographic silhouette hull. Only original assigned reference pixels that also intersect the hull are compared. Wheels and tyres excluded from both model interpretation and source-triangle scoring; hull depth is a hypothesis, not photo depth. No physical fit or reproduction quality claim.';
 const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),axis=v=>{if(!Array.isArray(v)||v.length!==3||v.some(x=>!Number.isFinite(x)))throw Error('Invalid fixed cardinal basis.');const j=v.findIndex(x=>Math.abs(Math.abs(x)-1)<eps);if(j<0||v.some((x,i)=>i!==j&&Math.abs(x)>eps))throw Error('A straight-on cardinal camera is required.');return j;};
 function targetMap(target,f){
   const g=target.grid,j=axis(f.n),a=axis(f.u),b=axis(f.v);if(new Set([j,a,b]).size!==3||!g||g.n.length!==3||g.lo.length!==3||g.hi.length!==3||!g.n.every((v,i)=>Number.isInteger(v)&&v>0&&g.hi[i]===g.lo[i]+v)||g.n.reduce((a,b)=>a*b,1)>2e6||!Number.isFinite(f.scale)||f.scale<=0)throw Error('Invalid shared target or camera.');
   const depth=new Float64Array(size).fill(-Infinity),sign=f.n[j]>0?1:-1,lo=g.lo[j],hi=g.hi[j],idx=p=>((p[0]-g.lo[0])*g.n[1]+p[1]-g.lo[1])*g.n[2]+p[2]-g.lo[2];
   for(let y=0;y<H;y++)for(let x=0;x<W;x++){
     const U=(x+.5-f.ox)/f.scale,V=(f.oy-y-.5)/f.scale,q=[0,0,0];q[a]=Math.floor(U*f.u[a]/pitch);q[b]=Math.floor(V*f.v[b]/pitch);
     if([a,b].some(k=>q[k]<g.lo[k]||q[k]>=g.hi[k]))continue;
     for(let k=sign===1?hi-1:lo;k>=lo&&k<hi;k-=sign){q[j]=k;if(g.cells[idx(q)]===1){depth[y*W+x]=(sign===1?k+1:-k)*pitch;break;}}
   }
   return depth;
 }
 function modelMap(layout,f,meshes){
   const out=new Float64Array(size).fill(-Infinity),data=new Uint8ClampedArray(size*4),ground=layout.mount?.groundPlaneStuds??layout.ground??0,records=B.exportModel(layout.placements).records;
   let clipped=false;
   for(const r of records){if(['wheel','tyre'].includes(Parts.byId[r.part]?.kind))continue;const m=R.recordMesh(r,meshes.get(r.modelId),ground),q=P.project(m,f,{depth:out,data,colour:[150,150,150]});clipped||=q.clipped;}
   return {depth:out,clipped};
 }
 function compareDepth(target,actual,registered){if(target.length!==size||actual.length!==size||registered.length!==size)throw Error('Depth score dimensions changed.');
   const region=Array.from({length:9},(_,i)=>({region:[Math.floor(i/3),i%3],samples:0,missing:0,near:0,deep:0,outside:0,penalty:0})),pixels=new Uint8Array(size);let xmin=W,xmax=-1,ymin=H,ymax=-1;
   for(let i=0;i<size;i++){if(registered[i]&&Number.isFinite(target[i])){xmin=Math.min(xmin,i%W);xmax=Math.max(xmax,i%W);ymin=Math.min(ymin,Math.floor(i/W));ymax=Math.max(ymax,Math.floor(i/W));}}
   let samples=0,missing=0,near=0,deep=0,outside=0,penalty=0,absolute=0,shared=0,referenceWithoutHull=0,hullWithoutReference=0;
   for(let i=0;i<size;i++){const t=target[i],m=actual[i],ref=registered[i]===1,has=Number.isFinite(t);if(ref&&!has){referenceWithoutHull++;continue;}if(!ref&&has)hullWithoutReference++;if(!ref||!has)continue;
     const x=i%W,y=Math.floor(i/W),ri=Math.min(2,Math.floor((y-ymin)*3/(ymax-ymin+1)))*3+Math.min(2,Math.floor((x-xmin)*3/(xmax-xmin+1))),r=region[ri];samples++;r.samples++;
     if(!Number.isFinite(m)){missing++;r.missing++;penalty+=6;r.penalty+=6;pixels[i]=1;continue;}
     const d=t-m,e=Math.min(6,Math.abs(d));shared++;absolute+=Math.abs(d);penalty+=e;r.penalty+=e;
     if(Math.abs(d)<=.75){near++;r.near++;pixels[i]=2;}
     else if(d>.75){deep++;r.deep++;pixels[i]=3;}
     else{outside++;r.outside++;pixels[i]=4;}
   }
   return {summary:{samples,missing,near,deep,outside,referenceWithoutHull,hullWithoutReference,nearPercent:samples?round(100*near/samples):null,meanAbsoluteSharedDepthStuds:shared?round(absolute/shared):null,meanPenalisedDepthStuds:samples?round(penalty/samples):null,regions:region.map(({penalty,...r})=>({...r,nearPercent:r.samples?round(100*r.near/r.samples):null,meanPenalisedDepthStuds:r.samples?round(penalty/r.samples):null})),physicalFitCertified:false},pixels};
 }
 function create(prepared,meshes){
   const specs=prepared.frames.flatMap((f,i)=>{const r=prepared.registered[i];return !f.pose.oblique&&r&&!r.clipped&&prepared.refs[i]?.basis==='uploaded-photo'?[{f,registered:r.mask,target:targetMap(prepared.target,f)}]:[];});
   if(!specs.length)throw Error('No independent assigned straight-on views.');
   function measure(l){return specs.map(x=>{const a=modelMap(l,x.f,meshes),d=compareDepth(x.target,a.depth,x.registered);return {id:x.f.pose.id,clipped:a.clipped,...d};});}
   return {measure,scope};
 }

 function cost(t,v){return Number.isFinite(v)?Math.min(6,Math.abs(t-v)):6;}
 // Exact marginal nearest-source surface union. Unchanged pixels cost nothing.
 function delta(target,registered,base,addition){let change=0,samples=0;for(let i=0;i<size;i++){if(registered[i]!==1||!Number.isFinite(target[i]))continue;samples++;const z=addition.get(i);if(z!==undefined&&z>base[i])change+=cost(target[i],base[i])-cost(target[i],z);}return {change,samples,gain:samples?change/samples:0};}
 function ranker(prepared,meshes,ground){
   const specs=prepared.frames.flatMap((f,i)=>{const r=prepared.registered[i];return !f.pose.oblique&&r&&!r.clipped&&prepared.refs[i]?.basis==='uploaded-photo'?[{f,registered:r.mask,target:targetMap(prepared.target,f)}]:[];});
   if(specs.length!==4||!Number.isFinite(ground)||size>65535)throw Error('Four fixed depth views required.');
   const cache=new Map(),stats={hits:0,misses:0,evictions:0,bytes:0},maxBytes=24*1024*1024,limit=1024;
   function part(r){
     const key=JSON.stringify([r.modelId,r.position,r.matrix]);if(cache.has(key)){stats.hits++;const hit=cache.get(key);cache.delete(key);cache.set(key,hit);return hit.views;}
     stats.misses++;const m=R.recordMesh(r,meshes.get(r.modelId),ground),views=specs.map(s=>{const a=new Float64Array(size).fill(-Infinity),q=P.project(m,s.f,{depth:a,data:new Uint8ClampedArray(size*4),colour:[150,150,150]}),indices=[],values=[];for(let i=0;i<size;i++)if(s.registered[i]===1&&Number.isFinite(s.target[i])&&Number.isFinite(a[i])){indices.push(i);values.push(a[i]);}return {i:Uint16Array.from(indices),v:Float64Array.from(values),clipped:q.clipped};});
     const bytes=views.reduce((s,v)=>s+v.i.byteLength+v.v.byteLength,0);
     if(bytes<=maxBytes){while(cache.size&&(cache.size>=limit||stats.bytes+bytes>maxBytes)){const k=cache.keys().next().value;stats.bytes-=cache.get(k).bytes;cache.delete(k);stats.evictions++;}cache.set(key,{views,bytes});stats.bytes+=bytes;}return views;
   }
   function raster(raw){const maps=specs.map(()=>new Float64Array(size).fill(-Infinity));let clipped=false;for(const r of B.exportModel(raw).records){if(['wheel','tyre'].includes(Parts.byId[r.part]?.kind))continue;for(const [k,p] of part(r).entries()){clipped||=p.clipped;for(let j=0;j<p.i.length;j++){const i=p.i[j];if(p.v[j]>maps[k][i])maps[k][i]=p.v[j];}}}return {maps,clipped};}
   let last=null;function capture(l){if(last?.raw===l.placements)return last;const x=raster(l.placements);last={raw:l.placements,...x};return last;}
   function rankAdditions(l,add){const base=capture(l),maps=specs.map(()=>new Map());let clipped=base.clipped;for(const r of B.exportModel(add).records){if(['wheel','tyre'].includes(Parts.byId[r.part]?.kind))continue;for(const [k,p] of part(r).entries()){clipped||=p.clipped;for(let j=0;j<p.i.length;j++){const i=p.i[j];if(p.v[j]>(maps[k].get(i)??-Infinity))maps[k].set(i,p.v[j]);}}}
    const views=specs.map((s,k)=>({id:s.f.pose.id,...delta(s.target,s.registered,base.maps[k],maps[k])}));return verdict(views,clipped);}
   function verdict(views,clipped){return {eligible:!clipped&&views.every(v=>v.samples>0&&v.gain>=-1e-8),gain:views.reduce((a,v)=>a+v.gain,0)/views.length,views,clipped,physicalFitCertified:false};}
   function compare(a,b){const x=raster(a.placements),y=raster(b.placements),views=specs.map((s,k)=>{let change=0,samples=0;for(let i=0;i<size;i++)if(s.registered[i]===1&&Number.isFinite(s.target[i])){samples++;change+=cost(s.target[i],x.maps[k][i])-cost(s.target[i],y.maps[k][i]);}return {id:s.f.pose.id,change,samples,gain:samples?change/samples:0};});return verdict(views,x.clipped||y.clipped);}
   return {rankAdditions,compare,stats:()=>({...stats,entries:cache.size}),scope};
 }
 return Object.freeze({create,targetMap,modelMap,compareDepth,delta,ranker,scope});
});
