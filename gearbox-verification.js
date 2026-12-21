/* v0.53: one evidence snapshot, never a physical buildability decision.
 * Recompute existing reviewers from canonical original placements.
 * CAD reference geometry is optional; no measurement claims or data writes.
 */
(function(root,factory){
 const local=typeof module==='object'&&module.exports;
 const api=factory(local?require('./editor-model'):root.TechnicEditorModel,
   local?require('./connections'):root.TechnicConnections,
   local?require('./two-stage-gearbox'):root.TechnicTwoStageGearboxes,
   local?require('./gear-motion'):root.TechnicGearMotion,
   local?require('./assembly-sequence'):root.TechnicAssemblySequence,
   local?require('./gear-mesh-section'):root.TechnicGearMeshSection,
   local?require('./gearbox-measurement-evidence'):root.TechnicGearboxMeasurementEvidence,
   local?require('./cad-axial-envelope'):root.TechnicCadAxialEnvelope,
   local?require('./cad-spacer-contact-study'):root.TechnicCadSpacerStudy,
   local?require('./cad-frame-clearance'):root.TechnicCadFrameClearance,
   local?require('./cad-bearing-rotation'):root.TechnicCadBearingRotation,
   local?require('./gearbox-validation-plan'):root.TechnicGearboxValidationPlan);
 if(local)module.exports=api;else root.TechnicGearboxVerification=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(M,C,S,Motion,A,Mesh,Physical,CadAxial,CadStudy,CadFrame,BearingRotation,Plan){
 'use strict';
 const schema='technic-gearbox-evidence-review-v1',maxParts=30;
 const scope='Evidence snapshot for an original compound gearbox. Each check has its own assumptions; no combined pass score, physical certification, automatic buildability promotion or public learning.';
 function analyse(raw,{cadRequested=false,meshes=null,axialCadRequested=false,axialMeshes=null,axialWorksheet=null,gearWorksheet=null,bearingWorksheet=null}={}){
   if(!Array.isArray(raw)||raw.length<9||raw.length>maxParts)throw Error('Load an original two-stage gearbox with 9–30 nominal placements.');
   if(typeof cadRequested!=='boolean'||typeof axialCadRequested!=='boolean')throw Error('Invalid CAD request setting.');
   const placements=M.validate(raw),preflight=S.review(placements),ok=preflight.status==='nominal-preflight-pass',
     evidence={preflight,axialRange:null,motion:null,assembly:null,cadSections:null,cadAxialEnvelopes:null,cadSpacerStudy:null,cadFrame:null,cadBearingRotation:null},
     checks=[],add=(id,title,status,detail)=>checks.push({id,title,status,detail}),
     skip=(id,title)=>add(id,title,'not-run','Withheld because the original static geometry did not pass.'),
     frame=preflight.frameReview,stack=preflight.axialReview;
   add('geometry','Connections and gear ratio',ok?'nominal-pass':'warning',
     ok?'Two intended gear meshes, three keyed/supported shafts, '+preflight.ratio+':1 nominal ratio.':
       preflight.issues.length+' nominal concern(s): '+preflight.issues.slice(0,3).map(i=>i.code).join(', ')+'.');
   if(frame)add('frame','Stationary frame',frame.status==='nominal-frame-connected'?'nominal-pass':'warning',
     frame.twoStudJoints+' multi-stud stationary joints; '+frame.studContacts+' nominal stud contacts. No clutch or stiffness measurement.');
   else if(preflight.externalFixtureRequired)add('frame','Stationary frame','warning','Independent bearings require an external rigid fixture which is not modelled.');
   else add('frame','Stationary frame','limited','Shared bearing beams are present; an independently connected stationary chassis was not checked.');
   if(stack){
     if(stack.status==='conditional-nominal-stack-pass'){
       const play=Math.max(...stack.shafts.map(s=>s.totalTravelStuds)),overlap=Math.min(...stack.meshes.map(m=>m.conditionalMinimumFaceOverlapStuds));
       add('stack','Axial retaining stack','conditional',
         'Maximum conditional shaft travel '+play+' studs; minimum nominal face overlap '+overlap+' studs; '+stack.runningClearanceStuds+' studs requested gap. Assumes bushes remain fixed.');
     }else add('stack','Axial retaining stack','warning',stack.issues.length+' nominal stack concern(s).');
   }else add('stack','Axial retaining stack','not-run','No retaining bush stack is modelled; axial retention is not established.');
   if(!ok)skip('range','Full axial movement range');
   else if(!(stack?.runningClearanceStuds>0))add('range','Full axial movement range','not-run','Requires a positive-clearance retaining stack; zero-gap/unretained layouts are not supported.');
   else{
     const r=evidence.axialRange=S.reviewAxialRange(placements);
     add('range','Full axial movement range',r.status==='nominal-range-screen-pass'?'nominal-pass':'warning',
       r.warningPairCount+' potential moving-envelope/bore warnings; '+r.nominalContactPairCount+' zero-gap face contacts; minimum nominal gear-face overlap '+r.minimumFaceOverlapStuds+' studs. No actual running-clearance measurement.');
   }
   if(!ok){skip('sweep','Rotating gear envelope');skip('tooth','Nominal tooth phase');}
   else{
     const m=evidence.motion=Motion.analyse(placements);
     add('sweep','Rotating gear envelope',m.nominalEnvelope.issues.length?'warning':'nominal-pass',
       m.nominalEnvelope.issues.length+' conservative stationary support-envelope warning(s). Ideal 360° input gives '+m.pose.outputDegrees+'° output; not a force/contact simulation.');
     const t=m.sampledToothInterference;
     add('tooth','Nominal tooth phase',t.totalOverlapFrames?'warning':'nominal-pass',
       t.totalOverlapFrames+' / '+t.totalFramesTested+' overlap samples in the uncalibrated 2D polygon model. A CAD result must not erase these model warnings.');
   }
   let cadIds=[],cadAvailable=false;
   if(!ok)skip('cad','LDraw CAD tooth sections');
   else{
     try{cadIds=Mesh.supportedGearboxIds(placements);cadAvailable=true;}
     catch(e){add('cad','LDraw CAD tooth sections','unavailable','One or more gear variants are outside the supported CAD section study.');}
     if(cadAvailable){
       if(!cadRequested)add('cad','LDraw CAD tooth sections','not-run','Optional: load '+cadIds.length+' community CAD gear reference bundle(s) to compare sampled tooth sections.');
       else if(!meshes)add('cad','LDraw CAD tooth sections','unavailable','Requested CAD bundles could not be loaded. Other checks are retained.');
       else{
         try{
           const r=evidence.cadSections=Mesh.compareGearbox(placements,meshes),v=r.sourceProfile,
             capped=r.stages.some(s=>s.denseSamplingCapped),warn=v.denseMeshOverlapFrames||v.fineMeshOverlapFrames||v.coarseMeshOverlapFrames||v.resolutionDisagreementFrames;
           add('cad','LDraw CAD tooth sections',warn?'warning':capped?'limited':'sampled-no-warning',
             v.denseMeshOverlapFrames+' / '+v.denseTotalFrameComparisons+' dense sampled profile overlaps; '+v.resolutionDisagreementFrames+' / '+v.totalFrameComparisons+' resolution disagreements.'+
             (capped?' Angular coverage capped.':'')+' Community CAD three-plane outlines only; no 3D solid, backlash or physical fit test.');
         }catch(e){add('cad','LDraw CAD tooth sections','unavailable','The loaded CAD geometry did not pass the section review: '+String(e.message).slice(0,180));}
       }
     }
   }
   let axialCadIds=[],axialCadAvailable=false;
   if(!ok)skip('cad-axial','LDraw CAD axial side-face envelopes');
   else if(!(stack?.runningClearanceStuds>0))add('cad-axial','LDraw CAD axial side-face envelopes','not-run','Requires a positive-clearance retaining stack.');
   else{
     axialCadIds=CadAxial.requiredIds(placements);
     axialCadAvailable=axialCadIds.some(id=>CadAxial.supportedIds.includes(id));
     if(!axialCadAvailable)add('cad-axial','LDraw CAD axial side-face envelopes','unavailable','No supported exact CAD variants in this stack.');
     else if(!axialCadRequested)add('cad-axial','LDraw CAD axial side-face envelopes','not-run','Optional: screen gear, bush and axle reference envelopes across the full conditional travel; missing exact CAD variants remain unchecked.');
     else try{
       const r=evidence.cadAxialEnvelopes=CadAxial.analyse(placements,axialMeshes),n=r.counts;
       add('cad-axial','LDraw CAD axial side-face envelopes',
         n.overlapWarnings||n.extentOverhangWarnings?'warning':!n.checkedPairs&&!n.extentChecks?'unavailable':r.missing.length||n.possibleContacts?'limited':'screened-no-warning',
         n.checkedPairs+' non-intended CAD envelope pairs checked; '+n.uncheckedPairs+' unchecked; '+n.overlapWarnings+' possible overlap(s), '+n.possibleContacts+' possible contact(s). '+n.extentChecks+' axle-host extent checks; '+n.extentOverhangWarnings+' possible overhang(s). '+
         (r.missing.length?'Exact CAD missing/unvalidated: '+r.missing.map(m=>m.id).join(', ')+'. ':'')+'Conservative continuous travel, not solid collision or bore fit.');
     }catch(e){add('cad-axial','LDraw CAD axial side-face envelopes','unavailable','CAD axial review could not run: '+String(e.message).slice(0,180));}
   }
   if(evidence.cadAxialEnvelopes){
     try{evidence.cadSpacerStudy=CadStudy.analyse(placements,evidence.cadAxialEnvelopes,axialMeshes);}
     catch(e){evidence.cadSpacerStudy={schema:CadStudy.schema,status:'unavailable',detail:String(e.message).slice(0,180),physicalVerification:'not-tested',buildabilityPromoted:false};}
   }
   const frameCadIds=ok?CadFrame.requiredIds(placements):[],frameLoadIds=frameCadIds.filter(id=>CadFrame.supportedIds.includes(id));
   if(!ok)skip('cad-frame','LDraw CAD frame and bearing surfaces');
   else if(!(stack?.runningClearanceStuds>0))add('cad-frame','LDraw CAD frame and bearing surfaces','not-run','Requires a positive-clearance retaining stack.');
   else if(!axialCadRequested)add('cad-frame','LDraw CAD frame and bearing surfaces','not-run','Load axial and stationary CAD references together to screen moving parts against the frame.');
   else if(!evidence.cadAxialEnvelopes)add('cad-frame','LDraw CAD frame and bearing surfaces','unavailable','Moving axial reference evidence unavailable; no frame clearance conclusion.');
   else try{
     const x=evidence.cadFrame=CadFrame.analyse(placements,evidence.cadAxialEnvelopes,axialMeshes),n=x.counts;
     add('cad-frame','LDraw CAD frame and bearing surfaces',
       n.nonMatingOverlapWarnings||n.intendedBearingOverlapWarnings?'warning':!n.nonMatingChecked&&!n.intendedBearingChecked?'unavailable':
       x.unchecked.length||n.nonMatingContacts||n.intendedBearingContacts?'limited':'screened-no-warning',
       n.nonMatingChecked+' non-mating moving/frame pairs checked, '+n.nonMatingUnchecked+' unchecked; '+n.nonMatingOverlapWarnings+' possible overlap(s), '+n.nonMatingContacts+' possible contact(s). '+
       n.intendedBearingChecked+' intended axle/bearing pairs checked, '+n.intendedBearingUnchecked+' unchecked; '+n.intendedBearingOverlapWarnings+' bore-envelope warning(s), '+n.intendedBearingContacts+' possible contact(s). Surface-envelope screen only, not solid collision or real bore fit.');
   }catch(e){add('cad-frame','LDraw CAD frame and bearing surfaces','unavailable','Frame CAD review could not run: '+String(e.message).slice(0,180));}
   if(!ok)skip('cad-bearing','LDraw CAD bearing rotation sections');
   else if(!axialCadRequested)add('cad-bearing','LDraw CAD bearing rotation sections','not-run','Load axial and stationary CAD references to compare intended bearing profiles through a sampled rotation.');
   else if(!evidence.cadFrame)add('cad-bearing','LDraw CAD bearing rotation sections','unavailable','Requires exact moving and bearing CAD coverage from the frame review.');
   else try{
     const x=evidence.cadBearingRotation=BearingRotation.analyse(placements,evidence.cadAxialEnvelopes,evidence.cadFrame,axialMeshes),n=x.counts;
     add('cad-bearing','LDraw CAD bearing rotation sections',n.negativeGapPairs?'warning':!n.checked?'unavailable':'limited',
       n.checked+' intended bearing profiles checked, '+n.unchecked+' unchecked; '+n.negativeGapPairs+' with negative sampled radial gaps. '+
       n.noNegativeCircleSensitivityPairs+' without negative gap beyond numerical tolerance in the circular sensitivity diagnostic. 720 rotation phases, seven bore depths and up to three shaft positions. No physical clearance or continuous fit conclusion.');
   }catch(e){add('cad-bearing','LDraw CAD bearing rotation sections','unavailable','Bearing profile review could not run: '+String(e.message).slice(0,180));}
   if(!ok)skip('assembly','Nominal assembly sequence');
   else{
     const r=evidence.assembly=A.analyse(placements,{externalFixtureRequired:preflight.externalFixtureRequired});
     add('assembly','Nominal assembly sequence',r.status==='nominal-straight-line-sequence-found'?'nominal-pass':'warning',
       r.status==='nominal-straight-line-sequence-found'?r.steps.length+' one-piece straight-line steps found. Assumes tooth alignment and loose-piece handling; not verified building instructions.':
       r.status.replaceAll('-',' ')+'. No complete standalone sequence offered.');
   }
   const physical=Physical.review(placements,{axialWorksheet,gearWorksheet,bearingWorksheet,meshes,cadBearingRotation:evidence.cadBearingRotation});
   evidence.physicalMeasurements={axial:physical.axial,gear:physical.gear,bearing:physical.bearing};
   add('physical','Physical evidence',physical.status,physical.detail);
   const counts=Object.fromEntries(['nominal-pass','conditional','warning','limited','sampled-no-warning','screened-no-warning','not-run','unavailable','not-tested','user-reported'].map(s=>[s,checks.filter(c=>c.status===s).length]));
   const result={schema,scope,placements,partCount:placements.length,bom:C.billOfMaterials(placements),ratio:preflight.ratio,
     supportLayout:preflight.supportLayout,externalFixtureRequired:preflight.externalFixtureRequired,footprint:preflight.footprint,
     checks,counts,cad:{requested:cadRequested,supported:cadAvailable,partIds:cadIds},axialCad:{requested:axialCadRequested,supported:axialCadAvailable,partIds:axialCadIds,loadIds:CadAxial.loadIds(axialCadIds)},frameCad:{partIds:frameCadIds,loadIds:frameLoadIds},evidence,
     status:!ok?'static-review-rejected':physical.status==='warning'?'reported-measurement-concerns':counts.warning?'model-warnings-present':'no-warning-in-completed-model-checks',
     physicalVerification:physical.physicalVerification,physicalFitCertified:false,buildabilityPromoted:false,readyForPublicLearning:false};
   result.validationPlan=Plan.analyse(result);return result;
 }
 return Object.freeze({schema,analyse});
});
