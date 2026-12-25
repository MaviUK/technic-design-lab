/* Compact original alternative to the geared swing carrier. A finite
 * axial-route search and analytic ideal parallel-wheel travel geometry;
 * source socket/shaft/rim dimensions, not a connected or running axle. */
(function(root,factory){const local=typeof module==='object'&&module.exports,p=factory(local?require('./car-articulated-joint-source-profile'):root.TechnicArticulatedJointSourceProfile,local?require('./car-differential-shifted-search'):root.TechnicDifferentialShiftedSearch,local?require('./car-differential-source-profile'):root.TechnicDifferentialSourceProfile,local?require('./car-articulated-joint-kinematics'):root.TechnicArticulatedJointKinematics,local?require('./cad-native-parts'):root.TechnicCadNativeParts);if(local)module.exports=p;else root.TechnicArticulatedDriveSearch=p;})(typeof globalThis!=='undefined'?globalThis:this,function(P,R,D,K,N){
 'use strict';
 const schema='technic-source-articulated-drive-route-search-v1',scope='Geometry-only alternative to the paired geared cage. Real pinned source component lengths, sampled key corridors, conservative rim cavity axial bound and an analytic parallel wheel vertical path. A proposed telescoping key is not a working plunge joint. No source joint running-clearance, keyed differential fit, mounts, springs, vehicle insertion, purchase inventory or physical buildability accepted.',
  E=1e-7,r=x=>Math.round(x*1e6)/1e6||0,up=x=>Math.ceil(x*1e6-1e-9)/1e6||0,policy=Object.freeze({stepLdu:.5,minimumFullKeyInsertionLdu:10,ordinaryAxleTipChamferReserveLdu:2,maximumBendDeg:20,caseBodyReserveLdu:5,minimumSeparateBodyGapLdu:.5,outerRetentionReserveLdu:10,outerTyreEdgeReserveLdu:.5,defaultVerticalTravelEachWayStuds:.75,maxReportedPairsPerTopology:4}),
  families=[{id:'universal-3l',socket:'62520',kind:'separate-shafts'}, {id:'cv-4.8',socket:'32494',female:'92906',kind:'integral-middle-stem'}, {id:'cv-8',socket:'52731',female:'52730',kind:'integral-middle-stem'}],
  copy=x=>JSON.parse(JSON.stringify(x)),grid=(lo,hi)=>{const a=Math.ceil((lo-E)/policy.stepLdu),b=Math.floor((hi+E)/policy.stepLdu);return Array.from({length:Math.max(0,b-a+1)},(_,i)=>r((a+i)*policy.stepLdu));};
 function best(a,b){if(!a)return b;if(!b)return a;return b.marginLdu>a.marginLdu+E||Math.abs(b.marginLdu-a.marginLdu)<=E&&(b.maxBendDeg<a.maxBendDeg-E||Math.abs(b.maxBendDeg-a.maxBendDeg)<=E&&b.neutralPivotGapLdu<a.neutralPivotGapLdu-E)?b:a;}
 function travel(gap,h){if(![gap,h].every(Number.isFinite)||gap<=0||h<0)throw Error('Positive lateral pivot gap and finite nonnegative vertical excursion required.');return {minimumPivotDistanceLdu:r(gap),maximumPivotDistanceLdu:up(Math.hypot(gap,h)),maximumBendDeg:up(Math.atan2(h,gap)*180/Math.PI),continuousIdealPath:true};}
 function wheelStations(f,wheel,c,constraints){
   const socket=P.socketProfiles[f.socket],reach=socket.mouthLdu,minInsertion=policy.minimumFullKeyInsertionLdu+policy.ordinaryAxleTipChamferReserveLdu,maxInsertion=socket.maximumProvisionalInsertionLdu,hub=wheel.keyedBoreSpanLdu.map(n=>n+c),corridor=wheel.centralCorridors.find(q=>q.radiusLdu>=P.parts[f.socket].maximumRadialLdu+policy.minimumSeparateBodyGapLdu-E);
   if(!corridor)return [];
   const mouthLimit=c+corridor.earliestPossibleSourceSurfaceLdu-policy.minimumSeparateBodyGapLdu,
    minTip=hub[1]+policy.outerRetentionReserveLdu+policy.ordinaryAxleTipChamferReserveLdu,maxTip=c+wheel.tyreLateralHalfWidthLdu-policy.outerTyreEdgeReserveLdu,by=new Map();
   for(const a of P.shafts.filter(p=>p.nominalLengthStuds>=3&&p.nominalLengthStuds<=7))for(const tip of grid(minTip,maxTip)){
     const inTip=tip-a.sourceLengthLdu;if(inTip+policy.ordinaryAxleTipChamferReserveLdu>hub[0]+E)continue;
     for(const e of grid(minInsertion,maxInsertion)){
       const mouth=inTip+e,pivot=mouth-reach;if(pivot<=0||mouth>mouthLimit+E)continue;
       const margin=Math.min(e-minInsertion,maxInsertion-e,mouthLimit-mouth,hub[0]-inTip-policy.ordinaryAxleTipChamferReserveLdu,tip-minTip,maxTip-tip);
       const q={pivotLdu:r(pivot),wheelAxle:a.id,wheelAxleLengthStuds:a.nominalLengthStuds,wheelShaftSourceLengthLdu:a.sourceLengthLdu,shaftTipRangeLdu:[r(inTip),r(tip)],socketInsertionLdu:e,hubSpanLdu:hub.map(r),outerSourceBodyMouthLdu:r(mouth),rimCorridorLimitLdu:r(mouthLimit),marginLdu:r(margin)};const key=pivot+':'+a.id;
       if(constraints?.outer){const support=constraints.outer(q,f);if(!support)continue;q.support=support;q.marginLdu=r(Math.min(q.marginLdu,support.marginLdu));}
       if(!by.has(key)||by.get(key).marginLdu<q.marginLdu)by.set(key,q);
     }
   }
   return [...by.values()];
 }
 function innerStations(f,tip,caseBound){
   const socket=P.socketProfiles[f.socket],reach=socket.mouthLdu,minInsertion=policy.minimumFullKeyInsertionLdu+policy.ordinaryAxleTipChamferReserveLdu,maxInsertion=socket.maximumProvisionalInsertionLdu;
   if(f.female){const p=P.femaleProfiles[f.female],pivot=tip+p.tipReachLdu,bodyBegin=pivot-p.bodyShoulderReachLdu;if(bodyBegin<caseBound+policy.caseBodyReserveLdu-E)return [];
     return [{pivotLdu:r(pivot),inputAxle:f.female,inputAxleLengthStuds:null,differentialTipLdu:tip,sourceNonKeyBodyBeginLdu:r(bodyBegin),caseReservedOuterLdu:r(caseBound+policy.caseBodyReserveLdu),marginLdu:r(bodyBegin-caseBound-policy.caseBodyReserveLdu),differentialSourceSeatAccepted:false}];}
   const list=[];for(const a of P.shafts.filter(q=>q.nominalLengthStuds>=2&&q.nominalLengthStuds<=5))for(const e of grid(minInsertion,maxInsertion)){const mouth=tip+a.sourceLengthLdu-e,pivot=mouth+reach;if(mouth<caseBound+policy.caseBodyReserveLdu-E)continue;
     list.push({pivotLdu:r(pivot),inputAxle:a.id,inputAxleLengthStuds:a.nominalLengthStuds,differentialTipLdu:tip,sourceNonKeyBodyBeginLdu:r(mouth),caseReservedOuterLdu:r(caseBound+policy.caseBodyReserveLdu),socketInsertionLdu:e,marginLdu:r(Math.min(e-minInsertion,maxInsertion-e,mouth-caseBound-policy.caseBodyReserveLdu)),differentialSourceSeatAccepted:false});}
   return list;
 }
 function middleOptions(f,gap,h){
   if(gap<=0)return [];
   const t=travel(gap,h),socket=P.socketProfiles[f.socket],reach=socket.mouthLdu,max=socket.maximumProvisionalInsertionLdu;
   if(t.maximumBendDeg>policy.maximumBendDeg+E)return [];
   if(f.female){
     const p=P.femaleProfiles[f.female],min=policy.minimumFullKeyInsertionLdu+p.sampledTipChamferAllowanceLdu,stack=reach+p.tipReachLdu,e0=stack-t.minimumPivotDistanceLdu,e1=stack-t.maximumPivotDistanceLdu,bodyGap=gap-reach-p.bodyShoulderReachLdu,usableKeyLength=p.provisionalFullKeySpanLdu[1]-p.provisionalFullKeySpanLdu[0];
     if(e1<min-E||e0>max+E||bodyGap<policy.minimumSeparateBodyGapLdu-E||e0-p.sampledTipChamferAllowanceLdu>usableKeyLength+E)return [];
     return [{...t,middleAxle:f.female,middleAxleLengthStuds:null,neutralPivotGapLdu:r(gap),middleInsertionRangeLdu:[r(e1),r(e0)],requiredPlungeLdu:r(e0-e1),middleBodyGapLdu:r(bodyGap),marginLdu:r(Math.min(e1-min,max-e0,bodyGap-policy.minimumSeparateBodyGapLdu)),plungeFunctionAccepted:false}];
   }
   if(gap<2*reach+policy.minimumSeparateBodyGapLdu-E)return [];
   const min=policy.minimumFullKeyInsertionLdu+policy.ordinaryAxleTipChamferReserveLdu,out=[];
   for(const a of P.shafts){
     const sumMin=a.sourceLengthLdu-(t.maximumPivotDistanceLdu-2*reach),sumMax=a.sourceLengthLdu-(t.minimumPivotDistanceLdu-2*reach),lo=Math.max(min,sumMax-max),hi=Math.min(max,sumMin-min);
     if(lo>hi+E)continue;
     const fixed=(lo+hi)/2,sliding=[sumMin-fixed,sumMax-fixed];
     out.push({...t,middleAxle:a.id,middleAxleLengthStuds:a.nominalLengthStuds,neutralPivotGapLdu:r(gap),fixedSocketInsertionLdu:r(fixed),middleInsertionRangeLdu:sliding.map(r),requiredPlungeLdu:r(sliding[1]-sliding[0]),middleBodyGapLdu:r(gap-2*reach),marginLdu:r(Math.min(fixed-min,max-fixed,sliding[0]-min,max-sliding[1],gap-2*reach-policy.minimumSeparateBodyGapLdu)),plungeFunctionAccepted:false});
   }
   return out;
 }
 function side(f,tip,caseBound,wheels,h,constraints){
   const groups=new Map();let tested=0,geometryOptions=0,maximumPossiblePivotGapLdu=null;
   const inners=innerStations(f,tip,caseBound).flatMap(q=>{if(!constraints?.inner)return [q];const support=constraints.inner(q,f);return support?[{...q,support,marginLdu:r(Math.min(q.marginLdu,support.marginLdu))}]:[];});
   for(const i of inners)for(const o of wheels){const gap=o.pivotLdu-i.pivotLdu;maximumPossiblePivotGapLdu=maximumPossiblePivotGapLdu===null?gap:Math.max(maximumPossiblePivotGapLdu,gap);tested++;
     for(const m of middleOptions(f,gap,h)){
       if(constraints?.middle){const key=constraints.middle(m,i,o,f);if(!key)continue;m.keyEngagement=key;m.marginLdu=r(Math.min(m.marginLdu,key.marginLdu));}
       geometryOptions++;
       const id=[i.inputAxle,o.wheelAxle,m.middleAxle].join('/'),q={...m,inner:i,outer:o,marginLdu:r(Math.min(i.marginLdu,o.marginLdu,m.marginLdu)),sourceMotionAccepted:false,vehicleInstalled:false,physicalFitCertified:false};
       const previous=groups.get(id);groups.set(id,constraints?(!previous||q.marginLdu>previous.marginLdu+E||Math.abs(q.marginLdu-previous.marginLdu)<=E&&q.maximumBendDeg<previous.maximumBendDeg-E?q:previous):best(previous,q));
     }
   }
   return {tested,geometryOptions,groups,innerStations:inners.length,outerStations:wheels.length,maximumPossiblePivotGapLdu:maximumPossiblePivotGapLdu===null?null:r(maximumPossiblePivotGapLdu)};
 }
 const cache=new Map();
 function assess({wheelDiameterMm,trackStuds,verticalTravelEachWayStuds=policy.defaultVerticalTravelEachWayStuds}={},constraints=null){
   if(!P.wheelProfiles[wheelDiameterMm]||![trackStuds,verticalTravelEachWayStuds].every(Number.isFinite)||trackStuds<=0||trackStuds>60||verticalTravelEachWayStuds<0||verticalTravelEachWayStuds>2)return {schema,status:'unavailable',families:[],physicalFitCertified:false};
   const key=[wheelDiameterMm,trackStuds,verticalTravelEachWayStuds].join(':');if(!constraints&&cache.has(key))return copy(cache.get(key));
   const selected=R.search().selected,caseRange=selected.proof.caseShiftRangeLdu,caseBound=Math.max(Math.abs(D.envelopeLdu.min[2]+caseRange[0]),Math.abs(D.envelopeLdu.max[2]+caseRange[1])),c=10*trackStuds,h=20*verticalTravelEachWayStuds,wheel=P.wheelProfiles[wheelDiameterMm],rows=[];
   for(const f of families){
     if(constraints?.family&&constraints.family!==f.id)continue;
     const wheels=wheelStations(f,wheel,c,constraints),a=side(f,selected.inputs.negative.tipLdu,caseBound,wheels,h,constraints),b=side(f,selected.inputs.positive.tipLdu,caseBound,wheels,h,constraints),pairs=[];
     for(const [id,n] of a.groups){const p=b.groups.get(id);if(!p)continue;const margin=Math.min(n.marginLdu,p.marginLdu),bend=Math.max(n.maximumBendDeg,p.maximumBendDeg),plunge=Math.max(n.requiredPlungeLdu,p.requiredPlungeLdu);pairs.push({id,negative:n,positive:p,marginLdu:r(margin),maximumBendDeg:bend,maximumPlungeLdu:plunge,sourceMotionAccepted:false,physicalFitCertified:false,vehicleInstalled:false});}
     pairs.sort((a,b)=>b.marginLdu-a.marginLdu||a.maximumBendDeg-b.maximumBendDeg||a.maximumPlungeLdu-b.maximumPlungeLdu||a.id.localeCompare(b.id));
     const directWheel=f.female?{fullKeyLengthLdu:r(P.femaleProfiles[f.female].provisionalFullKeySpanLdu[1]-P.femaleProfiles[f.female].provisionalFullKeySpanLdu[0]),hubPlusOuterRetentionLdu:r(wheel.keyedBoreSpanLdu[1]-wheel.keyedBoreSpanLdu[0]+policy.outerRetentionReserveLdu)}:null;
     if(directWheel)directWheel.status=directWheel.fullKeyLengthLdu<directWheel.hubPlusOuterRetentionLdu?'withheld-insufficient-actual-full-key-span':'not-searched';
     const clean=s=>({innerStations:s.innerStations,outerStations:s.outerStations,stationPairsTested:s.tested,geometryOptions:s.geometryOptions,maximumPossiblePivotGapLdu:s.maximumPossiblePivotGapLdu});
     rows.push({family:f.id,topology:f.kind,negative:clean(a),positive:clean(b),pairedPartCombinations:pairs.length,selected:pairs[0]??null,alternatives:pairs.slice(0,policy.maxReportedPairsPerTopology),directWheelFemaleStem:directWheel,sourcePhaseProfile:{offsetDeg:P.families[f.id].selectedOffsetDeg,fullSpinPoses:P.families[f.id].fullSpinPoses,zeroSurfaceIntersectionBends:P.families[f.id].zeroSurfaceIntersectionBends},status:pairs.length?'geometry-route-only':'withheld-route',sourceMotionAccepted:false,differentialSourceSeatAccepted:false,physicalFitCertified:false,vehicleInstalled:false});
   }
   const eligible=rows.filter(q=>q.selected).sort((a,b)=>b.selected.marginLdu-a.selected.marginLdu||a.selected.maximumBendDeg-b.selected.maximumBendDeg||a.family.localeCompare(b.family)),out={schema,status:eligible.length?'geometry-route-options-only':'withheld',scope,policy,wheelDiameterMm,trackStuds,verticalTravelEachWayStuds,caseReservedOuterLdu:r(caseBound+policy.caseBodyReserveLdu),families:rows,preferredGeometryFamily:eligible[0]?.family??null,sourceMotionAccepted:false,differentialSourceSeatAccepted:false,physicalFitCertified:false,vehicleInstalled:false};
   if(!constraints)cache.set(key,out);return copy(out);
 }
 function coupon(which){const c=P.coupons[which];if(!c)throw Error('Choose neutral or bent source coupon.');
   const records=c.flatMap((q,i)=>{const x=(i-1)*110;return q.records.map(p=>({...copy(p),id:q.family+'-'+p.id,position:p.position.map((v,k)=>r(v+(k===0?x:0))),boundsLdu:{min:p.boundsLdu.min.map((v,k)=>r(v+(k===0?x:0))),max:p.boundsLdu.max.map((v,k)=>r(v+(k===0?x:0)))}}));});
   const ldr=['0 Technic Design Lab - THREE ARTICULATED JOINT SOURCE STUDIES - '+which.toUpperCase(),'0 NOT FOR ASSEMBLY OR PURCHASE. '+P.scope,'0 Philippe Hurbain (universal and CV source parts); Donald Sutter (32494); official LDraw Parts Library CC BY 4.0.',...records.flatMap(r=>['0 !TECHNIC_DIAGNOSTIC_ID '+r.id,'1 '+[r.colour,...r.position,...r.matrix,r.modelId+'.dat'].join(' ')])].join('\n')+'\n';
   return {records,ldr,which,diagnosticOnly:true,physicalFitCertified:false,sourceMotionAccepted:false};
 }
 function routeDiagnostic({wheelDiameterMm,trackStuds,verticalTravelEachWayStuds=policy.defaultVerticalTravelEachWayStuds,familyId,pose='neutral'}={},constraints=null){
   if(!['neutral','bump','droop'].includes(pose))throw Error('Choose neutral, bump or droop geometry.');
   const report=assess({wheelDiameterMm,trackStuds,verticalTravelEachWayStuds},constraints),row=report.families.find(q=>q.family===familyId);
   if(!row?.selected)throw Error('No matching paired geometry route.');
   const f=families.find(q=>q.id===familyId),reach=P.socketProfiles[f.socket].mouthLdu,caseOffset=R.search().selected.proof.nominalCaseOffsetLdu,
     records=D.records.map(({boundsLdu,...p})=>({...copy(p),id:'differential-'+p.id,position:p.position.map((n,i)=>n+(i===2?caseOffset:0)),colour:p.id.includes('side')?'4':p.id.startsWith('planet')?'14':'72'})),
     h=pose==='bump'?20*verticalTravelEachWayStuds:pose==='droop'?-20*verticalTravelEachWayStuds:0,c=10*trackStuds,sourcePhase=P.families[familyId].selectedOffsetDeg,
     add=(a,b)=>a.map((v,i)=>v+b[i]),scale=(a,s)=>a.map(v=>s*v),rec=(prefix,r,m,origin)=>({id:prefix+'-'+r.id,modelId:r.modelId,position:add(origin,K.mv(m,r.position)).map(rnd),matrix:K.mm(m,r.matrix).map(rnd),colour:r.id==='cross'?'14':r.id==='female'||r.id.includes('input')?'71':'4'}),
     rnd=x=>Math.round(x*1e8)/1e8||0;
   for(const [name,sign] of [['negative',-1],['positive',1]]){
     const q=row.selected[name],frame=K.mm(sign<0?[-1,0,0,0,1,0,0,0,-1]:K.I,K.sz(-90)),point=p=>K.mv(frame,p),p1=[0,0,q.inner.pivotLdu],p2=[h,0,q.outer.pivotLdu],
       delta=p2.map((n,i)=>n-p1[i]),distance=Math.hypot(...delta),axis=scale(delta,1/distance),bend=Math.atan2(h,q.neutralPivotGapLdu)*180/Math.PI,midR=K.sy(bend),outerR=K.mm(frame,midR),
       native=(id,part,pos,orient,colour)=>{const n=N.parts[part];if(!n)throw Error('Missing native route mapping '+part);const m=K.mm(frame,orient),p=add(point(pos),K.mv(m,n.offset));return {id:name+'-'+id,modelId:n.modelId,position:p.map(rnd),matrix:K.mm(m,n.matrix).map(rnd),colour};};
     for(const a of K.poses(familyId,bend,0,sourcePhase))records.push(rec(name+'-inner',a,frame,point(p1)));
     for(const a of K.poses(familyId,-bend,0,sourcePhase))records.push(rec(name+'-outer',a,outerR,point(p2)));
     if(!f.female){
       const ai=P.shafts.find(s=>s.id===q.inner.inputAxle),am=P.shafts.find(s=>s.id===q.middleAxle),fixed=q.fixedSocketInsertionLdu;
       records.push(native('input-axle',ai.id,[0,0,q.inner.differentialTipLdu+ai.sourceLengthLdu/2],K.I,'0'));
       records.push(native('middle-axle',am.id,add(p1,scale(axis,reach-fixed+am.sourceLengthLdu/2)),midR,'0'));
       // Re-evaluate the actual diagnostic end-point insertions rather than
       // treating the telescoping geometric interval as a static connection.
       const sliding=am.sourceLengthLdu-(distance-2*reach)-fixed;if(sliding<q.middleInsertionRangeLdu[0]-2e-6||sliding>q.middleInsertionRangeLdu[1]+2e-6)throw Error('Diagnostic middle socket outside reported endpoint interval.');
     }else{
       const insertion=reach+P.femaleProfiles[f.female].tipReachLdu-distance;
       if(insertion<q.middleInsertionRangeLdu[0]-2e-6||insertion>q.middleInsertionRangeLdu[1]+2e-6)throw Error('Diagnostic integral middle stem outside interval.');
     }
     records.push(native('wheel-axle',q.outer.wheelAxle,[h,0,(q.outer.shaftTipRangeLdu[0]+q.outer.shaftTipRangeLdu[1])/2],K.I,'0'));
     const w=P.wheelProfiles[wheelDiameterMm];records.push(native('rim',w.rim,[h,0,c],K.I,'71'),native('tyre',w.tyre,[h,0,c],K.I,'0'));
   }
   const ldr=['0 Technic Design Lab - UNSUPPORTED PAIRED ARTICULATED ROUTE - '+pose.toUpperCase(),'0 NOT FOR ASSEMBLY OR PURCHASE. No fixed bearings, supports, retention collars or suspension linkages; finite geometry route only.','0 '+scope,'0 Individual official LDraw source components, CC BY 4.0.',...records.flatMap(p=>['0 !TECHNIC_DIAGNOSTIC_ID '+p.id,'1 '+[p.colour,...p.position,...p.matrix,p.modelId+'.dat'].join(' ')])].join('\n')+'\n';
   return {schema,status:'unsupported-route-diagnostic',family:familyId,pose,records,ldr,report,caseSourceRecords:7,vehicleInstalled:false,physicalFitCertified:false,sourceMotionAccepted:false};
 }
 return Object.freeze({schema,policy,scope,assess,travel,coupon,routeDiagnostic});
});
