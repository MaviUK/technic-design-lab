/* v0.96: original parallel-steering chassis alternatives. Rebuild only the
 * front assembly; preserve the rear wheel stacks and their exact contacts.
 * Static cardinal connection audit + bounded continuous nominal motion study. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports,api=factory(local?require('./parts'):root.TechnicParts,local?require('./connections'):root.TechnicConnections,local?require('./editor-model'):root.TechnicEditorModel,local?require('./car-mechanical-integration'):root.TechnicMechanicalIntegration,local?require('./car-steering-motion'):root.TechnicSteeringMotion);
 if(local)module.exports=api;else root.TechnicSteeringIntegration=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(P,C,M,Mechanical,Motion){
 'use strict';
 const E=1e-7,Y=[0,1,0],Z=[0,0,1],X=[1,0,0],copy=x=>JSON.parse(JSON.stringify(x)),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),
   part=(id,part,position,axis=Y,along=X)=>({id,part,position,axis,along,colour_key:'unspecified'}),
   beam={5:'32316',7:'32524',9:'40490',11:'32525',13:'41239',15:'32278'},
   policy=Object.freeze({maximumTrials:32,maximumAngleDegrees:25,minimumBothDirectionsDegrees:8}),
   scope='Original equal-angle parallel steering, manually translated tie rod, single nominal front wheel bearing, keyed retained kingpins, independently mounted rear wheels and nominal continuous swept envelopes. The conservative cells and CAD-reference interfaces are not measured tolerances. No Ackermann relationship, steering wheel/rack, suspension travel, load, retention, assembly-access or physical buildability certification.';
 const cells=p=>p.rod?[{box:p.rod.box}]:p.cells,overlap=(a,b)=>cells(a).some(c=>C.cellOverlap(c,b)),
   isFront=z=>z.id==='steering'||z.id.startsWith('front-suspension-'),good=m=>m.minDegrees<=-policy.minimumBothDirectionsDegrees&&m.maxDegrees>=policy.minimumBothDirectionsDegrees;
 function baseOf(c){
   const original=C.validateAssembly(c.mountedPlacements),front=c.summary.mounts.filter(m=>m.role==='front'),rear=c.summary.mounts.filter(m=>m.role==='rear'),
     removed=new Set(front.flatMap(m=>[m.frameId,m.shaftId,m.rimId,m.tyreId,m.inboardId,m.outboardId,...m.spacerIds]));
   for(const m of original.mates)if(removed.has(m.host)&&m.type==='pin-joint')removed.add(m.shaft);
   const base=c.mountedPlacements.filter(p=>!removed.has(p.id)),retained=original.mates.filter(m=>!removed.has(m.host)&&!removed.has(m.shaft));
   return {front,rear,base,retained,removed:[...removed],old:original};
 }
 function zonesOf(c){return c.pkg.zones.map(z=>({...z,box:copy(c.summary.reallocatedBays.find(b=>b.id===z.id)?.after??z.box)}));}
 function construct(c,b,cfg){
   const {pivotX,bearingY,armY,lever,tieSide}=cfg,front=b.front,outer=front[0].outer,y=front[0].centre[1],dir=front[0].centre[0]-pivotX,tieY=armY+tieSide,
     tiePart=beam[2*outer+1],groups={},pivots={},expected=[],wheelMounts=[],extra=[],idsByGroup={left:[],right:[],tie:[]};
   if(!tiePart||Math.abs(dir)!==1||front.length!==2)return null;
   const add=(g,p)=>{groups[p.id]=g;idsByGroup[g].push(p.id);extra.push(p);return p.id;};
   const tie=add('tie',part('steer-tie',tiePart,[pivotX+lever,tieY,-outer],Y,Z));
   for(const m of front){
     const sign=m.sign,g=sign<0?'left':'right',z=sign*outer,prefix='steer-'+g+'-',pivot=[pivotX,y,z],bearing=b.base.map(C.place).flatMap(p=>p.ports.filter(q=>q.type==='round'&&Math.abs(q.axis[1])===1&&q.center.every((n,i)=>Math.abs(n-[pivotX,bearingY,z][i])<E)).map(q=>({host:p.id,port:q.index}))).filter(q=>!b.retained.some(m=>m.host===q.host&&m.port===q.port));
     if(bearing.length!==1)return null;
     pivots[g]=pivot;
     const carrier=add(g,part(prefix+'carrier','6536',pivot,Z,[dir,0,0])),arm=add(g,part(prefix+'arm','60483',[pivotX+lever,armY,z],Y,[-lever,0,0])),
       low=Math.min(y,bearingY,armY),high=Math.max(y,bearingY,armY),king=add(g,part(prefix+'kingpin','3705',[pivotX,(low+high)/2,z],Y)),
       lowBush=add(g,part(prefix+'low-stop','4265c',[pivotX,low-.75,z],Y)),highBush=add(g,part(prefix+'high-stop','4265c',[pivotX,high+.75,z],Y)),
       pin=add('tie',part(prefix+'tie-pin','3673',[pivotX+lever,armY+tieSide*.5,z],Y));
     const rim=P.byId[b.base.find(p=>p.id===b.rear[0].rimId).part],tyre=P.byId[b.base.find(p=>p.id===b.rear[0].tyreId).part],stack=Mechanical.makeWheelStack({id:m.id,station:m.station,sign,frameId:carrier,x:m.centre[0],y,outer,inner:outer,bearings:1},rim,tyre,Math.abs(m.centre[2]));
     if(!stack||high-low!==2)return null;
     for(const p of stack.parts)add(g,p);
     const s=stack.mount;
     expected.push({shaft:king,host:bearing[0].host,port:bearing[0].port,type:'free-rotation',joint:true},{shaft:king,host:carrier,port:0,type:'keyed'},{shaft:king,host:arm,port:1,type:'keyed'},{shaft:king,host:lowBush,port:0,type:'keyed'},{shaft:king,host:highBush,port:0,type:'keyed'},
       {shaft:pin,host:arm,port:0,type:'pin-joint',friction:false,joint:true},{shaft:pin,host:tie,port:sign<0?0:2*outer,type:'pin-joint',friction:false},
       {shaft:s.shaftId,host:carrier,port:1,type:'free-rotation'},...[s.rimId,s.inboardId,s.outboardId,...s.spacerIds].map(host=>({shaft:s.shaftId,host,port:0,type:'keyed'})));
     wheelMounts.push({...s,role:'front',bearingContacts:[{host:carrier,port:1,centre:s.centre.map((n,i)=>i===2?z:n)}],rimTyreSeated:true,replacesBearings:m.bearings,offsetFromReferenceStuds:m.offsetFromReferenceStuds});
   }
   const k={groups,pivots,lever,joints:expected.filter(e=>e.joint).map(({joint,...m})=>m)},raw=[...b.base,...extra],zones=zonesOf(c).filter(z=>z.status==='reserved'&&!isFront(z));
   return {raw,extra,k,expected,wheelMounts,zones,idsByGroup};
 }
 function audit(c,b,a,target){
   let placements,v;try{placements=M.validate(a.raw);v=C.validateAssembly(placements);}catch(e){return {ok:false,reason:e.message};}
   if(!v.ok||v.components.length!==1)return {ok:false,reason:v.issues[0]?.message??'Disconnected steering assembly'};
   const has=e=>v.mates.some(m=>m.shaft===e.shaft&&m.host===e.host&&m.port===e.port&&m.type===e.type&&m.friction===e.friction);
   if(b.retained.some(m=>!has(m))||a.expected.some(m=>!has(m))||v.mates.some(m=>b.rear.some(q=>q.shaftId===m.shaft)&&!b.retained.some(q=>same(m,q))))return {ok:false,reason:'Expected rear/steering contact missing'};
   for(const m of v.mates){
     const ga=a.k.groups[m.shaft]||'fixed',gb=a.k.groups[m.host]||'fixed';
     if(ga!==gb&&!a.k.joints.some(j=>j.shaft===m.shaft&&j.host===m.host&&j.port===m.port&&j.type===m.type))return {ok:false,reason:'Undeclared cross-group contact'};
     if(m.type==='pin-joint'&&m.shaft.startsWith('steer-')&&m.friction!==false)return {ok:false,reason:'Steering hinge is not a frictionless pin'};
   }
   for(const m of a.wheelMounts){
     if(v.mates.filter(q=>q.shaft===m.shaftId).length!==a.expected.filter(q=>q.shaft===m.shaftId).length||v.mates.filter(q=>q.type==='rim-tyre'&&[q.shaft,q.host].includes(m.rimId)&&[q.shaft,q.host].includes(m.tyreId)).length!==1)return {ok:false,reason:'Unexpected wheel contact or missing tyre seat'};
   }
   if(v.mates.filter(q=>q.shaft.startsWith('steer-')&&q.type!=='rim-tyre').length!==a.expected.filter(q=>q.shaft.startsWith('steer-')).length)return {ok:false,reason:'Unexpected steering joint contact'};
   for(const p of a.extra.map(C.place)){
     if(a.zones.some(z=>overlap(p,{box:z.box})))return {ok:false,reason:'New steering part occupies unrelated mechanism bay'};
     for(const cell of cells(p)){
       const d=target.dimensions;
       if(cell.box.min[0]<-.5-E||cell.box.max[0]>d.lengthStuds+.5+E||cell.box.min[1]<-.25-E||cell.box.max[1]>d.heightStuds+.5+E||cell.box.min[2]<-d.widthStuds/2-.5-E||cell.box.max[2]>d.widthStuds/2+.5+E)return {ok:false,reason:'Steering part exceeds estimated target bounds'};
     }
   }
   const motion=Motion.sweep(placements,a.k,a.zones,policy.maximumAngleDegrees);
   return {ok:good(motion),reason:good(motion)?null:'Insufficient continuous nominal steering travel',placements,v,motion};
 }
 function retainBody(c,a,r){
   let placements=r.placements,v=r.v,motion=r.motion;const retained=[],withheld=[],protectedMates=r.v.mates;
   for(const module of c.body?.modules||[]){
     const raw=[...placements,...module.added],trial=C.validateAssembly(raw),exists=e=>trial.mates.some(m=>m.shaft===e.shaft&&m.host===e.host&&m.port===e.port&&m.type===e.type),hosts=module.expected.every(e=>!a.k.groups[e.host]&&exists({shaft:e.pin,host:e.host,port:e.hostPort,type:'pin-joint'})&&exists({shaft:e.pin,host:e.component,port:e.componentPort,type:'pin-joint'})),
       newWheelContact=trial.mates.some(m=>m.shaft.startsWith('wheel-stack-')&&!protectedMates.some(q=>same(q,m))),crossOK=trial.mates.every(m=>(a.k.groups[m.shaft]||'fixed')===(a.k.groups[m.host]||'fixed')||a.k.joints.some(j=>j.shaft===m.shaft&&j.host===m.host&&j.port===m.port&&j.type===m.type));
     if(!trial.ok||trial.components.length!==1||!hosts||!crossOK||newWheelContact||!v.mates.every(exists)){withheld.push({id:module.id,reason:'Missing attachment, collision or moving-group dependency'});continue;}
     const range=Motion.sweep(raw,a.k,a.zones,policy.maximumAngleDegrees);
     if(!good(range)||range.minDegrees>r.motion.minDegrees+E||range.maxDegrees<r.motion.maxDegrees-E){withheld.push({id:module.id,reason:'Would reduce accepted steering sweep'});continue;}
     placements=M.validate(raw);v=trial;motion=range;retained.push(module.id);
   }
   return {placements,v,motion,retained,withheld};
 }
 function build(c,target,cfg,b=baseOf(c)){
   const fixed=C.validateAssembly(b.base);if(!fixed.ok||fixed.components.length!==1)return {ok:false,reason:'Fixed chassis no longer independently connected'};
   const a=construct(c,b,cfg);if(!a)return {ok:false,reason:'No available exact round kingpin port or compatible tie rod'};
   const r=audit(c,b,a,target);if(!r.ok)return r;
   const body=retainBody(c,a,r),consumed=zonesOf(c).filter(isFront).map(z=>({id:z.id,partIds:a.extra.map(C.place).filter(p=>overlap(p,{box:z.box})).map(p=>p.id)})).filter(z=>z.partIds.length);
   return {ok:true,...body,kinematics:a.k,removed:b.removed,mounts:[...a.wheelMounts,...b.rear],consumed,neutralJoints:a.expected,basePartCount:r.placements.length};
 }
 function generate(mechanical){
   const target=mechanical.study.target,candidates=[];
   for(const c of mechanical.candidates){
     const id='steering-'+c.summary.packageId,label=(c.pkg.enginePosition==='front'?'Front':'Rear')+' engine bay · parallel steering',failures={},diagnostics=[];
     let best=null,config=null,trials=0;
     if(c.mountedPlacements?.length){
       const b=baseOf(c),m=b.front[0],x=m.centre[0],y=m.centre[1];
       for(const pivotX of [x+1,x-1])for(const s of [1,-1])for(const armY of [y-s,y+2*s])for(const lever of [-1,1])for(const tieSide of [-1,1]){
         if(trials>=policy.maximumTrials)continue;
         const cfg={pivotX,bearingY:y+s,armY,lever,tieSide};trials++;
         const r=build(c,target,cfg,b);
         if(!r.ok){failures[r.reason]=(failures[r.reason]||0)+1;if(r.motion)diagnostics.push({config:cfg,motion:r.motion});continue;}
         const value=r=>Math.min(-r.motion.minDegrees,r.motion.maxDegrees);
         if(!best||value(r)>value(best)||value(r)===value(best)&&r.retained.length>best.retained.length){best=r;config=cfg;}
       }
     }
     if(best){
       const s={id,label,packageId:c.summary.packageId,status:'nominal-parallel-steering-study',sourceCandidateId:c.id,config,parts:best.placements.length,basePartCount:best.basePartCount,installedWheels:4,frontWheelBearings:2,rearWheelBearings:best.mounts.filter(m=>m.role==='rear').reduce((n,m)=>n+m.bearings,0),removedParts:best.removed.length,retainedBodyModules:best.retained.length,withheldBodyModules:best.withheld,motion:best.motion,consumedBays:best.consumed,attempts:trials,failures,physicalFitCertified:false};
       candidates.push({id,label,config,placements:best.placements,kinematics:best.kinematics,summary:s});
     }else candidates.push({id,label,placements:[],summary:{id,label,packageId:c.summary.packageId,status:'withheld',reason:!c.mountedPlacements?.length?'No nominal four-wheel base.':'No layout passed exact neutral contacts and minimum bidirectional swept envelope.',attempts:trials,failures,bestFailedSweep:diagnostics.sort((a,b)=>Math.min(-b.motion.minDegrees,b.motion.maxDegrees)-Math.min(-a.motion.minDegrees,a.motion.maxDegrees))[0]??null,physicalFitCertified:false}});
   }
   const selected=candidates.filter(c=>c.placements.length).sort((a,b)=>Math.min(-b.summary.motion.minDegrees,b.summary.motion.maxDegrees)-Math.min(-a.summary.motion.minDegrees,a.summary.motion.maxDegrees)||b.summary.retainedBodyModules-a.summary.retainedBodyModules||a.id.localeCompare(b.id))[0];
   return {mechanical,candidates,summary:{schema:'technic-steering-integration-v1',status:selected?'nominal-steering-candidates':'withheld',preferredId:selected?.id??null,candidates:candidates.map(c=>c.summary),policy,scope,physicalFitCertified:false,completedVehicle:false}};
 }
 function exportStudy(study,id){
   const c=study.candidates.find(c=>c.id===id),source=study.mechanical.candidates.find(s=>s.id===c?.summary.sourceCandidateId);
   if(!c?.placements.length||!source)throw Error('Choose a generated nominal steering candidate.');
   // Revalidate the unchanged source and reconstruct the selected mechanism.
   Mechanical.exportStudy(study.mechanical,source.id);
   const r=build(source,study.mechanical.study.target,c.config);
   if(!r.ok||!same(c.config,c.summary.config)||!same(c.placements,r.placements)||!same(c.kinematics,r.kinematics)||!same(c.summary.motion,r.motion)||!same(c.summary.consumedBays,r.consumed)||c.summary.parts!==r.placements.length||c.summary.retainedBodyModules!==r.retained.length||!same(c.summary.withheldBodyModules,r.withheld)||c.summary.frontWheelBearings!==2||c.summary.rearWheelBearings!==r.mounts.filter(m=>m.role==='rear').reduce((n,m)=>n+m.bearings,0)||c.summary.installedWheels!==4)throw Error('Steering layout or sweep changed.');
   const remainingZones=zonesOf(source).map(z=>({...z,status:r.consumed.some(b=>b.id===z.id)?'occupied-by-steering':source.summary.consumedBays.some(b=>b.id===z.id&&!isFront(z))?'occupied-by-wheel-support':z.status}));
   return {schema:'technic-parallel-steering-study-v1',candidateId:c.id,sourceCandidateId:source.id,placements:r.placements,bom:M.bom(r.placements),validation:r.v,kinematics:r.kinematics,neutralJoints:r.neutralJoints,mounts:r.mounts,motion:r.motion,retainedBodyModules:r.retained,withheldBodyModules:r.withheld,consumedBays:r.consumed,removedParts:r.removed,remainingZones,reallocatedBays:copy(source.summary.reallocatedBays),review:copy(c.summary),scope,physicalFitCertified:false,buildabilityPromoted:false,completedVehicle:false};
 }
 function pose(c,degrees){if(!c.placements.length||!Number.isFinite(degrees)||degrees<c.summary.motion.minDegrees-E||degrees>c.summary.motion.maxDegrees+E)throw Error('Pose outside accepted nominal sweep.');return Motion.pose(c.placements,c.kinematics,degrees);}
 return Object.freeze({generate,exportStudy,pose,policy,scope});
});
