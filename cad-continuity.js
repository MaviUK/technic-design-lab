// Fixed-reference longitudinal exterior continuity. This measures projected
// occupancy near observed silhouette edges, NOT a continuous 3D surface,
// glazing, sheet thickness, contact strength or physical buildability.
(function(root,factory){
 const local=typeof module==='object'&&module.exports,api=factory(local?require('./car-nine-view-evaluation'):root.TechnicNineViewEvaluation,local?require('./cad-feature-feedback'):root.TechnicCADFeatures,local?x=>require('node:crypto').createHash('sha256').update(x).digest('hex'):null);
 if(local)module.exports=api;else root.TechnicCADContinuity=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(N,Features,syncHash){
 'use strict';
const {WIDTH:W,HEIGHT:H}=N,round=n=>Math.round(n*1e4)/1e4||0,hash=x=>syncHash(JSON.stringify(x)),policy=Object.freeze({bandStuds:1.5,halfWindow:4,minimumPixels:24,minimumBinPixels:3,minimumGain:.25,minimumJoinGain:.15,maxOtherLoss:1.5,maxGapGrowth:1,maxTargets:2,stationsPerHalf:5,witnessRadius:1.25});
const scope='Independent fixed-projection upper silhouette and overhead edge coverage in adjacent longitudinal bins. A visual continuity proxy only, not a reconstructed surface, glass, panel seam, assembly access or physical fit.';
function prepareCore(prepared,plan){
 const lm=Features.landmarks(prepared,plan),L=lm.lengthStuds,canon=x=>lm.frontEnd==='left'?x:L-x,entries=[],tracks=[];
 for(const [i,f] of prepared.frames.entries()){
   const ref=prepared.registered[i];if(!['left','right','overhead'].includes(f.pose.id)||!ref||ref.clipped||!ref.mask.some(Boolean)||Math.abs(f.u[0])<.99)continue;
   const top=new Int16Array(W).fill(H),bottom=new Int16Array(W).fill(-1);
   for(let j=0;j<W*H;j++)if(ref.mask[j]){const x=j%W,y=Math.floor(j/W);top[x]=Math.min(top[x],y);bottom[x]=Math.max(bottom[x],y);}
   for(const edge of f.pose.id==='overhead'?['top','bottom']:['top']){
     const bins=Array.from({length:Math.ceil(L)},()=>[]);
     for(let x=0;x<W;x++){const at=canon((x+.5-f.ox)/(f.scale*f.u[0])),b=Math.floor(at);if(b<0||b>=bins.length||top[x]===H)continue;
       const row=edge==='top'?top[x]:bottom[x],sign=edge==='top'?1:-1;
       for(let d=0;d<=Math.ceil(policy.bandStuds*f.scale);d++){
         const y=row+d*sign,j=y*W+x;if(y>=0&&y<H&&ref.mask[j])bins[b].push(j);
       }
     }
     tracks.push({id:f.pose.id+'-'+edge,i,bins});
   }
 }
 const candidates=[{label:'front-cabin-rise',center:lm.frontRise?Math.round((lm.frontRise[0]+lm.frontRise[1])/2):Math.round(L/3)}, {label:'rear-cabin-transition',center:lm.rearRise?Math.round((lm.rearRise[0]+lm.rearRise[1])/2):Math.round(L*2/3)}, {label:'central-profile-join',center:Math.round(L/2)}];
 // Unsupported roof breaks remain generic profile joins, not inferred glass.
 if(!lm.frontRise)candidates[0].label='front-profile-join';if(!lm.rearRise)candidates[1].label='rear-profile-join';
 for(const q of candidates){
   const center=q.center;if(center<3||center>L-3||entries.some(e=>Math.abs(e.center-center)<4))continue;
   const lo=Math.max(0,center-policy.halfWindow),hi=Math.min(Math.ceil(L),center+policy.halfWindow),windowTracks=[];
   for(const t of tracks){
     const bins=t.bins.slice(lo,hi).map((pixels,k)=>({bin:k+lo,pixels})).filter(b=>b.pixels.length>=policy.minimumBinPixels);
     if(bins.filter(b=>b.bin<center).reduce((s,b)=>s+b.pixels.length,0)<policy.minimumPixels||bins.filter(b=>b.bin>=center).reduce((s,b)=>s+b.pixels.length,0)<policy.minimumPixels||!bins.some(b=>b.bin===center-1)||!bins.some(b=>b.bin===center))continue;
     windowTracks.push({...t,bins});
   }
   entries.push({id:q.label,center,lo,hi,tracks:windowTracks});
 }
 const entry=(e,tracks)=>({id:e.id,center:e.center,lo:e.lo,hi:e.hi,status:e.tracks.length?'measured-continuity-window':'withheld',tracks});
 const track=(t,referenceHash,bins)=>({id:t.id,view:prepared.frames[t.i].pose.id,referenceHash,bins});
 const bin=(b,roiHash)=>({bin:b.bin,target:b.pixels.length,roiHash});
 function manifestSync(){return entries.map(e=>entry(e,e.tracks.map(t=>track(t,syncHash(prepared.registered[t.i].mask),t.bins.map(b=>bin(b,hash(b.pixels)))))));}
 async function manifestAsync(){return Promise.all(entries.map(async e=>entry(e,await Promise.all(e.tracks.map(async t=>track(t,await Features.digest(prepared.registered[t.i].mask),await Promise.all(t.bins.map(async b=>bin(b,await Features.digest(JSON.stringify(b.pixels)))))))))));}
 function finish(manifest,specHash){
 const valid=x=>Array.isArray(x)&&x.length===prepared.frames.length&&x.every(q=>q?.mask instanceof Uint8Array&&q.mask.length===W*H&&typeof q.clipped==='boolean');
 function measure(e,rasters){
   if(!valid(rasters))throw Error('Invalid continuity camera family.');if(!e.tracks.length||e.tracks.some(t=>rasters[t.i].clipped))return null;
   const rows=e.tracks.map(t=>{
     const bins=t.bins.map(b=>{const overlap=b.pixels.reduce((s,j)=>s+Number(!!rasters[t.i].mask[j]),0);return {bin:b.bin,target:b.pixels.length,overlap,coverage:round(100*overlap/b.pixels.length)};});
     const halves=[bins.filter(b=>b.bin<e.center),bins.filter(b=>b.bin>=e.center)].map(bs=>({target:bs.reduce((s,b)=>s+b.target,0),overlap:bs.reduce((s,b)=>s+b.overlap,0)})).map(b=>({...b,coverage:round(100*b.overlap/b.target)}));
     const edges=[];let gap=0,longestGap=0,prev=null;
     for(const b of bins){if(prev&&b.bin===prev.bin+1)edges.push(Math.min(b.coverage,prev.coverage));else gap=0;if(b.coverage<25)gap++;else gap=0;longestGap=Math.max(longestGap,gap);prev=b;}
     return {id:t.id,bins,halves,adjacent:round(edges.reduce((s,n)=>s+n,0)/edges.length),longestGap};
   });
   const halves=[0,1].map(i=>{const target=rows.reduce((s,t)=>s+t.halves[i].target,0),overlap=rows.reduce((s,t)=>s+t.halves[i].overlap,0);return {target,overlap,coverage:round(100*overlap/target)};});
   return {halves,adjacent:round(rows.reduce((s,t)=>s+t.adjacent,0)/rows.length),longestGap:Math.max(...rows.map(t=>t.longestGap)),tracks:rows};
 }
 function assess(visual){return {specHash,windows:entries.map(e=>({id:e.id,source:measure(e,visual.sourceMasks),nominal:measure(e,visual.nominalMasks)})),physicalFitCertified:false};}
 function demandCore(target,before){
   const g=target?.grid;if(target.frontEnd!==lm.frontEnd||!['lengthStuds','widthStuds','heightStuds'].every(k=>target.dimensions[k]===prepared.target.dimensions[k])||!g||!Array.isArray(g.n)||g.n.length!==3||!g.n.every(n=>Number.isInteger(n)&&n>0)||!(g.cells instanceof Uint8Array)||g.cells.length!==g.n.reduce((a,b)=>a*b,1)||g.cells.length>2000000)throw Error('Invalid continuity hull.');
   const measured=assess(before),[nx,ny,nz]=g.n,at=(x,y,z)=>x>=0&&x<nx&&y>=0&&y<ny&&z>=0&&z<nz&&g.cells[(x*ny+y)*nz+z],dot=(a,b)=>a.reduce((s,n,i)=>s+n*b[i],0),ranked=[];
   for(const e of entries){
     const m=measured.windows.find(w=>w.id===e.id);if(!m.source||!m.nominal||[0,1].some(i=>m.source.halves[i].coverage>=99.99||m.nominal.halves[i].coverage>=99.99))continue;
     const bins=[new Map(),new Map()],rois=e.tracks.map(t=>({i:t.i,pixels:new Set(t.bins.flatMap(b=>b.pixels))}));
     for(let x=0;x<nx;x++)for(let y=0;y<ny;y++)for(let z=0;z<nz;z++){
       if(!at(x,y,z)||at(x-1,y,z)&&at(x+1,y,z)&&at(x,y-1,z)&&at(x,y+1,z)&&at(x,y,z-1)&&at(x,y,z+1))continue;
       const p=[x+g.lo[0]+.5,y+g.lo[1]+.5,z+g.lo[2]+.5].map(v=>v*.5),u=canon(p[0]);if(p[2]<=0||u<e.lo||u>=e.hi||p[1]<.5)continue;
       let strength=0;const views=new Set();
       for(const t of rois){const f=prepared.frames[t.i],px=Math.floor(f.ox+dot(p,f.u)*f.scale),py=Math.floor(f.oy-dot(p,f.v)*f.scale),j=py*W+px;
         if(px<0||px>=W||py<0||py>=H||!t.pixels.has(j))continue;
         const a=before.sourceMasks[t.i].mask[j],b=before.nominalMasks[t.i].mask[j];if(a&&b)continue;strength+=Number(!a)+Number(!b);views.add(f.pose.id);
       }
       if(!strength)continue;const half=u<e.center?0:1,key=p.map(v=>Math.floor(v/1.5)).join(','),old=bins[half].get(key);if(!old||strength>old.strength)bins[half].set(key,{position:p,strength,views:[...views]});
     }
     const halves=bins.map((b,i)=>{const stations=[],pending=[...b.values()];while(pending.length&&stations.length<policy.stationsPerHalf){const value=q=>q.strength+.2*(stations.length?Math.min(...stations.map(s=>Math.hypot(...s.position.map((v,j)=>v-q.position[j])))):0);pending.sort((a,b)=>value(b)-value(a)||a.position[0]-b.position[0]||b.position[1]-a.position[1]||b.position[2]-a.position[2]);stations.push({...pending.shift(),id:e.id+'-'+i+'-'+stations.length,half:i});}return stations;});
     if(halves.some(h=>!h.length))continue;
     ranked.push({id:e.id,center:e.center,lo:e.lo,hi:e.hi,stations:halves.flat(),residual:round(Math.min(...[0,1].map(i=>Math.min(100-m.source.halves[i].coverage,100-m.nominal.halves[i].coverage))))});
   }
   const targets=ranked.sort((a,b)=>b.residual-a.residual||a.id.localeCompare(b.id)).slice(0,policy.maxTargets);
   return {targets,measured};
 }
 function demandReport(targets,measured,repairHash){
   return {report:{schema:'technic-continuity-demand-v1',specHash,repairHash,targets,manifest,physicalFitCertified:false},assess,check:(after,id)=>decision(measured,after,[id]),baseline:measured};
 }
 function demand(target,before){if(!syncHash)throw Error('Use asynchronous continuity demand in the browser.');const {targets,measured}=demandCore(target,before);return demandReport(targets,measured,hash({specHash,targets,measured}));}
 async function demandAsync(target,before){const {targets,measured}=demandCore(target,before);return demandReport(targets,measured,await Features.digest(JSON.stringify({specHash,targets,measured})));}
 return {specHash,manifest,assess,demand,demandAsync,policy,scope};
 }
 return {manifestSync,manifestAsync,finish,key:manifest=>({lm,manifest,policy})};
}
function prepare(prepared,plan){if(!syncHash)throw Error('Use asynchronous continuity preparation in the browser.');const core=prepareCore(prepared,plan),manifest=core.manifestSync();return core.finish(manifest,hash(core.key(manifest)));}
async function prepareAsync(prepared,plan){const core=prepareCore(prepared,plan),manifest=await core.manifestAsync();return core.finish(manifest,await Features.digest(JSON.stringify(core.key(manifest))));}
function decision(before,after,ids,allowEmpty=false){
 if(!Array.isArray(before?.windows)||!Array.isArray(after?.windows)||typeof before.specHash!=='string'||!before.specHash||before.specHash!==after.specHash||new Set(before.windows.map(w=>w.id)).size!==before.windows.length||JSON.stringify(before.windows.map(w=>w.id))!==JSON.stringify(after.windows.map(w=>w.id))||!Array.isArray(ids)||!allowEmpty&&!ids.length||new Set(ids).size!==ids.length||ids.some(id=>!before.windows.some(w=>w.id===id&&w.source&&w.nominal)))throw Error('Invalid fixed continuity evidence.');
 const rows=[],reasons=[],finite=x=>Number.isFinite(x)&&x>=0&&x<=100;
 for(const a of before.windows){if(!a.source||!a.nominal)continue;const b=after.windows.find(w=>w.id===a.id),targeted=ids.includes(a.id);
   for(const mode of ['source','nominal']){
     const old=a[mode],next=b?.[mode];if(!next){reasons.push('Missing '+mode+' continuity '+a.id);continue;}
     if(old.halves.length!==2||next.halves.length!==2||!old.halves.every((h,i)=>h.target===next.halves[i].target&&finite(h.coverage)&&finite(next.halves[i].coverage))||!finite(old.adjacent)||!finite(next.adjacent)||!Number.isInteger(old.longestGap)||!Number.isInteger(next.longestGap)||JSON.stringify(old.tracks.map(t=>[t.id,t.bins.map(b=>[b.bin,b.target])]))!==JSON.stringify(next.tracks.map(t=>[t.id,t.bins.map(b=>[b.bin,b.target])])))throw Error('Continuity bin or coverage evidence changed.');
     const halves=old.halves.map((h,i)=>round(next.halves[i].coverage-h.coverage)),adjacent=round(next.adjacent-old.adjacent),gapGrowth=next.longestGap-old.longestGap;
     rows.push({id:a.id,mode,targeted,halves,adjacent,gapGrowth});
     if(targeted&&(halves.some(g=>g<policy.minimumGain)||adjacent<policy.minimumJoinGain))reasons.push('Both adjacent halves and their continuity must improve: '+a.id+' '+mode);
     if(!targeted&&(halves.some(g=>g<-policy.maxOtherLoss)||adjacent<-policy.maxOtherLoss))reasons.push('Protected exterior continuity lost: '+a.id+' '+mode);
     if(old.tracks.some((t,i)=>!t.halves.every((h,j)=>finite(h.coverage)&&finite(next.tracks[i].halves[j].coverage)&&h.target===next.tracks[i].halves[j].target)||!finite(t.adjacent)||!finite(next.tracks[i].adjacent)))throw Error('Invalid continuity track evidence.');
     if(old.tracks.some((t,i)=>t.halves.some((h,j)=>round(next.tracks[i].halves[j].coverage-h.coverage)<-policy.maxOtherLoss)||round(next.tracks[i].adjacent-t.adjacent)<-policy.maxOtherLoss))reasons.push('Individual silhouette track lost: '+a.id+' '+mode);
     if(gapGrowth>policy.maxGapGrowth||old.tracks.some((t,i)=>next.tracks[i].longestGap-t.longestGap>policy.maxGapGrowth))reasons.push('Projected gap run grew: '+a.id+' '+mode);
   }
 }
 return {ok:!reasons.length,rows,reason:reasons[0]??null,reasons,physicalFitCertified:false};
}
function preserve(before,after){return decision(before,after,[],true);}
return Object.freeze({prepare,prepareAsync,decision,preserve,policy,scope});
});
