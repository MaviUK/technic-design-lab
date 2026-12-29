/* Exact source-triangle silhouette union, shared in the browser and Node.
 * Callers must provide independently checked LDraw source bundles. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports,api=factory(local?require('./cad-bridge'):root.TechnicCadBridge,local?require('./car-nine-view-evaluation'):root.TechnicNineViewEvaluation,local?require('./cad-fixed-projection'):root.TechnicCADFixedProjection);
 if(local)module.exports=api;else root.TechnicCADNativeRaster=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(B,N,Projection){
 'use strict';
const BASIS='checked-ldraw-source-not-leocad',MODE='source-triangle-union-v1',PIXELS=N.WIDTH*N.HEIGHT,MAX_CACHE_BYTES=32*1024*1024,MAX_CACHE_ENTRIES=1024;
function recordMesh(record,mesh,ground){
 const data=mesh?.faces;
 if(!data?.length||data.length%12)throw Error('Missing or malformed registered source triangles: '+record.modelId);
 const vertices=[],triangles=new Uint32Array(data.length/4),m=record.matrix,t=record.position;let k=0;
 for(let i=0;i<data.length;i+=12)for(let j=0;j<9;j+=3){
   const p=[data[i+j],data[i+j+1],data[i+j+2]],q=t.map((v,a)=>v+p.reduce((s,n,l)=>s+n*m[a*3+l],0));
   triangles[k++]=vertices.length;vertices.push([q[0]/20,-q[1]/20-ground,-q[2]/20]);
 }
 return {vertices,triangles,basis:BASIS};
}
function union(a,b){
 return a.map((r,i)=>{const mask=new Uint8Array(r.mask);const t=b[i];for(let j=0;j<mask.length;j++)mask[j]|=t.mask[j];return {mask,clipped:r.clipped||t.clipped};});
}
// Select the exact smaller representation per pose and view. Long runs
// are contiguous flattened mask indices, including runs across row seams.
// Endpoints are exclusive and fit because PIXELS <= 65535.
function encode(r){
 const indices=[],runs=[];let start=-1;
 for(let j=0;j<=r.mask.length;j++){
   if(j<r.mask.length&&r.mask[j]){indices.push(j);if(start<0)start=j;}
   else if(start>=0){runs.push(start,j);start=-1;}
 }
 // Prefer runs only with at least four pixels per pair of endpoints;
 // very sparse parts keep the original zero-fill direct pixel path.
 const packed=runs.length*2<=indices.length&&runs.length>0;
 return {data:Uint16Array.from(packed?runs:indices),runEncoded:packed,clipped:r.clipped};
}
function createRasters(prepared,meshes,ground=0,{cacheBytes=MAX_CACHE_BYTES,cacheEntries=MAX_CACHE_ENTRIES}={}){
 if(!Number.isFinite(ground)||Math.abs(ground)>100||PIXELS>65535||!Number.isInteger(cacheBytes)||cacheBytes<0||cacheBytes>MAX_CACHE_BYTES||!Number.isInteger(cacheEntries)||cacheEntries<0||cacheEntries>MAX_CACHE_ENTRIES)throw Error('Invalid source raster budget.');
 const cache=new Map(),stats={hits:0,misses:0,evictions:0,bytes:0,entries:0,triangleProjections:0};
 function part(record){
   // Physical pose, not generated placement ID: reuse identical geometry
   // only inside this fixed reference/ground rasterizer.
   const key=JSON.stringify([record.modelId,record.position,record.matrix]);
   if(cache.has(key)){stats.hits++;const entry=cache.get(key);cache.delete(key);cache.set(key,entry);return entry.views;}
   stats.misses++;const mesh=recordMesh(record,meshes.get(record.modelId),ground);
   const views=prepared.frames.map(f=>encode(Projection.project(mesh,f)));
   stats.triangleProjections+=mesh.triangles.length/3*prepared.frames.length;
   const bytes=views.reduce((s,v)=>s+v.data.byteLength,0);
   if(cacheEntries&&bytes<=cacheBytes){
     while(cache.size&&(cache.size>=cacheEntries||stats.bytes+bytes>cacheBytes)){const k=cache.keys().next().value;stats.bytes-=cache.get(k).bytes;cache.delete(k);stats.evictions++;}
     cache.set(key,{views,bytes});stats.bytes+=bytes;stats.entries=cache.size;
   }
   return views;
 }
 function raster(placements){
   const result=prepared.frames.map(()=>({mask:new Uint8Array(PIXELS),clipped:false}));
   const records=placements.length?B.exportModel(placements).records:[];
   for(const r of records)for(const [i,v] of part(r).entries()){
     if(v.runEncoded){for(let j=0;j<v.data.length;j+=2)result[i].mask.fill(1,v.data[j],v.data[j+1]);}
     else for(const j of v.data)result[i].mask[j]=1;
     result[i].clipped||=v.clipped;
   }
   return result;
 }
 return {raster,stats:()=>({...stats})};
}
 return Object.freeze({BASIS,MODE,recordMesh,union,createRasters});
});
