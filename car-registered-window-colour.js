/* Actual uploaded reference colour mapped to the existing, frozen native
 * source registration. Select only physically oriented exact visible owners;
 * selection never sees calibrated ground truth, held-out views or car class.
 * Appearance is opaque preview only, not a stocked or transparent material. */
(function(root,f){const l=typeof module==='object'&&module.exports,api=f(...(l?['car-photo-model','car-nine-view-evaluation','car-observed-window-mask','car-observed-overhead-window-mask','cad-bridge','cad-native-raster','cad-fixed-projection','connections','car-cabin-bodywork','car-observed-window-intake'].map(n=>require('./'+n)):[root.TechnicCarPhoto,root.TechnicNineViewEvaluation,root.TechnicObservedWindowMask,root.TechnicObservedOverheadWindowMask,root.TechnicCadBridge,root.TechnicCADNativeRaster,root.TechnicCADFixedProjection,root.TechnicConnections,root.TechnicCarCabin,root.TechnicObservedWindowIntake]));if(l)module.exports=api;else root.TechnicRegisteredWindowColour=api;})(typeof globalThis!=='undefined'?globalThis:this,function(Core,N,Mask,Top,B,R,P,C,Cabin,Intake){
'use strict';
const schema='technic-registered-window-colour-v1',size=N.WIDTH*N.HEIGHT,keys=['left','front','rear','overhead'],rawKeys=['side','front','rear','top'],roles=['side-window','windscreen','rear-window'],kinds=new Set(['plate','tile','panel','curved-panel']),flags={physicalFitCertified:false,semanticRecognitionCertified:false,transparentGlassVerified:false,colourAvailabilityVerified:false,heldOutUsedForSelection:false,calibratedCameraUsedForSelection:false},same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),sum=a=>a.reduce((n,x)=>n+x,0);
function register(source,raw,prepared){
 const refs={side:source.side,top:source.top,[source.uploadedEndRole]:source.front,[source.oppositeEnd.role]:source.oppositeEnd},views=[];
 if(!['front','rear'].includes(source.uploadedEndRole)||!['left','right'].includes(source.frontDirection)||source.oppositeEnd?.role!==(source.uploadedEndRole==='front'?'rear':'front'))throw Error('Actual assigned four-source reference required.');
 for(const [i,k] of rawKeys.entries()){
  const ref=refs[k],j=prepared.frames.findIndex(f=>f.pose.id===keys[i]),p=ref?.profile,fg=prepared.foregroundRegistered?.[j],r=raw[k];
  if(ref?.basis!=='uploaded-photo'||!p?.foregroundRuns||prepared.refs[j]?.basis!=='uploaded-photo'||!fg||fg.clipped||!r||typeof r.accepted!=='boolean')throw Error('Missing fixed uploaded colour/foreground source: '+k);
  const exact=Core.foregroundRuns.decode(p),b=p.bounds,flip=k==='side'?source.frontDirection==='right':k==='top'?(source.frontDirection==='right')!==!!source.topReversed:false,orient=data=>{const out=new Uint8Array(data.length);for(let y=0;y<b.height;y++)for(let x=0;x<b.width;x++)out[y*b.width+(flip?b.width-1-x:x)]=data[y*b.width+x];return out;};
  const fixed=N.register({width:b.width,height:b.height,data:orient(exact.data)},prepared.frames[j]);
  if(fixed.clipped||fg.mask.length!==size||fixed.mask.some((v,i)=>v!==fg.mask[i]))throw Error('Fixed foreground does not belong to the same uploaded source: '+k);
  let registered=new Uint8Array(size);
  if(r.accepted){
   const mask=new Uint8Array(b.width*b.height);
   if(r.width!==p.imageSize[0]||r.height!==p.imageSize[1]||!(r.mask instanceof Uint8Array)||r.mask.length!==r.width*r.height||r.mask.some(v=>v!==0&&v!==1)||sum(r.mask)!==r.count)throw Error('Malformed observed colour mask: '+k);
   for(let y=0;y<b.height;y++)for(let x=0;x<b.width;x++){const hit=r.mask[(y+b.top)*r.width+x+b.left];if(hit&&!exact.data[y*b.width+x])throw Error('Observed colour outside exact foreground');mask[y*b.width+(flip?b.width-1-x:x)]=hit;}
   if(sum(mask)!==r.count)throw Error('Observed colour outside crop');
   const q=N.register({width:b.width,height:b.height,data:mask},prepared.frames[j]);if(q.clipped||q.mask.some((v,i)=>v&&!fg.mask[i]))throw Error('Observed colour changes fixed source registration');registered=q.mask;
  }
  views.push({id:keys[i],rawView:k,frameIndex:j,mask:registered,count:sum(registered),observedColour:r.accepted,sourceBasis:'uploaded-photo'});
 }
 return {schema,raw,views,...flags};
}
function collect(source,pictures,cues,paint,prepared){
 const primary=source?.uploadedEndRole;if(!['front','rear'].includes(primary)||!['left','right'].includes(source?.frontDirection)||source.oppositeEnd?.role!==(primary==='front'?'rear':'front'))throw Error('Actual assigned four-source reference required.');
 const refs={side:source.side,top:source.top,[primary]:source.front,[source.oppositeEnd.role]:source.oppositeEnd},raw={};
 for(const [i,k] of rawKeys.entries()){
  const ref=refs[k],p=ref?.profile,photo=pictures[k];
  if(ref?.basis!=='uploaded-photo'||!p?.foregroundRuns||!photo||photo.width!==p.imageSize?.[0]||photo.height!==p.imageSize?.[1])throw Error('Missing fixed uploaded colour/foreground source: '+k);
  if(k!=='top'){const valid=(cues?.features??[]).filter(c=>c.view===k&&c.role===roles[i]);raw[k]=valid.length===1?Mask.expand({pixels:photo,profile:p,paint,cue:valid[0],view:k}):{accepted:false,reason:'missing or ambiguous assigned cue',view:k};}
  else raw.top=Top.derive({pixels:photo,profile:p,paint,side:{evidence:raw.side,profile:refs.side.profile},windows:[raw.side,raw.front,raw.rear],reverseSideSpan:!!source.topReversed});
 }
 return register(source,raw,prepared);
}
function fromIntake(source,report,prepared){
 const rows=Intake.verify(source,report);
 return register(source,Object.fromEntries(rows.map(row=>[row.view,row])),prepared);
}
function create(prepared,evidence,meshes){
 if(evidence?.schema!==schema||!(meshes instanceof Map)||!keys.every((k,i)=>{const v=evidence.views?.[i],r=prepared.foregroundRegistered?.[v?.frameIndex];return v?.id===k&&prepared.frames[v.frameIndex]?.pose.id===k&&v.sourceBasis==='uploaded-photo'&&v.mask instanceof Uint8Array&&v.mask.length===size&&v.count===sum(v.mask)&&r&&!r.clipped&&v.mask.every((x,j)=>(x===0||x===1)&&(!x||r.mask[j]));}))throw Error('Invalid fixed observed colour registration.');
 const specs=evidence.views.map(v=>({...v,mask:v.mask.slice(),frame:JSON.parse(JSON.stringify(prepared.frames[v.frameIndex]))}));
 function score(layout,{onlyIds=null}={}){
  const g=layout.mount?.groundPlaneStuds,L=layout.dimensions?.lengthStuds,plan=layout.bodyFirstCabin?.plan,reg=Object.fromEntries((plan?.regions??[]).map(r=>[r.role==='windscreen'?'front':'rear',r]));
  const withheld=reason=>({schema,reason,eligible:false,appearance:{},parts:[],views:specs.map(s=>({id:s.id,target:s.count,match:0,spill:0,uncertain:0})),...flags});
  if(!Number.isFinite(g)||!Number.isFinite(L)||L<=0||!reg.front||!reg.rear||!layout.target?.stations?.length)return withheld('No distinct fixed cabin envelope.');
  if(!layout.placements?.length||!C.validateAssembly(layout.placements).ok||!B.audit(layout.placements).complete||!B.verifyRoundTrip(layout.placements).unchanged)return withheld('No exact connected mapped candidate.');
  if(!specs[0].count||!specs.slice(1,3).some(s=>s.count))return withheld('No cross-view observed window colour corroboration.');
  const allowed=onlyIds?new Set(onlyIds):null,existing={...layout.featureBodywork?.appearance,...layout.fascia?.appearance,...layout.cabinGlazing?.appearance,...layout.endGlazing?.appearance};
  const records=B.exportModel(layout.placements).records,ids=layout.placements.map(p=>p.id),rows=layout.placements.map(p=>({id:p.id,part:p.part,matched:0,upright:0,spill:0,uncertain:0,sources:{}})),dims=layout.placements.map(p=>{const x=C.place(p);return kinds.has(x.def.kind)&&x.cells?.length?[0,1,2].map(k=>Math.max(...x.cells.map(c=>c.box.max[k]))-Math.min(...x.cells.map(c=>c.box.min[k]))):null;});
  function oriented(d,id){if(!d||d[1]<.95)return false;const side=d[2]<=.82*d[1]&&d[0]>=1.25,end=d[0]<=.82*d[1]&&d[2]>=1.25;return id==='left'?side:id==='overhead'?side||end:end;}
  function point(s,i,d){const f=s.frame,u=((i%N.WIDTH)+.5-f.ox)/f.scale,v=(f.oy-Math.floor(i/N.WIDTH)-.5)/f.scale;return f.u.map((x,j)=>u*x+v*f.v[j]+d*f.n[j]+(j===1?g:0));}
  function near(s,i,depth){if(!Number.isFinite(depth))return false;const p=point(s,i,depth);if(p[0]<0||p[0]>L)return false;const half=Cabin.targetHalf(layout,plan,p[0]);if(!Number.isFinite(half))return false;
   if(s.id==='left')return p[2]*Math.sign(s.frame.n[2])>=half-2&&p[2]*Math.sign(s.frame.n[2])<=half+1.5;
   if(s.id==='overhead'){const st=layout.target.stations[Math.max(0,Math.min(layout.target.stations.length-1,Math.round(p[0])))];return Number.isFinite(st?.top)&&Math.abs(p[1]-(st.top+g))<=2&&Math.abs(p[2])<=half+1.5;}
   const r=reg[s.id],lo=r.foot[1],hi=r.crest[1];if(hi<=lo||p[1]<lo-.65||p[1]>hi+.65)return false;const t=Math.max(0,Math.min(1,(p[1]-lo)/(hi-lo)));return Math.abs(p[0]-(r.foot[0]+t*(r.crest[0]-r.foot[0])))<=2.25;
  }
  const rasters=[];
  // Exact frontmost native owners. Ambiguous tie pixels never qualify.
  for(const s of specs){const depth=new Float64Array(size).fill(-Infinity),owner=new Int32Array(size).fill(-1),ambiguous=new Uint8Array(size),data=new Uint8ClampedArray(size*4);
   for(const [j,r] of records.entries()){const q=P.project(R.recordMesh(r,meshes.get(r.modelId),g),s.frame,{depth,owner,ambiguous,ownerId:j,data,colour:[160,170,180]});if(q.clipped)return withheld('Native source owner projection clips '+s.id);}
   for(let i=0;i<size;i++){const j=owner[i];if(j<0)continue;const r=rows[j],v=r.sources[s.id]??(r.sources[s.id]={match:0,spill:0,uncertain:0,wrongOrientation:0,wrongDepth:0});if(ambiguous[i]){v.uncertain++;r.uncertain++;continue;}const hit=s.mask[i]===1,face=oriented(dims[j],s.id),physical=hit&&near(s,i,depth[i]);if(hit&&!face)v.wrongOrientation++;if(hit&&face&&!physical)v.wrongDepth++;if(hit&&face&&physical){v.match++;r.matched++;if(s.id!=='overhead')r.upright++;}else{v.spill++;r.spill++;}}
   rasters.push({depth,owner,ambiguous});
  }
  const chosen=rows.filter(r=>(!allowed||allowed.has(r.id))&&!Object.hasOwn(existing,r.id)&&r.upright>=4&&r.spill===0&&r.uncertain===0),selected=new Set(chosen.map(r=>r.id)),views=specs.map((s,j)=>{const q=rasters[j],mask=new Uint8Array(size);let match=0,spill=0,uncertain=0;for(let i=0;i<size;i++){const k=q.owner[i];if(k<0||!selected.has(ids[k]))continue;if(q.ambiguous[i])uncertain++;else if(s.mask[i]&&oriented(dims[k],s.id)&&near(s,i,q.depth[i])){match++;mask[i]=1;}else spill++;}return {id:s.id,target:s.count,match,spill,uncertain,mask};});
  if(views.some(v=>v.spill||v.uncertain))throw Error('Whole-part colour selection has unresolved owner spill.');
  return {schema,eligible:chosen.length>0,appearance:Object.fromEntries(chosen.map(r=>[r.id,'glass'])),parts:chosen,diagnostics:{possible:rows.filter(r=>r.matched>0).length,beforeExisting:rows.filter(r=>r.matched>0&&!Object.hasOwn(existing,r.id)).length,geometryOrSpillRejected:rows.filter(r=>r.matched>0&&(r.spill||r.uncertain)).length},views,...flags};
 }
 return Object.freeze({score});
}
function apply(layout,report){if(!report?.eligible||report.schema!==schema||report.physicalFitCertified!==false||report.parts?.length!==Object.keys(report.appearance??{}).length||report.views?.some(v=>v.spill||v.uncertain))throw Error('No strictly supported window appearance alternative.');
 const existing={...layout.featureBodywork?.appearance,...layout.fascia?.appearance,...layout.cabinGlazing?.appearance,...layout.endGlazing?.appearance},ids=new Set(layout.placements.map(p=>p.id));
 if(Object.entries(report.appearance).some(([id,role])=>role!=='glass'||!ids.has(id)||Object.hasOwn(existing,id))||report.parts.some(r=>r.upright<4||r.spill||r.uncertain))throw Error('Existing or unsupported preview role changed.');
 return {...layout,cabinGlazing:{...layout.cabinGlazing,appearance:{...layout.cabinGlazing?.appearance,...report.appearance},registeredColourScope:'Opaque preview colour inferred from actual observed sources; no transparent material or colour availability certification.',physicalFitCertified:false}};
}
return Object.freeze({schema,collect,fromIntake,create,apply});
});
