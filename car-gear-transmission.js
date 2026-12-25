/* v1.03: original two-shaft, retained 16T spur stage. Nominal geometry,
 * independent axial-float bounds and sampled tooth profiles, not certification. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports,api=factory(local?require('./parts'):root.TechnicParts,local?require('./connections'):root.TechnicConnections,local?require('./editor-model'):root.TechnicEditorModel,local?require('./car-packaging'):root.TechnicCarPackaging,local?require('./car-sprung-steering'):root.TechnicSprungSteering,local?require('./car-supported-driveline'):root.TechnicSupportedDriveline,local?require('./gear-profile'):root.TechnicToothProfile);
 if(local)module.exports=api;else root.TechnicGearTransmission=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(P,C,M,Pack,SS,D,Tooth){
 'use strict';
 const E=1e-7,X=[1,0,0],Y=[0,1,0],Z=[0,0,1],g=.05,copy=x=>JSON.parse(JSON.stringify(x)),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),round=n=>Math.round(n*1e6)/1e6,
 policy=Object.freeze({maximumCandidates:160,maximumFrameTrials:24,minimumSweptGapStuds:.025,maximumGearOverhangStuds:5.5,minimumExposedKeyStuds:.5,axialGapStuds:g,minimumRemainingTransmissionStuds:3,phaseTrials:16,phaseFrames:49}),
 scope='Original two parallel shafts and two 16T spur gears, independently pinned input frame with two round bearings, keyed retention on both sides of each gear, and preserved four-wheel steering and rear spring envelopes. Axial bounds assume bush grip; sampled nominal tooth profiles do not establish actual tooth mesh, load capacity, tolerances, access, assembly sequence or physical fit. Input rotation drives the longitudinal shaft at a nominal reversed 1:1 ratio, not the wheels. Neutral export is cardinal geometry; angular phase is preview-only.',
 mk=(id,part,position,axis=X,along=Z)=>({id,part,position,axis,along,colour_key:'unspecified'}),
 cells=p=>p.rod?[{box:p.rod.box}]:p.cells,boxes=p=>cells(C.place(p)).map(c=>c.box),
 gap=(a,b)=>Math.max(...a.min.map((n,i)=>Math.max(n-b.max[i],b.min[i]-a.max[i]))),hit=(a,b)=>gap(a,b)<-E,
 expand=(b,f)=>({min:[b.min[0]-f,...b.min.slice(1)],max:[b.max[0]+f,...b.max.slice(1)]}),fixed=(c,id)=>!c.kinematics.front.groups[id]&&!c.kinematics.rear.groups[id]&&!c.pairs.some(q=>q.id===id),
 between=(v,l,h)=>v>=l-E&&v<=h+E, key=m=>JSON.stringify(m);
 const axleDefs=P.catalog.filter(p=>p.kind==='axle').sort((a,b)=>a.length-b.length),phaseMemo=new Map();
 function phase(dy){
   if(phaseMemo.has(dy))return phaseMemo.get(dy);
   let best=null;const gear=P.byId['4019'],period=360/gear.teeth;
   for(let i=0;i<policy.phaseTrials;i++){const outputPhase=period*i/policy.phaseTrials,trial=Tooth.stageTrial(gear,gear,[[0,-dy],[0,0]],0,outputPhase,1,-1,{frames:policy.phaseFrames,spanDegrees:period});if(!trial.overlapFrames){best={inputPhaseDegrees:0,outputPhaseDegrees:outputPhase,periodDegrees:period,trial,model:'sampled nominal tooth polygons'};break;}}
   phaseMemo.set(dy,best);return best;
 }
 function context(c,target){
   const validation=C.validateAssembly(c.placements),drive=c.placements.find(p=>p.id==='drive-shaft'),swept=SS.envelopes(c.placements,c.kinematics,c.pairs,c.summary.motion).filter(q=>q.group!=='fixed'),d=target.dimensions,
   limits={min:[0,0,-d.widthStuds/2],max:[d.lengthStuds,d.heightStuds,d.widthStuds/2]},other=c.summary.remainingZones.filter(q=>!['rear-drive','transmission'].includes(q.id)&&q.status!=='withheld'),memo=new Map();
   const clear=b=>{const k=JSON.stringify(b);if(!memo.has(k))memo.set(k,b.min.every((n,i)=>n>=limits.min[i]-E&&b.max[i]<=limits.max[i]+E)&&(!target.grid||Pack.hullBox(target,b).inside)&&!other.some(q=>hit(q.box,b))&&swept.every(q=>gap(q.box,b)>=policy.minimumSweptGapStuds-E));return memo.get(k);};
   return {c,target,validation,drive,swept,clear};
 }
 // Frame has two X-facing round bearing holes 6L apart, and four
 // independently pinned corner seats. For the upper layout two 7L
 // risers per rail use different occupied holes on every interface.
 function frameParts(x,y,z,dy){
   const raw=[mk('train-frame','39794',[x,y+dy,z],Y,Z)];
   for(const side of [-1,1]){
     const rz=z+side*5;
     if(dy===2){
       for(const h of [y,y+1])raw.push(mk('train-riser-'+side+'-'+h,'32524',[x-3,h,rz],Y,X));
       for(const [h,offsets] of [[y-.5,[-2,2]],[y+.5,[-1,1]],[y+1.5,[-3,3]]])for(const dx of offsets)raw.push(mk('train-pin-'+side+'-'+h+'-'+dx,'2780',[x+dx,h,rz],Y,X));
     }else for(const dx of [-3,-1])raw.push(mk('train-pin-'+side+'-'+dx,'2780',[x+dx,y-1.5,rz],Y,X));
   }return raw;
 }
 function allocation(ctx,changed){
   const zones=ctx.c.summary.remainingZones,z=zones.find(q=>q.id==='transmission'&&q.status==='reserved');if(!z)return {remainingZones:copy(zones),transmissionReallocated:null};
   const hits=changed.filter(b=>hit(b,z.box));if(!hits.length)return {remainingZones:copy(zones),transmissionReallocated:null};
   const after=copy(z.box);after.max[0]=Math.min(after.max[0],Math.floor((Math.min(...hits.map(b=>b.min[0]))+E)*2)/2);
   if(after.max[0]-after.min[0]<policy.minimumRemainingTransmissionStuds-E)return null;
   return {remainingZones:zones.map(q=>q.id===z.id?{...q,box:after,dimensionsStuds:after.max.map((v,i)=>round(v-after.min[i])),...(ctx.target.grid?{sampledHull:Pack.hullBox(ctx.target,after)}:{})}:copy(q)),transmissionReallocated:{before:copy(z.box),after,removedLengthStuds:round(z.box.max[0]-after.max[0]),reason:'Rear-facing end occupied by retained gear stage; remaining bay is not a completed transmission.'}};
 }
 function axleFits(p,low,high){const length=P.byId[p.part].length;return p.position[0]-length/2+g<=low+E&&p.position[0]+length/2-g>=high-E;}
 function axleOptions(id,y,z,low,high,prefer){
   const out=[];for(const d of axleDefs)for(let x=Math.ceil((high+g-d.length/2)*2-E)/2;x<=low-g+d.length/2+E;x+=.5)out.push(mk(id,d.id,[x,y,z]));
   return out.sort((a,b)=>P.byId[a.part].length-P.byId[b.part].length||Math.abs(a.position[0]-prefer)-Math.abs(b.position[0]-prefer)||a.position[0]-b.position[0]);
 }
 function audit(ctx,raw,frame,gearX,inputY,tooth){
   const v=C.validateAssembly(raw),main='drive-shaft',input='train-input-shaft',mainGear='train-main-gear',inputGear='train-input-gear',parentKeys=new Set(ctx.validation.mates.map(key)),originalIds=new Set(ctx.c.placements.map(p=>p.id)),by=new Map(raw.map(p=>[p.id,C.place(p)]));
   if(!v.ok||v.components.length!==1||!ctx.validation.mates.every(m=>v.mates.some(q=>key(q)===key(m))))return null;
   const groups=[[main,'drive-low-stop','drive-high-stop',mainGear,mainGear+'-low',mainGear+'-high'],[input,'train-input-low','train-input-high',inputGear,inputGear+'-low',inputGear+'-high']],float=new Map(groups.flatMap((ids,i)=>ids.map(id=>[id,{i,amount:id===mainGear||id===inputGear?2*g:g}])));
   for(const [i,ids] of groups.entries()){
     const mates=v.mates.filter(m=>m.shaft===ids[0]),roundM=mates.filter(m=>m.type==='free-rotation'),keyed=mates.filter(m=>m.type==='keyed');
     if(mates.length!==7||roundM.length!==2||keyed.length!==5||!ids.slice(1).every(id=>keyed.some(m=>m.host===id))||i===1&&!roundM.every(m=>m.host===frame.id))return null;
     const p=by.get(ids[0]),ends=[p.position[0]-p.def.length/2,p.position[0]+p.def.length/2];
     // Complete hub bore remains covered at all relative float extremes,
     // including round bearings and each independently moving gear.
     for(const m of mates){const port=by.get(m.host).ports[m.port],rel=m.type==='free-rotation'||[mainGear,inputGear].includes(m.host)?g:0;
       if(!between(port.center[0]-port.depth/2-rel,ends[0],ends[1])||!between(port.center[0]+port.depth/2+rel,ends[0],ends[1]))return null;}
   }
   const mesh=v.mates.filter(m=>m.type==='gear-pitch'&&!parentKeys.has(key(m)));if(mesh.length!==1||mesh[0].ratio!==1||![mesh[0].shaft,mesh[0].host].includes(mainGear)||![mesh[0].shaft,mesh[0].host].includes(inputGear))return null;
   const pins=raw.filter(p=>p.id.startsWith('train-pin-')),anchorHosts=new Set(),anchors=[];
   for(const p of pins){const mates=v.mates.filter(m=>m.shaft===p.id);if(mates.length!==2||mates.some(m=>m.type!=='pin-joint'||!m.friction))return null;
     for(const m of mates){if(originalIds.has(m.host)){if(!fixed(ctx.c,m.host))return null;anchorHosts.add(m.host);anchors.push({pin:p.id,host:m.host,port:m.port});}else if(m.host!==frame.id&&!m.host.startsWith('train-riser-'))return null;}}
   if(anchors.length!==4||anchorHosts.size<2||new Set(anchors.map(q=>by.get(q.pin).position[2])).size!==2)return null;
   if(v.mates.some(m=>!parentKeys.has(key(m))&&!pins.some(p=>p.id===m.shaft)&&![main,input].includes(m.shaft)&&m.type!=='gear-pitch'))return null;
   // Audit all changed/added envelopes at both independent axial extremes.
   // Members of one fixed axle unit translate together; gear alone may
   // move another ±g between its own two keyed stop faces.
   const changed=raw.filter(p=>p.id===main||p.id.startsWith('train-')),allBoxes=changed.flatMap(p=>boxes(p).map(b=>expand(b,float.get(p.id)?.amount??0)));
   if(!allBoxes.every(ctx.clear))return null;
   const exempt=(a,b,cell)=>v.mates.some(m=>m.shaft===a&&m.host===b&&m.port===cell.port?.index&&['free-rotation','keyed'].includes(m.type));
   const intended=(a,b)=>[a,b].includes(mainGear)&&[a,b].includes(inputGear);
   for(const [id,f] of float)for(const [hid,h] of by){
     if(id===hid||intended(id,hid))continue;const other=float.get(hid),p=by.get(id);if(other&&other.i===f.i&&[main,input].includes(hid))continue;
     for(const b of cells(p))for(const cell of cells(h)){
       if(exempt(id,hid,cell))continue;
       const af=other?.i===f.i?f.amount-g:f.amount,bf=other?.i===f.i?other.amount-g:other?.amount??0;
       if(hit(expand(b.box,af),expand(cell.box,bf)))return null;
     }
   }
   const alloc=allocation(ctx,allBoxes);if(!alloc)return null;
   const rear=ctx.c.summary.interfaces.find(q=>q.role==='rear-facing-output');if(rear?.side!=='high-x')return null;
   const mp=by.get(main),ip=by.get(input),end=mp.position[0]+mp.def.length/2-g,rearKey=end-rear.stationaryExposedKeyRangeStuds[0],inputKey=frame.position[0]-3-1-2*g-(ip.position[0]-ip.def.length/2+g);
   if(rearKey<policy.minimumExposedKeyStuds-E||inputKey<policy.minimumExposedKeyStuds-E)return null;
   const sweptGap=Math.min(...allBoxes.flatMap(b=>ctx.swept.map(q=>gap(b,q.box))));
   return {ok:true,placements:M.validate(raw),validation:v,summary:{gearPart:'4019',gearIds:[inputGear,mainGear],ratio:-1,inputTeeth:16,outputTeeth:16,centreDistanceStuds:2,gearCentreX:gearX,phase:tooth,minimumAxialFaceOverlapStuds:round(1-4*g),maximumIndependentGearShiftStuds:4*g,shaftFloatEachDirectionStuds:g,gearFloatRelativeToShaftEachDirectionStuds:g,inputShaftPart:ip.part,inputShaftLengthStuds:ip.def.length,inputBearingSpanStuds:6,mainShaftPart:mp.part,mainShaftLengthStuds:mp.def.length,mainBearingSpanStuds:ctx.c.summary.bearingSpanStuds,inputFrameId:frame.id,inputFrameAnchorPins:anchors,gearOverhangStuds:round(gearX-frame.position[0]-3),inputExposedKeyStuds:round(inputKey),rearExposedKeyStuds:round(rearKey),inputAxisCentre:[gearX,inputY,frame.position[2]],mainAxisCentre:[gearX,mp.position[1],mp.position[2]],sweptClearanceStuds:Math.floor(sweptGap*1e6)/1e6,priorMotionPreserved:true,nominalGearStageInstalled:true,inputToLongitudinalShaftCoupled:true,driveToWheelsVerified:false,engineCoupled:false,physicalFitCertified:false,targetEvidence:ctx.target.grid?'sampled-envelope':'dimensional-bench-envelope',...alloc}};
 }
 function solve(c,target){
   if(!c?.placements?.length)return {ok:false,reason:'No accepted retained longitudinal shaft parent',attempts:0,frames:0};
   const ctx=context(c,target),drive=ctx.drive;
   if(!drive||!ctx.validation.ok||c.summary.interfaces?.find(q=>q.role==='transmission-facing-input')?.side!=='low-x'||drive.axis[0]!==1)return {ok:false,reason:'No valid low-X input interface',attempts:0,frames:0};
   const [,y,z]=drive.position,low=c.summary.bearings[0].centre[0],high=c.summary.bearings[1].centre[0],outputEnd=high+1+3*g+policy.minimumExposedKeyStuds;
   let attempts=0,frames=0;
   // Try upper and lower frame with x derived from the real bearing station,
   // then search actual catalogue axle length and half-stud seating.
   for(const dy of [2,-2]){const tooth=phase(dy);if(!tooth)continue;for(let x=low-10;x>=low-14-E;x-=1){
     if(++frames>policy.maximumFrameTrials)break;const support=frameParts(x,y,z,dy),f=support[0],lo=x-3,hi=x+3;
     if(!support.flatMap(boxes).every(ctx.clear))continue;
     const sv=C.validateAssembly([...c.placements,...support]);if(!sv.ok||sv.components.length!==1)continue;
     for(let gx=low-2.5;gx>=low-5-E;gx-=.5){
       if(gx-hi<2.5-E||gx-hi>policy.maximumGearOverhangStuds+E)continue;
       const inputY=y+dy,gearParts=[mk('train-main-gear','4019',[gx,y,z]),mk('train-input-gear','4019',[gx,inputY,z])];
       for(const [id,sy] of [['train-main-gear',y],['train-input-gear',inputY]])for(const [suffix,sign] of [['low',-1],['high',1]])gearParts.push(mk(id+'-'+suffix,'4265c',[gx+sign*.8,sy,z]));
       gearParts.push(mk('train-input-low','4265c',[lo-.8,inputY,z]),mk('train-input-high','4265c',[hi+.8,inputY,z]));
       if(!gearParts.flatMap(p=>boxes(p).map(b=>expand(b,p.part==='4019'?2*g:g))).every(ctx.clear))continue;
       for(const main of axleOptions('drive-shaft',y,z,gx-1.05,outputEnd-g,drive.position[0]))for(const input of axleOptions('train-input-shaft',inputY,z,lo-1-2*g-policy.minimumExposedKeyStuds,gx+1.05,(lo+gx)/2)){
         if(++attempts>policy.maximumCandidates)return {ok:false,reason:'Bounded supported gear-stage trials exhausted',attempts:policy.maximumCandidates,frames};
         if(![main,input].every(p=>boxes(p).map(b=>expand(b,g)).every(ctx.clear)))continue;
         const raw=c.placements.map(p=>p.id===main.id?main:p).concat(support,gearParts,input),r=audit(ctx,raw,f,gx,inputY,tooth);
         if(r)return {...r,attempts,frames};
       }
     }
   }}
   return {ok:false,reason:'No retained 16T pair and independently pinned input frame passed the complete envelope, mate, axial and motion checks',attempts,frames};
 }
 function generate(parent){
   const target=parent.parent.mechanical.study.target,candidates=parent.candidates.map(p=>{
     const id='gear-transmission-'+p.summary.packageId,label=p.label+' · retained 1:1 gear stage';let r;try{r=solve(p,target);}catch(e){r={ok:false,reason:'Gear-stage audit failed: '+e.message,attempts:0,frames:0};}
     if(!r.ok)return {id,label,placements:[],summary:{id,label,packageId:p.summary.packageId,parentId:p.id,status:'withheld',parts:0,installedGears:0,attempts:r.attempts,frames:r.frames,reason:r.reason,physicalFitCertified:false}};
     return {id,label,placements:r.placements,kinematics:copy(p.kinematics),pairs:copy(p.pairs),summary:{id,label,packageId:p.summary.packageId,parentId:p.id,status:'nominal-retained-gear-stage',parts:r.placements.length,installedGears:2,installedShocks:2,installedWheels:4,attempts:r.attempts,frames:r.frames,motion:copy(p.summary.motion),response:copy(p.summary.response),...r.summary}};
   });return {parent,candidates,summary:{schema:'technic-gear-transmission-integration-v1',status:candidates.some(c=>c.placements.length)?'nominal-retained-gear-stage-candidates':'withheld',candidates:candidates.map(c=>c.summary),policy,scope,physicalFitCertified:false,completedVehicle:false}};
 }
 function exportStudy(study,id){
   const c=study.candidates.find(q=>q.id===id),p=study.parent.candidates.find(q=>q.id===c?.summary.parentId);if(!c?.placements.length||!p)throw Error('Choose a generated retained gear stage.');
   const parent=D.exportStudy(study.parent,p.id),fresh=generate({...study.parent,candidates:[p]}).candidates[0];if(!fresh.placements.length||!same(fresh.placements,c.placements)||!same(fresh.summary,c.summary)||!same(fresh.kinematics,c.kinematics)||!same(fresh.pairs,c.pairs))throw Error('Gear stage placement or evidence changed.');
   return {schema:'technic-retained-gear-stage-v1',candidateId:id,parentId:p.id,placements:fresh.placements,bom:M.bom(fresh.placements),validation:C.validateAssembly(fresh.placements),kinematics:fresh.kinematics,mounts:parent.mounts,shockMounts:parent.shockMounts,motion:fresh.summary.motion,review:fresh.summary,scope,physicalFitCertified:false,completedVehicle:false,buildabilityPromoted:false};
 }
 function pose(c,angles){
   if(!angles||Object.keys(angles).some(k=>!['front','left','right','input'].includes(k)))throw Error('Invalid transmission pose');
   const {input,...prior}=angles;if(input!==undefined&&(!Number.isFinite(input)||input<0||input>360))throw Error('Input rotation outside preview range');
   const raw=D.pose(c,prior);if(input===undefined)return raw;
   const first=new Set(['train-input-shaft','train-input-low','train-input-high','train-input-gear','train-input-gear-low','train-input-gear-high']),second=new Set(['drive-shaft','drive-low-stop','drive-high-stop','train-main-gear','train-main-gear-low','train-main-gear-high']);
   return raw.map(p=>{if(!first.has(p.id)&&!second.has(p.id))return p;const a=(first.has(p.id)?input:c.summary.phase.outputPhaseDegrees-input)*Math.PI/180;return {...p,along:[0,-Math.sin(a),Math.cos(a)]};});
 }
 return Object.freeze({generate,exportStudy,solve,pose,policy,scope});
});
