/* Focused diagrams of the exact already-seated inspection interfaces.
 * Context deliberately omitted; these are NOT insertion or motion diagrams.
 * Colours identify mechanism roles, not the native inventory colours. */
(function(root,f){const l=typeof module==='object'&&module.exports,api=f(l?require('./car-steering-instruction-checkpoints'):root.TechnicSteeringInstructionCheckpoints,l?require('./connections'):root.TechnicConnections,l?require('./cad-bridge'):root.TechnicCadBridge,l?require('./cad-native-raster'):root.TechnicCADNativeRaster,l?require('./cad-fixed-projection'):root.TechnicCADFixedProjection,l?require('./car-nine-view-evaluation'):root.TechnicNineViewEvaluation);if(l)module.exports=api;else root.TechnicSteeringCheckpointVisuals=api;})(typeof globalThis!=='undefined'?globalThis:this,function(E,C,B,R,P,N){
'use strict';
const schema='technic-steering-checkpoint-visuals-v1',W=N.WIDTH*2,H=N.HEIGHT*2,S=W*H,colours={fixed:[132,151,171],left:[49,116,191],right:[49,116,191],tie:[237,145,43],context:[208,218,226]},dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),assert=(v,m)=>{if(!v)throw Error('Steering checkpoint visual withheld: '+m);};
function frame(meshes,cam){
 let l=Infinity,r=-Infinity,b=Infinity,t=-Infinity;
 for(const m of meshes)for(const v of m.vertices){const x=dot(v,cam.u),y=dot(v,cam.v);l=Math.min(l,x);r=Math.max(r,x);b=Math.min(b,y);t=Math.max(t,y);}
 assert([l,r,b,t].every(Number.isFinite),'empty native source');const scale=Math.min((N.WIDTH-26)/Math.max(.25,r-l),(N.HEIGHT-26)/Math.max(.25,t-b));return {...cam,scale,ox:N.WIDTH/2-(l+r)*scale/2,oy:N.HEIGHT/2+(b+t)*scale/2};
}
function diagram(parts,cam,seats){
 const f=frame(parts.map(x=>x.mesh),cam),depth=new Float64Array(S).fill(-Infinity),owner=new Int32Array(S).fill(-1),data=new Uint8ClampedArray(S*4);
 for(const [i,p] of parts.entries())assert(!P.project(p.mesh,f,{depth,data,owner,ownerId:i,colour:colours[p.role]},2).clipped,'fitted native geometry clipped');
 const visible=new Uint32Array(parts.length);for(let i=0;i<S;i++){if(owner[i]>=0)visible[owner[i]]++;else data.set([244,247,250,255],i*4);}
 const markers=seats.map((s,i)=>{const x=Math.round((f.ox+dot(s.point,f.u)*f.scale)*2),y=Math.round((f.oy-dot(s.point,f.v)*f.scale)*2);assert(x>=9&&x<W-9&&y>=9&&y<H-9,'nominal seat marker clipped');return {index:i+1,x,y,mate:s.mate};});
 // These are deliberately visible overlays, including hidden mating centres.
 const pixel=(x,y,c)=>{x=Math.round(x);y=Math.round(y);if(x>=0&&x<W&&y>=0&&y<H)data.set(c,(y*W+x)*4);};
 for(const m of markers)for(let a=0;a<96;a++){const t=a*Math.PI/48;for(const [r,c] of [[8,[255,255,255,255]],[7,[18,65,101,255]],[6,[18,65,101,255]]])pixel(m.x+r*Math.cos(t),m.y+r*Math.sin(t),c);}
 return {camera:cam.id,markers,visible:parts.map((p,i)=>({id:p.id,pixels:visible[i]})),image:{width:W,height:H,data}};
}
function build(layout,access,evidence,meshes){
 E.verify(layout,access,evidence);const raw=layout.placements,by=new Map(raw.map(x=>[x.id,x])),groups=layout.researchSteering.kinematics.groups,ground=layout.mount?.groundPlaneStuds??0,records=new Map(B.exportModel(raw).records.map(r=>[r.id,r])),native=new Map();
 const part=id=>{if(native.has(id))return native.get(id);const r=records.get(id);assert(r&&by.has(id),'unknown part');const p={id,role:groups[id]||'fixed',mesh:R.recordMesh(r,meshes.get(r.modelId),ground)};assert(colours[p.role],'unknown mechanism role');native.set(id,p);return p;};
 const stepById=new Map(access.report.steps.flatMap(s=>s.placementIds.map(id=>[id,s.number]))),neighbors=new Map(raw.map(p=>[p.id,new Set()]));for(const m of C.validateAssembly(raw).mates){neighbors.get(m.shaft)?.add(m.host);neighbors.get(m.host)?.add(m.shaft);}
 const target={frontEnd:layout.source.frontEnd},cameras=N.poses.map(p=>({...N.camera(target,p),id:p.id})),choose=ids=>ids.map(id=>cameras.find(x=>x.id===id));
 const checkpoints=evidence.checkpoints.flatMap(check=>{
  const rows=evidence.jointRows.filter(r=>check.requiredMates.some(m=>JSON.stringify(m)===JSON.stringify(r.mate)));
  const families=check.id==='front-assembly-complete'?[{side:'both',rows,ids:check.parts.map(p=>p.id),cameras:['overhead','front','front-left','front-right']}]:['left','right'].map(side=>{const separate=rows.filter(r=>[r.mate.shaft,r.mate.host].some(id=>groups[id]===side));return {side,rows:separate,ids:[...new Set(separate.flatMap(r=>[r.mate.shaft,r.mate.host]))],cameras:['front','overhead',side==='left'?'left':'right',side==='left'?'front-left':'front-right']};});
  return families.map(f=>{
   assert(f.ids.length&&f.rows.length&&f.ids.every(id=>check.parts.some(p=>p.id===id)),'checkpoint subset not in source sequence');const parts=f.ids.map(part);
   const seats=f.rows.map(r=>{const m=r.mate,pos=C.place(by.get(m.host)).ports.find(p=>p.index===m.port)?.center;assert(pos?.length===3&&pos.every(Number.isFinite),'missing exact mating centre');return {mate:m,point:pos.map((v,i)=>i===1?v-ground:v)};});
   let views=choose(f.cameras).map(cam=>diagram(parts,cam,seats));const visible=new Set(views.flatMap(v=>v.visible.filter(x=>x.pixels>0).map(x=>x.id)));
   const hidden=f.ids.filter(id=>!visible.has(id));
   if(check.id!=='front-assembly-complete')assert(hidden.length===0,'isolated interface contains an obscured part');
   // Add immediate seated structural context independently of the isolated
   // inspection views. Never show a later-installed part in this checkpoint.
   const main=new Set(f.ids),contextIds=[...new Set(f.ids.flatMap(id=>[...neighbors.get(id)]))].filter(id=>!main.has(id)&&stepById.get(id)<=check.afterStep&&part(id).role==='fixed').sort();
   const context=contextIds.map(id=>({...part(id),role:'context'})),contextCameras=f.side==='both'?['front-left','overhead']:['front',f.side==='left'?'front-left':'front-right'];
   const contextViews=context.length?choose(contextCameras).map(cam=>diagram(parts.concat(context),cam,seats)):[];
   assert(contextIds.every(id=>stepById.get(id)<=check.afterStep),'future part shown in context');
   return {id:check.id+'-'+f.side,checkpointId:check.id,side:f.side,afterStep:check.afterStep,afterChapter:check.afterChapter,parts:f.ids.map(id=>({...check.parts.find(p=>p.id===id),role:part(id).role})),seats,hiddenInAllViews:hidden,views,contextParts:contextIds.map(id=>({id,part:by.get(id).part,step:stepById.get(id)})),contextViews};
  });
 });
 return {schema,placementHash:evidence.placementHash,chapterHash:evidence.chapterHash,checkpoints,colours,scope:'Isolated, final seated CAD inspection details. Isolated views omit other parts; optional pale context shows only immediately connected parts already seated at this checkpoint. Rings may mark obscured nominal seat centres. Colours identify stationary, wheel-side moving and tie-link roles, not inventory colour. No physical assembly, load or motion certificate.',physicalFitCertified:false,independentCADAccepted:false};
}
return Object.freeze({schema,build,width:W,height:H});
});
