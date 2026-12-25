/* v0.99 Original coordinated front and rear mechanism integration.
 * Independent existing joints are preserved and the Cartesian product of
 * three controls is bounded by longitudinal separation of swept envelopes.
 * An unsprung chassis study, not a loaded suspension or physical certificate. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports,api=factory(local?require('./connections'):root.TechnicConnections,local?require('./editor-model'):root.TechnicEditorModel,local?require('./car-steering-motion'):root.TechnicSteeringMotion,local?require('./car-suspension-motion'):root.TechnicSuspensionMotion,local?require('./car-steering-integration'):root.TechnicSteeringIntegration,local?require('./car-suspension-integration'):root.TechnicSuspensionIntegration);
 if(local)module.exports=api;else root.TechnicCombinedMotion=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(C,M,Front,Rear,Steering,Suspension){
 'use strict';
 const E=1e-7,R=Math.PI/180,same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),copy=x=>JSON.parse(JSON.stringify(x)),round=n=>Math.round(n*1000000)/1000000||0,
   policy=Object.freeze({minimumSteeringDegrees:8,minimumRearTravelStuds:.25,maximumParentPairs:2,maximumSteeringDegrees:25,maximumRearDegrees:20}),
   scope='Original same-chassis parallel front steering plus two independently moving unsprung rear wheel groups. Continuous nominal screening against fixed parts, exact neutral joints, disjoint swept front/rear longitudinal envelopes and disjoint rear lateral intervals cover the Cartesian product of three accepted controls. No fitted spring, damping, rack, steering wheel, drivetrain, load, physical clearance, build sequence or buildability certification.',
   cells=p=>p.rod?[{box:p.rod.box}]:p.cells,
   isFront=z=>z.id==='steering'||z.id.startsWith('front-suspension-'),isRear=z=>z.id.startsWith('rear-suspension-'),
   zonesOf=c=>c.pkg.zones.map(z=>({...z,box:copy(c.summary.reallocatedBays.find(q=>q.id===z.id)?.after??z.box)})),
   mate=(m,q)=>m.shaft===q.shaft&&m.host===q.host&&m.port===q.port&&m.type===q.type&&m.friction===q.friction,
   has=(v,m)=>v.mates.some(q=>mate(q,m)),
   mapBy=a=>new Map(a.map(p=>[p.id,p]));
 // Exact extrema of A cos(theta)+B sin(theta) over a bounded interval.
 // Use all AABB corners rather than a centre/radius guess.
 function trigRange(A,B,lo,hi){
   const l=lo*R,h=hi*R,base=Math.atan2(B,A),angles=[l,h];
   for(let k=-2;k<=2;k++){const t=base+k*Math.PI;if(t>l&&t<h)angles.push(t);}
   const values=angles.map(a=>A*Math.cos(a)+B*Math.sin(a));
   return [Math.min(...values),Math.max(...values)];
 }
 function boundsFor(raw,k,range,kind){
   let min=Infinity,max=-Infinity,minId=null,maxId=null;
   for(const r of raw){const g=k.groups[r.id];if(!g)continue;const pivot=k.pivots[g],sweep=kind==='front'?range:range.sides[g];
     for(const c of cells(C.place(r)))for(const x of [c.box.min[0],c.box.max[0]]){
       let values=[];
       if(g==='tie'){const [lo,hi]=trigRange(k.lever,0,sweep.minDegrees,sweep.maxDegrees);values=[x+lo-k.lever,x+hi-k.lever];}
       else {const j=kind==='front'?2:1,sign=kind==='front'?1:-1;
         for(const q of [c.box.min[j],c.box.max[j]]){const [lo,hi]=trigRange(x-pivot[0],sign*(q-pivot[j]),sweep.minDegrees,sweep.maxDegrees);values.push(pivot[0]+lo,pivot[0]+hi);}
       }
       if(Math.min(...values)<min){min=Math.min(...values);minId=r.id;}if(Math.max(...values)>max){max=Math.max(...values);maxId=r.id;}
     }
   }
   // Outward rounding means a small numerical gap cannot be manufactured.
   if(!Number.isFinite(min)||!Number.isFinite(max))throw Error('Missing moving group geometry.');
   return {minStuds:Math.floor(min*1e6)/1e6,maxStuds:Math.ceil(max*1e6)/1e6,minPart:minId,maxPart:maxId};
 }
 function separation(raw,kin,motion){
   const front=boundsFor(raw,kin.front,motion.front,'front'),rear=boundsFor(raw,kin.rear,motion.rear,'rear'),gap=Math.max(rear.minStuds-front.maxStuds,front.minStuds-rear.maxStuds);
   return {ok:gap>E,front,rear,gapStuds:round(gap),method:'continuous-longitudinal-swept-aabb-corner-extrema',physicalFitCertified:false};
 }
 function merge(source,f,r){
   const body=new Set((source.body?.modules||[]).flatMap(m=>m.added.map(p=>p.id))),base=mapBy(source.mountedPlacements),a=mapBy(f.placements.filter(p=>!body.has(p.id))),b=mapBy(r.placements.filter(p=>!body.has(p.id))),out=[];
   for(const id of new Set([...base.keys(),...a.keys(),...b.keys()])){
     const s=base.get(id),x=a.get(id),y=b.get(id),dx=!same(s,x),dy=!same(s,y);
     if(dx&&dy&&!same(x,y))return {ok:false,reason:'Conflicting replacements for '+id};
     const p=dx?x:dy?y:s;if(p)out.push(p);
   }
   return {ok:true,placements:M.validate(out),front:a,rear:b};
 }
 function check(raw,kin,zones,required=null){
   const group=id=>kin.front.groups[id]?'front:'+kin.front.groups[id]:kin.rear.groups[id]?'rear:'+kin.rear.groups[id]:'fixed',joints=[...kin.front.joints,...kin.rear.joints],v=C.validateAssembly(raw);
   if(!v.ok||v.components.length!==1)return {ok:false,reason:v.issues[0]?.message??'Combined neutral assembly disconnected'};
   const fixed=C.validateAssembly(raw.filter(p=>group(p.id)==='fixed'));
   if(!fixed.ok||fixed.components.length!==1)return {ok:false,reason:'Combined stationary structure disconnected'};
   if(joints.some(j=>!has(v,j))||v.mates.some(m=>group(m.shaft)!==group(m.host)&&!joints.some(j=>mate(j,m)))||required?.some(m=>!has(v,m)))return {ok:false,reason:'Combined exact contact or independent moving dependency missing'};
   const front=Front.sweep(raw,kin.front,zones.filter(z=>z.status==='reserved'&&!isFront(z)),policy.maximumSteeringDegrees),rear=Rear.sweep(raw,kin.rear,zones.filter(z=>z.status==='reserved'&&!isRear(z)),policy.maximumRearDegrees);
   if(!front.neutral||front.minDegrees>-policy.minimumSteeringDegrees||front.maxDegrees<policy.minimumSteeringDegrees||!rear.ok||Object.values(rear.sides).some(s=>s.bumpStuds<policy.minimumRearTravelStuds||s.droopStuds>-policy.minimumRearTravelStuds))return {ok:false,reason:'Combined mechanism has insufficient neutral or continuous motion'};
   const motion={front,rear},split=separation(raw,kin,motion);
   if(!split.ok)return {ok:false,reason:'Front and rear swept longitudinal envelopes cannot be separated',separation:split};
   return {ok:true,validation:v,motion,separation:split};
 }
 function build(source,f,r){
   const kin={front:copy(f.kinematics),rear:copy(r.kinematics)},merged=merge(source,f,r);
   if(!merged.ok)return merged;
   if(Object.keys(kin.front.groups).some(id=>kin.rear.groups[id]))return {ok:false,reason:'A part is assigned to both independent mechanisms'};
   const raw=merged.placements,at=mapBy(raw),required=[];
   // Preserve every exact neutral mate whose two parent placements survive
   // unchanged. Explicit joints must all survive regardless of replacement.
   for(const [parent,parts] of [[f,merged.front],[r,merged.rear]]){
     const audit=C.validateAssembly(parent.placements);
     if(!audit.ok)return {ok:false,reason:'Parent neutral audit failed'};
     for(const m of audit.mates)if(parts.has(m.host)&&parts.has(m.shaft)&&same(at.get(m.host),parts.get(m.host))&&same(at.get(m.shaft),parts.get(m.shaft))&&!required.some(q=>mate(q,m)))required.push(m);
   }
   const zones=zonesOf(source),base=check(raw,kin,zones,required);if(!base.ok)return base;
   const retained=[],withheld=[];let placements=raw,v=base;
   // Body modules can be retained if their specific pinned dependencies and
   // both continuous sweeps remain unchanged from the combined bare chassis.
   for(const module of source.body?.modules||[]){
     if(module.added.some(p=>at.has(p.id))||module.expected.some(e=>kin.front.groups[e.host]||kin.rear.groups[e.host])){withheld.push({id:module.id,reason:'Moving or duplicate attachment host'});continue;}
     const trial=[...placements,...module.added],contacts=module.expected.flatMap(e=>[{shaft:e.pin,host:e.host,port:e.hostPort,type:'pin-joint',friction:true},{shaft:e.pin,host:e.component,port:e.componentPort,type:'pin-joint',friction:true}]),next=check(trial,kin,zones,[...v.validation.mates,...contacts]);
     if(!next.ok||next.motion.front.minDegrees>base.motion.front.minDegrees+E||next.motion.front.maxDegrees<base.motion.front.maxDegrees-E||Object.keys(base.motion.rear.sides).some(g=>next.motion.rear.sides[g].minDegrees>base.motion.rear.sides[g].minDegrees+E||next.motion.rear.sides[g].maxDegrees<base.motion.rear.sides[g].maxDegrees-E)){
       withheld.push({id:module.id,reason:next.reason??'Reduces combined sweep'});continue;
     }
     placements=M.validate(trial);v=next;retained.push(module.id);
   }
   const occupied=placements.map(C.place),remainingZones=zones.map(z=>{
     const actual=occupied.filter(p=>cells(p).some(cell=>C.cellOverlap(cell,{box:z.box}))).map(p=>p.id);
     return {...z,status:isFront(z)?'reserved-for-steering-motion':isRear(z)?'reserved-for-rear-motion':actual.length?'occupied-by-retained-structure':z.status,actualPartIds:actual};
   });
   return {...v,ok:true,placements,kinematics:kin,retained,withheld,remainingZones,requiredMates:required.length};
 }
 const quality=c=>Math.min(-c.motion.front.minDegrees,c.motion.front.maxDegrees);
 function generate(mechanical,steering,reinforced,suspension){
   const candidates=[];
   for(const s of mechanical.candidates){const packageId=s.summary.packageId,id='combined-'+packageId,label=(s.pkg.enginePosition==='front'?'Front':'Rear')+' engine bay · coordinated motion',failures={},fathers=[...reinforced?.candidates||[],...steering?.candidates||[]].filter(c=>c.summary.packageId===packageId&&c.placements.length),rear=suspension?.candidates.find(c=>c.summary.packageId===packageId&&c.placements.length);let best=null,config=null,attempts=0;
     if(rear)for(const front of fathers.slice(0,policy.maximumParentPairs)){attempts++;let r;try{r=build(s,front,rear);}catch(e){r={ok:false,reason:e.message};}
       if(!r.ok){failures[r.reason]=(failures[r.reason]||0)+1;continue;}
       const dual=front.id.startsWith('reinforced-');
       if(!best||quality(r)>quality(best)+E||quality(r)===quality(best)&&((dual&&!config.dual)||dual===config.dual&&r.retained.length>best.retained.length)){best=r;config={frontId:front.id,rearId:rear.id,dual};}
     }
     if(best){const summary={id,label,packageId,sourceCandidateId:s.id,status:'nominal-coordinated-motion-study',config,attempts,failures,parts:best.placements.length,installedWheels:4,motion:best.motion,separation:best.separation,retainedBodyModules:best.retained.length,withheldBodyModules:best.withheld,remainingZones:best.remainingZones,requiredMates:best.requiredMates,physicalFitCertified:false};candidates.push({id,label,config,placements:best.placements,kinematics:best.kinematics,summary});}
     else candidates.push({id,label,placements:[],summary:{id,label,packageId,status:'withheld',attempts,failures,reason:!rear?'No accepted rear arm parent.':!fathers.length?'No accepted front steering parent.':'No combined assembly passed the exact neutral and independent continuous motion audit.',physicalFitCertified:false}});
   }
   const preferred=candidates.filter(c=>c.placements.length).sort((a,b)=>quality(b.summary)-quality(a.summary)||b.summary.retainedBodyModules-a.summary.retainedBodyModules||a.id.localeCompare(b.id))[0];
   return {mechanical,steering,reinforced,suspension,candidates,summary:{schema:'technic-combined-motion-integration-v1',status:preferred?'nominal-combined-motion-candidates':'withheld',preferredId:preferred?.id??null,candidates:candidates.map(c=>c.summary),policy,scope,physicalFitCertified:false,completedVehicle:false}};
 }
 function exportStudy(study,id){
   const c=study.candidates.find(x=>x.id===id),s=study.mechanical.candidates.find(s=>s.id===c?.summary.sourceCandidateId),fs=c?.config?.dual?study.reinforced:study.steering,f=fs?.candidates.find(q=>q.id===c?.config?.frontId),r=study.suspension?.candidates.find(q=>q.id===c?.config?.rearId);
   if(!c?.placements.length||!s||!f||!r||f.summary.packageId!==s.summary.packageId||r.summary.packageId!==s.summary.packageId)throw Error('Choose a generated coordinated motion candidate.');
   const front=c.config.dual?Steering.exportReinforced(fs,f.id):Steering.exportStudy(fs,f.id),rear=Suspension.exportStudy(study.suspension,r.id),fresh=build(s,f,r);
   if(!fresh.ok||!same(c.config,c.summary.config)||!same(c.placements,fresh.placements)||!same(c.kinematics,fresh.kinematics)||!same(c.summary.motion,fresh.motion)||!same(c.summary.separation,fresh.separation)||!same(c.summary.remainingZones,fresh.remainingZones)||c.summary.parts!==fresh.placements.length||c.summary.retainedBodyModules!==fresh.retained.length||!same(c.summary.withheldBodyModules,fresh.withheld)||c.summary.requiredMates!==fresh.requiredMates)throw Error('Coordinated layout or motion evidence changed.');
   const mounts=[...front.mounts.filter(m=>m.role==='front'),...rear.mounts.filter(m=>m.role==='rear')];
   return {schema:'technic-coordinated-motion-study-v1',candidateId:id,sourceCandidateId:s.id,parentIds:{front:f.id,rear:r.id},placements:fresh.placements,bom:M.bom(fresh.placements),validation:fresh.validation,kinematics:fresh.kinematics,mounts,motion:fresh.motion,separation:fresh.separation,remainingZones:fresh.remainingZones,retainedBodyModules:fresh.retained,withheldBodyModules:fresh.withheld,frontKingpinSupports:front.kingpinSupports??[],rearHinges:rear.hinges,rearTowers:rear.towers,review:copy(c.summary),scope,physicalFitCertified:false,completedVehicle:false,buildabilityPromoted:false};
 }
 // Rebuild the exact independent parents once; every subsequent body
 // extension must preserve the neutral base, contacts and original full sweeps.
 function bodyVerifier(study,id){
   const original=exportStudy(study,id),source=study.mechanical.candidates.find(s=>s.id===original.sourceCandidateId),zones=zonesOf(source),kin=original.kinematics;
   const required=original.validation.mates,base=copy(original.placements),motion=original.motion;
   return {original,verify(raw){
     if(!Array.isArray(raw)||!same(raw.slice(0,base.length),base))return {ok:false,reason:'Original coordinated chassis changed'};
     const r=check(raw,kin,zones,required);
     if(!r.ok)return r;
     if(r.motion.front.minDegrees>motion.front.minDegrees+E||r.motion.front.maxDegrees<motion.front.maxDegrees-E||Object.keys(motion.rear.sides).some(g=>r.motion.rear.sides[g].minDegrees>motion.rear.sides[g].minDegrees+E||r.motion.rear.sides[g].maxDegrees<motion.rear.sides[g].maxDegrees-E||r.motion.rear.sides[g].bumpStuds+E<motion.rear.sides[g].bumpStuds||r.motion.rear.sides[g].droopStuds-E>motion.rear.sides[g].droopStuds))return {ok:false,reason:'Body extension reduces accepted continuous motion'};
     return r;
   }};
 }
 function pose(c,angles){
   if(!c.placements.length||!angles||Object.keys(angles).some(k=>!['front','left','right'].includes(k)))throw Error('Invalid coordinated pose');
   const front=angles.front??0,rear={left:angles.left??0,right:angles.right??0},m=c.summary.motion;
   if(!Number.isFinite(front)||front<m.front.minDegrees-E||front>m.front.maxDegrees+E||Object.entries(rear).some(([g,a])=>!Number.isFinite(a)||a<m.rear.sides[g].minDegrees-E||a>m.rear.sides[g].maxDegrees+E))throw Error('Pose outside accepted coordinated range');
   return Rear.pose(Front.pose(c.placements,c.kinematics.front,front),c.kinematics.rear,rear);
 }
 return Object.freeze({generate,exportStudy,bodyVerifier,pose,separation,trigRange,merge,policy,scope});
});
