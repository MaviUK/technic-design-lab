// Bounded exact source-triangle silhouette unions. The only production
// loader checks the pinned source root, dependency hash and native bounds.
// This is search evidence, NOT an independent LeoCAD or physical verdict.
const B=require('../cad-bridge'),N=require('../car-nine-view-evaluation'),V=require('../car-visual-feedback'),F=require('./cad-fixed-frame.cjs'),X=require('./cad-feature-feedback.cjs'),G=require('./compare-cad-geometry.cjs');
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
function createRasters(prepared,meshes,ground=0,{cacheBytes=MAX_CACHE_BYTES,cacheEntries=MAX_CACHE_ENTRIES}={}){
 if(!Number.isFinite(ground)||Math.abs(ground)>100||PIXELS>65535||!Number.isInteger(cacheBytes)||cacheBytes<0||cacheBytes>MAX_CACHE_BYTES||!Number.isInteger(cacheEntries)||cacheEntries<0||cacheEntries>MAX_CACHE_ENTRIES)throw Error('Invalid source raster budget.');
 const cache=new Map(),stats={hits:0,misses:0,evictions:0,bytes:0,entries:0,triangleProjections:0};
 function part(record){
   // Physical pose, not generated placement ID: reuse identical geometry
   // only inside this fixed reference/ground rasterizer.
   const key=JSON.stringify([record.modelId,record.position,record.matrix]);
   if(cache.has(key)){stats.hits++;const entry=cache.get(key);cache.delete(key);cache.set(key,entry);return entry.views;}
   stats.misses++;const mesh=recordMesh(record,meshes.get(record.modelId),ground);
   const views=prepared.frames.map(f=>{const r=F.project(mesh,f),indices=[];for(let j=0;j<r.mask.length;j++)if(r.mask[j])indices.push(j);return {indices:Uint16Array.from(indices),clipped:r.clipped};});
   stats.triangleProjections+=mesh.triangles.length/3*prepared.frames.length;
   const bytes=views.reduce((s,v)=>s+v.indices.byteLength,0);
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
     for(const j of v.indices)result[i].mask[j]=1;
     result[i].clipped||=v.clipped;
   }
   return result;
 }
 return {raster,stats:()=>({...stats})};
}
function guide(p,design,meshes,features,focusOverride=null){
 if(design.frontEnd!==p.frontEnd||!Number.isFinite(design.ground??0)||!features)throw Error('Invalid source guide input.');
 const prepared=F.unpack(p),advisor=V.prepare(prepared),ground=design.ground??0,rasterizer=createRasters(prepared,meshes,ground),
  nominal=placements=>{const solids=N.geometry({placements,ground});return prepared.frames.map(f=>{const {mask,clipped}=N.raster(solids,f,true);return {mask,clipped};});};
 function assessRasters(sourceMasks,nominalMasks){
   return {sourceMasks,nominalMasks,summary:advisor.assessRasters(sourceMasks).summary,features:features.assess(sourceMasks),nominalSummary:advisor.assessRasters(nominalMasks).summary,nominalFeatures:features.assess(nominalMasks)};
 }
 function assess(placements){return assessRasters(rasterizer.raster(placements),nominal(placements));}
 const base=assess(design.placements),focus=focusOverride??X.focus(base.features),ids=focus.map(x=>x.id);
 if(!base.summary.valid||!base.nominalSummary.valid||!ids.length||ids.length>X.policy.focusLimit||new Set(ids).size!==ids.length||ids.some(id=>!base.features.regions.some(r=>r.id===id&&r.status==='measured-outline-region')||!base.nominalFeatures.regions.some(r=>r.id===id&&r.status==='measured-outline-region')))throw Error('Source guide has no valid common measured focus.');
 return {basis:BASIS,geometryMode:MODE,referenceHash:F.hash(JSON.stringify(p)),designHash:F.hash(JSON.stringify(design)),summary:base.summary,featureSummary:base.features,nominalSummary:base.nominalSummary,nominalFeatureSummary:base.nominalFeatures,focus,
   guidance:base.summary.regions.map(r=>r.target?Math.min(2,(r.missing+r.excess)/r.target):0),featureScore:s=>X.focusScore(s.features,ids),
   localDemand:(target,before,seed)=>require('./cad-local-demand.cjs').demand(prepared,target,before,seed),
   assess,addition:(state,placements)=>assessRasters(union(state.sourceMasks,rasterizer.raster(placements)),union(state.nominalMasks,nominal(placements))),cacheStats:rasterizer.stats};
}
function load(dir){return G.loadNative(dir);}
module.exports={BASIS,MODE,recordMesh,createRasters,guide,load};
