/* v0.53: a deterministic review queue, not a pass score or certification. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports;
 const api=factory(local?require('./connections'):root.TechnicConnections,local?require('./gear-physical-calibration'):root.TechnicGearPhysicalCalibration);
 if(local)module.exports=api;else root.TechnicGearboxValidationPlan=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(C,Gear){
 'use strict';
 const schema='technic-gearbox-validation-plan-v1';
 const priority={blocker:0,'reported-concern':1,'model-warning':2,'evidence-needed':3,'deferred':4,'model-recorded':5,'user-recorded':5};
 const modelActions={
   geometry:'Inspect invalid connections and gear centres; revise the original placement and capture again.',
   frame:'Review support joints and fixture requirements. A nominal frame does not prove stiffness or clutch.',
   stack:'Review the retaining bushes, stack arrangement and conditional movement. Record actual end play.',
   range:'Inspect the reported moving-pair and bore witnesses over axial travel; reconsider spacer placement if needed.',
   sweep:'Review possible stationary support-envelope interference; inspect the affected placement.',
   tooth:'Compare original nominal tooth warnings with CAD tooth sections. Do not erase either result.',
   cad:'Load exact LDraw tooth sections; inspect overlap and sampling-resolution disagreements.',
   'cad-axial':'Load exact moving CAD references and inspect axial overlap, contact and extent witnesses.',
   'cad-frame':'Load stationary CAD references; review non-mating frame contacts separately from intended bearings.',
   'cad-bearing':'Compare cross-axle vs bore phase profiles and circular sensitivity; use real loose specimen measurements.',
   assembly:'Review straight-line insertion steps and fixture/access requirements before attempting assembly.'
 };
 function analyse(r){
   if(r?.schema!=='technic-gearbox-evidence-review-v1'||!Array.isArray(r.checks)||!r.evidence)throw Error('Use a recomputed gearbox verification report.');
   const e=r.evidence,m=e.physicalMeasurements||{},a=m.axial,g=m.gear,b=m.bearing,tasks=[],physical=r.checks.find(x=>x.id==='physical'),
     rejected=r.status==='static-review-rejected',assembledBlocked=rejected||r.externalFixtureRequired||r.checks.some(x=>['geometry','frame','stack','assembly','range','sweep'].includes(x.id)&&x.status==='warning'),
     add=(id,title,category,state,detail,action,sourceIds,coverage=null)=>tasks.push({id,title,category,state,priority:priority[state],detail,action,sourceIds,coverage});
   for(const c of r.checks){
     if(c.id==='physical')continue;
     const category=c.id.startsWith('cad')?'cad':'nominal',blocked=rejected&&c.id!=='geometry'&&c.status==='not-run';
     let state=c.status==='warning'?(c.id==='geometry'||c.id==='frame'&&r.externalFixtureRequired?'blocker':'model-warning'):
       blocked?'deferred':['nominal-pass','sampled-no-warning','screened-no-warning'].includes(c.status)?'model-recorded':'evidence-needed',
       coverage=null;
     if(c.id==='cad-axial'&&e.cadAxialEnvelopes){
       const n=e.cadAxialEnvelopes.counts;coverage={checked:n.checkedPairs,unchecked:n.uncheckedPairs,extentUnchecked:n.uncheckedExtentChecks,contacts:n.possibleContacts};
       if(n.possibleContacts)state='model-warning';
     }
     if(c.id==='cad-frame'&&e.cadFrame){
       const n=e.cadFrame.counts;coverage={checked:n.nonMatingChecked+n.intendedBearingChecked,unchecked:n.nonMatingUnchecked+n.intendedBearingUnchecked,contacts:n.nonMatingContacts+n.intendedBearingContacts};
       if(coverage.contacts)state='model-warning';
     }
     if(c.id==='cad-bearing'&&e.cadBearingRotation){const n=e.cadBearingRotation.counts;coverage={checked:n.checked,unchecked:n.unchecked,negativeGapPairs:n.negativeGapPairs};}
     if(coverage?.unchecked||coverage?.extentUnchecked)if(state==='model-recorded')state='evidence-needed';
     add('check-'+c.id,c.title,category,state,c.detail,blocked?'Resolve the static geometry blocker before running this check.':modelActions[c.id]||'Review this check independently.',[c.id],coverage);
   }
   if(physical?.status==='warning')add('physical-concerns','Reported physical concerns','physical','reported-concern',physical.detail,'Stop the affected hand test if binding occurs. Review specimen identity and repeated readings; do not treat a CAD pass as overriding an observation.',['physical']);
   const pa=a?.evidence,axialSlots=27,axialRead=a?[...a.bushes.map(x=>x.width),...a.shafts.map(x=>x.endPlay),...a.gears.map(x=>x.relativeTravel)].reduce((n,x)=>n+x.count,0):0,
     axialEligible=!!e.preflight.axialReview&&e.preflight.axialReview.runningClearanceStuds>0&&!r.externalFixtureRequired;
   const axialRecorded=axialRead===axialSlots&&pa?.comparedMetrics===pa?.totalMetrics&&pa?.rigSetupRecorded;
   add('measure-axial','Axial widths and travel','physical',assembledBlocked||!axialEligible?'deferred':axialRecorded?'user-recorded':'evidence-needed',
     axialEligible?axialRead+'/'+axialSlots+' raw readings; '+(pa?.comparedMetrics??0)+' descriptive metric comparisons.':'This design is outside the current positive-clearance axial worksheet scope.',
     assembledBlocked?'Resolve static assembly/support concerns before assembled travel measurements.':axialEligible?'Use the axial worksheet, including specimen identity and confirmed unpowered rig setup.':'Choose or develop an appropriate retained layout before using this worksheet.',['stack','range','cad-axial','physical'],{readings:axialRead,slots:axialEligible?axialSlots:null});
   const mates=C.validateAssembly(r.placements).mates.filter(x=>x.type==='free-rotation').length,be=b?.evidence,
     bearingRecorded=mates>0&&be?.descriptiveBrackets===mates&&b.pairs.every(x=>x.rotationStatus==='user-reported-loose-pair-only'&&x.rotation==='free-one-turn'&&!x.warnings.length);
   add('measure-bearing','Loose axle and bearing specimens','physical',rejected||!mates?'deferred':bearingRecorded?'user-recorded':'evidence-needed',
     (be?.readings??0)+'/'+mates*9+' raw readings; '+(be?.descriptiveBrackets??0)+'/'+mates+' descriptive diameter brackets; '+(be?.rotationObservations??0)+' loose-pair observations.',
     rejected?'Resolve invalid digital mate references first.':'Use the bearing worksheet: identified loose specimens, repeated widths, GO/NO-GO gauge pairs and gentle hand observation.',['cad-frame','cad-bearing','physical'],{readings:be?.readings??0,slots:mates*9,observedPairs:be?.rotationObservations??0,expectedPairs:mates});
   const used=r.placements.filter(x=>/^stage[12]-(driver|driven)$/.test(x.id)),gearIds=[...new Set(used.map(x=>x.part))],supported=gearIds.filter(id=>Gear.ids.includes(id)),
     ge=g?.evidence,gearSlots=supported.length*12,gearRecorded=gearSlots>0&&ge?.readings===gearSlots&&ge?.comparedMetrics===supported.length*4&&!ge.mismatchedMetrics&&!ge.contradictoryDimensions&&!ge.repeatabilityFlags;
   add('measure-gears','Loose gear specimen dimensions','physical',rejected||!gearSlots?'deferred':gearRecorded&&supported.length===gearIds.length?'user-recorded':'evidence-needed',
     (ge?.readings??0)+'/'+gearSlots+' raw readings for '+supported.length+'/'+gearIds.length+' supported exact gear variants; '+(ge?.comparedMetrics??0)+' CAD comparisons. '+(g?.referenceScope==='part-variant-only'?'Unbound part-variant evidence, not installed gears.':'Specimen evidence only, not installed gears.'),
     rejected?'Resolve invalid gear placements first.':'Use the gear physical calibration worksheet and load exact CAD references; unsupported variants remain outstanding.',['tooth','cad','physical'],{readings:ge?.readings??0,slots:gearSlots,supportedVariants:supported.length,usedVariants:gearIds.length});
   const rigApplicable=[1,2].some(i=>used.find(x=>x.id==='stage'+i+'-driver')?.part==='10928'&&used.find(x=>x.id==='stage'+i+'-driven')?.part==='3648b'),rig=g?.rig,
     rigRecorded=rigApplicable&&ge?.rigReadings===6&&rig?.observation==='free-three-turns'&&rig.centerDistance.comparisonStatus!=='no-comparison'&&rig.backlash.count===3;
   add('measure-pair-rig','Separate 8T to 24T pair rig','physical',rejected||!rigApplicable?'deferred':rigRecorded?'user-recorded':'evidence-needed',
     rigApplicable?(ge?.rigReadings??0)+'/6 raw readings; '+(rig?.observation??'not-attempted').replaceAll('-',' ')+'. Not assembled compound evidence.':'No supported ordered 8T to 24T pair in this design.',
     rigApplicable?'Use the separate gear-pair rig worksheet; observe gentle unpowered rotation and measure centre distance/free play.':'A different pair needs a dedicated worksheet.',['tooth','cad','physical'],{readings:ge?.rigReadings??0,slots:rigApplicable?6:null});
   const rotation=a?.observation?.rotation??'not-attempted',rotationRecorded=pa?.rigSetupRecorded&&rotation==='free-three-input-turns';
   add('observe-assembly','Assembled gearbox hand rotation','physical',assembledBlocked?'deferred':rotationRecorded?'user-recorded':'evidence-needed',
     'Assembled unpowered observation: '+rotation.replaceAll('-',' ')+'. Fixture and retention also require review.',
     assembledBlocked?'Do not attempt assembled motion until geometry, fixture, assembly and retaining concerns are addressed.':'Use the exact-layout axial worksheet; gently rotate unpowered and stop at binding.',['frame','stack','range','assembly','physical']);
   add('future-load','Retention, load and durability','physical','deferred','No applicable independent load, clutch, retention or endurance validation is recorded.',
     'Requires a separate qualified test procedure after fit and unpowered operation are investigated; do not infer readiness from this dashboard.',['physical']);
   tasks.sort((x,y)=>x.priority-y.priority);
   const counts=Object.fromEntries(Object.keys(priority).map(k=>[k,tasks.filter(t=>t.state===k).length]));
   return {schema,counts,tasks,sourceWarningChecks:r.checks.filter(c=>c.status==='warning').map(c=>c.id),
     physicalEvidence:r.physicalVerification==='not-independently-verified'?'user-reported-evidence':'none-recorded',
     nextAction:tasks.find(t=>['blocker','reported-concern','model-warning','evidence-needed'].includes(t.state))?.id??null,
     scope:'Priorities are review order, not a score, risk estimate, readiness ranking or physical approval. A recorded model or user observation does not close other warnings.',
     physicalFitCertified:false,buildabilityPromoted:false,readyForPublicLearning:false};
 }
 return Object.freeze({schema,analyse});
});
