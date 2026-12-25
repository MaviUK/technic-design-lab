/* Original v0.98 rear linkage study. Preserve the front axle and stationary
 * chassis. Replace only the independent rear stub-axle stacks with a
 * retained, keyed trailing/leading arm about a real fixed transverse bore. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports,api=factory(local?require('./parts'):root.TechnicParts,local?require('./connections'):root.TechnicConnections,local?require('./editor-model'):root.TechnicEditorModel,local?require('./car-mechanical-integration'):root.TechnicMechanicalIntegration,local?require('./car-suspension-motion'):root.TechnicSuspensionMotion);
 if(local)module.exports=api;else root.TechnicSuspensionIntegration=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(P,C,M,Mechanical,Motion){
 'use strict';
 const E=1e-7,Z=[0,0,1],X=[1,0,0],same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),copy=x=>JSON.parse(JSON.stringify(x)),round=n=>Math.round(n*10000)/10000||0,
   part=(id,part,position,axis=Z,along=X)=>({id,part,position,axis,along,colour_key:'unspecified'}),
   policy=Object.freeze({maximumTrials:12,maximumAngleDegrees:20,minimumBumpStuds:.25,minimumDroopStuds:.25,maximumBodyFinalists:4}),
   scope='Independent rear trailing/leading wheel arms, nominal exact neutral bearings and retained keyed axles, plus bounded continuous wheel travel relative to the chassis and independently pinned shock-tower studies. Thin-arm strength, loading, friction, retention, assembly access, springs, damping, rolling and combined steering are not physically established. Shock eye-site screening is a packaging diagnostic only; no shock is fitted. Not a complete or physically buildable vehicle.',
   isRear=z=>z.id.startsWith('rear-suspension-'),cells=p=>p.rod?[{box:p.rod.box}]:p.cells,
   zoneList=c=>c.pkg.zones.map(z=>({...z,box:copy(c.summary.reallocatedBays.find(q=>q.id===z.id)?.after??z.box)})),
   good=m=>m.ok&&Object.values(m.sides).every(s=>s.bumpStuds>=policy.minimumBumpStuds&&s.droopStuds<=-policy.minimumDroopStuds),
   score=m=>Math.min(...Object.values(m.sides).flatMap(s=>[s.bumpStuds,-s.droopStuds]));
 function baseOf(c){
   const v=C.validateAssembly(c.mountedPlacements),rear=c.summary.mounts.filter(m=>m.role==='rear'),front=c.summary.mounts.filter(m=>m.role==='front'),
     removed=new Set(rear.flatMap(m=>[m.shaftId,m.rimId,m.tyreId,m.inboardId,m.outboardId,...m.spacerIds])),
     base=c.mountedPlacements.filter(p=>!removed.has(p.id)),retained=v.mates.filter(m=>!removed.has(m.host)&&!removed.has(m.shaft));
   return {rear,front,base,retained,removed:[...removed],ports:base.map(C.place).flatMap(p=>p.ports.map(q=>({...q,host:p.id})))};
 }
 // Select a real axle with half-grid centre and no extension into the
 // stationary frame. Allow only outward protrusion within the target.
 function shaft(lo,hi,max){
   for(const def of P.catalog.filter(p=>p.kind==='axle').sort((a,b)=>a.length-b.length)){
     const centre=lo+def.length/2;
     if(Math.abs(centre*2-Math.round(centre*2))>E||lo+def.length<hi-E||lo+def.length>max+E)continue;
     return {id:def.id,centre,lo,hi:lo+def.length};
   }return null;
 }
 function build(c,b,target,cfg,skipBody=false){
   const raw=b.base.slice(),groups={},pivots={},wheelCentres={},joints=[],expected=[],mounts=[],supports=[],zones=zoneList(c).filter(z=>z.status==='reserved'&&!isRear(z)),newIds=new Set();
   const add=(g,p)=>{raw.push(p);newIds.add(p.id);if(g)groups[p.id]=g;return p.id;},expect=(shaft,host,port,type)=>{const m={shaft,host,port,type};expected.push(m);return m;};
   for(const m of b.rear){
     const g=m.sign<0?'left':'right',sign=m.sign,prefix='susp-'+g+'-',x=m.centre[0],y=m.centre[1],outer=m.outer,z=Math.abs(m.centre[2])+cfg.trackShift,armZ=outer+1.25,pivotX=x+cfg.offset,
       fixed=b.ports.filter(q=>q.type==='round'&&Math.abs(q.axis[2])===1&&q.center.every((n,i)=>Math.abs(n-[pivotX,y,sign*outer][i])<E)&&!b.retained.some(v=>v.host===q.host&&v.port===q.index)),
       oldRim=c.mountedPlacements.find(q=>q.id===m.rimId),rim=P.byId[oldRim.part],tyre=P.byId[c.mountedPlacements.find(q=>q.id===m.tyreId).part],hubLo=z+rim.hubOffset-rim.hubDepth/2,hubHi=z+rim.hubOffset+rim.hubDepth/2,d=target.dimensions;
     if(Math.abs(sign*z-(m.centre[2]-m.offsetFromReferenceStuds[2]))>.5+E)return {ok:false,reason:'Rear track exceeds original reference allowance'};
     if(fixed.length!==1)return {ok:false,reason:'No unique free transverse round pivot bore'};
     if(armZ+.25>z-tyre.depth/2-E||armZ+.25>hubLo-.5+E)return {ok:false,reason:'Insufficient independent wheel-arm and collar clearance'};
     const axis=[0,0,sign],pos=(x,y,z)=>[x,y,sign*z],dir=-Math.sign(cfg.offset),along=[dir,0,0],idx=Math.abs(cfg.offset);
     if(![1,2,3].includes(idx))return {ok:false,reason:'No compatible round wheel bearing on thin arm'};
     const pivot=pos(pivotX,y,armZ),arm=add(g,part(prefix+'arm','11478',pivot,axis,along));pivots[g]=pivot;wheelCentres[g]=pos(x,y,z);
     // 1L fixed bore, 0.5L gap spacer, half-thick keyed arm, two
     // half-bush stops. Exact retained 3L axle from outer-1 to outer+2.
     const hinge=add(g,part(prefix+'pivot-axle','4519',pos(pivotX,y,outer+.5),axis)),
       iStop=add(g,part(prefix+'pivot-inner-stop','4265c',pos(pivotX,y,outer-.75),axis)),
       gap=add(g,part(prefix+'pivot-spacer','4265c',pos(pivotX,y,outer+.75),axis)),
       oStop=add(g,part(prefix+'pivot-outer-stop','4265c',pos(pivotX,y,outer+1.75),axis));
     joints.push(expect(hinge,fixed[0].host,fixed[0].index,'free-rotation'));
     expect(hinge,arm,0,'keyed');for(const host of [iStop,gap,oStop])expect(hinge,host,0,'keyed');
     const axle=shaft(outer+.5,hubHi+.5,d.widthStuds/2+.5);if(!axle)return {ok:false,reason:'No outward-only retained wheel axle fits the hub and target bounds'};
     const axleId=add(g,part(m.shaftId,axle.id,pos(x,y,axle.centre),axis)),rimId=add(g,{...oldRim,position:pos(x,y,z)}),tyreId=add(g,{...c.mountedPlacements.find(q=>q.id===m.tyreId),position:pos(x,y,z)}),
       inboard=add(g,part(m.inboardId,'4265c',pos(x,y,armZ-.5),axis)),outboard=add(g,part(m.outboardId,'4265c',pos(x,y,round(hubHi+.25)),axis)),spacers=[];
     let end=armZ+.25;
     while(hubLo-end>=.5-E){const n=hubLo-end>=1-E?1:.5;spacers.push(add(g,part(prefix+'wheel-spacer-'+spacers.length,n===1?'3713':'4265c',pos(x,y,round(end+n/2)),axis)));end+=n;}
     expect(axleId,arm,idx,'free-rotation');for(const host of [rimId,inboard,outboard,...spacers])expect(axleId,host,0,'keyed');
     mounts.push({...m,frameId:arm,centre:pos(x,y,z),offsetFromReferenceStuds:m.offsetFromReferenceStuds.map((n,i)=>round(n+(i===2?sign*cfg.trackShift:0))),outer:armZ,inner:armZ,bearings:1,bearingContacts:[{host:arm,port:idx,centre:pos(x,y,armZ)}],shaftLengthStuds:P.byId[axle.id].length,spacerIds:spacers,inboardId:inboard,outboardId:outboard,shaftEndProtrusionStuds:[0,round(axle.hi-hubHi-.5)],axialSpaceStuds:round(hubLo-end),staticInboardTyreGapStuds:round(z-tyre.depth/2-armZ-.25),rimTyreSeated:true,frameAttachments:[],keyedContacts:[rimId,inboard,outboard,...spacers].map(host=>({host,port:0})),replacesBearings:m.bearings});
     supports.push({side:g,arm,hinge,stationaryHost:fixed[0].host,stationaryPort:fixed[0].index,pivot,armLengthStuds:idx,armThicknessStuds:.5,wheelBearingPort:idx,retainedHingeStops:[iStop,gap,oStop]});
   }
   if(b.rear.length!==2)return {ok:false,reason:'Two rear wheel stacks required'};
   const kin={groups,pivots,wheelCentres,joints},placed=M.validate(raw),v=C.validateAssembly(placed),has=e=>v.mates.some(m=>m.shaft===e.shaft&&m.host===e.host&&m.port===e.port&&m.type===e.type),
       fixed=C.validateAssembly(placed.filter(p=>!groups[p.id]));
   if(!v.ok||v.components.length!==1||!fixed.ok||fixed.components.length!==1)return {ok:false,reason:v.issues[0]?.message??'Fixed chassis or full assembly disconnected'};
   if(!expected.every(has)||!b.retained.every(has)||v.mates.some(m=>(groups[m.shaft]||'fixed')!==(groups[m.host]||'fixed')&&!joints.some(e=>m.shaft===e.shaft&&m.host===e.host&&m.port===e.port&&m.type===e.type)))return {ok:false,reason:'Missing exact contacts or undeclared moving dependency'};
   for(const m of mounts){
     if(v.mates.filter(q=>q.shaft===m.shaftId).length!==expected.filter(q=>q.shaft===m.shaftId).length||v.mates.filter(q=>q.type==='rim-tyre'&&[q.host,q.shaft].includes(m.rimId)&&[q.host,q.shaft].includes(m.tyreId)).length!==1)return {ok:false,reason:'Unexpected wheel contact or missing tyre seat'};
   }
   for(const p of placed.filter(p=>newIds.has(p.id)).map(C.place)){
     if(zones.some(z=>cells(p).some(c=>C.cellOverlap(c,{box:z.box}))))return {ok:false,reason:'Rear arm or axle intrudes into unrelated reserved bay'};
     const d=target.dimensions;
     if(cells(p).some(c=>c.box.min[0]<-.5-E||c.box.max[0]>d.lengthStuds+.5+E||c.box.min[1]<-.25-E||c.box.max[1]>d.heightStuds+.5+E||c.box.min[2]<-d.widthStuds/2-.5-E||c.box.max[2]>d.widthStuds/2+.5+E))return {ok:false,reason:'Rear linkage exceeds neutral target bounds'};
   }
   let motion=Motion.sweep(placed,kin,zones,policy.maximumAngleDegrees);
   if(!good(motion))return {ok:false,reason:'Insufficient independent rear wheel travel',motion};
   let placements=placed,validation=v;const retained=[],withheld=[],towerFailures={},towers=[];
   // Search existing 5x7 frame uprights fastened with two independent
   // friction pins to genuinely vacant stationary transverse bores. A
   // tower alone is not a shock: never claim a spring or its mount fits.
   if(!skipBody){
     const all=placed.map(C.place),d=target.dimensions;
     for(const layout of [{part:'32526',dx:0,dir:1},{part:'32526',dx:0,dir:-1},{part:'32526',dx:2,dir:-1},{part:'32526',dx:-2,dir:1},...[-3,-1,1,3].map(dx=>({part:'64179',dx,dir:1}))]){
       const extra=[],proposals=[];let possible=true;
       for(const h of supports){
         const m=b.rear.find(q=>q.sign===(h.side==='left'?-1:1)),sign=m.sign,x=m.centre[0],y=m.centre[1],z=sign*(m.outer-1),id='susp-'+h.side+'-tower',p=part(id,layout.part,[x+layout.dx,y+(layout.part==='64179'?2:0),z],[0,0,layout.dir],[layout.dir,0,0]),ports=C.place(p).ports,
           matches=ports.filter(q=>Math.abs(q.axis[2])===1&&Math.abs(q.center[1]-y)<E).flatMap(q=>all.filter(v=>!groups[v.id]).flatMap(v=>v.ports.filter(f=>f.type==='round'&&Math.abs(f.axis[2])===1&&Math.abs(f.center[0]-q.center[0])<E&&Math.abs(f.center[1]-q.center[1])<E&&Math.abs(f.center[2]-sign*m.outer)<E&&!validation.mates.some(k=>k.host===v.id&&k.port===f.index)).map(f=>({p:q,host:v.id,port:f.index}))));
         if(matches.length<2){possible=false;break;}
         const chosen=[matches[0],matches.at(-1)];if(chosen[0].p.center[0]===chosen[1].p.center[0]){possible=false;break;}
         extra.push(p);const pins=[];
         for(const [i,q] of chosen.entries()){const pinId=id+'-pin-'+i;extra.push(part(pinId,'2780',[q.p.center[0],y,sign*(m.outer-.5)],Z));pins.push({pin:pinId,host:q.host,port:q.port,towerPort:q.p.index});}
         proposals.push({side:h.side,tower:id,pins});
       }
       if(!possible){towerFailures['No two free stationary mounting bores']=(towerFailures['No two free stationary mounting bores']||0)+1;continue;}
       const geometry=extra.map(C.place);
       if(geometry.some(p=>cells(p).some(c=>c.box.min[0]<-.5-E||c.box.max[0]>d.lengthStuds+.5+E||c.box.min[1]<-.25-E||c.box.max[1]>d.heightStuds+.5+E||c.box.min[2]<-d.widthStuds/2-.5-E||c.box.max[2]>d.widthStuds/2+.5+E||zones.some(z=>C.cellOverlap(c,{box:z.box}))))){towerFailures['Tower intrudes into unrelated bay or target boundary']=(towerFailures['Tower intrudes into unrelated bay or target boundary']||0)+1;continue;}
       const trial=[...placements,...extra],check=C.validateAssembly(trial),fixedCheck=C.validateAssembly(trial.filter(p=>!groups[p.id])),exact=proposals.every(t=>t.pins.every(p=>check.mates.filter(m=>m.shaft===p.pin&&m.type==='pin-joint'&&m.friction).length===2&&check.mates.some(m=>m.shaft===p.pin&&m.host===p.host&&m.port===p.port)&&check.mates.some(m=>m.shaft===p.pin&&m.host===t.tower&&m.port===p.towerPort)));
       if(!check.ok||check.components.length!==1||!exact||!validation.mates.every(m=>check.mates.some(q=>same(q,m)))||(!fixedCheck.ok||fixedCheck.components.length!==1)||check.mates.some(m=>(groups[m.shaft]||'fixed')!==(groups[m.host]||'fixed')&&!joints.some(q=>m.shaft===q.shaft&&m.host===q.host&&m.port===q.port&&m.type===q.type))){const why=check.issues[0]?.message??(!exact?'Missing exact tower pin contacts':'Tower changed fixed or moving dependency');towerFailures[why]=(towerFailures[why]||0)+1;continue;}
       const next=Motion.sweep(trial,kin,zones,policy.maximumAngleDegrees);
       if(!good(next)||Object.keys(motion.sides).some(g=>next.sides[g].minDegrees>motion.sides[g].minDegrees||next.sides[g].maxDegrees<motion.sides[g].maxDegrees)){towerFailures['Tower reduces accepted wheel range']=(towerFailures['Tower reduces accepted wheel range']||0)+1;continue;}
       // Only retain a tower if an elevated candidate eye actually exists.
       const diagnostic=shockReview({placements:trial,validation:check,kin,supports,motion:next});
       if(!diagnostic.sites.every(s=>s.nearestPair)){towerFailures['No elevated eye-site after tower installation']=(towerFailures['No elevated eye-site after tower installation']||0)+1;continue;}
       placements=M.validate(trial);validation=check;motion=next;towers.push(...proposals);for(const p of extra)newIds.add(p.id);break;
     }
   }
   if(!skipBody)for(const module of c.body?.modules||[]){
     const trial=[...placements,...module.added],check=C.validateAssembly(trial),exists=e=>check.mates.some(m=>m.shaft===e.shaft&&m.host===e.host&&m.port===e.port&&m.type===e.type),
       deps=module.expected.every(e=>!groups[e.host]&&exists({shaft:e.pin,host:e.host,port:e.hostPort,type:'pin-joint'})&&exists({shaft:e.pin,host:e.component,port:e.componentPort,type:'pin-joint'}));
     if(!check.ok||check.components.length!==1||!deps||!validation.mates.every(exists)||check.mates.some(m=>(groups[m.shaft]||'fixed')!==(groups[m.host]||'fixed')&&!joints.some(j=>m.shaft===j.shaft&&m.host===j.host&&m.port===j.port&&m.type===j.type))){withheld.push({id:module.id,reason:'Stationary body attachment or neutral clearance fails'});continue;}
     const next=Motion.sweep(trial,kin,zones,policy.maximumAngleDegrees);
     if(!good(next)||Object.keys(motion.sides).some(g=>next.sides[g].minDegrees>motion.sides[g].minDegrees||next.sides[g].maxDegrees<motion.sides[g].maxDegrees)){withheld.push({id:module.id,reason:'Would reduce accepted wheel articulation'});continue;}
     placements=M.validate(trial);validation=check;motion=next;retained.push(module.id);
   }
   const consumed=zoneList(c).filter(isRear).map(z=>({id:z.id,partIds:placements.filter(p=>newIds.has(p.id)).map(C.place).filter(p=>cells(p).some(cell=>C.cellOverlap(cell,{box:z.box}))).map(p=>p.id)})).filter(z=>z.partIds.length);
   const occupied=placements.map(C.place),remainingZones=zoneList(c).map(z=>isRear(z)?{...z,status:'reserved-for-rear-motion'}:
     c.summary.consumedBays.some(b=>b.id===z.id&&b.partIds.some(id=>occupied.some(p=>p.id===id&&cells(p).some(cell=>C.cellOverlap(cell,{box:z.box})))))?{...z,status:'occupied-by-wheel-support'}:z);
   return {ok:true,remainingZones,placements,validation,motion,kin,supports,mounts:[...b.front,...mounts],removed:b.removed,retained,withheld,consumed,expected,towers,towerFailures};
 }
 // Search real free transverse ports; report a two-eye damper proposal only
 // as geometric evidence. Never place a spring with an invented stroke or
 // pretend a fixed-fixed shock creates suspension. Adjacent axial eye layout,
 // attachment hardware, moving shock envelope and measured stroke remain open.
 function shockReview(r){
   const actual=r.placements.map(C.place),used=(host,port)=>r.validation.mates.some(m=>m.host===host&&m.port===port),groups=r.kin.groups,sites=[];
   for(const s of r.supports){
     const arm=actual.find(p=>p.id===s.arm),motion=r.motion.sides[s.side],pivot=r.kin.pivots[s.side],pairs=[];
     for(const a of arm.ports.filter(q=>q.type==='round'&&!used(arm.id,q.index))){
       for(const p of actual.filter(q=>!groups[q.id]))for(const b of p.ports.filter(q=>q.type==='round'&&Math.abs(q.axis[2])===1&&!used(p.id,q.index))){
         const span=Math.hypot(b.center[0]-a.center[0],b.center[1]-a.center[1]);
         if(Math.abs(b.center[2]-a.center[2])>3||span<2||span>8||b.center[1]<=a.center[1]+.5)continue;
         // Exact continuous endpoint distance extrema: A(theta) lies on a
         // circle; derivative of distance squared vanishes when A(theta)-P
         // is parallel to B-P, plus the accepted angular endpoints.
         const dx=a.center[0]-pivot[0],dy=a.center[1]-pivot[1],bx=b.center[0]-pivot[0],by=b.center[1]-pivot[1],phi=(Math.atan2(by,bx)-Math.atan2(dy,dx))*180/Math.PI,
           angles=[motion.minDegrees,0,motion.maxDegrees];for(let k=-2;k<=2;k++){const t=phi+k*180;if(t>motion.minDegrees&&t<motion.maxDegrees)angles.push(t);}
         const lengths=angles.map(t=>{const q=Motion.point(a.center,pivot,t*Math.PI/180);return Math.hypot(q[0]-b.center[0],q[1]-b.center[1]);}),min=Math.min(...lengths),max=Math.max(...lengths);
         pairs.push({moving:{host:arm.id,port:a.index,centre:a.center},fixed:{host:p.id,port:b.index,centre:b.center},neutralSpanStuds:round(span),minSpanStuds:round(min),maxSpanStuds:round(max),requiredStrokeStuds:round(max-min),horizontalOffsetStuds:round(b.center[0]-a.center[0]),lateralOffsetStuds:round(b.center[2]-a.center[2]),withinExtendedSpan:max<=5.5+E});
       }
     }
     pairs.sort((a,b)=>Number(b.withinExtendedSpan)-Number(a.withinExtendedSpan)||Math.abs(5.5-a.neutralSpanStuds)-Math.abs(5.5-b.neutralSpanStuds)||a.requiredStrokeStuds-b.requiredStrokeStuds);
     sites.push({side:s.side,screenedPairs:pairs.length,nearestPair:pairs[0]??null,status:pairs.length?'unverified-eye-site-proposal':'no-elevated-free-mount'});
   }
   return {status:'not-installed',part:'73129',source:'https://library.ldraw.org/parts/12250',extendedEyeSpanStuds:5.5,verifiedCompressedEyeSpanStuds:null,sites,reason:'Source confirms extended eye spacing only. Mount hardware, coplanarity/axial stack, collision-through-stroke, compression endpoint and preload must be established before installing a spring.',physicalFitCertified:false};
 }
 function generate(mechanical){
   const target=mechanical.study.target,candidates=[];
   for(const c of mechanical.candidates){
     const id='rear-suspension-'+c.summary.packageId,label=(c.pkg.enginePosition==='front'?'Front':'Rear')+' engine bay · independent rear arms',failures={},finalists=[];let best=null,cfg=null,trials=0;
     if(c.mountedPlacements?.length){
       const b=baseOf(c);
       for(const trackShift of [0,.25])for(const offset of [-2,2,-1,1,-3,3]){
         trials++;const config={offset,trackShift};let r;try{r=build(c,b,target,config,true);}catch(e){r={ok:false,reason:e.message};}
         if(!r.ok){failures[r.reason]=(failures[r.reason]||0)+1;continue;}
         finalists.push({config,value:score(r.motion)});
       }
       finalists.sort((a,b)=>b.value-a.value||a.config.trackShift-b.config.trackShift||a.config.offset-b.config.offset);
       for(const f of finalists.slice(0,policy.maximumBodyFinalists)){
         const r=build(c,b,target,f.config);
         if(r.ok&&(!best||score(r.motion)>score(best.motion)||score(r.motion)===score(best.motion)&&r.retained.length>best.retained.length)){best=r;cfg=f.config;}
       }
     }
     if(best){const summary={id,label,packageId:c.summary.packageId,sourceCandidateId:c.id,status:'nominal-independent-rear-arm-study',config:cfg,attempts:trials,failures,parts:best.placements.length,installedWheels:4,retainedBodyModules:best.retained.length,withheldBodyModules:best.withheld,hinges:best.supports,towers:best.towers,towerFailures:best.towerFailures,motion:best.motion,shockReview:shockReview(best),consumedBays:best.consumed,remainingZones:best.remainingZones,physicalFitCertified:false};candidates.push({id,label,config:cfg,placements:best.placements,kinematics:best.kin,summary});}
     else candidates.push({id,label,placements:[],summary:{id,label,packageId:c.summary.packageId,status:'withheld',attempts:trials,failures,reason:!c.mountedPlacements?.length?'No nominal four-wheel base.':'No independent rear arm layout passed exact contacts, wheel packaging and minimum bidirectional travel.',physicalFitCertified:false}});
   }
   const preferred=candidates.filter(c=>c.placements.length).sort((a,b)=>score(b.summary.motion)-score(a.summary.motion)||b.summary.retainedBodyModules-a.summary.retainedBodyModules||a.id.localeCompare(b.id))[0];
   return {mechanical,candidates,summary:{schema:'technic-rear-suspension-integration-v1',status:preferred?'nominal-rear-arm-candidates':'withheld',preferredId:preferred?.id??null,candidates:candidates.map(c=>c.summary),policy,scope,physicalFitCertified:false,completedVehicle:false}};
 }
 function exportStudy(study,id){
   const c=study.candidates.find(q=>q.id===id),source=study.mechanical.candidates.find(q=>q.id===c?.summary.sourceCandidateId);
   if(!c?.placements.length||!source||![-3,-2,-1,1,2,3].includes(c.config?.offset)||![0,.25].includes(c.config?.trackShift))throw Error('Choose a generated rear arm candidate.');
   Mechanical.exportStudy(study.mechanical,source.id);
   const r=build(source,baseOf(source),study.mechanical.study.target,c.config);
   if(!r.ok||!same(c.config,c.summary.config)||!same(c.placements,r.placements)||!same(c.kinematics,r.kin)||!same(c.summary.motion,r.motion)||!same(c.summary.hinges,r.supports)||!same(c.summary.towers,r.towers)||!same(c.summary.towerFailures,r.towerFailures)||!same(c.summary.shockReview,shockReview(r))||!same(c.summary.consumedBays,r.consumed)||!same(c.summary.remainingZones,r.remainingZones)||c.summary.parts!==r.placements.length||c.summary.retainedBodyModules!==r.retained.length||!same(c.summary.withheldBodyModules,r.withheld))throw Error('Rear arm layout or motion evidence changed.');
   return {schema:'technic-independent-rear-arm-study-v1',candidateId:id,sourceCandidateId:source.id,placements:r.placements,bom:M.bom(r.placements),validation:r.validation,kinematics:r.kin,neutralJoints:r.expected,hinges:r.supports,towers:r.towers,towerFailures:r.towerFailures,mounts:r.mounts,motion:r.motion,shockReview:shockReview(r),retainedBodyModules:r.retained,withheldBodyModules:r.withheld,consumedBays:r.consumed,remainingZones:r.remainingZones,removedParts:r.removed,review:copy(c.summary),scope,physicalFitCertified:false,buildabilityPromoted:false,completedVehicle:false};
 }
 function pose(c,angles){
   if(!c.placements.length||!angles||Object.keys(angles).some(k=>!['left','right'].includes(k)))throw Error('Invalid rear arm pose');
   for(const [g,m] of Object.entries(c.summary.motion.sides)){const a=angles[g]??0;if(!Number.isFinite(a)||a<m.minDegrees-E||a>m.maxDegrees+E)throw Error('Pose outside accepted rear arm sweep');}
   return Motion.pose(c.placements,c.kinematics,angles);
 }
 // Reuse the exact bare-arm builder in the spring-aware topology search.
 return Object.freeze({generate,exportStudy,pose,baseOf,buildBare:(source,target,config,base)=>build(source,base??baseOf(source),target,config,true),policy,scope});
});
