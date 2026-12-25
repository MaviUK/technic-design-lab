// Explicit vehicle landmark/outline ROIs. No material, glass, light or
// surface-semantic recognition is claimed from an occupancy silhouette.
(function(root,factory){
 const local=typeof module==='object'&&module.exports,api=factory(root,local?require('./car-nine-view-evaluation'):root.TechnicNineViewEvaluation,local?x=>require('node:crypto').createHash('sha256').update(x).digest('hex'):null);
 if(local)module.exports=api;else root.TechnicCADFeatures=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(root,N,hash){
'use strict';
const {WIDTH:W,HEIGHT:H}=N,round=n=>Math.round(n*10000)/10000||0,clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
async function digest(data){
 if(!root.crypto?.subtle)throw Error('WebCrypto is required for browser feature identity.');
 const bytes=await root.crypto.subtle.digest('SHA-256',typeof data==='string'?new TextEncoder().encode(data):data);
 return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
}
const policy=Object.freeze({minimumPixels:32,transitionMinRiseStuds:1,transitionMinHeightFraction:.12,transitionMaxLengthFraction:.35,outlineBandStuds:1.25,focusLimit:3,minimumFeatureGain:.25,maxFocusLoss:1.5,maxOtherLoss:2.5,objectiveWeight:.65});
const scope='Source-registered geometric feature regions only: upper wheel-arch shoulder vicinity, bonnet/deck/roof outline, estimated roof rises, plan taper and front/rear end occupancy. No glass, lamp, material, concavity or exact arch shape recognition; no buildability certification.';
function landmarks(prepared,plan){
 const {target}=prepared,{lengthStuds:L,widthStuds:B,heightStuds:H}=target.dimensions,d=plan?.dimensions,w=plan?.wheelProposal,stations=plan?.target?.stations;
 if(!d||d.lengthStuds!==L||d.overallWidthStuds!==B||!Number.isFinite(d.heightStuds)||Math.abs(d.heightStuds-H)>.02||plan.source?.frontEnd!==target.frontEnd||!Array.isArray(d.axlesStuds)||d.axlesStuds.length!==2||!d.axlesStuds.every(x=>Number.isFinite(x)&&x>0&&x<L)||d.axlesStuds[1]<=d.axlesStuds[0]||!Number.isFinite(w?.radiusStuds)||w.radiusStuds<=0||w.radiusStuds>L/4||!Array.isArray(stations)||stations.length!==L+1||!stations.every((s,i)=>s.x===i&&Number.isFinite(s.top)&&s.top>=0&&s.top<=H+.1))throw Error('Feature landmarks must match the independent target scale.');
 const canonical=x=>target.frontEnd==='left'?x:L-x,axles=d.axlesStuds.map(canonical).sort((a,b)=>a-b),profile=stations.map(s=>s.top);
 if(target.frontEnd==='right')profile.reverse();
 const smooth=profile.map((v,i)=>(profile[Math.max(0,i-1)]+v+profile[Math.min(L,i+1)])/3),
   median=a=>{const b=a.slice().sort((x,y)=>x-y);return b[Math.floor(b.length/2)];},peak=median(smooth.slice(Math.floor(L*.3),Math.ceil(L*.7)+1).sort((a,b)=>b-a).slice(0,Math.max(2,Math.ceil(L*.12))));
 function rise(values){
  const end=median(values.slice(0,Math.max(2,Math.ceil(L*.16)))),delta=peak-end;
  if(delta<Math.max(policy.transitionMinRiseStuds,H*policy.transitionMinHeightFraction))return null;
  const start=values.findIndex((v,i)=>i<=L*.5&&v>=end+.2*delta),finish=values.findIndex((v,i)=>i>=start&&i<=L*.6&&v>=end+.8*delta);
  if(start<0||finish-start<1||finish-start>L*policy.transitionMaxLengthFraction||values.slice(start,finish+1).some((v,i,a)=>i&&v+.35<a[i-1]))return null;
  return [start,finish];
 }
 const frontRise=rise(smooth),reverseRise=rise(smooth.slice().reverse()),rearRise=reverseRise?[L-reverseRise[1],L-reverseRise[0]]:null;
 return {lengthStuds:L,widthStuds:B,heightStuds:H,frontEnd:target.frontEnd,axles,wheelRadiusStuds:w.radiusStuds,frontRise,rearRise,peakStuds:round(peak)};
}
function prepareCore(prepared,plan){
 const lm=landmarks(prepared,plan),{lengthStuds:L,heightStuds:h,widthStuds:w,frontEnd,axles,wheelRadiusStuds:r,frontRise,rearRise}=lm;
 const sideIds=['left','right'],available=new Map();
 for(const [i,f] of prepared.frames.entries()){
  const reg=prepared.registered[i];if(!f.pose.oblique&&reg&&!reg.clipped&&reg.mask.some(Boolean))available.set(f.pose.id,{f,reg,i});
 }
 const xWorld=(px,f)=>(px+.5-f.ox)/(f.scale*f.u[0]),forward=x=>frontEnd==='left'?x:L-x;
 const getBounds=mask=>{const top=new Int16Array(W).fill(H),bottom=new Int16Array(W).fill(-1);for(let j=0;j<mask.length;j++)if(mask[j]){const x=j%W,y=Math.floor(j/W);top[x]=Math.min(top[x],y);bottom[x]=Math.max(bottom[x],y);}return {top,bottom};};
 const entries=[];
 function zone(id,label,basis,views,predicate){
  const masks=[];
  for(const key of views){
   const a=available.get(key);if(!a)continue;
   const {f,reg,i}=a,bounds=getBounds(reg.mask),mask=new Uint8Array(W*H),indices=[];let support=0;
   for(let j=0;j<mask.length;j++){
    const px=j%W,py=Math.floor(j/W),x=key==='left'||key==='right'||key==='overhead'?forward(xWorld(px,f)):null,y=(f.oy-py-.5)/f.scale,z=(px+.5-f.ox)/f.scale;
    if(predicate({px,py,x,y,z,f,bounds,key})){mask[j]=1;indices.push(j);support+=reg.mask[j];}
   }
   if(support>=policy.minimumPixels)masks.push({i,view:key,mask,indices,reference:reg.mask,target:support});
  }
  entries.push({id,label,basis,masks,status:masks.length?'measurable-outline-region':'withheld',reason:masks.length?null:'Insufficient registered reference support for this region.'});
 }
 function withheld(id,label,reason){entries.push({id,label,basis:'profile-landmark',masks:[],status:'withheld',reason});}
 const upper=(q,lo,hi)=>q.x>=lo&&q.x<=hi&&q.bounds.top[q.px]<H&&Math.abs(q.py+.5-q.bounds.top[q.px]-.5)<=q.f.scale*policy.outlineBandStuds;
 for(const [i,name] of ['front','rear'].entries()){
  const axle=axles[i];zone(name+'-arch-shoulder',name+' wheel-arch shoulder vicinity','measured axle + upper annular region',sideIds,q=>{
   const dy=q.y-r,dx=q.x-axle,d=Math.hypot(dx,dy);return dy>=.15&&d>=r-.1&&d<=r+1.6;
  });
 }
 const frontEndAt=frontRise?frontRise[0]:Math.min(L*.24,axles[0]),rearEndAt=rearRise?rearRise[1]:Math.max(L*.76,axles[1]);
 zone('bonnet-outline','Front bonnet/upper nose outline','upper side contour band',sideIds,q=>upper(q,0,frontEndAt));
 zone('deck-outline','Rear deck/upper tail outline','upper side contour band',sideIds,q=>upper(q,rearEndAt,L));
 if(frontRise)zone('windscreen-rise','Front cabin rise / windscreen vicinity','estimated roof-rise contour, not glazing',sideIds,q=>upper(q,frontRise[0]-.5,frontRise[1]+.5));
 else withheld('windscreen-rise','Front cabin rise / windscreen vicinity','No distinct supported rise in upper station profile; glass cannot be inferred.');
 if(rearRise)zone('rear-window-rise','Rear cabin transition / rear-window vicinity','estimated roof transition, not glazing',sideIds,q=>upper(q,rearRise[0]-.5,rearRise[1]+.5));
 else withheld('rear-window-rise','Rear cabin transition / rear-window vicinity','No distinct supported rear transition in upper station profile.');
 const roofLo=frontRise?frontRise[1]:L*.3,roofHi=rearRise?rearRise[0]:L*.7;
 if(roofHi-roofLo>=2)zone('roof-outline','Central roof outline','upper side contour band',sideIds,q=>upper(q,roofLo,roofHi));
 else withheld('roof-outline','Central roof outline','No distinct supported central roof interval.');
 for(const name of ['front','rear']){
  zone(name+'-plan-taper',name+' overhead taper','actual overhead contour band',['overhead'],q=>{
   const within=name==='front'?q.x>=-1&&q.x<=L*.25:q.x>=L*.75&&q.x<=L+1;
   return within&&q.bounds.top[q.px]<H&&Math.min(Math.abs(q.py-q.bounds.top[q.px]),Math.abs(q.py-q.bounds.bottom[q.px]))<=q.f.scale*policy.outlineBandStuds;
  });
  for(const [band,lo,hi] of [['lower',0,h*.56],['upper',h*.56,h+1]])zone(name+'-'+band+'-profile',name+' '+band+' end profile','direct end-view occupancy; not depth resolved',[name],q=>q.y>=lo&&q.y<hi&&Math.abs(q.z)<=w/2+1);
 }
 const baseEntry=e=>({id:e.id,label:e.label,basis:e.basis,status:e.status,reason:e.reason});
 function manifestSync(){return entries.map(e=>({...baseEntry(e),views:e.masks.map(m=>({view:m.view,targetPixels:m.target,roiHash:hash(m.mask),referenceHash:hash(m.reference)}))}));}
 async function manifestAsync(){return Promise.all(entries.map(async e=>({...baseEntry(e),views:await Promise.all(e.masks.map(async m=>({view:m.view,targetPixels:m.target,roiHash:await digest(m.mask),referenceHash:await digest(m.reference)})))})));}
 function finish(manifest,specHash){
 function assess(rasters){
  if(!Array.isArray(rasters)||rasters.length!==prepared.frames.length)throw Error('Invalid feature camera family.');
  const regions=entries.map(e=>{
   let target=0,built=0,overlap=0;const views=[];
   for(const m of e.masks){
    const actual=rasters[m.i];if(!actual||actual.clipped||!(actual.mask instanceof Uint8Array)||actual.mask.length!==W*H){views.push({view:m.view,valid:false});continue;}
    let t=0,b=0,o=0;
    for(const j of m.indices){const a=m.reference[j],v=actual.mask[j];t+=a;b+=v;o+=a&&v?1:0;}
    target+=t;built+=b;overlap+=o;views.push({view:m.view,valid:true,target:t,built:b,overlap:o});
   }
   const valid=e.masks.length>0&&views.every(v=>v.valid)&&target>0;
   return {id:e.id,label:e.label,basis:e.basis,status:valid?'measured-outline-region':'withheld',reason:valid?null:e.reason||'One or more feature views clipped or unavailable.',views,targetPixels:valid?target:null,missingPixels:valid?target-overlap:null,excessPixels:valid?built-overlap:null,iouPercent:valid?round(100*overlap/(target+built-overlap)):null};
  });
  return {specHash,regions,physicalFitCertified:false,scope};
 }
 // Lift missing measured outline pixels back onto the independent maximal
 // hull. These are desired support vicinities, not recovered 3D points.
 // End-only depth is withheld except on its canonical terminal hull quarter.
 function supportDemand(target,actual,ids){
  if(!target?.grid||target.frontEnd!==frontEnd||!['lengthStuds','widthStuds','heightStuds'].every(k=>target.dimensions?.[k]===prepared.target.dimensions[k])||!Array.isArray(actual)||actual.length!==prepared.frames.length||!Array.isArray(ids)||ids.length>policy.focusLimit||new Set(ids).size!==ids.length)throw Error('Invalid support demand target.');
  const g=target.grid;if(!Array.isArray(g.n)||g.n.length!==3||g.n.some(n=>!Number.isInteger(n)||n<1)||!Array.isArray(g.lo)||g.lo.length!==3||g.lo.some(n=>!Number.isInteger(n))||!(g.cells instanceof Uint8Array)||g.cells.length!==g.n.reduce((a,b)=>a*b,1)||g.cells.length>2000000)throw Error('Invalid support demand hull.');
  const [nx,ny,nz]=g.n,at=(x,y,z)=>x>=0&&x<nx&&y>=0&&y<ny&&z>=0&&z<nz&&g.cells[(x*ny+y)*nz+z],dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0);
  const active=ids.map(id=>{const e=entries.find(q=>q.id===id);if(!e)throw Error('Unknown support region.');return {id,views:e.masks.filter(m=>actual[m.i]&&!actual[m.i].clipped&&actual[m.i].mask?.length===W*H),bins:new Map()};});
  for(let x=0;x<nx;x++)for(let y=0;y<ny;y++)for(let z=0;z<nz;z++){
   if(!at(x,y,z))continue;
   const p=[x+g.lo[0]+.5,y+g.lo[1]+.5,z+g.lo[2]+.5].map(v=>v*.5);
   if(p[2]<=0||p[1]<.5||at(x+1,y,z)&&at(x-1,y,z)&&at(x,y+1,z)&&at(x,y,z+1))continue;
   const canonical=frontEnd==='left'?p[0]:L-p[0],pixel=prepared.frames.map(f=>{const px=Math.floor(f.ox+dot(p,f.u)*f.scale),py=Math.floor(f.oy-dot(p,f.v)*f.scale);return px>=0&&px<W&&py>=0&&py<H?py*W+px:-1;});
   for(const e of active){
    const hits=e.views.filter(m=>{const j=pixel[m.i];return j>=0&&m.mask[j]&&m.reference[j]&&!actual[m.i].mask[j]&&(m.view!=='front'||canonical<=L*.25)&&(m.view!=='rear'||canonical>=L*.75);});
    if(!hits.length)continue;
    // 2-stud cells preserve separation; prefer the actual outer side of
    // the symmetric estimate and corroborating missing projections.
    const key=p.map(v=>Math.floor(v/2)).join(','),point={position:p,views:hits.map(m=>m.view),strength:hits.length},old=e.bins.get(key);
    if(!old||point.strength>old.strength||point.strength===old.strength&&p[2]>old.position[2])e.bins.set(key,point);
   }
  }
  const regions=active.map(e=>{
   const all=[...e.bins.values()].sort((a,b)=>b.strength-a.strength||b.position[2]-a.position[2]||a.position[0]-b.position[0]||b.position[1]-a.position[1]),chosen=[];
   // Spatially spread station hypotheses rather than sample one huge void.
   while(all.length&&chosen.length<5){
    const distance=q=>chosen.length?Math.min(...chosen.map(p=>Math.hypot(...q.position.map((v,i)=>v-p.position[i])))):0;
    all.sort((a,b)=>(b.strength+.2*distance(b))-(a.strength+.2*distance(a))||b.position[2]-a.position[2]||a.position[0]-b.position[0]);
    chosen.push(all.shift());
   }
   return {id:e.id,status:chosen.length?'estimated-support-demand':'withheld',reason:chosen.length?null:'No missing source-supported hull-boundary samples.',binCount:e.bins.size,stations:chosen.map((q,i)=>({...q,id:e.id+'-'+i,feature:e.id}))};
  });
  return {schema:'technic-support-demand-v1',specHash,regions,stations:regions.flatMap(r=>r.stations),physicalFitCertified:false};
 }
 // Fixed feature-specific compensation measurements. Select repair targets
 // from independent seed/incumbent masks, not from any proposed new design.
 function compensation(target,before,seed){
  if(target.frontEnd!==frontEnd||!['lengthStuds','widthStuds','heightStuds'].every(k=>target.dimensions[k]===prepared.target.dimensions[k]))throw Error('Compensation target changed.');
  const allowed=['bonnet-outline','deck-outline','roof-outline','windscreen-rise','rear-window-rise','front-plan-taper','rear-plan-taper'];
  const regions=entries.filter(e=>allowed.includes(e.id)&&e.masks.length).map(e=>({id:e.id,masks:e.masks}));
  const top=available.get('overhead');if(top)regions.push({id:'overhead',masks:[{i:top.i,view:'overhead',indices:Array.from({length:W*H},(_,i)=>i),reference:top.reg.mask,target:top.reg.mask.reduce((a,b)=>a+b,0)}]});
  const valid=x=>Array.isArray(x)&&x.length===prepared.frames.length&&x.every(r=>r?.mask instanceof Uint8Array&&r.mask.length===W*H&&typeof r.clipped==='boolean');
  for(const v of [before,seed])if(!valid(v.sourceMasks)||!valid(v.nominalMasks))throw Error('Invalid compensation camera family.');
  function one(masks,r){
   if(!valid(masks)||r.masks.some(m=>masks[m.i].clipped))return null;
   let t=0,b=0,o=0;for(const m of r.masks)for(const j of m.indices){const a=m.reference[j],v=masks[m.i].mask[j];t+=a;b+=v;o+=a&&v?1:0;}
   if(t<policy.minimumPixels)return null;
   return {iou:round(100*o/(t+b-o)),target:t,missing:t-o,excess:b-o};
  }
  function measure(id,v){
   const r=regions.find(q=>q.id===id);if(!r)throw Error('Unknown compensation target.');
   const a=one(v.sourceMasks,r),b=one(v.nominalMasks,r);return {source:a?.iou??null,nominal:b?.iou??null};
  }
  const list=regions.flatMap(r=>{
   const p=one(before.sourceMasks,r),pn=one(before.nominalMasks,r),s=one(seed.sourceMasks,r),sn=one(seed.nominalMasks,r);
   if(!p||!pn||!s||!sn||s.missing+s.excess+sn.missing+sn.excess===0)return [];
   const loss=Math.max(0,p.iou-s.iou,pn.iou-sn.iou),residual=Math.max((s.missing+s.excess)/s.target,(sn.missing+sn.excess)/sn.target);
   return [{id:r.id,loss:round(loss),residual:round(residual),incumbent:{source:p.iou,nominal:pn.iou},seed:{source:s.iou,nominal:sn.iou},missing:s.missing,excess:s.excess}];
  });
  const rank=list.slice().sort((a,b)=>b.loss-a.loss||b.residual-a.residual||a.id.localeCompare(b.id)),weak=list.slice().sort((a,b)=>b.residual-a.residual||b.loss-a.loss||a.id.localeCompare(b.id)),chosen=[...new Set([rank[0],weak[0],...rank].filter(Boolean))].slice(0,2);
  // Lift missing pixels to the estimated hull; use fixed exact ROIs rather
  // than a new rectangular proxy. Mirrored side hypotheses only.
  const g=target.grid;
  if(!g||!Array.isArray(g.n)||g.n.some(n=>!Number.isInteger(n)||n<1)||!Array.isArray(g.lo)||g.lo.length!==3||!g.lo.every(Number.isInteger)||!(g.cells instanceof Uint8Array)||g.cells.length!==g.n.reduce((a,b)=>a*b,1)||g.cells.length>2000000)throw Error('Invalid compensation hull.');
  const [nx,ny,nz]=g.n,at=(x,y,z)=>x>=0&&x<nx&&y>=0&&y<ny&&z>=0&&z<nz&&g.cells[(x*ny+y)*nz+z],dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0);
  for(const entry of chosen){
   const r=regions.find(q=>q.id===entry.id),active=r.masks.map(m=>({...m,roi:new Set(m.indices)})),bins=new Map();
   for(let x=0;x<nx;x++)for(let y=0;y<ny;y++)for(let z=0;z<nz;z++){
    if(!at(x,y,z)||at(x-1,y,z)&&at(x+1,y,z)&&at(x,y-1,z)&&at(x,y+1,z)&&at(x,y,z-1)&&at(x,y,z+1))continue;
    const p=[x+g.lo[0]+.5,y+g.lo[1]+.5,z+g.lo[2]+.5].map(v=>v*.5);
    if(p[2]<=0||p[1]<.5||p[0]<0||p[0]>L)continue;
    let strength=0;const views=[];
    for(const m of active){const f=prepared.frames[m.i],px=Math.floor(f.ox+dot(p,f.u)*f.scale),py=Math.floor(f.oy-dot(p,f.v)*f.scale),j=py*W+px;if(px<0||px>=W||py<0||py>=H||!m.roi.has(j)||!m.reference[j])continue;
     const a=seed.sourceMasks[m.i].mask[j],b=seed.nominalMasks[m.i].mask[j];if(a&&b)continue;
     strength+=Number(!a)+Number(!b)+2*Number(!a&&before.sourceMasks[m.i].mask[j])+2*Number(!b&&before.nominalMasks[m.i].mask[j]);views.push(m.view);
    }
    if(!strength)continue;const key=p.map(v=>Math.floor(v/2)).join(','),old=bins.get(key);
    if(!old||strength>old.strength||strength===old.strength&&p[2]>old.position[2])bins.set(key,{position:p,strength,views});
   }
   const pending=[...bins.values()],stations=[];
   while(pending.length&&stations.length<5){const value=q=>q.strength+.2*(stations.length?Math.min(...stations.map(s=>Math.hypot(...s.position.map((v,i)=>v-q.position[i])))):0);pending.sort((a,b)=>value(b)-value(a)||b.position[2]-a.position[2]||a.position[0]-b.position[0]||a.position[1]-b.position[1]);stations.push({...pending.shift(),id:entry.id+'-'+stations.length,feature:entry.id});}
   entry.stations=stations;
  }
  if(!hash)throw Error('Fixed compensation export requires the separate Node CAD verifier.');
  const repairHash=hash(JSON.stringify({specHash,targets:chosen}));
  return {report:{schema:'technic-feature-compensation-v1',specHash,repairHash,targets:chosen,physicalFitCertified:false},measure};
 }
 return {specHash,landmarks:lm,manifest,assess,supportDemand,compensation,policy,scope};
 }
 return {lm,manifestSync,manifestAsync,finish};
}
function prepare(prepared,plan){
 if(!hash)throw Error('Use asynchronous browser feature preparation.');
 const core=prepareCore(prepared,plan),manifest=core.manifestSync();return core.finish(manifest,hash(JSON.stringify({lm:core.lm,manifest})));
}
async function prepareAsync(prepared,plan){
 const core=prepareCore(prepared,plan),manifest=await core.manifestAsync();return core.finish(manifest,await digest(JSON.stringify({lm:core.lm,manifest})));
}
function focus(summary){
 return summary.regions.filter(r=>r.status==='measured-outline-region'&&r.targetPixels>=policy.minimumPixels).map(r=>({id:r.id,priority:round((r.missingPixels+r.excessPixels)/r.targetPixels),iouPercent:r.iouPercent})).sort((a,b)=>b.priority-a.priority||a.iouPercent-b.iouPercent||a.id.localeCompare(b.id)).slice(0,policy.focusLimit);
}
function focusScore(summary,ids){
 const selected=ids.map(id=>summary.regions.find(r=>r.id===id));
 return selected.length&&selected.every(q=>q?.status==='measured-outline-region'&&Number.isFinite(q.iouPercent))?round(selected.reduce((s,q)=>s+q.iouPercent,0)/selected.length):null;
}
function decision(before,after,ids){
 if(!before||!after||before.specHash!==after.specHash||!ids.length)return {ok:false,gain:null,reason:'Feature reference mismatch or no measurable landmarks.'};
 const a=focusScore(before,ids),b=focusScore(after,ids),gain=a===null||b===null?null:round(b-a);
 if(gain===null||gain<policy.minimumFeatureGain)return {ok:false,gain,reason:'Targeted feature overlap did not improve enough.'};
 for(const r of before.regions.filter(r=>r.status==='measured-outline-region')){
  const next=after.regions.find(x=>x.id===r.id);
  if(next?.status!=='measured-outline-region'||next.iouPercent+(ids.includes(r.id)?policy.maxFocusLoss:policy.maxOtherLoss)+1e-6<r.iouPercent)return {ok:false,gain,reason:'Measured feature regressed: '+r.id};
 }
 return {ok:true,gain,reason:null};
}
// Independently measured fixed target improvement is additional to the
// unchanged incumbent global, feature, orthogonal, chassis and hull gates.
function selectCompensation(choice,designs,measurements,minimum=.25){
 if(!Number.isFinite(minimum)||minimum<0||designs.length!==choice.candidates.length||measurements.length!==designs.length||new Set(measurements.map(x=>x.id)).size!==designs.length)throw Error('Invalid compensation evidence family.');
 const candidates=choice.candidates.map(c=>{
  const d=designs.find(x=>x.id===c.id),m=measurements.find(x=>x.id===c.id);
  if(!d||!m||m.basis!=='verified-leocad-fixed-feature-and-nominal'||d.seedId!==m.seedId||d.compensation.id!==m.targetId||d.compensation.repairHash!==m.repairHash)throw Error('Mismatched fixed compensation evidence.');
  const gain=(a,b)=>[a,b].every(x=>Number.isFinite(x)&&x>=0&&x<=100)?round(b-a):null,sourceGain=gain(m.before?.source,m.after?.source),nominalGain=gain(m.before?.nominal,m.after?.nominal),
   ok=c.status==='external-cad-feature-improved-revision'&&Number.isFinite(sourceGain)&&Number.isFinite(nominalGain)&&sourceGain>=minimum&&nominalGain>=minimum;
  return {...c,compensationEvidence:{...m,sourceGain,nominalGain},status:ok?'external-cad-feature-compensation-improved-revision':'withheld',reason:ok?null:c.reason||'Fixed target did not improve independently on both geometry bases.'};
 });
 const winner=candidates.filter(c=>c.status==='external-cad-feature-compensation-improved-revision').sort((a,b)=>b.featureGain-a.featureGain||b.actual.weightedIoUPercent-a.actual.weightedIoUPercent||a.parts-b.parts||a.id.localeCompare(b.id))[0];
 return {...choice,schema:'technic-cad-feature-compensation-choice-v1',candidates,preferredId:winner?.id??choice.parentId,improved:!!winner,physicalFitCertified:false};
}
// All fixed target windows must clear the verified dual gain separately.
function selectJointCompensation(choice,designs,measurements,minimum=.25){
 if(!Number.isFinite(minimum)||minimum<0||designs.length!==choice.candidates.length||measurements.length!==designs.length||new Set(measurements.map(x=>x.id)).size!==designs.length)throw Error('Invalid joint feature evidence family.');
 const gain=(a,b)=>[a,b].every(x=>Number.isFinite(x)&&x>=0&&x<=100)?round(b-a):null;
 const candidates=choice.candidates.map(c=>{
  const d=designs.find(x=>x.id===c.id),m=measurements.find(x=>x.id===c.id),ids=d?.joint?.targetIds;
  if(!d||!m||m.basis!=='verified-leocad-joint-fixed-feature-and-nominal'||d.seedId!==m.seedId||d.joint.repairHash!==m.repairHash||!Array.isArray(ids)||ids.length!==2||new Set(ids).size!==2||!Array.isArray(m.windows)||m.windows.length!==2||new Set(m.windows.map(w=>w.id)).size!==2||ids.some(id=>!m.windows.some(w=>w.id===id)))throw Error('Mismatched joint feature evidence.');
  const windows=m.windows.map(w=>({...w,sourceGain:gain(w.before?.source,w.after?.source),nominalGain:gain(w.before?.nominal,w.after?.nominal)}));
  const ok=c.status==='external-cad-feature-improved-revision'&&windows.every(w=>Number.isFinite(w.sourceGain)&&Number.isFinite(w.nominalGain)&&w.sourceGain>=minimum&&w.nominalGain>=minimum);
  return {...c,jointFeatureEvidence:{...m,windows},status:ok?'external-cad-joint-feature-improved-revision':'withheld',reason:ok?null:c.reason||'At least one fixed feature failed independent dual gain.'};
 });
 const winner=candidates.filter(c=>c.status==='external-cad-joint-feature-improved-revision').sort((a,b)=>b.featureGain-a.featureGain||b.actual.weightedIoUPercent-a.actual.weightedIoUPercent||a.parts-b.parts||a.id.localeCompare(b.id))[0];
 return {...choice,schema:'technic-cad-joint-feature-choice-v1',candidates,preferredId:winner?.id??choice.parentId,improved:!!winner,physicalFitCertified:false};
}
return Object.freeze({prepare,prepareAsync,digest,landmarks,focus,focusScore,decision,selectCompensation,selectJointCompensation,policy,scope});
});
