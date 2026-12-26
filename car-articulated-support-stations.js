/* Bounded co-design of the universal route and actual source axial support
 * stations. This is not a chassis/suspension linkage or retained mechanism. */
(function(root,factory){const l=typeof module==='object'&&module.exports,p=factory(l?require('./car-articulated-drive-search'):root.TechnicArticulatedDriveSearch,l?require('./car-articulated-bearing-source-profile'):root.TechnicArticulatedBearingSourceProfile,l?require('./car-articulated-joint-source-profile'):root.TechnicArticulatedJointSourceProfile,l?require('./cad-native-parts'):root.TechnicCadNativeParts);if(l)module.exports=p;else root.TechnicArticulatedSupportStations=p;})(typeof globalThis!=='undefined'?globalThis:this,function(A,B,P,N){
 'use strict';
 const schema='technic-articulated-support-stations-v1',E=1e-7,r=x=>Math.round(x*1e6)/1e6||0,policy=Object.freeze({minimumUninterruptedKeyLdu:10,minimumAxialGapLdu:.5,stationGridLdu:10,independentGridPhasesLdu:[0,5],maximumReportedLayouts:6}),scope='Competing source bearing and collar axial stations constrained during the double-universal route search. Station grids are hypotheses for independently mounted subassemblies, not established mating points. Finite radial gaps, linkage and stops remain unaccepted.',
   shaft=id=>B.shaftProfiles.find(q=>q.id===id),length=id=>P.shafts.find(q=>q.id===id)?.sourceLengthLdu,bearing=id=>B.bearings.find(q=>q.id===id),collar=B.collars.find(q=>q.id==='4265c'),half=collar.thicknessLdu/2,clear=policy.minimumAxialGapLdu;
 const span=(id,tip)=>shaft(id).fullKeySpansLdu.map(q=>q.map(v=>v+tip+length(id)/2)),overlap=(a,b)=>Math.max(0,Math.min(a[1],b[1])-Math.max(a[0],b[0])),
   covered=(id,tip,interval)=>span(id,tip).some(q=>q[0]<=interval[0]+E&&q[1]>=interval[1]-E),
   stations=(lo,hi,phase)=>Array.from({length:Math.max(0,Math.floor((hi-phase+E)/policy.stationGridLdu)-Math.ceil((lo-phase-E)/policy.stationGridLdu)+1)},(_,i)=>(Math.ceil((lo-phase-E)/policy.stationGridLdu)+i)*policy.stationGridLdu+phase);
 function keyInsertion(id,e,from='positive'){
   if(!shaft(id)||!Number.isFinite(e)||e<0||e>length(id)+E)throw Error('Unsupported shaft or tip insertion.');
   const l=length(id)/2,interval=from==='positive'?[l-e,l]:[-l,-l+e],runs=shaft(id).fullKeySpansLdu.map(q=>overlap(q,interval)),continuous=Math.max(0,...runs);
   return {id,from,depthLdu:r(e),totalFullKeyLdu:r(runs.reduce((s,v)=>s+v,0)),longestUninterruptedFullKeyLdu:r(continuous),meetsUninterruptedPolicy:continuous>=policy.minimumUninterruptedKeyLdu-E,fitAccepted:false};
 }
 function choose(rows){return rows.sort((a,b)=>b.marginLdu-a.marginLdu||a.centreLdu-b.centreLdu)[0]??null;}
 function inner(q,config){
   const b=bearing(config.innerBearing),h=b.thicknessLdu/2,tip=q.differentialTipLdu,spanLo=q.caseReservedOuterLdu,spanHi=q.sourceNonKeyBodyBeginLdu,
   reserve=config.innerCollars?collar.thicknessLdu+clear:0,key=keyInsertion(q.inputAxle,q.socketInsertionLdu);
   if(!key.meetsUninterruptedPolicy)return null;
   const rows=[];for(const c of stations(spanLo+clear+reserve+h,spanHi-clear-reserve-h,config.innerPhaseLdu)){
     const bore=[c-h,c+h],before=config.innerCollars?[bore[0]-clear-collar.thicknessLdu,bore[0]-clear]:null,after=config.innerCollars?[bore[1]+clear,bore[1]+clear+collar.thicknessLdu]:null;
     if(!covered(q.inputAxle,tip,bore)||before&&!covered(q.inputAxle,tip,before)||after&&!covered(q.inputAxle,tip,after))continue;
     const margin=Math.min((before??bore)[0]-spanLo-clear,spanHi-(after??bore)[1]-clear,key.longestUninterruptedFullKeyLdu-policy.minimumUninterruptedKeyLdu);
     if(margin>=-E)rows.push({bearing:b.id,centreLdu:c,boreSpanLdu:bore,inboardCollarSpanLdu:before,outboardCollarSpanLdu:after,mounts:b.mounts,marginLdu:r(margin),key,sourceRadialGapLdu:b.worstSampledGapLdu,structuralMountAccepted:false,retentionAccepted:false});
   }return choose(rows);
 }
 function outer(q,config){
   const b=bearing(config.outerBearing),h=b.thicknessLdu/2,tip=q.shaftTipRangeLdu[0],spanLo=q.outerSourceBodyMouthLdu,spanHi=q.hubSpanLdu[0],outerCollar=[q.hubSpanLdu[1]+clear,q.hubSpanLdu[1]+clear+collar.thicknessLdu],key=keyInsertion(q.wheelAxle,q.socketInsertionLdu,'negative');
   if(!key.meetsUninterruptedPolicy||!covered(q.wheelAxle,tip,q.hubSpanLdu)||!covered(q.wheelAxle,tip,outerCollar))return null;
   const rows=[];for(const c of stations(spanLo+clear+collar.thicknessLdu+clear+h,Math.min(spanHi-clear-h,config.outerBearingMaximumLdu??Infinity),config.outerPhaseLdu)){
     const bore=[c-h,c+h],before=[bore[0]-clear-collar.thicknessLdu,bore[0]-clear];
     if(!covered(q.wheelAxle,tip,bore)||!covered(q.wheelAxle,tip,before))continue;
     const margin=Math.min(before[0]-spanLo-clear,spanHi-bore[1]-clear,key.longestUninterruptedFullKeyLdu-policy.minimumUninterruptedKeyLdu,q.shaftTipRangeLdu[1]-A.policy.ordinaryAxleTipChamferReserveLdu-outerCollar[1]);
     if(margin>=-E)rows.push({bearing:b.id,centreLdu:c,boreSpanLdu:bore,inboardCollarSpanLdu:before,outboardCollarSpanLdu:outerCollar,mounts:b.mounts,marginLdu:r(margin),key,sourceRadialGapLdu:b.worstSampledGapLdu,structuralMountAccepted:false,retentionAccepted:false});
   }return choose(rows);
 }
 function middle(q){
   const fixed=keyInsertion(q.middleAxle,q.fixedSocketInsertionLdu,'negative'),sliding=keyInsertion(q.middleAxle,q.middleInsertionRangeLdu[0],'positive');
   if(!fixed.meetsUninterruptedPolicy||!sliding.meetsUninterruptedPolicy)return null;
   return {fixed,slidingAtMaximumExtension:sliding,marginLdu:r(Math.min(fixed.longestUninterruptedFullKeyLdu,sliding.longestUninterruptedFullKeyLdu)-policy.minimumUninterruptedKeyLdu),physicalKeyFitAccepted:false};
 }
 function constraints(config){return {family:'universal-3l',inner:q=>inner(q,config),outer:q=>outer(q,config),middle};}
 const configs=[];for(const innerBearing of ['6632','32523'])for(const outerBearing of ['6632','32523'])for(const innerPhaseLdu of policy.independentGridPhasesLdu)for(const outerPhaseLdu of policy.independentGridPhasesLdu)for(const innerCollars of [true,false])configs.push({id:[innerBearing,outerBearing,innerPhaseLdu,outerPhaseLdu,innerCollars?'two-inner-collars':'bearings-only-inboard'].join('/'),innerBearing,outerBearing,innerPhaseLdu,outerPhaseLdu,innerCollars});
 function evaluateLayout(options,config){
   if(!config||!bearing(config.innerBearing)||!bearing(config.outerBearing)||!policy.independentGridPhasesLdu.includes(config.innerPhaseLdu)||!policy.independentGridPhasesLdu.includes(config.outerPhaseLdu)||typeof config.innerCollars!=='boolean'||config.outerBearingMaximumLdu!==undefined&&(!Number.isFinite(config.outerBearingMaximumLdu)||config.outerBearingMaximumLdu<=0))throw Error('Unsupported station layout.');
   const report=A.assess(options,constraints(config)),f=report.families[0];if(!f)return {config,pairedPartCombinations:0,selected:null};
   return {config,pairedPartCombinations:f.pairedPartCombinations,negative:f.negative,positive:f.positive,selected:f.selected};
 }
 const cache=new Map(),copy=x=>JSON.parse(JSON.stringify(x));
 function assess(options={}){
   const k=[options.wheelDiameterMm,options.trackStuds,options.verticalTravelEachWayStuds??A.policy.defaultVerticalTravelEachWayStuds].join(':');if(cache.has(k))return copy(cache.get(k));
   const base=A.assess(options),rows=[];
   if(base.families.find(q=>q.family==='universal-3l')?.selected)for(const c of configs){
     rows.push(evaluateLayout(options,c));
   }
   const feasible=rows.filter(q=>q.selected).sort((a,b)=>Number(b.config.innerCollars)-Number(a.config.innerCollars)||b.selected.marginLdu-a.selected.marginLdu||b.selected.maximumBendDeg-a.selected.maximumBendDeg||a.config.id.localeCompare(b.config.id)),
    out={schema,scope,policy,status:feasible.length?'axial-station-options-only':'withheld',wheelDiameterMm:base.wheelDiameterMm,trackStuds:base.trackStuds,verticalTravelEachWayStuds:base.verticalTravelEachWayStuds,configurationsTested:rows.length,configurationsWithRoute:feasible.length,configurationsWithTwoInboardCollars:feasible.filter(q=>q.config.innerCollars).length,selected:feasible[0]??null,alternatives:feasible.slice(0,policy.maximumReportedLayouts),layoutCounts:rows.map(({config,pairedPartCombinations,negative,positive})=>({id:config.id,pairedPartCombinations,negative,positive})),shaftRotationAccepted:false,retentionAccepted:false,structuralMountAccepted:false,physicalFitCertified:false,vehicleInstalled:false};
   cache.set(k,out);return copy(out);
 }
 function diagnostic(options,pose='neutral',config=null){
   const a=config?{...options,verticalTravelEachWayStuds:options.verticalTravelEachWayStuds??A.policy.defaultVerticalTravelEachWayStuds,selected:evaluateLayout(options,config)}:assess(options),q=a.selected;if(!q?.selected)throw Error('No paired source axial support station option.');
   const d=A.routeDiagnostic({...options,familyId:'universal-3l',pose},constraints(q.config)),records=d.records.slice(),h=pose==='bump'?20*a.verticalTravelEachWayStuds:pose==='droop'?-20*a.verticalTravelEachWayStuds:0;
   for(const [name,sign] of [['negative',-1],['positive',1]])for(const [end,shift,s] of [['inner',0,q.selected[name].inner.support],['outer',h,q.selected[name].outer.support]]){
     const b=bearing(s.bearing),n=N.parts[b.id],matrix=n.matrix;
     // Source transform gives beam along longitudinal X with round bore at
     // origin, reference bearing position translated to its support station.
     records.push({id:name+'-'+end+'-bearing',modelId:n.modelId,position:[n.offset[0]-20*b.port,n.offset[1]-shift,sign*s.centreLdu+n.offset[2]],matrix,colour:'7'});
     for(const [key,interval] of [['inboard',s.inboardCollarSpanLdu],['outboard',s.outboardCollarSpanLdu]])if(interval)records.push({id:name+'-'+end+'-'+key+'-collar',modelId:collar.modelId,position:[0,-shift,sign*(interval[0]+interval[1])/2],matrix:N.parts[collar.id].matrix,colour:'14'});
   }
   const ldr=['0 Technic Design Lab - UNMOUNTED ARTICULATED SHAFT BEARING AND COLLAR STATIONS - '+pose.toUpperCase(),'0 NOT FOR ASSEMBLY OR PURCHASE. Source radial gap and axial retention, attachment, differential running motion and suspension remain unverified.','0 '+scope,'0 Individual official LDraw source components, CC BY 4.0.',...records.flatMap(p=>['0 !TECHNIC_DIAGNOSTIC_ID '+p.id,'1 '+[p.colour,...p.position,...p.matrix,p.modelId+'.dat'].join(' ')])].join('\n')+'\n';
   return {schema,records,ldr,pose,family:'universal-3l',report:a,physicalFitCertified:false,shaftRotationAccepted:false,vehicleInstalled:false};
 }
 return Object.freeze({schema,policy,scope,keyInsertion,assess,evaluateLayout,diagnostic});
});
