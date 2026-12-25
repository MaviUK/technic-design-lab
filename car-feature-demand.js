/* Feature-specific 3D demand and actual visible-part evidence. The inputs
 * are heuristically detected contrast boxes, not semantic ground truth. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports,api=factory(local?require('./car-nine-view-evaluation'):root.TechnicNineViewEvaluation,local?require('./cad-native-raster'):root.TechnicCADNativeRaster,local?require('./cad-fixed-projection'):root.TechnicCADFixedProjection,local?require('./cad-bridge'):root.TechnicCadBridge,local?require('./car-fixed-view-visuals'):root.TechnicFixedViewVisuals,local?require('./parts'):root.TechnicParts);
 if(local)module.exports=api;else root.TechnicFeatureDemand=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(N,R,Projection,B,Visuals,Parts){
 'use strict';
 const W=N.WIDTH,H=N.HEIGHT,SIZE=W*H,pitch=.5,schema='technic-feature-surface-demand-v1',policy=Object.freeze({maxCues:20,maxCandidates:2,minPixels:12,minRawFraction:.7,minHullFraction:.7,maxSurfaceRecession:1.25,maxSurfaceProtrusion:1,maxDemandSamples:256,minPartPixels:8,minRolePrecision:.6,maxConflictingRoleFraction:.1});
 const scope='Local reviewed orthogonal colour/contrast cue boxes, not semantic segmentation. 3D demand points are outer faces of the estimated half-stud hull, not recovered glass, lamps, cavities or material measurements. Visible placement IDs use checked source depth; suggested body coverage is not a colour availability, working light, transparent mould, connection, motion, independent CAD or physical build certificate.';
 const views={'side-window':'side',windscreen:'front','rear-window':'rear',headlight:'front','rear-lamp':'rear',grille:'front','front-bumper':'front','rear-bumper':'rear'},round=x=>Math.round(x*1e4)/1e4||0,axis=v=>v.findIndex(x=>Math.abs(x)>.999999),vec=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite),percent=(a,b)=>b?round(100*a/b):null;
 const partKinds=new Set(['panel','tile','plate','slope','beam','technic-brick']);
 function validCue(c){const b=c?.box;return Object.hasOwn(views,c?.role)&&views[c.role]===c.view&&b&&['left','top','width','height'].every(k=>Number.isFinite(b[k])&&b[k]>=0&&b[k]<=1)&&b.width>0&&b.height>0&&b.left+b.width<=1.001&&b.top+b.height<=1.001&&(['headlight','rear-lamp'].includes(c.role)?['image-left','image-right'].includes(c.pair):c.pair==null);}
 function hullSample(target,f,pixel){
   const g=target?.grid,a=axis(f.n),ui=axis(f.u),vi=axis(f.v);
   if(!g||a<0||ui<0||vi<0||new Set([a,ui,vi]).size!==3||![f.n,f.u,f.v].every(vec)||!Number.isFinite(f.scale)||f.scale<=0)throw Error('Demand needs orthogonal shared cameras and estimated hull.');
   const su=(pixel%W+.5-f.ox)/f.scale,sv=(f.oy-Math.floor(pixel/W)-.5)/f.scale,point=f.u.map((v,i)=>su*v+sv*f.v[i]),q=point.map(v=>Math.floor(v/pitch));
   if([ui,vi].some(i=>q[i]<g.lo[i]||q[i]>=g.hi[i]))return null;
   const sign=Math.sign(f.n[a]),step=-sign,start=sign>0?g.hi[a]-1:g.lo[a],end=sign>0?g.lo[a]-1:g.hi[a];
   for(q[a]=start;q[a]!==end;q[a]+=step){
     const i=((q[0]-g.lo[0])*g.n[1]+q[1]-g.lo[1])*g.n[2]+q[2]-g.lo[2];
     if(g.cells[i]===1){
       const surface=q.map((v,i)=>(v+(i===a?(sign>0?1:0):.5))*pitch);
       return {pixel,key:q.join(','),position:surface,depth:surface[a]*sign};
     }
   }
   return null;
 }
 function prepare(prepared,cues,frontDirection){
   const report={schema,status:'withheld',regions:[],withheld:[],scope,policy,independentCADAccepted:false,physicalFitCertified:false};
   const fail=reason=>({report:{...report,reason},regions:[]});
   if(!cues||cues.schema!=='technic-car-feature-cues-v1'||cues.physicalFitCertified!==false||!Array.isArray(cues.features)||cues.features.length>policy.maxCues||!['left','right'].includes(frontDirection))return fail('No reviewed local colour/contrast cues.');
   const {target,frames,registered,refs}=prepared??{};
   if(target?.schema!=='technic-vehicle-target-v1'||target.frontEnd!==frontDirection||!Array.isArray(frames)||frames.length!==9||!Array.isArray(registered)||registered.length!==9||!Array.isArray(refs)||refs.length!==9)return fail('No exact shared target and registered reference.');
   const regions=[],seen=new Set();
   for(const cue of cues.features){
     if(!validCue(cue))continue;
     const view=cue.view==='side'?'left':cue.view,index=N.poses.findIndex(p=>p.id===view),f=frames[index],r=registered[index],ref=refs[index]?.mask,id=cue.role+(cue.pair?':'+cue.pair:'');
     if(seen.has(id))return fail('Duplicate cue role or pair identity.');seen.add(id);
     const reject=reason=>report.withheld.push({id,role:cue.role,view,reason});
     if(!ref||!r||r.clipped||r.mask.length!==SIZE||f?.pose?.id!==view||r.mask.some(v=>v!==0&&v!==1)){reject('No unclipped labelled raw reference.');continue;}
     const reg=N.registration(ref,f),b=cue.box,flip=cue.view==='side'&&frontDirection==='right',left=flip?1-b.left-b.width:b.left,box={left:reg.left+left*ref.width*reg.scale,right:reg.left+(left+b.width)*ref.width*reg.scale,top:reg.top+b.top*ref.height*reg.scale,bottom:reg.top+(b.top+b.height)*ref.height*reg.scale};
     if(reg.clipped){reject('Source registration clipped.');continue;}
     let pixels=0,raw=0;const samples=[];
     for(let y=Math.max(0,Math.floor(box.top));y<Math.min(H,Math.ceil(box.bottom));y++)for(let x=Math.max(0,Math.floor(box.left));x<Math.min(W,Math.ceil(box.right));x++){
       if(x+.5<box.left||x+.5>=box.right||y+.5<box.top||y+.5>=box.bottom)continue;
       pixels++;const pixel=y*W+x;if(!r.mask[pixel])continue;raw++;const sample=hullSample(target,f,pixel);if(sample)samples.push(sample);
     }
     if(raw<policy.minPixels||raw/Math.max(1,pixels)<policy.minRawFraction||samples.length<policy.minPixels||samples.length/raw<policy.minHullFraction){reject('Too little raw silhouette and estimated surface corroboration in this cue.');continue;}
     const row={id,role:cue.role,view,rawPixels:raw,estimatedSurfacePixels:samples.length,rawFraction:round(raw/pixels),hullFraction:round(samples.length/raw),fixedBox:box,physicalFitCertified:false};
     report.regions.push(row);regions.push({...row,index,samples});
   }
   if(!regions.length)return fail('No cue has sufficient labelled raw silhouette and estimated surface evidence.');
   report.status='estimated-cue-surfaces';return {report,regions};
 }
 function depthOwners(design,prepared,visuals,meshes,indices){
   if(!design?.id||!Array.isArray(design.placements)||!design.placements.length||design.placements.length>500||!Array.isArray(design.bodyModules)||!Number.isFinite(design.ground??0)||!B.verifyRoundTrip(design.placements).unchanged||visuals?.schema!==Visuals.schema||!Array.isArray(visuals.source)||visuals.source.length!==9)throw Error('Exact mapped body and checked source masks required.');
   const records=B.exportModel(design.placements).records,byId=new Map(design.placements.map(p=>[p.id,p])),body=design.bodyModules.flatMap(m=>m.added),bodyIds=new Set(body.map(p=>p.id));
   if(records.length!==byId.size||bodyIds.size!==body.length||body.some(p=>JSON.stringify(p)!==JSON.stringify(byId.get(p.id))))throw Error('Body part membership or mapped inventory changed.');
   const parts=records.map(r=>{const raw=byId.get(r.id);if(!raw||r.part!==raw.part)throw Error('Native placement identity changed.');return {id:r.id,part:r.part,body:bodyIds.has(r.id)&&partKinds.has(Parts.byId[r.part]?.kind),mesh:R.recordMesh(r,meshes.get(r.modelId),design.ground??0)};});
   const maps=new Map();
   for(const i of indices){
     const f=prepared.frames[i],expected=visuals.source[i];if(f.pose.id!==expected?.id||expected.clipped)throw Error('Exact unclipped candidate source view required: '+f.pose.id);
     const depth=new Float64Array(SIZE).fill(-Infinity),owner=new Int32Array(SIZE).fill(-1),ambiguous=new Uint8Array(SIZE),data=new Uint8ClampedArray(SIZE*4),mask=new Uint8Array(SIZE);
     let clipped=false;
     for(const [j,p] of parts.entries()){const r=Projection.project(p.mesh,f,{depth,owner,ambiguous,ownerId:j,data,colour:[160,170,180]});clipped||=r.clipped;for(let k=0;k<SIZE;k++)mask[k]|=r.mask[k];}
     const exact=Visuals.unpackMask(expected.bits);if(clipped!==expected.clipped||mask.some((v,k)=>v!==exact[k]||v!==Number(owner[k]>=0)||v!==Number(depth[k]>-Infinity)))throw Error('Visible part ownership does not reproduce exact measured foreground.');
     const counts=new Uint32Array(parts.length);for(const a of owner)if(a>=0)counts[a]++;
     maps.set(i,{depth,owner,ambiguous,counts});
   }
   return {parts,maps};
 }
 // Add-only depth delta for bounded candidate screening. The finalist
 // is always reprojected independently from all exact source triangles.
 function extendOwners(state,prepared,added,meshes,ground=0){
   if(!Array.isArray(state?.parts)||!(state.maps instanceof Map)||!Array.isArray(added)||!added.length||added.length>24||new Set([...state.parts.map(p=>p.id),...added.map(p=>p.id)]).size!==state.parts.length+added.length||!B.verifyRoundTrip(added).unchanged)throw Error('Invalid distinct added mapped placements.');
   const records=B.exportModel(added).records,extra=records.map(r=>({id:r.id,part:r.part,body:partKinds.has(Parts.byId[r.part]?.kind),mesh:R.recordMesh(r,meshes.get(r.modelId),ground)})),parts=[...state.parts,...extra],maps=new Map();
   for(const [i,old] of state.maps){
     const depth=new Float64Array(old.depth),owner=new Int32Array(old.owner),ambiguous=new Uint8Array(old.ambiguous),data=new Uint8ClampedArray(SIZE*4),f=prepared.frames[i];
     for(const [j,p] of extra.entries())if(Projection.project(p.mesh,f,{depth,owner,ambiguous,ownerId:state.parts.length+j,data,colour:[160,170,180]}).clipped)throw Error('Added part clips fixed reference.');
     const counts=new Uint32Array(parts.length);for(const j of owner)if(j>=0)counts[j]++;
     maps.set(i,{depth,owner,ambiguous,counts});
   }
   return {parts,maps};
 }
 function assess(study,parts,maps){
   const results=[],covered=new Map(),visibleByView=new Map();
   for(const r of study.regions){
     const map=maps.get(r.index);if(!map)throw Error('Missing exact part owner view.');
     const tally={supported:0,missing:0,recessed:0,protruding:0,nonBody:0,ambiguous:0},partCounts=new Map(),demands=new Map();
     visibleByView.set(r.index,map.counts);
     for(const s of r.samples){
       const i=map.owner[s.pixel];let reason;
       if(i<0)reason='missing';
       else if(map.ambiguous?.[s.pixel])reason='ambiguous';
       else{const d=s.depth-map.depth[s.pixel];reason=d>policy.maxSurfaceRecession?'recessed':d< -policy.maxSurfaceProtrusion?'protruding':!parts[i]?.body?'nonBody':'supported';}
       tally[reason]++;
       if(reason==='supported'){partCounts.set(i,(partCounts.get(i)||0)+1);continue;}
       const key=s.key+':'+reason,known=demands.get(key);if(known)known.pixels++;else demands.set(key,{position:s.position,reason,pixels:1});
     }
     const witnesses=[...partCounts].sort((a,b)=>b[1]-a[1]||parts[a[0]].id.localeCompare(parts[b[0]].id)).map(([i,pixels])=>{const total=map.counts[i],row={placementId:parts[i].id,partId:parts[i].part,pixels,visiblePixels:total,precisionPercent:percent(pixels,total)};if(!covered.has(i))covered.set(i,new Map());const byRole=covered.get(i);if(!byRole.has(r.role))byRole.set(r.role,[]);byRole.get(r.role).push({view:r.index,pixels,total});return row;});
     const points=[...demands.values()].sort((a,b)=>b.pixels-a.pixels||a.reason.localeCompare(b.reason)||a.position.join(',').localeCompare(b.position.join(',')));
     results.push({id:r.id,role:r.role,view:r.view,estimatedSurfacePixels:r.samples.length,tally,supportedPercent:percent(tally.supported,r.samples.length),visibleBodyParts:witnesses,demandSampleCount:points.length,demandSamples:points.slice(0,policy.maxDemandSamples),physicalFitCertified:false});
   }
   // One placement may span different semantic zones. Never assign both.
   // A dark/bright cue is NOT proof that any catalogue colour exists.
   const hints=[],conflicts=[];
   for(const [i,roles] of covered){
     const ranked=[...roles].map(([role,rows])=>({role,pixels:rows.reduce((s,r)=>s+r.pixels,0),precision:Math.max(...rows.map(r=>r.pixels/r.total))})).sort((a,b)=>b.pixels-a.pixels||a.role.localeCompare(b.role)),best=ranked[0],runner=ranked[1];
     if(runner&&runner.pixels>=best.pixels*policy.maxConflictingRoleFraction){conflicts.push({placementId:parts[i].id,roles:ranked.map(r=>r.role)});continue;}
     if(best.pixels>=policy.minPartPixels&&best.precision>=policy.minRolePrecision)hints.push({placementId:parts[i].id,partId:parts[i].part,role:best.role,cuePixels:best.pixels,highestViewPrecisionPercent:round(100*best.precision),colourAvailabilityVerified:false,transparentMouldVerified:false});
   }
   return {regions:results,hints,conflicts,physicalFitCertified:false};
 }
 function review(study,prepared,candidate,meshes){
   if(study?.report?.status!=='estimated-cue-surfaces'||!study.regions.length)throw Error('No qualified estimated feature surface demand.');
   const {parts,maps}=depthOwners(candidate.design,prepared,candidate.visuals,meshes,[...new Set(study.regions.map(r=>r.index))]);
   return {candidateId:candidate.design.id,status:'measured-estimated-demand',...assess(study,parts,maps),independentCADAccepted:false,physicalFitCertified:false};
 }
 return Object.freeze({schema,policy,scope,prepare,review,hullSample,assess,depthOwners,extendOwners});
});
