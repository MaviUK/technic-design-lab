// Fixed orthogonal shoulder sectors outside the nominal tyre footprint.
// These are observed silhouette regions, not reconstructed fender surfaces.
const N=require('../car-nine-view-evaluation'),F=require('./cad-fixed-frame.cjs'),Features=require('./cad-feature-feedback.cjs');
const {WIDTH:W,HEIGHT:H}=N,round=n=>Math.round(n*1e4)/1e4||0,hash=x=>F.hash(JSON.stringify(x)),
 policy=Object.freeze({minimumPixels:20,innerClearanceStuds:.9,outerClearanceStuds:2.6,minAngle:15,maxAngle:165,stationsPerSector:5,maxTargets:2,minimumGain:.25,maxSideLoss:.35,maxOtherLoss:1.5});
const scope='Measured upper wheel-adjacent silhouette sectors beyond the nominal tyre radius and positioning allowance. Static visual geometry research only; cannot establish fender surface depth, genuine wheel-arch shape, steering travel, suspension, physical fit or strength.';
function prepare(prepared,plan){
 const lm=Features.landmarks(prepared,plan),{frontEnd,lengthStuds:L,wheelRadiusStuds:r,axles}=lm,inner=r+policy.innerClearanceStuds,outer=r+policy.outerClearanceStuds;
 const canon=x=>frontEnd==='left'?x:L-x,sector=(axle,x,y)=>{
   const dx=x-axle,dy=y-r,d=Math.hypot(dx,dy),angle=Math.atan2(dy,dx)*180/Math.PI;
   if(d<inner||d>outer||angle<policy.minAngle||angle>policy.maxAngle)return null;
   return angle>120?'leading':angle>=60?'crown':'trailing';
 };
 const entries=[];
 for(const [ai,role] of ['front','rear'].entries())for(const name of ['leading','crown','trailing']){
   const id=role+'-arch-'+name,axle=axles[ai],masks=[];
   for(const [i,f] of prepared.frames.entries()){
     const raw=prepared.registered[i];
     if(!['left','right'].includes(f.pose.id)||!raw||raw.clipped||!raw.mask.some(Boolean))continue;
     const indices=[];let support=0;
     for(let j=0;j<W*H;j++){
       const x=canon((j%W+.5-f.ox)/(f.scale*f.u[0])),y=(f.oy-Math.floor(j/W)-.5)/f.scale;
       if(sector(axle,x,y)!==name)continue;indices.push(j);support+=raw.mask[j];
     }
     if(support>=policy.minimumPixels)masks.push({i,view:f.pose.id,indices,reference:raw.mask,target:support});
   }
   entries.push({id,role,name,axle,masks});
 }
 const manifest=entries.map(e=>({id:e.id,role:e.role,sector:e.name,axle:e.axle,status:e.masks.length?'measured-arch-sector':'withheld',views:e.masks.map(m=>({id:m.view,targetPixels:m.target,roiHash:hash(m.indices),referenceHash:F.hash(m.reference)})),reason:e.masks.length?null:'Insufficient reviewed side silhouette outside nominal tyre footprint.'})),specHash=hash({lm,inner,outer,manifest});
 const valid=x=>Array.isArray(x)&&x.length===prepared.frames.length&&x.every(q=>q?.mask instanceof Uint8Array&&q.mask.length===W*H&&typeof q.clipped==='boolean');
 function measureMasks(entry,rasters){
   if(!valid(rasters))throw Error('Invalid arch camera family.');
   if(!entry.masks.length||entry.masks.some(m=>rasters[m.i].clipped))return null;
   let target=0,overlap=0,union=0,missing=0,excess=0;
   const views=entry.masks.map(m=>{
     let t=0,o=0,u=0,mi=0,ex=0;
     for(const j of m.indices){const a=m.reference[j],b=rasters[m.i].mask[j];t+=a;o+=a&&b?1:0;u+=a||b?1:0;mi+=a&&!b?1:0;ex+=!a&&b?1:0;}
     target+=t;overlap+=o;union+=u;missing+=mi;excess+=ex;
     return {id:m.view,iou:round(100*o/u),target:t,missing:mi,excess:ex};
   });
   return {iou:round(100*overlap/union),target,missing,excess,views};
 }
 function assess(visual){return {specHash,sectors:entries.map(e=>({id:e.id,role:e.role,source:measureMasks(e,visual.sourceMasks),nominal:measureMasks(e,visual.nominalMasks)})),physicalFitCertified:false};}
 function measure(id,visual){const e=entries.find(e=>e.id===id);if(!e)throw Error('Unknown fixed arch sector.');return {source:measureMasks(e,visual.sourceMasks)?.iou??null,nominal:measureMasks(e,visual.nominalMasks)?.iou??null};}
 function demand(target,before,allSectors=false){
   const g=target?.grid;
   if(target.frontEnd!==frontEnd||!['lengthStuds','widthStuds','heightStuds'].every(k=>target.dimensions[k]===prepared.target.dimensions[k])||!g||!Array.isArray(g.n)||g.n.length!==3||g.n.some(n=>!Number.isInteger(n)||n<1)||!Array.isArray(g.lo)||g.lo.length!==3||!g.lo.every(Number.isInteger)||!(g.cells instanceof Uint8Array)||g.cells.length!==g.n.reduce((a,b)=>a*b,1)||g.cells.length>2000000)throw Error('Arch demand target changed.');
   const measured=assess(before),ranked=measured.sectors.filter(s=>s.source&&s.nominal&&(s.source.missing+s.nominal.missing+s.source.excess+s.nominal.excess)>0).map(s=>({id:s.id,role:s.role,loss:0,residual:round(Math.max((s.source.missing+s.source.excess)/s.source.target,(s.nominal.missing+s.nominal.excess)/s.nominal.target)),incumbent:{source:s.source.iou,nominal:s.nominal.iou},seed:{source:s.source.iou,nominal:s.nominal.iou}})).sort((a,b)=>b.residual-a.residual||a.id.localeCompare(b.id));
   const chosen=allSectors?ranked:['front','rear'].map(role=>ranked.find(s=>s.role===role)).filter(Boolean).slice(0,policy.maxTargets);
   const [nx,ny,nz]=g.n,at=(x,y,z)=>x>=0&&x<nx&&y>=0&&y<ny&&z>=0&&z<nz&&g.cells[(x*ny+y)*nz+z],dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0);
   for(const t of chosen){
     const entry=entries.find(e=>e.id===t.id),masks=entry.masks.map(m=>({...m,roi:new Set(m.indices)})),bins=new Map();
     for(let x=0;x<nx;x++)for(let y=0;y<ny;y++)for(let z=0;z<nz;z++){
       if(!at(x,y,z)||at(x-1,y,z)&&at(x+1,y,z)&&at(x,y-1,z)&&at(x,y+1,z)&&at(x,y,z-1)&&at(x,y,z+1))continue;
       const p=[x+g.lo[0]+.5,y+g.lo[1]+.5,z+g.lo[2]+.5].map(v=>v*.5);
       if(p[2]<=0||sector(entry.axle,canon(p[0]),p[1])!==entry.name)continue;
       let strength=0;const views=[];
       for(const m of masks){const f=prepared.frames[m.i],px=Math.floor(f.ox+dot(p,f.u)*f.scale),py=Math.floor(f.oy-dot(p,f.v)*f.scale),j=py*W+px;
         if(px<0||px>=W||py<0||py>=H||!m.roi.has(j)||!m.reference[j])continue;
         const a=before.sourceMasks[m.i].mask[j],b=before.nominalMasks[m.i].mask[j];if(a&&b)continue;
         strength+=Number(!a)+Number(!b);views.push(m.view);
       }
       if(!strength)continue;
       const key=p.map(v=>Math.floor(v/1.5)).join(','),old=bins.get(key);
       if(!old||strength>old.strength||strength===old.strength&&p[2]>old.position[2])bins.set(key,{position:p,strength,views});
     }
     const pending=[...bins.values()],stations=[];
     while(pending.length&&stations.length<policy.stationsPerSector){
       const value=q=>q.strength+.2*(stations.length?Math.min(...stations.map(s=>Math.hypot(...q.position.map((v,i)=>v-s.position[i])))):0);
       pending.sort((a,b)=>value(b)-value(a)||b.position[2]-a.position[2]||a.position[0]-b.position[0]||a.position[1]-b.position[1]);
       stations.push({...pending.shift(),id:t.id+'-'+stations.length,feature:t.id});
     }
     t.stations=stations;
   }
   const repairHash=hash({specHash,targets:chosen,measured});
   return {report:{schema:allSectors?'technic-arch-segment-demand-v1':'technic-arch-compensation-v1',specHash,repairHash,targets:chosen,manifest,physicalFitCertified:false},measure,assess,check:(before,after,ids)=>decision(assess(before),assess(after),ids)};
 }
 return {specHash,manifest,measure,assess,demand,policy,scope};
}
function decision(before,after,ids,allowEmpty=false){
 if(!Array.isArray(before?.sectors)||!Array.isArray(after?.sectors)||new Set(before.sectors.map(s=>s.id)).size!==before.sectors.length||JSON.stringify(before.sectors.map(s=>s.id))!==JSON.stringify(after.sectors.map(s=>s.id))||before?.specHash!==after?.specHash||!Array.isArray(ids)||!allowEmpty&&!ids.length||ids.length>policy.maxTargets||new Set(ids).size!==ids.length||ids.some(id=>!before.sectors.some(s=>s.id===id&&s.source&&s.nominal)))throw Error('Invalid fixed arch evidence.');
 const windows=[],reasons=[];
 for(const old of before.sectors){
   if(!old.source||!old.nominal)continue;
   const next=after.sectors.find(s=>s.id===old.id),targeted=ids.includes(old.id);
   if(!next?.source||!next.nominal){reasons.push('Arch sector evidence unavailable: '+old.id);continue;}
   const gains={id:old.id,source:round(next.source.iou-old.source.iou),nominal:round(next.nominal.iou-old.nominal.iou),targeted};
   const finite=x=>Number.isFinite(x)&&x>=0&&x<=100;
   if(![old.source.iou,old.nominal.iou,next.source.iou,next.nominal.iou].every(finite))throw Error('Invalid arch sector score.');
   if(targeted&&(gains.source<policy.minimumGain||gains.nominal<policy.minimumGain))reasons.push('Target arch sector failed dual gain: '+old.id);
   if(!targeted&&(gains.source<-policy.maxOtherLoss||gains.nominal<-policy.maxOtherLoss))reasons.push('Other arch sector regressed: '+old.id);
   for(const k of ['source','nominal']){if(old[k].target!==next[k].target||JSON.stringify(old[k].views.map(v=>[v.id,v.target]))!==JSON.stringify(next[k].views.map(v=>[v.id,v.target])))throw Error('Arch side membership changed.');for(const v of old[k].views){const q=next[k].views.find(x=>x.id===v.id);if(!finite(v.iou)||!finite(q?.iou)||q.iou+policy.maxSideLoss+1e-6<v.iou)reasons.push('Reviewed side arch sector regressed: '+old.id+'/'+v.id+'/'+k);}}
   windows.push(gains);
 }
 const focused=windows.filter(w=>w.targeted);
 return {ok:reasons.length===0&&focused.length===ids.length,minimumGain:focused.length?Math.min(...focused.flatMap(w=>[w.source,w.nominal])):null,windows,reason:reasons[0]??null,physicalFitCertified:false};
}
function preserve(before,after){return decision(before,after,[],true);}
function select(choice,designs,measurements,report,before){
 if(!Array.isArray(designs)||!Array.isArray(measurements)||designs.length!==choice.candidates.length||measurements.length!==designs.length||new Set(measurements.map(m=>m.id)).size!==measurements.length||report.schema!=='technic-arch-compensation-v1'||before.specHash!==report.specHash)throw Error('Invalid arch selection evidence.');
 const allowed=report.targets.map(t=>t.id),candidates=choice.candidates.map(c=>{
   const d=designs.find(q=>q.id===c.id),m=measurements.find(q=>q.id===c.id),ids=d?.arch?.targetIds;
   if(!d||!m||d.arch.repairHash!==report.repairHash||m.repairHash!==report.repairHash||m.parentId!==choice.parentId||m.basis!=='verified-leocad-fixed-arch-sectors-and-nominal'||!Array.isArray(ids)||ids.some(id=>!allowed.includes(id))||JSON.stringify(ids)!==JSON.stringify(m.targetIds))throw Error('Mismatched independent arch evidence.');
   const gate=decision(before,m.after,ids),ok=c.status==='external-cad-feature-improved-revision'&&gate.ok;
   return {...c,archDecision:gate,status:ok?'external-cad-arch-improved-revision':'withheld',reason:ok?null:c.reason||gate.reason||'Arch evidence failed.'};
 });
 const winner=candidates.filter(c=>c.status==='external-cad-arch-improved-revision').sort((a,b)=>Number(b.archDecision.windows.filter(w=>w.targeted).length)-Number(a.archDecision.windows.filter(w=>w.targeted).length)||b.archDecision.minimumGain-a.archDecision.minimumGain||b.actual.weightedIoUPercent-a.actual.weightedIoUPercent||a.id.localeCompare(b.id))[0];
 return {...choice,schema:'technic-cad-arch-choice-v1',preferredId:winner?.id??choice.parentId,improved:!!winner,candidates,physicalFitCertified:false};
}
module.exports={prepare,decision,preserve,select,policy,scope};
