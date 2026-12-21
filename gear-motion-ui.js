/* v0.29 private motion preview for original compound gearboxes only.
 * The preview uses a separate renderer and never writes animation frames to
 * the snap/grid editor, cloud account, or source-learning corpus.
 */
(function(root){
 'use strict';
 const Motion=root.TechnicGearMotion,S=root.TechnicTwoStageGearboxes,
   Tooth=root.TechnicToothStudy,
   Render=root.TechnicRenderer,P=root.TechnicParts,
   q=id=>document.querySelector(id);
 if(!Motion||!S||!Tooth||!Render||!q('#motion-load'))return;
 const canvas=q('#motion-canvas'),angle=q('#motion-angle'),
   speed=q('#motion-speed'),phaseMode=q('#motion-phase-mode'),play=q('#motion-play'),
   reset=q('#motion-reset'),status=q('#motion-status'),
   details=q('#motion-details');
 let prepared=null,toothReview=null,renderer=null,running=false,frameId=null,lastTimestamp=null,
   currentAngle=0,direction=1;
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
   const sample=Tooth.poseWithPhase(Motion.sample(prepared,currentAngle),toothReview);
   renderer.setAnimatedFrame(sample.placements);
   angle.value=String(Math.round(currentAngle*100)/100);
   details.replaceChildren();
   details.append(el('p','Input '+sample.inputDegrees+'°  ·  Intermediate '+
     sample.intermediateDegrees+'°  ·  Output '+sample.outputDegrees+'°','motion-readout'));
   details.append(el('p','Gearbox '+prepared.ratio+':1 reduction · '+
     prepared.stages[0].driverTeeth+'T→'+prepared.stages[0].drivenTeeth+'T / '+
     prepared.stages[1].driverTeeth+'T→'+prepared.stages[1].drivenTeeth+'T','technique-meta'));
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
   details.append(el('p','Experimental tooth profile: estimated 20° pressure angle, 0.125-stud module; not measured from LEGO parts.','note'));
   details.append(el('p','Provisional starting phase: middle shaft '+
     toothReview.phaseOffsets.intermediateDegrees+'°, output shaft '+
     toothReview.phaseOffsets.outputDegrees+'°. Both keyed middle gears share one phase.','technique-meta'));
   for(const stage of toothReview.stages){
     details.append(el('p','Stage '+stage.stage+': '+
       stage.overlapFrames+'/'+stage.testedFrames+
       ' sampled input angles show assumed 2D tooth-polygon overlaps.','technique-meta'));
   }
   details.append(el('p','Assumed-tooth screening ('+toothReview.phaseMode+'): '+
     toothReview.status.replaceAll('-',' ')+
     '. This is not a proof of meshing, collision-free movement or true assembly indexing.','note'));
   for(const issue of toothReview.issues)
     details.append(el('p',issue.code+': stage '+issue.stage+
       ' has '+issue.overlapFrames+' possible 2D overlap samples.','drivetrain-issue'));
   details.append(el('p','Actual tooth profiles, phase indexing, backlash, friction, shaft flex, axial clearance, loads and build order remain unverified.','note'));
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
   stop();
   try{
     const selected=root.TechnicMechanismSelection?.current?.(),
       candidate=selected?.kind==='two-stage-gearbox'?selected:
         S.generate().proposals[0];
     if(!candidate)throw Error('No nominal two-stage design is available.');
     prepared=Motion.prepare(candidate.placements);
     toothReview=Tooth.study(prepared,{phaseMode:phaseMode.value});
     currentAngle=0;direction=1;
     renderer=renderer||Render.makeRenderer(canvas,msg=>say(msg,true));
     renderer.setMeshOverrides?.(Tooth.previewMeshes());
     renderer.setScene(prepared.base,null,palette);
     renderer.fit();
     display();
     play.disabled=false;reset.disabled=false;
     q('#motion-export').disabled=false;angle.disabled=false;
     say(selected?.kind==='two-stage-gearbox'?
       'Loaded selected original gearbox. Motion is an ideal, unverified visual preview.':
       'Loaded original 9:1 demonstration gearbox. Motion is ideal and unverified.');
   }catch(e){
     prepared=null;toothReview=null;details.replaceChildren();
     play.disabled=true;reset.disabled=true;q('#motion-export').disabled=true;
     angle.disabled=true;say('Cannot load motion preview: '+e.message,true);
   }
 };
 angle.oninput=()=>{
   if(!prepared)return;
   stop();currentAngle=Math.max(0,Math.min(360,Number(angle.value)||0));
   display();say('Scrubbed ideal gear rotation. Physical tooth contact is not simulated.');
 };
 phaseMode.onchange=()=>{
   if(!prepared)return;
   stop();
   try{
     toothReview=Tooth.study(prepared,{phaseMode:phaseMode.value});
     display();
     say(phaseMode.value==='zero'?
       'Re-screened deliberately unphased teeth: provisional overlap warnings are shown.':
       'Re-screened estimated gear phase. Sampled non-overlap is not physical clearance proof.');
   }catch(e){say('Cannot evaluate tooth phase: '+e.message,true);}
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
     const ideal=Motion.analyse(prepared.base,{inputDegrees:currentAngle}),
       result={
         ...ideal,
         experimentalToothStudy:toothReview,
         toothPhase:'approximate-assumed-2d-shaft-offsets-only',
         warnings:[
           ...ideal.warnings,
           'Assumed sampled 2D tooth-polygon non-overlap is not real-world clearance validation.'
         ]
       },
       blob=new Blob([JSON.stringify(result,null,2)],{type:'application/json'}),
       url=URL.createObjectURL(blob),a=document.createElement('a');
     a.href=url;a.download='technic-nominal-gear-motion-review.json';
     document.body.append(a);a.click();a.remove();URL.revokeObjectURL(url);
     say('Downloaded ideal angles and an assumed 2D tooth-screening report; no image or physical certification.');
   }catch(e){say('Cannot export motion review: '+e.message,true);}
 };
 play.disabled=true;reset.disabled=true;angle.disabled=true;
 q('#motion-export').disabled=true;
 say('Load the selected two-stage design or the original 9:1 example to preview ideal movement.');
})(window);