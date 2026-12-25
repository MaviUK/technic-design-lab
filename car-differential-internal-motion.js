/* Browser/offline diagnostic evidence. Obstructed source poses are never
 * substituted for the supported neutral design or its assembly inventory. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports,api=factory(local?require('./car-differential-kinematics'):root.TechnicDifferentialKinematics,local?require('./car-differential-internal-motion-profile'):root.TechnicDifferentialInternalMotionProfile);
 if(local)module.exports=api;else root.TechnicDifferentialInternalMotion=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(K,P){
 'use strict';
 const schema='technic-internal-differential-study-v1',scope='Separate case-local research coupon. No installed moving drivetrain, continuous mesh, actual running fit, strength, assembly or physical buildability.';
 function report(){
   return {schema,status:'withheld-source-internal-motion',phaseSearch:P.phaseSearch,fullCycle:P.fullCycle,shaftEvidence:P.shaftEvidence,shaftRayCount:P.shaftRayCount,shaftCoreRayCount:P.shaftCoreRayCount,scenarios:P.scenarios,housingSurfaceObservations:P.housingSurfaceObservations,
     sourceInternalMotionAccepted:false,differentialDriveVerified:false,physicalFitCertified:false,scope};
 }
 function coupon(key){
   if(!['neutral','firstObstruction'].includes(key))throw Error('Choose a recorded neutral or obstructed source coupon');
   const c=P.coupons[key];if(!c||c.records.length!==9)throw Error('Missing recorded source coupon');
   const ldr=['0 Technic Design Lab - CASE-LOCAL INTERNAL DIFFERENTIAL SOURCE RESEARCH ONLY','0 '+scope,
     '0 '+(key==='neutral'?'Neutral relative phase; source contacts are not physical validation.':'OBSTRUCTED SOURCE PHASE; NOT FOR ASSEMBLY.'),
     '0 Five 6589 gears, 65414 casing, 65413 crown and two 3737 output axles. Source: official LDraw Parts Library, CC BY 4.0.',
     '0 Source reference 65414c01.dat by Philippe Hurbain; Jeroen Ottens, James Jessiman and individual source contributors.',
     '0 Source library supplies component meshes. No building steps, purchasing inventory or supported pinion installation.',...c.records.flatMap(r=>['0 !TECHNIC_DIAGNOSTIC_ID '+r.id,'1 '+[r.colour,...r.position,...r.matrix,r.modelId+'.dat'].join(' ')])].join('\n')+'\n';
   return {schema,status:key==='neutral'?'neutral-source-coupon':'obstructed-source-coupon',...c,ldr,physicalFitCertified:false,sourceInternalMotionAccepted:false,scope};
 }
 return Object.freeze({schema,report,coupon,solve:K.solve,scope});
});
