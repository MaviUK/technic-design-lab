/* Research only: incremental exact source triangles against the four
 * extracted source masks, in a predetermined calibrated physical frame.
 * No held-out view, semantic truth mask, or candidate-dependent alignment. */
'use strict';
const Cam=require('./car-calibrated-holdout-projection'),B=require('./cad-bridge'),R=require('./cad-native-raster'),Core=require('./car-photo-model');
const expected=['left','front','rear','top'],keys=['side','front','oppositeEnd','top'];
function create(source,cameras,meshes,ground,length,scale,{maxBytes=24*1024*1024,maxEntries=2400}={}){
 if(!Number.isFinite(length)||length<=0||!Number.isFinite(scale)||scale<=0||!Number.isFinite(ground)||!Number.isInteger(maxBytes)||maxBytes<0||!Number.isInteger(maxEntries)||maxEntries<0||cameras.length!==4||expected.some((v,i)=>cameras[i].view!==v||!cameras[i].usedForBuild))throw Error('Exactly four calibrated observed sources required.');
 const specs=keys.map((key,i)=>{const p=source[key]?.profile,c=cameras[i];if(!p||source[key].basis!=='uploaded-photo'||p.imageSize[0]!==c.width||p.imageSize[1]!==c.height)throw Error('Missing matching extracted source profile.');const d=Core.foregroundRuns.decode(p),m=new Uint8Array(c.width*c.height);for(let y=0;y<d.height;y++)m.set(d.data.subarray(y*d.width,(y+1)*d.width),(p.bounds.top+y)*c.width+p.bounds.left);return {id:c.view,ref:{mask:m},camera:structuredClone(c.camera),width:c.width,height:c.height};});
 const transform=v=>[(v[0]-length/2)*scale,v[2]*scale,v[1]*scale],cache=new Map(),layouts=new WeakMap(),stats={hits:0,misses:0,evictions:0,bytes:0,entries:0};
 function part(r){const key=JSON.stringify([r.modelId,r.position,r.matrix]);let v=cache.get(key);if(v){stats.hits++;cache.delete(key);cache.set(key,v);return v;}stats.misses++;const native=R.recordMesh(r,meshes.get(r.modelId),ground),rows=specs.map(s=>{const q=Cam.create(s.camera,s.width,s.height);q.draw(native,transform);const x=q.result(),idx=[];for(let i=0;i<x.mask.length;i++)if(x.mask[i])idx.push(i);return {idx:Uint32Array.from(idx),clipped:x.clipped};}),bytes=rows.reduce((n,r)=>n+r.idx.byteLength,0);v={rows,bytes};
  if(bytes<=maxBytes&&maxEntries){while(cache.size&&(stats.bytes+bytes>maxBytes||cache.size>=maxEntries)){const k=cache.keys().next().value;stats.bytes-=cache.get(k).bytes;cache.delete(k);stats.evictions++;}cache.set(key,v);stats.bytes+=bytes;stats.entries=cache.size;}return v;}
 function union(placements,base=null){const views=specs.map((s,i)=>({mask:base?base[i].mask.slice():new Uint8Array(s.width*s.height),clipped:base?.[i].clipped??false}));for(const r of B.exportModel(placements).records){const p=part(r);for(const [i,row] of p.rows.entries()){for(const j of row.idx)views[i].mask[j]=1;views[i].clipped||=row.clipped;}}return views;}
 function measure(v){return v.map((r,i)=>({id:specs[i].id,...Cam.compare(specs[i].ref,r)}));}
 function capture(l){if((l.mount?.groundPlaneStuds??0)!==ground||l.dimensions.lengthStuds!==length)throw Error('Fixed physical transform changed.');const k=JSON.stringify(l.placements),old=layouts.get(l.placements);if(old?.k===k)return old;const v=union(l.placements),x={k,v,rows:measure(v)};layouts.set(l.placements,x);return x;}
 function compare(a,b){const rows=a.map((x,i)=>{const y=b[i];if(x.id!==y.id||x.target!==y.target)throw Error('Fixed source changed.');return {id:x.id,before:x,after:y,eligible:!y.clipped&&y.hit*(x.target+x.extra)>=x.hit*(y.target+y.extra)};});return {eligible:rows.every(r=>r.eligible),gain:rows.reduce((n,r)=>n+r.after.iouPercent-r.before.iouPercent,0),recovered:rows.reduce((n,r)=>n+r.after.hit-r.before.hit,0),rows};}
 // Rank additions exactly by sparse union (no double-counting overlapping
 // studs/plates). Rebuild the full native candidate independently before use.
 function rank(l,add){const a=capture(l);if(!add.length||new Set(l.placements.concat(add).map(p=>p.id)).size!==l.placements.length+add.length)throw Error('Non-append placement ids.');const seen=specs.map(()=>new Set()),rows=a.rows.map(r=>({...r}));
  for(const record of B.exportModel(add).records){const p=part(record);for(const [i,v] of p.rows.entries()){const row=rows[i],old=a.v[i].mask,ref=specs[i].ref.mask;row.clipped||=v.clipped;for(const j of v.idx){if(old[j]||seen[i].has(j))continue;seen[i].add(j);row.model++;if(ref[j]){row.hit++;row.missed--;}else row.extra++;}}}
  // Match full raster's integer calculation order exactly.
  for(const r of rows)r.iouPercent=100*r.hit/(r.target+r.model-r.hit);
  return compare(a.rows,rows);}
 return Object.freeze({score:l=>capture(l).rows,rankAdditions:rank,compare:(a,b)=>compare(capture(a).rows,capture(b).rows),stats:()=>({...stats})});
}
module.exports=Object.freeze({create});
