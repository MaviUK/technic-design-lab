/* Original stationary outboard-keyed cradle around the articulated route.
 * Source axial full-span connections and conservative, independent motion
 * corridors. This is not a chassis installation or validated differential. */
(function(root,factory){const l=typeof module==='object'&&module.exports,p=factory(l?require('./car-articulated-support-stations'):root.TechnicArticulatedSupportStations,l?require('./car-articulated-bearing-source-profile'):root.TechnicArticulatedBearingSourceProfile,l?require('./car-articulated-joint-source-profile'):root.TechnicArticulatedJointSourceProfile,l?require('./cad-native-parts'):root.TechnicCadNativeParts,l?require('./car-articulated-joint-kinematics'):root.TechnicArticulatedJointKinematics,l?require('./car-differential-source-profile'):root.TechnicDifferentialSourceProfile,l?require('./car-differential-shifted-search'):root.TechnicDifferentialShiftedSearch,l?require('./car-differential-input-source-profile'):root.TechnicDifferentialInputSourceProfile);if(l)module.exports=p;else root.TechnicArticulatedStationaryCradle=p;})(typeof globalThis!=='undefined'?globalThis:this,function(B,P,J,N,K,D,R,I){
 'use strict';
 const schema='technic-articulated-stationary-cradle-v1',scope='Original keyed stationary cradle for a separate articulated double-universal research axle. Matched source plate centres, complete key axial spans, geometric graph and conservative source envelope separation. No chassis anchor, actual pinion mount, suspension locators, continuous solid clearance, load, torque, retention or assembly acceptance.',
 E=1e-7,r=x=>Math.round(x*1e6)/1e6||0,policy=Object.freeze({minimumEnvelopeGapLdu:.5,stationStepLdu:.5,shortBearingId:'11478',offsetArmId:'6632',offsetLdu:40,minimumLongitudinalTieOffsetLdu:40,collarId:'4265c'}),
 copy=x=>JSON.parse(JSON.stringify(x)),sourceShaft=id=>J.shafts.find(s=>s.id===id),sourceKey=id=>P.shaftProfiles.find(s=>s.id===id),sourceBearing=id=>P.bearings.find(s=>s.id===id),collar=P.collars.find(q=>q.id===policy.collarId),half=collar.thicknessLdu/2,
 axisGap=(a,b)=>Math.max(b[0]-a[1],a[0]-b[1]),absMin=(a,b)=>a>0?a:b<0?-b:0,
 absMax=(a,b)=>Math.max(Math.abs(a),Math.abs(b)),range=(c,h)=>[r(c-h),r(c+h)],
 native=(id,part,position,orientation=K.I,colour=part===policy.collarId?'14':part===policy.offsetArmId||part===policy.shortBearingId?'7':'0')=>({id,part,modelId:N.parts[part].modelId,position:position.map(r),matrix:K.mm(orientation,N.parts[part].matrix),colour});
 function box(p){
   const {center,size}=N.parts[p.part].boundsLdu,mid=p.position.map((v,i)=>v+p.matrix.slice(3*i,3*i+3).reduce((s,x,j)=>s+x*center[j],0)),h=mid.map((_,i)=>p.matrix.slice(3*i,3*i+3).reduce((s,x,j)=>s+Math.abs(x)*size[j]/2,0));
   return {min:mid.map((v,i)=>r(v-h[i])),max:mid.map((v,i)=>r(v+h[i]))};
 }
 function cylinderSeparation(bounds,axis,[lo,hi],radius){
   const dims=[0,1,2].filter(k=>k!==axis),rad=Math.hypot(...dims.map(k=>absMin(bounds.min[k],bounds.max[k])));
   return r(Math.max(axisGap([bounds.min[axis],bounds.max[axis]],[lo,hi]),rad-radius));
 }
 function shaftOption(seats,{minimumSignedTip=null,positiveOnly=false,minStuds=2,maxStuds=10}={}){
   const lo=Math.min(...seats.map(q=>q.interval[0])),hi=Math.max(...seats.map(q=>q.interval[1]));
   for(const a of J.shafts.filter(q=>q.nominalLengthStuds>=minStuds&&q.nominalLengthStuds<=maxStuds)){
     const profile=sourceKey(a.id),options=[];for(const span of profile.fullKeySpansLdu){
       const a1=hi-span[1],a2=lo-span[0];
       for(let k=Math.ceil((a1-E)/policy.stationStepLdu);k<=Math.floor((a2+E)/policy.stationStepLdu);k++){
         const c=k*policy.stationStepLdu,shaftSpan=range(c,a.sourceLengthLdu/2);
         if(positiveOnly&&c<=0||minimumSignedTip!==null&&shaftSpan[0]<minimumSignedTip-E)continue;
         const fullKey=span.map(x=>r(x+c)),margin=Math.min(lo-fullKey[0],fullKey[1]-hi,minimumSignedTip===null?Infinity:shaftSpan[0]-minimumSignedTip);
         options.push({part:a.id,lengthStuds:a.nominalLengthStuds,centreLdu:c,sourceSpanLdu:shaftSpan,fullKeySpanLdu:fullKey,marginLdu:r(margin),seats:seats.map(s=>({...s,minimumFullKeyCoverageMarginLdu:r(Math.min(s.interval[0]-fullKey[0],fullKey[1]-s.interval[1]))}))});
       }
     }
     if(options.length)return options.sort((a,b)=>b.marginLdu-a.marginLdu||Math.abs(a.centreLdu-(lo+hi)/2)-Math.abs(b.centreLdu-(lo+hi)/2)||a.centreLdu-b.centreLdu)[0];
   }return null;
 }
 function graph(parts,mates){
   const ids=new Set(parts),links=mates.map(m=>[m.shaft,m.host]),reach=(skip,seed=parts[0])=>{const seen=new Set([seed]),q=[seed];while(q.length){const n=q.shift();for(const [a,b] of links){const t=a===n?b:b===n?a:null;if(!t||t===skip||seen.has(t))continue;seen.add(t);q.push(t);}}return seen;},whole=reach(null);
   if(links.some(([a,b])=>!ids.has(a)||!ids.has(b)))throw Error('Incomplete nominal key graph.');
   return {nodes:parts.length,edges:links.length,connected:whole.size===parts.length,independentCrossRailPaths:['front-cradle-long-tie','rear-cradle-long-tie'].every(id=>ids.has(id)&&reach(id,'negative-inner-bearing').has('positive-inner-bearing')),closedGraphCycles:links.length-parts.length+1,structuralStrengthAccepted:false};
 }
 function caseEnvelope(){
   const s=R.search().selected,shift=s.proof.caseShiftRangeLdu,z=[D.envelopeLdu.min[2]+shift[0],D.envelopeLdu.max[2]+shift[1]],rad=Math.max(I.crownMaximumRadialLdu,I.maximumNonCrownRadialLdu);
   return {axialSpanLdu:z,radialLdu:rad,maxAbsAxialLdu:absMax(...z),caseShiftRangeLdu:shift};
 }
 function pinionEnvelopes(){
   const s=R.search().selected,P=s.mesh.pinionXRangeLdu,axial=[Math.min(P[0]-10,108.25+I.phaseBoundsLdu.shaft.min[0]-.5),Math.max(P[1]+10,108.25+I.phaseBoundsLdu.shaft.max[0]+.5)],rad=Math.max(I.pinion.maximumRadialLdu,I.stoppedAxle.maximumRadialLdu,I.halfBush.maximumRadialLdu);
   return [1,-1].map(sign=>({inputSign:sign,axialSpanLdu:sign>0?axial:axial.map(v=>-v).reverse(),radiusLdu:rad}));
 }
 function envelopeAudit(records,layout,diameter,track){
   const e=caseEnvelope(),p=pinionEnvelopes(),sourceWheel=J.wheelProfiles[diameter],cross=J.parts['62519'].boundsLdu,
    smallRouteRadial=Math.max(J.parts['62520'].maximumRadialLdu,Math.hypot(...cross.min.map((n,i)=>absMax(n,cross.max[i]))),...J.shafts.map(s=>s.maximumRadialLdu)),
    wheelBodyInnerLdu=10*track-Math.max(Math.abs(J.parts[sourceWheel.tyre].boundsLdu.min[2]),Math.abs(J.parts[sourceWheel.rim].boundsLdu.min[2])),
    movingWheelHardwareInnerLdu=Math.min(wheelBodyInnerLdu,...['negative','positive'].flatMap(s=>{const q=layout.selected[s],w=q.outer,support=w.support;return [support.boreSpanLdu[0],support.inboardCollarSpanLdu[0],support.outboardCollarSpanLdu[0],w.shaftTipRangeLdu[0],w.pivotLdu-Math.hypot(30,J.parts['62520'].maximumRadialLdu)];})),
    fixedInnerBearingSource=sourceBearing(layout.config.innerBearing),rows=[];
   for(const q of records){const b=box(q),caseGap=cylinderSeparation(b,2,e.axialSpanLdu,e.radialLdu),inputGap=Math.min(...p.map(v=>cylinderSeparation(b,0,v.axialSpanLdu,v.radiusLdu))),
    wheelGap=r(movingWheelHardwareInnerLdu-absMax(b.min[2],b.max[2])),centreRouteGap=q.id.endsWith('-inner-bearing')?null:r(absMin(b.min[0],b.max[0])-smallRouteRadial);
     rows.push({id:q.id,caseGapLdu:caseGap,inputCorridorGapLdu:inputGap,wheelHardwareGapLdu:wheelGap,smallCentralRouteGapLdu:centreRouteGap,sourceBox:b});
   }
   return {caseEnvelope:e,inputCorridors:p,centralRouteCrosswiseBoundLdu:r(smallRouteRadial),wheelHardwareInnerLdu:r(movingWheelHardwareInnerLdu),innerBearingProfile:fixedInnerBearingSource.id,rows,allBoundScreensPass:rows.every(q=>[q.caseGapLdu,q.inputCorridorGapLdu,q.wheelHardwareGapLdu,...q.smallCentralRouteGapLdu===null?[]:[q.smallCentralRouteGapLdu]].every(n=>n>=policy.minimumEnvelopeGapLdu-E)),fullSourceSweepAccepted:false};
 }
 function construct(layout,direction,diameter,track,extensions={negative:0,positive:0}){
   if(!['negative','positive'].every(side=>[0,20].includes(extensions[side])))throw Error('Only source 0L or 1L arm spacers are supported.');
   const q=layout.selected,config=layout.config,caseBox=caseEnvelope(),bearing=sourceBearing(config.innerBearing),mounts=bearing.mounts.filter(m=>m.type==='cross'&&Math.abs(m.offsetLdu)===policy.minimumLongitudinalTieOffsetLdu);
   if(mounts.length!==2||!config.innerCollars)return {reason:'Both mirrored cross-ended bearing plates and two axial collars required.'};
   // An un-offset tie passes through the rotating case cylinder. Do
   // not allow a visually sparse tooth phase to override this bound.
   if(direction===0)return {reason:'Direct cross-ties intersect the conservative rotating-case radial envelope.',directTieClearanceLdu:r(40-6-caseBox.radialLdu)};
   const records=[],newParts=[],mates=[],facePairs=[],shortTies=[],longTies=[],placed=(id,part,pos,orient)=>{const p=native(id,part,pos,orient);records.push(p);newParts.push(id);return p;},face=(a,b)=>facePairs.push([a,b].sort()),signs=[['negative',-1],['positive',1]],ends=[['front',-40],['rear',40]],arms={};
   for(const [side,sign] of signs){
     const c=q[side].inner.support.centreLdu,bearingId=side+'-inner-bearing',bp=native(bearingId,config.innerBearing,[0,0,sign*c]);records.push(bp);
     for(const [end,x] of ends){
       const prefix=side+'-'+end,arm=prefix+'-cradle-arm',tie=prefix+'-cradle-short-tie',inner=prefix+'-inboard-cradle-short-collar',outer=prefix+'-outboard-cradle-short-collar',ext=extensions[side],spacer=prefix+'-cradle-arm-spacer',centre=c+10+ext,
        seats=[{id:inner,interval:[c-15,c-5]},{id:bearingId,interval:[c-5,c+5]},...ext?[{id:spacer,interval:[c+5,c+5+ext]}]:[],{id:arm,interval:[c+5+ext,c+15+ext]},{id:outer,interval:[c+15+ext,c+25+ext]}],t=shaftOption(seats,{minimumSignedTip:caseBox.maxAbsAxialLdu+policy.minimumEnvelopeGapLdu,positiveOnly:true,minStuds:2,maxStuds:5});
       if(!t)return {reason:'No short shaft with full key seats and conservative case axial separation.'};
       placed(arm,policy.offsetArmId,[x,0,sign*centre],K.sz(90*direction));placed(tie,t.part,[x,0,sign*t.centreLdu]);
       placed(inner,policy.collarId,[x,0,sign*(c-10)]);placed(outer,policy.collarId,[x,0,sign*(c+20+ext)]);if(ext)placed(spacer,'3713',[x,0,sign*(c+5+ext/2)]);
       shortTies.push({id:tie,side,end,...t});for(const m of t.seats)mates.push({shaft:tie,host:m.id,type:'source-full-key-axial-envelope',keyMarginLdu:m.minimumFullKeyCoverageMarginLdu});
       face(inner,bearingId);if(ext){face(bearingId,spacer);face(spacer,arm);}else face(bearingId,arm);face(arm,outer);arms[prefix]={id:arm,centreLdu:centre};
     }
   }
   for(const [end,x] of ends){
     const tie=end+'-cradle-long-tie',y=direction*policy.offsetLdu,seats=[];
     for(const [side,sign] of signs){const a=arms[side+'-'+end],c=a.centreLdu,inId=side+'-'+end+'-inboard-cradle-long-collar',outId=side+'-'+end+'-outboard-cradle-long-collar',extent=(lo,hi)=>sign>0?[lo,hi]:[-hi,-lo];
       seats.push({id:a.id,interval:extent(c-5,c+5)},{id:inId,interval:extent(c-15,c-5)},{id:outId,interval:extent(c+5,c+15)});
       placed(inId,policy.collarId,[x,y,sign*(c-10)]);placed(outId,policy.collarId,[x,y,sign*(c+10)]);face(inId,a.id);face(outId,a.id);
     }
     const t=shaftOption(seats,{minStuds:2,maxStuds:10});if(!t)return {reason:'No source cross-tie length covers both plates and all collar seats.'};
     placed(tie,t.part,[x,y,t.centreLdu]);longTies.push({id:tie,end,...t});for(const m of t.seats)mates.push({shaft:tie,host:m.id,type:'source-full-key-axial-envelope',keyMarginLdu:m.minimumFullKeyCoverageMarginLdu});
   }
   const sourceBounds=envelopeAudit(records,layout,diameter,track),proof=graph(['negative-inner-bearing','positive-inner-bearing',...newParts],mates);
   if(!sourceBounds.allBoundScreensPass||!proof.connected||!proof.independentCrossRailPaths)return {reason:'Conservative source envelope or paired cross-rail graph rejected.',sourceBounds,proof};
   const margin=r(Math.min(...shortTies.map(t=>t.marginLdu),...longTies.map(t=>t.marginLdu),...sourceBounds.rows.flatMap(q=>[q.caseGapLdu,q.inputCorridorGapLdu,q.wheelHardwareGapLdu,...q.smallCentralRouteGapLdu===null?[]:[q.smallCentralRouteGapLdu]])));
   return {id:config.id+'/'+(direction<0?'raised':'lowered')+(extensions.negative||extensions.positive?'/spacers-'+extensions.negative+'-'+extensions.positive:''),direction,layout,records,newParts,mates,facePairs,shortTies,longTies,sourceBounds,proof,stationaryMarginLdu:margin,routeMarginLdu:layout.selected.marginLdu,marginLdu:r(Math.min(margin,layout.selected.marginLdu)),physicalFitCertified:false,stationaryGraphOnly:true,vehicleInstalled:false};
 }
 const cache=new Map();
 function assess(options={}){
   const key=[options.wheelDiameterMm,options.trackStuds,options.verticalTravelEachWayStuds??.75].join(':');if(cache.has(key))return copy(cache.get(key));
   const base=B.assess(options),attempts=[],candidates=[];
   if(base.configurationsWithTwoInboardCollars)for(const outerBearing of ['6632','32523'])for(const innerPhaseLdu of [0,5])for(const outerPhaseLdu of [0,5]){
     const old=['6632',outerBearing,innerPhaseLdu,outerPhaseLdu,'two-inner-collars'].join('/');if(!base.layoutCounts.some(q=>q.id===old&&q.pairedPartCombinations>0))continue;
     const config={id:['11478',outerBearing,innerPhaseLdu,outerPhaseLdu,'two-inner-collars'].join('/'),innerBearing:'11478',outerBearing,innerPhaseLdu,outerPhaseLdu,innerCollars:true},layout=B.evaluateLayout(options,config);
     if(!layout.selected)continue;
     for(const direction of [0,-1,1]){const result=construct(layout,direction,options.wheelDiameterMm,options.trackStuds);attempts.push({config:config.id,direction,status:result.id?'geometry-screened-stationary-graph':'withheld',reason:result.reason??null,directTieClearanceLdu:result.directTieClearanceLdu??null});if(result.id)candidates.push(result);}
   }
   candidates.sort((a,b)=>b.marginLdu-a.marginLdu||b.stationaryMarginLdu-a.stationaryMarginLdu||a.layout.selected.maximumBendDeg-b.layout.selected.maximumBendDeg||a.id.localeCompare(b.id));
   const out={schema,scope,policy,status:candidates.length?'stationary-key-graph-research':'withheld',attempts,candidates:candidates.length,selected:candidates[0]??null,alternatives:candidates.slice(0,8),pinionInstalled:false,chassisMounted:false,structuralStrengthAccepted:false,shaftRotationAccepted:false,physicalFitCertified:false,vehicleInstalled:false};cache.set(key,out);return copy(out);
 }
 function diagnostic(options,pose='neutral',candidateId=null){
   if(!['neutral','bump','droop'].includes(pose))throw Error('Choose neutral, bump or droop.');
   const report=assess(options),q=candidateId?report.alternatives.find(c=>c.id===candidateId):report.selected;if(!q)throw Error('No stationary cradle geometry option.');
   return diagnosticCandidate(options,pose,q,report);
 }
 function diagnosticCandidate(options,pose,q,report=null){
   const parent=B.diagnostic(options,pose,q.layout.config),replacement=new Map(q.records.filter(r=>r.id.endsWith('-inner-bearing')).map(r=>[r.id,r])),
    records=parent.records.map(p=>replacement.get(p.id)??p).concat(q.records.filter(r=>q.newParts.includes(r.id))),
    ldr=['0 Technic Design Lab - STATIONARY KEYED CRADLE SOURCE RESEARCH - '+pose.toUpperCase(),'0 NOT FOR ASSEMBLY OR PURCHASE. No pinion installation, suspension linkages, chassis attachment or accepted load/rotation/retention.','0 '+scope,'0 Individual official LDraw source components, CC BY 4.0.',...records.flatMap(p=>['0 !TECHNIC_DIAGNOSTIC_ID '+p.id,'1 '+[p.colour,...p.position,...p.matrix,p.modelId+'.dat'].join(' ')])].join('\n')+'\n';
   return {schema,records,ldr,pose,family:'universal-3l',candidate:q,report,physicalFitCertified:false,vehicleInstalled:false};
 }
 return Object.freeze({schema,scope,policy,assess,diagnostic,diagnosticCandidate,construct,shaftOption,cylinderSeparation});
});
