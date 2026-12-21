/* v0.40: local evidence worksheet for the original adjustable compound.
 * No measurement or buildability claims are manufactured or promoted. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports;
 const api=factory(local?require('./two-stage-gearbox'):root.TechnicTwoStageGearboxes,
   local?require('./editor-model'):root.TechnicEditorModel);
 if(local)module.exports=api;else root.TechnicAxialPhysicalCalibration=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(S,M){
 'use strict';
 const schema='technic-axial-physical-calibration-v1',mmPerStud=8,
   partIds=['3713','4265c'],shaftIds=['input-axle','intermediate-axle','output-axle'],
   gearIds=['stage1-driver','stage1-driven','stage2-driver','stage2-driven'],
   rotations=['not-attempted','free-three-input-turns','binding-observed','incomplete'],
   round=n=>Math.round(n*1e6)/1e6,fail=s=>{throw Error(s);},
   blankReadings=()=>[null,null,null],record=ids=>Object.fromEntries(ids.map(id=>[id,blankReadings()])),
   instrument=()=>({description:'',resolutionMm:null,zeroChecked:false});
 function checkedModel(raw){
   if(!Array.isArray(raw)||raw.length>30)fail('Load an original retained compound gearbox first.');
   const placements=M.validate(raw),review=S.review(placements),axial=review.axialReview;
   if(review.status!=='nominal-preflight-pass'||review.externalFixtureRequired||!axial||
      axial.status!=='conditional-nominal-stack-pass'||!(axial.runningClearanceStuds>0)||
      axial.halfSpacerCount!==7||axial.exteriorBushCount!==6||
      !shaftIds.every(id=>axial.shafts.some(s=>s.axleId===id))||
      !gearIds.every(id=>axial.shafts.some(s=>s.gears.some(g=>g.id===id))))
     fail('Choose a valid original adjustable compound with its own supporting frame; fixture-only or zero-gap designs are not supported by this worksheet.');
   return {placements,review,axial};
 }
 function blank(placements){
   return {placements:placements?checkedModel(placements).placements:null,
     date:'',rigLabel:'',calliper:instrument(),travelGauge:instrument(),
     bushes:Object.fromEntries(partIds.map(id=>[id,{specimen:'',notes:'',widthMm:blankReadings()}])),
     rig:{matchesDesign:false,unpowered:false,shaftEndPlayMm:record(shaftIds),
       gearTravelMm:record(gearIds),rotation:'not-attempted',notes:''}};
 }
 function str(x,label,max){if(typeof x!=='string'||x.length>max)fail(label+' must be text of at most '+max+' characters.');return x.trim();}
 function bool(x,label){if(typeof x!=='boolean')fail(label+' must be a boolean.');return x;}
 function num(x,label,min,max){
   if(x===null)return null;
   if(typeof x!=='number'||!Number.isFinite(x)||x<min||x>max)fail(label+' must be between '+min+' and '+max+' mm, or blank.');
   return x;
 }
 function slots(x,label,min,max){
   if(!Array.isArray(x)||x.length!==3)fail(label+' requires exactly three reading slots.');
   return x.map((n,i)=>num(n,label+' reading '+(i+1),min,max));
 }
 function inst(x,label){
   return {description:str(x?.description,label+' description',100),resolutionMm:num(x?.resolutionMm,label+' resolution',.001,2),zeroChecked:bool(x?.zeroChecked,label+' zero check')};
 }
 function validate(input){
   if(!input||typeof input!=='object')fail('Provide a worksheet.');
   const model=checkedModel(input.placements),date=str(input.date,'Date',10);
   if(date&&(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date))fail('Invalid measurement date.');
   const r=input.rig||{};
   return {model,data:{placements:model.placements,date,rigLabel:str(input.rigLabel,'Rig identifier',100),
     calliper:inst(input.calliper,'Calliper'),travelGauge:inst(input.travelGauge,'Travel gauge'),
     bushes:Object.fromEntries(partIds.map(id=>{
       const x=input.bushes?.[id];return [id,{specimen:str(x?.specimen,id+' specimen',100),notes:str(x?.notes,id+' notes',250),widthMm:slots(x?.widthMm,id+' axial thickness',.001,20)}];
     })),
     rig:{matchesDesign:bool(r.matchesDesign,'Matches reference design'),unpowered:bool(r.unpowered,'Unpowered rig'),
       shaftEndPlayMm:Object.fromEntries(shaftIds.map(id=>[id,slots(r.shaftEndPlayMm?.[id],id+' total end play',0,20)])),
       gearTravelMm:Object.fromEntries(gearIds.map(id=>[id,slots(r.gearTravelMm?.[id],id+' relative axial travel',0,20)])),
       rotation:rotations.includes(r.rotation)?r.rotation:fail('Invalid rotation observation.'),notes:str(r.notes,'Observations',1000)}}};
 }
 function summarize(readings,resolution){
   const entered=readings.filter(n=>n!==null),count=entered.length;
   if(count!==3)return {count,statistics:null,repeatability:count?'incomplete':'not-recorded'};
   const mean=entered.reduce((s,n)=>s+n,0)/3,minimum=Math.min(...entered),maximum=Math.max(...entered),range=maximum-minimum;
   return {count,statistics:{mean:round(mean),minimum:round(minimum),maximum:round(maximum),range:round(range),
     sampleStdDev:round(Math.sqrt(entered.reduce((s,n)=>s+(n-mean)**2,0)/2))},
     repeatability:resolution===null?'resolution-not-recorded':range>2*resolution+1e-9?'spread-exceeds-two-resolution-increments':'spread-within-two-resolution-increments'};
 }
 function comparison(readings,inst,reference,eligible,reason){
   const summary=summarize(readings,inst.resolutionMm),s=summary.statistics;
   const out={readings,...summary,referenceMm:round(reference),referenceKind:'nominal-envelope-model',differenceMm:null,
     expandedObservedRangeMm:null,comparisonStatus:'not-compared',reason};
   if(eligible&&s){
     const lo=round(s.minimum-inst.resolutionMm),hi=round(s.maximum+inst.resolutionMm);
     out.expandedObservedRangeMm=[lo,hi];out.differenceMm=round(s.mean-reference);
     out.comparisonStatus=reference<lo-1e-9?'nominal-below-observed-range':reference>hi+1e-9?'nominal-above-observed-range':'nominal-inside-observed-range';
     out.reason='Observed min/max expanded by one display increment; descriptive only, not an uncertainty interval or fit acceptance.';
   }else if(eligible)out.reason='Record three independent readings.';
   return out;
 }
 const ready=i=>!!i.description&&i.resolutionMm!==null&&i.zeroChecked;
 function report(input){
   const {model,data}=validate(input),{review,axial}=model;
   const calliperReady=ready(data.calliper),gaugeReady=ready(data.travelGauge),
     rigReady=!!data.rigLabel&&data.rig.matchesDesign&&data.rig.unpowered,
     travelReady=rigReady&&gaugeReady,
     travelReason=!rigReady?'Identify the rig and confirm the exact reference layout and unpowered setup.':'Record gauge identity, resolution and zero check.';
   const bushes=partIds.map(id=>{
     const x=data.bushes[id];
     return {partId:id,specimen:x.specimen,notes:x.notes,width:comparison(x.widthMm,data.calliper,id==='3713'?8:4,calliperReady&&!!x.specimen,
       !x.specimen?'Identify the measured bush specimen.':'Record calliper identity, resolution and zero check.')};
   });
   const shafts=shaftIds.map(id=>{
     const s=axial.shafts.find(x=>x.axleId===id);
     return {shaftId:id,axlePartId:model.placements.find(x=>x.id===id).part,endPlay:comparison(data.rig.shaftEndPlayMm[id],data.travelGauge,s.totalTravelStuds*mmPerStud,travelReady,travelReason),
       modeledPositiveTravelMm:round(s.positiveTravelStuds*mmPerStud),modeledNegativeTravelMm:round(s.negativeTravelStuds*mmPerStud)};
   });
   const gears=gearIds.map(id=>{
     const s=axial.shafts.find(x=>x.gears.some(g=>g.id===id)),g=s.gears.find(x=>x.id===id);
     return {gearId:id,shaftId:s.axleId,partId:model.placements.find(x=>x.id===id).part,
       relativeTravel:comparison(data.rig.gearTravelMm[id],data.travelGauge,(g.negativeGapStuds+g.positiveGapStuds)*mmPerStud,travelReady,travelReason)};
   });
   const comparisons=[...bushes.map(x=>x.width),...shafts.map(x=>x.endPlay),...gears.map(x=>x.relativeTravel)],
     core=[...bushes.map(x=>x.width),...shafts.map(x=>x.endPlay)],
     compared=comparisons.filter(x=>x.comparisonStatus!=='not-compared').length,
     mismatch=comparisons.filter(x=>['nominal-below-observed-range','nominal-above-observed-range'].includes(x.comparisonStatus)).length;
   const observationStatus=data.rig.rotation==='not-attempted'?'not-tested':rigReady?'user-reported-not-independently-verified':'setup-not-confirmed';
   return {schema,input:data,reference:{ratio:review.ratio,layout:review.supportLayout,clearanceStuds:axial.runningClearanceStuds,spacerLayout:axial.spacerLayout,spacerLayoutDescription:axial.spacerLayoutDescription,
     placementCount:model.placements.length,nominalMinimumGearFaceOverlapMm:round(Math.min(...axial.meshes.map(m=>m.conditionalMinimumFaceOverlapStuds))*mmPerStud),
     scope:'Recomputed nominal one-dimensional stack model. No gear face overlap measured by this worksheet.'},bushes,shafts,gears,
     observation:{rotation:data.rig.rotation,status:observationStatus,notes:data.rig.notes},
     evidence:{comparedMetrics:compared,totalMetrics:comparisons.length,mismatchedMetrics:mismatch,coreReadingsComplete:core.every(x=>x.comparisonStatus!=='not-compared'),
       userReportedBinding:data.rig.rotation==='binding-observed',rigSetupRecorded:rigReady},
     physicalVerification:'not-independently-verified',physicalFitCertified:false,buildabilityPromoted:false,readyForPublicLearning:false,
     limitations:'Readings are user-entered, not independently verified. Display resolution is not instrument accuracy; observed range is descriptive, actual geometry, tooth face overlap, bush grip, torque and loaded running clearance are unverified. No automatic model updates.'};
 }
 function importWorksheet(payload){
   if(payload?.schema!==schema)fail('Unsupported axial calibration worksheet.');
   // Only raw validated entries are resumed; all derived references and claims are recomputed.
   return validate(payload.input).data;
 }
 return Object.freeze({schema,partIds:Object.freeze(partIds),shaftIds:Object.freeze(shaftIds),gearIds:Object.freeze(gearIds),
   rotations:Object.freeze(rotations),blank,checkedModel,report,importWorksheet});
});
