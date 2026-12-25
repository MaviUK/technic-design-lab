/* v1.01 same-chassis steering and two original compressing shock mechanisms.
 * Conservative continuous occupied envelopes reserve only a screened shaft
 * corridor; no installed drivetrain or physical fit claim. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports,api=factory(local?require('./connections'):root.TechnicConnections,local?require('./editor-model'):root.TechnicEditorModel,local?require('./car-steering-motion'):root.TechnicSteeringMotion,local?require('./car-suspension-motion'):root.TechnicSuspensionMotion,local?require('./car-combined-motion'):root.TechnicCombinedMotion,local?require('./car-shock-integration'):root.TechnicShockIntegration,local?require('./car-sprung-chassis'):root.TechnicSprungChassis,local?require('./car-steering-integration'):root.TechnicSteeringIntegration,local?require('./car-shock-source'):root.TechnicShockSource,local?require('./car-shock-source-profiles'):root.TechnicShockSourceProfiles);
 if(local)module.exports=api;else root.TechnicSprungSteering=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(C,M,Front,Rear,Combined,Shocks,Sprung,Steering,ShockSource,ShockProfiles){
 'use strict';
 const E=1e-7,copy=x=>JSON.parse(JSON.stringify(x)),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),
   round=n=>Math.round(n*1e6)/1e6||0,down=n=>Math.floor(n*1e6)/1e6,up=n=>Math.ceil(n*1e6)/1e6,
   policy=Object.freeze({minimumSteeringDegrees:8,minimumRearTravelStuds:.25,maximumParentPairs:2,corridorCrossSectionsStuds:[1,.75,.5],corridorMarginStuds:.125,corridorGridStuds:.25}),
   scope='Original same-stationary-chassis front steering and two independently compressing rear shock assemblies. Neutral exact mates, continuous mechanism sweeps, swept longitudinal/lateral separation and a conservatively screened full-length rear-drive bay cross-section. Nominal tangency can occur. No installed drive shaft, differential, gears, load, measured tolerances, assembly sequence, complete body or physical certification.',
   cells=p=>p.rod?[{box:p.rod.box}]:p.cells,has=(v,m)=>v.mates.some(q=>mate(q,m)),
   mate=(a,b)=>a.shaft===b.shaft&&a.host===b.host&&a.port===b.port&&a.type===b.type&&a.friction===b.friction,
   frontZone=z=>z.id==='steering'||z.id.startsWith('front-suspension-'),rearZone=z=>z.id.startsWith('rear-suspension-'),
   zonesOf=s=>s.pkg.zones.map(z=>({...z,box:copy(s.summary.reallocatedBays.find(q=>q.id===z.id)?.after??z.box),status:z.id==='rear-drive'?'reserved-for-spring-topology':z.status})),
   extrema=(A,B,lo,hi)=>Combined.trigRange(A,B,lo,hi),
   rounded=b=>({min:b.min.map(down),max:b.max.map(up)});
 // All corners enclose the actual occupied geometry continuously, including
 // rods, wheel radial envelopes and the front tie's nonlinear translation.
 function sweptCell(box,k,g,r,kind){
   if(!g)return rounded(box);
   const {min,max}=box,lo=r.minDegrees,hi=r.maxDegrees;
   if(kind==='front'&&g==='tie'){
     const dx=extrema(k.lever,0,lo,hi),dz=extrema(0,-k.lever,lo,hi);
     return rounded({min:[min[0]+dx[0]-k.lever,min[1],min[2]+dz[0]],max:[max[0]+dx[1]-k.lever,max[1],max[2]+dz[1]]});
   }
   const j=kind==='front'?2:1,p=k.pivots[g],a=[],b=[];
   for(const x of [min[0],max[0]])for(const q of [min[j],max[j]]){
     const X=x-p[0],Y=q-p[j],sign=kind==='front'?1:-1;
     a.push(...extrema(X,sign*Y,lo,hi));b.push(...extrema(Y,-sign*X,lo,hi));
   }
   const out={min:min.slice(),max:max.slice()};out.min[0]=p[0]+Math.min(...a);out.max[0]=p[0]+Math.max(...a);out.min[j]=p[j]+Math.min(...b);out.max[j]=p[j]+Math.max(...b);
   return rounded(out);
 }
 function shockBox(pair,k,side,r,radius=.5){
   const a=pair.lower.centre,b=pair.upper.centre,p=k.pivots[side],dx=a[0]-p[0],dy=a[1]-p[1],xs=extrema(dx,-dy,r.minDegrees,r.maxDegrees).map(x=>x+p[0]),ys=extrema(dy,dx,r.minDegrees,r.maxDegrees).map(y=>y+p[1]);
   return rounded({min:[Math.min(b[0],...xs)-radius,Math.min(b[1],...ys)-radius,a[2]-.5],max:[Math.max(b[0],...xs)+radius,Math.max(b[1],...ys)+radius,a[2]+.5]});
 }
 function envelopes(raw,kin,pairs,motion,sourceAware=false){
   const out=[];
   for(const p of raw){
     const i=pairs.findIndex(q=>q.id===p.id),f=kin.front.groups[p.id],r=kin.rear.groups[p.id];
     if(i>=0){const side=i===0?'left':'right';out.push({id:p.id,group:'rear',box:shockBox(pairs[i],kin.rear,side,motion.rear.sides[side],sourceAware?ShockProfiles[p.part].rigidRadiusStuds:.5)});continue;}
     for(const c of cells(C.place(p)))out.push({id:p.id,group:f?'front':r?'rear':'fixed',box:f?sweptCell(c.box,kin.front,f,motion.front,'front'):r?sweptCell(c.box,kin.rear,r,motion.rear.sides[r],'rear'):rounded(c.box)});
   }
   return out;
 }
 function separation(bounds){
   const span=g=>{const shapes=bounds.filter(b=>b.group===g);if(!shapes.length)throw Error('Missing swept mechanism geometry');return {minStuds:Math.min(...shapes.map(b=>b.box.min[0])),maxStuds:Math.max(...shapes.map(b=>b.box.max[0]))};},front=span('front'),rear=span('rear'),gap=Math.max(rear.minStuds-front.maxStuds,front.minStuds-rear.maxStuds);
   return {ok:gap>E,gapStuds:round(gap),front,rear,includesShockCapsules:true,physicalFitCertified:false};
 }
 // A full bay-length empty rectangular prism, not a sampled centreline.
 // The shaft-sized cross-section is surrounded by a positive nominal
 // margin in Y/Z and at both ends in X, relative to every swept envelope.
 function corridor(zones,bounds){
   const z=zones.find(z=>z.id==='rear-drive'),base={installed:false,physicalFitCertified:false,method:'continuous-outward-rounded-swept-boxes',tested:0};
   if(!z)return {...base,status:'unavailable',reason:'No rear-drive zone'};
   const {min,max}=z.box,m=policy.corridorMarginStuds,step=policy.corridorGridStuds,blockers=new Set();
   const obstacles=bounds.filter(b=>b.box.max[0]>min[0]-m&&b.box.min[0]<max[0]+m);
   for(const size of policy.corridorCrossSectionsStuds){
     const h=size/2,cs=[];
     for(let y=Math.ceil((min[1]+h+m)/step)*step;y<=max[1]-h-m+E;y+=step)
       for(let z=Math.ceil((min[2]+h+m)/step)*step;z<=max[2]-h-m+E;z+=step)cs.push([y,z]);
     cs.sort((a,b)=>Math.hypot(a[0]-(min[1]+max[1])/2,a[1]-(min[2]+max[2])/2)-Math.hypot(b[0]-(min[1]+max[1])/2,b[1]-(min[2]+max[2])/2)||a[0]-b[0]||a[1]-b[1]);
     for(const [y,z] of cs){
       base.tested++;const box={min:[min[0],y-h,z-h],max:[max[0],y+h,z+h]},padded={min:box.min.map(n=>n-m),max:box.max.map(n=>n+m)};
       const hits=obstacles.filter(b=>[0,1,2].every(i=>Math.min(b.box.max[i],padded.max[i])-Math.max(b.box.min[i],padded.min[i])>0));
       if(!hits.length)return {...base,status:'nominal-empty-shaft-corridor',box,protectedBox:padded,crossSectionStuds:size,lengthStuds:round(max[0]-min[0]),marginStuds:m,fullRearDriveBayLength:true,driveConnectionVerified:false};
       hits.forEach(b=>blockers.add(b.id));
     }
   }
   return {...base,status:'withheld',reason:'No bounded full-length shaft corridor passed positive nominal margin',blockingPartIds:[...blockers].sort()};
 }
 function build(s,f,r,{sourceAware=false}={}){
   if(!r.summary.originalChassisRetained||r.summary.armConfig.frameOffset!==0||!same(r.summary.chassisConfig,s.config))return {ok:false,reason:'Sprung parent uses a different stationary chassis'};
   const merged=Combined.merge(s,f,r);if(!merged.ok)return merged;
   const raw=merged.placements,kin={front:copy(f.kinematics),rear:copy(r.kinematics)},pairs=copy(r.pairs),shockIds=new Set(pairs.map(q=>q.id)),group=id=>kin.front.groups[id]?'front:'+kin.front.groups[id]:kin.rear.groups[id]?'rear:'+kin.rear.groups[id]:shockIds.has(id)?'shock:'+id:'fixed',joints=[...kin.front.joints,...kin.rear.joints,...pairs.flatMap(p=>p.expected)];
   if(pairs.length!==2||shockIds.size!==2||Math.abs(pairs[0].lower.centre[2]-pairs[1].lower.centre[2])<1-E||Object.keys(kin.front.groups).some(id=>kin.rear.groups[id]||shockIds.has(id))||Object.keys(kin.rear.groups).some(id=>shockIds.has(id)))return {ok:false,reason:'Independent group assignment or shock lateral envelope conflict'};
   const v=C.validateAssembly(raw),fixed=C.validateAssembly(raw.filter(p=>group(p.id)==='fixed'));
   if(!v.ok||v.components.length!==1||!fixed.ok||fixed.components.length!==1)return {ok:false,reason:v.issues[0]?.message??'Neutral or stationary assembly disconnected'};
   const at=new Map(raw.map(p=>[p.id,p])),required=[];
   for(const [parent,parts] of [[f,merged.front],[r,merged.rear]]){
     const audit=C.validateAssembly(parent.placements);if(!audit.ok)return {ok:false,reason:'Parent neutral audit failed'};
     for(const m of audit.mates)if(parts.has(m.host)&&parts.has(m.shaft)&&same(at.get(m.host),parts.get(m.host))&&same(at.get(m.shaft),parts.get(m.shaft))&&!required.some(q=>mate(q,m)))required.push(m);
   }
   if([...joints,...required].some(m=>!has(v,m))||v.mates.some(m=>group(m.shaft)!==group(m.host)&&!joints.some(j=>mate(j,m)))||pairs.some(p=>[p.lowerStack.shaft,p.upperStack.shaft].some(id=>v.mates.filter(m=>m.shaft===id).length!==p.expected.filter(m=>m.shaft===id).length)))return {ok:false,reason:'Combined exact mate, retained shaft or independent dependency missing'};
   const checked=auditMotion(raw,kin,pairs,zonesOf(s),{front:f.summary.motion,rear:r.summary.motion},sourceAware);
   if(!checked.ok)return checked;
   // Keep the historical output field order and exact evidence.
   return {ok:true,placements:raw,kinematics:kin,pairs,motion:checked.motion,response:checked.response,sourceShockDiagnostic:checked.sourceShockDiagnostic,separation:checked.separation,driveCorridor:checked.driveCorridor,validation:v,requiredMates:required.length,remainingZones:checked.remainingZones};
 }
 // Same continuous re-audit for a stationary body extension. No weaker
 // pose sampling or nominal-only shock gate is substituted.
 function auditMotion(raw,kin,pairs,zones,limits,sourceAware){
   const shockIds=new Set(pairs.map(q=>q.id)),without=raw.filter(p=>!shockIds.has(p.id)),front=Front.sweep(without,kin.front,zones.filter(z=>z.status==='reserved'&&!frontZone(z)),25),rear=Rear.sweep(without,kin.rear,zones.filter(z=>z.status==='reserved'&&!rearZone(z)),20);
   front.minDegrees=Math.max(front.minDegrees,limits.front.minDegrees);front.maxDegrees=Math.min(front.maxDegrees,limits.front.maxDegrees);
   if(!front.neutral||front.minDegrees>-policy.minimumSteeringDegrees||front.maxDegrees<policy.minimumSteeringDegrees||!rear.ok)return {ok:false,reason:rear.reason??'Insufficient combined steering or rear motion'};
   const sides={},response={};
   for(const [i,side] of ['left','right'].entries()){
     const old=limits.rear.sides[side],range=rear.sides[side],q=Shocks.screen(without,kin.rear,side,pairs[i],zones.filter(z=>z.status==='reserved'&&!rearZone(z)),Math.max(old.minDegrees,range.minDegrees),Math.min(old.maxDegrees,range.maxDegrees),sourceAware?ShockSource.clearanceOptions(ShockProfiles[pairs[i].shock.part]):{analyticPlane:true});
     const res=q.ok?Shocks.response(pairs[i],kin.rear,side,q):{ok:false};if(!q.ok||!res.ok)return {ok:false,reason:q.reason??'Insufficient combined spring response'};sides[side]=q;response[side]=res;
   }
   const motion={front,rear:{sides,physicalFitCertified:false}},bounds=envelopes(raw,kin,pairs,motion,sourceAware),split=separation(bounds);
   if(!split.ok)return {ok:false,reason:'Front and sprung rear swept longitudinal envelopes cannot be separated',separation:split};
   const driveCorridor=corridor(zones,bounds),sourceShockDiagnostic={};
   // Re-run the nominal shock sweep with a source-derived enclosing radius.
   // A failed enlarged sweep does not invalidate or silently promote the
   // earlier nominal study. The compressed coil is still not source-verified.
   for(const [i,side] of ['left','right'].entries()){
     const pair=pairs[i],p=ShockProfiles[pair.shock.part],range=sides[side];
     const sweep=Shocks.screen(without,kin.rear,side,pair,zones.filter(z=>z.status==='reserved'&&!rearZone(z)),range.minDegrees,range.maxDegrees,sourceAware?ShockSource.clearanceOptions(p):{analyticPlane:true,radialEnvelopeStuds:p.rigidRadiusStuds,halfWidthStuds:p.rigidHalfWidthStuds});
     sourceShockDiagnostic[side]=ShockSource.audit(p,range,sweep,pair.shock.shockSpanStuds);
   }
   return {ok:true,motion,response,sourceShockDiagnostic,separation:split,driveCorridor,remainingZones:zones.map(z=>({...z,status:frontZone(z)?'reserved-for-steering-motion':rearZone(z)?'reserved-for-rear-motion':z.status}))};
 }
 // Independent source-checked alternative, never the original full-travel
 // study's replacement and never an implicit downstream drivetrain parent.
 function sourceAlternative(mechanical,s,f,r,base,config,label){
   if(Object.values(base.sourceShockDiagnostic).every(q=>q.rangeRetained))return {report:{status:'original-rigid-source-range-retained',physicalFitCertified:false}};
   const repair=Sprung.sourceRepair(mechanical,s,r,base.motion.rear.sides);
   if(!repair.ok)return {report:repair.summary};
   const b=build(s,f,repair.parent,{sourceAware:true});
   if(!b.ok)return {report:{...repair.summary,status:'withheld',reason:b.reason}};
   if(b.motion.front.minDegrees>base.motion.front.minDegrees+E||b.motion.front.maxDegrees<base.motion.front.maxDegrees-E||!Object.values(b.sourceShockDiagnostic).every(q=>q.rangeRetained)||!same(b.kinematics.rear.pivots,base.kinematics.rear.pivots)||!same(b.kinematics.rear.wheelCentres,base.kinematics.rear.wheelCentres))return {report:{...repair.summary,status:'withheld',reason:'Final combined source or unchanged front-motion check failed'}};
   const full=['left','right'].every(side=>Shocks.retains(b.motion.rear.sides[side],base.motion.rear.sides[side])),sourceRepair={...repair.summary,status:full?'full-rigid-source-range-retained':'rigid-source-travel-tradeoff',fullRangeRetained:full,combinedRange:b.motion.rear.sides},packageId=s.summary.packageId,id='sprung-steering-source-'+packageId,label2=label+' · source clearance '+(full?'alternative':'trade-off'),cfg={...config,sourceReplanned:true},summary={id,label:label2,packageId,sourceCandidateId:s.id,status:full?'nominal-rigid-source-sprung-alternative':'nominal-rigid-source-travel-tradeoff',config:cfg,attempts:1,failures:{},parts:b.placements.length,installedWheels:4,installedShocks:2,motion:b.motion,response:b.response,sourceShockDiagnostic:b.sourceShockDiagnostic,sourceRepair,separation:b.separation,driveCorridor:b.driveCorridor,remainingZones:b.remainingZones,requiredMates:b.requiredMates,retainedBodyModules:0,physicalFitCertified:false};
   return {report:sourceRepair,candidate:{id,label:label2,config:cfg,placements:b.placements,kinematics:b.kinematics,pairs:b.pairs,summary},build:b};
 }
 const quality=c=>Math.min(-c.motion.front.minDegrees,c.motion.front.maxDegrees);
 function generate(mechanical,steering,reinforced,sprung){
   const candidates=[],sourceAlternatives=[];
   for(const s of mechanical.candidates){
     const packageId=s.summary.packageId,id='sprung-steering-'+packageId,label=(s.pkg.enginePosition==='front'?'Front':'Rear')+' engine bay · steering and springs',r=sprung?.candidates.find(c=>c.summary.packageId===packageId&&c.placements.length),parents=[...reinforced?.candidates||[],...steering?.candidates||[]].filter(c=>c.summary.packageId===packageId&&c.placements.length);let best=null,config=null,attempts=0;const failures={};
     if(r)for(const f of parents.slice(0,policy.maximumParentPairs)){attempts++;let q;try{q=build(s,f,r);}catch(e){q={ok:false,reason:e.message};}if(!q.ok){failures[q.reason]=(failures[q.reason]||0)+1;continue;}const dual=f.id.startsWith('reinforced-');if(!best||quality(q)>quality(best)+E||quality(q)===quality(best)&&dual&&!config.dual){best=q;config={frontId:f.id,sprungId:r.id,dual};}}
     if(best){const summary={id,label,packageId,sourceCandidateId:s.id,status:'nominal-sprung-steering-study',config,attempts,failures,parts:best.placements.length,installedWheels:4,installedShocks:2,motion:best.motion,response:best.response,sourceShockDiagnostic:best.sourceShockDiagnostic,separation:best.separation,driveCorridor:best.driveCorridor,remainingZones:best.remainingZones,requiredMates:best.requiredMates,retainedBodyModules:0,physicalFitCertified:false};candidates.push({id,label,config,placements:best.placements,kinematics:best.kinematics,pairs:best.pairs,summary});
       try{const f=parents.find(q=>q.id===config.frontId),a=sourceAlternative(mechanical,s,f,r,best,config,label);summary.sourceRepair=a.report;if(a.candidate)sourceAlternatives.push(a.candidate);}catch(e){summary.sourceRepair={status:'withheld',reason:e.message,physicalFitCertified:false};}
     }
     else candidates.push({id,label,placements:[],summary:{id,label,packageId,status:'withheld',attempts,failures,parts:0,installedShocks:0,reason:!r?'No accepted spring-aware chassis parent.':!parents.length?'No accepted steering parent.':'No same-chassis assembly passed the exact joint and continuous independent motion audit.',physicalFitCertified:false}});
   }
   return {mechanical,steering,reinforced,sprung,candidates,sourceAlternatives,summary:{schema:'technic-sprung-steering-integration-v1',status:candidates.some(c=>c.placements.length)?'nominal-sprung-steering-candidates':'withheld',candidates:candidates.map(c=>c.summary),sourceAlternatives:sourceAlternatives.map(c=>c.summary),policy,scope,physicalFitCertified:false,completedVehicle:false}};
 }
 function exportStudy(study,id){
   const c=[...study.candidates,...study.sourceAlternatives??[]].find(q=>q.id===id),s=study.mechanical.candidates.find(q=>q.id===c?.summary.sourceCandidateId),fs=c?.config?.dual?study.reinforced:study.steering,f=fs?.candidates.find(q=>q.id===c?.config?.frontId),r=study.sprung?.candidates.find(q=>q.id===c?.config?.sprungId);
   if(!c?.placements.length||!s||!f||!r||f.summary.packageId!==s.summary.packageId||r.summary.packageId!==s.summary.packageId)throw Error('Choose a generated sprung steering candidate.');
   const front=c.config.dual?Steering.exportReinforced(fs,f.id):Steering.exportStudy(fs,f.id),rear=Sprung.exportStudy(study.sprung,r.id),base=build(s,f,r);
   let b=base;
   if(c.config.sourceReplanned){
     if(!base.ok)throw Error('Original source parent no longer passes');
     const original=study.candidates.find(q=>q.summary.packageId===s.summary.packageId&&q.config?.frontId===f.id);
     if(!original)throw Error('Missing original spring parent');
     const replay=sourceAlternative(study.mechanical,s,f,r,base,original.config,original.label);
     if(!replay.candidate||!same(c.summary.sourceRepair,replay.candidate.summary.sourceRepair)||!same(c.config,replay.candidate.config))throw Error('Source repair evidence changed');
     b=replay.build;
   }
   if(!b.ok||!same(c.config,c.summary.config)||['placements','kinematics','pairs'].some(k=>!same(c[k],b[k]))||['motion','response','sourceShockDiagnostic','separation','driveCorridor','remainingZones','requiredMates'].some(k=>!same(c.summary[k],b[k]))||c.summary.parts!==b.placements.length||c.summary.installedShocks!==2||c.summary.installedWheels!==4||c.summary.retainedBodyModules!==0)throw Error('Sprung steering layout or evidence changed.');
   return {schema:'technic-sprung-steering-study-v1',candidateId:id,sourceCandidateId:s.id,parentIds:c.config,placements:b.placements,bom:M.bom(b.placements),validation:b.validation,kinematics:b.kinematics,motion:b.motion,response:b.response,sourceShockDiagnostic:b.sourceShockDiagnostic,sourceRepair:c.config.sourceReplanned?copy(c.summary.sourceRepair):null,separation:b.separation,driveCorridor:b.driveCorridor,remainingZones:b.remainingZones,mounts:[...front.mounts.filter(m=>m.role==='front'),...rear.wheelMounts.filter(m=>m.role==='rear')],shockMounts:b.pairs,frontKingpinSupports:front.kingpinSupports??[],rockers:rear.rockers,review:copy(c.summary),scope,physicalFitCertified:false,completedVehicle:false,buildabilityPromoted:false};
 }
 function extensionVerifier(study,id){
   const candidate=[...study.candidates,...study.sourceAlternatives??[]].find(q=>q.id===id),source=study.mechanical.candidates.find(q=>q.id===candidate?.summary.sourceCandidateId);
   if(!candidate?.placements.length||!source||!candidate.summary.sourceShockDiagnostic||Object.keys(candidate.summary.sourceShockDiagnostic).length!==2||!Object.values(candidate.summary.sourceShockDiagnostic).every(q=>q.rangeRetained)||candidate.summary.physicalFitCertified!==false)throw Error('A fully range-retained rigid-source sprung parent is required.');
   const base=copy(candidate.placements),kin=copy(candidate.kinematics),pairs=copy(candidate.pairs),limits=copy(candidate.summary.motion),zones=zonesOf(source),validation=C.validateAssembly(base),moving=new Set([...Object.keys(kin.front.groups),...Object.keys(kin.rear.groups),...pairs.map(p=>p.id)]),required=validation.mates;
   if(!validation.ok||validation.components.length!==1||pairs.length!==2||pairs.some(p=>!same(p.shock,base.find(q=>q.id===p.id)))||[...kin.front.joints,...kin.rear.joints,...pairs.flatMap(p=>p.expected)].some(m=>!has(validation,m)))throw Error('Invalid exact sprung assembly or motion graph.');
   const preserves=r=>r.ok&&r.motion.front.minDegrees<=limits.front.minDegrees+E&&r.motion.front.maxDegrees>=limits.front.maxDegrees-E&&['left','right'].every(g=>Shocks.retains(r.motion.rear.sides[g],limits.rear.sides[g])&&r.motion.rear.sides[g].bumpStuds>=limits.rear.sides[g].bumpStuds-E&&r.motion.rear.sides[g].droopStuds<=limits.rear.sides[g].droopStuds+E&&r.sourceShockDiagnostic[g].rangeRetained);
   for(const [i,g] of ['left','right'].entries()){const e=candidate.summary.sourceShockDiagnostic[g],r=limits.rear.sides[g],p=pairs[i];if(!e||e.sourcePart!==p.shock.part||!same(e.nominalRange,{minDegrees:r.minDegrees,maxDegrees:r.maxDegrees})||e.neutral.eyeSpanStuds!==p.shock.shockSpanStuds||!Shocks.retains(e.sourceSweep,r))throw Error('Original rigid-source diagnostic does not match its motion interval.');}
   const baseline=auditMotion(base,kin,pairs,zones,limits,true);
   if(!preserves(baseline))throw Error('Exact original source-range replay did not retain both full swept ranges.');
   return {baseline,validation,source,candidate,base,moving,verify(raw){
     if(!Array.isArray(raw)||!same(raw.slice(0,base.length),base))return {ok:false,reason:'Original sprung chassis changed'};
     const v=C.validateAssembly(raw),fixed=C.validateAssembly(raw.filter(p=>!moving.has(p.id))),mateKeys=new Set(required.map(q=>JSON.stringify(q)));
     if(!v.ok||v.components.length!==1||!fixed.ok||fixed.components.length!==1||required.some(m=>!has(v,m))||v.mates.some(q=>(moving.has(q.host)||moving.has(q.shaft))&&!mateKeys.has(JSON.stringify(q))))return {ok:false,reason:'Original sprung mates, stationary structure or independent moving dependencies changed'};
     const r=auditMotion(raw,kin,pairs,zones,limits,true);
     if(!preserves(r))return {ok:false,reason:r.reason??'Full original steering, rear travel or rigid-source shock clearance regressed'};
     return {...r,validation:v};
   }};
 }
 function pose(c,angles){
   if(!c.placements.length||!angles||Object.keys(angles).some(k=>!['front','left','right'].includes(k)))throw Error('Invalid sprung steering pose');
   const a=angles.front??0,m=c.summary.motion.front;if(!Number.isFinite(a)||a<m.minDegrees-E||a>m.maxDegrees+E)throw Error('Pose outside accepted steering range');
   const rear=Shocks.pose({...c,kinematics:c.kinematics.rear,summary:{motion:c.summary.motion.rear}},{left:angles.left??0,right:angles.right??0});
   return Front.pose(rear,c.kinematics.front,a);
 }
 return Object.freeze({generate,exportStudy,pose,build,sourceAlternative,extensionVerifier,envelopes,sweptCell,shockBox,corridor,separation,policy,scope});
});
