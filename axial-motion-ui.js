/* Private v0.41 range review and illustrative render poses. Never saves
 * shifted fractional poses into the editor or claims actual dynamic fit. */
(function(root){
 'use strict';
 const A=root.TechnicAxialMotion,S=root.TechnicTwoStageGearboxes,Render=root.TechnicRenderer,P=root.TechnicParts,q=id=>document.querySelector(id);
 if(!A||!S||!Render||!q('#axial-motion-load'))return;
 const load=q('#axial-motion-load'),demo=q('#axial-motion-demo'),editor=q('#axial-motion-editor'),
   scenario=q('#axial-motion-scenario'),angle=q('#axial-motion-angle'),play=q('#axial-motion-play'),reset=q('#axial-motion-reset'),
   download=q('#axial-motion-export'),canvas=q('#axial-motion-canvas'),controls=q('#axial-motion-controls'),status=q('#axial-motion-status'),
   results=q('#axial-motion-results'),current=q('#axial-motion-current');
 let prepared=null,renderer=null,offsets={},sliders={},readouts={},running=false,frameId=null,start=null,target=null;
 const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;},
   say=(text,error=false)=>{status.textContent=text;status.classList.toggle('error',error);},
   mm=n=>(Math.round(n*8000)/1000)+' mm',
   color=p=>P.byId[p.part]?.kind==='gear'?(p.id.endsWith('driver')?[.95,.58,.19]:[.33,.68,.87]):
      P.byId[p.part]?.kind==='bush'?[.66,.69,.72]:P.byId[p.part]?.kind==='axle'?[.82,.83,.8]:[.46,.55,.61];
 function stop(){
   running=false;start=null;play.textContent='Play selected path';
   if(frameId!==null)root.cancelAnimationFrame?.(frameId);frameId=null;
 }
 function enabled(on){
   for(const n of [scenario,angle,play,reset,download])n.disabled=!on;
   canvas.hidden=!on;controls.hidden=!on;
 }
 function display(){
   if(!prepared)return;
   const f=A.sample(prepared,offsets,Number(angle.value));
   renderer.setAnimatedFrame(f.placements);
   for(const id of Object.keys(sliders)){
     sliders[id].value=String(offsets[id]??0);readouts[id].textContent=mm(offsets[id]??0)+' relative to nominal';
   }
   current.replaceChildren();
   current.append(el('p','Input '+f.inputDegrees+'° · '+f.engagement.map(m=>m.stage.replace('stage','Stage ')+' face overlap '+mm(m.faceOverlapStuds)).join(' · '),'motion-readout'));
   current.append(el('p',f.activeWarnings.length?f.activeWarnings.length+' active potential envelope intersections in this pose.':'No potential volume intersection flagged in this pose.',f.activeWarnings.length?'drivetrain-issue':'note'));
   for(const w of f.activeWarnings)current.append(el('p',w.partIds.join(' / ')+' · axial intersection or withdrawal extent '+mm(w.axialExtentStuds),'drivetrain-issue'));
   if(f.engagement.some(x=>x.faceOverlapStuds<=1e-7))current.append(el('p','Ideal rotation is illustrative only: nominal face engagement is lost in this pose.','drivetrain-issue'));
 }
 function showReport(r){
   results.replaceChildren();
   results.append(el('p',r.ratio+':1 compound · '+r.placements.length+' parts · '+mm(r.clearanceStuds)+' requested nominal clearance','technique-meta'));
   if(r.spacerLayout&&r.spacerLayout!=='standard')results.append(el('p',r.spacerLayoutDescription,'note'));
   if(r.externalFixtureRequired)results.append(el('p',r.fixtureNotice+' The range analysis assumes the fixture remains rigid.','drivetrain-issue'));
   for(const m of r.engagement)results.append(el('p',m.stage.replace('stage','Stage ')+' ('+m.partIds.join(' / ')+'): minimum '+mm(m.minimumFaceOverlapStuds)+' · maximum '+mm(m.maximumFaceOverlapStuds)+' nominal face overlap'+(m.minimumFaceOverlapStuds<.5?' — below illustrative 4 mm screening reference.':'.'),m.minimumFaceOverlapStuds<.5?'drivetrain-issue':'note'));
   const i=r.interference;
   results.append(el('p',i.warnings.length+' potential interference pairs over the complete nominal travel range · '+i.nominalContactPairs.length+' face-contact pairs (zero gap) · '+i.boreChecks+' bore seating checks.',i.warnings.length?'drivetrain-issue':'note'));
   if(i.minimumBoreEngagementMarginStuds!==null)results.append(el('p','Minimum nominal margin beyond a fully engaged bore: '+mm(i.minimumBoreEngagementMarginStuds)+'.','note'));
   for(const w of i.warnings)results.append(el('p',w.partIds.join(' / ')+' · maximum axial '+(w.code==='POSSIBLE_BORE_WITHDRAWAL'?'withdrawal '+mm(w.maximumBoreWithdrawalStuds):'envelope overlap '+mm(w.maximumAxialIntersectionStuds))+'. Select the corresponding warning pose to inspect.','drivetrain-issue'));
   results.append(el('p',r.scope,'note'),el('p',r.limitations,'note'));
 }
 function setScenario(i){
   const s=prepared?.report.scenarios[i];
   if(!s)return;
   offsets={...s.offsets};display();
 }
 function buildControls(r){
   scenario.replaceChildren();sliders={};readouts={};controls.replaceChildren();
   for(const [i,s] of r.scenarios.entries()){const opt=el('option',s.label);opt.value=String(i);scenario.append(opt);}
   const custom=el('option','Custom slider position');custom.value='custom';scenario.append(custom);
   for(const c of r.coordinates){
     const box=el('label',undefined,'field'),caption=el('span',c.id.replaceAll('-',' ')+(c.kind==='gear-relative'?' — relative to shaft':' — shaft translation')),
       n=el('input'),value=el('span',undefined,'note');
     n.type='range';n.min=String(c.min);n.max=String(c.max);n.step='any';n.value='0';
     n.oninput=()=>{stop();offsets={...offsets,[c.id]:Number(n.value)};scenario.value='custom';display();};
     box.append(caption,n,value);controls.append(box);sliders[c.id]=n;readouts[c.id]=value;
   }
 }
 function clear(){stop();prepared=null;results.replaceChildren();current.replaceChildren();controls.replaceChildren();scenario.replaceChildren();enabled(false);}
 function capture(raw){
   clear();
   try{
     if(!raw)throw Error('Generate and select an adjustable compound gearbox, or load the demonstration.');
     prepared=A.prepare(raw);offsets=Object.fromEntries(prepared.report.coordinates.map(c=>[c.id,0]));
     renderer=renderer||Render.makeRenderer(canvas,msg=>say(msg,true));
     enabled(true);renderer.setScene(prepared.motion.base,null,color);renderer.fit();
     buildControls(prepared.report);scenario.value='0';angle.value='0';showReport(prepared.report);display();
     say('Full nominal axial range analysed. Select a warning or worst engagement pose, or adjust individual sliders.');
   }catch(e){clear();say('Cannot load axial motion: '+e.message,true);}
 }
 load.onclick=()=>{const p=root.TechnicMechanismSelection?.current?.();capture(p?.kind==='two-stage-gearbox'?p.placements:null);};
 editor.onclick=()=>capture(root.TechnicEditor?.snapshot()?.result?.placements);
 demo.onclick=()=>{
   try{const p=S.generate({targetRatio:4,axialRangeFilter:false,connectedFrameOnly:true,maxWidth:16,maxHeight:12,retainAxles:true,runningClearanceStuds:.05}).proposals[0];capture(p?.placements);}
   catch(e){clear();say('Cannot generate demonstration: '+e.message,true);}
 };
 scenario.onchange=()=>{if(!prepared)return;stop();if(scenario.value!=='custom')setScenario(Number(scenario.value));};
 angle.oninput=()=>{stop();display();};
 reset.onclick=()=>{if(!prepared)return;stop();scenario.value='0';angle.value='0';setScenario(0);say('Reset to centred nominal pose.');};
 function tick(ms){
   if(!running||!prepared)return;
   if(start===null)start=ms;
   const p=((ms-start)/3000)%2,t=p<=1?p:2-p;
   offsets=Object.fromEntries(Object.entries(target).map(([id,x])=>[id,x*t]));
   angle.value=String(360*t);display();frameId=root.requestAnimationFrame(tick);
 }
 play.onclick=()=>{
   if(!prepared)return;
   if(running){stop();say('Paused illustrative path.');return;}
   target=scenario.value==='custom'?{...offsets}:{...prepared.report.scenarios[Number(scenario.value)].offsets};
   running=true;start=null;play.textContent='Pause path';frameId=root.requestAnimationFrame(tick);
   say('Illustrative centred-to-selected axial path with ideal input rotation, not a physical motion trajectory.');
 };
 download.onclick=()=>{
   try{
     if(!prepared)throw Error('Load the axial motion analysis first.');
     const report=A.safeExport(prepared,offsets,Number(angle.value)),url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'})),a=el('a');
     a.href=url;a.download='technic-axial-range-motion-review.json';document.body.append(a);a.click();a.remove();URL.revokeObjectURL(url);
     say('Downloaded recomputed nominal axial range and selected render pose; no physical claims.');
   }catch(e){say('Cannot export: '+e.message,true);}
 };
 enabled(false);say('Load a positive-clearance retained compound or the 4:1 demonstration.');
})(window);
