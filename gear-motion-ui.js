/* v0.29 private motion preview for original compound gearboxes only.
 * The preview uses a separate renderer and never writes animation frames to
 * the snap/grid editor, cloud account, or source-learning corpus.
 */
(function(root){
 'use strict';
 const Motion=root.TechnicGearMotion,S=root.TechnicTwoStageGearboxes,
   Cal=root.TechnicGearCalibration,Mesh=root.TechnicGearMeshSection,
   Render=root.TechnicRenderer,P=root.TechnicParts,
   q=id=>document.querySelector(id);
 if(!Motion||!S||!Render||!q('#motion-load'))return;
 const canvas=q('#motion-canvas'),angle=q('#motion-angle'),
   speed=q('#motion-speed'),play=q('#motion-play'),
   reset=q('#motion-reset'),status=q('#motion-status'),
   details=q('#motion-details'),
   compare=q('#motion-cad-compare'),cadResults=q('#motion-cad-results'),
   meshCompare=q('#motion-mesh-compare'),meshResults=q('#motion-mesh-results');
 let prepared=null,renderer=null,running=false,frameId=null,lastTimestamp=null,
   currentAngle=0,direction=1,lastCAD=null,lastMesh=null,meshRequest=0;
 const el=(tag,value,cls)=>{
   const node=document.createElement(tag);
   if(value!=null)node.textContent=value;
   if(cls)node.className=cls;
   return node;
 };
 const say=(message,bad=false)=>{
   status.textContent=message;status.classList.toggle('error',bad);
 };
 const palette=p=>{
   if(p.id==='stage1-driver'||p.id==='stage2-driver')return [.96,.6,.22];
   if(p.id==='stage1-driven'||p.id==='stage2-driven')return [.39,.71,.87];
   if(P.byId[p.part]?.kind==='axle')return [.82,.84,.83];
   return [.47,.57,.62];
 };
 function stop(){
   running=false;play.textContent='Play motion';
   if(frameId!==null)root.cancelAnimationFrame?.(frameId);
   frameId=null;lastTimestamp=null;
 }
 function display(){
   if(!prepared||!renderer)return;
   const sample=Motion.sample(prepared,currentAngle);
   renderer.setAnimatedFrame(sample.placements);
   angle.value=String(Math.round(currentAngle*100)/100);
   details.replaceChildren();
   details.append(el('p','Input '+sample.inputDegrees+'°  ·  Intermediate '+
     sample.intermediateDegrees+'°  ·  Output '+sample.outputDegrees+'°','motion-readout'));
   details.append(el('p','Gearbox '+prepared.ratio+':1 reduction · '+
     prepared.stages[0].driverTeeth+'T→'+prepared.stages[0].drivenTeeth+'T / '+
     prepared.stages[1].driverTeeth+'T→'+prepared.stages[1].drivenTeeth+'T','technique-meta'));
   if(prepared.externalFixtureRequired)details.append(el('p',prepared.fixtureNotice,'drivetrain-issue'));
   if(prepared.axialReview)details.append(el('p',prepared.axialReview.exteriorBushCount+' exterior full bushes · '+prepared.axialReview.interiorSpacerCount+' gear spacers. Conditional 1D travel only, assuming no bush slip; nominal zero face gap is not measured running clearance.','note'));
   if(prepared.frameReview)details.append(el('p',prepared.frameReview.twoStudJoints+' multi-stud stationary joints · '+prepared.fixtureNotice,'note'));
   const phase=prepared.toothPhase;
   details.append(el('strong','Tooth phase study · uncalibrated 2D model'));
   details.append(el('p','Proposed initial shaft phases: input '+
     Math.round(phase.phasesDegrees['input-axle']*100)/100+'°, intermediate '+
     Math.round(phase.phasesDegrees['intermediate-axle']*100)/100+
     '°, output '+Math.round(phase.phasesDegrees['output-axle']*100)/100+
     '°. Both middle gears share one shaft phase.','technique-meta'));
   details.append(el('p',phase.totalOverlapFrames+' / '+
     phase.totalFramesTested+' sampled planar gear-tooth configurations overlap '+
     'in the nominal polygon model. This is not calibrated physical interference.','drivetrain-issue'));
   for(const stage of phase.stages)
     details.append(el('p',stage.id+': '+stage.trial.overlapFrames+
       ' / '+stage.trial.framesTested+' profile-overlap samples; starting driven phase '+
       Math.round(stage.trial.phaseDegrees*100)/100+'°.','note'));
   details.append(el('p','Approximate 20° pressure-angle flanks and uncalibrated 8T undercuts may cause false collision warnings. No real LEGO gear dimensions or 3D tooth contact have been measured.','note'));
   details.append(el('p','Nominal swept-envelope screen: '+
     prepared.envelope.status.replaceAll('-',' ')+
     '. This is not dynamic collision detection or certified clearance.','note'));
   if(prepared.envelope.minimumSampledSupportGapStuds!==null)
     details.append(el('p','Closest axial distance to stationary beam support, among nearby sampled locations: '+
       prepared.envelope.minimumSampledSupportGapStuds+
       ' nominal studs (not a tolerance guarantee).','note'));
   if(prepared.envelope.issues.length){
     for(const issue of prepared.envelope.issues.slice(0,6))
       details.append(el('p',issue.code+': '+issue.message,'drivetrain-issue'));
   }
   details.append(el('p','Rendered nominal tooth profiles match the tested 2D outlines, but real interlocking engagement, backlash, friction, 3D moving collisions, load and assembly order remain unverified.','note'));
 }
 function tick(timestamp){
   if(!running||!prepared)return;
   if(lastTimestamp!==null){
     const dt=Math.max(0,Math.min(.05,(timestamp-lastTimestamp)/1000)),
       step=Number(speed.value)*dt;
     currentAngle+=step*direction;
     // Ping-pong 0° → 360° → 0° so a non-integer output gear angle
     // does not snap abruptly at a one-revolution wrap.
     while(currentAngle>360||currentAngle<0){
       if(currentAngle>360){currentAngle=720-currentAngle;direction=-1;}
       else{currentAngle=-currentAngle;direction=1;}
     }
   }
   lastTimestamp=timestamp;display();
   frameId=root.requestAnimationFrame(tick);
 }
 q('#motion-load').onclick=()=>{
   stop();meshRequest++;lastMesh=null;meshResults.replaceChildren();meshCompare.disabled=true;
   try{
     const selected=root.TechnicMechanismSelection?.current?.(),
       candidate=selected?.kind==='two-stage-gearbox'?selected:
         S.generate().proposals[0];
     if(!candidate)throw Error('No nominal two-stage design is available.');
     prepared=Motion.prepare(candidate.placements);
     cadResults.replaceChildren();lastCAD=null;
     const stageParts=prepared.base.filter(p=>/^stage[12]-(driver|driven)$/.test(p.id));
     compare.disabled=stageParts.some(p=>!['10928','3648b'].includes(p.part));
     // Keep the mesh button available for a clear unsupported-variant message.
     meshCompare.disabled=false;
     if(compare.disabled)cadResults.append(el('p','Selected-landmark review is available only for 8T (10928) and 24T (3648b). Use the full CAD mesh review for supported 16T (4019) and 40T (3649) variants.','note'));
     currentAngle=0;direction=1;
     renderer=renderer||Render.makeRenderer(canvas,msg=>say(msg,true));
     renderer.setScene(prepared.base,null,palette);
     renderer.fit();
     display();
     play.disabled=false;reset.disabled=false;
     q('#motion-export').disabled=false;angle.disabled=false;
     say(selected?.kind==='two-stage-gearbox'?
       'Loaded selected original gearbox. Motion is an ideal, unverified visual preview.':
       'Loaded 9:1 demonstration with nominal tooth phase screening. Physical gear contact remains unverified.');
   }catch(e){
     prepared=null;details.replaceChildren();
     cadResults.replaceChildren();compare.disabled=true;lastCAD=null;
     play.disabled=true;reset.disabled=true;q('#motion-export').disabled=true;
     angle.disabled=true;say('Cannot load motion preview: '+e.message,true);
   }
 };
 angle.oninput=()=>{
   if(!prepared)return;
   stop();currentAngle=Math.max(0,Math.min(360,Number(angle.value)||0));
   display();say('Scrubbed ideal rotation and starting phases. 2D model-only overlap warnings are shown below.');
 };
 play.onclick=()=>{
   if(!prepared){say('Load an original gearbox before playing.',true);return;}
   if(running){stop();say('Motion paused.');return;}
   running=true;lastTimestamp=null;
   play.textContent='Pause motion';
   frameId=root.requestAnimationFrame(tick);
   say('Playing ideal rotation; reversing at the ends to avoid discontinuous gear phase.');
 };
 reset.onclick=()=>{
   stop();direction=1;currentAngle=0;display();
   say('Reset ideal gear positions to the unverified starting phase.');
 };
 q('#motion-export').onclick=()=>{
   try{
     if(!prepared)throw Error('Load a motion preview first.');
     const base=Motion.analyse(prepared.base,{inputDegrees:currentAngle}),
       result={...base,...(lastCAD?{cadComparison:lastCAD}:{}),...(lastMesh?{meshSectionReview:lastMesh}:{})},
       blob=new Blob([JSON.stringify(result,null,2)],{type:'application/json'}),
       url=URL.createObjectURL(blob),a=document.createElement('a');
     a.href=url;a.download='technic-nominal-gear-motion-review.json';
     document.body.append(a);a.click();a.remove();URL.revokeObjectURL(url);
     say('Downloaded ideal-motion measurements and envelope warnings, without images or certification.');
   }catch(e){say('Cannot export motion review: '+e.message,true);}
 };
 compare.onclick=()=>{
   try{
     if(!prepared||!Cal)throw Error('Load an original two-stage gearbox first.');
     const benchmark=Cal.compareGearbox(prepared.base);
     lastCAD=benchmark;cadResults.replaceChildren();
     cadResults.append(el('strong','LDraw community CAD reference — not physical calibration'));
     cadResults.append(el('p','Same 98 sampled gear-stage angles: original nominal model '+
       benchmark.sourceProfile.nominalOverlapFrames+' profile overlaps; '+
       'LDraw landmark-derived model '+
       benchmark.sourceProfile.cadReferenceOverlapFrames+
       ' overlaps. A lower count does NOT establish physical clearance.','drivetrain-issue'));
     for(const part of benchmark.parts){
       const label=part.partId+' ('+part.teeth+'T): nominal vs LDraw tip radius '+
         part.nominalTipRadiusStuds+' / '+part.cadTipRadiusStuds+
         ' studs; radial outline RMS difference '+
         part.rmsRadialDifferenceStuds+' studs. ';
       cadResults.append(el('p',label+' Source: '+part.author+
         ', LDraw (CC BY 4.0).','technique-meta'));
       const link=el('a','LDraw part '+part.partId);
       link.href=part.sourceUrl;link.target='_blank';link.rel='noopener noreferrer';
       cadResults.append(link);
     }
     cadResults.append(el('p','LDraw geometry is third-party community CAD, not an exact physical measurement. The reference outline uses selected tooth landmarks, not full 3D surfaces. Neither simulated result is certified.','note'));
     say('LDraw CAD landmark comparison completed locally. Both tooth models remain unverified.');
   }catch(e){
     cadResults.replaceChildren();say('CAD reference comparison unavailable: '+e.message,true);
   }
 };
 meshCompare.onclick=async()=>{
   const request=++meshRequest,active=prepared;
   lastMesh=null;meshResults.replaceChildren();meshCompare.disabled=true;
   stop();
   try{
     if(!active||!Mesh||!root.LDrawPreview?.get)throw Error('LDraw mesh service unavailable.');
     const ids=Mesh.supportedGearboxIds(active.base);
     say('Loading '+ids.length+' existing LDraw CAD geometry bundle(s)…');
     const entries=await Promise.all(ids.map(async id=>[id,await root.LDrawPreview.get(id)]));
     if(request!==meshRequest||prepared!==active)return;
     const report=Mesh.compareGearbox(active.base,Object.fromEntries(entries));
     lastMesh=report;
     const v=report.sourceProfile;
     meshResults.append(el('strong','Full CAD mesh sections — sampled outer profiles, not physical verification'));
     meshResults.append(el('p','Same '+v.totalFrameComparisons+' gear-stage angles: nominal '+v.nominalOverlapFrames+
       ', landmark '+(v.cadReferenceOverlapFrames===null?
         'not available for every stage ('+v.landmarkStagesCompared+'/2 stages covered)':v.cadReferenceOverlapFrames)+
       ', mesh '+v.fineMeshOverlapFrames+' sampled overlap warnings. Denser angular screen: '+v.denseMeshOverlapFrames+' / '+v.denseTotalFrameComparisons+
       ' warnings (720 rays). Mesh resolution disagreements: '+v.resolutionDisagreementFrames+' / '+v.totalFrameComparisons+'.','drivetrain-issue'));
     for(const p of report.parts){
       const center=p.slices.find(s=>s.zStuds===0);
       meshResults.append(el('p',p.id+' · '+p.teeth+'T · '+p.triangles.toLocaleString('en-GB')+
         ' source triangles; centre-section radius '+center.minimumOuterRadiusStuds+'–'+center.maximumOuterRadiusStuds+
         ' studs. RMS difference vs nominal '+center.nominalGap.rmsRadialDifferenceStuds+
         ' studs'+(center.landmarkGap?', vs landmarks '+center.landmarkGap.rmsRadialDifferenceStuds+' studs':
         '; no selected-landmark reference for this part')+'.','technique-meta'));
       meshResults.append(el('p','Outside tooth face (±0.35 studs): '+p.shoulderSlices.map(s=>
         s.coveredRays+'/'+s.totalRays+' rays at '+s.zStuds+' studs').join('; ')+
         '. Descriptive only; no shoulder collision test.','note'));
       const link=el('a','LDraw '+p.id+' · '+p.author+' (CC BY 4.0)');link.href=p.sourceUrl;
       link.target='_blank';link.rel='noopener noreferrer';meshResults.append(link);
     }
     for(const s of report.stages)meshResults.append(el('p',s.id+' ('+s.driverPartId+' → '+s.drivenPartId+'): '+s.fineOverlapFrames+'/'+s.framesTested+
       ' warnings across the three tooth-face sections, '+s.denseOverlapFrames+'/'+s.denseFramesTested+' at denser angles; '+
       'landmark '+(s.landmarkOverlapFrames===null?'unavailable':s.landmarkOverlapFrames+'/'+s.framesTested)+
       '; '+s.denseSamplesPerToothPitch+' samples per moving tooth pitch'+
       (s.denseSamplingCapped?' (bounded sampling cap reached; lower coverage)':'')+'.','note'));
     meshResults.append(el('p','Release '+report.release+' · Three plane sections at −0.18, 0 and +0.18 studs; 360/720 radial samples; dense angular replay targets at least eight samples per moving tooth pitch, subject to a bounded cap. This uses all triangles intersecting each plane, not solid 3D collision detection. Filled outer profiles omit holes. Zero warnings do not prove real clearance, contact or backlash.','note'));
     say('Mesh section review completed. Download motion review to include the CAD section results.');
   }catch(e){
     if(request!==meshRequest||prepared!==active)return;
     lastMesh=null;meshResults.replaceChildren();
     say('CAD mesh section review unavailable: '+e.message,true);
   }finally{
     if(request===meshRequest&&prepared===active)meshCompare.disabled=!prepared;
   }
 };
 play.disabled=true;reset.disabled=true;angle.disabled=true;
 meshCompare.disabled=true;compare.disabled=true;q('#motion-export').disabled=true;
 say('Load the selected two-stage design or the original 9:1 example to preview ideal movement.');
})(window);
