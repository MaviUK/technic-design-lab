/* Search-only projection guidance for access cuts. Use the same registered
 * cameras and observed masks; no inferred depth or new acceptance evidence. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports,api=factory(local?require('./car-nine-view-evaluation'):root.TechnicNineViewEvaluation,local?require('./car-visual-feedback'):root.TechnicVisualFeedback,local?require('./cad-feature-feedback'):root.TechnicCADFeatures,local?x=>require('node:crypto').createHash('sha256').update(x).digest('hex'):null,local?v=>Buffer.from(v).toString('base64'):v=>btoa(String.fromCharCode(...v)));
 if(local)module.exports=api;else root.TechnicCADAccessProjection=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(N,V,Features,syncHash,base64){
 'use strict';
const {WIDTH:W,HEIGHT:H}=N,round=n=>Math.round(n*1e6)/1e6,hash=x=>syncHash(JSON.stringify(x)),dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0);
const schema='technic-access-projected-recovery-v1',scope='Fixed raw reference pixels previously occupied by incumbent source/nominal geometry and lost by the cut. Bounding boxes rank a search shortlist; only exact source masks and independent external CAD can measure recovery. No inferred depth or physical fit.';
function integral(mask){
 const t=new Uint32Array((W+1)*(H+1));for(let y=0;y<H;y++){let row=0;for(let x=0;x<W;x++){row+=mask[y*W+x];t[(y+1)*(W+1)+x+1]=t[y*(W+1)+x+1]+row;}}
 return (a,b,c,d)=>t[d*(W+1)+c]-t[b*(W+1)+c]-t[d*(W+1)+a]+t[b*(W+1)+a];
}
function prepareCore(prepared,before,current,quality,ground=0){
 if(!Number.isFinite(ground)||!Array.isArray(prepared.frames)||prepared.frames.length!==9||!Array.isArray(quality?.rows)||quality.rows.some(r=>typeof r.id!=='string'||!Number.isFinite(r.excess)||r.excess<0))throw Error('Invalid fixed access projection input.');
 const views=V.prepare(prepared).evidence,rows=[],valid=m=>m?.mask instanceof Uint8Array&&m.mask.length===W*H&&typeof m.clipped==='boolean'&&m.mask.every(v=>v===0||v===1);
 for(const mode of ['actual','nominal']){
  const key=mode==='actual'?'sourceMasks':'nominalMasks';
  if(before[key]?.length!==9||current[key]?.length!==9||!before[key].every(valid)||!current[key].every(valid))throw Error('Invalid access projection masks.');
  for(const [i,f] of prepared.frames.entries()){
   const r=prepared.registered[i],v=views[i],a=before[key][i],b=current[key][i];
   if(!r||r.clipped||a.clipped||b.clipped||!v.weight)continue;
   const loss=new Uint8Array(W*H),excess=new Uint8Array(W*H);let count=0;
   for(let j=0;j<W*H;j++){if(r.mask[j]&&a.mask[j]&&!b.mask[j]){loss[j]=1;count++;}if(!r.mask[j]&&!b.mask[j])excess[j]=1;}
   if(!count)continue;
   // Raw and recovered scores are intentionally not double-counted here.
   const deficit=Math.max(0,...quality.rows.filter(q=>q.id===mode+':'+v.id||q.id===mode+':raw:'+v.id).map(q=>q.excess));
   const weight=v.weight*(1+Math.min(8,deficit*4)),lost=integral(loss),outside=integral(excess);
   rows.push({mode,i,id:v.id,weight,count,loss,excess,lost,outside,deficit});
  }
 }
 const entry=(r,maskHash)=>({mode:r.mode,id:r.id,weight:round(r.weight),lostPixels:r.count,deficit:r.deficit,maskHash});
 function manifestSync(){return rows.map(r=>entry(r,syncHash(base64(r.loss))));}
 async function manifestAsync(){return Promise.all(rows.map(async r=>entry(r,await Features.digest(base64(r.loss)))));}
 function finish(manifest,manifestHash){
 const totalWeight=rows.reduce((s,r)=>s+r.weight,0)||1,cache=new Map();
 // Project boxes into the same target-derived frame; integrate their union
 // rather than summing overlapping mirrored rectangles. Coarse score only.
 function rectangles(boxes,f){
  return boxes.map(b=>{
   const lo=[b.min[0],b.min[1]-ground,b.min[2]],hi=[b.max[0],b.max[1]-ground,b.max[2]];
   const extrema=v=>[dot(v.map((n,k)=>n>=0?lo[k]:hi[k]),v),dot(v.map((n,k)=>n>=0?hi[k]:lo[k]),v)],u=extrema(f.u),v=extrema(f.v),clip=(n,m)=>Math.min(m,Math.max(0,n));
   return [clip(Math.floor(f.ox+u[0]*f.scale),W),clip(Math.floor(f.oy-v[1]*f.scale),H),clip(Math.ceil(f.ox+u[1]*f.scale),W),clip(Math.ceil(f.oy-v[0]*f.scale),H)];
  }).filter(q=>q[0]<q[2]&&q[1]<q[3]);
 }
 function sumUnion(rects,query){
  if(!rects.length)return 0;if(rects.length===1)return query(...rects[0]);
  if(rects.length===2){const [a,b]=rects,x=Math.max(a[0],b[0]),y=Math.max(a[1],b[1]),r=Math.min(a[2],b[2]),t=Math.min(a[3],b[3]);return query(...a)+query(...b)-(x<r&&y<t?query(x,y,r,t):0);}
  // Sweep x edges, union y intervals in each strip. No overlap inflation.
  const edges=[...new Set(rects.flatMap(r=>[r[0],r[2]]))].sort((a,b)=>a-b);let sum=0;
  for(let k=1;k<edges.length;k++){const a=edges[k-1],c=edges[k],ys=rects.filter(r=>r[0]<=a&&r[2]>=c).map(r=>[r[1],r[3]]).sort((a,b)=>a[0]-b[0]);let b=null,d=null;for(const p of ys){if(b===null){[b,d]=p;continue;}if(p[0]<=d)d=Math.max(d,p[1]);else{sum+=query(a,b,c,d);[b,d]=p;}}if(b!==null)sum+=query(a,b,c,d);}
  return sum;
 }
 function rank(boxes){
  const key=boxes.map(b=>[...b.min,...b.max].join(',')).sort().join(';');if(cache.has(key))return cache.get(key);
  let score=0;for(const row of rows){const rects=rectangles(boxes,prepared.frames[row.i]),n=sumUnion(rects,row.lost),bad=sumUnion(rects,row.outside);score+=row.weight*(n-Math.min(n,bad*.15))/row.count;}
  const value=score/totalWeight;if(cache.size<32000)cache.set(key,value);return value;
 }
 function measure(visual){
  const results=rows.map(r=>{const m=visual[r.mode==='actual'?'sourceMasks':'nominalMasks']?.[r.i];if(!valid(m)||m.clipped)throw Error('Invalid exact projected recovery measurement.');let regained=0,excess=0;for(let j=0;j<W*H;j++){regained+=r.loss[j]&&m.mask[j]?1:0;excess+=r.excess[j]&&m.mask[j]?1:0;}return {mode:r.mode,id:r.id,lostPixels:r.count,regained,excess,ratio:round(regained/r.count)};});
  return {score:round(results.reduce((s,r,i)=>s+rows[i].weight*(r.regained-Math.min(r.regained,r.excess*.15))/r.lostPixels,0)/totalWeight),views:results};
 }
 return {report:{schema,manifest,manifestHash,physicalFitCertified:false,scope},rank,measure,active:rows.length>0};
 }
 return {manifestSync,manifestAsync,finish};
}
function prepare(prepared,before,current,quality,ground=0){if(!syncHash)throw Error('Use asynchronous access projection in the browser.');const core=prepareCore(prepared,before,current,quality,ground),manifest=core.manifestSync();return core.finish(manifest,hash(manifest));}
async function prepareAsync(prepared,before,current,quality,ground=0){const core=prepareCore(prepared,before,current,quality,ground),manifest=await core.manifestAsync();return core.finish(manifest,await Features.digest(JSON.stringify(manifest)));}
return Object.freeze({schema,prepare,prepareAsync,scope});
});
