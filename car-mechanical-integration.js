/* v0.95: stationary four-wheel assemblies coordinated with the estimated target.
 * Existing package gates remain intact. Only explicitly generated wheel-stack
 * parts may enter their own static wheel reservation; any spent mechanism bay
 * is reported, never advertised as empty. No physical or running-fit claim. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports,api=factory(local?require('./parts'):root.TechnicParts,local?require('./connections'):root.TechnicConnections,local?require('./editor-model'):root.TechnicEditorModel,local?require('./car-packaging'):root.TechnicCarPackaging,local?require('./car-wheel-mount'):root.TechnicCarMount,local?require('./car-coordinated-body'):root.TechnicCoordinatedBody);
 if(local)module.exports=api;else root.TechnicMechanicalIntegration=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(P,C,M,Pack,Mount,Body){
 'use strict';
 const E=1e-7,Y=[0,1,0],X=[1,0,0],Z=[0,0,1],half=n=>Math.round(n*2)/2,small=n=>Math.round(n*20)/20,round=n=>Math.round(n*100)/100,
   policy=Object.freeze({maxCandidates:2,maxTrialsPerPackage:48,maxBodyModules:8,maxAxleOffsetStuds:.5,maxTrackHalfOffsetStuds:.5,maxGroundOffsetStuds:.25,maxUnfilledAxialSpaceStuds:.5,minimumAttachmentPinsPerBearingFrame:4}),
   scope='Original stationary wheel-support and skeletal body studies with real catalogue parts, keyed rim and collar connections, nominal free-rotation bearings and static tyre clearances. Explicitly consumed axle-bay volume is no longer free. Collars are assumed fixed on their axle; no friction, axle flex, rolling, steering, suspension, drivetrain, tolerance, loading, assembly-access or physical buildability certification.',
   beams={2:'43857',3:'32523',5:'32316',7:'32524',9:'40490',11:'32525',13:'41239',15:'32278'},
   part=(id,part,position,axis=Y,along=X)=>({id,part,position,axis,along,colour_key:'unspecified'}),
   cells=p=>p.rod?[{box:p.rod.box}]:p.cells,intersects=(a,b)=>cells(a).some(c=>C.cellOverlap(c,b)),
   clone=x=>JSON.parse(JSON.stringify(x)),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 // Use real frame-hole orientations, not a fictitious universal bore. Width
 // 5/7 uses one shared frame; 11+ has two separated bearings per stub axle.
 function supportGeometry(axles,y,width){
   const outer=(width-1)/2,paired=width>=11,span=width===7?2:3,frames=[],wheels=[],bolts=[];
   for(const [i,x] of axles.entries()){
     if(!paired)frames.push(part('wheel-support-'+i,'64179',[x,y,0],Y,width===7?Z:X));
     for(const sign of [-1,1]){
       const id=i+'-'+sign,frameId=paired?'wheel-support-'+id:'wheel-support-'+i;
       if(paired)frames.push(part(frameId,'64179',[x,y,sign*(outer-2)]));
       const offsets=width===7?[-2,2]:[-3,-1,1,3];
       for(const offset of offsets)bolts.push({frameId,x:x+offset,z:sign*outer});
       wheels.push({id,station:i,sign,frameId,x,y,outer,inner:paired?outer-4:outer,bearings:paired?2:1});
     }
   }
   return {frames,wheels,bolts,span,paired};
 }
 function wheelStack(w,rim,tyre,z){
   const {id,x,y,sign,outer,inner}=w,A=[0,0,sign],pos=t=>[x,y,sign*t],prefix='wheel-stack-'+id+'-',hubLo=z+rim.hubOffset-rim.hubDepth/2,hubHi=z+rim.hubOffset+rim.hubDepth/2,
     inLo=inner-1,outHi=hubHi+.5,shaft=Mount.shaftFor(inLo,outHi),gap=hubLo-outer-.5;
   if(!shaft||gap<.5-E||z-tyre.depth/2<outer+.5-E)return null;
   const p=[part(prefix+'axle',shaft.shaft.id,pos(shaft.center),A),part(prefix+'rim',rim.id,pos(z),A),part(prefix+'tyre',tyre.id,pos(z),A),
     part(prefix+'inboard','4265c',pos(inner-.75),A),part(prefix+'outboard','4265c',pos(small(hubHi+.25)),A)];
   let end=outer+.5,j=0;
   while(hubLo-end>=.5-E){const n=hubLo-end>=1-E?1:.5;p.push(part(prefix+'spacer-'+j++,n===1?'3713':'4265c',pos(small(end+n/2)),A));end+=n;}
   return {parts:p,mount:{...w,centre:pos(z),shaftId:prefix+'axle',rimId:prefix+'rim',tyreId:prefix+'tyre',inboardId:prefix+'inboard',outboardId:prefix+'outboard',spacerIds:p.slice(5).map(q=>q.id),shaftLengthStuds:shaft.shaft.length,staticInboardTyreGapStuds:round(z-tyre.depth/2-outer-.5),axialSpaceStuds:round(hubLo-end),shaftEndProtrusionStuds:[round(inLo-shaft.lo),round(shaft.hi-outHi)]}};
 }
 // Attach support frame to the wheel-aware alternate ladder with exactly
 // seated perpendicular pins. A frame can instead constitute a rail section.
 function stackedBase(study,plan,pkg,axles,y,width,g){
   const mount={axles,width,railY:y-1,span:g.span,anchorXs:[...new Set(g.bolts.map(b=>b.x))]},f=Pack.wheelFrame(study,plan,pkg,mount);
   if(!f)return null;
   const pins=g.bolts.map((b,i)=>part('wheel-support-pin-'+i,'2780',[b.x,y-.5,b.z]));
   return {base:f.placements,frames:g.frames,pins,architecture:'stacked bearing frames on independently screened ladder',railY:y-1};
 }
 // At a higher sill, lowering the entire ladder can leave the source hull.
 // Use the wheel frames AS longitudinal rail ends, with original two-pin
 // overlap joints to the connecting rail. No phantom or displaced base parts.
 function integratedBase(study,pkg,axles,y,width,g,bridgeSign){
   if(width!==5&&width!==7)return null;
   const [a,b]=axles,span=g.span,first=a+span+1,last=b-span-1,n=last-first+1,outer=(width-1)/2;
   if(n<3||!Number.isInteger(n))return null;
   const tracks=[],pins=[],joints=[],segments=[];
   // Exact segmented span; reserve two endpoint holes for the 5L joints.
   const best=Array(n+1).fill(null);best[0]=[];
   for(let k=1;k<=n;k++)for(const len of [15,13,11,9,7,5,3])if(k>=len&&best[k-len]&&(best[k]==null||best[k-len].length+1<best[k].length))best[k]=[...best[k-len],len];
   if(!best[n])return null;let offset=0;
   for(const len of best[n]){segments.push({start:first+offset,len});offset+=len;}
   for(const sign of [-1,1]){
     const z=sign*outer,bridgeY=y+bridgeSign;
     for(const [i,s] of segments.entries())tracks.push(part('rail-mechanical-'+sign+'-'+i,beams[s.len],[s.start,y,z]));
     for(const [i,s] of segments.entries())if(i){const x=s.start;joints.push(part('rail-mechanical-splice-'+sign+'-'+i,'32316',[x-2,bridgeY,z]));for(const dx of [-2,-1,0,1])joints.push(part('rail-mechanical-splice-pin-'+sign+'-'+i+'-'+dx,'2780',[x+dx,y+bridgeSign*.5,z]));}
     for(const [i,x] of axles.entries()){
       const side=i===0?1:-1,from=x+side*(span-2),to=x+side*(span+2),at=Math.min(from,to);
       // Width 5 uses end and next-but-one normal holes. Width 7 has
       // only corner normal holes in this longitudinal rail, so unsupported.
       if(width!==5)return null;
       joints.push(part('rail-mechanical-joint-'+sign+'-'+i,'32316',[at,bridgeY,z]));
       for(const d of [span-2,span,span+1,span+2])pins.push(part('wheel-support-pin-'+sign+'-'+i+'-'+d,'2780',[x+side*d,y+bridgeSign*.5,z]));
     }
   }
   return {base:[...tracks,...joints],frames:g.frames,pins,architecture:'bearing frames integrated as rail ends',railY:y};
 }
 const roleFor=(target,m)=>m.station===(target.frontEnd==='left'?0:1)?'front':'rear';
 const allowedBay=(target,m,zone)=>{const end=roleFor(target,m);return zone.id===(end==='front'?'steering':'rear-drive')||zone.id===end+'-suspension-'+m.sign;};
 // The axle frames can project into the ends of a long transmission bay.
 // Reallocate only that longitudinal interval; keep height/width and a
 // minimum 3L corridor. All other unrelated bays remain immutable.
 function mechanicalPackage(target,pkg,frames,stacks){
   const zones=clone(pkg.zones),t=zones.find(z=>z.id==='transmission'),before=clone(t.box),reallocatedBays=[];
   for(const f of frames.map(C.place)){
     for(const cell of cells(f))if(C.cellOverlap(cell,{box:t.box})){
       if(f.position[0]<(before.min[0]+before.max[0])/2)t.box.min[0]=Math.max(t.box.min[0],Math.ceil(cell.box.max[0]*2-E)/2);
       else t.box.max[0]=Math.min(t.box.max[0],Math.floor(cell.box.min[0]*2+E)/2);
     }
   }
   if(!same(before,t.box)){
     t.dimensionsStuds=t.box.max.map((n,i)=>round(n-t.box.min[i]));t.sampledHull=Pack.hullBox(target,t.box);
     if(t.dimensionsStuds[0]<3||!t.sampledHull.inside)return null;
     reallocatedBays.push({id:t.id,before,after:clone(t.box),reason:'Transmission corridor shortened around actual bearing-frame ends; linkage alignment and connection are unresolved.'});
   }
   // Safety envelope follows the installed tyre, not just its unmounted
   // reference centre. Use BOTH reservations for later body growth.
   const actualWheelReservations=stacks.map(s=>{
     const tyre=C.place(s.parts.find(p=>p.id===s.mount.tyreId)),centre=tyre.position,r=tyre.def.radius+.5,h=tyre.def.depth/2+.5;
     return {id:'installed-'+s.mount.id,box:{min:[centre[0]-r,centre[1]-r,centre[2]-h],max:[centre[0]+r,centre[1]+r,centre[2]+h]},radial:{center:centre,axis:Z,radius:r,innerRadius:0}};
   });
   return {zones,reallocatedBays,actualWheelReservations,wheelReservations:[...pkg.wheelReservations,...actualWheelReservations]};
 }
 function audit(study,pkg,plan,assembly){
   const {base,frames,pins,stacks}=assembly,target=study.target,w=plan.wheelProposal,tyre=P.byId[w.tyre],rim=P.byId[w.rim],placements=[...base,...frames,...pins,...stacks.flatMap(s=>s.parts)];
   const allocation=mechanicalPackage(target,pkg,frames,stacks);if(!allocation)return {ok:false,issues:[{reason:'No remaining 3L transmission corridor'}]};
   const issues=[],spent=new Map(),fail=(partId,reason)=>issues.push({partId,reason});
   let clean,v;try{clean=M.validate(placements);v=C.validateAssembly(clean);}catch(e){return {ok:false,issues:[{reason:e.message}]};}
   if(!v.ok||v.components.length!==1)fail(null,'Nominal assembly failed connection/collision checks.');
   if(stacks.length!==4||frames.length<2||new Set(stacks.map(s=>s.mount.id)).size!==4)fail(null,'Four distinct wheel stations required.');
   const stackIds=new Map(stacks.flatMap(s=>s.parts.map(p=>[p.id,s.mount]))),frameIds=new Map(frames.map(f=>[f.id,stacks.map(s=>s.mount).filter(m=>m.frameId===f.id)])),
     pinsIds=new Set(pins.map(p=>p.id)),frameMates=new Map(frames.map(f=>[f.id,[]]));
   for(const pin of pins){const mates=v.mates.filter(m=>m.shaft===pin.id&&m.type==='pin-joint'),fm=mates.filter(m=>frameIds.has(m.host)),other=mates.filter(m=>base.some(p=>p.id===m.host));
     if(fm.length===1&&other.length===1)frameMates.get(fm[0].host).push({pin:pin.id,framePort:fm[0].port,basePart:other[0].host,basePort:other[0].port});
     else if(fm.length||other.length!==2)fail(pin.id,'Support pin does not connect a frame to the rail.');}
   for(const [id,mates] of frameMates)if(mates.length<policy.minimumAttachmentPinsPerBearingFrame)fail(id,'Too few independent pinned rail attachments.');
   for(const p of clean.map(C.place)){
     const m=stackIds.get(p.id),ms=frameIds.get(p.id)|| (pinsIds.has(p.id)?stacks.map(s=>s.mount).filter(m=>frameMates.get(m.frameId)?.some(a=>a.pin===p.id)):[]);
     if(p.def.geometryStatus!=='nominal')fail(p.id,'Unsupported part geometry.');
     // The complete real wheel stack is screened against the OTHER three
     // reserved wheels. Tyres/rims intentionally occupy their assigned arch.
     for(const [i,res] of allocation.wheelReservations.entries())if(intersects(p,res)&&(!m||i%4!==m.station*2+(m.sign>0?1:0)))fail(p.id,'Intersects unrelated static wheel reservation '+i);
     // Unlike the previous empty-space chassis, support frames and axles
     // can consume their OWN axle bay, but never another mechanism's space.
     for(const zone of allocation.zones.filter(z=>z.status==='reserved'))if(intersects(p,{box:zone.box})){
       if((m?[m]:ms).some(a=>allowedBay(target,a,zone))){if(!spent.has(zone.id))spent.set(zone.id,new Set());spent.get(zone.id).add(p.id);}
       else fail(p.id,'Intrudes on reserved '+zone.id);
     }
     if(!m){for(const c of cells(p))if(!Pack.hullBox(target,c.box).inside){fail(p.id,'Structural part outside estimated hull');break;}}
     else{
       // Rim/tyre/shaft/stop are an explicit wheel package, not body voxels.
       // Enforce target overall length/width and nominal ground offset,
       // including shaft ends; never use a blanket body-space exemption.
       const d=target.dimensions;
       for(const c of cells(p))if(c.box.min[0]<-.5-E||c.box.max[0]>d.lengthStuds+.5+E||c.box.min[1]<-policy.maxGroundOffsetStuds-E||c.box.max[1]>d.heightStuds+.5+E||c.box.min[2]<-d.widthStuds/2-.5-E||c.box.max[2]>d.widthStuds/2+.5+E){fail(p.id,'Wheel-package part exceeds target bounds.');break;}
     }
   }
   const mounts=[];
   for(const stack of stacks){
     const m=stack.mount,[x,y,z]=m.centre,reference=w.centres[m.station*2+(m.sign>0?1:0)],mates=v.mates.filter(p=>p.shaft===m.shaftId),bearing=mates.filter(p=>p.type==='free-rotation'),keyed=mates.filter(p=>p.type==='keyed'),expected=[m.rimId,m.inboardId,m.outboardId,...m.spacerIds],seated=v.mates.filter(p=>p.type==='rim-tyre'&&[p.shaft,p.host].includes(m.rimId)&&[p.shaft,p.host].includes(m.tyreId));
     if(!reference||Math.abs(x-reference[0])>policy.maxAxleOffsetStuds+E||Math.abs(z-reference[2])>policy.maxTrackHalfOffsetStuds+E||Math.abs(y-tyre.radius)>policy.maxGroundOffsetStuds+E)fail(m.shaftId,'Wheel centre outside allowed target deviation.');
     if(bearing.length!==m.bearings||bearing.some(p=>p.host!==m.frameId)||keyed.length!==expected.length||!expected.every(id=>keyed.some(p=>p.host===id))||seated.length!==1||mates.length!==bearing.length+keyed.length)fail(m.shaftId,'Missing or unexpected exact axle/bearing/rim/stop contacts.');
     if(m.staticInboardTyreGapStuds<.5-E||m.axialSpaceStuds<0||m.shaftEndProtrusionStuds.some(n=>n<0)||m.axialSpaceStuds>=policy.maxUnfilledAxialSpaceStuds+E)fail(m.shaftId,'Nominal collar/hub stack has excessive axial space.');
     const bearings=bearing.map(q=>({host:q.host,port:q.port,centre:C.place(clean.find(p=>p.id===q.host)).ports[q.port].center}));
     mounts.push({...m,role:roleFor(target,m),bearingContacts:bearings,frameAttachments:frameMates.get(m.frameId),keyedContacts:keyed.map(q=>({host:q.host,port:q.port})),rimTyreSeated:seated.length===1,offsetFromReferenceStuds:reference?m.centre.map((n,i)=>round(n-reference[i])):null});
   }
   return {ok:!issues.length,issues,validation:v,placements:clean,bom:M.bom(clean),mounts,reallocatedBays:allocation.reallocatedBays,remainingZones:allocation.zones,actualWheelReservations:allocation.actualWheelReservations,consumedBays:[...spent].map(([id,ids])=>({id,partIds:[...ids].sort()})),physicalFitCertified:false};
 }
 // Generate and audit one deterministic layout. Width is a true frame spec,
 // not an arbitrary scaling factor. Mounts are reconstructed for export.
 function attempt(study,plan,pkg,config){
   const {axles,y,width,z,kind,bridgeSign}=config,g=supportGeometry(axles,y,width),rim=P.byId[plan.wheelProposal.rim],tyre=P.byId[plan.wheelProposal.tyre],
     body=kind==='stacked'?stackedBase(study,plan,pkg,axles,y,width,g):integratedBase(study,pkg,axles,y,width,g,bridgeSign);
   if(!body)return null;
   const stacks=g.wheels.map(w=>wheelStack(w,rim,tyre,z));if(stacks.some(s=>!s))return null;
   const assembly={...body,stacks},report=audit(study,pkg,plan,assembly);
   return {assembly,report};
 }
 function mountedBodyContext(study,pkg,r){
   const target=study.target,base={placements:r.placements},reserved={...pkg,zones:r.remainingZones,wheelReservations:[...pkg.wheelReservations,...r.actualWheelReservations]},
     original=new Set(r.validation.mates.map(m=>JSON.stringify(m))),shaftIds=new Set(r.mounts.map(m=>m.shaftId));
   function verify(raw){
     const clean=M.validate(raw),validation=C.validateAssembly(clean),conflicts=[];
     if(!same(clean.slice(0,base.placements.length),base.placements))conflicts.push({reason:'Mechanical base changed'});
     for(const p of clean.slice(base.placements.length).map(C.place)){
       if(p.id.startsWith('wheel-')||p.def.geometryStatus!=='nominal')conflicts.push({partId:p.id,reason:'Invalid extra mechanical ID or geometry'});
       for(const c of cells(p)){
         if(!Pack.hullBox(target,c.box,!!p.def.cadHandedMate||p.def.cadSkin&&['42531','2509','42545'].includes(p.part)).inside)conflicts.push({partId:p.id,reason:'Outside hull'});
         for(const res of reserved.wheelReservations)if(C.cellOverlap(c,res))conflicts.push({partId:p.id,reason:'Static wheel clearance'});
         for(const z of reserved.zones.filter(z=>z.status==='reserved'))if(C.cellOverlap(c,{box:z.box}))conflicts.push({partId:p.id,reason:'Reserved '+z.id});
       }
     }
     const now=new Set(validation.mates.map(m=>JSON.stringify(m)));
     if([...original].some(m=>!now.has(m))||validation.mates.some(m=>shaftIds.has(m.shaft)&&!original.has(JSON.stringify(m))))conflicts.push({reason:'Wheel/chassis contacts changed'});
     return {ok:validation.ok&&validation.components.length===1&&!conflicts.length,validation,conflicts,bom:M.bom(clean)};
   }
   return {target,base,reserved,verify};
 }
 function growBody(study,pkg,r){
   const c=mountedBodyContext(study,pkg,r),mode=pkg.enginePosition==='front'?'surface':'balanced',grown=Body.growMounted(c.target,c.reserved,c.base,c.verify,mode,policy.maxBodyModules);
   const valid=grown.modules.length>=Body.policy.minimumModules&&grown.improvedThirds>=Body.policy.minimumCoveredThirds&&grown.score>grown.baselineScore+.1&&grown.review.outsideHullVoxels===0;
   return valid?grown:null;
 }
 function matchingPackage(study,plan,pkg){
   const d=plan.dimensions,w=plan.wheelProposal,t=study.target.dimensions,centres=w.centres;
   return d.lengthStuds===t.lengthStuds&&d.overallWidthStuds===t.widthStuds&&Math.abs(d.heightStuds-t.heightStuds)<.02&&plan.source.frontEnd===study.target.frontEnd&&
     Array.isArray(centres)&&centres.length===4&&pkg.wheelReservations.length===4&&centres.every((c,i)=>{
       const res=pkg.wheelReservations[i],r=w.radiusStuds+Pack.policy.wheelRadialAllowanceStuds,h=w.widthStuds/2+Pack.policy.wheelLateralAllowanceStuds;
       return c.length===3&&c.every(Number.isFinite)&&Math.abs(c[0]-d.axlesStuds[Math.floor(i/2)])<E&&Math.abs(c[1]-w.radiusStuds)<E&&Math.abs(c[2]-(i%2?1:-1)*(d.overallWidthStuds-w.widthStuds)/2)<E&&same(c,res.radial.center)&&Math.abs(res.radial.radius-r)<E&&Math.abs(res.box.max[2]-c[2]-h)<E;
     });
 }
 function generate(study,plan){
   const w=plan.wheelProposal,rim=P.byId[w.rim],tyre=P.byId[w.tyre],candidates=[];
   const supported=!!rim?.hubDepth&&tyre?.fits?.includes(rim.id)&&Math.abs(w.radiusStuds-tyre.radius)<E&&Math.abs(w.widthStuds-tyre.depth)<E;
   for(const pkg of study.packages){
     const id='mechanical-'+pkg.id,label=(pkg.enginePosition==='front'?'Front':'Rear')+' engine bay · mounted wheel chassis';
     let result=null,attempts=0,reason=null,failures={};
     if(!supported)reason='No supported source-checked tyre and keyed rim bore pair.';
     else if(!matchingPackage(study,plan,pkg))reason='Wheel plan does not match the fixed target and wheel reservations.';
     else if(!study.summary.depthEvidenceAdequate||!pkg.complete)reason='A complete nominal spatial package and adequate three-axis reference are required.';
     else{
       const [a,b]=plan.dimensions.axlesStuds,y=half(tyre.radius),targetZ=Math.abs(w.centres[0][2]),zs=[...new Set([half(targetZ),Math.floor(targetZ*2)/2,Math.ceil(targetZ*2)/2])].filter(z=>Math.abs(z-targetZ)<=policy.maxTrackHalfOffsetStuds+E).sort((a,b)=>Math.abs(a-targetZ)-Math.abs(b-targetZ)||a-b),
         axes=[[a,b],[Math.floor(a),Math.floor(b)],[Math.ceil(a),Math.ceil(b)]].filter((v,i,arr)=>Number.isInteger(v[1]-v[0])&&arr.findIndex(q=>same(q,v))===i);
       search:for(const axles of axes)for(const width of [15,13,11,7,5])for(const z of zs){
         if(z-tyre.depth/2<width/2-E)continue;
         for(const [kind,bridgeSign] of [['stacked',0],...(width===5?[['integrated',1],['integrated',-1]]:[])]){
           if(attempts>=policy.maxTrialsPerPackage)break search;
           attempts++;const config={axles,y,width,z,kind,bridgeSign},trial=attempt(study,plan,pkg,config);
           if(trial?.report.ok){result={...trial,config};break search;}
           for(const q of trial?.report.issues||[{reason:'No compatible frame or shaft layout'}])failures[q.reason]=(failures[q.reason]||0)+1;
         }
       }
       if(!result)reason='No four-wheel assembly passed the bounded nominal target, support, connection and reservation search.';
     }
     if(result){
       const {report:r,assembly:a,config}=result,s={id,label,packageId:pkg.id,status:'nominal-mounted-wheel-study',architecture:a.architecture,config:clone(config),attempts,parts:r.placements.length,connectedGroups:r.validation.components.length,nominalIssues:r.validation.issues.length,installedWheels:4,independentStubAxles:4,bearingContacts:r.mounts.reduce((n,m)=>n+m.bearingContacts.length,0),supportPins:r.mounts.reduce((sum,m)=>sum+(m.sign===-1||m.bearings===2?m.frameAttachments.length:0),0),railJointPins:a.pins.length,tyreDiameterMm:tyre.radius*16,groundOffsetStuds:round(config.y-tyre.radius),trackStuds:config.z*2,axleCentresStuds:config.axles.slice(),consumedBays:r.consumedBays,reallocatedBays:r.reallocatedBays,mounts:r.mounts,physicalFitCertified:false,axialRetentionCertified:false};
       const grown=growBody(study,pkg,r);
       if(grown){s.label=label.replace('chassis','body study');s.status='nominal-mounted-body-study';s.chassisParts=s.parts;s.parts=grown.placements.length;s.bodyModules=grown.modules.length;s.bodyPins=grown.modules.reduce((n,m)=>n+m.expected.length,0);s.bodyStructureHull={before:grown.baselineScore,after:grown.score,improvedThirds:grown.improvedThirds};s.bodySearch=grown.search;}
       candidates.push({id,label:s.label,pkg,config,mountedPlacements:r.placements,body:grown,placements:grown?.placements??r.placements,summary:s});
     }else candidates.push({id,label,pkg,placements:[],summary:{id,label,packageId:pkg.id,status:'withheld',reason,attempts,failures,physicalFitCertified:false}});
   }
   const eligible=candidates.filter(c=>c.placements.length),preferred=eligible.slice().sort((a,b)=>b.summary.bearingContacts-a.summary.bearingContacts||Number(!!b.body)-Number(!!a.body)||(b.summary.bodyStructureHull?.after??0)-(a.summary.bodyStructureHull?.after??0)||a.summary.consumedBays.length-b.summary.consumedBays.length||a.summary.parts-b.summary.parts||a.id.localeCompare(b.id))[0];
   return {study,plan:clone(plan),candidates,summary:{schema:'technic-mechanical-integration-v1',status:eligible.length?'nominal-mechanical-candidates':'withheld',preferredId:preferred?.id??null,candidates:candidates.map(c=>c.summary),policy,scope,physicalFitCertified:false,completedVehicle:false}};
 }
 function exportStudy(study,id){
   const c=study.candidates.find(c=>c.id===id),pkg=study.study.packages.find(p=>p.id===c?.summary.packageId);
   if(!c?.placements.length||pkg!==c.pkg||!matchingPackage(study.study,study.plan,pkg))throw Error('Choose a generated nominal mounted wheel candidate.');
   const fresh=attempt(study.study,study.plan,pkg,c.config);
   if(!fresh?.report.ok||!same(c.config,c.summary.config)||!same(c.mountedPlacements,fresh.report.placements)||!same(c.summary.mounts,fresh.report.mounts)||!same(c.summary.consumedBays,fresh.report.consumedBays)||!same(c.summary.reallocatedBays,fresh.report.reallocatedBays))throw Error('Mounted wheel assembly or contact audit changed.');
   const base=fresh.report,ctx=mountedBodyContext(study.study,pkg,base),body=c.body?Body.verifyMounted(ctx.target,ctx.base,c.body,ctx.verify):null,whole=body??base;
   if(!same(c.placements,whole.placements)||whole.placements.length!==c.summary.parts||(body&&(body.modules.length!==c.summary.bodyModules||body.review.outsideHullVoxels!==0||Body.hullScore(body.review)!==c.summary.bodyStructureHull.after)))throw Error('Mounted body placements or review changed.');
   const remainingZones=base.remainingZones.map(z=>({...z,status:base.consumedBays.some(b=>b.id===z.id)?'occupied-by-wheel-support':z.status}));
   return {schema:'technic-mechanical-wheel-study-v1',candidateId:id,packageId:pkg.id,dimensions:clone(study.study.target.dimensions),placements:whole.placements,bom:whole.bom,validation:whole.validation,bodyModules:body?.modules??[],bodyDependencies:body?.dependencies??[],bodyStructureReview:body?.review??null,mounts:fresh.report.mounts,consumedBays:fresh.report.consumedBays,reallocatedBays:fresh.report.reallocatedBays,remainingZones,actualWheelReservations:fresh.report.actualWheelReservations,review:clone(c.summary),scope,physicalFitCertified:false,axialRetentionCertified:false,buildabilityPromoted:false,completedVehicle:false};
 }
 // Re-audit complete dependency prefixes of the existing mounted-body search.
 // Competing checkpoints retain the same exact four-wheel mechanical base.
 function cadTrials(study,id,canUse=()=>true,expanded=false){
   exportStudy(study,id);
   const c=study.candidates.find(c=>c.id===id),fresh=attempt(study.study,study.plan,c.pkg,c.config),ctx=mountedBodyContext(study.study,c.pkg,fresh.report),ground=0;
   if(!ctx.base.placements.every(p=>canUse(p.part)))return [];
   // Independent CAD-mapped body search; do not substitute unsupported parts,
   // and do not change the existing nominal candidate.
   const body=Body.growMounted(ctx.target,ctx.reserved,ctx.base,ctx.verify,c.pkg.enginePosition==='front'?'surface':'balanced',policy.maxBodyModules,canUse,expanded);
   const counts=[0,Math.max(1,Math.floor(body.modules.length/2)),body.modules.length].filter(n=>n<=body.modules.length),out=[];
   for(const count of [...new Set(counts)]){
     const modules=body.modules.slice(0,count),placements=[...ctx.base.placements,...modules.flatMap(m=>m.added)];
     const verified=Body.verifyMounted(ctx.target,ctx.base,{placements,modules},ctx.verify);
     if(!verified.placements.every(p=>canUse(p.part)))throw Error('Unmapped checkpoint part.');
     if(verified.review.outsideHullVoxels!==0)continue;
     out.push({id:'checkpoint-'+count,frontEnd:ctx.target.frontEnd,ground,placements:verified.placements,moduleCount:count,bodyModules:clone(modules),bodyPartIds:[...new Set(modules.map(m=>m.partId))].sort(),hullScore:Body.hullScore(verified.review),physicalFitCertified:false});
   }
   return out;
 }
 // Competing full-size interior and mounted chassis configurations, kept
 // outside the existing default generator until independent CAD acceptance.
 const portfolioPolicy=Object.freeze({maxFamilies:4,maxTrialsPerPackage:36,maxAlternativeFamiliesPerPackage:1,maxCheckpointDesigns:3});
 function cadPackagePortfolio(mechanical,canUse=()=>true){
   const {study,plan}=mechanical,w=plan.wheelProposal,rim=P.byId[w.rim],tyre=P.byId[w.tyre],families=[],diagnostics=[];
   if(!rim?.hubDepth||!tyre?.fits?.includes(rim.id)||Math.abs(w.radiusStuds-tyre.radius)>E||Math.abs(w.widthStuds-tyre.depth)>E||!study.summary.depthEvidenceAdequate)return {schema:'technic-cad-package-portfolio-v1',families,diagnostics:[{reason:'Reference or native wheel pair is incomplete.'}],policy:portfolioPolicy,physicalFitCertified:false};
   const [a,b]=plan.dimensions.axlesStuds,y=half(tyre.radius),targetZ=Math.abs(w.centres[0][2]),
     zs=[...new Set([half(targetZ),Math.floor(targetZ*2)/2,Math.ceil(targetZ*2)/2])].filter(z=>Math.abs(z-targetZ)<=policy.maxTrackHalfOffsetStuds+E).sort((a,b)=>Math.abs(a-targetZ)-Math.abs(b-targetZ)||a-b),
     axes=[[a,b],[Math.floor(a),Math.floor(b)],[Math.ceil(a),Math.ceil(b)]].filter((v,i,arr)=>Number.isInteger(v[1]-v[0])&&arr.findIndex(q=>same(q,v))===i),configs=[];
   for(const axles of axes)for(const width of [15,13,11,7,5])for(const z of zs)if(z-tyre.depth/2>=width/2-E)for(const [kind,bridgeSign] of [['stacked',0],...(width===5?[['integrated',1],['integrated',-1]]:[])])configs.push({axles,y,width,z,kind,bridgeSign});
   function addFamily(original,pkg,config,trial,repack,kind){
     if(!trial?.report.ok||!trial.report.placements.every(q=>canUse(q.part)))return false;
     const ctx=mountedBodyContext(study,pkg,trial.report),body=Body.growMounted(ctx.target,ctx.reserved,ctx.base,ctx.verify,pkg.enginePosition==='front'?'surface':'balanced',policy.maxBodyModules,canUse,true),
       id=original.id+'-'+kind,counts=[...new Set([0,Math.max(1,Math.floor(body.modules.length/2)),body.modules.length])].filter(n=>n<=body.modules.length),designs=[];
     for(const count of counts){
       const modules=body.modules.slice(0,count),placements=[...ctx.base.placements,...modules.flatMap(m=>m.added)],v=Body.verifyMounted(ctx.target,ctx.base,{placements,modules},ctx.verify);
       if(v.review.outsideHullVoxels!==0||!v.placements.every(q=>canUse(q.part)))throw Error('Portfolio checkpoint escaped its exact package.');
       designs.push({id:id+'-checkpoint-'+count,familyId:id,frontEnd:ctx.target.frontEnd,ground:0,placements:v.placements,moduleCount:count,bodyModules:clone(modules),hullScore:Body.hullScore(v.review),physicalFitCertified:false});
     }
     if(!designs.length)return false;
     const r=trial.report;
     families.push({id,kind,packageId:original.id,config:clone(config),architecture:trial.assembly.architecture,zones:clone(pkg.zones),changes:clone(repack?.changes??[]),
       mechanical:{mounts:clone(r.mounts),consumedBays:clone(r.consumedBays),reallocatedBays:clone(r.reallocatedBays),remainingZones:clone(r.remainingZones),bearingContacts:r.mounts.reduce((s,m)=>s+m.bearings,0),baseParts:r.placements.length,physicalFitCertified:false},designs,physicalFitCertified:false});
     return true;
   }
   // Old generated designs are not changed. Their exact wheel configurations
   // compete first; the alternate lane may change chassis and spatial package.
   for(const original of study.packages){
     const existing=mechanical.candidates.find(c=>c.pkg===original),entry={packageId:original.id,originalStatus:existing?.summary.status??'withheld',originalReason:existing?.summary.reason??null,attempts:0,failures:{},repacked:0};
     diagnostics.push(entry);
     if(!original.complete||!matchingPackage(study,plan,original)){entry.reason='Original complete package and wheel reservations are required.';continue;}
     if(existing?.mountedPlacements?.length){
       exportStudy(mechanical,existing.id);
       addFamily(original,original,existing.config,attempt(study,plan,original,existing.config),null,'original');
     }
     const provisional={...original,zones:original.zones.filter(z=>!Pack.interiorPolicy.movable.includes(z.id)),complete:false};
     for(const config of configs.slice(0,portfolioPolicy.maxTrialsPerPackage)){
       entry.attempts++;
       // This partial spatial package is a search hypothesis only. Do not
       // export or score it; all three omitted bays must be restored.
       const pre=attempt(study,plan,provisional,config);
       if(!pre?.report.ok){const reason=pre?.report.issues[0]?.reason??'No compatible provisional chassis';entry.failures[reason]=(entry.failures[reason]??0)+1;continue;}
       const repack=Pack.repackInterior(study.target,plan,original,pre.report.placements);
       if(!repack.ok){entry.failures[repack.reason]=(entry.failures[repack.reason]??0)+1;continue;}
       if(existing?.mountedPlacements?.length&&same(config,existing.config)&&!repack.changes.length)continue;
       const final=attempt(study,plan,repack.package,config);
       if(!final?.report.ok){const reason=final?.report.issues[0]?.reason??'Full repacked chassis does not fit';entry.failures[reason]=(entry.failures[reason]??0)+1;continue;}
       if(addFamily(original,repack.package,config,final,repack,'coordinated')){entry.repacked++;break;}
       entry.failures['Unmapped or unavailable full chassis']=(entry.failures['Unmapped or unavailable full chassis']??0)+1;
     }
   }
   if(families.length>portfolioPolicy.maxFamilies||families.some(f=>f.designs.length>portfolioPolicy.maxCheckpointDesigns))throw Error('Portfolio budget exceeded.');
   return {schema:'technic-cad-package-portfolio-v1',families,diagnostics,policy:portfolioPolicy,physicalFitCertified:false};
 }
 function cadPortfolioContext(mechanical,family,canUse){
   const {study,plan}=mechanical,original=study.packages.find(p=>p.id===family.packageId),config=family.config,base=family.designs?.[0];
   if(!original?.complete||!matchingPackage(study,plan,original)||!study.summary.depthEvidenceAdequate||!['original','coordinated'].includes(family.kind)||family.id!==original.id+'-'+family.kind||family.physicalFitCertified!==false||!base||base.familyId!==family.id||base.moduleCount!==0||base.bodyModules?.length!==0)throw Error('Invalid portfolio family identity.');
   const tyre=P.byId[plan.wheelProposal.tyre],[a,b]=plan.dimensions.axlesStuds,
    axes=[[a,b],[Math.floor(a),Math.floor(b)],[Math.ceil(a),Math.ceil(b)]],targetZ=Math.abs(plan.wheelProposal.centres[0][2]),zs=[half(targetZ),Math.floor(targetZ*2)/2,Math.ceil(targetZ*2)/2];
   if(!config||!tyre||!axes.some(q=>same(q,config.axles))||!Number.isInteger(config.axles[1]-config.axles[0])||config.y!==half(tyre.radius)||!zs.includes(config.z)||Math.abs(config.z-targetZ)>policy.maxTrackHalfOffsetStuds+E||![15,13,11,7,5].includes(config.width)||config.z-tyre.depth/2<config.width/2-E||!(config.kind==='stacked'&&config.bridgeSign===0||config.kind==='integrated'&&config.width===5&&[-1,1].includes(config.bridgeSign)))throw Error('Invalid portfolio mechanical config.');
   let pkg=original,changes=[];
   if(family.kind==='original'){
     const candidate=mechanical.candidates.find(c=>c.pkg===original);if(!candidate?.mountedPlacements?.length||!same(candidate.config,config))throw Error('Original portfolio candidate changed.');
     exportStudy(mechanical,candidate.id);
   }else{
     const partial={...original,zones:original.zones.filter(z=>!Pack.interiorPolicy.movable.includes(z.id)),complete:false},pre=attempt(study,plan,partial,config);
     if(!pre?.report.ok)throw Error('Provisional portfolio chassis changed.');
     const repack=Pack.repackInterior(study.target,plan,original,pre.report.placements);if(!repack.ok)throw Error('Portfolio interior allocation changed.');
     pkg=repack.package;changes=repack.changes;
   }
   if(!same(pkg.zones,family.zones)||!same(changes,family.changes))throw Error('Portfolio reserved bays changed.');
   const fresh=attempt(study,plan,pkg,config);if(!fresh?.report.ok)throw Error('Portfolio full mounted chassis changed.');
   const r=fresh.report,metadata={mounts:r.mounts,consumedBays:r.consumedBays,reallocatedBays:r.reallocatedBays,remainingZones:r.remainingZones,bearingContacts:r.mounts.reduce((s,m)=>s+m.bearings,0),baseParts:r.placements.length,physicalFitCertified:false};
   if(!same(metadata,family.mechanical)||fresh.assembly.architecture!==family.architecture||!same(base.placements,r.placements)||!r.placements.every(q=>canUse(q.part)))throw Error('Portfolio mechanical evidence changed.');
   const ctx=mountedBodyContext(study,pkg,r),v=Body.verifyMounted(ctx.target,ctx.base,{placements:base.placements,modules:[]},ctx.verify);
   if(base.frontEnd!==ctx.target.frontEnd||base.ground!==0||base.physicalFitCertified!==false||v.review.outsideHullVoxels!==0||Body.hullScore(v.review)!==base.hullScore)throw Error('Portfolio baseline hull changed.');
   return ctx;
 }
 function cadPortfolioOptimise(mechanical,family,parent,advisor,canUse,palette=false){
   const ctx=cadPortfolioContext(mechanical,family,canUse);
   if(parent.familyId!==family.id||parent.frontEnd!==ctx.target.frontEnd||parent.ground!==0||parent.physicalFitCertified!==false||!Array.isArray(parent.bodyModules)||parent.bodyModules.length!==parent.moduleCount)throw Error('Invalid portfolio optimisation parent.');
   const v=Body.verifyMounted(ctx.target,ctx.base,{placements:parent.placements,modules:parent.bodyModules},ctx.verify);
   if(v.review.outsideHullVoxels!==0||Body.hullScore(v.review)!==parent.hullScore)throw Error('Portfolio parent hull changed.');
   const revised=Body.optimiseMountedPortfolio(ctx.target,ctx.reserved,ctx.base,ctx.verify,{placements:v.placements,modules:parent.bodyModules},advisor,canUse,palette);
   return {designs:revised.candidates.map((q,i)=>({id:family.id+(palette==='handed'?'-handed-':palette==='skin'?'-skin-':palette?'-palette-':'-mixed-')+i,familyId:family.id,parentId:parent.id,revisionKind:q.kind,removedModules:q.removedModules,replacementModules:q.replacementModules,branches:q.branches,frontEnd:parent.frontEnd,ground:parent.ground,placements:q.placements,moduleCount:q.modules.length,bodyModules:clone(q.modules),bodyPartIds:[...new Set(q.modules.flatMap(m=>m.mirrorPartId?[m.partId,m.mirrorPartId]:[m.partId]))].sort(),hullScore:q.hullScore,predictedIoUPercent:q.predictedIoUPercent,predictedFeatureIoUPercent:q.predictedFeatureIoUPercent,predictedDeficits:q.deficit,sourceGateReady:q.gateReady,physicalFitCertified:false})),stats:revised.stats,policy:revised.policy};
 }
 function cadPortfolioPalette(mechanical,family,parent,advisor,canUse){
   return cadPortfolioOptimise(mechanical,family,parent,advisor,canUse,true);
 }
 function cadPortfolioShapedSkin(mechanical,family,parent,advisor,canUse){
   return cadPortfolioOptimise(mechanical,family,parent,advisor,canUse,'skin');
 }
 function cadPortfolioHandedSkin(mechanical,family,parent,advisor,canUse){
   return cadPortfolioOptimise(mechanical,family,parent,advisor,canUse,'handed');
 }
 function cadPortfolioPanelCarriers(mechanical,family,parent,advisor,canUse){
   const ctx=cadPortfolioContext(mechanical,family,canUse);
   if(parent.familyId!==family.id||parent.frontEnd!==ctx.target.frontEnd||parent.ground!==0||parent.physicalFitCertified!==false||!Array.isArray(parent.bodyModules)||parent.bodyModules.length!==parent.moduleCount)throw Error('Invalid panel carrier portfolio parent.');
   const v=Body.verifyMounted(ctx.target,ctx.base,{placements:parent.placements,modules:parent.bodyModules},ctx.verify);
   if(v.review.outsideHullVoxels!==0||Body.hullScore(v.review)!==parent.hullScore)throw Error('Panel carrier parent hull changed.');
   const revised=Body.mountCarrierSkins(ctx.target,ctx.reserved,ctx.base,ctx.verify,{placements:v.placements,modules:parent.bodyModules},advisor,canUse);
   return {designs:revised.candidates.map((q,i)=>({id:family.id+'-panel-carrier-'+i,familyId:family.id,parentId:parent.id,revisionKind:q.kind,removedModules:q.removedModules,replacementModules:q.replacementModules,carrier:q.carrier,frontEnd:parent.frontEnd,ground:parent.ground,placements:q.placements,moduleCount:q.modules.length,bodyModules:clone(q.modules),bodyPartIds:[...new Set(q.modules.flatMap(m=>m.mirrorPartId?[m.partId,m.mirrorPartId]:[m.partId]))].sort(),hullScore:q.hullScore,predictedIoUPercent:q.predictedIoUPercent,predictedFeatureIoUPercent:q.predictedFeatureIoUPercent,predictedDeficits:q.deficit,sourceGateReady:q.gateReady,physicalFitCertified:false})),stats:revised.stats,policy:revised.policy};
 }
 function cadPortfolioMudguards(mechanical,family,parent,advisor,canUse){
   const ctx=cadPortfolioContext(mechanical,family,canUse);
   if(parent.familyId!==family.id||parent.frontEnd!==ctx.target.frontEnd||parent.ground!==0||parent.physicalFitCertified!==false||!Array.isArray(parent.bodyModules)||parent.bodyModules.length!==parent.moduleCount)throw Error('Invalid mudguard portfolio parent.');
   const v=Body.verifyMounted(ctx.target,ctx.base,{placements:parent.placements,modules:parent.bodyModules},ctx.verify);
   if(v.review.outsideHullVoxels!==0||Body.hullScore(v.review)!==parent.hullScore)throw Error('Mudguard parent hull changed.');
   const revised=Body.mountMudguards(ctx.target,ctx.reserved,ctx.base,ctx.verify,{placements:v.placements,modules:parent.bodyModules},advisor,canUse);
   return {designs:revised.candidates.map((q,i)=>({id:family.id+'-mudguard-'+i,familyId:family.id,parentId:parent.id,revisionKind:q.kind,removedModules:q.removedModules,replacementModules:q.replacementModules,mudguard:q.mudguard,frontEnd:parent.frontEnd,ground:parent.ground,placements:q.placements,moduleCount:q.modules.length,bodyModules:clone(q.modules),bodyPartIds:[...new Set(q.modules.flatMap(m=>m.mirrorPartId?[m.partId,m.mirrorPartId]:[m.partId]))].sort(),hullScore:q.hullScore,predictedIoUPercent:q.predictedIoUPercent,predictedFeatureIoUPercent:q.predictedFeatureIoUPercent,predictedDeficits:q.deficit,sourceGateReady:q.gateReady,physicalFitCertified:false})),stats:revised.stats,policy:revised.policy};
 }
 function cadPortfolioContinuity(mechanical,family,parent,advisor,focusPlan,canUse){
   const ctx=cadPortfolioContext(mechanical,family,canUse);
   if(parent.familyId!==family.id||parent.frontEnd!==ctx.target.frontEnd||parent.ground!==0||parent.physicalFitCertified!==false||!Array.isArray(parent.bodyModules)||parent.bodyModules.length!==parent.moduleCount||focusPlan.report.schema!=='technic-continuity-demand-v1')throw Error('Invalid continuity portfolio parent.');
   const v=Body.verifyMounted(ctx.target,ctx.base,{placements:parent.placements,modules:parent.bodyModules},ctx.verify);
   if(v.review.outsideHullVoxels!==0||Body.hullScore(v.review)!==parent.hullScore)throw Error('Continuity parent hull changed.');
   const revised=Body.continuityRepair(ctx.target,ctx.reserved,ctx.base,ctx.verify,{placements:v.placements,modules:parent.bodyModules},advisor,focusPlan,canUse);
   return {designs:revised.candidates.map((q,i)=>({id:family.id+'-continuity-'+i,familyId:family.id,parentId:parent.id,revisionKind:q.kind,removedModules:q.removedModules,replacementModules:q.replacementModules,continuity:q.continuity,frontEnd:parent.frontEnd,ground:parent.ground,placements:q.placements,moduleCount:q.modules.length,bodyModules:clone(q.modules),bodyPartIds:[...new Set(q.modules.flatMap(m=>m.mirrorPartId?[m.partId,m.mirrorPartId]:[m.partId]))].sort(),hullScore:q.hullScore,predictedIoUPercent:q.predictedIoUPercent,predictedFeatureIoUPercent:q.predictedFeatureIoUPercent,predictedDeficits:q.deficit,sourceGateReady:q.gateReady,physicalFitCertified:false})),stats:revised.stats,policy:revised.policy};
 }
 function cadPortfolioSegmentedArches(mechanical,family,parent,advisor,focusPlan,canUse){
   const ctx=cadPortfolioContext(mechanical,family,canUse);
   if(parent.familyId!==family.id||parent.frontEnd!==ctx.target.frontEnd||parent.ground!==0||parent.physicalFitCertified!==false||!Array.isArray(parent.bodyModules)||parent.bodyModules.length!==parent.moduleCount||focusPlan.report.schema!=='technic-arch-segment-demand-v1')throw Error('Invalid segmented arch portfolio parent.');
   const v=Body.verifyMounted(ctx.target,ctx.base,{placements:parent.placements,modules:parent.bodyModules},ctx.verify);
   if(v.review.outsideHullVoxels!==0||Body.hullScore(v.review)!==parent.hullScore)throw Error('Segmented arch parent hull changed.');
   const revised=Body.segmentedArches(ctx.target,ctx.reserved,ctx.base,ctx.verify,{placements:v.placements,modules:parent.bodyModules},advisor,focusPlan,canUse);
   return {designs:revised.candidates.map((q,i)=>({id:family.id+'-segmented-arch-'+i,familyId:family.id,parentId:parent.id,revisionKind:q.kind,removedModules:q.removedModules,replacementModules:q.replacementModules,archSegments:q.archSegments,frontEnd:parent.frontEnd,ground:parent.ground,placements:q.placements,moduleCount:q.modules.length,bodyModules:clone(q.modules),bodyPartIds:[...new Set(q.modules.flatMap(m=>m.mirrorPartId?[m.partId,m.mirrorPartId]:[m.partId]))].sort(),hullScore:q.hullScore,predictedIoUPercent:q.predictedIoUPercent,predictedFeatureIoUPercent:q.predictedFeatureIoUPercent,predictedDeficits:q.deficit,physicalFitCertified:false})),stats:revised.stats,policy:revised.policy};
 }
 function cadPortfolioArchCompensation(mechanical,family,parent,advisor,focusPlan,canUse){
   const ctx=cadPortfolioContext(mechanical,family,canUse);
   if(parent.familyId!==family.id||parent.frontEnd!==ctx.target.frontEnd||parent.ground!==0||parent.physicalFitCertified!==false||!Array.isArray(parent.bodyModules)||parent.bodyModules.length!==parent.moduleCount||focusPlan.report.schema!=='technic-arch-compensation-v1')throw Error('Invalid portfolio arch input.');
   const v=Body.verifyMounted(ctx.target,ctx.base,{placements:parent.placements,modules:parent.bodyModules},ctx.verify);
   if(v.review.outsideHullVoxels!==0||Body.hullScore(v.review)!==parent.hullScore)throw Error('Portfolio arch hull changed.');
   const source={id:parent.id,placements:v.placements,modules:parent.bodyModules};
   const single=Body.compensateMountedFeatures(ctx.target,ctx.reserved,ctx.base,ctx.verify,source,source,advisor,advisor,focusPlan,canUse),
    patches=single.candidates.map((d,i)=>({...d,id:family.id+'-arch-proposal-'+i})),
    joint=focusPlan.report.targets.length===2?Body.jointMountedFeatures(ctx.target,ctx.reserved,ctx.base,ctx.verify,source,source,patches,advisor,advisor,focusPlan,canUse):null;
   const proposals=[...(joint?.candidates??[]),...single.candidates],keys=new Set(),rank=(a,b)=>(a.deficit.worst-b.deficit.worst)||(a.deficit.total-b.deficit.total)||(b.predictedIoUPercent-a.predictedIoUPercent),chosen=[];
   // First try a coordinated pair; preserve a single-sector repair as a
   // separate option when the complete twin-arch proposal cannot pass.
   for(const pool of [joint?.candidates??[],single.candidates,proposals])for(const q of pool.slice().sort(rank)){
     const k=q.placements.map(p=>JSON.stringify([p.part,p.position,p.axis,p.along])).sort().join(';');if(keys.has(k))continue;keys.add(k);chosen.push(q);break;
   }
   return {designs:chosen.slice(0,3).map((q,i)=>({id:family.id+'-arch-'+i,familyId:family.id,parentId:parent.id,revisionKind:'portfolio-arch-sector',frontEnd:parent.frontEnd,ground:parent.ground,placements:q.placements,moduleCount:q.modules.length,bodyModules:clone(q.modules),hullScore:q.hullScore,predictedIoUPercent:q.predictedIoUPercent,predictedDeficits:q.deficit,arch:{repairHash:focusPlan.report.repairHash,targetIds:q.joint?.targetIds??[q.compensation.id],kind:q.joint?'coordinated':'single-sector',retained:q.joint?.retained??q.compensation.retained,changes:q.joint??q.compensation},physicalFitCertified:false})),stats:{single:single.stats,joint:joint?.stats??null},physicalFitCertified:false};
 }
 // Recreate the original wheel package; do not trust a saved parent's
 // claims about its mechanics, module count, bounds or part identities.
 function cadRevisions(study,id,parent,advisor,roundIndex,canUse){
   exportStudy(study,id);
   const c=study.candidates.find(c=>c.id===id),fresh=attempt(study.study,study.plan,c.pkg,c.config),ctx=mountedBodyContext(study.study,c.pkg,fresh.report);
   if(parent.frontEnd!==ctx.target.frontEnd||parent.ground!==0||!Array.isArray(parent.bodyModules)||parent.bodyModules.length!==parent.moduleCount||parent.physicalFitCertified!==false)throw Error('Invalid CAD revision parent.');
   const original=Body.verifyMounted(ctx.target,ctx.base,{placements:parent.placements,modules:parent.bodyModules},ctx.verify);
   if(Body.hullScore(original.review)!==parent.hullScore||original.review.outsideHullVoxels!==0)throw Error('CAD parent hull audit changed.');
   const source={placements:original.placements,modules:parent.bodyModules},repaired=roundIndex===5?Body.planMounted(ctx.target,ctx.reserved,ctx.base,ctx.verify,source,advisor,canUse):Body.reviseMounted(ctx.target,ctx.reserved,ctx.base,ctx.verify,source,advisor,roundIndex,canUse);
   return {designs:repaired.candidates.map((q,i)=>({id:'revision-'+roundIndex+'-'+i,parentId:parent.id,revisionKind:q.kind,removedModules:q.removedModules,replacementModules:q.replacementModules,frontEnd:parent.frontEnd,ground:parent.ground,placements:q.placements,moduleCount:q.modules.length,bodyModules:clone(q.modules),bodyPartIds:[...new Set(q.modules.flatMap(m=>m.mirrorPartId?[m.partId,m.mirrorPartId]:[m.partId]))].sort(),hullScore:q.hullScore,predictedIoUPercent:q.predictedIoUPercent,...(q.predictedFeatureIoUPercent!==undefined?{predictedFeatureIoUPercent:q.predictedFeatureIoUPercent}:{}),physicalFitCertified:false})),stats:repaired.stats,policy:repaired.policy};
 }
 function cadPanelSearch(study,id,parent,seed,prefixIds,parentAdvisor,seedAdvisor,canUse){
   exportStudy(study,id);
   const c=study.candidates.find(c=>c.id===id),fresh=attempt(study.study,study.plan,c.pkg,c.config),ctx=mountedBodyContext(study.study,c.pkg,fresh.report);
   const [source,diagnostic]=[parent,seed].map(d=>{
     if(d.frontEnd!==ctx.target.frontEnd||d.ground!==0||!Array.isArray(d.bodyModules)||d.bodyModules.length!==d.moduleCount||d.physicalFitCertified!==false)throw Error('Invalid CAD panel input.');
     const v=Body.verifyMounted(ctx.target,ctx.base,{placements:d.placements,modules:d.bodyModules},ctx.verify);
     if(Body.hullScore(v.review)!==d.hullScore||v.review.outsideHullVoxels!==0)throw Error('CAD panel input hull changed.');
     return {placements:v.placements,modules:d.bodyModules};
   });
   const planned=Body.searchMountedPanels(ctx.target,ctx.reserved,ctx.base,ctx.verify,source,diagnostic,prefixIds,parentAdvisor,seedAdvisor,canUse);
   return {designs:planned.candidates.map((q,i)=>({id:(seedAdvisor.geometryMode==='source-triangle-union-v1'?'revision-7-':'revision-6-')+i,parentId:parent.id,seedId:seed.id,revisionKind:q.kind,removedModules:q.removedModules,replacementModules:q.replacementModules,frontEnd:parent.frontEnd,ground:parent.ground,placements:q.placements,moduleCount:q.modules.length,bodyModules:clone(q.modules),bodyPartIds:[...new Set(q.modules.flatMap(m=>m.mirrorPartId?[m.partId,m.mirrorPartId]:[m.partId]))].sort(),hullScore:q.hullScore,predictedIoUPercent:q.predictedIoUPercent,predictedFeatureIoUPercent:q.predictedFeatureIoUPercent,predictedDeficits:q.deficit,physicalFitCertified:false})),stats:planned.stats,policy:planned.policy};
 }
 function cadLocalRepair(study,id,parent,seed,parentAdvisor,seedAdvisor,canUse){
   exportStudy(study,id);
   const c=study.candidates.find(c=>c.id===id),fresh=attempt(study.study,study.plan,c.pkg,c.config),ctx=mountedBodyContext(study.study,c.pkg,fresh.report);
   const [source,diagnostic]=[parent,seed].map(d=>{
     if(d.frontEnd!==ctx.target.frontEnd||d.ground!==0||!Array.isArray(d.bodyModules)||d.bodyModules.length!==d.moduleCount||d.physicalFitCertified!==false)throw Error('Invalid local CAD input.');
     const v=Body.verifyMounted(ctx.target,ctx.base,{placements:d.placements,modules:d.bodyModules},ctx.verify);
     if(Body.hullScore(v.review)!==d.hullScore||v.review.outsideHullVoxels!==0)throw Error('Local CAD hull changed.');
     return {placements:v.placements,modules:d.bodyModules};
   });
   const planned=Body.repairMountedLocal(ctx.target,ctx.reserved,ctx.base,ctx.verify,source,diagnostic,parentAdvisor,seedAdvisor,canUse);
   return {designs:planned.candidates.map((q,i)=>({id:'revision-8-'+i,parentId:parent.id,seedId:seed.id,revisionKind:q.kind,removedModules:q.removedModules,replacementModules:q.replacementModules,frontEnd:parent.frontEnd,ground:parent.ground,placements:q.placements,moduleCount:q.modules.length,bodyModules:clone(q.modules),bodyPartIds:[...new Set(q.modules.flatMap(m=>m.mirrorPartId?[m.partId,m.mirrorPartId]:[m.partId]))].sort(),hullScore:q.hullScore,predictedIoUPercent:q.predictedIoUPercent,predictedFeatureIoUPercent:q.predictedFeatureIoUPercent,predictedDeficits:q.deficit,localGain:q.localGain,localRepair:q.repair,physicalFitCertified:false})),stats:planned.stats,policy:planned.policy};
 }
 function cadCoordinatedRepair(study,id,parent,seed,localDesigns,parentAdvisor,seedAdvisor,demand,canUse){
   exportStudy(study,id);
   const c=study.candidates.find(c=>c.id===id),fresh=attempt(study.study,study.plan,c.pkg,c.config),ctx=mountedBodyContext(study.study,c.pkg,fresh.report);
   const [source,diagnostic,...patches]=[parent,seed,...localDesigns].map((d,i)=>{
     if(d.frontEnd!==ctx.target.frontEnd||d.ground!==0||!Array.isArray(d.bodyModules)||d.bodyModules.length!==d.moduleCount||d.physicalFitCertified!==false||(i>=2&&(d.seedId!==seed.id||d.revisionKind!=='local-support-correction'||!d.localRepair)))throw Error('Invalid coordinated CAD input.');
     const v=Body.verifyMounted(ctx.target,ctx.base,{placements:d.placements,modules:d.bodyModules},ctx.verify);
     if(Body.hullScore(v.review)!==d.hullScore||v.review.outsideHullVoxels!==0)throw Error('Coordinated CAD hull changed.');
     return {id:d.id,placements:v.placements,modules:d.bodyModules,repair:d.localRepair};
   });
   const planned=Body.combineMountedRepairs(ctx.target,ctx.base,ctx.verify,source,diagnostic,patches,parentAdvisor,seedAdvisor,demand,canUse);
   return {designs:planned.candidates.map((q,i)=>({id:'revision-9-'+i,parentId:parent.id,seedId:seed.id,revisionKind:q.kind,removedModules:q.removedModules,replacementModules:q.replacementModules,frontEnd:parent.frontEnd,ground:parent.ground,placements:q.placements,moduleCount:q.modules.length,bodyModules:clone(q.modules),bodyPartIds:[...new Set(q.modules.flatMap(m=>m.mirrorPartId?[m.partId,m.mirrorPartId]:[m.partId]))].sort(),hullScore:q.hullScore,predictedIoUPercent:q.predictedIoUPercent,predictedFeatureIoUPercent:q.predictedFeatureIoUPercent,predictedDeficits:q.deficit,coordinatedRepairs:q.repairs,predictedWindows:q.windows,physicalFitCertified:false})),stats:planned.stats,policy:planned.policy};
 }
 function cadConflictReplan(study,id,parent,seed,localDesigns,parentAdvisor,seedAdvisor,demand,canUse){
   exportStudy(study,id);
   const c=study.candidates.find(c=>c.id===id),fresh=attempt(study.study,study.plan,c.pkg,c.config),ctx=mountedBodyContext(study.study,c.pkg,fresh.report);
   const [source,diagnostic,...patches]=[parent,seed,...localDesigns].map((d,i)=>{
     if(d.frontEnd!==ctx.target.frontEnd||d.ground!==0||!Array.isArray(d.bodyModules)||d.bodyModules.length!==d.moduleCount||d.physicalFitCertified!==false||(i>=2&&(d.seedId!==seed.id||d.revisionKind!=='local-support-correction'||!d.localRepair)))throw Error('Invalid replan CAD input.');
     const v=Body.verifyMounted(ctx.target,ctx.base,{placements:d.placements,modules:d.bodyModules},ctx.verify);
     if(Body.hullScore(v.review)!==d.hullScore||v.review.outsideHullVoxels!==0)throw Error('Conflict replan CAD hull changed.');
     return {id:d.id,placements:v.placements,modules:d.bodyModules,repair:d.localRepair};
   });
   const planned=Body.replanMountedConflicts(ctx.target,ctx.reserved,ctx.base,ctx.verify,source,diagnostic,patches,parentAdvisor,seedAdvisor,demand,canUse);
   return {designs:planned.candidates.map((q,i)=>({id:'revision-10-'+i,parentId:parent.id,seedId:seed.id,revisionKind:q.kind,removedModules:q.removedModules,replacementModules:q.replacementModules,frontEnd:parent.frontEnd,ground:parent.ground,placements:q.placements,moduleCount:q.modules.length,bodyModules:clone(q.modules),bodyPartIds:[...new Set(q.modules.flatMap(m=>m.mirrorPartId?[m.partId,m.mirrorPartId]:[m.partId]))].sort(),hullScore:q.hullScore,predictedIoUPercent:q.predictedIoUPercent,predictedFeatureIoUPercent:q.predictedFeatureIoUPercent,predictedDeficits:q.deficit,coordinatedRepairs:q.repairs,predictedWindows:q.windows,replan:q.replan,physicalFitCertified:false})),stats:planned.stats,policy:planned.policy};
 }
 function cadFeatureCompensation(study,id,parent,seed,parentAdvisor,seedAdvisor,focusPlan,seedIndex,canUse){
   exportStudy(study,id);
   if(![0,1].includes(seedIndex))throw Error('Invalid feature compensation seed lane.');
   const c=study.candidates.find(c=>c.id===id),fresh=attempt(study.study,study.plan,c.pkg,c.config),ctx=mountedBodyContext(study.study,c.pkg,fresh.report);
   const [source,diagnostic]=[parent,seed].map(d=>{
     if(d.frontEnd!==ctx.target.frontEnd||d.ground!==0||!Array.isArray(d.bodyModules)||d.bodyModules.length!==d.moduleCount||d.physicalFitCertified!==false)throw Error('Invalid feature compensation CAD input.');
     const v=Body.verifyMounted(ctx.target,ctx.base,{placements:d.placements,modules:d.bodyModules},ctx.verify);
     if(Body.hullScore(v.review)!==d.hullScore||v.review.outsideHullVoxels!==0)throw Error('Feature compensation CAD hull changed.');
     return {id:d.id,placements:v.placements,modules:d.bodyModules};
   });
   const planned=Body.compensateMountedFeatures(ctx.target,ctx.reserved,ctx.base,ctx.verify,source,diagnostic,parentAdvisor,seedAdvisor,focusPlan,canUse);
   return {designs:planned.candidates.map((q,i)=>({id:'revision-11-'+seedIndex+'-'+i,parentId:parent.id,seedId:seed.id,revisionKind:q.kind,frontEnd:parent.frontEnd,ground:parent.ground,placements:q.placements,moduleCount:q.modules.length,bodyModules:clone(q.modules),bodyPartIds:[...new Set(q.modules.flatMap(m=>m.mirrorPartId?[m.partId,m.mirrorPartId]:[m.partId]))].sort(),hullScore:q.hullScore,predictedIoUPercent:q.predictedIoUPercent,predictedFeatureIoUPercent:q.predictedFeatureIoUPercent,predictedDeficits:q.deficit,compensation:q.compensation,physicalFitCertified:false})),stats:planned.stats,policy:planned.policy};
 }
 function cadJointFeatureCompensation(study,id,parent,seed,patchDesigns,parentAdvisor,seedAdvisor,focusPlan,seedIndex,canUse){
   exportStudy(study,id);
   if(![0,1].includes(seedIndex))throw Error('Invalid joint feature seed lane.');
   const c=study.candidates.find(c=>c.id===id),fresh=attempt(study.study,study.plan,c.pkg,c.config),ctx=mountedBodyContext(study.study,c.pkg,fresh.report);
   const [source,diagnostic,...patches]=[parent,seed,...patchDesigns].map((d,i)=>{
     if(d.frontEnd!==ctx.target.frontEnd||d.ground!==0||!Array.isArray(d.bodyModules)||d.bodyModules.length!==d.moduleCount||d.physicalFitCertified!==false||(i>=2&&(d.seedId!==seed.id||d.revisionKind!=='feature-compensation'||!d.compensation)))throw Error('Invalid joint feature CAD input.');
     const v=Body.verifyMounted(ctx.target,ctx.base,{placements:d.placements,modules:d.bodyModules},ctx.verify);
     if(Body.hullScore(v.review)!==d.hullScore||v.review.outsideHullVoxels!==0)throw Error('Joint feature CAD hull changed.');
     return {id:d.id,placements:v.placements,modules:d.bodyModules,compensation:d.compensation};
   });
   const planned=Body.jointMountedFeatures(ctx.target,ctx.reserved,ctx.base,ctx.verify,source,diagnostic,patches,parentAdvisor,seedAdvisor,focusPlan,canUse);
   return {designs:planned.candidates.map((q,i)=>({id:'revision-12-'+seedIndex+'-'+i,parentId:parent.id,seedId:seed.id,revisionKind:q.kind,frontEnd:parent.frontEnd,ground:parent.ground,placements:q.placements,moduleCount:q.modules.length,bodyModules:clone(q.modules),bodyPartIds:[...new Set(q.modules.flatMap(m=>m.mirrorPartId?[m.partId,m.mirrorPartId]:[m.partId]))].sort(),hullScore:q.hullScore,predictedIoUPercent:q.predictedIoUPercent,predictedFeatureIoUPercent:q.predictedFeatureIoUPercent,predictedDeficits:q.deficit,predictedJointQuality:q.quality,joint:q.joint,physicalFitCertified:false})),stats:planned.stats,policy:planned.policy};
 }
 function alternateMounted(mechanical,source,config){
   if(!source?.mountedPlacements?.length||!matchingPackage(mechanical.study,mechanical.plan,source.pkg)||!mechanical.study.summary.depthEvidenceAdequate||!source.pkg.complete)return null;
   const result=attempt(mechanical.study,mechanical.plan,source.pkg,config);if(!result?.report.ok)return null;
   const r=result.report;return {...source,config:clone(config),mountedPlacements:r.placements,placements:r.placements,body:null,summary:{...source.summary,config:clone(config),mounts:r.mounts,consumedBays:r.consumedBays,reallocatedBays:r.reallocatedBays,parts:r.placements.length}};
 }
 return Object.freeze({generate,exportStudy,cadTrials,cadRevisions,cadPanelSearch,cadLocalRepair,cadCoordinatedRepair,cadConflictReplan,cadFeatureCompensation,cadJointFeatureCompensation,cadPackagePortfolio,cadPortfolioOptimise,cadPortfolioPalette,cadPortfolioShapedSkin,cadPortfolioHandedSkin,cadPortfolioPanelCarriers,cadPortfolioContinuity,cadPortfolioMudguards,cadPortfolioSegmentedArches,cadPortfolioArchCompensation,cadPortfolioContext,portfolioPolicy,makeWheelStack:wheelStack,alternateMounted,policy,scope});
});
