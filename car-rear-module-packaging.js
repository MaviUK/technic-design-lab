/* Target-specific conservative source-envelope placement of the *separate*
 * supported rear research module. No vehicle integration, drive acceptance,
 * physical fit, chassis modification or building sequence is inferred. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports,api=factory(local?require('./car-differential-input'):root.TechnicDifferentialInput,local?require('./car-differential-source-profile'):root.TechnicDifferentialSourceProfile,local?require('./car-differential-input-source-profile'):root.TechnicDifferentialInputSourceProfile,local?require('./car-rear-package-source-profile'):root.TechnicRearPackageSourceProfile,local?require('./car-differential-shifted-search'):root.TechnicDifferentialShiftedSearch,local?require('./car-packaging'):root.TechnicCarPackaging,local?require('./cad-native-parts'):root.TechnicCadNativeParts,local?require('./cad-bridge'):root.TechnicCadBridge,local?require('./connections'):root.TechnicConnections);
 if(local)module.exports=api;else root.TechnicRearModulePackaging=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(D,DP,IP,P,R,Pack,N,B,C){
 'use strict';
 const schema='technic-target-rear-module-packaging-v1',E=1e-7,round=x=>Math.round(x*1e6)/1e6||0,down=x=>Math.floor(x*1e6+1e-8)/1e6||0,up=x=>Math.ceil(x*1e6-1e-8)/1e6||0,
 scope='Separate source-bounds packaging research aligned to the rear axle midpoint and estimated ride height. Conservative AABBs, actual source spin radii, previously accepted nominal carrier angular interval and known axial stops. Overlaps are potential conflicts, not solid collision or contact evidence. No running differential, new mount, source solid sweep, physical fit, vehicle installation, purchase BOM or instructions.',
 policy=Object.freeze({orientations:['toward-front','toward-rear'],trackToleranceStuds:.5,carrierIntervalDeg:[-20,20],maxReportedConflictPairs:16,maxFrames:4});
 const copy=x=>JSON.parse(JSON.stringify(x)),box=(min,max)=>({min,max}),out=b=>box(b.min.map(down),b.max.map(up)),union=bs=>box([0,1,2].map(i=>Math.min(...bs.map(b=>b.min[i]))),[0,1,2].map(i=>Math.max(...bs.map(b=>b.max[i])))),
 span=b=>b.max.map((x,i)=>round(x-b.min[i])),hit=(a,b)=>a.min.every((v,i)=>Math.min(a.max[i],b.max[i])-Math.max(v,b.min[i])>E),
 ids=a=>[...new Set(a)].sort(),nativeToLocal=b=>box([b.min[0]/20,-b.max[1]/20,-b.max[2]/20],[b.max[0]/20,-b.min[1]/20,-b.min[2]/20]),
 toNative=b=>box([b.min[0]*20,-b.max[1]*20,-b.max[2]*20],[b.max[0]*20,-b.min[1]*20,-b.min[2]*20]);
 const moving=id=>/^(left|right)-/.test(id)&&!/-fixed-/.test(id)&&!/-input$/.test(id)&&!/-input-stop-[01]$/.test(id)&&!/-diff-stop$/.test(id),
 wheel=id=>/-wheel-(rim|tyre)$/.test(id),wheelInterface=id=>wheel(id)||/-output$/.test(id)||/-output-stop-/.test(id);
 function nativeBox(r){
   if(!N.parts[r.part])throw Error('Unmapped source '+r.part);
   const {center,size}=N.parts[r.part].boundsLdu,mid=r.position.map((n,i)=>n+r.matrix.slice(i*3,i*3+3).reduce((s,k,j)=>s+k*center[j],0)),half=mid.map((_,i)=>r.matrix.slice(i*3,i*3+3).reduce((s,k,j)=>s+Math.abs(k)*size[j]/2,0));
   return box(mid.map((n,i)=>n-half[i]),mid.map((n,i)=>n+half[i]));
 }
 // All extrema of a cos(theta)+b sin(theta) on a bounded interval.
 function trigRange(a,b,lo=-20,hi=20){
   const l=lo*Math.PI/180,h=hi*Math.PI/180,base=Math.atan2(b,a),angles=[l,h];
   for(let k=-2;k<=2;k++){const t=base+k*Math.PI;if(t>=l-E&&t<=h+E)angles.push(t);}
   const vals=angles.map(t=>a*Math.cos(t)+b*Math.sin(t));return [Math.min(...vals),Math.max(...vals)];
 }
 function sweep2D(b,lo=-20,hi=20){
   const xx=[],yy=[];for(const x of [b.min[0],b.max[0]])for(const y of [b.min[1],b.max[1]]){xx.push(...trigRange(x,-y,lo,hi));yy.push(...trigRange(y,x,lo,hi));}
   return out(box([Math.min(...xx),Math.min(...yy),b.min[2]],[Math.max(...xx),Math.max(...yy),b.max[2]]));
 }
 function diskSweep(center,r,z,articulate){
   const x=articulate?trigRange(center[0],-center[1]):[center[0],center[0]],y=articulate?trigRange(center[1],center[0]):[center[1],center[1]];
   return out(box([x[0]-r,y[0]-r,z[0]],[x[1]+r,y[1]+r,z[1]]));
 }
 function spinBox(p,r,expand){
   const a=p.axis.findIndex(n=>Math.abs(n)===1),sign=p.axis[a],lo=p.position[a]+Math.min(...r.axialSpanLdu.map(n=>n*sign/20))-expand,hi=p.position[a]+Math.max(...r.axialSpanLdu.map(n=>n*sign/20))+expand,rad=r.maximumRadialLdu/20;
   if(a===2)return diskSweep(p.position,rad,[lo,hi],moving(p.id));
   if(a!==0||moving(p.id))throw Error('Unexpected rotating part axis in source module.');
   return out(box([lo,p.position[1]-rad,p.position[2]-rad],[hi,p.position[1]+rad,p.position[2]+rad]));
 }
 const cache=new Map();
 function model(wheelDiameterMm){
   if(cache.has(wheelDiameterMm))return cache.get(wheelDiameterMm);
   const d=D.generate({wheelDiameterMm});if(d.status!=='nominal-supported-source-pinion-diagnostic')throw Error(d.reason??'Source module withheld.');
   const shifted=R.search().selected.proof,caseRange=shifted.caseShiftRangeLdu,shaftFloat=Math.max(...shifted.vertices.flatMap(v=>[Math.abs(v.negativeShaftShiftLdu),Math.abs(v.positiveShaftShiftLdu)]))/20,
    inputFloat=Math.max(...d.summary.shaftTravelLdu.map(Math.abs))/20,pinionFloat=inputFloat+Math.max(...d.summary.relativeGearTravelLdu.map(Math.abs))/20,
    rotated=new Map(d.rotatedBounds.map(r=>[r.id,r.boundsLdu])),source=new Map(d.sourceComponents.map(r=>[r.id,r.boundsLdu])),by=new Map(d.regularPlacements.map(p=>[p.id,p])),
    shapes=d.records.map(r=>{
      const p=by.get(r.id),exact=rotated.get(r.id)??source.get(r.id)??nativeBox(r),neutral=out(nativeToLocal(exact));
      let swept;
      if(p){
        const base=P.parts[p.part],q=base&&p.part==='4265c'?{...base,maximumRadialLdu:Math.max(base.maximumRadialLdu,IP.halfBush.maximumRadialLdu)}:base,extra=r.id==='input-pinion'?pinionFloat:r.id==='input-shaft'||/^input-.*-stop$/.test(r.id)?inputFloat:/-(input|input-stop-[01]|diff-stop)$/.test(r.id)?shaftFloat:0;
        swept=q?spinBox(p,q,extra):moving(r.id)?sweep2D(neutral):neutral;
      }else{
        const role=r.id.replace(/^differential-/,''),native=DP.records.find(q=>q.id===role),radius=role==='crown'?IP.crownMaximumRadialLdu:IP.nonCrownRadialLdu.find(q=>q.id===role)?.radiusLdu;
        if(!native||!Number.isFinite(radius))throw Error('Unknown differential source component in packaging.');
        const z=role.startsWith('planet-')?[-1.00002*P.parts['6589'].maximumRadialLdu,1.00002*P.parts['6589'].maximumRadialLdu]:[native.boundsLdu.min[2],native.boundsLdu.max[2]];
        swept=out(nativeToLocal(box([-radius,-radius,z[0]+caseRange[0]],[radius,radius,z[1]+caseRange[1]])));
      }
      // Source sweep must contain the actual recorded neutral pose including
      // phase-aware input gear and flange bounds.
      if(neutral.min.some((n,i)=>n<swept.min[i]-2e-6||neutral.max[i]>swept.max[i]+2e-6))throw Error('Source sweep misses neutral record '+r.id);
      return {id:r.id,modelId:r.modelId,neutral,swept,moving:moving(r.id),wheel:wheel(r.id),wheelInterface:wheelInterface(r.id)};
    }),
    centres=d.regularPlacements.filter(p=>/-wheel-rim$/.test(p.id)).map(p=>p.position.slice()),sourceBounds=out(union(shapes.map(q=>q.swept))),nominalBounds=out(union(d.regularPlacements.flatMap(p=>{const a=C.place(p);return [...(a.rod?[a.rod.box]:[]),...a.cells.map(c=>c.box)];}))),
    bounds=out(union([sourceBounds,nominalBounds]));
   const zone=id=>id.startsWith('differential-')?'differential-core':id.startsWith('common-')?'stationary-cradle':!(/^(left|right)-/.test(id))?'input-support':wheelInterface(id)?'wheel-output-interface':moving(id)?'moving-carriers':'fixed-output-support';
   const groups=Object.fromEntries([...new Set(shapes.map(q=>zone(q.id)))].map(k=>{const selected=shapes.filter(q=>zone(q.id)===k),b=out(union(selected.map(q=>q.swept)));return [k,{parts:selected.length,sourceLateralIntervalStuds:[b.min[2],b.max[2]],sourceLateralSpanStuds:round(b.max[2]-b.min[2])}];}));
   const m={d,shapes,centres,bounds,sourceBounds,nominalBounds,groups,trackStuds:round(Math.abs(centres[0][2]-centres[1][2])),sourceComponentCount:shapes.length,physicalFitCertified:false};
   cache.set(wheelDiameterMm,m);return m;
 }
 function transformFor(target,plan,orientation,m){
   const w=plan?.wheelProposal,a=plan?.dimensions?.axlesStuds;
   if(!['left','right'].includes(target?.frontEnd)||!Array.isArray(a)||a.length!==2||!Array.isArray(w?.centres)||w.centres.length!==4||w.centres.some(c=>!Array.isArray(c)||c.length!==3||!c.every(Number.isFinite)))throw Error('A reviewed target and four wheel centres are required.');
   const front=target.frontEnd==='left'?a[0]:a[1],rear=target.frontEnd==='left'?a[1]:a[0],pair=w.centres.filter(c=>Math.abs(c[0]-rear)<E).sort((a,b)=>a[2]-b[2]),other=w.centres.filter(c=>Math.abs(c[0]-front)<E);
   if(pair.length!==2||other.length!==2||Math.abs(pair[0][1]-pair[1][1])>E||pair[1][2]<=pair[0][2])throw Error('Two aligned rear wheel centres required.');
   const forward=front<rear?-1:1,sign=orientation==='toward-front'?forward:-forward,localMid=m.centres[0].map((n,i)=>(n+m.centres[1][i])/2),targetMid=pair[0].map((n,i)=>(n+pair[1][i])/2);
   if(!policy.orientations.includes(orientation))throw Error('Unknown rear module orientation.');
   const translate=[targetMid[0]-sign*localMid[0],targetMid[1]-localMid[1],targetMid[2]-sign*localMid[2]];
   return {orientation,sign,translate:translate.map(round),rearAxleX:rear,frontAxleX:front,targetMid,targetTrack:round(pair[1][2]-pair[0][2])};
 }
 function shiftBox(b,t){const f=[t.sign,1,t.sign],l=b.min.map((n,i)=>Math.min(n*f[i],b.max[i]*f[i])+t.translate[i]),h=b.max.map((n,i)=>Math.max(n*f[i],b.min[i]*f[i])+t.translate[i]);return out(box(l,h));}
 function conflicts(shapes,obstacles){
   let pairs=0;const members=[],obstacleIds=[],examples=[];
   for(const a of shapes)for(const b of obstacles)if(hit(a.box,b.box)){pairs++;members.push(a.id);obstacleIds.push(b.id);if(examples.length<policy.maxReportedConflictPairs)examples.push([a.id,b.id]);}
   return {pairs,sourceIds:ids(members),obstacleIds:ids(obstacleIds),examples};
 }
 function frameIntervention(frame,potential){
   const blocked=new Set(potential.obstacleIds),remaining=frame.raw.filter(p=>!blocked.has(p.id)),removedMates=frame.validation.mates.filter(m=>blocked.has(m.shaft)||blocked.has(m.host)).length,
    v=remaining.length?C.validateAssembly(remaining):null;
   return {conflictingOriginalParts:blocked.size,originalMateCount:frame.validation.mates.length,affectedOriginalMates:removedMates,retainedPartCount:remaining.length,
     retainedComponents:v?.components.length??0,remainingNominalConnectionsValid:!!v?.ok,remainingSingleConnectedAssembly:!!v?.ok&&v.components.length===1,
     hypotheticalOnly:true,physicalFitCertified:false};
 }
 function assess(target,plan,pack){
   const diameter=plan?.wheelProposal?.diameterMm;
   if(![56,81.6].includes(diameter))return {schema,status:'unavailable',reason:'Mapped 56 or 81.6 mm wheel package required.',candidates:[],physicalFitCertified:false,vehicleInstalled:false};
   if(!target?.grid?.cells||!target.dimensions||!Array.isArray(target.sections)||!Array.isArray(pack?.packages)||!Array.isArray(pack?.candidates)||pack.target!==target)throw Error('Original target and its existing package study required.');
   if(!Number.isFinite(plan.wheelProposal.widthStuds)||plan.wheelProposal.widthStuds<=0||!Number.isFinite(target.dimensions.widthStuds)||target.dimensions.widthStuds<=0||!Number.isFinite(target.dimensions.lengthStuds)||target.dimensions.lengthStuds<=0)throw Error('Valid target width and tyre dimensions required.');
   const m=model(diameter),width=span(m.bounds)[2],sourceWidth=span(m.sourceBounds)[2],nominalWidth=span(m.nominalBounds)[2],vehicleWidth=target.dimensions.widthStuds,
     rear=target.frontEnd==='left'?plan.dimensions.axlesStuds[1]:plan.dimensions.axlesStuds[0],section=target.sections.filter(s=>Math.abs(s.x-rear)<=.5+E),rearHullWidth=section.length?Math.min(...section.map(s=>s.widthStuds??0)):null,
     wheels=pack.packages[0]?.wheelReservations??[],frames=pack.candidates.filter(f=>f.placements?.length).slice(0,policy.maxFrames).map(f=>{const a=B.audit(f.placements);if(!a.complete)throw Error('Existing frame source mapping incomplete.');return {id:f.id,packageId:f.packageId,parts:f.placements.length,raw:f.placements,validation:C.validateAssembly(f.placements),shapes:a.records.map(r=>({id:r.id,box:out(nativeToLocal(nativeBox(r)))}))};}),
     candidates=policy.orientations.map(orientation=>{
       const t=transformFor(target,plan,orientation,m),shapes=m.shapes.map(r=>({...r,box:shiftBox(r.swept,t)})),body=shapes.filter(q=>!q.wheelInterface),fullBounds=shiftBox(m.bounds,t),bodyBounds=out(union(body.map(a=>a.box))),
        trackError=round(m.trackStuds-t.targetTrack),sideOffset=round(Math.abs(trackError)/2),widthMargin=round(vehicleWidth-width),lateralPlacementMargin=round(Math.min(fullBounds.min[2]+vehicleWidth/2,vehicleWidth/2-fullBounds.max[2])),longitudinalMargin=round(Math.min(fullBounds.min[0],target.dimensions.lengthStuds-fullBounds.max[0])),
        targetWheelCentres=plan.wheelProposal.centres.filter(c=>c[0]===rear).sort((a,b)=>a[2]-b[2]),actualWheelCentres=m.centres.map(c=>[t.sign*c[0]+t.translate[0],c[1]+t.translate[1],t.sign*c[2]+t.translate[2]]).map(c=>c.map(round)).sort((a,b)=>a[2]-b[2]),
        hull=body.map(a=>({id:a.id,...Pack.hullBox(target,a.box,true)})),outside=hull.filter(q=>!q.inside),
        frontWheels=wheels.filter(w=>Math.abs((w.box.min[0]+w.box.max[0])/2-rear)>E),rearWheels=wheels.filter(w=>Math.abs((w.box.min[0]+w.box.max[0])/2-rear)<=E),
        frontWheelConflicts=conflicts(shapes,frontWheels),rearWheelNeighbours=conflicts(body,rearWheels),
        packageChecks=pack.packages.map(p=>{
          const zones=p.zones.filter(z=>z.status==='reserved'),rearZones=zones.filter(z=>z.id==='rear-drive'||z.id.startsWith('rear-suspension')),other=zones.filter(z=>!rearZones.includes(z)&&z.id!=='transmission'),transmission=zones.filter(z=>z.id==='transmission');
          return {packageId:p.id,otherReservedConflicts:conflicts(body,other),rearBayOverlap:conflicts(body,rearZones),transmissionInterfaceOverlap:conflicts(body,transmission),
            existingFrames:frames.filter(f=>f.packageId===p.id).map(f=>{const potentialIntersections=conflicts(shapes,f.shapes);return {frameId:f.id,parts:f.parts,potentialIntersections,dependencyImpact:frameIntervention(f,potentialIntersections)};})};
        }),
        reasons=[];
       if(widthMargin<0)reasons.push('Source/nominal module wider than target.');
       if(widthMargin>=0&&lateralPlacementMargin<0)reasons.push('The source envelope falls outside the lateral target extent at the required axle midpoint.');
       if(longitudinalMargin<0)reasons.push('The source envelope extends beyond the longitudinal target extent.');
       if(Math.abs(trackError)>policy.trackToleranceStuds)reasons.push('Rear wheel track mismatch exceeds 0.5L.');
       if(outside.length)reasons.push('Conservative non-wheel source envelopes extend outside estimated body hull.');
       if(bodyBounds.min[1]<0)reasons.push('Non-wheel module extends below target ground plane.');
       if(frontWheelConflicts.pairs)reasons.push('Source module sweep overlaps a front wheel reservation.');
       if(rearWheelNeighbours.pairs)reasons.push('Source module body envelopes overlap rear wheel reservations.');
       const targetHalfTrack=t.targetTrack/2,tyreHalf=plan.wheelProposal.widthStuds/2,allowance=Pack.policy.wheelLateralAllowanceStuds,
         targetInnerTyreFace=round(targetHalfTrack-tyreHalf),reservedInnerFace=round(targetInnerTyreFace-allowance),
         caseSpan=m.groups['differential-core'].sourceLateralIntervalStuds,caseHalf=Math.max(...caseSpan.map(Math.abs)),
         bodyHalf=Math.max(...body.map(q=>Math.max(Math.abs(q.box.min[2]-t.targetMid[2]),Math.abs(q.box.max[2]-t.targetMid[2])))),
         lateralBudget={targetHalfTrackStuds:targetHalfTrack,targetInnerTyreFaceStuds:targetInnerTyreFace,reservedInnerTyreFaceStuds:reservedInnerFace,
           centralDifferentialHalfSpanStuds:caseHalf,remainingLateralSpaceBeyondCasePerSideStuds:round(reservedInnerFace-caseHalf),
           nonWheelSourceHalfSpanStuds:round(bodyHalf),minimumNonWheelLateralCompactionPerSideStuds:round(Math.max(0,bodyHalf-reservedInnerFace))};
       const packageRows=packageChecks.map(p=>({packageId:p.packageId,screenClear:!p.otherReservedConflicts.pairs&&p.existingFrames.some(f=>!f.potentialIntersections.pairs),existingFrames:p.existingFrames.length}));
       if(!packageRows.some(p=>p.screenClear))reasons.push('No existing frame/package avoids all conservative non-rear reservation and chassis overlaps.');
       if(target.summary?.status!=='three-axis-estimate')reasons.push('Target depth evidence is provisional.');
       return {id:orientation,orientation,transform:t,status:reasons.length?'geometry-withheld':'geometry-envelope-option-only',reasons,targetWheelCentres,actualWheelCentres,trackErrorStuds:trackError,sideWheelCentreOffsetStuds:sideOffset,widthMarginStuds:widthMargin,lateralPlacementMarginStuds:lateralPlacementMargin,longitudinalPlacementMarginStuds:longitudinalMargin,
         minimumPerSideCompactionStuds:round(Math.max(0,-widthMargin/2,trackError/2)),requiredPerSideWideningStuds:round(Math.max(0,-trackError/2)),
         lateralBudget,bodyEnvelopeScreenPassed:widthMargin>=0&&lateralPlacementMargin>=0&&longitudinalMargin>=0&&Math.abs(trackError)<=policy.trackToleranceStuds&&!outside.length&&bodyBounds.min[1]>=0&&!frontWheelConflicts.pairs,sourceSweepBounds:fullBounds,nonWheelSweepBounds:bodyBounds,nonWheelGroundClearanceStuds:round(bodyBounds.min[1]),outsideHullPartIds:outside.map(q=>q.id),hullSamples:hull.reduce((n,q)=>n+q.samples,0),outsideHullSamples:hull.reduce((n,q)=>n+q.outside,0),frontWheelConflicts,rearWheelNeighbours,packageChecks,packageRows,sourceParts:shapes.length,
         differentialMotionAccepted:false,vehicleInstalled:false,physicalFitCertified:false};
     });
   const ranked=candidates.slice().sort((a,b)=>a.reasons.length-b.reasons.length||a.outsideHullPartIds.length-b.outsideHullPartIds.length||a.outsideHullSamples-b.outsideHullSamples||a.id.localeCompare(b.id));
   return {schema,status:candidates.some(c=>c.status==='geometry-envelope-option-only')?'geometry-envelope-option-only':'withheld',wheelDiameterMm:diameter,sourceParts:m.sourceComponentCount,moduleTrackStuds:m.trackStuds,moduleWidthStuds:width,sourceWidthStuds:sourceWidth,nominalWidthStuds:nominalWidth,targetWidthStuds:vehicleWidth,rearHullWidthStuds:rearHullWidth,localSourceSweepBounds:copy(m.sourceBounds),localCombinedBounds:copy(m.bounds),sourceLateralGroups:copy(m.groups),preferredResearchOrientation:ranked[0].id,candidates,scope,physicalFitCertified:false,vehicleInstalled:false,differentialMotionAccepted:false};
 }
 function overlay(target,plan,pack,orientation,frameId){
   const report=assess(target,plan,pack),candidate=report.candidates.find(c=>c.id===orientation),frame=pack.candidates.find(c=>c.id===frameId&&c.placements?.length);if(!candidate||!frame)throw Error('Choose a reported orientation and original frame.');
   const m=model(report.wheelDiameterMm),t=candidate.transform,phase=new Map(m.shapes.map(q=>[q.id,q.neutral])),sign=[t.sign,1,t.sign],
    offset=[t.translate[0]*20,-t.translate[1]*20,-t.translate[2]*20],regular=B.audit(frame.placements);
   if(!regular.complete)throw Error('Frame source mapping incomplete.');
   const records=regular.records.map(r=>({...r,id:'frame-'+r.id,colour:'72',boundsLdu:out(nativeBox(r))})).concat(m.d.records.map(r=>({...r,id:'module-'+r.id,colour:wheel(r.id)?(r.id.endsWith('tyre')?'0':'71'):'14',position:r.position.map((v,i)=>round(v*sign[i]+offset[i])),matrix:r.matrix.map((v,i)=>round(v*sign[Math.floor(i/3)])),boundsLdu:out(toNative(shiftBox(phase.get(r.id),t)))})));
   const ldr=['0 Technic Design Lab - TARGET REAR MODULE COLLISION RESEARCH OVERLAY ONLY','0 NOT FOR ASSEMBLY OR PURCHASE. Existing frame and separate unsupported moving-drive research module may overlap.','0 '+scope,'0 Source reference components supplied by the official LDraw Parts Library, CC BY 4.0; original source contributors retained.',...records.flatMap(r=>['0 !TECHNIC_DIAGNOSTIC_ID '+r.id,'1 '+[r.colour,...r.position,...r.matrix,r.modelId+'.dat'].join(' ')])].join('\n')+'\n';
   return {schema,status:'source-research-overlay',orientation,frameId,report,candidate,framePartCount:regular.records.length,modulePartCount:m.d.records.length,records,ldr,vehicleInstalled:false,physicalFitCertified:false,scope};
 }
 // Return only copied, immutable evidence from the cache to callers.
 function envelopes(wheelDiameterMm){const m=model(wheelDiameterMm);return JSON.parse(JSON.stringify({shapes:m.shapes,centres:m.centres,bounds:m.bounds,sourceBounds:m.sourceBounds,nominalBounds:m.nominalBounds,groups:m.groups,trackStuds:m.trackStuds,physicalFitCertified:false}));}
 return Object.freeze({schema,policy,scope,assess,overlay,envelopes,trigRange,sweep2D,diskSweep,transformFor,shiftBox});
});
