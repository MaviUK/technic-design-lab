// Original parallel-link orbit and source axle-route co-design.
// Proposed anchor planes are not attached to the vehicle or cradle.
(function(root,factory){const l=typeof module==='object'&&module.exports,p=factory(l?require('./car-articulated-pinion-bridge'):root.TechnicArticulatedPinionBridge,l?require('./car-articulated-joint-source-profile'):root.TechnicArticulatedJointSourceProfile,l?require('./car-articulated-support-stations'):root.TechnicArticulatedSupportStations,l?require('./cad-native-parts'):root.TechnicCadNativeParts,l?require('./car-articulated-joint-kinematics'):root.TechnicArticulatedJointKinematics,l?require('./car-articulated-drive-search'):root.TechnicArticulatedDriveSearch);if(l)module.exports=p;else root.TechnicArticulatedLinkPath=p;})(typeof globalThis!=='undefined'?globalThis:this,function(C,P,B,N,K,A){
 'use strict';
 const schema='technic-parallel-link-route-v1',scope='Equal-length parallel links with real straight-beam hole separations and frictionless pin source coupons. Exact circular wheel path and conservative double-universal shaft insertion over the complete ideal path. Anchor-plane targets are unmounted; no spring, travel stops, continuous source running fit, chassis or physical assembly accepted.',
 E=1e-7,r=x=>Math.round(x*1e6)/1e6||0,up=x=>Math.ceil(x*1e6-1e-9)/1e6||0,down=x=>Math.floor(x*1e6+1e-9)/1e6||0,copy=x=>JSON.parse(JSON.stringify(x)),policy=Object.freeze({fixedBearingOffsetsLdu:[-20,-10,-5,0,5,10,20,30,40],wheelBearingOffsetsLdu:[-20,-10,-5,0,5,10,20],verticalPivotSeparationLdu:40,minimumAxialClearanceLdu:.5,maximumSourceRouteBendDeg:20}),
 links=Object.freeze([{id:'32316',lengthStuds:5,spanLdu:80},{id:'32524',lengthStuds:7,spanLdu:120},{id:'40490',lengthStuds:9,spanLdu:160},{id:'32525',lengthStuds:11,spanLdu:200},{id:'41239',lengthStuds:13,spanLdu:240},{id:'32278',lengthStuds:15,spanLdu:280}]),cache=new Map();
 function orbit(radius,gap,h){
   if(![radius,gap,h].every(Number.isFinite)||radius<=0||gap<=0||h<0||h>=radius)return null;
   const z=Math.sqrt(radius*radius-h*h),inward=radius-z,endGap=gap-inward;if(endGap<=0)return null;
   const d=Math.hypot(endGap,h),dmin=Math.min(gap,d),dmax=Math.max(gap,d);
   // distance^2 = gap^2 + 2*(radius-gap)*(radius-sqrt(radius^2-h^2)).
   // Thus its extrema on the symmetric interval are the centre/endpoints.
   return {radiusLdu:radius,neutralPivotGapLdu:gap,verticalTravelEachWayLdu:h,maximumInwardLdu:up(inward),minimumPivotDistanceLdu:down(dmin),maximumPivotDistanceLdu:up(dmax),maximumBendDeg:up(Math.atan2(h,endGap)*180/Math.PI),maximumArmAngleDeg:up(Math.asin(h/radius)*180/Math.PI),distanceExtremum:radius===gap?'constant':radius>gap?'extension':'compression',parallelAxesByGeometry:true,continuousIdealPath:true,sourceMotionAccepted:false};
 }
 function pose(radius,h){if(!Number.isFinite(radius)||!Number.isFinite(h)||Math.abs(h)>=radius||radius<=0)throw Error('Invalid ideal parallel-link excursion.');const z=Math.sqrt(radius*radius-h*h);return {verticalLdu:h,separationLdu:z,inwardLdu:radius-z,angleDeg:Math.asin(h/radius)*180/Math.PI};}
 function stations(inner,outer,span){const a=[];for(const f of policy.fixedBearingOffsetsLdu)for(const w of policy.wheelBearingOffsetsLdu)if(Math.abs(outer+w-inner-f-span)<E)a.push({fixedAnchorTargetLdu:r(inner+f),movingAnchorTargetLdu:r(outer+w),fixedBearingOffsetLdu:f,movingBearingOffsetLdu:w,offsetCostLdu:Math.abs(f)+Math.abs(w),actualAttachmentAccepted:false});
   return a.sort((a,b)=>a.offsetCostLdu-b.offsetCostLdu||Math.abs(a.movingBearingOffsetLdu)-Math.abs(b.movingBearingOffsetLdu)||a.fixedAnchorTargetLdu-b.fixedAnchorTargetLdu);}
 function shafts(t){
   const socket=P.socketProfiles['62520'],reach=socket.mouthLdu,max=socket.maximumProvisionalInsertionLdu,min=A.policy.minimumFullKeyInsertionLdu+A.policy.ordinaryAxleTipChamferReserveLdu,bodyGap=t.minimumPivotDistanceLdu-2*reach;if(bodyGap<A.policy.minimumSeparateBodyGapLdu-E||t.maximumBendDeg>policy.maximumSourceRouteBendDeg+E)return [];
   const a=[];for(const shaft of P.shafts){
     const sumMin=shaft.sourceLengthLdu-(t.maximumPivotDistanceLdu-2*reach),sumMax=shaft.sourceLengthLdu-(t.minimumPivotDistanceLdu-2*reach),lo=Math.max(min,sumMax-max),hi=Math.min(max,sumMin-min);
     if(lo>hi+E)continue;
     const fixed=[lo,hi,(lo+hi)/2];for(let n=Math.ceil(lo*4-E);n<=Math.floor(hi*4+E);n++)fixed.push(n/4);
     for(const n of fixed){const s0=sumMin-n,s1=sumMax-n,kf=B.keyInsertion(shaft.id,n,'negative'),ks=B.keyInsertion(shaft.id,s0,'positive');if(!kf.meetsUninterruptedPolicy||!ks.meetsUninterruptedPolicy)continue;
       a.push({part:shaft.id,lengthStuds:shaft.nominalLengthStuds,sourceLengthLdu:shaft.sourceLengthLdu,fixedInsertionLdu:r(n),slidingRangeLdu:[r(s0),r(s1)],requiredPlungeLdu:up(s1-s0),fixedContinuousKeyLdu:kf.longestUninterruptedFullKeyLdu,slidingMinimumContinuousKeyLdu:ks.longestUninterruptedFullKeyLdu,minimumMiddleBodyGapLdu:r(bodyGap),marginLdu:r(Math.min(n-min,max-n,s0-min,max-s1,bodyGap-A.policy.minimumSeparateBodyGapLdu,kf.longestUninterruptedFullKeyLdu-A.policy.minimumFullKeyInsertionLdu,ks.longestUninterruptedFullKeyLdu-A.policy.minimumFullKeyInsertionLdu)),plungeMechanismAccepted:false});
     }
   }return a.sort((a,b)=>b.marginLdu-a.marginLdu||a.lengthStuds-b.lengthStuds||a.fixedInsertionLdu-b.fixedInsertionLdu);
 }
 function side(q,link,h){const a=stations(q.inner.support.centreLdu,q.outer.support.centreLdu,link.spanLdu),t=orbit(link.spanLdu,q.neutralPivotGapLdu,h);if(!a.length||!t)return null;const s=shafts(t);if(!s.length)return null;return {anchor:a[0],anchorAlternatives:a.length,orbit:t,shaft:s[0],shaftOptions:s.length,priorIdealPlungeLdu:q.requiredPlungeLdu,priorIdealBendDeg:q.maximumBendDeg,physicalFitCertified:false};}
 function assess(options={}){
   const key=[options.wheelDiameterMm,options.trackStuds,options.verticalTravelEachWayStuds??.75].join(':');if(cache.has(key))return copy(cache.get(key));
   const p=C.assess(options),attempts=[],a=[],h=20*(options.verticalTravelEachWayStuds??.75);
   for(const q of p.alternatives)for(const link of links){const n=side(q.base.layout.selected.negative,link,h),s=side(q.base.layout.selected.positive,link,h);
     if(!n||!s){attempts.push({cradle:q.id,link:link.id,status:'withheld',reason:'No paired target anchor planes or shaft/key route with the exact circular path.'});continue;}
     const inward=Math.max(n.orbit.maximumInwardLdu,s.orbit.maximumInwardLdu),priorWheelGap=Math.min(...q.base.sourceBounds.rows.map(x=>x.wheelHardwareGapLdu),...q.newBounds.map(x=>x.wheelHardwareGapLdu)),wheelGap=down(priorWheelGap-inward);
     if(wheelGap<policy.minimumAxialClearanceLdu-E){attempts.push({cradle:q.id,link:link.id,status:'withheld',reason:'Inward wheel travel enters the conservative fixed hardware screen.'});continue;}
     const margin=r(Math.min(n.shaft.marginLdu,s.shaft.marginLdu,wheelGap-policy.minimumAxialClearanceLdu)),row={id:q.id+'/parallel-'+link.id,cradle:q.id,link,negative:n,positive:s,minimumCombinedShaftAndWheelMarginLdu:margin,maximumInwardLdu:inward,maximumTrackReductionLdu:up(2*inward),minimumFixedWheelEnvelopeGapLdu:wheelGap,maximumBendDeg:Math.max(n.orbit.maximumBendDeg,s.orbit.maximumBendDeg),maximumPlungeLdu:Math.max(n.shaft.requiredPlungeLdu,s.shaft.requiredPlungeLdu),anchorOffsetCostLdu:n.anchor.offsetCostLdu+s.anchor.offsetCostLdu,actualAttachmentAccepted:false,vehicleInstalled:false,physicalFitCertified:false};a.push(row);attempts.push({cradle:q.id,link:link.id,status:'ideal-orbit-route',reason:null});
   }
   a.sort((a,b)=>a.anchorOffsetCostLdu-b.anchorOffsetCostLdu||b.minimumCombinedShaftAndWheelMarginLdu-a.minimumCombinedShaftAndWheelMarginLdu||a.maximumPlungeLdu-b.maximumPlungeLdu||a.id.localeCompare(b.id));
   const out={schema,scope,policy,status:a.length?'unmounted-ideal-link-path-research':'withheld',attempts,candidates:a.length,selected:a[0]??null,alternatives:a.slice(0,12),sourceMotionAccepted:false,actualAttachmentAccepted:false,vehicleInstalled:false,physicalFitCertified:false};cache.set(key,out);return copy(out);
 }
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],mat=(a,b,c)=>a.map((v,i)=>[v,b[i],c[i]]).flat(),add=(a,b)=>a.map((v,i)=>v+b[i]),precision=x=>Math.round(x*1e8)/1e8||0;
 function coupon(part,h=0){
   const link=links.find(x=>x.id===part);if(!link)throw Error('Choose an actual mapped round-hole straight beam.');const radius=link.spanLdu,t=pose(radius,h),z=t.separationLdu,dir=[0,h/radius,z/radius],axis=[1,0,0],vertical=[0,1,0],ys=policy.verticalPivotSeparationLdu/2;
   const beam=(id,modelId,p,d)=>{const n=N.parts[modelId],U=mat(d,cross(axis,d),axis);return {id,modelId,position:add(p,K.mv(U,n.offset)).map(precision),matrix:K.mm(U,n.matrix).map(precision),colour:'7'};},pin=(id,p)=>{const n=N.parts['3673'],U=mat([0,1,0],[0,0,1],axis);return {id,modelId:n.modelId,position:p.map(precision),matrix:K.mm(U,n.matrix).map(precision),colour:'0'};};
   const records=[beam('fixed','32523',[0,-ys,0],vertical),beam('moving','32523',[0,-ys+h,z],vertical),beam('upper',part,[20,-ys,0],dir),beam('lower',part,[20,ys,0],dir),pin('fu',[10,-ys,0]),pin('fl',[10,ys,0]),pin('mu',[10,-ys+h,z]),pin('ml',[10,ys+h,z])],
    mates=[['fu','fixed'],['fu','upper'],['fl','fixed'],['fl','lower'],['mu','moving'],['mu','upper'],['ml','moving'],['ml','lower']].map(q=>q.sort()),faces=[['fixed','upper'],['fixed','lower'],['moving','upper'],['moving','lower']].map(q=>q.sort()),
    ldr=['0 Technic Design Lab - SOURCE FOUR-BAR LINKAGE COUPON','0 NOT FOR ASSEMBLY OR PURCHASE. Independently posed research linkage, not installed in vehicle.','0 '+scope,'0 Individual official LDraw source components, CC BY 4.0.',...records.flatMap(p=>['0 !TECHNIC_DIAGNOSTIC_ID '+p.id,'1 '+[p.colour,...p.position,...p.matrix,p.modelId+'.dat'].join(' ')])].join('\n')+'\n';
   return {schema,link,pose:t,records,mates,faces,ldr,actualAttachmentAccepted:false,sourceMotionAccepted:false,vehicleInstalled:false,physicalFitCertified:false};
 }
 return Object.freeze({schema,scope,policy,links,orbit,pose,stations,shafts,assess,coupon});
});
