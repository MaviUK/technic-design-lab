// Fixed-view residuals lifted to estimated hull-boundary opportunities.
// A projected station is a search hypothesis, not a recovered surface.
const N=require('../car-nine-view-evaluation'),V=require('../car-visual-feedback');
const W=N.WIDTH,H=N.HEIGHT,round=n=>Math.round(n*1e4)/1e4,policy=Object.freeze({stationsPerThird:5,maxStations:15,binStuds:2,roiStuds:1.5});
function demand(prepared,target,before,seed){
 const g=target?.grid,L=target?.dimensions?.lengthStuds;
 if(!g||target.frontEnd!==prepared.target.frontEnd||!['lengthStuds','widthStuds','heightStuds'].every(k=>target.dimensions[k]===prepared.target.dimensions[k])||!Array.isArray(g.n)||g.n.length!==3||g.n.some(n=>!Number.isInteger(n)||n<1)||!Array.isArray(g.lo)||g.lo.length!==3||g.lo.some(n=>!Number.isInteger(n))||!(g.cells instanceof Uint8Array)||g.cells.length!==g.n.reduce((a,b)=>a*b,1)||g.cells.length>2000000)throw Error('Invalid local residual hull.');
 const validMasks=x=>Array.isArray(x)&&x.length===prepared.frames.length&&x.every(r=>r?.mask instanceof Uint8Array&&r.mask.length===W*H&&typeof r.clipped==='boolean');
 if(!validMasks(before?.sourceMasks)||!validMasks(seed?.sourceMasks)||!validMasks(seed?.nominalMasks))throw Error('Invalid registered residual masks.');
 const evidence=V.prepare(prepared).evidence,views=prepared.frames.map((f,i)=>{
   const r=prepared.registered[i],a=before.sourceMasks[i],b=seed.sourceMasks[i],weight=evidence[i].weight;
   if(!weight||!r||r.clipped||a.clipped||b.clipped)return {id:f.pose.id,i,weight:0,status:'withheld',missingPixels:null,lostPixels:null,excessPixels:null};
   let missing=0,lost=0,excess=0;for(let j=0;j<W*H;j++){missing+=r.mask[j]&&!b.mask[j]?1:0;lost+=r.mask[j]&&a.mask[j]&&!b.mask[j]?1:0;excess+=!r.mask[j]&&b.mask[j]?1:0;}
   return {id:f.pose.id,i,weight,status:'measured',missingPixels:missing,lostPixels:lost,excessPixels:excess};
 }),active=views.filter(v=>v.weight&&v.missingPixels),dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0),
 project=(p,f)=>[Math.floor(f.ox+dot(p,f.u)*f.scale),Math.floor(f.oy-dot(p,f.v)*f.scale)],pixel=(p,f)=>{const [x,y]=project(p,f);return x>=0&&x<W&&y>=0&&y<H?y*W+x:-1;};
 const [nx,ny,nz]=g.n,at=(x,y,z)=>x>=0&&x<nx&&y>=0&&y<ny&&z>=0&&z<nz&&g.cells[(x*ny+y)*nz+z],bins=[new Map(),new Map(),new Map()];
 for(let x=0;x<nx;x++)for(let y=0;y<ny;y++)for(let z=0;z<nz;z++){
   if(!at(x,y,z)||at(x-1,y,z)&&at(x+1,y,z)&&at(x,y-1,z)&&at(x,y+1,z)&&at(x,y,z-1)&&at(x,y,z+1))continue;
   const p=[x+g.lo[0]+.5,y+g.lo[1]+.5,z+g.lo[2]+.5].map(n=>n*.5);
   if(p[2]<=0||p[1]<.5||p[0]<0||p[0]>L)continue;
   const canon=target.frontEnd==='left'?p[0]:L-p[0],hits=[];
   for(const v of active){
     if(v.id==='front'&&canon>L*.25||v.id==='rear'&&canon<L*.75)continue;
     const j=pixel(p,prepared.frames[v.i]);if(j<0||!prepared.registered[v.i].mask[j]||seed.sourceMasks[v.i].mask[j])continue;
     const lost=!!before.sourceMasks[v.i].mask[j];hits.push({id:v.id,weight:v.weight,lost});
   }
   // Do not hypothesize depth from only an oblique view.
   if(!hits.some(h=>h.weight===1))continue;
   const strength=hits.reduce((s,h)=>s+h.weight*(h.lost?3:1),0),region=Math.min(2,Math.floor(p[0]/L*3)),key=p.map(v=>Math.floor(v/policy.binStuds)).join(','),old=bins[region].get(key),row={position:p,region,strength:round(strength),views:hits.map(h=>h.id),lostViews:hits.filter(h=>h.lost).map(h=>h.id)};
   if(!old||row.strength>old.strength||row.strength===old.strength&&p[2]>old.position[2])bins[region].set(key,row);
 }
 const stations=[];
 for(const [region,bin] of bins.entries()){
   const pending=[...bin.values()],selected=[];
   while(pending.length&&selected.length<policy.stationsPerThird){
     const value=q=>q.strength+.2*(selected.length?Math.min(...selected.map(p=>Math.hypot(...p.position.map((v,i)=>v-q.position[i])))):0);
     pending.sort((a,b)=>value(b)-value(a)||b.position[2]-a.position[2]||a.position[0]-b.position[0]||a.position[1]-b.position[1]);
     const q=pending.shift();selected.push({...q,id:'residual-'+region+'-'+selected.length,feature:'residual-'+q.views.join('+')});
   }
   stations.push(...selected);
 }
 const report={schema:'technic-support-demand-v1',basis:'raw-fixed-view-missing-pixels-on-estimated-hull',views,stations,physicalFitCertified:false};
 // Fixed ROI sets; union overlapping windows to avoid repeated pixel weight.
 function window(ids){
   if(!Array.isArray(ids)||!ids.length||new Set(ids).size!==ids.length||ids.some(id=>!stations.some(s=>s.id===id)))throw Error('Unknown residual station.');
   const pixels=prepared.frames.map(()=>new Set());
   for(const s of stations.filter(q=>ids.includes(q.id)))for(const viewId of s.views){
     const v=views.find(q=>q.id===viewId),f=prepared.frames[v.i],r=Math.max(1,Math.ceil(policy.roiStuds*f.scale));
     for(const p of [s.position,[s.position[0],s.position[1],-s.position[2]]]){
       const [cx,cy]=project(p,f);for(let y=Math.max(0,cy-r);y<=Math.min(H-1,cy+r);y++)for(let x=Math.max(0,cx-r);x<=Math.min(W-1,cx+r);x++)pixels[v.i].add(y*W+x);
     }
   }
   const fixed=pixels.map(s=>Uint16Array.from([...s].sort((a,b)=>a-b)));
   function measure(masks){
     if(!validMasks(masks))throw Error('Invalid local score masks.');
     let intersection=0,union=0;for(const v of views){if(!fixed[v.i].length)continue;if(masks[v.i].clipped)return null;
       for(const j of fixed[v.i]){const a=prepared.registered[v.i].mask[j],b=masks[v.i].mask[j];intersection+=(a&&b?v.weight:0);union+=(a||b?v.weight:0);}
     }return union?round(100*intersection/union):null;
   }
   return visual=>({source:measure(visual.sourceMasks),nominal:measure(visual.nominalMasks)});
 }
 return {report,window};
}
// This additional gate cannot promote a trial rejected by the independent
// global, nominal, feature, chassis or hull acceptance checks.
function selectLocal(choice,measurements,minimum=.05){
 if(!Array.isArray(measurements)||measurements.length!==choice.candidates.length||new Set(measurements.map(m=>m.id)).size!==measurements.length||!Number.isFinite(minimum)||minimum<0)throw Error('Invalid local evidence family.');
 const candidates=choice.candidates.map(c=>{
   const m=measurements.find(x=>x.id===c.id);if(!m)throw Error('Missing local candidate evidence.');
   const valid=Number.isFinite(m.sourceGain)&&Number.isFinite(m.nominalGain)&&m.sourceGain>=minimum&&m.nominalGain>=minimum,ok=c.status==='external-cad-feature-improved-revision'&&valid;
   return {...c,localEvidence:m,status:ok?'external-cad-local-improved-revision':'withheld',reason:ok?null:c.reason||'Independent targeted-area gain was insufficient.'};
 });
 const winner=candidates.filter(c=>c.status==='external-cad-local-improved-revision').sort((a,b)=>b.featureGain-a.featureGain||b.actual.weightedIoUPercent-a.actual.weightedIoUPercent||a.parts-b.parts||a.id.localeCompare(b.id))[0];
 return {...choice,schema:'technic-cad-local-repair-choice-v1',candidates,preferredId:winner?.id??choice.parentId,improved:!!winner,physicalFitCertified:false};
}
// Every distinct fixed window must improve; a strong region cannot hide
// failure of another through a mean or a union-only score.
function selectCoordinated(choice,designs,measurements,minimum=.05){
 if(designs.length!==choice.candidates.length||measurements.length!==designs.length||new Set(measurements.map(m=>m.id)).size!==measurements.length||!Number.isFinite(minimum)||minimum<0)throw Error('Invalid coordinated evidence family.');
 const candidates=choice.candidates.map(c=>{
   const d=designs.find(x=>x.id===c.id),m=measurements.find(x=>x.id===c.id),repairs=d?.coordinatedRepairs;
   if(!Array.isArray(repairs)||repairs.length<2||repairs.length>3||!m||!Array.isArray(m.windows)||m.windows.length!==repairs.length||new Set(repairs.map(r=>r.region)).size!==repairs.length||new Set(m.windows.map(w=>w.patchId)).size!==repairs.length)throw Error('Missing coordinated window evidence.');
   for(const r of repairs){const w=m.windows.find(w=>w.patchId===r.patchId);if(!w||w.region!==r.region||JSON.stringify(w.stations)!==JSON.stringify(r.stations))throw Error('Coordinated window evidence changed.');}
   const valid=m.windows.every(w=>Number.isFinite(w.sourceGain)&&Number.isFinite(w.nominalGain)&&w.sourceGain>=minimum&&w.nominalGain>=minimum),ok=c.status==='external-cad-feature-improved-revision'&&valid;
   return {...c,coordinatedEvidence:m,status:ok?'external-cad-coordinated-improved-revision':'withheld',reason:ok?null:c.reason||'At least one independently rendered region lost its local gain.'};
 });
 const winner=candidates.filter(c=>c.status==='external-cad-coordinated-improved-revision').sort((a,b)=>b.featureGain-a.featureGain||b.actual.weightedIoUPercent-a.actual.weightedIoUPercent||a.parts-b.parts||a.id.localeCompare(b.id))[0];
 return {...choice,schema:'technic-cad-coordinated-repair-choice-v1',candidates,preferredId:winner?.id??choice.parentId,improved:!!winner,physicalFitCertified:false};
}
module.exports={demand,selectLocal,selectCoordinated,policy};
