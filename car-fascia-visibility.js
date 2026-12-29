/* Exact depth guard for previously visible source-labelled fascia preview
 * features. A connected, better silhouette can still hide a lamp.
 * Appearance is a local preview role, never a colour-stock/fit claim. */
(function(root,f){const local=typeof module==='object'&&module.exports,api=f(local?require('./cad-bridge'):root.TechnicCadBridge,local?require('./car-nine-view-evaluation'):root.TechnicNineViewEvaluation,local?require('./cad-native-raster'):root.TechnicCADNativeRaster,local?require('./cad-fixed-projection'):root.TechnicCADFixedProjection,local?require('./car-fascia'):root.TechnicCarFascia);if(local)module.exports=api;else root.TechnicFasciaVisibility=api;})(typeof globalThis!=='undefined'?globalThis:this,function(B,N,R,P,Fascia){'use strict';
const roles=new Set(['headlight','rear-lamp','grille','front-bumper','rear-bumper']),SIZE=N.WIDTH*N.HEIGHT,EPS=1e-6,MAX_CACHE=1024,scope='Exact checked LDraw source-triangle depth visibility of existing preview role parts in independently assigned source cue rectangles. No semantic recognition, measured lighting, available colour, transparent mould, independent CAD or physical fit claim.';
const paint=x=>({...x.featureBodywork?.appearance,...x.fascia?.appearance});
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function cuePixels(cue,registration,ref,registered,owner,ambiguous,records,appearance){
 const {box}=cue,indices=[],ids=new Set();
 const left=registration.left+box.left*ref.width*registration.scale,top=registration.top+box.top*ref.height*registration.scale,right=left+box.width*ref.width*registration.scale,bottom=top+box.height*ref.height*registration.scale;
 for(let y=Math.max(0,Math.floor(top));y<Math.min(N.HEIGHT,Math.ceil(bottom));y++)for(let x=Math.max(0,Math.floor(left));x<Math.min(N.WIDTH,Math.ceil(right));x++){
   if(x+.5<left||x+.5>=right||y+.5<top||y+.5>=bottom)continue;
   const i=y*N.WIDTH+x,r=records[owner[i]];if(registered.mask[i]&&r&&!ambiguous[i]&&appearance[r.id]===cue.role){indices.push(i);ids.add(r.id);}
 }return {indices,ids:[...ids].sort()};
}
function depthLoss(base,newDepth,protectedPixels){return protectedPixels.filter(i=>newDepth[i]>base[i]+EPS);}
function nominalPass(before,after){
 return before.filter(a=>a.matchedSamples>0).every(a=>{const b=after.find(x=>x.role===a.role);return b&&b.targetSamples===a.targetSamples&&b.matchedSamples>=a.matchedSamples&&b.overlapPercent>=a.overlapPercent&&a.boxHits.every((v,i)=>b.boxHits[i]>=v)&&(!a.lightBar||b.lightBar&&b.lightBar.longestUninterruptedColumns>=a.lightBar.longestUninterruptedColumns);});
}
const previewRoles=['glass','headlight','rear-lamp','grille','front-bumper','rear-bumper'],previewScope='Retained preview-role depth visibility in fixed canonical and estimated oblique source-triangle cameras. No real oblique photo, semantic feature recognition, colour availability, transparency or fit certification.';
const previewDot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0);
function previewLabel(layout,id){const a={...layout.featureBodywork?.appearance,...layout.fascia?.appearance,...layout.cabinGlazing?.appearance,...layout.endGlazing?.appearance},r=a[id];return ['glass','side-window','windscreen','rear-window'].includes(r)?'glass':previewRoles.includes(r)?r:null;}
function previewFrames(target,prepared){const d=target.dimensions,points=[];for(const x of [0,d.lengthStuds])for(const y of [0,d.heightStuds])for(const z of [-d.widthStuds/2,d.widthStuds/2])points.push([x,y,z]);const fixed=prepared.frames.filter(f=>!f.pose.oblique).map(f=>({...f,id:f.pose.id,estimated:false}));for(const pose of N.poses.filter(x=>x.oblique))for(const [yaw,pitch] of [[30,8],[45,15],[60,23]]){const c=N.camera(target,pose,yaw,pitch),x=points.map(p=>previewDot(p,c.u)),y=points.map(p=>previewDot(p,c.v)),loX=Math.min(...x),hiX=Math.max(...x),loY=Math.min(...y),hiY=Math.max(...y),scale=Math.min((N.WIDTH-20)/(hiX-loX),(N.HEIGHT-20)/(hiY-loY));fixed.push({...c,pose,id:pose.id+':'+yaw+':'+pitch,scale,ox:N.WIDTH/2-(hiX+loX)*scale/2,oy:N.HEIGHT/2+(hiY+loY)*scale/2,estimated:true});}return fixed;}
function capturePreview(layout,meshes,fixed,ground){if((layout.mount?.groundPlaneStuds??layout.ground??0)!==ground)throw Error('Changed candidate ground');const records=B.exportModel(layout.placements).records,rendered=fixed.map(f=>({f,depth:new Float64Array(N.WIDTH*N.HEIGHT).fill(-Infinity),owner:new Int32Array(N.WIDTH*N.HEIGHT).fill(-1),ambiguous:new Uint8Array(N.WIDTH*N.HEIGHT),data:new Uint8ClampedArray(N.WIDTH*N.HEIGHT*4),clipped:false})),labels=records.map(r=>previewRoles.indexOf(previewLabel(layout,r.id))+1);
for(const [i,rec] of records.entries()){const m=R.recordMesh(rec,meshes.get(rec.modelId),ground);for(const v of rendered){const q=P.project(m,v.f,{depth:v.depth,owner:v.owner,ambiguous:v.ambiguous,ownerId:i,data:v.data,colour:[160,170,180]});v.clipped||=q.clipped;}}
return rendered.map(v=>({f:v.f,depth:v.depth,id:v.f.id,estimated:v.f.estimated,clipped:v.clipped,visible:Uint8Array.from(v.owner,(i,j)=>i<0||v.ambiguous[j]?0:labels[i]),uncertain:Uint8Array.from(v.owner,(i,j)=>i>=0&&v.ambiguous[j]?labels[i]:0)}));}
function comparePreviewMaps(a,b){if(a.length!==b.length)throw Error('Changed fixed pose set');const views=a.map((p,i)=>{const q=b[i];if(p.id!==q.id||p.estimated!==q.estimated)throw Error('Changed fixed pose');return {id:p.id,estimated:p.estimated,clipped:p.clipped||q.clipped,roles:previewRoles.map((role,j)=>{const k=j+1;let old=0,next=0,preserved=0,ambiguousBefore=0,ambiguousAfter=0;for(let i=0;i<p.visible.length;i++){old+=p.visible[i]===k?1:0;next+=q.visible[i]===k?1:0;preserved+=p.visible[i]===k&&q.visible[i]===k?1:0;ambiguousBefore+=p.uncertain[i]===k?1:0;ambiguousAfter+=q.uncertain[i]===k?1:0;}return {role,old,next,preserved,lost:old-preserved,gained:next-preserved,ambiguousBefore,ambiguousAfter};})};});
const all=views.flatMap(v=>v.roles),noClip=views.every(v=>!v.clipped);return {views,retainedVisible:noClip&&all.every(r=>!r.lost&&r.ambiguousAfter<=r.ambiguousBefore),unchangedRoleSilhouettes:noClip&&all.every(r=>!r.lost&&!r.gained&&r.ambiguousAfter<=r.ambiguousBefore),estimatedObliques:views.filter(v=>v.estimated).length,scope:previewScope,physicalFitCertified:false,heldOutUsedForSelection:false};}


function tracedSource(prepared){return prepared?.foregroundRegistered?.some(v=>typeof v?.sourceMethod==='string'&&v.sourceMethod.includes('user-traced'))===true;}
function createEstimatedPreviewGuard(original,prepared,meshes){
 const fixed=previewFrames(prepared.target,prepared),ground=original.mount?.groundPlaneStuds??0,before=capturePreview(original,meshes,fixed,ground),rolesById=new Map(original.placements.filter(p=>previewLabel(original,p.id)).map(p=>[p.id,previewLabel(original,p.id)])),cache=new Map(),samples=before.map(v=>({...v,indices:[]}));
 // TypedArray.flatMap is not available in ordinary browsers. Build sparse
 // protected rays explicitly so candidate checks don't render empty frames.
 for(const v of samples){const a=[];for(let i=0;i<v.visible.length;i++)if(v.visible[i])a.push(i);v.indices=a;}
 const baselineProtectedPixels=samples.reduce((sum,v)=>sum+v.indices.length,0);
 function full(candidate){const r=comparePreviewMaps(before,capturePreview(candidate,meshes,fixed,ground));return {...r,baselineProtectedPixels,eligible:r.retainedVisible,status:baselineProtectedPixels?'estimated-preview-role-depth-reviewed':'no-existing-labelled-preview-pixels'};}
 function bounds(record,mesh,f){let l=Infinity,t=Infinity,r=-Infinity,b=-Infinity;const c=mesh.center,m=mesh.size.map(x=>x/2);for(const a of [-1,1])for(const h of [-1,1])for(const z of [-1,1]){const p=[c[0]+a*m[0],c[1]+h*m[1],c[2]+z*m[2]],q=record.position.map((v,i)=>v+p.reduce((s,x,j)=>s+x*record.matrix[i*3+j],0)),p2=[q[0]/20,-q[1]/20-ground,-q[2]/20],x=f.ox+previewDot(p2,f.u)*f.scale,y=f.oy-previewDot(p2,f.v)*f.scale;l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x);b=Math.max(b,y);}return {l,r,t,b};}
 function parts(record){const key=JSON.stringify([record.modelId,record.position,record.matrix]);if(cache.has(key)){const v=cache.get(key);cache.delete(key);cache.set(key,v);return v;}const mesh=meshes.get(record.modelId);let transformed=null;const out=samples.map(v=>{if(!v.indices.length)return [];const a=bounds(record,mesh,v.f),near=v.indices.filter(i=>i%N.WIDTH+.5>=a.l-1e-6&&i%N.WIDTH+.5<=a.r+1e-6&&Math.floor(i/N.WIDTH)+.5>=a.t-1e-6&&Math.floor(i/N.WIDTH)+.5<=a.b+1e-6);if(!near.length)return [];const depth=new Float64Array(SIZE).fill(-Infinity),data=new Uint8ClampedArray(SIZE*4);transformed??=R.recordMesh(record,mesh,ground);P.project(transformed,v.f,{depth,data,colour:[160,170,180]});return near.filter(i=>depth[i]>=v.depth[i]-EPS);});if(cache.size>=4096)cache.delete(cache.keys().next().value);cache.set(key,out);return out;}
 function additive(candidate,replaceIds=[]){const removed=new Set(replaceIds),kept=original.placements.filter(p=>!removed.has(p.id));if(!kept.every((p,i)=>same(p,candidate.placements[i]))||[...rolesById].some(([id,role])=>removed.has(id)||previewLabel(candidate,id)!==role)||candidate.placements.slice(kept.length).some(p=>previewLabel(candidate,p.id)))return full(candidate);
 const extra=candidate.placements.slice(kept.length),lost=samples.map(()=>new Set());for(const r of extra.length?B.exportModel(extra).records:[])for(const [i,rows] of parts(r).entries())for(const j of rows)lost[i].add(j);
 const views=samples.map((v,i)=>({id:v.id,estimated:v.estimated,baselinePixels:v.indices.length,lostPixels:lost[i].size}));return {eligible:before.every(v=>!v.clipped)&&views.every(v=>!v.lostPixels),status:baselineProtectedPixels?'estimated-preview-protected-additions':'no-existing-labelled-preview-pixels',baselineProtectedPixels,views,estimatedObliques:12,scope:previewScope,physicalFitCertified:false,heldOutUsedForSelection:false};
 }
 return Object.freeze({full,additive});
}

function createTracedPreviewGuard(original,prepared,meshes){const four=['front','left','rear','overhead'].every(id=>prepared?.frames?.some((f,i)=>f.pose.id===id&&prepared.refs[i]?.basis==='uploaded-photo'&&prepared.foregroundRegistered?.[i]&&!prepared.foregroundRegistered[i].clipped));return tracedSource(prepared)||four?createEstimatedPreviewGuard(original,prepared,meshes):null;}
function create(original,prepared,meshes,{protectEstimated=false}={}){
 const tracePreview=protectEstimated?createEstimatedPreviewGuard(original,prepared,meshes):createTracedPreviewGuard(original,prepared,meshes);
 const appearance=paint(original),features=(original.featureCues?.features??[]).filter(c=>roles.has(c.role)&&['front','rear'].includes(c.view)&&c.box&&Object.values(c.box).every(Number.isFinite)),retained=features.filter(c=>Object.values(appearance).includes(c.role));
 if(!retained.length)return Object.freeze({active:!!tracePreview,compare:(candidate,replaceIds=[])=>{const p=tracePreview?.additive(candidate,replaceIds);return {status:'no-retained-fascia-cues',eligible:!p||p.eligible,cues:[],physicalFitCertified:false,scope,...(p?{tracePreview:p}:{})};},...(tracePreview?{compareExact:tracePreview.full}:{})});
 const records=B.exportModel(original.placements).records,protectedIds=new Set(records.filter(r=>roles.has(appearance[r.id])).map(r=>r.id)),ground=original.mount?.groundPlaneStuds??0,nominal=Fascia.review(original,original.featureCues),views=[],cache=new Map();
 for(const view of [...new Set(retained.map(c=>c.view))]){
   const i=prepared.frames.findIndex(f=>f.pose.id===view),f=prepared.frames[i],ref=prepared.refs[i]?.mask,r=prepared.registered[i];if(i<0||prepared.refs[i]?.basis!=='uploaded-photo'||!ref||!r||r.clipped)throw Error('Retained fascia cue has no valid fixed uploaded view: '+view);
   const depth=new Float64Array(SIZE).fill(-Infinity),owner=new Int32Array(SIZE).fill(-1),ambiguous=new Uint8Array(SIZE),data=new Uint8ClampedArray(SIZE*4);
   for(const [j,p] of records.entries()){const q=P.project(R.recordMesh(p,meshes.get(p.modelId),ground),f,{depth,owner,ambiguous,ownerId:j,data,colour:[160,170,180]});if(q.clipped)throw Error('Original fascia owner map clips '+view);}
   const reg=N.registration(ref,f),cues=retained.filter(c=>c.view===view).map((c,j)=>({id:view+':'+c.role+':'+(c.pair??j),role:c.role,pair:c.pair??null,...cuePixels(c,reg,ref,r,owner,ambiguous,records,appearance)}));
   views.push({view,index:i,f,depth,cues,protectedPixels:[...new Set(cues.flatMap(c=>c.indices))]});
 }
 function loss(record,v){
   const key=JSON.stringify([record.modelId,record.position,record.matrix,v.view]);if(cache.has(key))return cache.get(key);const depth=new Float64Array(SIZE).fill(-Infinity),data=new Uint8ClampedArray(SIZE*4);
   const p=P.project(R.recordMesh(record,meshes.get(record.modelId),ground),v.f,{depth,data,colour:[160,170,180]});const q={clipped:p.clipped,pixels:depthLoss(v.depth,depth,v.protectedPixels)};if(cache.size>=MAX_CACHE)cache.delete(cache.keys().next().value);cache.set(key,q);return q;
 }
 function compare(candidate,replaceIds=[]){
   const nextPaint=paint(candidate),removed=new Set(replaceIds);if(!Array.isArray(replaceIds)||removed.size!==replaceIds.length||replaceIds.some(id=>protectedIds.has(id)||!original.placements.some(p=>p.id===id)))return {status:'unapproved-fascia-replacement-identity',eligible:false,cues:[],physicalFitCertified:false,scope};const retained=original.placements.filter(p=>!removed.has(p.id));if(!Array.isArray(candidate?.placements)||candidate.placements.length<retained.length||!retained.every((p,i)=>same(p,candidate.placements[i]))||candidate.placements.some(p=>removed.has(p.id))||[...protectedIds].some(id=>appearance[id]!==nextPaint[id])||!same(original.featureCues,candidate.featureCues))return {status:'retained-fascia-identity-changed',eligible:false,cues:[],physicalFitCertified:false,scope};
   const added=candidate.placements.slice(retained.length),extra=added.length?B.exportModel(added).records:[],cues=[];let clipping=false;
   for(const v of views){const lost=new Set();for(const p of extra){const q=loss(p,v);clipping||=q.clipped;for(const i of q.pixels)lost.add(i);}
     for(const c of v.cues){const occluded=c.indices.filter(i=>lost.has(i)).length;cues.push({id:c.id,view:v.view,role:c.role,pair:c.pair,baselinePixels:c.indices.length,occludedPixels:occluded,retainedPixels:c.indices.length-occluded,visiblePlacementIds:c.ids,scoreable:c.indices.length>0});}
   }
   const nominalRetained=nominalPass(nominal,Fascia.review(candidate,original.featureCues)),eligible=!clipping&&nominalRetained&&cues.every(c=>c.occludedPixels===0);
   const p=eligible?tracePreview?.additive(candidate,replaceIds):null;return {status:'retained-fascia-visibility-reviewed',eligible:eligible&&(!p||p.eligible),nominalRetained,clipping,cues,exactGuardedCues:cues.filter(c=>c.scoreable).length,physicalFitCertified:false,scope,...(p?{tracePreview:p}:{})};
 }
 return Object.freeze({active:true,compare,...(tracePreview?{compareExact:tracePreview.full}:{})});
}
return Object.freeze({create,cuePixels,depthLoss,nominalPass,createTracedPreviewGuard,createEstimatedPreviewGuard,scope});
});
