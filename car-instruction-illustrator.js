/* Local provisional construction illustrations of replayed nominal operations.
 * Fitted illustration cameras are deliberately separate from visual scoring. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports,api=factory(local?require('./car-candidate-access'):root.TechnicCandidateAccess,local?require('./car-candidate-surface'):root.TechnicCandidateSurface,local?require('./cad-bridge'):root.TechnicCadBridge,local?require('./cad-native-raster'):root.TechnicCADNativeRaster,local?require('./cad-fixed-projection'):root.TechnicCADFixedProjection,local?require('./car-nine-view-evaluation'):root.TechnicNineViewEvaluation,local?require('./parts'):root.TechnicParts,local?require('./connections'):root.TechnicConnections);
 if(local)module.exports=api;else root.TechnicInstructionIllustrator=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(Access,Surface,B,R,P,N,Parts,C){
 'use strict';
 const schema='technic-provisional-instruction-illustrations-v2',W=N.WIDTH*2,H=N.HEIGHT*2,SIZE=W*H,scope='Provisional diagrams of exact seated nominal operation membership, not physical building instructions. Amber is newly added geometry, not a LEGO colour. Fitted cameras are not comparison scores. Close-up rings mark exact nominal mating centres; arrows show modelled insertion direction, not distance. Approach direction is a conservative bounded model, not a validated insertion path; flexibility, support, fingers/tools, load, motion and physical buildability remain unverified.';
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 function fit(parts,camera){
   let l=Infinity,r=-Infinity,b=Infinity,t=-Infinity;
   for(const p of parts)for(const v of p.mesh.vertices){const x=dot(v,camera.u),y=dot(v,camera.v);l=Math.min(l,x);r=Math.max(r,x);b=Math.min(b,y);t=Math.max(t,y);}
   if(![l,r,b,t].every(Number.isFinite))throw Error('No checked geometry to illustrate.');
   const scale=Math.min((N.WIDTH-20)/Math.max(1,r-l),(N.HEIGHT-20)/Math.max(1,t-b));
   return {...camera,scale,ox:N.WIDTH/2-(l+r)*scale/2,oy:N.HEIGHT/2+(b+t)*scale/2};
 }
 function image(parts,camera,added,label,overlay=null){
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
   if(overlay)drawAttachment(data,frame,overlay);
   return {label,visibleNewPixels,image:{width:W,height:H,data}};
 }
 // Mark actual nominal contact centres, overlaid on checked source geometry.
 // These rings may deliberately show an obscured seat; the caption distinguishes
 // markers from visible surfaces. Arrow length is a display cue, not travel.
 const project=(v,f)=>[(f.ox+dot(v,f.u)*f.scale)*2,(f.oy-dot(v,f.v)*f.scale)*2];
 function drawAttachment(data,f,{seats,direction}){
   const colour=[24,89,147,255],white=[255,255,255,255],point=(x,y,c)=>{x=Math.round(x);y=Math.round(y);if(x>=0&&x<W&&y>=0&&y<H)data.set(c,(y*W+x)*4);};
   const line=(a,b,c,w=1)=>{const n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])*1.5));for(let i=0;i<=n;i++){const x=a[0]+(b[0]-a[0])*i/n,y=a[1]+(b[1]-a[1])*i/n;for(let dy=-w;dy<=w;dy++)for(let dx=-w;dx<=w;dx++)point(x+dx,y+dy,c);}};
   const d=[dot(direction,f.u),-dot(direction,f.v)],mag=Math.hypot(...d);if(!mag)throw Error('Attachment camera is aligned with insertion direction.');const u=d.map(v=>v/mag),n=[-u[1],u[0]];
   // Deduplicate coincident projected anchors only for drawing. Membership
   // remains exact in the returned seat list and is independently checked.
   const pixels=new Set();
   for(const seat of seats){const p=project(seat.point,f),k=p.map(Math.round).join(',');if(pixels.has(k))continue;pixels.add(k);
     for(let a=0;a<64;a++){const th=a*2*Math.PI/64;for(const [r,c] of [[7,white],[6,colour],[5,colour]])point(p[0]+Math.cos(th)*r,p[1]+Math.sin(th)*r,c);}
     const tip=p.map((v,i)=>v-u[i]*9),start=p.map((v,i)=>v-u[i]*30),wings=[-1,1].map(s=>tip.map((v,i)=>v-u[i]*9+n[i]*s*5));
     line(start,tip,white,2);line(start,tip,colour);for(const wing of wings){line(wing,tip,white,2);line(wing,tip,colour);}
   }
 }
 function attachmentSeats(step,prefix,added,rawById,ground=0){
   const used=new Set(prefix),rows=[];
   for(const m of step.finalBoundaryMates||[]){
     if(!['pin-joint','stud-pin-joint','free-rotation','keyed','stud-clutch'].includes(m.type))continue;
     if(!used.has(m.shaft)||!used.has(m.host)||added.has(m.shaft)===added.has(m.host))throw Error('Attachment boundary membership changed.');
     const centre=m.type==='stud-clutch'?m.center:C.place(rawById.get(m.host)).ports.find(p=>p.index===m.port)?.center;
     if(!Array.isArray(centre)||centre.length!==3||centre.some(v=>!Number.isFinite(v)))throw Error('Missing exact nominal mating centre.');
     rows.push({shaft:m.shaft,host:m.host,type:m.type,...(m.type==='stud-clutch'?{stud:m.stud,socket:m.socket}:{port:m.port}),point:centre.map((v,i)=>i===1?v-ground:v)});
   }
   return rows;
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
   const stockRecords=new Map();for(const r of records){const key=r.modelId+'|'+r.colour;if(!stockRecords.has(key))stockRecords.set(key,r);}
   function thumbnail(v){const {data}=v.image,w=W/2,h=H/2,small=new Uint8ClampedArray(w*h*4);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const at=((y*2)*W+x*2)*4,offset=(y*w+x)*4;for(let k=0;k<4;k++)small[offset+k]=Math.round((data[at+k]+data[at+4+k]+data[at+W*4+k]+data[at+W*4+4+k])/4);}return {...v,image:{width:w,height:h,data:small}};}
   function renderStock(modelId,colour){
     const r=stockRecords.get(modelId+'|'+colour);if(!r)throw Error('Unknown exact native stock entry.');
     const p=partById.get(r.id),name=Parts.byId[String(r.part)]?.name;if(typeof name!=='string'||!name.trim())throw Error('Native stock description missing.');
     const none=new Set(),views=[thumbnail(image([p],front,none,'Example orientation — front-left')),thumbnail(image([p],rear,none,'Example orientation — rear-right'))];
     return {schema:'technic-provisional-stock-preview-v1',candidateId:design.id,placementHash:verified.placementHash,modelId,colour,part:r.part,representativeId:r.id,name,views,physicalFitCertified:false,independentCADAccepted:false};
   }
   function render(key,{focused=false}={}){
     const entry=byKey.get(key);if(!entry)throw Error('Unknown replayed operation.');
     const {row,step,prefix}=entry,added=new Set(step.placementIds),parts=prefix.map(id=>partById.get(id)),newParts=step.placementIds.map(id=>partById.get(id)),views=focused?[image(newParts,front,added,'New components only — final seated positions')]:[image(parts,front,added,'Current assembly — front-left'),image(parts,rear,added,'Current assembly — rear-right'),image(newParts,front,added,'New components only — final seated positions')],seats=attachmentSeats(step,prefix,added,rawById,design.ground??0);
     const ids=new Set(step.placementIds);for(const s of seats){ids.add(s.shaft);ids.add(s.host);}
     const direction=step.insertionDirection;
     if(!Array.isArray(direction)||direction.length!==3||direction.filter(n=>Math.abs(n)===1).length!==1||direction.some(n=>![-1,0,1].includes(n)))throw Error('Invalid checked insertion direction.');
     const camera=[front,rear,...reference.views].filter(x=>Array.isArray(x.u)&&Array.isArray(x.v)).sort((a,b)=>Math.hypot(dot(direction,b.u),dot(direction,b.v))-Math.hypot(dot(direction,a.u),dot(direction,a.v)))[0];
     const detail=prefix.filter(id=>ids.has(id)).map(id=>partById.get(id));
     views.push(image(detail,camera,added,seats.length?'Attachment close-up — rings mark nominal seats, arrows indicate approach':'No earlier seated attachment in this operation',seats.length?{seats,direction}:null));
     return {schema,candidateId:design.id,placementHash:verified.placementHash,operation:row,addedIds:step.placementIds,prefixIds:prefix,inventory:B.exportModel(step.placementIds.map(id=>rawById.get(id))).inventory,insertionDirectionLabel:step.insertionDirectionLabel,travelStuds:step.travelStuds,temporarySupportMayBeRequired:step.temporarySupportMayBeRequired,incompleteShaftSeats:step.incompleteShaftSeats,attachmentSeats:seats,attachmentPartIds:prefix.filter(id=>ids.has(id)),views,scope,independentCADAccepted:false,physicalFitCertified:false};
   }
   return {summary:{schema,candidateId:design.id,placementHash:verified.placementHash,operations,scope,independentCADAccepted:false,physicalFitCertified:false},render,renderStock,renderFocused:key=>render(key,{focused:true})};
 }
 return Object.freeze({schema,prepare,attachmentSeats,width:W,height:H,scope});
});
