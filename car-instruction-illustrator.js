/* Local provisional construction illustrations of replayed nominal operations.
 * Fitted illustration cameras are deliberately separate from visual scoring. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports,api=factory(local?require('./car-candidate-access'):root.TechnicCandidateAccess,local?require('./car-candidate-surface'):root.TechnicCandidateSurface,local?require('./cad-bridge'):root.TechnicCadBridge,local?require('./cad-native-raster'):root.TechnicCADNativeRaster,local?require('./cad-fixed-projection'):root.TechnicCADFixedProjection,local?require('./car-nine-view-evaluation'):root.TechnicNineViewEvaluation,local?require('./parts'):root.TechnicParts);
 if(local)module.exports=api;else root.TechnicInstructionIllustrator=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(Access,Surface,B,R,P,N,Parts){
 'use strict';
 const schema='technic-provisional-instruction-illustrations-v1',W=N.WIDTH*2,H=N.HEIGHT*2,SIZE=W*H,scope='Provisional diagrams of exact seated nominal operation membership, not physical building instructions. Amber is newly added geometry, not a LEGO colour. Fitted cameras are not comparison scores. Approach direction is a conservative bounded model, not a validated insertion path; flexibility, support, fingers/tools, load, motion and physical buildability remain unverified.';
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 function fit(parts,camera){
   let l=Infinity,r=-Infinity,b=Infinity,t=-Infinity;
   for(const p of parts)for(const v of p.mesh.vertices){const x=dot(v,camera.u),y=dot(v,camera.v);l=Math.min(l,x);r=Math.max(r,x);b=Math.min(b,y);t=Math.max(t,y);}
   if(![l,r,b,t].every(Number.isFinite))throw Error('No checked geometry to illustrate.');
   const scale=Math.min((N.WIDTH-20)/Math.max(1,r-l),(N.HEIGHT-20)/Math.max(1,t-b));
   return {...camera,scale,ox:N.WIDTH/2-(l+r)*scale/2,oy:N.HEIGHT/2+(b+t)*scale/2};
 }
 function image(parts,camera,added,label){
   const frame=fit(parts,camera),depth=new Float64Array(SIZE).fill(-Infinity),data=new Uint8ClampedArray(SIZE*4);
   for(const p of parts){
     const colour=added.has(p.id)?[238,147,40]:Parts.byId[p.part]?.kind==='tyre'?[65,70,77]:[161,175,188];
     if(P.project(p.mesh,frame,{depth,data,colour},2).clipped)throw Error('Fitted instruction geometry clipped.');
   }
   let visibleNewPixels=0,foreground=0;
   for(let i=0;i<SIZE;i++){
     if(depth[i]===-Infinity)data.set([237,240,243,255],i*4);
     else{foreground++;if(data[i*4]>data[i*4+2]+15)visibleNewPixels++;}
   }
   if(!foreground)throw Error('No visible checked source geometry.');
   return {label,visibleNewPixels,image:{width:W,height:H,data}};
 }
 async function prepare({design,access,reference,visuals},meshes,progress=()=>{}){
   if(!design||access?.candidateId!==design.id||access.schema!==Access.schema||access.report?.status!==Access.complete||access.independentCADAccepted!==false||access.physicalFitCertified!==false||!access.chaptersLdr||JSON.stringify(access.placements)!==JSON.stringify(design.placements))throw Error('A complete exact local access review is required.');
   progress('Replaying the exact complete nominal construction plan…');
   const verified=await Access.review(design);
   if(verified.report.status!==Access.complete||verified.placementHash!==access.placementHash||JSON.stringify(verified.report)!==JSON.stringify(access.report)||verified.chaptersLdr!==access.chaptersLdr)throw Error('Provisional sequence changed during exact replay.');
   progress('Checking the complete measured source geometry…');
   const checked=Surface.render({design,reference,visuals},meshes);
   if(checked.views.some(v=>v.clipped))throw Error('Complete measured source geometry is clipped.');
   const records=B.exportModel(design.placements).records,rawById=new Map(design.placements.map(p=>[p.id,p])),partById=new Map(records.map(r=>[r.id,{id:r.id,part:r.part,mesh:R.recordMesh(r,meshes.get(r.modelId),design.ground??0)}]));
   const byKey=new Map(),operations=[];
   function visit(steps,ancestors=[],expected){
     if(!Array.isArray(steps)||!steps.length||ancestors.length>3)throw Error('Invalid internal construction sequence.');
     const seen=new Set();
     for(const [i,s] of steps.entries()){
       const path=[...ancestors,i+1],key=path.join('.'),ids=s.placementIds;
       if(s.number!==i+1||!Array.isArray(ids)||!ids.length||new Set(ids).size!==ids.length||ids.some(id=>!partById.has(id)||seen.has(id))||s.physicalFitCertified!==false)throw Error('Operation membership changed.');
       if(s.internalSteps)visit(s.internalSteps,path,ids);
       for(const id of ids)seen.add(id);
       const prefix=[...seen],label=(ancestors.length?'Subassembly ':'Vehicle operation ')+key+(s.internalSteps?' · attach preassembled group':'');
       const row={key,label,scope:ancestors.length?'subassembly':'vehicle',addedCount:ids.length,seatedCount:prefix.length,conditional:s.conditional??null,hasInternal:!!s.internalSteps};
       byKey.set(key,{row,step:s,prefix});operations.push(row);
     }
     if(seen.size!==expected.length||expected.some(id=>!seen.has(id)))throw Error('Construction family does not cover its exact placement membership.');
   }
   visit(verified.report.steps,[],records.map(r=>r.id));
   if(operations.length>records.length*4)throw Error('Instruction operation budget exceeded.');
   const front=reference.views.find(f=>f.id==='front-left'),rear=reference.views.find(f=>f.id==='rear-right');
   function render(key){
     const entry=byKey.get(key);if(!entry)throw Error('Unknown replayed operation.');
     const {row,step,prefix}=entry,added=new Set(step.placementIds),parts=prefix.map(id=>partById.get(id)),newParts=step.placementIds.map(id=>partById.get(id)),views=[image(parts,front,added,'Current assembly — front-left'),image(parts,rear,added,'Current assembly — rear-right'),image(newParts,front,added,'New components only — final seated positions')];
     return {schema,candidateId:design.id,placementHash:verified.placementHash,operation:row,addedIds:step.placementIds,prefixIds:prefix,inventory:B.exportModel(step.placementIds.map(id=>rawById.get(id))).inventory,insertionDirectionLabel:step.insertionDirectionLabel,travelStuds:step.travelStuds,temporarySupportMayBeRequired:step.temporarySupportMayBeRequired,incompleteShaftSeats:step.incompleteShaftSeats,views,scope,independentCADAccepted:false,physicalFitCertified:false};
   }
   return {summary:{schema,candidateId:design.id,placementHash:verified.placementHash,operations,scope,independentCADAccepted:false,physicalFitCertified:false},render};
 }
 return Object.freeze({schema,prepare,width:W,height:H,scope});
});
