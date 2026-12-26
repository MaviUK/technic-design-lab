/* Coordinate existing source-window pinion support with the original
 * keyed stationary articulated cage. Separate nominal/source research. */
(function(root,factory){const l=typeof module==='object'&&module.exports,p=factory(l?require('./car-articulated-stationary-cradle'):root.TechnicArticulatedStationaryCradle,l?require('./car-differential-input'):root.TechnicDifferentialInput,l?require('./cad-native-parts'):root.TechnicCadNativeParts,l?require('./cad-bridge'):root.TechnicCadBridge,l?require('./connections'):root.TechnicConnections,l?require('./car-differential-input-source-profile'):root.TechnicDifferentialInputSourceProfile);if(l)module.exports=p;else root.TechnicArticulatedPinionBridge=p;})(typeof globalThis!=='undefined'?globalThis:this,function(C,I,N,B,V,P){
 'use strict';
 const schema='technic-articulated-pinion-bridge-v1',scope='Original orthogonal connector bridge between the separate keyed articulated cradle and a retained source-window perpendicular input. Nominal connection graph, source axial and conservative envelope screens, no continuous internal gear/pinion running fit, actual torque, suspension linkage, chassis mounting, assembly order or physical buildability.',
 E=1e-7,r=x=>Math.round(x*1e6)/1e6||0,copy=x=>JSON.parse(JSON.stringify(x)),policy=Object.freeze({minimumCaseGapLdu:.5,adapterPart:'6536',rootBeamPart:'32523',pinPart:'2780',adapterStationsLdu:[40,60],maximumBaseCandidates:8}),
  moving=new Set(['input-shaft','input-pinion','input-pinion-stop','input-front-stop','input-rear-stop']),
  rootPinPrefix='input-root-pin-',pinMatrix=[1,0,0,0,0,1,0,-1,0],baseInputs=new Map(),pair=(a,b)=>[a,b].sort().join('/'),overlap=(a,b)=>Math.min(a[1],b[1])-Math.max(a[0],b[0])>E,
   record=(id,part,position,matrix,colour)=>({id,part,modelId:N.parts[part].modelId,position,matrix,colour});
 function prior(diameter){
   if(!baseInputs.has(diameter)){const q=I.generate({wheelDiameterMm:diameter});if(q.status!=='nominal-supported-source-pinion-diagnostic')throw Error('Existing source-window supported input unavailable.');
     baseInputs.set(diameter,{records:q.records.filter(r=>r.id.match(/^(input-|middle-pin|station-b-pin)/)&&r.id!=='input-root'),movingPlacements:q.regularPlacements.filter(p=>moving.has(p.id)),summary:{sign:q.summary.sign,shaftTravelLdu:q.summary.shaftTravelLdu,relativeGearTravelLdu:q.summary.relativeGearTravelLdu,absolutePinionCentreRangeLdu:q.summary.absolutePinionCentreRangeLdu,shaftKeyedSpanLdu:q.summary.shaftKeyedSpanLdu,coverage:q.summary.coverage,meshWindow:q.summary.meshWindow,sourcePhaseDeg:q.summary.sourcePhaseDeg}});
   }return baseInputs.get(diameter);
 }
 function box(p){const {centre,size,center}=N.parts[p.part].boundsLdu,c=centre??center,b=p.position.map((x,i)=>x+p.matrix.slice(i*3,i*3+3).reduce((s,n,j)=>s+n*c[j],0)),h=b.map((_,i)=>p.matrix.slice(3*i,3*i+3).reduce((s,n,j)=>s+Math.abs(n)*size[j]/2,0));return {min:b.map((x,i)=>r(x-h[i])),max:b.map((x,i)=>r(x+h[i]))};}
 function bridgeRecords(direction,negativeZ,positiveZ){
   return [[-1,negativeZ],[1,positiveZ]].flatMap(([sign,z])=>[
     record('input-adapter-'+sign,policy.adapterPart,[40,direction*40,z],[0,0,direction,0,-direction,0,1,0,0],'7'),
     record('input-root-beam-'+sign,policy.rootBeamPart,[60,direction*20,z],[0,1,0,0,0,direction,direction,0,0],'7'),
     record(rootPinPrefix+sign,policy.pinPart,[70,0,z],pinMatrix,'0'),
     record('input-adapter-pin-'+sign,policy.pinPart,[50,direction*20,z],pinMatrix,'0')
   ]);
 }
 function graph(placements,base,all){
   const v=V.validateAssembly(placements),m=v.mates??[],keys=new Set(m.map(q=>pair(q.shaft,q.host))),has=(a,b,type)=>m.some(q=>q.shaft===a&&q.host===b&&(!type||q.type===type));
   if(!v.ok||v.components.length!==1||base.mates.some(q=>!keys.has(pair(q.shaft,q.host))))return {accepted:false,issues:v.issues,componentCount:v.components.length};
   const paths=[-1,1].map(sign=>{const adapter='input-adapter-'+sign,bridge='input-root-beam-'+sign,ap='input-adapter-pin-'+sign,rp=rootPinPrefix+sign;return {sign,pairs:[['rear-cradle-long-tie',adapter,'keyed'],[ap,adapter,'pin-joint'],[ap,bridge,'pin-joint'],[rp,bridge,'pin-joint'],[rp,'input-station-a','pin-joint']].map(([a,b,type])=>({shaft:a,host:b,type,accepted:has(a,b,type)}))};}),
    axial=[['input-station-a','free-rotation'],['input-station-b','free-rotation'],['input-pinion','keyed'],['input-pinion-stop','keyed'],['input-front-stop','keyed'],['input-rear-stop','keyed']].map(([host,type])=>({host,type,accepted:has('input-shaft',host,type)}));
   return {accepted:paths.every(q=>q.pairs.every(p=>p.accepted))&&(!all||axial.every(x=>x.accepted)),componentCount:v.components.length,partCount:placements.length,mateCount:m.length,issues:v.issues,retainedCradlePairs:base.mates.length,paths,axial:all?axial:[],mates:m,physicalFitCertified:false};
 }
 function construct(options,original,extensions,negativeZ,positiveZ){
   const base=C.construct(original.layout,original.direction,options.wheelDiameterMm,options.trackStuds,extensions);
   if(!base.id)return {reason:base.reason};
   const old=prior(options.wheelDiameterMm),fixed=old.records.filter(q=>!moving.has(q.id)),movingRecords=old.records.filter(q=>moving.has(q.id)),add=bridgeRecords(base.direction,negativeZ,positiveZ),bound=base.sourceBounds.caseEnvelope,input=base.sourceBounds.inputCorridors[0],rail=base.longTies.find(q=>q.end==='rear'),adapters=[];
   for(const q of add.filter(q=>q.part===policy.adapterPart)){
     const b=box(q),span=[b.min[2],b.max[2]],z=q.position[2],caseGap=C.cylinderSeparation(b,2,bound.axialSpanLdu,bound.radialLdu);
     if(caseGap<policy.minimumCaseGapLdu-E)return {reason:'Adapter intrudes into conservative rotating-case envelope.',caseGapLdu:caseGap,adapterZLdu:z};
     if(span[0]<rail.fullKeySpanLdu[0]-E||span[1]>rail.fullKeySpanLdu[1]+E||rail.seats.some(s=>overlap(span,s.interval)))return {reason:'Adapter station lacks complete real rail key span or overlaps a retained plate/collar.',adapterZLdu:z};
     const faces=rail.seats.filter(s=>Math.abs(s.interval[0]-span[1])<E||Math.abs(s.interval[1]-span[0])<E).map(s=>s.id);adapters.push({id:q.id,centreZLdu:z,sourceSpanLdu:span,keyMarginLdu:r(Math.min(span[0]-rail.fullKeySpanLdu[0],rail.fullKeySpanLdu[1]-span[1])),caseGapLdu:caseGap,faceHosts:faces});
   }
   const newBounds=add.map(q=>{const b=box(q);return {id:q.id,sourceBox:b,caseGapLdu:C.cylinderSeparation(b,2,bound.axialSpanLdu,bound.radialLdu),inputCorridorGapLdu:C.cylinderSeparation(b,0,input.axialSpanLdu,input.radiusLdu),centralRouteGapLdu:r(b.min[0]-base.sourceBounds.centralRouteCrosswiseBoundLdu),wheelHardwareGapLdu:r(base.sourceBounds.wheelHardwareInnerLdu-Math.max(Math.abs(b.min[2]),Math.abs(b.max[2])))};});
   if(newBounds.some(q=>[q.caseGapLdu,q.inputCorridorGapLdu,q.centralRouteGapLdu,q.wheelHardwareGapLdu].some(n=>n<policy.minimumCaseGapLdu-E)))return {reason:'A bridge source bound enters the case, input or articulated wheel corridor.'};
   const fixedRecords=base.records.concat(fixed,add),ldr=fixedRecords.flatMap(q=>['0 !TECHNIC_ID '+q.id,'1 '+[16,...q.position,...q.matrix,q.modelId+'.dat'].join(' ')]).join('\n'),raw=B.importModel(ldr).placements,stationary=graph(raw,base,false);
   if(!stationary.accepted)return {reason:'Nominal stationary bridge graph or preserved cradle mates rejected.',issues:stationary.issues};
   const full=graph(raw.concat(old.movingPlacements),base,true);if(!full.accepted)return {reason:'Nominal retained two-bearing input or keyed stop graph rejected.',issues:full.issues};
   const facePairs=base.facePairs.slice(),face=(a,b)=>facePairs.push([a,b].sort());
   for(const sign of [-1,1]){face('input-adapter-'+sign,'input-root-beam-'+sign);face('input-root-beam-'+sign,'input-station-a');}
   for(const a of adapters)for(const f of a.faceHosts)face(a.id,f);
   for(const p of [['input-station-a','input-middle'],['input-middle','input-station-b']])face(...p);
   const extraRecords=fixed.concat(add,movingRecords),margin=r(Math.min(base.marginLdu,...newBounds.flatMap(q=>[q.caseGapLdu,q.inputCorridorGapLdu,q.centralRouteGapLdu,q.wheelHardwareGapLdu]))),
     id=base.id+'/input-'+negativeZ+'-'+positiveZ;
   return {id,base,extensions,negativeAdapterZLdu:negativeZ,positiveAdapterZLdu:positiveZ,adapters,newBounds,stationary,full,extraRecords,facePairs,retainedInput:old.summary,marginLdu:margin,nominalInputGraphAccepted:true,sourceRunningClearanceAccepted:false,chassisMounted:false,vehicleInstalled:false,physicalFitCertified:false};
 }
 function assess(options={}){
   const key=[options.wheelDiameterMm,options.trackStuds,options.verticalTravelEachWayStuds??.75].join(':');if(cache.has(key))return copy(cache.get(key));
   const a=C.assess(options),attempts=[],candidates=[];
   for(const base of a.alternatives.slice(0,policy.maximumBaseCandidates)){
     // Positive source crown extends further along its axle. Recompute the
     // missing room with an actual 1L spacer, never shift the bearing/pinion.
     for(const spec of [{extensions:{negative:0,positive:0},n:-40,p:40},{extensions:{negative:0,positive:20},n:-40,p:60},{extensions:{negative:20,positive:0},n:-60,p:40},{extensions:{negative:20,positive:20},n:-60,p:60}]){
       let q;try{q=construct(options,base,spec.extensions,spec.n,spec.p);}catch(e){q={reason:'Candidate source/nominal mapping unavailable: '+e.message};}
       attempts.push({base:base.id,extensions:spec.extensions,negativeZ:spec.n,positiveZ:spec.p,status:q.id?'nominal-source-corridor-candidate':'withheld',reason:q.reason??null,caseGapLdu:q.caseGapLdu??null,issues:q.issues??[]});if(q.id)candidates.push(q);
     }
   }
   candidates.sort((a,b)=>b.marginLdu-a.marginLdu||a.extraRecords.length+a.base.records.length-(b.extraRecords.length+b.base.records.length)||a.id.localeCompare(b.id));
   const q={schema,scope,policy,status:candidates.length?'nominal-pinion-cradle-graph-research':'withheld',attempts,candidates:candidates.length,selected:candidates[0]??null,alternatives:candidates.slice(0,8),sourceRunningClearanceAccepted:false,vehicleInstalled:false,physicalFitCertified:false};cache.set(key,q);return copy(q);
 }
 const cache=new Map();
 function diagnostic(options,pose='neutral',candidateId=null){
   const a=assess(options),q=candidateId?a.alternatives.find(x=>x.id===candidateId):a.selected;if(!q)throw Error('No paired cradle-mounted source pinion research option.');
   return diagnosticCandidate(options,pose,q,a);
 }
 function diagnosticCandidate(options,pose,q,a=null){
   const base=C.diagnosticCandidate(options,pose,q.base),records=base.records.concat(q.extraRecords),ldr=['0 Technic Design Lab - CRADLE-MOUNTED PERPENDICULAR PINION SOURCE RESEARCH - '+pose.toUpperCase(),'0 NOT FOR ASSEMBLY OR PURCHASE. Nominal internal graph; pinion tooth/shaft bore and differential internal motion unverified.','0 '+scope,'0 Individual official LDraw source components, CC BY 4.0.',...records.flatMap(p=>['0 !TECHNIC_DIAGNOSTIC_ID '+p.id,'1 '+[p.colour,...p.position,...p.matrix,p.modelId+'.dat'].join(' ')])].join('\n')+'\n';
   return {schema,pose,family:'universal-3l',records,ldr,candidate:q,base,report:a,physicalFitCertified:false,vehicleInstalled:false};
 }
 return Object.freeze({schema,scope,policy,assess,diagnostic,diagnosticCandidate,construct});
});
