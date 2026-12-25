/* Source-based neutral differential/output-interface diagnostic. The seven
 * real reference components are deliberately separate from editor placements:
 * the engine cannot yet validate nested internal tooth and casing contacts.
 * Source bounds, sampled axial access and the retained original cradle only. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports;
 const api=factory(local?require('./connections'):root.TechnicConnections,local?require('./car-suspension-motion'):root.TechnicSuspensionMotion,
 local?require('./cad-bridge'):root.TechnicCadBridge,local?require('./cad-native-parts'):root.TechnicCadNativeParts,
 local?require('./car-paired-swing'):root.TechnicPairedSwing,local?require('./car-differential-source-profile'):root.TechnicDifferentialSourceProfile,local?require('./car-differential-axial-search'):root.TechnicDifferentialAxialSearch,local?require('./car-differential-shifted-search'):root.TechnicDifferentialShiftedSearch);
 if(local)module.exports=api;else root.TechnicDifferentialDiagnostic=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(C,M,B,N,S,Profile,R,T){
 'use strict';
 const E=1e-7,round=n=>Math.round(n*1e6)/1e6||0,schema='technic-differential-output-interface-diagnostic-v1',
   shift=4,minimumKeyOverlapLdu=4,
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
 const sourceRecord=(r,caseTranslationLdu)=>({id:'differential-'+r.id,modelId:r.modelId,colour:'16',position:r.position.map((n,i)=>n+(i===2?caseTranslationLdu:0)),matrix:r.matrix.slice(),
   boundsLdu:{min:r.boundsLdu.min.map((n,i)=>n+(i===2?caseTranslationLdu:0)),max:r.boundsLdu.max.map((n,i)=>n+(i===2?caseTranslationLdu:0))},role:r.id});
 const scope='Separate neutral source-component research only. Seven real components use the credited LDraw assembly poses. Source bounds and interior axial rays are not a solid contact or tolerance proof. No validated internal tooth mesh, pinion, full axial running range, differential load, spring, complete vehicle attachment, building instructions or physical certification.';
 function generate({wheelDiameterMm=56,limit=20,retentionMode='original'}={}){
   if(!['original','searched','shifted'].includes(retentionMode))throw Error('Choose original, searched or shifted output retention.');
   const base=S.generate({wheelDiameterMm,shift,limit});
   const fail=reason=>({schema,status:'withheld',reason,physicalFitCertified:false,sourceComponents:[],regularPlacements:[]});
   if(base.summary.status!=='nominal-paired-geared-carriers')return fail('Original paired carrier withheld.');
   const shifted=retentionMode==='shifted',refined=retentionMode!=='original',search=shifted?T.search():refined?R.search():null,selected=search?.selected,translation=shifted?(selected?.translationLdu??0):0;
   if(refined&&!selected)return fail('No full output-retention stack covers the sampled source interfaces.');
   if(shifted&&!search.cycleEvidence?.passed)return fail('Translated source gear window did not retain the complete paired-cycle finite samples.');
   const caseTranslationLdu=selected?.proof.nominalCaseOffsetLdu??1,requestedDiagnosticFloatStuds=refined?.015:.02,
     chosen=id=>selected?.inputs[getSign(id)>0?'negative':'positive'];
   const raw=base.placements.map(p=>{
     const sign=getSign(p.id),q=chosen(p.id);
     if(/-input$/.test(p.id))return {...p,part:'3737',position:[0,0,round(sign*5.5-translation/20)]};
     if(/-input-stop-0$/.test(p.id)&&q)return {...p,position:[0,0,sign*round(3.25-q.outwardLdu/20)]};
     if(/-input-stop-1$/.test(p.id))return {...p,position:[0,0,sign*(q?round(5.75+q.inwardLdu/20):5.8)]};
     return p;
   });
   // Preserve the original neutral diagnostic; the searched lane places
   // real keyed half bushes at finer axial-only grid settings.
   for(const [side,sign,originalZ] of [['left',-1,1.85],['right',1,1.75]]){
     const q=chosen(side+'-diff-stop'),z=q?round(1.75+q.caseGapLdu/20):originalZ;
     raw.push({id:side+'-diff-stop',part:'4265c',position:[0,0,sign*z],axis:[0,0,sign],along:[1,0,0],colour_key:'unspecified'});
   }
   const v=C.validateAssembly(raw),a=B.audit(raw),before=C.validateAssembly(base.placements),keys=new Set(v.mates.map(m=>JSON.stringify(m)));
   if(!v.ok||v.components.length!==1||!a.complete||before.mates.some(m=>!keys.has(JSON.stringify(m))))return fail('Original cradle mates were not all retained.');
   const groups=Object.fromEntries(raw.filter(p=>!p.id.startsWith('common-')&&!/-fixed-/.test(p.id)&&!/-input$/.test(p.id)&&!/-input-stop-[01]$/.test(p.id)&&!/-diff-stop$/.test(p.id)).map(p=>[p.id,p.id.startsWith('left-')?'left':'right']));
   const kin={groups,pivots:{left:[0,0,0],right:[0,0,0]},wheelCentres:Object.fromEntries(['left','right'].map(s=>[s,raw.find(p=>p.id===s+'-wheel-rim').position])),joints:v.mates.filter(m=>!groups[m.shaft]&&groups[m.host]&&['free-rotation','keyed'].includes(m.type))};
   const motion=M.sweep(raw,kin,[],limit);
   if(!motion.ok||['left','right'].some(s=>motion.sides[s].minDegrees!==-limit||motion.sides[s].maxDegrees!==limit))return fail('Independent original carrier motion not retained.');
   const sourceComponents=Profile.records.map(r=>sourceRecord(r,caseTranslationLdu)),boundsById=new Map(a.records.map(r=>[r.id,nativeBox(r)])),
     e=worldBox({min:Profile.envelopeLdu.min.map((n,i)=>n+(i===2?caseTranslationLdu:0)),max:Profile.envelopeLdu.max.map((n,i)=>n+(i===2?caseTranslationLdu:0))}),
     shapes=a.records.map(r=>({id:r.id,box:worldBox(boundsById.get(r.id))})),exempt=new Set(['left-input','right-input']);
   const blockers=shapes.filter(r=>!exempt.has(r.id)&&overlaps(r.box,e)).map(r=>r.id);
   const sourceZSeparated=shapes.filter(r=>groups[r.id]).every(r=>Math.min(r.box.max[2],e.max[2])-Math.max(r.box.min[2],e.min[2])<=E);
   if(blockers.length||!sourceZSeparated)return fail('Differential source bounding volume obstructs a non-output component or moving source interval.');
   const seat=[],actualInputs={};
   for(const [side,nativeSign] of [['left',1],['right',-1]]){
     const b=boundsById.get(side+'-input'),stop=boundsById.get(side+'-diff-stop'),fixed0=boundsById.get(side+'-fixed-0'),fixed1=boundsById.get(side+'-fixed-1'),inStop=boundsById.get(side+'-input-stop-0'),outStop=boundsById.get(side+'-input-stop-1');
     const signedInterval=x=>nativeSign>0?[x.min[2],x.max[2]]:[-x.max[2],-x.min[2]];
     const tip=signedInterval(b)[0],innerStopFace=signedInterval(stop)[0],innerBearingFace=signedInterval(fixed0)[0],outerBearingFace=signedInterval(fixed1)[1],
       outwardTravelLdu=innerBearingFace-signedInterval(inStop)[1],inwardTravelLdu=signedInterval(outStop)[0]-outerBearingFace,
       q=Profile.outputSockets.find(p=>p.nativeSign===nativeSign),nominalRelativeTip=tip-nativeSign*caseTranslationLdu,
       neutralFaceGap=innerStopFace-(q.outerMouthLdu+nativeSign*caseTranslationLdu),
       localOuterGap=innerStopFace-q.outerMouthLdu,
       key=n=>Math.max(0,Math.min(q.keyEntryLdu-q.keyNominalInnerLdu,q.keyEntryLdu-n));
     actualInputs[nativeSign<0?'negative':'positive']={tipLdu:round(tip),inwardLdu:round(inwardTravelLdu),outwardLdu:round(outwardTravelLdu),caseGapLdu:round(localOuterGap)};
     if(Math.abs(tip-(chosen(side+'-input')?.tipLdu??q.nominalTipLdu))>E||neutralFaceGap<=E||outwardTravelLdu<=E||inwardTravelLdu<=E||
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
   let axialSearchEvidence=null;
   if(refined){
     const proof=R.evaluate(actualInputs);
     if(!proof.ok||!fullKeyRange||['negative','positive'].some(k=>JSON.stringify(actualInputs[k])!==JSON.stringify(selected.inputs[k]))||JSON.stringify(proof)!==JSON.stringify(selected.proof))return fail('Selected hard-stop proof did not reproduce from mapped part bounds.');
     // The entire coupled case axial interval is bounded. Output shafts
     // intentionally enter the source bores; their two collars are the
     // exact nonpenetrating axial limits of the polytope. No other part
     // may intersect the swept source AABB. Expand fixed shaft collars by
     // their actual allowed shaft interval; other carrier poses are neutral
     // axially (rotational separation is proven because Z is invariant).
     const fullCase=worldBox({min:Profile.envelopeLdu.min.map((n,i)=>n+(i===2?proof.caseShiftRangeLdu[0]:0)),max:Profile.envelopeLdu.max.map((n,i)=>n+(i===2?proof.caseShiftRangeLdu[1]:0))}),
       allowed=new Set(['left-input','right-input','left-diff-stop','right-diff-stop']);
     const fullCaseBlockers=shapes.filter(r=>!allowed.has(r.id)).filter(r=>{
       const b={min:r.box.min.slice(),max:r.box.max.slice()};if(/-input-stop-[01]$/.test(r.id)){const q=chosen(r.id),d=Math.max(q.inwardLdu,q.outwardLdu)/20;b.min[2]-=d;b.max[2]+=d;}
       return overlaps(b,fullCase);
     }).map(r=>r.id);
     if(fullCaseBlockers.length)return fail('Full case axial envelope intersects a non-output component.');
     // Every actual input axle remains fully across all of its original
     // coaxial bores at both fixed shaft travel extremes. Treat keyed
     // collars as stationary for this conservative coverage check; shared
     // axial translation of a keyed collar only improves coverage.
     const by=new Map(raw.map(p=>[p.id,C.place(p)])),coverage=[];
     for(const side of ['left','right']){
       const shaft=side+'-input',sign=side==='left'?1:-1,q=actualInputs[sign<0?'negative':'positive'],b=boundsById.get(shaft),min=b.min[2],max=b.max[2],d0=sign>0?-q.inwardLdu:-q.outwardLdu,d1=sign>0?q.outwardLdu:q.inwardLdu;
       for(const mate of v.mates.filter(m=>m.shaft===shaft&&['free-rotation','keyed'].includes(m.type))){
         const port=by.get(mate.host)?.ports[mate.port];if(!port||Math.abs(port.axis[2])!==1)return fail('Noncoaxial source axle mate.');
         const center=-20*port.center[2],depth=20*port.depth,lo=center-depth/2,hi=center+depth/2,margin=Math.min(lo-min-d1,max+d0-hi);
         if(margin<-E)return fail('A prior bore loses full-length source axle coverage.');
         coverage.push({shaft,host:mate.host,port:mate.port,minimumAxialCoverageMarginLdu:round(margin)});
       }
     }
     axialSearchEvidence={schema:search.schema,policy:shifted?T.policy:R.policy,tested:search.tested,feasible:search.feasible,selected:actualInputs,proof,fullCaseBoundsWorldStuds:fullCase,fullCaseBlockers,priorBoreCoverage:coverage,sourceAxialInterfacePolicyPassed:true,physicalFitCertified:false};
   }
   const summary={status:shifted?'shifted-source-mesh-window-diagnostic':refined?'retained-source-key-range-diagnostic':'neutral-source-key-access-diagnostic',wheelDiameterMm,widthStuds:base.summary.widthStuds,wheelCentreTrackStuds:base.summary.wheelCentreTrackStuds,retainedCradleParts:raw.length,sourceComponentCount:sourceComponents.length,diagnosticPieceCount:raw.length+sourceComponents.length,retainedMates:before.mates.length,
     sourceProfile:Profile.schema,sourceReference:Profile.source,caseOffsetNativeLdu:caseTranslationLdu,sourceBoundsWorldStuds:e,nonOutputSourceBoundsBlockers:blockers,sourceCarrierZSeparated:sourceZSeparated,motion,seat,minimumKeyOverlapPolicyLdu:minimumKeyOverlapLdu,
     fullHardStopKeyRangePassesPolicy:fullKeyRange,...(axialSearchEvidence?{axialSearchEvidence,fullOutputInterfaceTravelPassesSampledPolicy:true}:{}),...(shifted?{shiftedMeshWindowEvidence:{translationLdu:translation,pinionCentreXLdu:selected.pinionCentreXLdu,mesh:selected.mesh,cycle:search.cycleEvidence,fullContinuousMeshAccepted:false,pinionInstalled:false}}:{}),fullNominalAxialRangeAccepted:false,sourceRunningClearanceVerified:false,sourceInternalMeshVerified:false,differentialDriveVerified:false,pinionInstalled:false,physicalFitCertified:false,scope};
   const records=[...a.records,...sourceComponents.map(({boundsLdu,role,...r})=>r)];
   const ldr=['0 Technic Design Lab - SOURCE DIFFERENTIAL INTERFACE DIAGNOSTIC ONLY','0 '+scope,'0 Source differential neutral poses: 65414c01.dat, Philippe Hurbain, official LDraw Parts Library, CC BY 4.0.','0 Individual component source credits and licenses retained in the pinned library. No source geometry embedded.','0 No assembly sequence or purchasing inventory.',...records.flatMap(r=>['0 !TECHNIC_DIAGNOSTIC_ID '+r.id,'1 '+[r.colour,...r.position,...r.matrix,r.modelId+'.dat'].join(' ')])].join('\n')+'\n';
   return {schema,status:summary.status,summary,regularPlacements:raw,sourceComponents,records,ldr,cameras:B.cameras(raw),physicalFitCertified:false,independentCADAccepted:false};
 }
 return Object.freeze({schema,generate,generateRetained:(options={})=>generate({...options,retentionMode:'searched'}),generateShifted:(options={})=>generate({...options,retentionMode:'shifted'}),scope});
});
