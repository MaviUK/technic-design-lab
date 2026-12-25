/* v1.00 spring-aware chassis search: original design hypotheses, not physical certification. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports,api=factory(local?require('./connections'):root.TechnicConnections,local?require('./editor-model'):root.TechnicEditorModel,local?require('./car-mechanical-integration'):root.TechnicMechanicalIntegration,local?require('./car-suspension-integration'):root.TechnicSuspensionIntegration,local?require('./car-suspension-motion'):root.TechnicSuspensionMotion,local?require('./car-shock-integration'):root.TechnicShockIntegration,local?require('./car-shock-source'):root.TechnicShockSource,local?require('./car-shock-source-profiles'):root.TechnicShockSourceProfiles);
 if(local)module.exports=api;else root.TechnicSprungChassis=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(C,M,Mechanical,Arms,Rear,Shocks,ShockSource,ShockProfiles){
 'use strict';
 const E=1e-7,Z=[0,0,1],X=[1,0,0],Y=[0,1,0],copy=x=>JSON.parse(JSON.stringify(x)),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),
 part=(id,part,position,axis=Z,along=X)=>({id,part,position,axis,along,colour_key:'unspecified'}),cells=p=>p.rod?[{box:p.rod.box}]:p.cells,
 policy=Object.freeze({maxChassisVariants:3,maxFrameTrials:5,maxArmTrialsPerFrame:12,maxTowerTrials:24,maxNeutralPairTrials:16,minimumTravelStuds:.25}),
 scope='Original spring-aware rear arm, keyed inboard rocker, stationary tower and retained telescoping mount topology search. The rear-drive bay is explicitly reserved for spring packaging; other bays remain protected. No load, physical stroke, spring rate, preload, fatigue, damping, rolling, steering, assembly access or buildability certification.',
 has=(v,m)=>v.mates.some(q=>q.shaft===m.shaft&&q.host===m.host&&q.port===m.port&&q.type===m.type&&q.friction===m.friction),
 eq=(a,b)=>a.every((n,i)=>Math.abs(n-b[i])<E),good=m=>m.ok&&Object.values(m.sides).every(s=>s.bumpStuds>=.25&&s.droopStuds<=-.25),
 value=m=>Math.min(...Object.values(m.sides).flatMap(s=>[s.bumpStuds,-s.droopStuds]));
 function sourceFor(source){return {...source,pkg:{...source.pkg,zones:source.pkg.zones.map(z=>z.id==='rear-drive'?{...z,status:'reserved-for-spring-topology'}:z)}};}
 function zonesOf(source){return sourceFor(source).pkg.zones.filter(z=>z.status==='reserved'&&!z.id.startsWith('rear-suspension-')).map(z=>({...z,box:source.summary.reallocatedBays.find(q=>q.id===z.id)?.after??z.box}));}
 function inside(raw,target,zones){const d=target.dimensions;return raw.map(C.place).every(p=>cells(p).every(c=>c.box.min[0]>=-.5-E&&c.box.max[0]<=d.lengthStuds+.5+E&&c.box.min[1]>=-.25-E&&c.box.max[1]<=d.heightStuds+.5+E&&c.box.min[2]>=-d.widthStuds/2-.5-E&&c.box.max[2]<=d.widthStuds/2+.5+E&&!zones.some(z=>C.cellOverlap(c,{box:z.box}))));}
 function independent(raw,k,required){const v=C.validateAssembly(raw),fixed=C.validateAssembly(raw.filter(p=>!k.groups[p.id]));return v.ok&&v.components.length===1&&fixed.ok&&fixed.components.length===1&&required.every(m=>has(v,m))&&!v.mates.some(m=>(k.groups[m.shaft]||'fixed')!==(k.groups[m.host]||'fixed')&&!k.joints.some(j=>has({mates:[m]},j)))?v:null;}
 function rocker(bare,source,target,direction){
   if(!direction)return {placements:bare.placements,kinematics:bare.kin,validation:bare.validation,motion:bare.motion,rockers:[]};
   let raw=copy(bare.placements),k=copy(bare.kin),rockers=[],changed=[];
   for(const h of bare.supports){const sign=h.side==='right'?1:-1,outer=source.summary.mounts.find(m=>m.role==='rear'&&m.sign===sign).outer,id='replan-'+h.side+'-rocker',axle=raw.find(p=>p.id===h.hinge),stop=raw.find(p=>p.id===h.retainedHingeStops[0]);
     // Extend the 3L axle inward to 4L, leaving its outboard endpoint
     // unchanged. The half-thick keyed rocker replaces the old inner stop.
     axle.part='3705';axle.position[2]=sign*outer;stop.position[2]=sign*(outer-1.75);
     const p=part(id,'6632',[h.pivot[0],h.pivot[1],sign*(outer-1.25)],[0,0,sign],direction),spacer=part(id+'-spacer','4265c',[h.pivot[0],h.pivot[1],sign*(outer-.75)],[0,0,sign]);raw.push(p,spacer);k.groups[id]=k.groups[spacer.id]=h.side;changed.push(p,axle,stop,spacer);rockers.push({id,shaft:h.hinge,innerStop:stop.id,side:h.side,direction:direction.slice()});
   }
   const zones=zonesOf(source);if(!inside(changed,target,zones))return null;
   const v=independent(raw,k,bare.validation.mates);if(!v||!rockers.every(r=>v.mates.some(m=>m.shaft===r.shaft&&m.host===r.id&&m.port===0&&m.type==='keyed')&&v.mates.filter(m=>m.shaft===r.shaft).length===bare.validation.mates.filter(m=>m.shaft===r.shaft).length+2))return null;
   const motion=Rear.sweep(raw,k,zones,20);if(!good(motion))return null;
   return {placements:M.validate(raw),kinematics:k,validation:v,motion,rockers};
 }
 const free=(v,p,q)=>q.type==='round'&&q.depth===1&&Math.abs(q.axis[2])===1&&!v.mates.some(m=>m.host===p.id&&m.port===q.index),
 mirror=p=>({...p,id:p.id.replace('right','left'),position:[p.position[0],p.position[1],-p.position[2]]}),
 pin=(id,a,b)=>part(id,'2780',a.map((n,i)=>(n+b[i])/2));
 // Generate upper structures from actual free transverse bores, with two
 // exact friction pins per support. An optional upright changes the upper
 // attachment plane and raises it above the wheel support.
 function towerOptions(parent,source,target){
   const raw=parent.placements,k=parent.kinematics,v=parent.validation,pivot=k.pivots.right,hosts=raw.filter(p=>!k.groups[p.id]).map(C.place),ports=hosts.flatMap(p=>p.ports.filter(q=>free(v,p,q)&&q.center[2]>=.5&&Math.abs(q.center[0]-pivot[0])<=6&&Math.abs(q.center[1]-pivot[1])<=2).map(q=>({...q,host:p.id}))),seen=new Set(),results=[],protectedZones=zonesOf(source);
   const checkAdded=(base,validation,added)=>{if(!inside(added,target,protectedZones))return null;const next=M.validate([...base,...added]),check=independent(next,k,validation.mates);if(!check||added.filter(p=>p.part==='2780').some(p=>check.mates.filter(m=>m.shaft===p.id&&m.type==='pin-joint'&&m.friction).length!==2))return null;return {placements:next,validation:check};};
   for(const type of ['32526','64179'])for(const axis of [Z,[0,0,-1]])for(const along of [X,Y,[-1,0,0],[0,-1,0]]){
     const def=C.place(part('replan-right-tower',type,[0,0,0],axis,along));
     for(const h of ports)for(const q of def.ports.filter(x=>Math.abs(x.axis[2])===1))for(const shift of [-1,1]){
       const position=h.center.map((n,i)=>n-q.center[i]+(i===2?shift:0));if(position[2]<.5)continue;
       const base=part('replan-right-tower',type,position,axis,along),placed=C.place(base),key=type+JSON.stringify(placed.ports.map(p=>[p.center,p.axis.map(Math.abs)]).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b))));if(seen.has(key))continue;seen.add(key);
       const matches=placed.ports.filter(x=>Math.abs(x.axis[2])===1).flatMap(t=>ports.filter(h=>eq(h.center,[t.center[0],t.center[1],t.center[2]-shift])).map(h=>({t,h})));
       if(matches.length<2||!placed.ports.some(t=>t.center[1]>=pivot[1]+3&&Math.abs(t.axis[2])===1))continue;
       const a=matches[0],b=matches.find(t=>t.t.index!==a.t.index&&(t.h.host!==a.h.host||t.h.index!==a.h.index));if(!b)continue;
       const one=[base,...[a,b].map((m,i)=>pin('replan-right-tower-pin-'+i,m.h.center,m.t.center))],added=[...one,...one.map(mirror)],first=checkAdded(raw,v,added);if(!first)continue;
       const config={type,position,axis,along,extension:null};results.push({...first,added,config});
       const available=placed.ports.filter(t=>free(first.validation,placed,t)&&t.center[1]>pivot[1]+E);
       for(const t of available)for(const u of available){if(u.center[0]!==t.center[0]||u.center[2]!==t.center[2]||u.center[1]!==t.center[1]+1)continue;
         for(const dz of [-1,1])for(const length of [3,5,7]){const z=t.center[2]+dz;if(z<.5)continue;
           const upright=part('replan-right-upright',length===3?'32523':length===5?'32316':'32524',[t.center[0],t.center[1],z],Z,Y);
           const ex=[upright,...[t,u].map((h,i)=>pin('replan-right-upright-pin-'+i,h.center,[h.center[0],h.center[1],z]))],both=[...ex,...ex.map(mirror)],next=checkAdded(first.placements,first.validation,both);if(!next)continue;
           results.push({...next,added:[...added,...both],config:{...config,extension:{position:upright.position,part:upright.part}}});
         }
         // An inverted 3x5 L upright has a two-stud horizontal cap on
         // top: this moves the shock eye away from the pivot/collars
         // instead of merely extending an obstructed straight tower.
         for(const dz of [-1,1])for(const dx of [-1,1])for(const height of [3,4]){
           const z=t.center[2]+dz;if(z<.5)continue;
           const upright=part('replan-right-upright','32526',[t.center[0],t.center[1]+height,z],[0,0,-dx],[dx,0,0]);
           const ex=[upright,...[t,u].map((h,i)=>pin('replan-right-upright-pin-'+i,h.center,[h.center[0],h.center[1],z]))],both=[...ex,...ex.map(mirror)],next=checkAdded(first.placements,first.validation,both);if(!next)continue;
           results.push({...next,added:[...added,...both],config:{...config,extension:{position:upright.position,part:upright.part,axis:upright.axis,along:upright.along}}});
         }
       }
     }
   }
   return results;
 }

 // Move the original rear support frame longitudinally, replacing only its
 // fasteners with new fully seated vertical pins at actual vacant rail bores.
 // The front axle and unrelated stationary graph stay unchanged.
 function reframe(source,target,dx){
   const b=Arms.baseOf(source);if(!dx)return b;
   const frames=new Set(b.rear.map(m=>m.frameId)),pins=new Set(b.retained.filter(m=>frames.has(m.host)&&m.type==='pin-joint').map(m=>m.shaft)),
     keep=b.base.filter(p=>!frames.has(p.id)&&!pins.has(p.id)),retained=b.retained.filter(m=>!frames.has(m.host)&&!frames.has(m.shaft)&&!pins.has(m.host)&&!pins.has(m.shaft)),fixed=keep.map(C.place),geometry=b.base.filter(p=>frames.has(p.id)).map(p=>({...p,position:[p.position[0]+dx,p.position[1],p.position[2]]})),newPins=[];
   for(const f of geometry){
     const ports=C.place(f).ports.filter(q=>q.type==='round'&&Math.abs(q.axis[1])===1),matches=[];
     for(const t of ports)for(const h of fixed)for(const q of h.ports)if(q.type==='round'&&Math.abs(q.axis[1])===1&&Math.abs(q.center[1]-t.center[1])===1&&q.center[0]===t.center[0]&&q.center[2]===t.center[2]&&!retained.some(m=>m.host===h.id&&m.port===q.index))matches.push({t,q,host:h.id});
     // Use every distinct matching vertical bore (at least four per frame).
     const used=new Set(),unique=matches.filter(m=>{if(used.has(m.t.index))return false;used.add(m.t.index);return true;});
     if(unique.length<4)return null;
     for(const [i,m] of unique.entries())newPins.push(part('replan-'+f.id+'-pin-'+i,'2780',m.q.center.map((n,j)=>(n+m.t.center[j])/2),Y));
   }
   const raw=M.validate([...keep,...geometry,...newPins]),v=C.validateAssembly(raw);
   if(!v.ok||v.components.length!==1||!retained.every(m=>has(v,m))||newPins.some(p=>v.mates.filter(m=>m.shaft===p.id&&m.type==='pin-joint'&&m.friction).length!==2)||!inside([...geometry,...newPins],target,zonesOf(source)))return null;
   return {...b,base:raw,retained:v.mates,ports:raw.map(C.place).flatMap(p=>p.ports.map(q=>({...q,host:p.id}))),removed:[...b.removed,...pins],frameOffset:dx};
 }
 function find(source,target){
   const reports={frameTrials:0,validFrames:0,armTrials:0,validArms:0,rockerTrials:0,validRockers:0,towers:0,eyeLayouts:0,neutralPairs:0,fullTrials:0,jointTrials:0,jointFailures:{},failures:{}},fail=s=>reports.failures[s]=(reports.failures[s]||0)+1;
   let best=null;
   for(const frameOffset of [0,1,-1,2,-2]){
     reports.frameTrials++;const frame=reframe(source,target,frameOffset);if(!frame){fail("Relocated rear frame fails exact attachment or protected bay");continue;}reports.validFrames++;
   for(const trackShift of [0,.25])for(const offset of [-2,2,-1,1,-3,3]){
     const config={offset,trackShift};reports.armTrials++;
     const bare=Arms.buildBare(sourceFor(source),target,config,frame);if(!bare.ok){fail(bare.reason);continue;}reports.validArms++;
     for(const direction of [null,[0,1,0],[1,0,0],[-1,0,0]]){
       reports.rockerTrials++;const parent=rocker(bare,source,target,direction);if(!parent){fail('Keyed rocker or swept clearance fails');continue;}reports.validRockers++;
       const opts=towerOptions(parent,source,target);reports.towers+=opts.length;
       const qualifying=[];
       for(const t of opts){
         const q={placements:t.placements,kinematics:parent.kinematics,summary:{motion:parent.motion}},right=Shocks.candidatesFor(q,'right',t.validation,{outwardAxle:true}),left=Shocks.candidatesFor(q,'left',t.validation,{outwardAxle:true});
         if(!right.pairs.length||!left.pairs.length)continue;reports.eyeLayouts+=right.axialPlans+left.axialPlans;
         const p=right.pairs.sort((a,b)=>Number(b.lower.host.includes('rocker'))-Number(a.lower.host.includes('rocker'))||Math.abs(a.upper.centre[0]-a.lower.centre[0])-Math.abs(b.upper.centre[0]-b.lower.centre[0])).slice(0,policy.maxNeutralPairTrials).find(p=>{reports.neutralPairs++;return C.validateAssembly([...t.placements,...p.moving,...p.fixed,p.shock]).ok;});
         if(p)qualifying.push({t,rank:p.fixed.length+p.moving.length+t.added.length,span:Math.abs(p.shock.shockSpanStuds-5)});
       }
       qualifying.sort((a,b)=>a.rank-b.rank||a.span-b.span||JSON.stringify(a.t.config).localeCompare(JSON.stringify(b.t.config)));
       for(const {t} of qualifying.slice(0,policy.maxTowerTrials)){
         reports.fullTrials++;const motion=Rear.sweep(t.placements,parent.kinematics,zonesOf(source),20);if(!good(motion)){fail('Tower obstructs rear arms');continue;}
         const q={placements:t.placements,kinematics:parent.kinematics,summary:{motion}},r=Shocks.build(q,sourceFor(source),target,{analyticPlane:true,requireResponse:true,jointSearch:true,outwardAxle:true});
         reports.jointTrials+=r.jointTrials??0;for(const [k,n] of Object.entries(r.jointFailures??{}))reports.jointFailures[k]=(reports.jointFailures[k]||0)+n;
         if(!r.ok){fail(r.reason);continue;}
         const result=describe(r,bare,parent,t,{...config,frameOffset},direction);
         if(!best||value(r.motion)>value(best.motion)||value(r.motion)===value(best.motion)&&r.placements.length<best.placements.length)best=result;
         if(value(r.motion)>=.6)return {best,reports};
       }
     }
   }
   }
   return {best,reports};
 }
 function describe(r,bare,parent,t,armConfig,direction){
   return {...r,armConfig,rockerDirection:direction,towerConfig:t.config,rockers:parent.rockers,towerParts:t.added.map(p=>p.id),response:Object.fromEntries(r.pairs.map((p,i)=>{const side=i===0?'left':'right';return [side,Shocks.response(p,r.kinematics,side,r.motion.sides[side])];})),wheelMounts:bare.mounts,hinges:bare.supports};
 }
 // Source-aware repair of an already selected rear mechanism. The
 // longer hinge is a real 5L axle: preserve the outer endpoint and both
 // end stops, and occupy the two new half-stud stack positions with bushes.
 function extendRocker(parent,source,target){
   if(parent.rockers.length!==2)return null;
   const raw=copy(parent.placements),kin=copy(parent.kinematics),changed=[],newIds=[];
   for(const q of parent.rockers){
     const sign=q.side==='right'?1:-1,lever=raw.find(p=>p.id===q.id),axle=raw.find(p=>p.id===q.shaft),stop=raw.find(p=>p.id===q.innerStop),spacer=raw.find(p=>p.id===q.id+'-spacer'),outer=raw.find(p=>p.id==='susp-'+q.side+'-pivot-outer-stop');
     if(lever?.part!=='6632'||axle?.part!=='3705'||stop?.part!=='4265c'||spacer?.part!=='4265c'||outer?.part!=='4265c'||!eq(stop.position,[lever.position[0],lever.position[1],lever.position[2]-sign*.5])||!eq(spacer.position,[lever.position[0],lever.position[1],lever.position[2]+sign*.5]))return null;
     const outerEnd=axle.position[2]+sign*2,z=lever.position[2];
     lever.position[2]-=sign*.5;axle.part='32073';axle.position[2]-=sign*.5;stop.position[2]-=sign;
     if(Math.abs(axle.position[2]+sign*2.5-outerEnd)>E||Math.abs(stop.position[2]-(axle.position[2]-sign*2.25))>E||Math.abs(outer.position[2]-(axle.position[2]+sign*2.25))>E)return null;
     for(const [suffix,at] of [['inboard',z-sign],['outboard',z]]){const id=q.id+'-'+suffix+'-shim',p={...stop,id,position:[stop.position[0],stop.position[1],at]};raw.push(p);kin.groups[id]=q.side;newIds.push([id,q.shaft]);changed.push(p);}
     changed.push(lever,axle,stop);
   }
   if(!inside(changed,target,zonesOf(source)))return null;
   const v=independent(raw,kin,parent.validation.mates),motion=v?Rear.sweep(raw,kin,zonesOf(source),20):null;
   if(!v||!good(motion)||v.mates.length!==parent.validation.mates.length+newIds.length||newIds.some(([host,shaft])=>!v.mates.some(m=>m.host===host&&m.shaft===shaft&&m.type==='keyed')))return null;
   return {...parent,placements:M.validate(raw),kinematics:kin,validation:v,motion,variant:'retained-5L-inboard-rocker',changedPartIds:changed.map(p=>p.id).sort()};
 }
 const repairPolicy=Object.freeze({maximumTowersPerVariant:192,maximumFullTrials:12,minimumTravelStuds:.25});
 function sourceRepair(mechanical,source,original,required){
   const report={status:'withheld',towerProposals:0,towersScreened:0,qualifiedTowers:0,fullTrials:0,failures:{},physicalFitCertified:false},fail=reason=>({...report,reason}),target=mechanical.study.target,summary=original?.summary;
   if(!summary?.originalChassisRetained||summary.armConfig?.frameOffset!==0||!same(summary.chassisConfig,source.config)||!required?.left||!required?.right)return {ok:false,summary:fail('An original same-chassis rear mechanism and both motion ranges are required')};
   const strip=Shocks.stripMounts(original);if(!strip.ok)return {ok:false,summary:fail(strip.reason)};
   const options=ShockSource.clearanceOptions(ShockProfiles['73129']),strict=Shocks.remount(original,sourceFor(source),target,required,options);
   const allSame=(a,b)=>a.length===b.length&&a.every(p=>same(p,b.find(q=>q.id===p.id)));
   const result=(r,towerConfig,variant,changed,retained,fullRangeRetained)=>{
     changed=changed.filter(id=>!same(original.placements.find(x=>x.id===id),r.placements.find(x=>x.id===id)));
     const newSummary={...summary,motion:r.motion,parts:r.placements.length,towerConfig,sourceRockerVariant:variant,physicalFitCertified:false};
     const parent={...original,placements:r.placements,kinematics:r.kinematics,pairs:r.pairs,summary:newSummary};
     return {ok:true,parent,summary:{...report,status:fullRangeRetained?'full-rigid-source-range-retained':'rigid-source-travel-tradeoff',fullRangeRetained,originalRange:copy(required),alternativeRange:copy(r.motion.sides),towerConfig:copy(towerConfig),rockerVariant:variant,changedPartIds:changed,retainedBaseMates:retained,originalEyeCentres:original.pairs.map(p=>[p.lower.centre,p.upper.centre]),newEyeCentres:r.pairs.map(p=>[p.lower.centre,p.upper.centre]),coilDeformationVerified:false,physicalFitCertified:false}};
   };
   if(strict.ok)return result(strict,summary.towerConfig,'original',strict.remount.removedPartIds,strict.remount.retainedMates,true);
   report.failures['same tower: '+strict.reason]=1;
   const frame=reframe(source,target,0),bare=frame&&Arms.buildBare(sourceFor(source),target,summary.armConfig,frame);
   if(!bare?.ok)return {ok:false,summary:fail('The original rear mechanism could not be replayed')};
   const parent=rocker(bare,source,target,summary.rockerDirection);if(!parent)return {ok:false,summary:fail('The original rocker could not be replayed')};
   const originalTowers=towerOptions(parent,source,target),oldTower=originalTowers.find(t=>same(t.config,summary.towerConfig));
   if(!oldTower||!allSame(oldTower.placements,strip.base)||!same(parent.kinematics,strip.kin))return {ok:false,summary:fail('The retained tower or kinematic graph does not match the original')};
   const zones=zonesOf(source),alternate=extendRocker(parent,source,target),proposals=[],oldTowerIds=new Set(oldTower.added.map(p=>p.id));
   for(const variant of [{...parent,variant:'original',changedPartIds:[]},...(alternate?[alternate]:[])]){
     const opts=variant.variant==='original'?originalTowers:towerOptions(variant,source,target);report.towerProposals+=opts.length;
     // Prefer economical towers, then stable deterministic configuration order.
     opts.sort((a,b)=>a.added.length-b.added.length||JSON.stringify(a.config).localeCompare(JSON.stringify(b.config)));
     for(const t of opts.slice(0,repairPolicy.maximumTowersPerVariant)){
       report.towersScreened++;const q={placements:t.placements,kinematics:variant.kinematics,summary:{motion:{sides:required}}},choices=[];
       for(const side of ['left','right']){
         let top=null;
         for(const pair of Shocks.candidatesFor(q,side,t.validation,{outwardAxle:true}).pairs){
           const without=[...q.placements,...pair.moving,...pair.fixed],neutral=C.validateAssembly([...without,pair.shock]);if(!neutral.ok||neutral.components.length!==1)continue;
           const kin={...q.kinematics,groups:{...q.kinematics.groups,...Object.fromEntries(pair.moving.map(p=>[p.id,side]))}},m=Shocks.screen(without,kin,side,pair,zones,required[side].minDegrees,required[side].maxDegrees,options);
           if(!m.ok||!Shocks.response(pair,kin,side,m).ok)continue;
           if(!top||Math.min(m.bumpStuds,-m.droopStuds)>Math.min(top.bumpStuds,-top.droopStuds))top=m;
         }
         if(!top)break;choices.push(top);
       }
       if(choices.length!==2)continue;report.qualifiedTowers++;
       const range=choices.every((m,i)=>Shocks.retains(m,required[i===0?'left':'right']));
       proposals.push({t,variant,q,range,potential:Math.min(...choices.flatMap(m=>[m.bumpStuds,-m.droopStuds]))});
     }
   }
   proposals.sort((a,b)=>Number(b.range)-Number(a.range)||b.potential-a.potential||a.t.placements.length-b.t.placements.length||JSON.stringify(a.t.config).localeCompare(JSON.stringify(b.t.config)));
   let best=null;
   for(const p of proposals.slice(0,repairPolicy.maximumFullTrials)){
     report.fullTrials++;const r=Shocks.build(p.q,sourceFor(source),target,{...options,requireResponse:true,jointSearch:true,outwardAxle:true,requireFullRange:p.range});
     if(!r.ok){report.failures[r.reason]=(report.failures[r.reason]||0)+1;continue;}
     const changedSet=new Set([...p.variant.changedPartIds,...oldTowerIds,...p.t.added.map(x=>x.id),...strip.removed]),unchanged=original.placements.filter(q=>!changedSet.has(q.id)),unchangedMates=strip.retained.filter(m=>!oldTowerIds.has(m.host)&&!oldTowerIds.has(m.shaft));
     if(unchanged.some(q=>!same(q,r.placements.find(x=>x.id===q.id)))||unchangedMates.some(m=>!has(r.validation,m))||!same(r.kinematics.pivots,original.kinematics.pivots)||!same(r.kinematics.wheelCentres,original.kinematics.wheelCentres)||!good({...r.motion,ok:true}))continue;
     const full=['left','right'].every(side=>Shocks.retains(r.motion.sides[side],required[side]));
     const candidate={r,p,changed:[...changedSet].sort(),retained:unchangedMates.length,full};
     if(!best||Number(full)>Number(best.full)||full===best.full&&(value(r.motion)>value(best.r.motion)||value(r.motion)===value(best.r.motion)&&r.placements.length<best.r.placements.length))best=candidate;
     if(full)break;
   }
   if(!best)return {ok:false,summary:fail('No source-screened alternate retained enough bidirectional suspension travel')};
   return result(best.r,best.p.t.config,best.p.variant.variant,best.changed,best.retained,best.full);
 }
 function configurations(source){return [source.config,...[7,5].filter(w=>w<source.config.width).map(width=>({...source.config,width,kind:'stacked',bridgeSign:0}))].slice(0,policy.maxChassisVariants);}
 function reconstruct(mechanical,source,summary){
   const config=configurations(source).find(q=>same(q,summary.chassisConfig)),a=summary.armConfig,direction=summary.rockerDirection,target=mechanical.study.target;
   if(!config||!a||![0,1,-1,2,-2].includes(a.frameOffset)||![-3,-2,-1,1,2,3].includes(a.offset)||![0,.25].includes(a.trackShift)||![null,Y,X,[-1,0,0]].some(d=>same(d,direction)))return null;
   const c=same(config,source.config)?source:Mechanical.alternateMounted(mechanical,source,config);if(!c)return null;
   const frame=reframe(c,target,a.frameOffset);if(!frame)return null;
   const bare=Arms.buildBare(sourceFor(c),target,a,frame);if(!bare.ok)return null;
   const parent=rocker(bare,c,target,direction);if(!parent)return null;
   const t=towerOptions(parent,c,target).find(q=>same(q.config,summary.towerConfig));if(!t)return null;
   const motion=Rear.sweep(t.placements,parent.kinematics,zonesOf(c),20);if(!good(motion))return null;
   const r=Shocks.build({placements:t.placements,kinematics:parent.kinematics,summary:{motion}},sourceFor(c),target,{analyticPlane:true,requireResponse:true,jointSearch:true,outwardAxle:true});
   return r.ok?{best:describe(r,bare,parent,t,a,direction),bestSource:c}:null;
 }
 function solve(mechanical,source){
   const trials=[],configs=configurations(source);
   let best=null,bestSource=null;
   for(const [i,config] of configs.entries()){
     const c=i===0?source:mechanical.plan?Mechanical.alternateMounted(mechanical,source,config):null;if(!c){trials.push({config,status:'withheld',reason:'Alternate stationary frame failed exact package audit'});continue;}
     const r=find(c,mechanical.study.target);trials.push({config,status:r.best?'nominal-sprung':'withheld',...r.reports});
     if(r.best&&(!best||value(r.best.motion)>value(best.motion))){best=r.best;bestSource=c;}
     if(best)break;
   }
   return {best,bestSource,trials};
 }
 function generate(mechanical){
   const candidates=[];
   for(const source of mechanical.candidates){
     const id='replanned-suspension-'+source.summary.packageId,label=(source.pkg.enginePosition==='front'?'Front':'Rear')+' engine bay · spring-aware chassis',r=source.mountedPlacements?.length?solve(mechanical,source):{trials:[],best:null},b=r.best,summary={id,label,packageId:source.summary.packageId,sourceCandidateId:source.id,status:b?'nominal-replanned-sprung-chassis':'withheld',trials:r.trials,parts:b?.placements.length??0,installedShocks:b?2:0,reason:b?null:'No complete two-sided spring topology passed the bounded exact neutral and continuous-motion search.',motion:b?.motion??null,armConfig:b?.armConfig??null,chassisConfig:r.bestSource?.config??null,rockerDirection:b?.rockerDirection??null,towerConfig:b?.towerConfig??null,rockers:b?.rockers??[],response:b?.response??null,rearDriveBay:b?'reserved-for-spring-topology':null,retainedBodyModules:0,originalChassisRetained:b?same(source.config,r.bestSource.config)&&b.armConfig.frameOffset===0:null,physicalFitCertified:false};
     candidates.push({id,label,placements:b?.placements??[],kinematics:b?.kinematics,pairs:b?.pairs,summary});
   }
   return {mechanical,candidates,summary:{schema:'technic-sprung-chassis-v1',status:candidates.some(c=>c.placements.length)?'nominal-replanned-sprung-candidates':'withheld',candidates:candidates.map(c=>c.summary),policy,scope,physicalFitCertified:false,completedVehicle:false}};
 }
 function exportStudy(study,id){
   const c=study.candidates.find(q=>q.id===id),source=study.mechanical.candidates.find(q=>q.id===c?.summary.sourceCandidateId);if(!c?.placements.length||!source)throw Error('Choose a generated spring-aware chassis.');
   Mechanical.exportStudy(study.mechanical,source.id);
   const r=reconstruct(study.mechanical,source,c.summary),b=r?.best;if(!b||!same(c.placements,b.placements)||!same(c.kinematics,b.kinematics)||!same(c.pairs,b.pairs)||!same(c.summary.motion,b.motion)||!same(c.summary.chassisConfig,r.bestSource.config)||!same(c.summary.armConfig,b.armConfig)||!same(c.summary.towerConfig,b.towerConfig)||!same(c.summary.rockers,b.rockers)||!same(c.summary.response,b.response)||!same(c.summary.rockerDirection,b.rockerDirection)||c.summary.parts!==b.placements.length||c.summary.installedShocks!==2||c.summary.rearDriveBay!=='reserved-for-spring-topology'||c.summary.retainedBodyModules!==0||c.summary.originalChassisRetained!==(same(source.config,r.bestSource.config)&&b.armConfig.frameOffset===0))throw Error('Spring-aware topology or evidence changed.');
   return {schema:'technic-replanned-sprung-chassis-v1',candidateId:id,sourceCandidateId:source.id,placements:b.placements,bom:M.bom(b.placements),validation:b.validation,kinematics:b.kinematics,mounts:b.pairs,wheelMounts:b.wheelMounts,motion:b.motion,response:b.response,rockers:b.rockers,hinges:b.hinges,towerParts:b.towerParts,review:copy(c.summary),remainingZones:sourceFor(r.bestSource).pkg.zones.map(z=>({...z,status:z.id.startsWith('rear-suspension-')?'reserved-for-rear-motion':z.id==='rear-drive'?z.status:r.bestSource.summary.consumedBays.some(b=>b.id===z.id)?'occupied-by-wheel-support':z.status,box:r.bestSource.summary.reallocatedBays.find(q=>q.id===z.id)?.after??z.box})),evidence:Shocks.evidence,searchTelemetryReplayed:false,scope,physicalFitCertified:false,completedVehicle:false,buildabilityPromoted:false};
 }
 return Object.freeze({generate,exportStudy,pose:Shocks.pose,rocker,reframe,towerOptions,extendRocker,sourceRepair,repairPolicy,policy,scope});
});
