/* Source-supported perpendicular input diagnostic. Original geared
 * carriers/output case solver stays independent. Actual stopped shaft,
 * stationary pinned support and source gear phase; no physical certification. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports,api=factory(local?require('./connections'):root.TechnicConnections,local?require('./cad-bridge'):root.TechnicCadBridge,local?require('./cad-native-parts'):root.TechnicCadNativeParts,local?require('./car-suspension-motion'):root.TechnicSuspensionMotion,local?require('./car-differential-diagnostic'):root.TechnicDifferentialDiagnostic,local?require('./car-differential-input-source-profile'):root.TechnicDifferentialInputSourceProfile);
 if(local)module.exports=api;else root.TechnicDifferentialInput=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(C,B,N,M,D,P){
 'use strict';
 const E=1e-7,X=[1,0,0],Y=[0,1,0],Z=[0,0,1],round=n=>Math.round(n*1e6)/1e6||0,
 schema='technic-supported-source-pinion-diagnostic-v1',scope='Actual nominal mapped pinion, stopped axle, bushes and two seated bearings in a pinned support; exact nominal axial hard stops within a finite source gear window. Neutral source phase, sampled key/bore rays and conservative source envelope checks only. No continuous tooth mesh, loaded alignment, bearing or pin tolerance, full differential internal spin, instruction sequence or physical buildability.';
 const mk=(id,part,position,axis,along)=>({id,part,position,axis,along,colour_key:'unspecified'}),
 nativeBox=r=>{const {center,size}=N.parts[r.part].boundsLdu,mid=r.position.map((n,i)=>n+r.matrix.slice(i*3,i*3+3).reduce((s,k,j)=>s+k*center[j],0)),half=mid.map((_,i)=>r.matrix.slice(i*3,i*3+3).reduce((s,k,j)=>s+Math.abs(k)*size[j]/2,0));return {min:mid.map((n,i)=>round(n-half[i])),max:mid.map((n,i)=>round(n+half[i]))};},
 overlap=(a,b)=>a.min.every((n,i)=>Math.min(a.max[i],b.max[i])-Math.max(n,b.min[i])>E),
 cylindrical=(lo,hi,r)=>({min:[round(lo),-r,-r],max:[round(hi),r,r]}),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 function support(sign,beamHoles){
   const raw=[mk('input-root','64179',[3,1,0],X,Y)];
   for(const z of [-1,1])raw.push(mk('root-pin-'+z,'2780',[3,4.5,z],Y,X));
   raw.push(mk('input-station-a',({7:'32524',9:'40490',11:'32525'})[beamHoles],[4,0,-(beamHoles-1)/2],X,Z));
   for(const z of [-2,2])raw.push(mk('station-a-pin-'+z,'2780',[3.5,0,z],X,Z));
   raw.push(mk('input-middle','64179',[5,1,sign],X,Y));
   for(const z of [-sign,3*sign])raw.push(mk('middle-pin-'+z,'2780',[4.5,0,z],X,Z));
   raw.push(mk('input-station-b','32526',[6,0,-sign],[-sign,0,0],[0,0,sign]));
   for(const y of [2,4])raw.push(mk('station-b-pin-'+y,'2780',[5.5,y,-sign],X,Z));
   return raw;
 }
 function inputParts(){return [mk('input-shaft','55013',[108.25/20,0,0],X,Z),mk('input-pinion','32270',[40.5/20,0,0],X,Z),...[[55.75,'pinion'],[104.75,'front'],[135.25,'rear']].map(([x,id])=>mk('input-'+id+'-stop','4265c',[x/20,0,0],X,Z))];}
 function evaluate(parent,sign,beamHoles,limit){
   const added=support(sign,beamHoles).concat(inputParts()),raw=parent.regularPlacements.concat(added),fail=reason=>({ok:false,sign,beamHoles,reason});
   const v=C.validateAssembly(raw),before=C.validateAssembly(parent.regularPlacements),keys=new Set(v.mates.map(m=>JSON.stringify(m)));
   if(!v.ok||v.components.length!==1||before.mates.some(m=>!keys.has(JSON.stringify(m))))return fail('Nominal pinned support, connection or previous mate rejected.');
   const audit=B.audit(raw);if(!audit.complete)return fail('Missing real source mapping.');
   const by=new Map(audit.records.map(r=>[r.id,r])),boxes=new Map(audit.records.map(r=>[r.id,nativeBox(r)])),
    stationA=boxes.get('input-station-a'),stationB=boxes.get('input-station-b'),pinion=boxes.get('input-pinion'),front=boxes.get('input-front-stop'),rear=boxes.get('input-rear-stop'),gearStop=boxes.get('input-pinion-stop'),shaftX=by.get('input-shaft').position[0],
    keyed=[shaftX+P.stoppedAxle.localKeyedSpanLdu[0],shaftX+P.stoppedAxle.localKeyedSpanLdu[1]],flangeEnd=keyed[0],
    shaftTravel=[round(stationB.max[0]-rear.min[0]),round(stationB.min[0]-front.max[0])],relativeGearTravel=[round(flangeEnd-pinion.min[0]),round(gearStop.min[0]-pinion.max[0])],
    globalGearRange=[round(by.get('input-pinion').position[0]+shaftTravel[0]+relativeGearTravel[0]),round(by.get('input-pinion').position[0]+shaftTravel[1]+relativeGearTravel[1])],mesh=parent.summary.shiftedMeshWindowEvidence;
   if(shaftTravel[0]>=0||shaftTravel[1]<=0||relativeGearTravel[0]>=0||relativeGearTravel[1]<=0||!same(globalGearRange,mesh.mesh.pinionXRangeLdu)||!mesh.cycle.passed)return fail('Real stop faces do not preserve the selected finite input window.');
   const mateList=v.mates.filter(m=>m.shaft==='input-shaft'),required=[['input-station-a','free-rotation'],['input-station-b','free-rotation'],['input-pinion','keyed'],['input-pinion-stop','keyed'],['input-front-stop','keyed'],['input-rear-stop','keyed']];
   if(mateList.length!==required.length||required.some(([host,type])=>!mateList.some(m=>m.host===host&&m.type===type)))return fail('Supported input shaft lacks the exact two bearings and four keyed seats.');
   const coverage=required.map(([id,type])=>{const b=boxes.get(id),shift=id==='input-pinion'?relativeGearTravel:type==='free-rotation'?[-shaftTravel[1],-shaftTravel[0]]:[0,0],margin=round(Math.min(b.min[0]+shift[0]-keyed[0],keyed[1]-(b.max[0]+shift[1])));return {id,type,minimumAxialCoverageMarginLdu:margin};});
   if(coverage.some(q=>q.minimumAxialCoverageMarginLdu<-E)||front.min[0]+shaftTravel[0]<stationA.max[0]-E)return fail('Input shaft usable span or collar clearance fails at a hard stop.');
   const pairs=[['input-root','common-cross-3'],['input-station-a','input-root'],['input-middle','input-station-a'],['input-station-b','input-middle']],fastening=pairs.map(pair=>({pair,pins:v.mates.filter(m=>m.type==='pin-joint'&&m.host===pair[0]).filter(m=>v.mates.some(n=>n.shaft===m.shaft&&n.host===pair[1]&&n.type==='pin-joint')).map(m=>m.shaft)}));
   if(fastening.some(f=>f.pins.length!==2))return fail('A stationary support link lacks two distinct seated pins.');
   const frame=P.middleFrames.find(r=>r.sign===sign),bearings=P.bearings.filter(r=>r.sign===sign);
   if(!same(by.get('input-root'),P.rootFrame.record)||!frame||!same(by.get('input-middle'),frame.record)||bearings.some(q=>!same(by.get(q.id),q.record)))return fail('Pinned source root/middle/bearing records do not match the profiled geometry.');
   const shaftBox=cylindrical(boxes.get('input-shaft').min[0]+shaftTravel[0],boxes.get('input-shaft').max[0]+shaftTravel[1],P.stoppedAxle.maximumRadialLdu),
    gearBox=cylindrical(globalGearRange[0]-10,globalGearRange[1]+10,P.pinion.maximumRadialLdu),spin=[{id:'input-shaft',box:shaftBox},{id:'input-pinion',box:gearBox},...['input-pinion-stop','input-front-stop','input-rear-stop'].map(id=>({id,box:cylindrical(boxes.get(id).min[0]+shaftTravel[0],boxes.get(id).max[0]+shaftTravel[1],P.halfBush.maximumRadialLdu)}))],
    spinIds=new Set(spin.map(q=>q.id)),[caseLo,caseHi]=mesh.mesh.caseRangeLdu,crown={min:[-P.crownMaximumRadialLdu,-P.crownMaximumRadialLdu,P.crownUnshiftedAxialRangeLdu[0]+caseLo],max:[P.crownMaximumRadialLdu,P.crownMaximumRadialLdu,P.crownUnshiftedAxialRangeLdu[1]+caseHi]};
   // All added non-crown bodies and spinning source radii are separated
   // from the entire rotated casing/internal radial bound. Crown/gear is
   // the sole deliberate overlap (the separately sampled source window).
   const addedBoxes=added.map(p=>({id:p.id,box:spin.find(q=>q.id===p.id)?.box??boxes.get(p.id)}));
   if(addedBoxes.some(q=>q.box.min[0]<=P.maximumNonCrownRadialLdu+E||q.id!=='input-pinion'&&overlap(q.box,crown)))return fail('A new source part intrudes into the rotating case/crown envelope.');
   // Source root/middle triangle AABB corridor covers ALL source spins
   // within their X spans; only the two known round bore passages of the
   // stopped axle are deliberately exempt from solid-box intersection.
   const fixed=audit.records.filter(r=>!spinIds.has(r.id)),blockers=[];
   for(const f of fixed)for(const q of spin){
     if(!overlap(boxes.get(f.id),q.box))continue;
     if(f.id==='input-root'&&P.rootFrame.minimumSourceTriangleAabbSeparationLdu>0&&P.rootFrame.sweptPinionBoxLdu.min.every((n,i)=>i===0||q.box.min[i]>=n-E&&q.box.max[i]<=P.rootFrame.sweptPinionBoxLdu.max[i]+E))continue;
     if(f.id==='input-middle'&&frame.minimumSourceTriangleAabbSeparationLdu>0&&q.box.min[1]>=frame.boxLdu.min[1]-E&&q.box.max[1]<=frame.boxLdu.max[1]+E&&q.box.min[2]>=frame.boxLdu.min[2]-E&&q.box.max[2]<=frame.boxLdu.max[2]+E)continue;
     if(q.id==='input-shaft'&&bearings.some(b=>b.id===f.id&&b.boreInteriorRays===17))continue;
     blockers.push([f.id,q.id]);
   }
   if(blockers.length)return fail('A fixed source envelope blocks the full sampled input spin/axial corridor: '+blockers[0].join('/'));
   const groups=Object.fromEntries(parent.regularPlacements.filter(p=>!p.id.startsWith('common-')&&!/-fixed-/.test(p.id)&&!/-input$/.test(p.id)&&!/-input-stop-[01]$/.test(p.id)&&!/-diff-stop$/.test(p.id)).map(p=>[p.id,p.id.startsWith('left-')?'left':'right'])),
    kin={groups,pivots:{left:[0,0,0],right:[0,0,0]},wheelCentres:Object.fromEntries(['left','right'].map(s=>[s,raw.find(p=>p.id===s+'-wheel-rim').position])),joints:v.mates.filter(m=>!groups[m.shaft]&&groups[m.host]&&['free-rotation','keyed'].includes(m.type))},motion=M.sweep(raw,kin,[],limit);
   if(!motion.ok||['left','right'].some(s=>motion.sides[s].minDegrees!==-limit||motion.sides[s].maxDegrees!==limit)||audit.records.filter(r=>groups[r.id]).some(r=>spin.some(q=>Math.min(boxes.get(r.id).max[2],q.box.max[2])-Math.max(boxes.get(r.id).min[2],q.box.min[2])>E)))return fail('Prior independent carrier ranges or source lateral separation not retained.');
   const gearPhase=P.phaseMatrices.gear,shaftPhase=P.phaseMatrices.shaft,records=audit.records.map(r=>spinIds.has(r.id)?{...r,matrix:r.id==='input-shaft'?shaftPhase.slice():gearPhase.slice()}:r).concat(parent.sourceComponents.map(({boundsLdu,role,...r})=>r)),
    rotatedBounds=spin.map(q=>{const r=by.get(q.id),b=q.id==='input-shaft'?P.phaseBoundsLdu.shaft:q.id==='input-pinion'?P.phaseBoundsLdu.gear:cylindrical(-5,5,P.halfBush.maximumRadialLdu);return {id:r.id,modelId:r.modelId,boundsLdu:{min:b.min.map((n,i)=>round(n+r.position[i])),max:b.max.map((n,i)=>round(n+r.position[i]))}};});
   const summary={sign,beamHoles,stationaryConnections:fastening,retainedPriorMates:before.mates.length,parts:raw.length,diagnosticComponents:records.length,motion,shaftTravelLdu:shaftTravel,relativeGearTravelLdu:relativeGearTravel,absolutePinionCentreRangeLdu:globalGearRange,coverage,shaftKeyedSpanLdu:keyed,sourceNonCrownMinimumSeparationLdu:round(Math.min(...addedBoxes.map(q=>q.box.min[0]))-P.maximumNonCrownRadialLdu),sourceCrownClearanceBlockers:[],fixedSourceBlockers:blockers,sourceKeyRays:P.pinion.keyInteriorRays,sourceBearingRays:bearings.map(b=>b.boreInteriorRays),meshWindow:mesh,sourcePhaseDeg:P.pinion.phaseDeg,pinionInstalled:true,sourceMeshContinuousAccepted:false,physicalFitCertified:false};
   return {ok:true,summary,regularPlacements:raw,sourceComponents:parent.sourceComponents,records,rotatedBounds,cameras:B.cameras(raw)};
 }
 function generate({wheelDiameterMm=56,limit=20}={}){
   const parent=D.generateShifted({wheelDiameterMm,limit});if(parent.status!=='shifted-source-mesh-window-diagnostic')return {schema,status:'withheld',reason:'No accepted parent source window.',physicalFitCertified:false};
   const attempts=[];let chosen;
   for(const beamHoles of [7,9,11])for(const sign of [1,-1]){const q=evaluate(parent,sign,beamHoles,limit);attempts.push({beamHoles,sign,ok:q.ok,reason:q.reason??null});if(q.ok&&!chosen)chosen=q;}
   if(!chosen)return {schema,status:'withheld',reason:'No supported source pinion candidate survived.',attempts,physicalFitCertified:false};
   const ldr=['0 Technic Design Lab - SUPPORTED SOURCE PINION DIAGNOSTIC ONLY','0 '+scope,'0 55013 Philippe Hurbain; 32270 Marc Klein; official LDraw Parts Library, CC BY 4.0.','0 Neutral phases; separate geometry diagnostic, no assembly sequence or physical certification.',...chosen.records.flatMap(r=>['0 !TECHNIC_DIAGNOSTIC_ID '+r.id,'1 '+[r.colour,...r.position,...r.matrix,r.modelId+'.dat'].join(' ')])].join('\n')+'\n';
   return {schema,status:'nominal-supported-source-pinion-diagnostic',...chosen,attempts,ldr,physicalFitCertified:false,independentCADAccepted:false,scope};
 }
 return Object.freeze({schema,scope,generate});
});
