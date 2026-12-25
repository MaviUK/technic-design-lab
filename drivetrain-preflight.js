/* v0.26 original drivetrain engineering *preflight*.
 * Checks simplified nominal part positions, coaxial/keyed seats, supports on
 * both sides of rotating elements, spur gear pitch and ideal gear ratios.
 *
 * This is NOT a validated building rule, dynamic collision simulation, torque
 * calculation, friction/gear tooth model, structural analysis or a physical test.
 * No set instruction diagrams are parsed or copied.
 */
(function(root,factory){
 const api=factory(
   typeof module==='object'&&module.exports?require('./parts.js'):root.TechnicParts,
   typeof module==='object'&&module.exports?require('./connections.js'):root.TechnicConnections,
   typeof module==='object'&&module.exports?require('./editor-model.js'):root.TechnicEditorModel
 );
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.TechnicDrivetrainPreflight=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(P,C,M){
 'use strict';
 const EPS=1e-7,SCHEMA='technic-nominal-mechanism-preflight-v1',
   v=[0,0,1],x=[1,0,0];
 const dot=(a,b)=>a.reduce((acc,n,i)=>acc+n*b[i],0);
 const sub=(a,b)=>a.map((n,i)=>n-b[i]);
 const len=a=>Math.hypot(...a);
 const round=n=>Math.round(n*1000000)/1000000;
 const fail=s=>{throw Error(s);};
 const placement=(id,part,position)=>M.clean({id,part,position,axis:v,along:x});
 // Purpose-built original, editable six-piece geometry coupon. Both shafts
 // run through two distinct round bearings either side of the gear faces.
 function originalGearCoupon(){
   return M.validate([
     placement('support-a','32316',[0,0,0]),
     placement('support-b','32316',[0,0,2]),
     placement('driver','10928',[1,0,1]),
     placement('driven','3648b',[3,0,1]),
     placement('driver-axle','32073',[1,0,1]),
     placement('driven-axle','32073',[3,0,1])
   ]);
 }
 // Bush is the keyed element centred between original, distinct round beams.
 function originalAxleCoupon(){
   return M.validate([
     placement('support-a','32316',[0,0,0]),
     placement('support-b','32316',[0,0,2]),
     placement('keyed-bush','3713',[1,0,1]),
     placement('shaft','32073',[1,0,1])
   ]);
 }
 function ensure(raw){
   const checked=M.validate(raw);
   if(!checked.length||checked.length>100)
     fail('Provide 1–100 nominal engineering placements.');
   for(const p of checked)if(P.byId[p.part]?.geometryStatus!=='nominal')
     fail('Only the supported nominal part models can be preflight checked.');
   return checked;
 }
 function staticReview(raw){
   const placements=ensure(raw),parts=placements.map(C.place),
     validation=C.validateAssembly(placements),
     byId=new Map(parts.map(p=>[p.id,p]));
   return {placements,parts,byId,validation,nominalIssues:validation.issues.map(i=>({
     code:i.code,parts:[...i.parts],message:i.message
   }))};
 }
 const reportAxle=(assembly,shaft)=>{
   const linked=assembly.validation.mates.filter(m=>m.shaft===shaft.id);
   const keyed=linked.filter(m=>m.type==='keyed').map(m=>assembly.byId.get(m.host)).filter(Boolean),
     roundHosts=linked.filter(m=>m.type==='free-rotation').map(m=>assembly.byId.get(m.host))
       .filter(p=>p&&(p.def.kind==='beam'||p.def.kind==='frame'||p.def.kind==='technic-brick'));
   const centre=keyed[0]?.position||shaft.position,
     relative=p=>round(dot(sub(p.position,centre),shaft.axis)),
     unique=[...new Map(roundHosts.map(p=>[p.id,p])).values()],
     before=unique.filter(p=>relative(p)<-EPS),
     after=unique.filter(p=>relative(p)>EPS),
     keyedElementCount=keyed.length,
     bilateral=before.length>0&&after.length>0,
     axleEnd=shaft.def.length/2,
     longitudinal=roundHosts.map(p=>Math.abs(dot(sub(p.position,shaft.position),shaft.axis)));
   const issues=[];
   if(!keyed.length)issues.push({code:'KEYED_ELEMENT_MISSING',
     message:'This axle does not drive a seated keyed gear or bush.',parts:[shaft.id]});
   if(unique.length<2)issues.push({code:'TWO_BEARINGS_REQUIRED',
     message:'Add at least two distinct round-bearing supports to the axle.',parts:[shaft.id]});
   if(!bilateral)issues.push({code:'OPPOSED_SUPPORTS_REQUIRED',
     message:'The working keyed element needs round-bearing support on both axial sides.',parts:[shaft.id]});
   if(!longitudinal.every(n=>n+.5<=axleEnd+EPS))
     issues.push({code:'BEARING_ENGAGEMENT_INCOMPLETE',
       message:'A bearing extends beyond the nominal axle.',parts:[shaft.id]});
   return {
     axleId:shaft.id,partId:shaft.part,lengthStuds:shaft.def.length,
     keyedElementIds:keyed.map(p=>p.id),keyedElementCount,
     roundBearingIds:unique.map(p=>p.id),roundBearingCount:unique.length,
     negativeSideSupports:before.length,positiveSideSupports:after.length,
     bilateral,workingCentre:[...centre],issues,
     status:issues.length?'review-needed':'nominal-geometry-pass'
   };
 };
 function axlePreflight(raw){
   const assembly=staticReview(raw),
     shafts=assembly.parts.filter(p=>p.def.kind==='axle');
   const results=shafts.map(p=>reportAxle(assembly,p));
   const failures=[
     ...assembly.nominalIssues,
     ...results.flatMap(r=>r.issues)
   ];
   if(!shafts.length)fail('An axle-support preflight requires at least one nominal axle.');
   return {
     schema:SCHEMA,kind:'supported-axle',status:failures.length?'review-needed':'nominal-preflight-pass',
     shaftCount:shafts.length,shafts:results,issues:failures,
     staticNominalStatus:assembly.validation.ok?'pass':'review-needed',
     analysisScope:'Coaxial nominal bores, keyed engagement, independent round bearings on opposite sides; not actual axial retention, friction, flex or load.',
     untested:['Axial retention','Bearing friction and tolerances',
       'Bending and torsional loads','Physical rotation and fit'],
     sourceProvenance:'Original nominal geometry; not extracted from LEGO instruction manuals.',
     readyForPublicLearning:false,physicalVerification:'not-tested'
   };
 }
 function gearPreflight(raw,{driverId=null,inputDegrees=90}={}){
   if(!Number.isFinite(inputDegrees)||Math.abs(inputDegrees)>3600)
     fail('Enter an ideal driver rotation from -3600 to +3600 degrees.');
   const assembly=staticReview(raw),
     gears=assembly.parts.filter(p=>p.def.kind==='gear');
   if(gears.length!==2)fail('Gear-pair preflight requires exactly two modelled gears.');
   const driver=driverId===null?gears[0]:gears.find(g=>g.id===driverId),
     driven=gears.find(g=>g!==driver);
   if(!driver)fail('Choose one of the two placed gears as driver.');
   const failures=[...assembly.nominalIssues];
   if(driver.def.profile!=='spur'||driven.def.profile!=='spur')
     failures.push({code:'SPUR_PROFILE_ONLY',message:'Only straight spur gears are supported by this ideal model.',
       parts:[driver.id,driven.id]});
   const aligned=Math.abs(dot(driver.axis,driven.axis))===1,
     axial=dot(sub(driver.position,driven.position),driver.axis),
     separation=len(sub(driver.position,driven.position)),
     expected=driver.def.pitchRadius+driven.def.pitchRadius,
     centreError=round(separation-expected),
     axialError=round(axial);
   if(!aligned)failures.push({code:'GEAR_AXES_NOT_PARALLEL',
     message:'Ideal spur gearing requires parallel gear axes.',parts:[driver.id,driven.id]});
   if(!aligned||Math.abs(axial)>EPS)
     failures.push({code:'GEAR_AXIAL_MISMATCH',
       message:'Nominal spur gear faces must occupy the same axial plane.',parts:[driver.id,driven.id]});
   if(Math.abs(separation-expected)>EPS)
     failures.push({code:'GEAR_CENTRE_DISTANCE',
       message:'The gear centres do not match the sum of their nominal pitch radii.',parts:[driver.id,driven.id]});
   const shaftReports=assembly.parts.filter(p=>p.def.kind==='axle')
     .map(p=>reportAxle(assembly,p));
   const keyFor=gear=>shaftReports.filter(r=>r.keyedElementIds.includes(gear.id));
   for(const gear of [driver,driven]){
     const owners=keyFor(gear);
     if(owners.length!==1)failures.push({code:'GEAR_AXLE_NOT_KEYED',
       message:gear.id+' requires exactly one fully seated keyed axle.',parts:[gear.id]});
     else failures.push(...owners[0].issues);
   }
   if(!assembly.validation.mates.some(m=>m.type==='gear-pitch'&&
       ((m.shaft===driver.id&&m.host===driven.id)||
        (m.shaft===driven.id&&m.host===driver.id))))
     failures.push({code:'GEAR_PITCH_MATE_ABSENT',
       message:'Nominal connection engine does not recognise a pitch-spaced gear pair.',
       parts:[driver.id,driven.id]});
   const ratio=driver.def.teeth/driven.def.teeth,
     sign=-dot(driver.axis,driven.axis),
     idealAt=degrees=>({
       driverDegrees:round(degrees),
       drivenDegrees:round(sign*ratio*degrees)
     });
   const idealSamples=[0,45,90,180,270,360].map(idealAt);
   return {
     schema:SCHEMA,kind:'spur-gear-pair',
     status:failures.length?'review-needed':'nominal-preflight-pass',
     driver:{id:driver.id,partId:driver.part,teeth:driver.def.teeth},
     driven:{id:driven.id,partId:driven.part,teeth:driven.def.teeth},
     pitch:{
       driverRadiusStuds:driver.def.pitchRadius,
       drivenRadiusStuds:driven.def.pitchRadius,
       expectedCentreStuds:round(expected),actualCentreStuds:round(separation),
       centreErrorStuds:centreError,axialOffsetStuds:axialError,axesParallel:aligned
     },
     support:shaftReports,idealMotion:{
       relation:'external straight spur gears with ideal rigid shaft coupling',
       direction:dot(driver.axis,driven.axis)>0?'opposite about shared axis':'axis-flipped coordinate direction',
       speedMultiplier:round(ratio),outputPerInputRevolution:round(-ratio*dot(driver.axis,driven.axis)),
       selected:idealAt(inputDegrees),sampleAngles:idealSamples
     },
     issues:failures,
     staticNominalStatus:assembly.validation.ok?'pass':'review-needed',
     analysisScope:'Static nominal placement, keyed shaft seats, two-sided round supports, pitch radii, and algebraic ideal angular ratio only. No dynamic tooth collision or phase testing.',
     untested:['Gear tooth profile and tooth-phase alignment','Backlash or friction under load',
       'Actual rotation and moving-part clearance','Axial retention or torsional stiffness',
       'Endurance and physical assembly fit'],
     sourceProvenance:'Original nominal geometry; no official instructions or source-derived builds.',
     readyForPublicLearning:false,physicalVerification:'not-tested'
   };
 }
 function safeExport(report){
   if(!report||report.schema!==SCHEMA||
     !['supported-axle','spur-gear-pair'].includes(report.kind))
     fail('Invalid original preflight report.');
   const kept={...report};
   // The report is informative only. Ignore any externally inserted
   // verified/approval/rights claims rather than passing them into JSON.
   delete kept.approved;delete kept.verified;delete kept.rightsApproved;
   kept.readyForPublicLearning=false;
   kept.physicalVerification='not-tested';
   kept.sourceProvenance='Original nominal geometry; not independently verified physical construction.';
   return kept;
 }
 return Object.freeze({schema:SCHEMA,originalAxleCoupon,originalGearCoupon,
   axlePreflight,gearPreflight,safeExport});
});
