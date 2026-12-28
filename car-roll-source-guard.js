/* Research: preserve the extracted original upload as a second hard objective.
 * Project the actual checked source triangles INTO the original camera canvas,
 * not a re-rotated raster or a candidate-dependent fit. Camera roll only;
 * no metric/perspective calibration and no physical or semantic certification. */
(function(root,factory){const local=typeof module==='object'&&module.exports,api=factory(local?require('./car-photo-model'):root.TechnicCarPhoto,local?require('./car-side-roll-calibration'):root.TechnicCarSideRoll,local?require('./car-nine-view-evaluation'):root.TechnicNineViewEvaluation,local?require('./cad-bridge'):root.TechnicCadBridge,local?require('./cad-native-raster'):root.TechnicCADNativeRaster,local?require('./car-access-sha256'):root.TechnicAccessSHA256);if(local)module.exports=api;else root.TechnicRollSourceGuard=api;})(typeof globalThis!=='undefined'?globalThis:this,function(Core,Roll,N,B,Native,SHA){
'use strict';
const BASIS='original-side-foreground-in-original-camera',SCHEMA='technic-side-roll-source-proof-v1',SCOPE='Pinned LDraw triangles projected into the unchanged extracted original photo mask using one fixed approximate camera-roll transform. Still not true perspective, physical dimensions, semantic segmentation, or buildability.';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0),round=x=>Math.round(x*1e4)/1e4;
function full(profile){const r=Core.foregroundRuns.decode(profile),b=profile.bounds,[w,h]=profile.imageSize,out=new Uint8Array(w*h);for(let y=0;y<b.height;y++)out.set(r.data.subarray(y*b.width,(y+1)*b.width),(b.top+y)*w+b.left);return out;}
function hash(p){const {identity,...v}=p;return SHA.hash(JSON.stringify(v));}
function bind(image,options){const r=Roll.derive(image,options);if(!r.correctedBasis)return null;const p={schema:SCHEMA,sourceBasis:BASIS,correctedBasis:r.correctedBasis,original:Core.foregroundRuns.attach(r.originalProfile),derived:Core.foregroundRuns.attach(r.profile),rollDegrees:r.estimate.rollDegrees,transform:r.transform,physicalFitCertified:false,orthogonalCameraCertified:false};p.identity=hash(p);verify(p);return {proof:p,derivedPixels:r.pixels};}
function verify(p){
 if(p?.schema!==SCHEMA||p.sourceBasis!==BASIS||p.correctedBasis!=='derived-side-roll-not-independent-photo'||p.physicalFitCertified!==false||p.orthogonalCameraCertified!==false||typeof p.identity!=='string'||p.identity!==hash(p))throw Error('Camera-roll proof identity differs.');
 const {original:o,derived:d}=p,[w,h]=o.imageSize;
 if(o.schema!=='technic-car-side-photo-v1'||d.schema!==o.schema||!same(o.imageSize,d.imageSize)||Math.abs(p.rollDegrees)<2||Math.abs(p.rollDegrees)>12)throw Error('Invalid side-roll geometry.');
 const raw=full(o),derived=full(d),e=Roll.estimate({...o,foregroundMask:raw});
 if(!e.eligible||e.rollDegrees!==p.rollDegrees)throw Error('Camera-roll estimate does not replay from preserved raw foreground.');
 const {cos,sin}=Math,a=p.rollDegrees*Math.PI/180,c=cos(a),s=sin(a),cx=(w-1)/2,cy=(h-1)/2,forward=(x,y)=>[cx+c*(x-cx)+s*(y-cy),cy-s*(x-cx)+c*(y-cy)];
 let inventory=0,rawCount=0;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if(raw[i]){rawCount++;const q=forward(x,y);if(q[0]<2||q[0]>w-3||q[1]<2||q[1]>h-3)throw Error('Corrected foreground would clip.');}
 const sx=Math.round(cx+c*(x-cx)-s*(y-cy)),sy=Math.round(cy+s*(x-cx)+c*(y-cy)),v=sx>=0&&sx<w&&sy>=0&&sy<h?raw[sy*w+sx]:0;
 if(v!==derived[i])throw Error('Derived foreground differs from exact replay of preserved raw mask.');inventory+=v;}
 const l=forward(e.left.x,e.left.y),r=forward(e.right.x,e.right.y),wheels={leftX:round(l[0]),rightX:round(r[0]),diameter:round(e.left.r+e.right.r),method:'derived paired tyre arcs, camera roll only'};
 if(!same(d.wheels,wheels)||!same(p.transform,{method:'nearest original foreground pixel, inverse rigid sampling',rollDegrees:p.rollDegrees,centre:[cx,cy],originalMaskPixels:rawCount,derivedMaskPixels:inventory,areaRatio:round(inventory/rawCount),leftHub:l.map(round),rightHub:r.map(round)})||Math.abs(inventory/rawCount-1)>.015||Math.abs(l[1]-r[1])>.1)throw Error('Derived camera-roll landmark or inventory differs.');
 return {raw,originalCount:rawCount,width:w,height:h};
}
function mapping(proof,frame,frontDirection){
 if(frame?.pose?.id!=='left'||frame.pose.oblique||!['left','right'].includes(frontDirection)||![frame.scale,frame.ox,frame.oy].every(Number.isFinite)||frame.scale<=0)throw Error('Fixed side camera required.');
 const b=proof.derived.bounds,[w,h]=proof.original.imageSize,reg=N.registration({width:b.width,height:b.height},frame);
 if(reg.clipped||reg.scale<=0)throw Error('Derived registration is clipped.');
 const theta=proof.rollDegrees*Math.PI/180,c=Math.cos(theta),s=Math.sin(theta),cx=(w-1)/2,cy=(h-1)/2,sign=frontDirection==='right'?-1:1;
 const point=(x,y)=>{const dx=(sign===1?b.left-.5:b.right+.5)+sign*(x-reg.left)/reg.scale,dy=b.top-.5+(y-reg.top)/reg.scale;return [cx+c*(dx-cx)-s*(dy-cy)+.5,cy+s*(dx-cx)+c*(dy-cy)+.5];};
 // Coordinates are original canvas EDGES; pixel centres are at x+.5, y+.5.
 return {width:w,height:h,point,project:p=>point(frame.ox+dot(p,frame.u)*frame.scale,frame.oy-dot(p,frame.v)*frame.scale),registration:{...reg,frontDirection,rollDegrees:proof.rollDegrees}};
}
function rasterMesh(mesh,map,out){
 if(!mesh?.vertices||!mesh?.triangles||out.length!==map.width*map.height)throw Error('Invalid original source projection.');
 const W=map.width,H=map.height,points=mesh.vertices.map(map.project),id=mesh.triangles;
 let clipped=false;
 for(let i=0;i<id.length;i+=3){
  const a=points[id[i]],b=points[id[i+1]],c=points[id[i+2]];
  if([a,b,c].some(p=>p[0]<0||p[0]>W||p[1]<0||p[1]>H))clipped=true;
  const ax=b[0]-a[0],ay=b[1]-a[1],bx=c[0]-a[0],by=c[1]-a[1],det=ax*by-ay*bx;
  if(Math.abs(det)<1e-10)continue;
  const l=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0]))),r=Math.min(W-1,Math.ceil(Math.max(a[0],b[0],c[0]))),t=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1]))),bot=Math.min(H-1,Math.ceil(Math.max(a[1],b[1],c[1])));
  for(let y=t;y<=bot;y++)for(let x=l;x<=r;x++){const dx=x+.5-a[0],dy=y+.5-a[1],v=(dx*by-dy*bx)/det,u=(ax*dy-ay*dx)/det;if(v>=-1e-7&&u>=-1e-7&&v+u<=1+1e-7)out[y*W+x]=1;}
 }
 return clipped;
}
function create({proof,frame,frontDirection='left'},meshes,ground=0){
 const p=JSON.parse(JSON.stringify(proof)),f=JSON.parse(JSON.stringify(frame)),v=verify(p),map=mapping(p,f,frontDirection),cameraIdentity=SHA.hash(JSON.stringify([p.identity,f,frontDirection,ground]));
 if(!(meshes instanceof Map)||!Number.isFinite(ground)||Math.abs(ground)>100)throw Error('Checked source meshes and fixed ground required.');
 const cache=new Map(),captures=new WeakMap(),limit=1024;let projected=0;
 function part(record){const key=JSON.stringify([record.modelId,record.position,record.matrix]);if(cache.has(key)){const r=cache.get(key);cache.delete(key);cache.set(key,r);return r;}
  const mesh=Native.recordMesh(record,meshes.get(record.modelId),ground),mask=new Uint8Array(v.raw.length),clipped=rasterMesh(mesh,map,mask),ids=[];
  for(let i=0;i<mask.length;i++)if(mask[i])ids.push(i);const r={indices:Uint32Array.from(ids),clipped};projected++;
  // Bounded sparse cache, not every candidate's full original-size mask.
  if(ids.length<=8192){if(cache.size>=limit)cache.delete(cache.keys().next().value);cache.set(key,r);}return r;
 }
 function raster(layout){
  if((layout.mount?.groundPlaneStuds??layout.ground??0)!==ground)throw Error('Original-camera candidate ground differs.');
  const records=B.exportModel(layout.placements).records,mask=new Uint8Array(v.raw.length);let clipped=false;
  for(const r of records){const a=part(r);clipped||=a.clipped;for(const i of a.indices)mask[i]=1;}return {mask,clipped};
 }
 function measure(geometry){
  let m=0,o=0;for(let i=0;i<v.raw.length;i++)if(geometry.mask[i]){m++;o+=v.raw[i];}
  return {id:'left-original-camera',basis:BASIS,advisory:false,cameraIdentity,referencePixels:v.originalCount,modelPixels:geometry.clipped?null:m,overlapPixels:geometry.clipped?null:o,iouPercent:geometry.clipped?null:round(100*o/(v.originalCount+m-o)),reason:geometry.clipped?'Checked source geometry exceeds original photo canvas.':null};
 }
 function capture(l){const raw=JSON.stringify(l.placements),old=captures.get(l.placements);if((l.mount?.groundPlaneStuds??l.ground??0)!==ground)throw Error('Original-camera candidate ground differs.');if(old?.raw===raw)return old;const geometry=raster(l),value={raw,geometry,score:measure(geometry)};captures.set(l.placements,value);return value;}
 function score(l){return {...capture(l).score};}
 function compareMetrics(before,after){const eligible=before.cameraIdentity===after.cameraIdentity&&before.referencePixels===after.referencePixels&&before.overlapPixels!==null&&after.overlapPixels!==null&&after.overlapPixels*(before.referencePixels+before.modelPixels-before.overlapPixels)>=before.overlapPixels*(after.referencePixels+after.modelPixels-after.overlapPixels);return {eligible,before:{...before},after:{...after},physicalFitCertified:false,scope:SCOPE};}
 function compare(a,b){return compareMetrics(score(a),score(b));}
 function rankAdditions(l,additions){if(!Array.isArray(additions)||!additions.length||l.placements.length+additions.length>1000||new Set([...l.placements,...additions].map(x=>x.id)).size!==l.placements.length+additions.length)throw Error('Invalid original-camera source additions.');const a=capture(l),b=raster({placements:additions,ground}),mask=Uint8Array.from(a.geometry.mask);for(let i=0;i<mask.length;i++)mask[i]|=b.mask[i];return compareMetrics(a.score,measure({mask,clipped:a.geometry.clipped||b.clipped}));}
 return Object.freeze({score,compare,rankAdditions,raster,stats:()=>({projected,cacheEntries:cache.size}),cameraIdentity,scope:SCOPE});
}
// Both different representations constrain the SAME side view, not two
// independently captured cameras. Keep existing four-view counts untouched.
function compose(canonical,original){if(!canonical?.score||!canonical?.compare||!canonical?.rankAdditions||!original?.score||!original?.compare||!original?.rankAdditions)throw Error('Both canonical and original source guards are required.');
 const combine=(a,b)=>({...a,eligible:a.eligible&&b.eligible,originalCamera:b,physicalFitCertified:false});
 return Object.freeze({score:l=>({...canonical.score(l),originalCamera:original.score(l)}),compare:(a,b)=>combine(canonical.compare(a,b),original.compare(a,b)),rankAdditions:(a,x)=>combine(canonical.rankAdditions(a,x),original.rankAdditions(a,x)),hardSourceViews:canonical.hardSourceViews,sourceViews:canonical.sourceViews,scope:SCOPE});
}
return Object.freeze({bind,verify,mapping,rasterMesh,create,compose,scope:SCOPE});
});
