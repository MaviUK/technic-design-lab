/* Local provisional construction illustrations of replayed nominal operations.
 * Fitted illustration cameras are deliberately separate from visual scoring. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports,api=factory(local?require('./car-candidate-access'):root.TechnicCandidateAccess,local?require('./car-candidate-surface'):root.TechnicCandidateSurface,local?require('./cad-bridge'):root.TechnicCadBridge,local?require('./cad-native-raster'):root.TechnicCADNativeRaster,local?require('./cad-fixed-projection'):root.TechnicCADFixedProjection,local?require('./car-nine-view-evaluation'):root.TechnicNineViewEvaluation,local?require('./parts'):root.TechnicParts,local?require('./connections'):root.TechnicConnections);
 if(local)module.exports=api;else root.TechnicInstructionIllustrator=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(Access,Surface,B,R,P,N,Parts,C){
 'use strict';
 const schema='technic-provisional-instruction-illustrations-v2',W=N.WIDTH*2,H=N.HEIGHT*2,SIZE=W*H,scope='Provisional diagrams of exact seated nominal operation membership, not physical building instructions. Amber is newly added geometry, not a LEGO colour. Fitted cameras are not comparison scores. Local view selection favours visible new parts and attachment hosts, but may leave parts obscured. A labelled X-ray overlay may highlight hidden added source geometry at its unchanged seated position; it is not normal visibility. Close-up rings mark exact nominal mating centres; arrows show modelled insertion direction, not distance. Approach direction is a conservative bounded model, not a validated insertion path; flexibility, support, fingers/tools, load, motion and physical buildability remain unverified.';
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 function fit(parts,camera){
   let l=Infinity,r=-Infinity,b=Infinity,t=-Infinity;
   for(const p of parts)for(const v of p.mesh.vertices){const x=dot(v,camera.u),y=dot(v,camera.v);l=Math.min(l,x);r=Math.max(r,x);b=Math.min(b,y);t=Math.max(t,y);}
   if(![l,r,b,t].every(Number.isFinite))throw Error('No checked geometry to illustrate.');
   const scale=Math.min((N.WIDTH-20)/Math.max(1,r-l),(N.HEIGHT-20)/Math.max(1,t-b));
   return {...camera,scale,ox:N.WIDTH/2-(l+r)*scale/2,oy:N.HEIGHT/2+(b+t)*scale/2};
 }
 function image(parts,camera,added,label,overlay=null,frameOverride=null,reveal=false){
   const frame=frameOverride??fit(parts,camera),depth=new Float64Array(SIZE).fill(-Infinity),data=new Uint8ClampedArray(SIZE*4);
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
   let cutaway=null;
   // Exact seated source geometry only: redraw the added meshes in a separate
   // depth buffer. Do not move them or change geometric visibility metrics.
   if(reveal&&overlay){
     const newParts=parts.filter(p=>added.has(p.id)),ad=new Float64Array(SIZE).fill(-Infinity),ink=new Uint8ClampedArray(SIZE*4),owner=new Int32Array(SIZE).fill(-1),ambiguous=new Uint8Array(SIZE),counts=[];
     for(const [i,p] of newParts.entries()){
       const r=P.project(p.mesh,frame,{depth:ad,data:ink,owner,ownerId:i,ambiguous,colour:[238,147,40]},2);
       if(r.clipped)throw Error('Seated overlay geometry clipped.');
       counts.push(r.mask.reduce((n,v)=>n+v,0));
     }
     const shown=new Int32Array(newParts.length);let displayedNewPixels=0,occludedPixelCount=0;
     for(let j=0;j<SIZE;j++)if(owner[j]>=0){
       displayedNewPixels++;if(!ambiguous[j])shown[owner[j]]++;
       if(depth[j]>ad[j]+1e-6){occludedPixelCount++;for(let k=0;k<3;k++)data[j*4+k]=Math.round(.84*ink[j*4+k]+.16*data[j*4+k]);}
     }
     if(occludedPixelCount){
       const displayedAddedCount=counts.filter((n,i)=>n&&shown[i]>=4&&shown[i]*5>=n).length;
       cutaway={schema:'technic-seated-source-xray-v1',drawnAtExactSeatedPosition:true,poseChanged:false,displayedNewPixels,occludedPixelCount,displayedAddedCount,rankingResolution:[W,H],physicalFitCertified:false};
       label=label.replace('Attachment close-up — rings mark nominal seats, arrows indicate approach','Attachment close-up — X-ray of hidden seated geometry; rings mark nominal seats, arrows indicate approach');
     }
   }
   if(overlay?.approach)drawApproach(data,frame,overlay.approach);else if(overlay)drawAttachment(data,frame,overlay);
   return {label,visibleNewPixels,...(cutaway?{cutaway}:{}),image:{width:W,height:H,data}};
 }

 // Score local diagrams only. These fitted low-resolution native triangle
 // owner buffers are never vehicle likeness or assembly-safety evidence.
 function cameraQuality(parts,camera,added,direction=null,seats=[],frameOverride=null){
   const frame=frameOverride??fit(parts,camera),w=N.WIDTH,h=N.HEIGHT,n=w*h,depth=new Float64Array(n).fill(-Infinity),data=new Uint8ClampedArray(n*4),owner=new Int32Array(n).fill(-1),ambiguous=new Uint8Array(n),totals=[];
   for(const [i,p] of parts.entries()){
     const r=P.project(p.mesh,frame,{depth,data,owner,ownerId:i,ambiguous,colour:[160,160,160]});
     if(r.clipped)throw Error('Fitted camera ranking clipped.');
     let total=0;for(const v of r.mask)total+=v?1:0;totals.push(total);
   }
   const visible=new Int32Array(parts.length);
   for(let i=0;i<n;i++)if(owner[i]>=0&&!ambiguous[i])visible[owner[i]]++;
   const group=indices=>{const fractions=indices.map(i=>totals[i]?Math.floor(1000*visible[i]/totals[i]):0);return {count:indices.length,visible:indices.filter(i=>visible[i]>=4&&totals[i]&&visible[i]*5>=totals[i]).length,minimum:fractions.length?Math.min(...fractions):1000,total:fractions.reduce((a,b)=>a+b,0),pixels:indices.reduce((a,i)=>a+visible[i],0)};};
   const newParts=group(parts.flatMap((p,i)=>added.has(p.id)?[i]:[])),hosts=group(parts.flatMap((p,i)=>added.has(p.id)?[]:[i]));
   const anchors=[...new Map(seats.map(x=>[x.point.join(','),x.point])).values()].map(p=>[frame.ox+dot(p,frame.u)*frame.scale,frame.oy-dot(p,frame.v)*frame.scale]);
   let pairs=0;for(let i=0;i<anchors.length;i++)for(let j=i+1;j<anchors.length;j++)if(Math.hypot(anchors[i][0]-anchors[j][0],anchors[i][1]-anchors[j][1])>=8)pairs++;
   return {cameraId:camera.id,addedCount:newParts.count,visibleAddedCount:newParts.visible,minimumAddedVisibilityPermille:newParts.minimum,totalAddedVisibilityPermille:newParts.total,visibleAddedPixels:newParts.pixels,hostCount:hosts.count,visibleHostCount:hosts.visible,minimumHostVisibilityPermille:hosts.minimum,separatedSeatPairs:pairs,approachProjectionPermille:direction?Math.floor(1000*Math.hypot(dot(direction,frame.u),dot(direction,frame.v))):null,rankingResolution:[w,h],physicalFitCertified:false};
 }
 function chooseIllustrationCamera(parts,cameras,added,direction=null,seats=[]){
   const usable=[...new Map(cameras.filter(c=>c&&typeof c.id==='string'&&['u','v','n'].every(k=>Array.isArray(c[k])&&c[k].length===3&&c[k].every(Number.isFinite))).map(c=>[c.id,c])).values()];
   if(!usable.length)throw Error('No checked local diagram cameras.');
   const ranked=usable.map((camera,i)=>({camera,i,quality:cameraQuality(parts,camera,added,direction,seats)})),metrics=q=>[q.visibleAddedCount,q.visibleHostCount,q.minimumAddedVisibilityPermille,q.minimumHostVisibilityPermille,q.separatedSeatPairs,q.totalAddedVisibilityPermille,q.visibleAddedPixels,q.approachProjectionPermille??0];
   // Do not choose a view nearly aligned with the nominal insertion arrow.
   const candidates=direction?ranked.filter(x=>x.quality.approachProjectionPermille>=650):ranked;
   if(!candidates.length)throw Error('No checked local view can illustrate the nominal approach.');
   candidates.sort((a,b)=>{const x=metrics(a.quality),y=metrics(b.quality);for(let i=0;i<x.length;i++)if(x[i]!==y[i])return y[i]-x[i];return a.i-b.i;});
   return candidates[0];
 }
 function adaptiveImage(parts,cameras,added,label,direction=null,seats=[]){
   const {camera,quality}=chooseIllustrationCamera(parts,cameras,added,direction,seats),view=image(parts,camera,added,label+' · '+camera.id,seats.length?{seats,direction}:null,null,seats.length>0&&quality.visibleAddedCount<quality.addedCount);
   return {...view,illustrationCamera:quality};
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
 // Paired source-geometry diagrams from an already replayed nominal
 // operation. The displayed start is a bounded partial offset, not a
 // new validated source fit or a new assembly path.
 const approachSchema='technic-provisional-nominal-approach-pair-v1';
 function approachPlan(step,seats){
   const direction=step.insertionDirection,travel=step.travelStuds;
   if(!Array.isArray(direction)||direction.length!==3||direction.filter(v=>Math.abs(v)===1).length!==1||direction.some(v=>![-1,0,1].includes(v))||!Number.isFinite(travel)||travel<0||step.physicalFitCertified!==false)throw Error('Invalid replayed nominal approach witness.');
   if(!seats.length||travel<.25)return null;
   const distance=Math.min(2.5,travel),shift=direction.map(v=>-v*distance||0);
   if(!seats.every(s=>Array.isArray(s.point)&&s.point.length===3&&s.point.every(Number.isFinite)))throw Error('Invalid exact nominal seat.');
   return {direction:direction.slice(),nominalTravelStuds:travel,illustrationOffsetStuds:distance,shift,anchors:seats.map(s=>({...s,approachPoint:s.point.map((v,i)=>v+shift[i]||0)})),physicalFitCertified:false,sourceContinuousMotionAccepted:false};
 }
 function approachGeometry(parts,added,shift){
   if(!Array.isArray(shift)||shift.length!==3||shift.some(v=>!Number.isFinite(v))||shift.filter(v=>v!==0).length!==1)throw Error('Invalid illustration translation.');
   return parts.map(p=>added.has(p.id)?{...p,mesh:{...p.mesh,vertices:p.mesh.vertices.map(v=>v.map((x,i)=>x+shift[i]))}}:p);
 }
 function pairedCamera(seated,approach,cameras,added,plan){
   const unique=[...new Map(cameras.filter(c=>c&&typeof c.id==='string'&&['u','v','n'].every(k=>Array.isArray(c[k])&&c[k].length===3&&c[k].every(Number.isFinite))).map(c=>[c.id,c])).values()];
   const candidates=unique.flatMap((camera,i)=>{
     const frame=fit(seated.concat(approach),camera),projected=Math.floor(1000*Math.hypot(dot(plan.direction,frame.u),dot(plan.direction,frame.v))),displayPixels=Math.floor(plan.illustrationOffsetStuds*Math.hypot(dot(plan.direction,frame.u),dot(plan.direction,frame.v))*frame.scale*2);
     if(projected<650||displayPixels<4)return [];
     const before=cameraQuality(approach,camera,added,plan.direction,plan.anchors,frame),after=cameraQuality(seated,camera,added,plan.direction,plan.anchors,frame);
     if(!before.visibleAddedCount||!before.visibleAddedPixels)return [];
     const rank=[before.visibleAddedCount,after.visibleAddedCount,Math.min(before.visibleHostCount,after.visibleHostCount),before.visibleHostCount,Math.min(before.minimumAddedVisibilityPermille,after.minimumAddedVisibilityPermille),before.visibleAddedPixels+after.visibleAddedPixels,projected,displayPixels];
     return [{camera,frame,before,after,rank,i,displayPixels}];
   });
   candidates.sort((a,b)=>{for(let i=0;i<a.rank.length;i++)if(a.rank[i]!==b.rank[i])return b.rank[i]-a.rank[i];return a.i-b.i;});
   return candidates[0]??null;
 }
 function drawApproach(data,f,plan){
   const blue=[24,89,147,255],orange=[185,91,12,255],white=[255,255,255,255],point=(x,y,c)=>{x=Math.round(x);y=Math.round(y);if(x>=0&&x<W&&y>=0&&y<H)data.set(c,(y*W+x)*4);};
   const line=(a,b,c,w=1)=>{const n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])*1.5));for(let i=0;i<=n;i++){const x=a[0]+(b[0]-a[0])*i/n,y=a[1]+(b[1]-a[1])*i/n;for(let dy=-w;dy<=w;dy++)for(let dx=-w;dx<=w;dx++)point(x+dx,y+dy,c);}};
   const ring=(p,c)=>{for(let i=0;i<64;i++){const a=i*2*Math.PI/64;for(const [r,col] of [[7,white],[6,c],[5,c]])point(p[0]+Math.cos(a)*r,p[1]+Math.sin(a)*r,col);}};
   const seen=new Set();for(const a of plan.anchors){
     const from=project(a.approachPoint,f),to=project(a.point,f),key=from.concat(to).map(Math.round).join(',');if(seen.has(key))continue;seen.add(key);
     const length=Math.hypot(to[0]-from[0],to[1]-from[1]);if(length>=4){
       const u=to.map((v,i)=>(v-from[i])/length),n=[-u[1],u[0]],start=from.map((v,i)=>v+u[i]*Math.min(7,length/5)),tip=to.map((v,i)=>v-u[i]*Math.min(7,length/5));
       line(start,tip,white,2);line(start,tip,blue);
       for(const sign of [-1,1]){const wing=tip.map((v,i)=>v-u[i]*Math.min(9,length/3)+n[i]*sign*Math.min(5,length/4));line(wing,tip,white,2);line(wing,tip,blue);}
     }
     ring(from,orange);ring(to,blue);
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
     const {row,step,prefix}=entry,added=new Set(step.placementIds),parts=prefix.map(id=>partById.get(id)),newParts=step.placementIds.map(id=>partById.get(id)),cameras=[front,rear,...reference.views],isolated=adaptiveImage(newParts,cameras,added,'New components only — final seated positions'),views=focused?[isolated]:[image(parts,front,added,'Current assembly — front-left'),image(parts,rear,added,'Current assembly — rear-right'),isolated],seats=attachmentSeats(step,prefix,added,rawById,design.ground??0);
     const ids=new Set(step.placementIds);for(const s of seats){ids.add(s.shaft);ids.add(s.host);}
     const direction=step.insertionDirection;
     if(!Array.isArray(direction)||direction.length!==3||direction.filter(n=>Math.abs(n)===1).length!==1||direction.some(n=>![-1,0,1].includes(n)))throw Error('Invalid checked insertion direction.');
     const detail=prefix.filter(id=>ids.has(id)).map(id=>partById.get(id));
     views.push(adaptiveImage(detail,cameras,added,seats.length?'Attachment close-up — rings mark nominal seats, arrows indicate approach':'No earlier seated attachment in this operation',seats.length?direction:null,seats));
     return {schema,candidateId:design.id,placementHash:verified.placementHash,operation:row,addedIds:step.placementIds,prefixIds:prefix,inventory:B.exportModel(step.placementIds.map(id=>rawById.get(id))).inventory,insertionDirectionLabel:step.insertionDirectionLabel,travelStuds:step.travelStuds,temporarySupportMayBeRequired:step.temporarySupportMayBeRequired,incompleteShaftSeats:step.incompleteShaftSeats,attachmentSeats:seats,attachmentPartIds:prefix.filter(id=>ids.has(id)),views,scope,independentCADAccepted:false,physicalFitCertified:false};
   }
   function renderApproach(key){
     const entry=byKey.get(key);if(!entry)throw Error('Unknown replayed operation.');
     const {row,step,prefix}=entry,added=new Set(step.placementIds),seats=attachmentSeats(step,prefix,added,rawById,design.ground??0),plan=approachPlan(step,seats);
     if(!plan)return null;
     const ids=new Set(step.placementIds);for(const s of seats){ids.add(s.shaft);ids.add(s.host);}
     const detail=prefix.filter(id=>ids.has(id)).map(id=>partById.get(id)),shifted=approachGeometry(detail,added,plan.shift),cameras=[front,rear,...reference.views],chosen=pairedCamera(detail,shifted,cameras,added,plan);
     if(!chosen)return null;
     const {camera,frame,before,after,displayPixels}=chosen,viewA=image(shifted,camera,added,'A · nominal approach position — '+camera.id,{approach:plan},frame),viewB=image(detail,camera,added,'B · final seated position — '+camera.id,{seats,direction:plan.direction},frame);
     return {schema:approachSchema,candidateId:design.id,placementHash:verified.placementHash,operationKey:row.key,addedIds:step.placementIds,attachmentPartIds:detail.map(p=>p.id),plan,frame:{cameraId:camera.id,u:frame.u,v:frame.v,n:frame.n,scale:frame.scale,ox:frame.ox,oy:frame.oy},displayPixels,views:[{...viewA,illustrationCamera:before},{...viewB,illustrationCamera:after}],scope:'Common-scale source mesh diagrams; new components translated only along the replayed nominal approach. Partial offset, not an independent path, actual contact or physical fit test.',physicalFitCertified:false,independentCADAccepted:false,sourceContinuousMotionAccepted:false};
   }
   return {summary:{schema,candidateId:design.id,placementHash:verified.placementHash,operations,scope,independentCADAccepted:false,physicalFitCertified:false},render,renderStock,renderApproach,renderFocused:key=>render(key,{focused:true})};
 }
 return Object.freeze({schema,approachSchema,prepare,attachmentSeats,approachPlan,approachGeometry,pairedCamera,chooseIllustrationCamera,cameraQuality,width:W,height:H,scope});
});
