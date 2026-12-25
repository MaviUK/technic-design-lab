/* v0.29: nominal, original two-stage gearbox kinematics preview.
 * Input angles analytically drive both stage ratios. Renderer poses may use
 * arbitrary unit XY orientations and MUST NOT be passed to the cardinal-only
 * snap/connection validator. No real tooth meshing or physical clearance claim.
 */
(function(root,factory){
 const api=factory(
   typeof module==='object'&&module.exports?require('./parts.js'):root.TechnicParts,
   typeof module==='object'&&module.exports?require('./connections.js'):root.TechnicConnections,
   typeof module==='object'&&module.exports?require('./two-stage-gearbox.js'):root.TechnicTwoStageGearboxes,
   typeof module==='object'&&module.exports?require('./gear-profile.js'):root.TechnicToothProfile
 );
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.TechnicGearMotion=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(P,C,S,Tooth){
 'use strict';
 const SCHEMA='technic-original-gear-motion-v1',RAD=Math.PI/180,EPS=1e-7;
 const fail=msg=>{throw Error(msg);};
 const round=n=>Math.round(n*1e6)/1e6;
 const GEARS=['stage1-driver','stage1-driven','stage2-driver','stage2-driven'];
 const AXLES=['input-axle','intermediate-axle','output-axle'];
 const ANGLES=Object.freeze({
   'stage1-driver':'input','stage1-driven':'intermediate',
   'stage2-driver':'intermediate','stage2-driven':'output',
   'input-axle':'input','intermediate-axle':'intermediate','output-axle':'output'
 });
 const clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
 // Conservative radial gear sweep against stationary nominal frame/beam boxes.
 // Cylindrical maximum-tip envelope contains every displayed tooth orientation,
 // but cannot establish meshing contact, gear tooth phase, or safe tolerances.
 function envelope(placements){
   const all=placements.map(C.place),
     discs=all.filter(p=>p.def.kind==='gear'),
     fixed=all.filter(p=>['beam','frame','plate','technic-brick'].includes(p.def.kind)),
     issues=[],gaps=[];
   for(const disc of discs)for(const fixedPart of fixed){
     for(const c of fixedPart.cells){
       const zDistance=Math.abs(disc.position[2]-
         (c.box.min[2]+c.box.max[2])/2);
       const zGap=zDistance-(disc.def.depth/2+
         (c.box.max[2]-c.box.min[2])/2);
       const dx=Math.max(c.box.min[0]-disc.position[0],0,
         disc.position[0]-c.box.max[0]);
       const dy=Math.max(c.box.min[1]-disc.position[1],0,
         disc.position[1]-c.box.max[1]);
       const radialGap=Math.hypot(dx,dy)-disc.def.radius;
       const radialOverlap=radialGap<-EPS;
       // This is potential rotating-envelope interference ONLY, and only
       // when the axial planes and radial envelopes both intersect.
       if(radialOverlap&&zGap<-EPS)issues.push({
         code:'ROTATING_ENVELOPE_OVERLAP',gearId:disc.id,
         staticPartId:fixedPart.id,
         message:'Rotating '+disc.id+' tip envelope intersects nominal static '+
           fixedPart.id+' geometry; physical clearance requires inspection.'
       });
       if(radialOverlap&&zGap>=-EPS)
         gaps.push({gearId:disc.id,staticPartId:fixedPart.id,
           axialGapStuds:round(Math.max(0,zGap))});
     }
   }
   return {
     status:issues.length?'possible-interference':'no-static-envelope-warning',
     issues,minimumSampledSupportGapStuds:gaps.length?
       Math.min(...gaps.map(x=>x.axialGapStuds)):null,
     label:'Conservative full-tip-radius sweep against static nominal beam/frame boxes. Does not simulate tooth interlocking or guarantee physical clearance.',
     physicalClearance:'not-verified'
   };
 }
 function prepare(raw){
   if(!Tooth.twoStageLayout(raw))
     fail('Choose an original nine-piece, thirteen-piece or seventeen-piece two-stage base, with optional axial bush stack.');
   const geometry=S.review(raw,{inputDegrees:360});
   if(geometry.status!=='nominal-preflight-pass')
     fail('Gearbox must pass the original nominal assembly preflight before animation.');
   const byId=new Map(raw.map(p=>[p.id,p])),
     stages=geometry.stages,
     r1=stages[0].driverTeeth/stages[0].drivenTeeth,
     r2=stages[1].driverTeeth/stages[1].drivenTeeth;
   if(raw.some(p=>ANGLES[p.id]&&(p.axis[0]!==0||p.axis[1]!==0||p.axis[2]!==1)))
     fail('Only aligned +Z gear and axle axes are supported.');
   const sweep=envelope(raw),
     toothPhase=Tooth.phaseStudy(raw,P.byId,{frames:49,phaseSteps:16});
   // Defensive immutable-ish snapshot; no external DOM or engine state retained.
   const base=raw.map(p=>({
     ...p,position:[...p.position],axis:[...p.axis],along:[...p.along]
   }));
   return {
     schema:SCHEMA,kind:'two-stage-gearbox',
     base,ratio:geometry.ratio,stages,
     ratios:{stage1Speed:round(r1),stage2Speed:round(r2),
       totalSpeed:round(r1*r2)},
     staticReview:geometry.status,envelope:sweep,toothPhase,
     supportLayout:geometry.supportLayout,externalFixtureRequired:geometry.externalFixtureRequired,fixtureNotice:geometry.fixtureNotice,frameReview:geometry.frameReview,axialReview:geometry.axialReview,
     sourceProvenance:'Original nominal gearbox; no proprietary instruction reconstruction.',
     approximateMotion:true,independentToothReview:'not-reviewed',
     physicalClearance:'not-verified',physicalVerification:'not-tested',
     readyForPublicLearning:false
   };
 }
 function sample(prepared,inputDegrees=0){
   if(!prepared||prepared.schema!==SCHEMA||
     !Tooth.twoStageLayout(prepared.base))
     fail('Prepare a valid nominal two-stage model first.');
   if(!Number.isFinite(inputDegrees)||Math.abs(inputDegrees)>36000)
     fail('Motion angle must be within -36000 to +36000 degrees.');
   const theta={
     input:inputDegrees,
     intermediate:-inputDegrees*prepared.ratios.stage1Speed,
     output:inputDegrees*prepared.ratios.stage1Speed*prepared.ratios.stage2Speed
   };
   // Use exact integer tooth counts to avoid drift introduced by 6-decimal
   // rounded velocity ratios (e.g. 8/24 = 1/3).
   const r1=prepared.stages[0].driverTeeth/prepared.stages[0].drivenTeeth,
     r2=prepared.stages[1].driverTeeth/prepared.stages[1].drivenTeeth;
   theta.intermediate=-inputDegrees*r1;theta.output=inputDegrees*r1*r2;
   const animated=prepared.base.map(p=>{
     const stem=p.id.match(/^axial-(input|intermediate|output)-axle-/)?.[1];
     const track=ANGLES[p.id]||stem;
     if(!track)return {...p,position:[...p.position],axis:[...p.axis],along:[...p.along]};
     const angle=(theta[track]+(prepared.toothPhase?.phasesDegrees?.[stem?stem+'-axle':p.id]||0))*RAD;
     // Renderer only: fractional orientation vectors render spinning
     // nominal toothed meshes and keyed cross shafts. DO NOT save to editor.
     return {...p,position:[...p.position],axis:[0,0,1],
       along:[Math.cos(angle),Math.sin(angle),0]};
   });
   return {
     inputDegrees:round(inputDegrees),
     intermediateDegrees:round(theta.intermediate),
     outputDegrees:round(theta.output),
     meshAngles:{
       'stage1-driver':round(theta.input),
       'stage1-driven':round(theta.intermediate),
       'stage2-driver':round(theta.intermediate),
       'stage2-driven':round(theta.output)
     },
     renderStartPhaseDegrees:{...prepared.toothPhase?.phasesDegrees},
     placements: animated,
     status:'nominal-render-pose-only',
     physicalClearance:'not-verified',readyForPublicLearning:false
   };
 }
 function analyse(raw,{inputDegrees=360}={}){
   const prepared=prepare(raw),pose=sample(prepared,inputDegrees);
   return {
     schema:SCHEMA,kind:'two-stage-gearbox',
     stageRatios:prepared.stages.map(s=>({driverTeeth:s.driverTeeth,
       drivenTeeth:s.drivenTeeth,ratio:s.ratio})),
     totalReduction:prepared.ratio,pose:{
       inputDegrees:pose.inputDegrees,
       intermediateDegrees:pose.intermediateDegrees,
       outputDegrees:pose.outputDegrees
     },
     nominalEnvelope:prepared.envelope,supportLayout:prepared.supportLayout,
     externalFixtureRequired:prepared.externalFixtureRequired,fixtureNotice:prepared.fixtureNotice,frameReview:prepared.frameReview,axialReview:prepared.axialReview,
     staticGeometryStatus:prepared.staticReview,
     sampledToothInterference:prepared.toothPhase,
     dynamicCollisionSimulation:'sampled-2d-nominal-polygon-overlap-only',
     toothPhase:'modelled-not-calibrated',
     physicalVerification:'not-tested',
     readyForPublicLearning:false,
     warnings:[
       'Starting gear phases are selected by a bounded 2D nominal polygon trial, not verified against genuine LEGO teeth.',
       'Sampled 2D shape overlap is a model warning, not reliable proof of actual tooth collision; no 3D dynamic interference test is performed.',
       'The full-tip sweep is still a conservative static support-envelope check.',
       'Actual bearings, shafts and gears may require extra retainers and build-order access.'
     ]
   };
 }
 return Object.freeze({schema:SCHEMA,prepare,sample,analyse,envelope});
});
