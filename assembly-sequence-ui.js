/* Local-only assembly review; never writes to the editor, catalogue or cloud. */
(function(root){
 'use strict';
 const q=id=>document.querySelector(id),A=root.TechnicAssemblySequence,P=root.TechnicParts,Render=root.TechnicRenderer;
 if(!A||!P||!Render||!q('#assembly-review'))return;
 const status=q('#assembly-status'),output=q('#assembly-results'),step=q('#assembly-step'),
   view=q('#assembly-canvas'),prev=q('#assembly-prev'),next=q('#assembly-next'),save=q('#assembly-export'),
   stepDetails=q('#assembly-step-details');
 const views=['#assembly-view-iso','#assembly-view-side','#assembly-view-top'].map(q);
 let report=null,renderer=null,index=0;
 const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;};
 const say=(text,error=false)=>{status.textContent=text;status.classList.toggle('error',error);};
 function clear(){
   report=null;index=0;output.replaceChildren();stepDetails.replaceChildren();
   view.hidden=true;step.disabled=prev.disabled=next.disabled=save.disabled=true;
   for(const button of views)button.disabled=true;
   step.value='1';step.max='1';
 }
 function placeDescription(p){return p.position.map(v=>Number(v.toFixed(2))).join(', ');}
 function showStep(){
   if(!report?.steps.length)return;
   const s=report.steps[index],added=report.steps.slice(0,index+1).map(x=>x.placement);
   step.value=String(index+1);prev.disabled=index===0;next.disabled=index===report.steps.length-1;
   stepDetails.replaceChildren();
   stepDetails.append(el('strong','Step '+s.number+' of '+report.steps.length+' · '+s.name+' ('+s.part+')'));
   stepDetails.append(el('p',s.id+' · target (X,Y,Z): '+placeDescription(s.placement)+' studs · axis '+s.placement.axis.join(', ')+' · along '+s.placement.along.join(', '),'technique-meta'));
   stepDetails.append(el('p',index===0?'Place the first component on the work surface.':
     'Approach from '+s.fromDirectionLabel+' and slide in direction '+s.insertionDirectionLabel+' to the shown position. Nominal swept start offset: '+s.travelStuds+' studs.','note'));
   if(s.holdLooseGroups)stepDetails.append(el('p','Temporary support required: '+s.groupCount+' nominal connected groups in this intermediate stage.','drivetrain-issue'));
   for(const note of s.assumptions)stepDetails.append(el('p',note,'note'));
   renderer=renderer||Render.makeRenderer(view,msg=>say(msg,true));
   renderer.setScene(added,s.id,p=>p.id===s.id?[.98,.62,.20]:P.byId[p.part]?.kind==='gear'?[.36,.68,.85]:[.58,.63,.66]);
   renderer.fit();
 }
 function show(result,source){
   report=result;output.append(el('strong',source+' · '+result.partCount+' nominal parts'));
   const found=result.status==='nominal-straight-line-sequence-found';
   output.append(el('p',found?'A complete '+result.steps.length+'-step nominal straight-line insertion sequence was found.':
     result.status==='external-fixture-required'?'No instructions: the selected independent bearings require an unmodelled external fixture.':
     result.status==='nominal-geometry-rejected'?'No instructions: the complete layout failed nominal connection checks.':
     result.status==='axial-stack-review-needed'?'No instructions: the optional nominal axial bush stack needs review.':
     'No complete one-piece straight-line sequence was found. Rotation, subassembly insertion and flexible motions are outside this search.','drivetrain-issue'));
   if(result.axles.length)output.append(el('strong','Axle access and retention in the finished model'));
   for(const a of result.axles){
     output.append(el('p',a.id+' ('+a.part+'): '+(a.openDirectionLabels.length?'geometric bore withdrawal '+a.openDirectionLabels.join(' / '):'both full withdrawal paths obstructed')+'. '+a.note,'note'));
     for(const p of a.paths.filter(p=>!p.clear))
       output.append(el('p',p.directionLabel+' blocked by '+p.blockers.map(b=>b.part).join(', ')+'.','technique-meta'));
   }
   if(result.axialReview?.status==='conditional-nominal-stack-pass'){
     output.append(el('p',result.axialReview.exteriorBushCount+' exterior full bushes · '+result.axialReview.interiorSpacerCount+' interior spacers ('+result.axialReview.halfSpacerCount+' half bushes). Nominal requested gap: '+result.axialReview.runningClearanceStuds+' studs. '+result.axialReview.scope,'note'));
     for(const m of result.axialReview.meshes)output.append(el('p',m.gearIds.join(' / ')+': conditional minimum face overlap '+m.conditionalMinimumFaceOverlapStuds+' nominal studs.','technique-meta'));
   }
   for(const i of result.issues.slice(0,12))output.append(el('p',i.code+': '+i.message,'drivetrain-issue'));
   for(const b of result.blocked)output.append(el('p',b.id+': '+b.paths.map(p=>p.directionLabel+' blocked by '+p.blockers.map(x=>x.part).join(', ')).join('; '),'drivetrain-issue'));
   output.append(el('p',result.scope,'note'));
   for(const note of result.assumptions)output.append(el('p',note,'note'));
   save.disabled=false;
   if(found){
     view.hidden=false;step.disabled=false;for(const button of views)button.disabled=false;step.max=String(result.steps.length);index=0;showStep();
   }
   say(found?'Loaded a local prototype sequence. The highlighted part is new at each step; retainers and physical fit are not verified.':'Review complete; no assembly sequence is offered for this layout.',!found);
 }
 q('#assembly-review').onclick=()=>{
   clear();
   try{
     const selected=root.TechnicMechanismSelection?.current?.();
     if(!selected)throw Error('Generate and select a nominal candidate above first.');
     if(selected.preflight?.status!=='nominal-preflight-pass')throw Error('Selected design has not passed nominal preflight.');
     show(A.analyse(selected.placements,{externalFixtureRequired:selected.externalFixtureRequired===true}),'Selected proposal: '+selected.title);
   }catch(e){clear();say('Cannot review selected design: '+e.message,true);}
 };
 q('#assembly-review-editor').onclick=()=>{
   clear();
   try{
     const snapshot=root.TechnicEditor?.snapshot?.(),raw=snapshot?.result?.placements;
     if(snapshot?.kind!=='custom'||!Array.isArray(raw)||!raw.length)throw Error('Open or create a nominal assembly in the 3D builder first.');
     const independent=raw.some(p=>/^support-(front|back)-/.test(p.id))&&!raw.some(p=>p.id==='frame-cross-front');
     show(A.analyse(raw,{externalFixtureRequired:independent}),'Editor snapshot (nominal geometry only)');
   }catch(e){clear();say('Cannot review editor snapshot: '+e.message,true);}
 };
 prev.onclick=()=>{if(index>0){index--;showStep();}};
 next.onclick=()=>{if(report&&index<report.steps.length-1){index++;showStep();}};
 step.oninput=()=>{if(report?.steps.length){index=Math.max(0,Math.min(report.steps.length-1,(Number(step.value)||1)-1));showStep();}};
 save.onclick=()=>{
   try{
     if(!report)throw Error('Review a design first.');
     const blob=new Blob([JSON.stringify(report,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');
     a.href=url;a.download='technic-nominal-assembly-review.json';document.body.append(a);a.click();a.remove();URL.revokeObjectURL(url);
     say('Downloaded local assembly-path review, not verified physical building instructions.');
   }catch(e){say('Cannot export: '+e.message,true);}
 };
 q('#assembly-view-iso').onclick=()=>renderer?.view('iso');
 q('#assembly-view-side').onclick=()=>renderer?.view('side');
 q('#assembly-view-top').onclick=()=>renderer?.view('top');
 clear();say('Generate a candidate above, or open a nominal design in the editor.');
})(window);
