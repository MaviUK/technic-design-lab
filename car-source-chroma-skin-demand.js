/* Research-only actual source-colour body skin demand. A matching chroma
 * pixel is evidence of a similar coloured surface, not semantic body paint.
 * The masks are frozen before examining any candidate. Grey/black/white and
 * ambiguous evidence abstain. No physical or stock colour assertion. */
'use strict';
const Core=require('./car-photo-model'),N=require('./car-nine-view-evaluation'),B=require('./cad-bridge'),R=require('./cad-native-raster'),P=require('./cad-fixed-projection'),C=require('./connections'),H=require('./car-access-sha256'),Skin=require('./car-exterior-skin');
const schema='technic-source-chroma-skin-demand-v1',keys=['left','front','rear','overhead'],rawKeys=['side','front','rear','top'],size=N.WIDTH*N.HEIGHT,policy=Object.freeze({minSwatchSaturation:.19,minPixelSaturation:.14,maxChromaDistance:.048,minRelativeBrightness:.30,maxRelativeBrightness:1.80,minPixels:60,minViewFraction:.035}),flags={physicalFitCertified:false,semanticRecognitionCertified:false,colourAvailabilityVerified:false,heldOutUsedForSelection:false,releaseEligible:false};
const sum=a=>a.reduce((n,x)=>n+x,0),hash=v=>H.hash(JSON.stringify(v)),skinKinds=new Set(['panel','curved-panel','plate','tile','slope']),wrongRoles=new Set(['headlight','rear-lamp','grille','front-bumper','rear-bumper','glass','side-window','windscreen','rear-window','neutral']);
function chroma(rgb){const s=rgb.reduce((a,b)=>a+b,0),v=Math.max(...rgb),m=Math.min(...rgb);return {s,v,sat:v?(v-m)/v:0,c:s?rgb.map(a=>a/s):[0,0,0]};}
function paintMatch(pixel,swatch,p=policy){
 const a=chroma(pixel),b=chroma(swatch);if(b.sat<p.minSwatchSaturation||a.sat<p.minPixelSaturation||!b.s||!a.s)return false;
 const luminosity=a.s/b.s,d=Math.hypot(...a.c.map((x,i)=>x-b.c[i]));return luminosity>=p.minRelativeBrightness&&luminosity<=p.maxRelativeBrightness&&d<=p.maxChromaDistance;
}
function imageHash(image){if(!image?.data||image.data.length!==image.width*image.height*4)throw Error('Invalid original RGBA image.');return hash([image.width,image.height,Array.from(image.data)]);}
function capture(source,pictures,paint,prep){
 if(!Array.isArray(paint)||paint.length!==3||paint.some(v=>!Number.isInteger(v)||v<0||v>255))throw Error('Source side colour swatch required.');
 const primary=source?.uploadedEndRole;if(!['front','rear'].includes(primary)||source.oppositeEnd?.role!==(primary==='front'?'rear':'front')||!['left','right'].includes(source.frontDirection))throw Error('Four assigned actual uploaded source views required.');
 const refs={side:source.side,top:source.top,[primary]:source.front,[source.oppositeEnd.role]:source.oppositeEnd},views=[],raw={};
 for(const [i,k] of rawKeys.entries()){
  const ref=refs[k],j=prep.frames.findIndex(f=>f.pose.id===keys[i]),f=prep.frames[j],foreground=prep.foregroundRegistered?.[j],p=ref?.profile,image=pictures[k];
  if(ref?.basis!=='uploaded-photo'||prep.refs[j]?.basis!=='uploaded-photo'||!p?.foregroundRuns||foreground?.clipped||!foreground||!image||image.width!==p.imageSize[0]||image.height!==p.imageSize[1])throw Error('Source image and frozen foreground do not agree: '+k);
  const sourceHash=imageHash(image),exact=Core.foregroundRuns.decode(p),b=p.bounds,flip=k==='side'?source.frontDirection==='right':k==='top'?(source.frontDirection==='right')!==!!source.topReversed:false,orient=data=>{const a=new Uint8Array(data.length);for(let y=0;y<b.height;y++)for(let x=0;x<b.width;x++)a[y*b.width+(flip?b.width-1-x:x)]=data[y*b.width+x];return a;};
  const fixed=N.register({width:b.width,height:b.height,data:orient(exact.data)},f);if(fixed.clipped||fixed.mask.some((v,i)=>v!==foreground.mask[i]))throw Error('Original foreground registration differs: '+k);
  const mask=new Uint8Array(b.width*b.height),full=new Uint8Array(image.width*image.height);
  for(let y=0;y<b.height;y++)for(let x=0;x<b.width;x++){const i=y*b.width+x,j=(y+b.top)*image.width+x+b.left;if(!exact.data[i])continue;const pix=Array.from(image.data.slice(j*4,j*4+3));if(image.data[j*4+3]===255&&paintMatch(pix,paint)){mask[i]=1;full[j]=1;}}
  const registered=N.register({width:b.width,height:b.height,data:orient(mask)},f),n=sum(registered.mask),fg=sum(foreground.mask);if(registered.clipped||registered.mask.some((v,i)=>v&&!foreground.mask[i]))throw Error('Chroma evidence exceeded immutable source foreground.');
  const qualified=n>=policy.minPixels&&n/fg>=policy.minViewFraction&&chroma(paint).sat>=policy.minSwatchSaturation,measured=qualified?registered.mask:new Uint8Array(size);
  raw[k]={sourceHash,width:image.width,height:image.height,mask:full,rawCount:sum(full),foregroundCount:sum(exact.data),qualified};
  views.push({id:keys[i],rawView:k,frameIndex:j,sourceHash,qualified,rawCount:sum(full),count:sum(measured),mask:measured,foregroundPixels:fg,maskHash:hash(Array.from(measured))});
 }
 const sourceIdentity=hash(source),identity=hash({schema,policy,paint,views:views.map(v=>[v.id,v.frameIndex,v.sourceHash,v.maskHash,v.qualified,v.count]),source:sourceIdentity});
 return {schema,identity,sourceIdentity,paint:paint.slice(),views,raw,qualified:views.length===4&&views.every(v=>v.qualified),policy,scope:'Conservative chroma-similar fully opaque source pixels only. Missing evidence does not imply absence of paint; no semantic segmentation, calibrated depth, surface material or physical fit.',...flags};
}
function visibleClass(layout,p){
 const id=p.id,k=C.place(p).def.kind,r=layout.endGlazing?.appearance?.[id]??layout.cabinGlazing?.appearance?.[id]??layout.fascia?.appearance?.[id]??layout.featureBodywork?.appearance?.[id];
 if(wrongRoles.has(r)||['wheel','tyre','gear','pin','stud-pin','axle','bush'].includes(k))return 'wrongRole';
 return Skin.isBodyPaint(layout,C.place(p))&&skinKinds.has(k)?'skin':'structure';
}
function metrics(spec,owners,ambiguous,classes){
 const region=n=>({region:n,target:0,skin:0,structure:0,wrongRole:0,ambiguous:0,missing:0}),rows=[region('first-third'),region('centre-third'),region('last-third')];let x0=Infinity,x1=-Infinity;for(let j=0;j<size;j++)if(spec.mask[j]){const x=j%N.WIDTH;x0=Math.min(x0,x);x1=Math.max(x1,x);}
 for(let j=0;j<size;j++)if(spec.mask[j]){const x=j%N.WIDTH,q=rows[Math.min(2,Math.floor(3*(x-x0)/(x1-x0+1)))];q.target++;if(owners[j]<0)q.missing++;else if(ambiguous[j])q.ambiguous++;else{const c=classes[owners[j]];if(!['skin','structure','wrongRole'].includes(c))throw Error('Unresolved source owner class.');q[c]++;}}
 const result=region('whole-view');for(const q of rows)for(const k of ['target','skin','structure','wrongRole','ambiguous','missing'])result[k]+=q[k];return {id:spec.id,qualified:spec.qualified,...result,skinPercent:result.target?100*result.skin/result.target:null,regions:rows};
}
function validateEvidence(ev,prep){
 if(ev?.schema!==schema||JSON.stringify(ev.policy)!==JSON.stringify(policy)||ev.views?.length!==4||ev.qualified!==ev.views.every(v=>v.qualified)||ev.identity!==hash({schema,policy,paint:ev.paint,views:ev.views.map(v=>[v.id,v.frameIndex,v.sourceHash,v.maskHash,v.qualified,v.count]),source:ev.sourceIdentity})||!ev.views.every((v,i)=>{const f=prep.frames[v.frameIndex],fg=prep.foregroundRegistered?.[v.frameIndex];return v.id===keys[i]&&f?.pose.id===v.id&&fg&&!fg.clipped&&v.mask instanceof Uint8Array&&v.mask.length===size&&sum(v.mask)===v.count&&hash(Array.from(v.mask))===v.maskHash&&v.mask.every((n,j)=>(n===0||n===1)&&(!n||fg.mask[j]));}))throw Error('Malformed or changed source chroma evidence.');
}
function create(prep,evidence,meshes){
 validateEvidence(evidence,prep);if(!(meshes instanceof Map))throw Error('Pinned native source meshes required.');
 const cache=new WeakMap(),rgba=()=>new Uint8ClampedArray(size*4),initial=()=>({depth:new Float64Array(size).fill(-Infinity),owner:new Int32Array(size).fill(-1),ambiguous:new Uint8Array(size),clipped:false}),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 function describe(layout){const classes=layout.placements.map(p=>visibleClass(layout,p)),ground=layout.mount.groundPlaneStuds;if(!Number.isFinite(ground))throw Error('Fixed mount ground plane required.');return {classes,ground,signature:hash([layout.placements,classes,ground])};}
 function draw(records,offset,ground,buffer,frame){const data=rgba();for(const [i,r] of records.entries()){const q=P.project(R.recordMesh(r,meshes.get(r.modelId),ground),frame,{depth:buffer.depth,owner:buffer.owner,ambiguous:buffer.ambiguous,ownerId:i+offset,data,colour:[150,150,150]});buffer.clipped||=q.clipped;}return buffer;}
 function summarize(spec,buffers,classes,signature){return {schema,identity:evidence.identity,signature,views:spec.map((s,i)=>({...metrics(s,buffers[i].owner,buffers[i].ambiguous,classes),clipped:buffers[i].clipped})),qualified:evidence.qualified,sourceOnly:true,...flags};}
 function capture(layout){
  const d=describe(layout),old=cache.get(layout);if(old?.signature===d.signature)return old;
  const records=B.exportModel(layout.placements).records;if(records.length!==d.classes.length)throw Error('Missing native source owner.');
  const buffers=evidence.views.map(s=>draw(records,0,d.ground,initial(),prep.frames[s.frameIndex])),result=summarize(evidence.views,buffers,d.classes,d.signature),x={...d,buffers,result};cache.set(layout,x);return x;
 }
 const score=l=>capture(l).result;
 function compareRows(x,y){const rows=x.views.map((p,i)=>{const q=y.views[i];if(p.id!==q.id||p.target!==q.target)throw Error('Source demand identity changed.');const guards=p.regions.map((u,j)=>{const v=q.regions[j];return {region:u.region,target:u.target,before:u,after:v,eligible:u.target===v.target&&v.skin>=u.skin&&v.wrongRole<=u.wrongRole&&v.ambiguous<=u.ambiguous};});return {id:p.id,before:p,after:q,eligible:p.qualified&&q.qualified&&!p.clipped&&!q.clipped&&guards.every(r=>r.eligible),gainPixels:q.skin-p.skin,regions:guards};});
  return {schema,identity:evidence.identity,rows,gainPixels:rows.reduce((n,r)=>n+r.gainPixels,0),eligible:rows.length===4&&rows.every(r=>r.eligible),improved:rows.some(r=>r.gainPixels>0),scope:evidence.scope,...flags};
 }
 // Exact append-only reuse: copy the complete parent z-buffer, ambiguity
 // and owner state, then call the same triangle renderer with the same
 // ordering and owner indices as an independent raster of all pieces.
 // Reject changed retained geometry, ground or visible class; those
 // require a full independent score. No geometric approximation here.
 function rankAdditive(parent,candidate){
  const a=capture(parent),d=describe(candidate),n=parent.placements.length;if(candidate.placements.length<n||a.ground!==d.ground||!parent.placements.every((p,i)=>same(p,candidate.placements[i]))||!a.classes.every((v,i)=>v===d.classes[i]))throw Error('Exact additive source skin rank requires unchanged original placement, ground and visible owner classes.');
  const added=candidate.placements.slice(n),records=added.length?B.exportModel(added).records:[];if(records.length!==added.length)throw Error('Added source owner missing.');
  const buffers=a.buffers.map((b,i)=>draw(records,n,d.ground,{depth:b.depth.slice(),owner:b.owner.slice(),ambiguous:b.ambiguous.slice(),clipped:b.clipped},prep.frames[evidence.views[i].frameIndex])),result=summarize(evidence.views,buffers,d.classes,d.signature),comparison=compareRows(a.result,result);return {comparison,result,added:added.length,exactIncremental:true,...flags};
 }
 function verifyAdditive(parent,candidate){const a=rankAdditive(parent,candidate),b=score(candidate),c=compareRows(score(parent),b);if(!same(a.result,b)||!same(a.comparison,c))throw Error('Incremental source owner raster differs from full pinned source replay.');return {comparison:c,incrementalEqualsFull:true,...flags};}
 return Object.freeze({score,compare:(a,b)=>compareRows(score(a),score(b)),rankAdditive,verifyAdditive});
}
module.exports=Object.freeze({capture,create,paintMatch,chroma,metrics,visibleClass,validateEvidence,policy,schema});
