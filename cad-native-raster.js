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

 // A branch-local exact silhouette occupancy index. Maintain coverage
 // multiplicity rather than a Boolean union: withdrawing a part may expose
 // a pixel only when no other original or replacement part covers it.
 // The checked full raster remains the independent parity oracle.
 function createDelta(placements){
   const nativeIndex=B.createRecordIndex(placements),baseRecords=nativeIndex.base(),baseById=new Map(baseRecords.map(r=>[r.id,r]));
   const counts=prepared.frames.map(()=>new Uint32Array(PIXELS)),clipped=prepared.frames.map(()=>0);
   const deltaStats={comparisons:0,changedRecords:0,unchangedRecords:0,partMaskApplications:0,initialRecords:baseRecords.length,underflows:0};
   const samePose=(a,b)=>a.modelId===b.modelId&&a.position.every((v,i)=>v===b.position[i])&&a.matrix.every((v,i)=>v===b.matrix[i]);
   function apply(record,coverage,clips,sign){
     const views=part(record);deltaStats.partMaskApplications++;
     for(let i=0;i<views.length;i++){
       const v=views[i],c=coverage[i];
       if(v.clipped)clips[i]+=sign;
       if(clips[i]<0)throw Error('Source delta clipping underflow.');
       const visit=j=>{
         if(sign===-1&&c[j]===0){deltaStats.underflows++;throw Error('Source delta coverage underflow.');}
         c[j]+=sign;
       };
       if(v.runEncoded){
         for(let j=0;j<v.data.length;j+=2)for(let x=v.data[j];x<v.data[j+1];x++)visit(x);
       }else for(const j of v.data)visit(j);
     }
   }
   function masks(coverage,clips){
     return coverage.map((c,i)=>{const mask=new Uint8Array(c.length);for(let j=0;j<c.length;j++)mask[j]=c[j]!==0?1:0;return {mask,clipped:clips[i]>0};});
   }
   for(const r of baseRecords)apply(r,counts,clipped,1);
   const baseMasks=masks(counts,clipped);
   // A mutable per-candidate sparse coverage overlay never alters the base.
   function applyOverlay(record,overlays,result,clips,sign){
     const views=part(record);deltaStats.partMaskApplications++;
     for(let i=0;i<views.length;i++){
       const v=views[i],c=counts[i],o=overlays[i],m=result[i].mask;
       if(v.clipped)clips[i]+=sign;
       if(clips[i]<0)throw Error('Source delta clipping underflow.');
       const visit=j=>{const d=(o.get(j)??0)+sign,n=c[j]+d;if(n<0){deltaStats.underflows++;throw Error('Source delta coverage underflow.');}if(d)o.set(j,d);else o.delete(j);m[j]=n?1:0;};
       if(v.runEncoded){for(let j=0;j<v.data.length;j+=2)for(let x=v.data[j];x<v.data[j+1];x++)visit(x);}else for(const j of v.data)visit(j);
     }
   }
   function rasterCandidate(raw){
     // Preserve the same ordinary-CAD export mapping / duplicate-ID checks.
     // Empty candidates are allowed, matching the full raster interface.
     const records=nativeIndex.records(raw),next=new Map(records.map(r=>[r.id,r]));
     const remove=[],add=[];
     for(const [id,r] of baseById){const q=next.get(id);if(!q||!samePose(q,r))remove.push(r);}
     let unchanged=0;for(const [id,r] of next){if(!baseById.has(id)||!samePose(r,baseById.get(id)))add.push(r);else unchanged++;}
     const cp=clipped.slice(),result=baseMasks.map(v=>({mask:v.mask.slice(),clipped:v.clipped})),overlays=counts.map(()=>new Map());
     // For non-local changes use the independently retained full raster.
     if(remove.length+add.length>Math.max(8,baseRecords.length/4)){deltaStats.fullFallbacks=(deltaStats.fullFallbacks??0)+1;return raster(raw);}
     for(const r of remove)applyOverlay(r,overlays,result,cp,-1);
     for(const r of add)applyOverlay(r,overlays,result,cp,1);
     for(let i=0;i<result.length;i++)result[i].clipped=cp[i]>0;
     deltaStats.comparisons++;deltaStats.changedRecords+=remove.length+add.length;deltaStats.unchangedRecords+=unchanged;
     return result;
   }
   return Object.freeze({base:()=>masks(counts,clipped),raster:rasterCandidate,stats:()=>({...deltaStats,recordIndex:nativeIndex.stats()}),scope:'Exact fixed source-triangle Boolean silhouette union via per-pixel source part multiplicity. No source quality or fit certification.'});
 }

 // Exact additive ranking. Count each previously uncovered pixel once, even
 // if several proposed parts overlap; reuse marks without a full-frame scan.
 let marks=null;const rankStats={calls:0,visitedPixels:0,newPixels:0,alreadyCovered:0,repeatedPixels:0,clippedViews:0};let stamp=0;
 function rankUnionDelta(base,additions,refs){
   if(!Array.isArray(base)||base.length!==prepared.frames.length||!Array.isArray(refs)||refs.length!==base.length||!base.every((r,i)=>r.mask.length===PIXELS&&refs[i].mask.length===PIXELS&&(!refs[i].foreground||refs[i].foreground.length===PIXELS)))throw Error('Invalid fixed additive ranking masks.');
   const records=additions.length?B.exportModel(additions).records:[];
   if(!marks)marks=prepared.frames.map(()=>new Uint32Array(PIXELS));
   if(++stamp===0xffffffff){for(const m of marks)m.fill(0);stamp=1;}
   rankStats.calls++;
   const result=base.map(r=>({addedPixels:0,referenceGain:0,foregroundGain:0,clipped:r.clipped}));
   for(const r of records)for(const [i,v] of part(r).entries()){
     const q=result[i],old=base[i].mask,seen=marks[i],ref=refs[i].mask,fg=refs[i].foreground;q.clipped||=v.clipped;
     const visit=j=>{rankStats.visitedPixels++;if(old[j]){rankStats.alreadyCovered++;return;}if(seen[j]===stamp){rankStats.repeatedPixels++;return;}seen[j]=stamp;q.addedPixels++;q.referenceGain+=ref[j]?1:0;q.foregroundGain+=fg?.[j]?1:0;rankStats.newPixels++;};
     if(v.runEncoded){for(let j=0;j<v.data.length;j+=2)for(let k=v.data[j];k<v.data[j+1];k++)visit(k);}else for(const j of v.data)visit(j);
   }
   rankStats.clippedViews+=result.filter(q=>q.clipped).length;return result;
 }
 return {raster,createDelta,rankUnionDelta,rankStats:()=>({...rankStats}),stats:()=>({...stats})};
}
 return Object.freeze({BASIS,MODE,recordMesh,union,createRasters});
});
