/* Source-based neutral differential/output-interface diagnostic. The seven
 * real reference components are deliberately separate from editor placements:
 * the engine cannot yet validate nested internal tooth and casing contacts.
 * Source bounds, sampled axial access and the retained original cradle only. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports;
 const api=factory(local?require('./connections'):root.TechnicConnections,local?require('./car-suspension-motion'):root.TechnicSuspensionMotion,
 local?require('./cad-bridge'):root.TechnicCadBridge,local?require('./cad-native-parts'):root.TechnicCadNativeParts,
 local?require('./car-paired-swing'):root.TechnicPairedSwing,local?require('./car-differential-source-profile'):root.TechnicDifferentialSourceProfile);
 if(local)module.exports=api;else root.TechnicDifferentialDiagnostic=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(C,M,B,N,S,Profile){
 'use strict';
 const E=1e-7,round=n=>Math.round(n*1e6)/1e6||0,schema='technic-differential-output-interface-diagnostic-v1',
   shift=4,caseTranslationLdu=1,minimumKeyOverlapLdu=4,requestedDiagnosticFloatStuds=.02,
   getSign=id=>id.startsWith('left-')?-1:1;
 const overlaps=(a,b)=>a.min.every((n,i)=>Math.min(a.max[i],b.max[i])-Math.max(n,b.min[i])>E);
 // Native LDraw source bounds are in LDU. Convert using the exact exporter
 // basis X, -Y, -Z; only cardinal cradle part transforms are used here.
 function nativeBox(r){
   const {center,size}=N.parts[r.part].boundsLdu,mid=r.position.map((n,i)=>n+r.matrix.slice(i*3,i*3+3).reduce((s,k,j)=>s+k*center[j],0)),
     half=mid.map((_,i)=>r.matrix.slice(i*3,i*3+3).reduce((s,k,j)=>s+Math.abs(k)*size[j]/2,0));
   return {min:mid.map((n,i)=>n-half[i]),max:mid.map((n,i)=>n+half[i])};
 }
 const worldBox=b=>({min:[b.min[0]/20,-b.max[1]/20,-b.max[2]/20],max:[b.max[0]/20,-b.min[1]/20,-b.min[2]/20]});
 const sourceRecord=r=>({id:'differential-'+r.id,modelId:r.modelId,colour:'16',position:r.position.map((n,i)=>n+(i===2?caseTranslationLdu:0)),matrix:r.matrix.slice(),
   boundsLdu:{min:r.boundsLdu.min.map((n,i)=>n+(i===2?caseTranslationLdu:0)),max:r.boundsLdu.max.map((n,i)=>n+(i===2?caseTranslationLdu:0))},role:r.id});
 const scope='Separate neutral source-component research only. Seven real components use the credited LDraw assembly poses. Source bounds and interior axial rays are not a solid contact or tolerance proof. No validated internal tooth mesh, pinion, full axial running range, differential load, spring, complete vehicle attachment, building instructions or physical certification.';
 function generate({wheelDiameterMm=56,limit=20}={}){
   const base=S.generate({wheelDiameterMm,shift,limit});
   const fail=reason=>({schema,status:'withheld',reason,physicalFitCertified:false,sourceComponents:[],regularPlacements:[]});
   if(base.summary.status!=='nominal-paired-geared-carriers')return fail('Original paired carrier withheld.');
   const raw=base.placements.map(p=>/-input$/.test(p.id)?{...p,part:'3737',position:[0,0,getSign(p.id)*5.5]}:
      /-input-stop-1$/.test(p.id)?{...p,position:[0,0,getSign(p.id)*5.8]}:p);
   // The casing and crown ends have different sampled blind stops. Use
   // asymmetric collars and a 1 LDU source case offset, preserving positive
   // neutral face gaps. These collars are keyed to the rotating output shafts.
   for(const [side,sign,z] of [['left',-1,1.85],['right',1,1.75]])raw.push({id:side+'-diff-stop',part:'4265c',position:[0,0,sign*z],axis:[0,0,sign],along:[1,0,0],colour_key:'unspecified'});
   const v=C.validateAssembly(raw),a=B.audit(raw),before=C.validateAssembly(base.placements),keys=new Set(v.mates.map(m=>JSON.stringify(m)));
   if(!v.ok||v.components.length!==1||!a.complete||before.mates.some(m=>!keys.has(JSON.stringify(m))))return fail('Original cradle mates were not all retained.');
   const groups=Object.fromEntries(raw.filter(p=>!p.id.startsWith('common-')&&!/-fixed-/.test(p.id)&&!/-input$/.test(p.id)&&!/-input-stop-[01]$/.test(p.id)&&!/-diff-stop$/.test(p.id)).map(p=>[p.id,p.id.startsWith('left-')?'left':'right']));
   const kin={groups,pivots:{left:[0,0,0],right:[0,0,0]},wheelCentres:Object.fromEntries(['left','right'].map(s=>[s,raw.find(p=>p.id===s+'-wheel-rim').position])),joints:v.mates.filter(m=>!groups[m.shaft]&&groups[m.host]&&['free-rotation','keyed'].includes(m.type))};
   const motion=M.sweep(raw,kin,[],limit);
   if(!motion.ok||['left','right'].some(s=>motion.sides[s].minDegrees!==-limit||motion.sides[s].maxDegrees!==limit))return fail('Independent original carrier motion not retained.');
   const sourceComponents=Profile.records.map(sourceRecord),boundsById=new Map(a.records.map(r=>[r.id,nativeBox(r)])),
     e=worldBox({min:Profile.envelopeLdu.min.map((n,i)=>n+(i===2?caseTranslationLdu:0)),max:Profile.envelopeLdu.max.map((n,i)=>n+(i===2?caseTranslationLdu:0))}),
     shapes=a.records.map(r=>({id:r.id,box:worldBox(boundsById.get(r.id))})),exempt=new Set(['left-input','right-input']);
   const blockers=shapes.filter(r=>!exempt.has(r.id)&&overlaps(r.box,e)).map(r=>r.id);
   const sourceZSeparated=shapes.filter(r=>groups[r.id]).every(r=>Math.min(r.box.max[2],e.max[2])-Math.max(r.box.min[2],e.min[2])<=E);
   if(blockers.length||!sourceZSeparated)return fail('Differential source bounding volume obstructs a non-output component or moving source interval.');
   const seat=[];
   for(const [side,nativeSign] of [['left',1],['right',-1]]){
     const b=boundsById.get(side+'-input'),stop=boundsById.get(side+'-diff-stop'),fixed0=boundsById.get(side+'-fixed-0'),fixed1=boundsById.get(side+'-fixed-1'),inStop=boundsById.get(side+'-input-stop-0'),outStop=boundsById.get(side+'-input-stop-1');
     const signedInterval=x=>nativeSign>0?[x.min[2],x.max[2]]:[-x.max[2],-x.min[2]];
     const tip=signedInterval(b)[0],innerStopFace=signedInterval(stop)[0],innerBearingFace=signedInterval(fixed0)[0],outerBearingFace=signedInterval(fixed1)[1],
       outwardTravelLdu=innerBearingFace-signedInterval(inStop)[1],inwardTravelLdu=signedInterval(outStop)[0]-outerBearingFace,
       q=Profile.outputSockets.find(p=>p.nativeSign===nativeSign),nominalRelativeTip=tip-nativeSign*caseTranslationLdu,
       neutralFaceGap=innerStopFace-(q.outerMouthLdu+nativeSign*caseTranslationLdu),
       localOuterGap=innerStopFace-q.outerMouthLdu,
       key=n=>Math.max(0,Math.min(q.keyEntryLdu-q.keyNominalInnerLdu,q.keyEntryLdu-n));
     if(Math.abs(tip-q.nominalTipLdu)>E||neutralFaceGap<=E||outwardTravelLdu<=E||inwardTravelLdu<=E||
       nominalRelativeTip<=q.sampledBlindStopLdu+E||key(nominalRelativeTip)<minimumKeyOverlapLdu-E||
       !v.mates.some(m=>m.shaft===side+'-input'&&m.host===side+'-diff-stop'&&m.type==='keyed'))return fail('A nominal shaft key corridor or retained support is not established.');
     // Relative collar/shaft offset is constant: with the housing confined
     // between two axial faces, the deepest tip is independent of shaft float.
     const other=side==='left'?'right':'left',otherStop=boundsById.get(other+'-diff-stop'),otherSign=-nativeSign,
       otherInner=otherSign>0?otherStop.min[2]:-otherStop.max[2],otherLocalGap=otherInner-q.outerMouthLdu;
     const otherIn=boundsById.get(other+'-input-stop-0'),otherFixed=boundsById.get(other+'-fixed-0'),otherOutward=otherSign>0?otherFixed.min[2]-otherIn.max[2]:-otherFixed.max[2]+otherIn.min[2],
       fullMinTip=tip-localOuterGap,fullMaxTip=tip+outwardTravelLdu+otherOutward+otherLocalGap,
       subset=2*requestedDiagnosticFloatStuds*20,subsetMin=nominalRelativeTip-subset,subsetMax=nominalRelativeTip+subset,
       subsetFaceGap=neutralFaceGap-subset;
     seat.push({side,nativeSign,axlePart:'3737',sourceSideGearId:q.sideGearId,neutralTipLdu:round(nominalRelativeTip),nominalKeyOverlapLdu:round(key(nominalRelativeTip)),sampledBlindStopGapLdu:round(nominalRelativeTip-q.sampledBlindStopLdu),neutralAxialFaceGapLdu:round(neutralFaceGap),fixedShaftTravelLdu:[round(-inwardTravelLdu),round(outwardTravelLdu)],
       hardStopTipRangeLdu:[round(fullMinTip),round(fullMaxTip)],hardStopMinimumKeyOverlapLdu:round(key(fullMaxTip)),hardStopSampledBottomGapLdu:round(fullMinTip-q.sampledBlindStopLdu),
       diagnosticSubset:{independentShaftAndCaseOffsetsEachDirectionStuds:requestedDiagnosticFloatStuds,relativeTipRangeLdu:[round(subsetMin),round(subsetMax)],minimumKeyOverlapLdu:round(key(subsetMax)),sampledBottomGapLdu:round(subsetMin-q.sampledBlindStopLdu),minimumAxialFaceGapLdu:round(subsetFaceGap),passesSampledInterface:subsetFaceGap>E&&subsetMin>q.sampledBlindStopLdu+E&&key(subsetMax)>=minimumKeyOverlapLdu-E}});
   }
   if(seat.some(s=>!s.diagnosticSubset.passesSampledInterface))return fail('Bounded source interface diagnostic failed.');
   // Key overlap requirements are original study policy, NOT a measured
   // torque/safety limit. Full mechanical travel cannot be promoted.
   const fullKeyRange=seat.every(s=>s.hardStopMinimumKeyOverlapLdu>=minimumKeyOverlapLdu&&s.hardStopSampledBottomGapLdu>0);
   const summary={status:'neutral-source-key-access-diagnostic',wheelDiameterMm,widthStuds:base.summary.widthStuds,wheelCentreTrackStuds:base.summary.wheelCentreTrackStuds,retainedCradleParts:raw.length,sourceComponentCount:sourceComponents.length,diagnosticPieceCount:raw.length+sourceComponents.length,retainedMates:before.mates.length,
     sourceProfile:Profile.schema,sourceReference:Profile.source,caseOffsetNativeLdu:caseTranslationLdu,sourceBoundsWorldStuds:e,nonOutputSourceBoundsBlockers:blockers,sourceCarrierZSeparated:sourceZSeparated,motion,seat,minimumKeyOverlapPolicyLdu:minimumKeyOverlapLdu,
     fullHardStopKeyRangePassesPolicy:fullKeyRange,fullNominalAxialRangeAccepted:false,sourceRunningClearanceVerified:false,sourceInternalMeshVerified:false,differentialDriveVerified:false,pinionInstalled:false,physicalFitCertified:false,scope};
   const records=[...a.records,...sourceComponents.map(({boundsLdu,role,...r})=>r)];
   const ldr=['0 Technic Design Lab - SOURCE DIFFERENTIAL INTERFACE DIAGNOSTIC ONLY','0 '+scope,'0 Source differential neutral poses: 65414c01.dat, Philippe Hurbain, official LDraw Parts Library, CC BY 4.0.','0 Individual component source credits and licenses retained in the pinned library. No source geometry embedded.','0 No assembly sequence or purchasing inventory.',...records.flatMap(r=>['0 !TECHNIC_DIAGNOSTIC_ID '+r.id,'1 '+[r.colour,...r.position,...r.matrix,r.modelId+'.dat'].join(' ')])].join('\n')+'\n';
   return {schema,status:summary.status,summary,regularPlacements:raw,sourceComponents,records,ldr,cameras:B.cameras(raw),physicalFitCertified:false,independentCADAccepted:false};
 }
 return Object.freeze({schema,generate,scope});
});
