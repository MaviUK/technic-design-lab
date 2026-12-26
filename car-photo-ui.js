/* Local photo intake and original editable compact vehicle concept. */
(function(root){
 'use strict';
 const Core=root.TechnicCarPhoto,Body=root.TechnicCarBodywork,Scale=root.TechnicCarScale,Mount=root.TechnicCarMount,ScaleBody=root.TechnicCarScaleBodywork,Upper=root.TechnicCarUpper,Panels=root.TechnicCarPanels,Accuracy=root.TechnicCarAccuracy,Features=root.TechnicCarFeatures,FeatureBody=root.TechnicCarFeatureBody,Cabin=root.TechnicCarCabin,RoofSkin=root.TechnicCarRoofSkin,Surround=root.TechnicCarSurround,Fascia=root.TechnicCarFascia,ExteriorSkin=root.TechnicCarExteriorSkin,Glazing=root.TechnicCarGlazing,EndGlazing=root.TechnicCarEndGlazing,PaintReference=root.TechnicCarPaint,Shape=root.TechnicCarShapeReview,Target=root.TechnicVehicleTarget,Hypotheses=root.TechnicCarHypotheses,Packaging=root.TechnicCarPackaging,Selection=root.TechnicCarSelection,CoordinatedBody=root.TechnicCoordinatedBody,Nine=root.TechnicNineViewEvaluation,Optimiser=root.TechnicDesignOptimiser,Mechanical=root.TechnicMechanicalIntegration,Steering=root.TechnicSteeringIntegration,Suspension=root.TechnicSuspensionIntegration,Combined=root.TechnicCombinedMotion,Shocks=root.TechnicShockIntegration,Sprung=root.TechnicSprungChassis,SprungSteering=root.TechnicSprungSteering,Driveline=root.TechnicSupportedDriveline,GearTrain=root.TechnicGearTransmission,RearDrive=root.TechnicRearDrive;if(!Core)return;
 const q=id=>document.getElementById(id),el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;};
 const file=q('car-photo-file'),image=q('car-photo-source'),model=q('car-photo-model'),status=q('car-photo-status'),metrics=q('car-photo-metrics'),report=q('car-photo-review'),generate=q('car-photo-generate'),open=q('car-photo-open'),save=q('car-photo-save'),left=q('car-wheel-left'),right=q('car-wheel-right'),diameter=q('car-wheel-diameter'),bodyWidth=q('car-body-width'),colour=q('car-body-colour'),tolerance=q('car-photo-tolerance');
 let pixels=null,profile=null,concept=null,revision=0,renderer=null,manual=false,mark=null,sideBasis='uploaded-photo',referenceReview=null,referenceTiles=null,referencePaint=null,featureEnds=null,vehicleTarget=null,sourcePlan=null,targetError=null,shapeStudy=null,shapeError=null,packageStudy=null,packageError=null,partStudy=null,partError=null,wholeBodyStudy=null,wholeBodyError=null,optimisationStudy=null,mechanicalStudy=null,mechanicalError=null,steeringStudy=null,steeringError=null,reinforcedStudy=null,reinforcedError=null,suspensionStudy=null,suspensionError=null,combinedStudy=null,combinedError=null,shockStudy=null,shockError=null,sprungStudy=null,sprungError=null,sprungSteeringStudy=null,sprungSteeringError=null,sprungBodyStudy=null,sprungBodyError=null,sourceDriveStudy=null,sourceDriveError=null,sourceGearStudy=null,sourceGearError=null,sourceRearStudy=null,sourceRearError=null,drivelineStudy=null,drivelineError=null,gearStudy=null,gearError=null,rearDriveStudy=null,rearDriveError=null,steeringControls=[];
 const sprungCandidates=()=>[...(sprungSteeringStudy?.candidates||[]),...(sprungSteeringStudy?.sourceAlternatives||[]),...(sprungBodyStudy?.candidates||[]),...(sourceDriveStudy?.candidates||[]),...(sourceGearStudy?.candidates||[]),...(sourceRearStudy?.candidates||[])];
 const scaleMode=q('car-scale-mode'),actualLength=q('car-actual-length'),actualWidth=q('car-actual-width'),guideToggle=q('car-guide-toggle'),mountStyle=q('car-mount-style'),scaleBodyStyle=q('car-scale-bodywork-style'),hullToggle=q('car-hull-toggle'),shapeSelect=q('car-shape-choice'),frameSave=q('car-frame-save'),cadSave=q('car-cad-save');
 let cadSelection=null;
 let portfolioJob=null,portfolioWorker=null,portfolioResult=null,portfolioUserSelected=false;
 const portfolioStart=q('car-portfolio-start'),portfolioCancel=q('car-portfolio-cancel'),portfolioStatus=q('car-portfolio-status'),portfolioResults=q('car-portfolio-results'),portfolioChoice=q('car-portfolio-choice'),portfolioReview=q('car-portfolio-review'),portfolioPreview=q('car-portfolio-preview'),portfolioLdr=q('car-portfolio-ldr'),portfolioHandoff=q('car-portfolio-handoff');
 const hullStudy=q('car-portfolio-hull-study'),hullExport=q('car-portfolio-hull-export'),featureStudy=q('car-portfolio-feature-study'),featureExport=q('car-portfolio-feature-export');
 const portfolioVisuals=q('car-portfolio-visuals'),portfolioVisualBasis=q('car-portfolio-visual-basis'),portfolioGallery=q('car-portfolio-gallery');
 const surfaceButton=q('car-portfolio-surface'),surfaceStatus=q('car-portfolio-surface-status'),surfaceGallery=q('car-portfolio-surface-gallery');
 let surfaceWorker=null,surfaceCandidate=null;
 function clearSurface(){
   surfaceWorker?.terminate();surfaceWorker=null;surfaceCandidate=null;
   if(surfaceGallery)surfaceGallery.replaceChildren();if(surfaceStatus)surfaceStatus.textContent='';
 }
 function surfaceControls(){if(surfaceButton)surfaceButton.disabled=!!surfaceWorker||!selectedPortfolio()?.visuals?.source||blocked()||typeof root.Worker!=='function';}
 function startSurface(){
   const c=selectedPortfolio();if(!c||surfaceButton.disabled)return;
   clearSurface();surfaceCandidate=c.design.id;let worker;
   try{worker=new root.Worker('car-candidate-surface-worker.js');surfaceWorker=worker;}
   catch(e){surfaceStatus.textContent='Local shaded render unavailable: '+e.message;surfaceControls();return;}
   const finish=()=>{worker.terminate();if(surfaceWorker===worker)surfaceWorker=null;surfaceControls();};
   const failure=message=>{surfaceGallery.replaceChildren();surfaceStatus.textContent='Local shaded render withheld: '+message;finish();};
   worker.onmessage=({data})=>{
     if(surfaceWorker!==worker||selectedPortfolio()?.design.id!==surfaceCandidate)return;
     if(data.type==='progress'){surfaceStatus.textContent=data.message;return;}
     if(data.type!=='result')return failure(data.message||'Unexpected render response.');
     const r=data.result;
     if(r?.schema!=='neutral-shaded-checked-ldraw-source-v1'||r.candidateId!==surfaceCandidate||r.independentCADAccepted!==false||r.physicalFitCertified!==false||r.views?.length!==Nine.poses.length||r.views.some((v,i)=>v.id!==Nine.poses[i].id||v.image?.width!==Nine.WIDTH||v.image?.height!==Nine.HEIGHT||v.image?.data?.length!==Nine.WIDTH*Nine.HEIGHT*4))return failure('Render identity or fixed camera evidence changed.');
     try{
       surfaceGallery.replaceChildren(...r.views.map((v,i)=>{
         const tile=el('div',null,'car-nine-view-tile'),canvas=el('canvas');canvas.setAttribute('aria-label',Nine.poses[i].label+' neutral shaded checked part surfaces');paintPixels(canvas,v.image);tile.append(el('strong',Nine.poses[i].label),canvas);
         if(v.clipped)tile.append(el('small','Candidate clipped by fixed frame; comparison withheld.'));
         return tile;
       }));
       surfaceStatus.textContent='Nine neutral shaded views match the measured source masks exactly. Illustrative grey materials; no confirmed available part colours, LeoCAD acceptance or physical validation.';
       finish();
     }catch(e){failure(e.message);}
   };
   worker.onerror=e=>{if(surfaceWorker===worker)failure(e.message||'Worker error.');};
   worker.onmessageerror=()=>{if(surfaceWorker===worker)failure('Worker response could not be decoded.');};
   surfaceStatus.textContent='Rendering checked source geometry locally…';surfaceControls();
   try{worker.postMessage({design:c.design,reference:portfolioResult.reference,visuals:c.visuals});}catch(e){failure(e.message);}
 }

 const accessCompetition=q('car-portfolio-access-competition'),accessButton=q('car-portfolio-access'),accessCancel=q('car-portfolio-access-cancel'),accessStatus=q('car-portfolio-access-status'),accessSummary=q('car-portfolio-access-summary'),accessDownload=q('car-portfolio-access-download'),accessChapters=q('car-portfolio-chapters');
 let accessWorker=null,accessCandidate=null,accessResult=null;
 const accessComplete='conditional-nominal-rigid-sequence-found';
 const instructionStart=q('car-instructions-start'),instructionClose=q('car-instructions-close'),instructionStatus=q('car-instructions-status'),instructionPanel=q('car-instructions-panel'),instructionChoice=q('car-instructions-choice'),instructionPrev=q('car-instructions-prev'),instructionNext=q('car-instructions-next'),instructionDetail=q('car-instructions-detail'),instructionGallery=q('car-instructions-gallery');
 const instructionSchema='technic-provisional-instruction-illustrations-v1';
 let instructionWorker=null,instructionSession=null,instructionBusy=false,instructionPending=null;
 function clearInstructions(message='A complete nominal access review and checked source geometry are required.'){
   instructionWorker?.terminate();instructionWorker=null;instructionSession=null;instructionBusy=false;instructionPending=null;
   if(!instructionStart)return;
   instructionPanel.classList.add('hidden');instructionChoice.replaceChildren();instructionDetail.replaceChildren();instructionGallery.replaceChildren();instructionStatus.textContent=message;
 }
 function instructionControls(){
   if(!instructionStart)return;
   instructionStart.disabled=!!instructionWorker||!accessResult?.chaptersLdr||!selectedPortfolio()?.visuals?.source||blocked()||typeof root.Worker!=='function';
   instructionClose.disabled=!instructionWorker;
   const rows=instructionSession?.operations??[],index=rows.findIndex(r=>r.key===instructionChoice.value),disabled=!instructionWorker||instructionBusy||!rows.length||blocked();
   instructionChoice.disabled=disabled;instructionPrev.disabled=disabled||index<=0;instructionNext.disabled=disabled||index<0||index>=rows.length-1;
 }
 function requestInstruction(){
   if(instructionChoice.disabled||!instructionSession||instructionBusy)return;
   instructionPending=instructionChoice.value;instructionBusy=true;instructionDetail.replaceChildren();instructionGallery.replaceChildren();
   instructionStatus.textContent='Rendering exact seated operation '+instructionPending+'…';instructionControls();
   try{instructionWorker.postMessage({type:'render',key:instructionPending});}catch(e){clearInstructions('Illustrations withheld: '+e.message);instructionControls();}
 }
 function startInstructions(){
   const c=selectedPortfolio(),review=accessResult;if(!c||!review||instructionStart.disabled)return;
   clearInstructions();let worker;
   try{worker=new root.Worker('car-instruction-illustrator-worker.js');instructionWorker=worker;}
   catch(e){clearInstructions('Illustrations unavailable: '+e.message);instructionControls();return;}
   const fail=message=>{clearInstructions('Illustrations withheld: '+message);instructionControls();};
   const identity=r=>r?.schema===instructionSchema&&r.candidateId===c.design.id&&r.placementHash===review.placementHash&&r.independentCADAccepted===false&&r.physicalFitCertified===false;
   worker.onmessage=({data})=>{
     if(instructionWorker!==worker||accessResult!==review||selectedPortfolio()?.design.id!==c.design.id)return;
     if(data.type==='progress'){instructionStatus.textContent=data.message;return;}
     const r=data.result;
     try{
       if(data.type==='ready'){
         if(!identity(r)||!Array.isArray(r.operations)||!r.operations.length||r.operations.length>review.placements.length*4||new Set(r.operations.map(o=>o.key)).size!==r.operations.length||r.operations.some(o=>!/^\d+(\.\d+){0,3}$/.test(o.key)||!['vehicle','subassembly'].includes(o.scope)||!Number.isInteger(o.addedCount)||o.addedCount<1||!Number.isInteger(o.seatedCount)||o.seatedCount<o.addedCount))throw Error('Operation manifest or placement identity changed.');
         instructionSession=r;instructionChoice.replaceChildren(...r.operations.map(o=>shapeOption(o.key,o.label+' · '+o.addedCount+' part'+(o.addedCount===1?'':'s'))));
         instructionChoice.value=r.operations[0].key;instructionPanel.classList.remove('hidden');instructionBusy=false;instructionControls();requestInstruction();return;
       }
       if(data.type!=='operation')return fail(data.message||'Unexpected illustration response.');
       if(data.key!==instructionPending)return;
       const row=instructionSession?.operations.find(o=>o.key===instructionPending),known=new Map(c.design.placements.map(p=>[p.id,p]));
       if(!row||!identity(r)||JSON.stringify(r.operation)!==JSON.stringify(row)||r.addedIds?.length!==row.addedCount||r.prefixIds?.length!==row.seatedCount||new Set(r.prefixIds).size!==r.prefixIds.length||new Set(r.addedIds).size!==r.addedIds.length||r.prefixIds.some(id=>!known.has(id))||r.addedIds.some(id=>!r.prefixIds.includes(id))||JSON.stringify(r.inventory)!==JSON.stringify(root.TechnicCadBridge.exportModel(r.addedIds.map(id=>known.get(id))).inventory)||r.views?.length!==3||r.views.some(v=>v.image?.width!==Nine.WIDTH*2||v.image?.height!==Nine.HEIGHT*2||v.image?.data?.length!==Nine.WIDTH*Nine.HEIGHT*16))throw Error('Provisional operation membership, inventory or illustration dimensions changed.');
       instructionDetail.replaceChildren(el('p',row.label+' · '+row.addedCount+' added · '+row.seatedCount+' seated in '+row.scope+'.','note'),el('p','Modelled insertion: '+r.insertionDirectionLabel+' · '+r.travelStuds+' studs travel'+(row.conditional?' · '+row.conditional:'' )+'. Not a physically tested path.','note'));
       if(r.temporarySupportMayBeRequired)instructionDetail.append(el('p','Temporary support may be required by the nominal model.','note'));
       if(r.incompleteShaftSeats?.length)instructionDetail.append(el('p',r.incompleteShaftSeats.length+' shaft seat(s) remain incomplete at this operation.','note'));
       instructionDetail.append(el('p','Added native inventory: '+r.inventory.map(p=>p.modelId+' × '+p.quantity).join(' · ')+'. Amber is a highlight, not available part colour.','note'));
       instructionGallery.replaceChildren(...r.views.map(v=>{const tile=el('div',null,'car-nine-view-tile'),canvas=el('canvas');canvas.setAttribute('aria-label',v.label);paintPixels(canvas,v.image);tile.append(el('strong',v.label),canvas);return tile;}));
       instructionStatus.textContent='Provisional operation '+(instructionSession.operations.findIndex(o=>o.key===row.key)+1)+' of '+instructionSession.operations.length+'. Fitted views of seated geometry, not physical assembly verification.';
       instructionBusy=false;instructionPending=null;instructionControls();
     }catch(e){fail(e.message);}
   };
   worker.onerror=e=>{if(instructionWorker===worker)fail(e.message||'Worker error.');};
   worker.onmessageerror=()=>{if(instructionWorker===worker)fail('Worker response could not be decoded.');};
   instructionBusy=true;instructionStatus.textContent='Preparing local illustrated sequence…';instructionControls();
   try{worker.postMessage({type:'prepare',input:{design:c.design,access:review,reference:portfolioResult.reference,visuals:c.visuals}});}catch(e){fail(e.message);}
 }

 function clearAccess(message="Review the selected candidate's exact mapped placements using bounded nominal translation and rigid-subassembly paths. Not a physical assembly test."){
   clearInstructions();accessWorker?.terminate();accessWorker=null;accessCandidate=null;accessResult=null;
   if(accessSummary)accessSummary.replaceChildren();if(accessStatus)accessStatus.textContent=message;
 }
 function accessControls(){
   if(!accessButton)return;
   accessButton.disabled=!!accessWorker||!selectedPortfolio()||blocked()||typeof root.Worker!=='function';
   accessCancel.disabled=!accessWorker;accessDownload.disabled=!accessResult||blocked();
   accessChapters.disabled=!accessResult?.chaptersLdr||blocked();instructionControls();
 }
 function startAccess(){
   const c=selectedPortfolio();if(!c||accessButton.disabled)return;
   clearAccess();accessCandidate=c.design.id;let worker;
   try{worker=new root.Worker('car-candidate-access-worker.js');accessWorker=worker;}
   catch(e){accessStatus.textContent='Local assembly review unavailable: '+e.message;accessControls();return;}
   const finish=()=>{worker.terminate();if(accessWorker===worker)accessWorker=null;accessControls();};
   const fail=message=>{accessResult=null;accessSummary.replaceChildren();accessStatus.textContent='Assembly review withheld: '+message;finish();};
   worker.onmessage=({data})=>{
     if(accessWorker!==worker||selectedPortfolio()?.design.id!==accessCandidate)return;
     if(data.type==='progress'){accessStatus.textContent=data.message;return;}
     if(data.type!=='result')return fail(data.message||'Unexpected review response.');
     const r=data.result,p=r?.report,complete=p?.status===accessComplete;
     try{
       if(r?.schema!=='technic-local-candidate-access-v1'||r.candidateId!==accessCandidate||r.independentCADAccepted!==false||r.physicalFitCertified!==false||p?.schema!=='technic-cad-rigid-sequence-v1'||p.physicalFitCertified!==false||!/^[a-f0-9]{64}$/.test(r.placementHash)||p.designHash!==r.placementHash||JSON.stringify(r.placements)!==JSON.stringify(c.design.placements)||p.partCount!==c.design.placements.length||!['static-or-native-rejected','nominal-rigid-sequence-incomplete',accessComplete].includes(p.status))throw Error('Review identity or status changed.');
       if(complete){
         if(!p.staticValid||!p.nativeMapped||p.stats?.residualParts!==0||!p.chapters?.length||!p.steps?.length||p.blockedCore?.length||r.chaptersLdr!==root.TechnicCadBridge.exportModel(c.design.placements,{steps:p.chapters}).ldr)throw Error('Provisional chapter identity or complete replay changed.');
       }else if(r.chaptersLdr!==null||p.chapters?.length||p.steps?.length)throw Error('Incomplete review exposed construction chapters.');
       if(p.status==='nominal-rigid-sequence-incomplete'){
         const ids=p.blockedCore.flatMap(g=>g.partIds);
         if(!p.staticValid||!p.nativeMapped||!ids.length||new Set(ids).size!==ids.length||p.stats?.residualParts!==ids.length||ids.some(id=>!c.design.placements.some(x=>x.id===id)))throw Error('Unresolved placement evidence changed.');
       }
       accessResult=r;accessSummary.replaceChildren();
       if(complete){
         accessStatus.textContent='Complete provisional nominal sequence found and replayed. Physical buildability remains unverified.';
         accessSummary.append(el('p',p.partCount+' mapped parts · '+p.steps.length+' ordered operations · '+p.chapters.length+' provisional CAD chapters.','note'));
       }else if(p.status==='nominal-rigid-sequence-incomplete'){
         accessStatus.textContent='Assembly sequence incomplete. Overall construction chapters are withheld.';
         accessSummary.append(el('p',p.stats.removedParts+' of '+p.partCount+' placements resolved · '+p.stats.residualParts+' unresolved · '+(p.subassemblyWitnesses?.length??0)+' separately witnessed subassemblies. This bounded result is not proof of physical impossibility.','note'));
         const ids=p.blockedCore.flatMap(g=>g.partIds);accessSummary.append(el('p','Unresolved placements: '+ids.slice(0,12).join(', ')+(ids.length>12?' … (full evidence in report).':'.'),'note'));
       }else accessStatus.textContent='Static or native mapping review rejected this candidate. No sequence is issued.';
       accessSummary.append(el('p','Inventory: '+(p.nativeInventory?.length??0)+' distinct native model/colour entries; colour availability unverified.','note'));
       finish();
     }catch(e){fail(e.message);}
   };
   worker.onerror=e=>{if(accessWorker===worker)fail(e.message||'Worker error.');};
   worker.onmessageerror=()=>{if(accessWorker===worker)fail('Worker response could not be decoded.');};
   accessStatus.textContent='Starting local assembly review…';accessControls();
   try{worker.postMessage({id:c.design.id,placements:c.design.placements});}catch(e){fail(e.message);}
 }
 function renderAccessCompetition(){
   if(!accessCompetition)return;
   accessCompetition.replaceChildren();
   const a=portfolioResult?.accessCompetition;
   if(!a)return;
   if(!a.candidates.length){accessCompetition.append(el('p','Automatic access comparison withheld: '+(a.reason??'insufficient evidence.'),'note'));return;}
   accessCompetition.append(el('p','Automatic bounded comparison: '+a.candidates.filter(r=>r.measured).length+' of '+a.candidates.length+' shortlisted designs reviewed. Source and nominal view losses are separately limited; redesigns must not introduce unresolved pieces or trap retained pieces.','note'));
   if(a.preferredAccessId){
     const winner=a.candidates.find(r=>r.id===a.preferredAccessId);
     accessCompetition.append(el('p','Local access preference: '+winner.id+' · '+winner.residualParts+' unresolved of '+winner.parts+' placements. This is not independent CAD acceptance or physical buildability.','note'));
   }else accessCompetition.append(el('p','No access preference issued: '+(a.reason??'insufficient evidence.'),'note'));
   for(const r of a.candidates){
     const text=r.measured?r.id+' · '+r.residualParts+' unresolved of '+r.parts+' · '+r.sourceScore.toFixed(2)+'% checked source comparison'+(r.visual.ok?'':' · outside visual loss limits')+(r.parentGate.ok?'':' · '+r.parentGate.reason):r.id+' · review unavailable: '+r.reason;
     accessCompetition.append(el('p',text,'note'));
   }
 }
 function renderPortfolioGallery(){
   if(!portfolioVisuals||!portfolioVisualBasis||!portfolioGallery)return;
   const c=selectedPortfolio();
   if(!c?.visuals||!root.TechnicFixedViewVisuals){portfolioVisuals.classList.add('hidden');portfolioGallery.replaceChildren();return;}
   const old=portfolioVisualBasis.value,available=c.visuals.source?['source','nominal']:['nominal'];
   portfolioVisualBasis.replaceChildren(...available.map(id=>shapeOption(id,id==='source'?'Checked LDraw source triangles':'Conservative nominal envelopes')));
   portfolioVisualBasis.value=available.includes(old)?old:available[0];
   portfolioVisuals.classList.remove('hidden');
   try{
     const basis=portfolioVisualBasis.value,views=root.TechnicFixedViewVisuals.gallery(portfolioResult.reference,c.visuals,basis),review=basis==='source'?c.sourceScore:c.score;
     portfolioGallery.replaceChildren(...views.map(v=>{
       const tile=el('div',null,'car-nine-view-tile'),measured=review?.views.find(x=>x.id===v.id);
       tile.append(el('strong',v.label),el('p',v.metrics?'Raw silhouette overlap '+v.metrics.iouPercent.toFixed(2)+'% · coverage '+(v.metrics.coveragePercent??0).toFixed(2)+'%':v.reason,'note'));
       const images=el('div',null,'car-nine-view-pair');
       for(const [label,pic] of [['Candidate silhouette',v.model],['Raw error overlay',v.overlay]]){
         const cell=el('div');cell.append(el('small',label));
         if(pic){const canvas=el('canvas');canvas.setAttribute('aria-label',v.label+' '+label);paintPixels(canvas,pic);cell.append(canvas);}
         else cell.append(el('p','Unavailable','note'));
         images.append(cell);
       }
       tile.append(images);
       if(measured?.iouPercent!=null)tile.append(el('small','Reviewed score '+measured.iouPercent.toFixed(2)+'% · view weight '+measured.weight+(v.sourceBasis?' · reference: '+v.sourceBasis:'')));
       return tile;
     }));
   }catch(e){portfolioGallery.replaceChildren(el('p','Comparison evidence unavailable: '+e.message,'note'));}
 }
 const selectedPortfolio=()=>portfolioResult?.candidates.find(c=>c.design.id===portfolioChoice.value),previewedPortfolio=()=>portfolioResult?.candidates.find(c=>'portfolio:'+c.design.id===shapeSelect.value);
 function portfolioControls(){
   if(!portfolioStart)return;
   portfolioStart.disabled=!portfolioJob||!concept||!!portfolioWorker||blocked()||typeof root.Worker!=='function'||!root.TechnicBrowserPortfolio;
   portfolioCancel.disabled=!portfolioWorker;if(hullExport)hullExport.disabled=!portfolioResult?.hullRefinement||blocked();if(featureExport)featureExport.disabled=!portfolioResult?.featureDemand?.regions?.length||blocked();
   const available=!!selectedPortfolio()&&!blocked();
   portfolioPreview.disabled=!available||!renderer;portfolioLdr.disabled=portfolioHandoff.disabled=!available;surfaceControls();accessControls();
 }
 function resetPortfolio(){
   if(accessCompetition)accessCompetition.replaceChildren();clearAccess();clearSurface();portfolioWorker?.terminate();portfolioWorker=null;portfolioJob=null;portfolioResult=null;portfolioUserSelected=false;
   if(!portfolioStart)return;
   portfolioChoice.replaceChildren();portfolioReview.replaceChildren();if(hullStudy)hullStudy.replaceChildren();if(featureStudy)featureStudy.replaceChildren();portfolioResults.classList.add('hidden');if(portfolioGallery)portfolioGallery.replaceChildren();if(portfolioVisuals)portfolioVisuals.classList.add('hidden');if(portfolioVisualBasis)portfolioVisualBasis.value='';
   portfolioStatus.textContent='Generate a scale model with reviewed side, end and overhead views first.';portfolioControls();
 }
 function portfolioReviewSelection(){
   const c=selectedPortfolio();if(surfaceCandidate!==c?.design.id)clearSurface();if(accessCandidate!==c?.design.id)clearAccess();portfolioReview.replaceChildren();
   if(c){
     const score=c.score;
     portfolioReview.append(el('p',c.design.placements.length+' mapped parts · '+c.family.mechanical.bearingContacts+' nominal bearing contacts · '+c.design.moduleCount+' body modules.','note'),
       el('p',score.valid?'Weighted nominal silhouette overlap: '+score.weightedIoUPercent.toFixed(2)+'% across '+score.scoredViews+' scored views. This is not photographic likeness.':'Reference evidence or framing is insufficient for a ranked comparison. Diagnostic view scores only.','note'));
     if(c.design.motionEvidence){const m=c.design.motionEvidence;portfolioReview.append(el('p',(m.steeringArchitecture==='dual-kingpin'?'Dual kingpin bearing steering. ':'Compact single kingpin bearing steering. ')+m.addedModules+' new mapped body modules around '+m.protectedMovingParts+' moving parts; continuous nominal steering '+m.before.front.minDegrees+'° to '+m.before.front.maxDegrees+'°, independent rear articulation retained. '+m.sweptCells+' conservative swept cell reservations. Unsprung only: no fitted springs, drive or measured physical clearance. Visual score is neutral pose only.','note'));if(m.frameReplan)portfolioReview.append(el('p','Separate original package rebuilt from '+m.frameReplan.originalConfig.width+'L to '+m.frameReplan.actualConfig.width+'L frame; exact neutral wheel targets and original reserved bays retained. Earlier stationary design preserved.','note'));}
     if(c.sourceScore)portfolioReview.append(el('p',c.sourceScore.valid?'Checked LDraw source triangle overlap: '+c.sourceScore.weightedIoUPercent.toFixed(2)+'%. Independent LeoCAD review is still required.':'Checked source geometry available, but the reference comparison is not rankable.','note'));
     if(c.comparison?.status==='local-source-improvement'){
       const gain=c.comparison;
       portfolioReview.append(el('p','Redesigned from '+gain.parentId+': +'+gain.sourceGain.toFixed(2)+' percentage points checked source, +'+gain.nominalGain.toFixed(2)+' nominal; focused region gains +'+gain.sourceFeatureGain.toFixed(2)+' and +'+gain.nominalFeatureGain.toFixed(2)+'. Required chassis, connections and target hull retained. Independent CAD not yet reviewed.','note'));
     }
     if(c.comparison?.status==='local-feature-surface-improvement'){const g=c.comparison.featureGate;portfolioReview.append(el('p','Two distinct newly mounted real modules improve separate estimated cue surfaces. '+g.gains.filter(r=>r.newWitnessPixels>0).map(r=>r.id+' +'+r.gain.toFixed(1)+' percentage points').join(' · ')+'. Original outline, wheel and assembly-access gates preserved. No actual glass, lamp or material certification.','note'));}
     if(c.comparison?.status==='local-refined-hull-alternative'){const g=c.comparison;portfolioReview.append(el('p','Separate original assembly on a restricted estimated field; +'+g.sourceGain.toFixed(2)+' percentage points checked source and +'+g.nominalGain.toFixed(2)+' nominal against '+g.comparedToId+'. Mechanical package and fixed-view gates preserved; unresolved access '+g.accessGate.beforeResidualParts+' → '+g.accessGate.afterResidualParts+'. Independent CAD and physical fit remain unverified.','note'));}
     if(c.comparison?.revisionKind==='portfolio-continuity')portfolioReview.append(el('p','Two newly mounted exterior modules span the measured join; both longitudinal halves and adjacency improved in source and nominal projections. Wheel-adjacent and assembly-access gates retained. This is a silhouette continuity proxy, not reconstructed glazing or a physically proven surface.','note'));
     if(c.comparison?.status==='local-access-improvement'){
       const g=c.comparison.accessGate;
       portfolioReview.append(el('p','Dependency-closed redesign from '+c.comparison.parentId+': '+g.beforeResidualParts+' → '+g.afterResidualParts+' unresolved nominal placements; '+g.releasedRetainedIds.length+' retained placement(s) released; no new trapped placements. Fixed-view global, orthogonal, per-view, feature, arch, continuity and hull loss limits applied. Independent LeoCAD and physical assembly remain unverified.','note'));
     }
     if(c.comparison?.revisionKind==='portfolio-shaped-skin')portfolioReview.append(el('p','Real newly mounted shaped panels; measured wheel-adjacent sectors preserved and no new unresolved or newly trapped retained placements relative to the exact parent. Actual wheel travel and physical fit are unverified.','note'));
     const feature=c.featureStudy??portfolioResult.featureDemand?.candidates?.find(r=>r.candidateId===c.design.id);
     if(feature?.regions){const detail=el('details');detail.append(el('summary','Estimated window, lamp and grille surface demand'));for(const r of feature.regions)detail.append(el('p',r.id+' · '+r.supportedPercent.toFixed(1)+'% of estimated surface pixels backed by nearby visible body parts · '+r.demandSampleCount+' unresolved estimated surface locations.','note'));detail.append(el('p',feature.hints.length+' placement(s) independently visible in one cue role; '+feature.conflicts.length+' role conflicts withheld. No colour availability or actual glass is established.','note'));portfolioReview.append(detail);}else if(feature?.reason)portfolioReview.append(el('p','Feature surface review withheld: '+feature.reason,'note'));
     for(const v of score.views){const source=c.sourceScore?.views.find(x=>x.id===v.id);portfolioReview.append(el('p',v.id+': '+(v.iouPercent===null?'unavailable':v.iouPercent.toFixed(2)+'% nominal')+(source?' · '+(source.iouPercent===null?'source unavailable':source.iouPercent.toFixed(2)+'% checked source'):'')+(v.weight===0?' (unweighted)':''),'note'));}
   }
   renderPortfolioGallery();renderAccessCompetition();portfolioControls();
 }
 if(portfolioStart){
   if(hullExport)hullExport.onclick=()=>{if(hullExport.disabled)return;const r=portfolioResult.hullRefinement;root.download('private-estimated-envelope-study.json',JSON.stringify(r,null,2),'application/json');};
   if(featureExport)featureExport.onclick=()=>{if(featureExport.disabled)return;root.download('private-estimated-feature-demand.json',JSON.stringify(portfolioResult.featureDemand,null,2),'application/json');};
   if(portfolioVisualBasis)portfolioVisualBasis.onchange=renderPortfolioGallery;if(surfaceButton)surfaceButton.onclick=startSurface;
   if(accessButton){
     accessButton.onclick=startAccess;
     accessCancel.onclick=()=>{if(!accessWorker)return;clearAccess('Assembly review cancelled. Candidate retained.');accessControls();};
     accessDownload.onclick=()=>{if(accessDownload.disabled||!accessResult)return;const {chaptersLdr,...report}=accessResult;root.download('private-access-'+report.candidateId+'.json',JSON.stringify(report,null,2),'application/json');};
     accessChapters.onclick=()=>{if(accessChapters.disabled||!accessResult?.chaptersLdr)return;root.download('provisional-chapters-'+accessResult.candidateId+'.ldr',accessResult.chaptersLdr,'text/plain');};
   }
   if(instructionStart){
     instructionStart.onclick=startInstructions;instructionClose.onclick=()=>{clearInstructions('Illustrations closed. Candidate and access review retained.');instructionControls();};
     instructionChoice.onchange=requestInstruction;instructionPrev.onclick=()=>{if(instructionPrev.disabled)return;const rows=instructionSession.operations,i=rows.findIndex(r=>r.key===instructionChoice.value);instructionChoice.value=rows[i-1].key;requestInstruction();};
     instructionNext.onclick=()=>{if(instructionNext.disabled)return;const rows=instructionSession.operations,i=rows.findIndex(r=>r.key===instructionChoice.value);instructionChoice.value=rows[i+1].key;requestInstruction();};
   }
   portfolioChoice.onchange=()=>{portfolioUserSelected=true;portfolioReviewSelection();};
   portfolioStart.onclick=()=>{
     if(portfolioStart.disabled)return;portfolioUserSelected=false;
     if(portfolioResult){if(accessCompetition)accessCompetition.replaceChildren();clearAccess();clearSurface();portfolioResult=null;portfolioChoice.replaceChildren();portfolioReview.replaceChildren();if(hullStudy)hullStudy.replaceChildren();portfolioResults.classList.add('hidden');showShapeChoice();shapeSelect.onchange();}
     let worker;
     try{worker=new root.Worker('car-browser-portfolio-worker.js');portfolioWorker=worker;}
     catch(e){portfolioStatus.textContent='Local search could not start: '+e.message;portfolioControls();return;}
     const finish=()=>{worker.terminate();if(portfolioWorker===worker)portfolioWorker=null;portfolioControls();};
     worker.onmessage=({data})=>{
       if(portfolioWorker!==worker)return;
       if(data.type==='progress'){portfolioStatus.textContent=data.message;return;}
       if(['baseline','mixed-result','shaped-result','continuity-result','repair-result','feature-result','visual-result','access-result','result'].includes(data.type)){
         const previousIds=new Set(portfolioResult?.candidates.map(c=>c.design.id)||[]),oldChoice=portfolioChoice.value;
         portfolioResult=data.result;const rows=portfolioResult.candidates;portfolioChoice.replaceChildren();
         portfolioStatus.textContent=rows.length?rows.length+' nominal candidates from '+new Set(rows.map(c=>c.family.id)).size+' complete package families. '+(portfolioResult.preferredSourceId?'Ranked by fixed-view checked LDraw source triangle overlap; independent LeoCAD review still required.':portfolioResult.preferredNominalId?'Nominal-only ranking; full checked source comparison unavailable or insufficient.':'No trusted visual ranking; select a study to inspect.'):'No complete mapped package passed the nominal gates. Review the reference geometry; existing model retained.';
         const hull=portfolioResult.hullRefinement;
         if(hullStudy){hullStudy.textContent=hull?.status==='refined-estimate'?'Alternative multiview envelope: '+hull.preferred.removedSamples+' samples removed ('+hull.preferred.removedPercent.toFixed(2)+'%); fixed weighted outline +'+hull.preferred.weightedGain.toFixed(2)+' percentage points, oblique +'+hull.preferred.obliqueGain.toFixed(2)+'. Estimated field only; original design candidates retained.':hull?'Multiview envelope: '+(hull.reason??'No qualifying refinement.')+' Original target retained.':'';}
         const feature=portfolioResult.featureDemand;if(featureStudy)featureStudy.textContent=feature?.regions?.length?feature.regions.length+' reviewed colour/contrast cue regions projected onto the estimated 3D field. Actual visible-body evidence for '+feature.candidates.filter(c=>c.regions).length+' finalist(s); estimated surface demand, not semantic recognition or physical validation.':feature?'Feature demand: '+(feature.reason??'No qualified cue.'):'';
         const optimisation=portfolioResult.optimisation;
         if(rows.length&&optimisation)portfolioStatus.textContent+=' '+(optimisation.accepted?optimisation.accepted+' local body redesign'+(optimisation.accepted===1?'':'s')+' cleared both geometry comparison gates.':optimisation.status==='completed'?'No body redesign cleared every checked-source and nominal gate; original checkpoints retained.':'Body redesign withheld: '+(optimisation.reason??'insufficient reviewed evidence.'));
         const shaped=portfolioResult.shapedSkin;
         if(rows.length&&shaped)portfolioStatus.textContent+=' '+(shaped.accepted.length?shaped.accepted.length+' curved/angled skin redesigns cleared local visual, wheel-adjacent and assembly-access gates.':'Curved/angled skin: '+(shaped.reason??'no qualifying finalist.'));
         const continuity=portfolioResult.continuitySkin;if(continuity)portfolioStatus.textContent+=' '+(continuity.accepted.length?continuity.accepted.length+' coordinated longitudinal transition redesigns cleared local gates.':'Exterior joins: '+(continuity.reason??'no qualifying finalist.'));
         const repaired=portfolioResult.accessRepair;if(repaired)portfolioStatus.textContent+=' '+(repaired.accepted.length?repaired.accepted.length+' dependency-closed assembly-access repairs cleared strict local gates.':'Assembly repair: '+(repaired.reason??'no qualifying finalist.'));
         const featureRepair=portfolioResult.featureRepair;if(featureRepair)portfolioStatus.textContent+=' '+(featureRepair.accepted.length?'Joint real-part feature surface redesign accepted.':'Feature surface search: '+(featureRepair.reason??'no qualifying finalist.'));
         const motion=portfolioResult.motionCompetition;if(motion)portfolioStatus.textContent+=' '+(motion.accepted.length?motion.accepted.length+' original motion-protected unsprung body alternatives available.':'Moving body competition: '+(motion.reason??'no qualifying candidate.'));
         const refined=portfolioResult.refinedLane;if(refined)portfolioStatus.textContent+=' '+(refined.accepted.length?'Refined envelope: '+refined.accepted.length+' separately generated design cleared all local competition gates.':'Refined envelope competition: '+(refined.reason??'no qualifying finalist.'));
         for(const c of rows){
           const label=c.label+' · '+c.design.placements.length+' parts'+(c.design.id===portfolioResult.accessCompetition?.preferredAccessId?' · local access preference':'')+(c.design.id===portfolioResult.preferredSourceId?' · highest checked source overlap':!portfolioResult.preferredSourceId&&c.design.id===portfolioResult.preferredNominalId?' · highest nominal overlap':'');
           portfolioChoice.append(shapeOption(c.design.id,label));if(!previousIds.has(c.design.id))shapeSelect.append(shapeOption('portfolio:'+c.design.id,'Portfolio · '+c.label+' · '+c.design.placements.length+' parts'));
         }
         if(rows.length){portfolioChoice.value=portfolioUserSelected&&rows.some(c=>c.design.id===oldChoice)?oldChoice:portfolioResult.accessCompetition?.preferredAccessId??portfolioResult.preferredSourceId??portfolioResult.preferredNominalId??rows[0].design.id;portfolioResults.classList.remove('hidden');portfolioReviewSelection();}
         else for(const d of portfolioResult.diagnostics)portfolioStatus.textContent+=' '+(d.packageId??d.candidateId??'Package')+': '+(d.reason??d.originalReason??'no accepted family');
         if(data.type==='baseline'){portfolioStatus.textContent+=' Initial checkpoints ready; body redesign continues if sufficient source evidence exists.';portfolioControls();return;}
         if(data.type==='mixed-result'){portfolioStatus.textContent+=' Mixed body designs ready; advanced curved and angled skin search continues.';portfolioControls();return;}
         if(data.type==='continuity-result'){portfolioStatus.textContent+=' Coordinated exterior candidates ready; dependency-closed assembly repair continues.';portfolioControls();return;}
         if(data.type==='shaped-result'){portfolioStatus.textContent+=' Shaped body candidates ready; longitudinal transition search continues.';portfolioControls();return;}
         if(data.type==='repair-result'){portfolioStatus.textContent+=' Assembly repair candidates ready; coordinated feature surface search continues.';portfolioControls();return;}
         if(data.type==='feature-result'){portfolioStatus.textContent+=' Feature surface candidates ready; refined envelope competition continues.';portfolioControls();return;}
         if(data.type==='visual-result'){portfolioStatus.textContent+=' Measured visual candidates ready; bounded assembly access comparison continues.';portfolioControls();return;}
         if(data.type==='access-result'){portfolioStatus.textContent+=' Assembly-access comparison ready; estimating surface demand for reviewed exterior cues.';portfolioControls();return;}
         if(portfolioResult.accessCompetition?.preferredAccessId)portfolioStatus.textContent+=' Separate local access preference available.';
       }else portfolioStatus.textContent='Local search failed: '+(data.message||'Unexpected worker response')+(portfolioResult?.candidates.length?'. Measured initial candidates retained.':'. Existing model retained.');
       finish();
     };
     worker.onerror=e=>{if(portfolioWorker!==worker)return;portfolioStatus.textContent='Local search failed: '+(e.message||'worker error')+(portfolioResult?.candidates.length?'. Measured initial candidates retained.':'. Existing model retained.');finish();};
     worker.onmessageerror=()=>{if(portfolioWorker!==worker)return;portfolioStatus.textContent='Local worker response could not be decoded. Existing model retained.';finish();};
     portfolioStatus.textContent='Starting local package search…';portfolioControls();
     try{worker.postMessage(portfolioJob);}catch(e){portfolioStatus.textContent='Local search could not receive the reviewed inputs: '+e.message;finish();}
   };
   portfolioCancel.onclick=()=>{if(!portfolioWorker)return;portfolioWorker.terminate();portfolioWorker=null;portfolioStatus.textContent=portfolioResult?.candidates.length?'Optimisation cancelled. Measured initial candidates retained.':'Search cancelled. Existing design retained.';portfolioControls();};
   portfolioPreview.onclick=()=>{const c=selectedPortfolio();if(!c||portfolioPreview.disabled)return;portfolioUserSelected=true;shapeSelect.value='portfolio:'+c.design.id;shapeSelect.onchange();};
   portfolioLdr.onclick=()=>{const c=selectedPortfolio();if(!c||portfolioLdr.disabled)return;portfolioUserSelected=true;try{const B=root.TechnicCadBridge;if(!B.verifyRoundTrip(c.design.placements).unchanged)throw Error('CAD placement round trip changed.');root.download('technic-portfolio-'+c.design.id+'.ldr',B.exportModel(c.design.placements).ldr,'text/plain');}catch(e){portfolioStatus.textContent=e.message;}};
   portfolioHandoff.onclick=()=>{const c=selectedPortfolio();if(!c||portfolioHandoff.disabled)return;portfolioUserSelected=true;try{root.download('private-cad-request-'+c.design.id+'.json',JSON.stringify(root.TechnicBrowserPortfolio.handoff(portfolioResult,c.design.id),null,2),'application/json');}catch(e){portfolioStatus.textContent=e.message;}};
 }

 const large=()=>!!Scale&&scaleMode.value!==''&&scaleMode.value!=='compact',scaleConcept=()=>concept?.schema==='technic-car-scale-layout-v1';
 const mounted=()=>concept?.mount?.status==='nominal-mounted',currentGuides=c=>[...(Mount?.guides(c)||Scale.guides(c)),...(c.cabinBodywork?.plan?.regions?.length?(Cabin?.guides(c)||[]):(Upper?.guides(c)||[])),...(hullToggle.checked&&vehicleTarget?[Target.guides(vehicleTarget,c.mount?.groundPlaneStuds??0)]:[])];
 const optionalNumber=n=>n.value===''?null:Number(n.value);
 function layoutControls(){const active=large();q('car-scale-settings').classList.toggle('hidden',!active);bodyWidth.disabled=bodyStyle.disabled=active;scaleBodyStyle.disabled=!active||mountStyle.value==='layout';actualLength.required=active&&scaleMode.value.startsWith('1:');q('car-preview-title').textContent=active?'4. Scale model & bodywork':'4. Brick-built concept';q('car-photo-open').textContent=active?'Open model in 3D builder':'Open in 3D builder';q('car-photo-generate').textContent=active?'Generate scale model':'Generate brick concept';}
 const reverse=q('car-top-reverse'),bodyStyle=q('car-bodywork-style'),frontEnd=q('car-front-end'),refs=Object.fromEntries(['front','top'].map(k=>[k,{key:k,revision:0,state:'empty',pixels:null,profile:null,file:q('car-'+k+'-file'),canvas:q('car-'+k+'-source'),message:q('car-'+k+'-status'),clear:q('car-'+k+'-clear')}]));
 const blocked=()=>Object.values(refs).some(r=>r.state==='loading'||r.state==='invalid');
 const say=(s,error=false)=>{status.textContent=s;status.classList.toggle('error',error);};
 const rgbHex=c=>'#'+c.map(x=>x.toString(16).padStart(2,'0')).join(''),rgbArray=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16));
 const W=()=>({leftX:left.value===''?NaN:Number(left.value),rightX:right.value===''?NaN:Number(right.value),diameter:diameter.value===''?NaN:Number(diameter.value),method:manual?'user-corrected wheel landmarks':profile?.wheels?.method||'bottom-contour estimate'});
 function controls(){layoutControls();generate.disabled=!profile||blocked();open.disabled=save.disabled=!concept||blocked();cadSave.disabled=!root.TechnicCadBridge||!concept||blocked()||(cadSelection!==null&&!cadSelection?.length);q('car-mark-wheels').disabled=!profile;q('car-photo-reanalyse').disabled=!pixels;for(const r of Object.values(refs)){r.file.disabled=!profile;r.clear.disabled=r.state==='empty';}reverse.disabled=refs.top.state!=='ready';portfolioControls();}
 function discard(){resetPortfolio();cadSelection=null;concept=null;vehicleTarget=null;sourcePlan=null;targetError=null;shapeStudy=null;shapeError=null;packageStudy=null;packageError=null;partStudy=null;partError=null;wholeBodyStudy=null;wholeBodyError=null;optimisationStudy=null;mechanicalStudy=null;mechanicalError=null;steeringStudy=null;steeringError=null;reinforcedStudy=null;reinforcedError=null;suspensionStudy=null;suspensionError=null;combinedStudy=null;combinedError=null;shockStudy=null;shockError=null;sprungStudy=null;sprungError=null;sprungSteeringStudy=null;sprungSteeringError=null;sprungBodyStudy=null;sprungBodyError=null;sourceDriveStudy=null;sourceDriveError=null;sourceGearStudy=null;sourceGearError=null;sourceRearStudy=null;sourceRearError=null;drivelineStudy=null;drivelineError=null;gearStudy=null;gearError=null;rearDriveStudy=null;rearDriveError=null;steeringControls=[];frameSave.classList.add('hidden');frameSave.disabled=true;shapeSelect.value='parts';shapeSelect.replaceChildren(shapeOption('parts','LEGO parts'));q('car-shape-key').classList.add('hidden');hullToggle.disabled=guideToggle.disabled=false;hullToggle.checked=false;q('car-hull-key').classList.add('hidden');metrics.replaceChildren();report.replaceChildren();renderer?.setScene([],null,()=>[.5,.5,.5]);q('car-model-empty').classList.remove('hidden');q('car-guide-key').classList.add('hidden');for(const r of Object.values(refs))paintRef(r);controls();}
 async function localPixels(f){
   if(!/^image\/(jpeg|png|webp|avif|gif|bmp)$/i.test(f.type)||f.size>15*1024*1024)throw Error('Choose a JPEG, PNG, WebP or other supported raster image up to 15 MB.');
   const url=URL.createObjectURL(f);
   try{
     const img=new Image();await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=()=>reject(Error('This image could not be decoded.'));img.src=url;});
     const iw=img.naturalWidth,ih=img.naturalHeight;
     if(!iw||!ih||iw*ih>40e6)throw Error('Use an image with at most 40 million pixels.');
     const scale=Math.min(1,800/Math.max(iw,ih)),canvas=document.createElement('canvas');canvas.width=Math.round(iw*scale);canvas.height=Math.round(ih*scale);
     const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0,canvas.width,canvas.height);return ctx.getImageData(0,0,canvas.width,canvas.height);
   }finally{URL.revokeObjectURL(url);}
 }
 function refMessage(r,text,error=false){r.message.textContent=text;r.message.classList.toggle('error',error);}
 function clearRef(r,resetInput=true){
   r.revision++;r.state='empty';r.profile=r.pixels=null;r.basis=null;if(resetInput)r.file.value='';r.canvas.classList.add('hidden');refMessage(r,'No '+(r.key==='top'?'overhead':'front or rear')+' view loaded.');if(r.key==='top')reverse.checked=false;
 }
 // Sheet.crop returns a portable {width,height,data} raster, not a browser
 // ImageData object. Canvas requires native ImageData for both photo and sheet
 // references. Copy into the context's own ImageData without changing pixels.
 function paintPixels(canvas,raster){
   canvas.width=raster.width;canvas.height=raster.height;
   const ctx=canvas.getContext('2d'),native=ctx.createImageData(raster.width,raster.height);
   native.data.set(raster.data);ctx.putImageData(native,0,0);return ctx;
 }
 function paintFeatures(ctx,b,view){
   for(const f of concept?.featureCues?.features||[]){if(f.view!==view)continue;const box=f.box;ctx.strokeStyle=f.role==='headlight'?'#fff09a':f.role==='rear-lamp'?'#ff6363':f.role==='grille'?'#e9c46a':'#7ee6ff';ctx.lineWidth=2;ctx.strokeRect(b.left+box.left*b.width,b.top+box.top*b.height,box.width*b.width,box.height*b.height);}
 }
 function paintRef(r){
   if(!r.pixels)return;const c=r.canvas,ctx=paintPixels(c,r.pixels);c.classList.remove('hidden');
   if(!r.profile)return;
   const p=r.profile,b=p.bounds;ctx.strokeStyle='#16b6b1';ctx.lineWidth=Math.max(1.5,r.pixels.width/400);ctx.strokeRect(b.left,b.top,b.width,b.height);
   for(const k of ['min','max']){
     ctx.beginPath();
     p.columns.forEach((v,i)=>{const x=b.left+i,y=b.top+v[k];if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);});ctx.stroke();
   }
   if(r.key==='front'&&featureEnds&&r.basis!=='uploaded-photo'&&r.pixels===featureEnds.primaryPixels)paintFeatures(ctx,b,featureEnds.primaryView);
   if(r.key==='top'&&concept?.scaleBodywork?.status==='nominal-side-structure'){
     const values=concept.scaleBodywork.profileSamples.slice();if(reverse.checked)values.reverse();
     const k=b.width/concept.dimensions.lengthStuds,mid=b.top+(b.height-1)/2;ctx.strokeStyle='#59a9ff';
     for(const sign of [-1,1])for(let i=1;i<values.length;i++)if(values[i-1].skinWidth!==null&&values[i].skinWidth!==null){ctx.beginPath();ctx.moveTo(b.left+(i-1)*k,mid+sign*values[i-1].skinWidth*k/2);ctx.lineTo(b.left+i*k,mid+sign*values[i].skinWidth*k/2);ctx.stroke();}
   }else if(r.key==='top'&&concept&&!scaleConcept()){
     const values=concept.profile.brickPlanWidthsStuds.slice();if(reverse.checked)values.reverse();
     const s=b.width/concept.dimensions.lengthStuds,mid=b.top+(b.height-1)/2;
     ctx.strokeStyle='#ec59db';
     for(const side of [-1,1]){ctx.beginPath();values.forEach((v,i)=>{const x=b.left+2*i*s,y=mid+side*v*s/2;if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);ctx.lineTo(x+2*s,y);});ctx.stroke();}
   }
   if(r.key==='top'&&concept?.upperBodywork?.status==='nominal-upper-contours'){
     const values=concept.upperBodywork.profileSamples.slice();if(reverse.checked)values.reverse();
     const k=b.width/concept.dimensions.lengthStuds,mid=b.top+(b.height-1)/2;ctx.strokeStyle='#c5a4ff';
     for(const sign of [-1,1])for(let i=1;i<values.length;i++)if(values[i-1].modelWidth!==null&&values[i].modelWidth!==null){ctx.beginPath();ctx.moveTo(b.left+(i-1)*k,mid+sign*values[i-1].modelWidth*k/2);ctx.lineTo(b.left+i*k,mid+sign*values[i].modelWidth*k/2);ctx.stroke();}
   }
 }
 function analyseRef(r){
   if(!r.pixels)return;
   try{r.profile=r.basis&&r.basis!=='uploaded-photo'&&root.TechnicCarReferenceSheet?root.TechnicCarReferenceSheet.analyse(r.pixels,r.key,Core,Number(tolerance.value)).profile:Core.analyse(r.pixels,{view:r.key,tolerance:Number(tolerance.value)});r.state='ready';refMessage(r,r.key==='top'?'Overhead outline extracted. Teal = source; pink = compact width, blue = larger side structure, purple = upper modules where generated.':'Front outline extracted; width estimated relative to total height.');}
   catch(e){r.state='invalid';r.profile=null;refMessage(r,e.message+' Remove or replace this reference.',true);}
   paintRef(r);
 }
 for(const r of Object.values(refs)){
   r.file.onchange=async()=>{
     const f=r.file.files?.[0];clearRef(r,false);discard();
     if(!f){build();return;}
     const ticket=++r.revision;r.state='loading';refMessage(r,'Reading locally…');controls();
     try{const imagePixels=await localPixels(f);if(ticket!==r.revision)return;r.pixels=imagePixels;r.basis='uploaded-photo';analyseRef(r);}
     catch(e){if(ticket!==r.revision)return;r.state='invalid';refMessage(r,e.message+' Remove or replace this reference.',true);}
     if(ticket===r.revision)build();
   };
   r.clear.onclick=()=>{clearRef(r);discard();build();};
 }
 reverse.onchange=()=>build();
 function paint(){
   if(!pixels)return;const ctx=paintPixels(image,pixels);
   if(!profile)return;const b=profile.bounds,sw=Math.max(1.5,pixels.width/400);
   ctx.lineWidth=sw;ctx.strokeStyle='#16b6b1';ctx.strokeRect(b.left,b.top,b.width,b.height);
   for(const edge of [profile.top,profile.bottom]){ctx.beginPath();for(let x=0;x<b.width;x++){const y=edge[x];if(x)ctx.lineTo(b.left+x,y);else ctx.moveTo(b.left+x,y);}ctx.stroke();}
   const w=W();ctx.strokeStyle='#ffb029';ctx.fillStyle='#ffb029';
   if(Number.isFinite(w.diameter)&&w.diameter>0)for(const x of [w.leftX,w.rightX])if(Number.isFinite(x)){const y=b.bottom-w.diameter/2;ctx.beginPath();ctx.arc(x,y,w.diameter/2,0,Math.PI*2);ctx.stroke();ctx.beginPath();ctx.arc(x,y,2.5*sw,0,Math.PI*2);ctx.fill();}
   if(mark){ctx.beginPath();ctx.arc(mark.x,mark.y,3*sw,0,Math.PI*2);ctx.fill();}
   if(mounted()){
     // Compare actual fixed axle grid and tyre diameter to source landmarks.
     const k=b.width/concept.dimensions.lengthStuds,r=concept.wheelProposal.radiusStuds*k;
     ctx.strokeStyle='#ec59db';for(const x of concept.dimensions.axlesStuds){ctx.beginPath();ctx.arc(b.left+x*k,b.bottom-r,r,0,Math.PI*2);ctx.stroke();}
   }
   const finalOutline=concept?.finalShapeReview?.side?.outline;
   if(finalOutline?.length){const k=b.width/concept.dimensions.lengthStuds;ctx.strokeStyle='#59a9ff';ctx.lineWidth=2.5;for(const edge of ['top','bottom']){let previous=null;ctx.beginPath();for(const s of finalOutline){if(s[edge]===null){previous=null;continue;}const x=b.left+s.x*k,y=b.bottom-s[edge]*k;if(previous)ctx.lineTo(x,y);else ctx.moveTo(x,y);previous=s;}ctx.stroke();}}
   else if(concept?.scaleBodywork?.status==='nominal-side-structure'){
     const s=concept.scaleBodywork.profileSamples,k=b.width/concept.dimensions.lengthStuds;ctx.strokeStyle='#59a9ff';
     for(const key of ['skinTop','skinBottom'])for(let i=1;i<s.length;i++)if(s[i-1][key]!==null&&s[i][key]!==null){ctx.beginPath();ctx.moveTo(b.left+s[i-1].x*k,b.bottom-s[i-1][key]*k);ctx.lineTo(b.left+s[i].x*k,b.bottom-s[i][key]*k);ctx.stroke();}
   }
   if(!finalOutline?.length&&concept?.upperBodywork?.status==='nominal-upper-contours'){
     const s=concept.upperBodywork.profileSamples,k=b.width/concept.dimensions.lengthStuds;ctx.strokeStyle='#c5a4ff';
     for(let i=1;i<s.length;i++)if(s[i-1].modelTop!==null&&s[i].modelTop!==null){ctx.beginPath();ctx.moveTo(b.left+s[i-1].x*k,b.bottom-s[i-1].modelTop*k);ctx.lineTo(b.left+s[i].x*k,b.bottom-s[i].modelTop*k);ctx.stroke();}
   }
   if(concept?.cabinBodywork?.plan?.regions?.length){const k=b.width/concept.dimensions.lengthStuds,g=concept.mount.groundPlaneStuds;ctx.strokeStyle='#7ee6ff';ctx.lineWidth=2;for(const r of concept.cabinBodywork.plan.regions){ctx.beginPath();ctx.moveTo(b.left+r.foot[0]*k,b.bottom-(r.foot[1]-g)*k);ctx.lineTo(b.left+r.crest[0]*k,b.bottom-(r.crest[1]-g)*k);ctx.stroke();}}
   paintFeatures(ctx,b,'side');
   if(concept&&!scaleConcept()){
     // Source-space overlay of the quantised top course, not a whole-object similarity score.
     const t=concept.profile.brickTopStuds,k=b.width/concept.dimensions.lengthStuds;ctx.strokeStyle='#ec59db';ctx.beginPath();
     if(concept.bodywork?.samples?.length){concept.bodywork.samples.forEach((s,i)=>{const x=b.left+(s.x+.5)*k,y=b.bottom-s.model*k;if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);});}
     else for(let i=0;i<t.length;i++){const y=b.bottom-t[i]*k,x=b.left+i*2*k;if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);ctx.lineTo(x+2*k,y);}ctx.stroke();
   }
 }
 function setFields(w){
   left.value=w?String(w.leftX):'';right.value=w?String(w.rightX):'';diameter.value=w?String(w.diameter):'';
 }
 function modelPaint(c,p){
   if(c.schema==='technic-car-scale-layout-v1'){
     const body=c.scaleBodywork,upper=c.upperBodywork,detail=c.endGlazing?.appearance?.[p.id]??c.cabinGlazing?.appearance?.[p.id]??c.fascia?.appearance?.[p.id]??c.featureBodywork?.appearance?.[p.id],palette={headlight:[.93,.93,.84],'rear-lamp':[.72,.08,.1],grille:[.10,.11,.12],'side-window':[.18,.24,.30],windscreen:[.18,.24,.30],'rear-window':[.18,.24,.30],'front-bumper':[.72,.74,.76],'rear-bumper':[.72,.74,.76],neutral:[.57,.63,.67]};
     if(palette[detail])return palette[detail];
     if(c.paintReference?.appearance?.[p.id])return c.paintReference.appearance[p.id].map(v=>Math.max(.04,v/255));
     return detail==='body'||c.exteriorSkin?.appearance?.[p.id]==='body'||c.sideRelaySkin?.appearance?.[p.id]==='body'||c.surfaceExtension?.appearance?.[p.id]==='body'||c.halfPinSkin?.appearance?.[p.id]==='body'||c.roofCaps?.appearance?.[p.id]==='body'||c.borderPlates?.appearance?.[p.id]==='body'||c.windowSurround?.appearance?.[p.id]==='body'||c.roofSkin?.appearance?.[p.id]==='body'||c.cabinBodywork?.appearance?.[p.id]==='body'||c.shellBodywork?.appearance?.[p.id]==='body'||c.endBodywork?.appearance?.[p.id]==='body'||c.panelBodywork?.panelIds.includes(p.id)||body?.appearance?.[p.id]==='skin'||['bonnet','boot','cabin'].includes(upper?.appearance?.[p.id])?c.target.colourPreviewOnly.map(v=>Math.max(.04,v/255)):p.id.startsWith('tyre-')?[.12,.14,.15]:p.id.startsWith('rim-')?[.72,.75,.78]:p.id.startsWith('mount-axle')||['2780','4274'].includes(p.part)?[.15,.20,.23]:[.57,.63,.67];
   }
   const role=c.bodywork?.appearance?.[p.id],preview=c.assumptions.colourPreviewOnly.map(x=>Math.max(.04,x/255));
   return role==='glazing'?[.16,.28,.36]:role==='headlight'?[.91,.94,.99]:role==='taillight'?[.83,.06,.12]:role==='body'||role==='fender'||p.id.startsWith('body-')?preview:p.id.startsWith('tyre-')?[.13,.14,.16]:p.id.startsWith('rim-')?[.67,.71,.74]:[.28,.31,.34];
 }
 function showScale(){
   const c=concept,d=c.dimensions,w=c.wheelProposal,v=c.validation,m=c.mount,hasWheels=mounted(),body=c.scaleBodywork,hasBody=body?.status==='nominal-side-structure',upper=c.upperBodywork,hasUpper=upper?.status==='nominal-upper-contours';
   for(const [label,value] of [['Target length',d.lengthMm+' mm'],['Axle spacing',d.wheelbaseMm+' mm'],['Target width',d.overallWidthMm+' mm'],['Target height',d.heightMm+' mm']]){
     const box=el('div',null,'metric');box.append(el('small',label),el('b',value));metrics.append(box);
   }
   report.append(el('strong','Scale and proportion target'),el('p',(c.scale.requestedRatio?'1:'+c.scale.requestedRatio+' requested scale; '+c.scale.gridLengthErrorMm+' mm length rounding.':'Wheel-based scale; exact car scale is not known without actual length.')+(c.scale.effectiveRatio===null?'':' Effective length ratio 1:'+c.scale.effectiveRatio+'.'),'note'),el('p',d.lengthStuds+' × '+d.overallWidthStuds+' × '+d.heightStuds+' studs · '+d.wheelbaseStuds+'-stud axle spacing · '+d.trackStuds+'-stud '+(hasWheels?'modelled':'assumed')+' track. Front / rear overhang '+d.frontOverhangStuds+' / '+d.rearOverhangStuds+' studs.','note'),el('p','Width basis: '+c.target.widthMethod+'.','note'));
   if(c.target.frontWidthStuds!==null)report.append(el('p','Front reference estimated overall width: '+c.target.frontWidthStuds+' studs.','note'));
   if(c.target.topWidthStuds!==null)report.append(el('p','Overhead reference estimated overall width: '+c.target.topWidthStuds+' studs.','note'));
   const wheelSource=el('a','Open catalogue reference');wheelSource.href=w.source;wheelSource.target='_blank';wheelSource.rel='noopener noreferrer';
   report.append(el('strong',hasWheels?'Four nominally mounted wheels':'Proposed wheels — not mounted'),el('p',w.diameterMm+' × '+w.widthMm+' mm tyre '+w.tyre+' / rim '+w.rim+' · photo target '+w.idealDiameterMm+' mm · diameter difference '+w.diameterErrorPercent+'%.','note'),wheelSource);
   if(hasWheels){
     const boreLink=el('a','LDraw axle-bore reference');boreLink.href=m.boreSource;boreLink.target='_blank';boreLink.rel='noopener noreferrer';
     report.append(el('p',m.architecture+' · '+m.mounts[0].shaftLengthStuds+'L shafts · real part IDs for four rims, tyres and collar stacks. The three-pin hub is not simulated.','note'),boreLink,el('p','Actual nominal tyre width '+m.tyreOverallWidthStuds+' studs; full assembly '+m.assemblyWidthStuds+' studs; target '+d.overallWidthStuds+' studs. Rail-to-tyre gap '+m.nominalSideGapStuds+' studs per side. Axle grid offsets '+m.axleOffsetFromReferenceStuds.join(' / ')+' studs.','note'));
     const a=m.staticArchReservations,conflicts=a.filter(x=>x.targetCrownConflictStations.length).length;
     report.append(el('strong','Static wheel-arch reservations'),el('p','Four reserved cylinders with '+m.archAllowanceStuds+' stud (4 mm) allowance around the tyre. Radius '+a[0].radiusStuds+' studs. '+conflicts+' of four crowns exceed the photographed side outline. The orange guides show reserved upper arc space, not parts. No steering or suspension sweep checked.','note'),el('p','Nominal chassis envelope vs target: '+m.structureProfileConflicts.sideStations+' side and '+m.structureProfileConflicts.planStations+' plan stations exceed the outline.','note'));
   }else{
     if(m?.status==='withheld')report.append(el('p','Wheel mounting withheld: '+m.reason,'error'));
     report.append(el('p','The yellow wheel envelopes are references only and excluded from the chassis parts. Nominal lateral space between straight rails and tyre envelopes: '+w.nominalEnvelopeGapStuds+' studs per side.','note'));
   }
   if(hasBody){
     report.append(el('strong','Connected side bodywork'),el('p',body.addedParts+' added pieces · '+body.sillPairs+' mirrored sill pairs · '+body.crownCount+' of 4 wheel openings have a connected spanning liftarm crown. '+body.archScreen.conflicts.length+' static arch conflicts.','note'),el('p','Side structure spans '+body.coveredStations+' of '+body.totalStations+' sampled length stations; mean top gap at covered stations '+body.meanTopGapStuds+' studs. Blue photo traces show the actual exterior beam courses; missing sections are intentionally unbuilt. Paint is preview-only.','note'));
     for(const line of body.skips)report.append(el('p',line,'note'));
     const archReview=el('details');archReview.append(el('summary','Individual wheel opening review'));for(const [i,a] of body.arches.entries())archReview.append(el('p','Wheel '+(i+1)+': '+(a.crownPartId?'Connected spanning liftarm.':a.reason),'note'));report.append(archReview);
     report.append(el('p',body.scope,'note'));
   }else if(body?.status==='withheld')report.append(el('strong','Side bodywork withheld'),el('p',body.reason,'note'));
   if(upper){
     report.append(el('strong',hasUpper?'Bonnet, roof and boot contour review':'Upper bodywork withheld'));
     if(hasUpper)report.append(el('p',upper.acceptedModules+' of 3 suggested upper sections · '+upper.addedParts+' actual pieces · '+upper.coveredStations+' of '+upper.totalStations+' length stations · mean top gap '+upper.meanTopGapStuds+' studs at covered stations. Purple photo traces show generated upper contours.','note'));
     else report.append(el('p',upper.reason,'note'));
     if(upper.plan)report.append(el('p','Cabin basis: '+upper.plan.method+'. '+(upper.plan.windscreen?'Light-blue 3D outline = estimated windscreen position, not a glass part.':'No distinct windscreen position inferred from this silhouette.'),'note'));
     for(const item of upper.modules||[])report.append(el('p',item.role[0].toUpperCase()+item.role.slice(1)+': '+(item.status==='nominal-connected'?'connected from station '+item.start+' to '+item.end+' at '+item.topStuds+' studs above nominal ground.':item.reason),'note'));
     if(c.bodyStrategy)report.append(el('p','Compared sides-first and upper-first within the '+c.bodyStrategy.partBudget+'-piece editor limit; selected '+c.bodyStrategy.order.replace('-', ' ')+'.','note'));
     report.append(el('p',upper.scope,'note'));
   }
   if(c.panelBodywork){
     const panel=c.panelBodywork;
     report.append(el('strong',panel.count?'Connected Technic body panels':'Technic panels withheld'),el('p',panel.count+' actual panel pieces · '+(panel.curved?.count||0)+' curved · '+panel.flatFaceAreaStuds+' square studs of nominal flat panel surface.','note'));
     for(const section of panel.sections)report.append(el('p',section.role+': '+section.count+' flat panels.','note'));
     if(panel.curved?.reason)report.append(el('p',panel.curved.reason,'note'));
     report.append(el('p',panel.scope,'note'));
   }
   if(c.shellBodywork?.panels.length){const shell=c.shellBodywork;report.append(el('strong','Connected exterior gap filling'),el('p',shell.panels.length+' extra flat panels · '+shell.addedParts+' pieces including pins. Projected overlap '+shell.before+'% → '+shell.after+'%. Uncovered regions still need bodywork.','note'),el('p',shell.scope,'note'));}
   if(c.shapeReview){
     const r=c.shapeReview,a=r.after,b=r.before;
     report.append(el('strong','Whole silhouette coverage (before exterior detailing)'),el('p','Side: '+b.sideCoveragePercent+'% → '+a.side.coveragePercent+'%; overhead: '+b.topCoveragePercent+'% → '+a.top.coveragePercent+'%. Mean intersection-over-union: '+b.meanOverlapPercent+'% → '+a.meanOverlapPercent+'%.','note'),el('p','Missing projected area: '+a.side.missingAreaStuds+' side / '+a.top.missingAreaStuds+' overhead square studs. Protruding: '+a.side.protrudingAreaStuds+' / '+a.top.protrudingAreaStuds+' square studs.','note'));
     if(a.roof)report.append(el('p','Cabin peak height target '+a.roof.targetPeakStuds+' studs; nominal model '+a.roof.modelPeakStuds+' studs (previous '+(b.roof?.modelPeakStuds??'unavailable')+').','note'));
     const choices=el('details');choices.append(el('summary','Compared assembly strategies'));for(const option of r.alternatives)choices.append(el('p',option.name+': '+option.meanOverlapPercent+'% mean overlap; '+option.parts+' parts; '+option.endFaces+' connected end faces.','note'));
     choices.append(el('p','Selected: '+r.selected+'. '+r.selectionRule,'note'));report.append(choices,el('p',a.scope+' Generated reference views are estimates.','note'));
   }
   if(c.endBodywork){
     report.append(el('strong','Front and rear body faces'));
     for(const item of c.endBodywork.roles)report.append(el('p',item.role+': '+(item.status==='nominal-connected'?(item.panel?'connected Technic panel':'connected liftarm course')+' ('+item.part+').':item.reason),'note'));
     report.append(el('p',c.endBodywork.scope,'note'));
   }
   if(c.featureCues){const cues=c.featureCues,detail=c.featureBodywork;report.append(el('strong','Photo-guided exterior details'),el('p',cues.features.length+' estimated feature locations · initial search: '+(detail?.addedParts||0)+' additional connected pieces. Final end detail visibility below supersedes initial end-feature paint and alignment. Light blue = window cues; yellow = headlight/grille cues; red = rear lamps.','note'));
     for(const item of detail?.roles||[])report.append(el('p',item.role.replace(/-/g,' ')+': '+(item.status==='nominal-connected'?'connected placeholder module':item.status==='existing-part-preview'?'existing connected part, preview paint only':item.reason),'note'));
     report.append(el('p',detail?.scope||cues.scope,'note'));
   }
   if(c.cabinBodywork){const r=c.cabinBodywork;report.append(el('strong','Roofline and window transitions'));
     if(r.plan.widthEvidence){const w=r.plan.widthEvidence;report.append(el('p',w.status==='end-silhouette-estimate'?'Cabin width estimated from '+w.sourceViews.join(' and ')+' end outline(s), not the chassis rail span.':'Cabin width remains a rail-span proxy.','note'));for(const n of w.notes)report.append(el('p',n,'note'));}
     if(r.plan.regions.length){for(const region of r.plan.regions){const n=r.pairs.filter(p=>p.role===region.role).length;report.append(el('p',region.role.replace(/-/g,' ')+': estimated '+region.angleDegrees+'° side-profile slope · '+(n?n+' connected mirrored slope pair'+(n===1?'':'s'):'guide only; no supported slope pair fitted')+'.','note'));if(region.cabinWidth){const w=region.cabinWidth;report.append(el('p','Estimated lower → upper surround width: '+w.lowerWidthStuds+' → '+w.upperWidthStuds+' studs ('+w.sourceView+' outline).','note'));}}
       report.append(el('p',r.roofRails.length+' raised roof rail pairs · '+r.addedParts+' added pieces · sampled whole-envelope overlap '+r.before+'% → '+r.after+'%.','note'));
       if(r.roofBefore&&r.roofAfter)report.append(el('p','Roof peak gap: '+r.roofBefore.heightGapStuds+' → '+r.roofAfter.heightGapStuds+' studs. Estimated central roof gap: '+r.centralRoofGapBefore+' → '+r.centralRoofGapAfter+' studs.','note'));
     }else report.append(el('p',r.reason,'note'));
     report.append(el('p',r.scope,'note'));
   }
   if(c.roofSkin){const r=c.roofSkin;report.append(el('strong','Central roof and window surrounds'));
     if(r.before&&r.after){report.append(el('p',r.roofGroups.length+' supported roof panels · '+(r.roofCourses?.length||0)+' connected transverse roof courses · '+r.headers.length+' window headers · '+r.pillars.filter(p=>p.partIds.length).length+' mirrored pillar pairs · '+r.curves.length+' curved panel pairs · '+r.addedParts+' added pieces.','note'),el('p','Estimated central roof height gap: '+r.before.meanGapStuds+' → '+r.after.meanGapStuds+' studs. Near target height: '+r.before.nearHeightPercent+'% → '+r.after.nearHeightPercent+'% of '+r.after.samples+' sampled central positions. Whole projected overlap: '+r.envelopeBefore+'% → '+r.envelopeAfter+'%.','note'));
       for(const p of r.pillars)if(!p.partIds.length)report.append(el('p',p.role.replace(/-/g,' ')+': '+p.reason,'note'));
       if(!r.curves.length)report.append(el('p','Curved panels: no additional mirrored pair passed the mounting and shape checks.','note'));
       if(r.reason)report.append(el('p',r.reason,'note'));
     }else report.append(el('p',r.reason,'note'));
     report.append(el('p',r.scope,'note'));
   }
   if(c.windowSurround){const r=c.windowSurround;report.append(el('strong','Local window-edge and end bodywork review'),el('p',r.pairs.length+' connected mirrored step pairs · '+r.endCourses.length+' connected end courses · '+r.addedParts+' added pieces. Whole projected overlap '+(r.envelopeBefore??'unavailable')+'% → '+(r.envelopeAfter??'unavailable')+'%.','note'));
     for(const e of r.edges)report.append(el('p',e.role.replace(/-/g,' ')+': edge gap '+e.before.meanGapStuds+' → '+e.after.meanGapStuds+' studs; '+e.before.nearPercent+'% → '+e.after.nearPercent+'% of '+e.after.samples+' border samples within 0.75 studs. '+(e.status==='guide-only'?'Guide only.':'Connected stepped frame, not glass.'),'note'));
     for(const e of r.ends)report.append(el('p',e.role+' overhang band: '+e.before.coveragePercent+'% → '+e.after.coveragePercent+'% estimated silhouette coverage; '+e.after.outsideAreaStuds+' square studs outside target.','note'));
     report.append(el('p',r.endSourceNote||r.reason||'No labelled end target.','note'),el('p',r.scope,'note'));
   }
   if(c.fascia){const r=c.fascia;report.append(el('strong','Final end detail visibility'),el('p',(r.netAddedParts??r.addedParts)+' net additional nominal pieces · '+(r.removedPartIds?.length||0)+' superseded lamp tiles replaced · '+r.groups.filter(g=>g.mode==='existing-exposed-part-paint').length+' existing-part paint adjustments.','note'));
     if(r.groups.some(g=>g.mode.includes('outboard-lamp-relay')))report.append(el('p','Outboard light mounts use two-stud plate extensions, with optional spacer plates. Wing paint follows the estimated body colour.','note'));
     for(const e of r.roles)report.append(el('p',e.role.replace(/-/g,' ')+': '+e.before.coveragePercent+'% → '+e.after.coveragePercent+'% target coverage; '+(e.after.precisionPercent??'unavailable')+'% of visible detail inside target. '+e.status.replace(/-/g,' ')+'.','note'));
     if(r.reason)report.append(el('p',r.reason,'note'));report.append(el('p',r.scope,'note'));
   }
   if(c.exteriorSkin){const r=c.exteriorSkin;report.append(el('strong','Exterior surface coverage'),el('p',r.groups.length+' connected cladding groups · '+r.addedParts+' additional nominal pieces. Whole projected overlap '+(r.envelopeBefore??'unavailable')+'% → '+(r.envelopeAfter??'unavailable')+'%.','note'));
     for(const a of r.after||[]){const b=r.before.find(v=>v.view===a.view);report.append(el('p',a.view+' broad cladding: '+b.cladPercent+'% → '+a.cladPercent+'% of '+a.samples+' estimated outer-surface samples. Near-surface occupied coverage '+b.nearPercent+'% → '+a.nearPercent+'%.','note'));}
     if(r.reason)report.append(el('p',r.reason,'note'));report.append(el('p',r.scope,'note'));
   }
   if(c.cabinGlazing){const r=c.cabinGlazing;report.append(el('strong','Side window appearance'),el('p',r.groups.length+' supported mirrored window pairs · '+r.addedParts+' additional nominal pieces. Opaque preview, not transparent glass.','note'));
     const direct=r.groups.filter(g=>g.mode==='mirrored-halfpin-window-plates');if(direct.length)report.append(el('p',direct.length+' low-profile window plate pairs on independently seated half pins and exact stud sockets.','note'));
     const extensions=r.groups.filter(g=>g.mode==='mirrored-stud-window-extension');if(extensions.length)report.append(el('p',extensions.length+' layered window plate pairs on existing free studs; exact seated contacts verified in the nominal model.','note'));
     for(const a of r.after){const b=r.before.find(v=>v.side===a.side);report.append(el('p',a.side+' estimated window coverage: '+b.coveragePercent+'% → '+a.coveragePercent+'%; '+(a.precisionPercent??'unavailable')+'% of visible dark samples inside the estimated window.','note'));}
     if(r.reason)report.append(el('p',r.reason,'note'));report.append(el('p',r.scope,'note'));
   }
   if(c.endGlazing){const r=c.endGlazing;report.append(el('strong','Front and rear window appearance'),el('p',r.groups.length+' accepted detail groups · '+r.addedParts+' added pieces; stepped opaque previews only.','note'));
     for(const role of ['windscreen','rear-window']){const a=r.after.find(v=>v.role===role),b=r.before.find(v=>v.role===role),name=role==='windscreen'?'Windscreen':'Rear window';report.append(el('p',a?name+': '+b.coveragePercent+'% → '+a.coveragePercent+'% estimated visible dark coverage; '+a.nearPercent+'% near transition depth, '+a.blockedSamples+' obstructed rays. '+(a.precisionPercent===null?'No accepted dark detail.':a.precisionPercent+'% precision.') :name+': no compatible labelled contrast and cabin-height evidence.','note'));}
     if(r.reason)report.append(el('p',r.reason,'note'));report.append(el('p',r.scope,'note'));}
   if(c.cabinAlternative){const r=c.cabinAlternative;if(r.attempts){report.append(el('strong','Automatic cabin design comparison'),el('p',r.selected==='local-cabin-aware'?'Selected a locally rebuilt cabin.':r.selected==='cabin-aware'?'Selected the cabin-aware alternative.':'Retained the original body design.','note'),el('p',r.reason,'note'));if(r.local)report.append(el('p','Original broad comparison: '+r.broadReason+' '+(r.local.replayCompleted?'Local candidate omitted one diagnosed mirrored deck pair and replayed unrelated shell groups with their original support joints.':'Local replay did not complete.')+' Obstructed window samples: '+r.local.blockedSamples.join(' / ')+'.','note'));const a=r.audit;if(a?.baseline&&a?.alternative){const b=a.baseline,n=a.alternative;report.append(el('p','Original vs candidate window coverage: '+b.windows.map(w=>w.coveragePercent+'%').join(' / ')+' → '+n.windows.map(w=>w.coveragePercent+'%').join(' / ')+'. Side/overhead overlap: '+b.sideOverlapPercent+'% / '+b.topOverlapPercent+'% → '+n.sideOverlapPercent+'% / '+n.topOverlapPercent+'%.','note'));if(a.borderTradeoffs?.length)for(const role of a.borderTradeoffs){const x=b.borders.find(v=>v.role===role),y=n.borders.find(v=>v.role===role);report.append(el('p',role.replace(/-/g,' ')+' border trade-off in candidate: mean gap '+x.meanGapStuds+' → '+y.meanGapStuds+' studs; near border '+x.nearPercent+'% → '+y.nearPercent+'%.','note'));}}}}
   if(c.sideRelaySkin){const r=c.sideRelaySkin;report.append(el('strong','Outboard side body panels'),el('p',r.groups.length+' mirrored cladding pairs · '+r.addedParts+' added pieces. Each spacer is connected by two seated studs.','note'));for(const a of r.after||[]){const b=r.before.find(v=>v.view===a.view);if(a.view!=='deck')report.append(el('p',a.view+' outer body coverage: '+b.cladPercent+'% → '+a.cladPercent+'% of '+a.samples+' estimated samples.','note'));}if(r.reason)report.append(el('p',r.reason,'note'));report.append(el('p',r.scope,'note'));}
   if(c.surfaceExtension){const r=c.surfaceExtension;report.append(el('strong','Continuous exterior panels'),el('p',r.groups.length+' connected plate groups · '+r.addedParts+' additional pieces. Stud-attached extensions fill gaps on the sides and bonnet/deck.','note'));for(const a of r.after||[]){const b=r.before.find(v=>v.view===a.view);report.append(el('p',a.view+' broad cladding: '+b.cladPercent+'% → '+a.cladPercent+'% of '+a.samples+' estimated outer-surface samples.','note'));}if(r.reason)report.append(el('p',r.reason,'note'));report.append(el('p',r.scope,'note'));}
   if(c.borderPlates){const r=c.borderPlates;report.append(el('strong','Budgeted window-border detailing'),el('p',r.groups.length+' supported mirrored plate groups · '+r.addedParts+' pieces reserved before cosmetic cladding. Existing support joints retained.','note'));for(const a of r.after){const b=r.before.find(v=>v.role===a.role);report.append(el('p',a.role+': mean edge gap '+b.meanGapStuds+' → '+a.meanGapStuds+' studs · nearby edge samples '+b.nearPercent+'% → '+a.nearPercent+'%.','note'));}if(r.reason)report.append(el('p',r.reason,'note'));report.append(el('p',r.scope,'note'));}
   if(c.halfPinSkin){const r=c.halfPinSkin;report.append(el('strong','Low-profile body plates'),el('p',r.groups.length+' connected groups · '+r.addedParts+' pieces, using seated half pins as studs.','note'));for(const a of r.after||[]){const b=r.before.find(v=>v.view===a.view);report.append(el('p',a.view+' broad cladding: '+b.cladPercent+'% → '+a.cladPercent+'%.','note'));}if(r.reason)report.append(el('p',r.reason,'note'));report.append(el('p',r.scope,'note'));}
   if(c.roofCaps){const r=c.roofCaps;report.append(el('strong','Low-profile roof caps'),el('p',r.groups.length+' supported plate groups · '+r.addedParts+' actual pieces. '+(r.after?'Mean roof height gap: '+r.before.meanGapStuds+' → '+r.after.meanGapStuds+' studs.':''),'note'));if(r.reason)report.append(el('p',r.reason,'note'));report.append(el('p',r.scope,'note'));}
   if(c.finalShapeReview){const r=c.finalShapeReview;report.append(el('strong','Final silhouette comparison'),el('p','Side '+r.side.intersectionOverUnionPercent+'% · overhead '+r.top.intersectionOverUnionPercent+'% nominal projected overlap. Blue line on the photo shows the final part envelope, not the target or an image-likeness score.','note'));}
   if(c.paintReference?.bands.length){const r=c.paintReference;report.append(el('strong','Estimated racing stripes'),el('p','Two repeated overhead colour bands · '+r.matchedParts+' whole visible parts match the cue · '+r.coveredSamples+' of '+r.targetSamples+' stripe samples represented in preview paint. '+(r.reason||'Preview paint does not change the parts list.'),'note'));}
   report.append(el('strong',v.ok?(hasUpper?'Connected nominal contour structure':hasBody?'Connected nominal chassis and side structure':hasWheels?'Connected nominal four-wheel chassis':'Connected nominal liftarm base'):'Nominal chassis needs revision'),el('p',c.placements.length+' actual pieces · '+v.components.length+' connected group · '+v.issues.length+' nominal warnings. Rail base '+d.railLengthStuds+' × '+d.railWidthStuds+' studs. No physical rolling or build test.','note'));
   for(const line of c.warnings)report.append(el('p',line,'error'));
   report.append(el('p',c.scope,'note'));
   const list=el('details');list.append(el('summary',hasUpper?'Exact modelled wheel and contour structure quantities':hasBody?'Exact chassis, wheel and side structure quantities':hasWheels?'Exact modelled chassis and wheel quantities':'Exact chassis part quantities (wheels excluded)'));for(const p of c.bom)list.append(el('p',p.quantity+' × '+p.name+' ('+p.id+')','note'));report.append(list);
   q('car-model-empty').classList.add('hidden');q('car-guide-key').classList.remove('hidden');q('car-guide-windscreen').classList.toggle('hidden',!(upper?.plan?.windscreen||c.cabinBodywork?.plan?.regions?.length));q('car-guide-wheel-text').textContent=hasWheels?'Static arch reservations':'Proposed, unmounted wheels';q('car-guide-parts-text').textContent=c.panelBodywork?.count?'Actual chassis, wheels and painted Technic panels':hasUpper?'Actual chassis, wheels and painted contour beams':hasBody?'Actual chassis, wheels and painted side beams':hasWheels?'Actual chassis and wheel pieces':'Actual liftarm placements';
   if(!renderer)try{renderer=root.TechnicRenderer.makeRenderer(model,m=>say(m,true));}catch(e){report.append(el('p','3D preview unavailable: '+e.message,'error'));}
   if(renderer){renderer.setScene(c.placements,null,p=>modelPaint(c,p));renderer.setReferenceLines?.(guideToggle.checked?currentGuides(c):[]);renderer.view('iso');renderer.fit();}
   controls();
 }
 function shapeOption(id,label){const o=el('option',label);o.value=id;return o;}
 function showShapeChoice(){
   const opts=[shapeOption('parts','LEGO parts')];
   for(const c of shapeStudy?.candidates||[])opts.push(shapeOption(c.id,c.label+(c.id===shapeStudy.conditionalPreviewId?' — upper body review only':c.id===shapeStudy.selectedId&&c.id!=='visual-hull'?' — preferred geometry':c.id!=='visual-hull'&&!c.summary.review.eligible?' — full target gate failed':'')));
   for(const c of packageStudy?.candidates||[])opts.push(shapeOption('frame:'+c.id,'Chassis · '+c.label+(c.summary.status==='nominal-packaged-frame'?' — package candidate':c.placements.length?' — incomplete/provisional':' — withheld')));
   for(const c of partStudy?.candidates||[])opts.push(shapeOption('part:'+c.id,'Attachment · '+c.label+(c.summary.status==='nominal-attachment-candidate'?' — nominal candidate':c.placements.length?' — provisional':' — withheld')));
   for(const c of wholeBodyStudy?.candidates||[])opts.push(shapeOption('body:'+c.id,'Body study · '+c.label+(c.summary.status==='nominal-multi-module-study'?' — nominal candidate':c.placements.length?' — partial':' — withheld')));
   for(const c of optimisationStudy?.candidates||[])if(c.placements.length)opts.push(shapeOption('optimised:'+c.id,c.label+(c.id===optimisationStudy.summary.preferredId?' — preferred improvement':' — accepted improvement')));
   for(const c of mechanicalStudy?.candidates||[])if(c.placements.length)opts.push(shapeOption('mechanical:'+c.id,c.label+(c.id===mechanicalStudy.summary.preferredId?' — preferred nominal study':'')));
   for(const c of steeringStudy?.candidates||[])if(c.placements.length)opts.push(shapeOption('steering:'+c.id,c.label+(c.id===steeringStudy.summary.preferredId?' — preferred steering study':'')));
   for(const c of reinforcedStudy?.candidates||[])if(c.placements.length)opts.push(shapeOption('reinforced:'+c.id,c.label+(c.id===reinforcedStudy.summary.preferredId?' — preferred dual-bearing study':'')));
   for(const c of suspensionStudy?.candidates||[])if(c.placements.length)opts.push(shapeOption('suspension:'+c.id,c.label+(c.id===suspensionStudy.summary.preferredId?' — preferred rear arm study':'')));
   for(const c of combinedStudy?.candidates||[])if(c.placements.length)opts.push(shapeOption('combined:'+c.id,c.label+(c.id===combinedStudy.summary.preferredId?' — preferred coordinated study':'')));
   for(const c of shockStudy?.candidates||[])if(c.placements.length)opts.push(shapeOption('shock:'+c.id,c.label));
   for(const c of sprungStudy?.candidates||[])if(c.placements.length)opts.push(shapeOption('sprung:'+c.id,c.label));
   for(const c of sprungCandidates())if(c.placements.length)opts.push(shapeOption('sprung-steering:'+c.id,c.label));
   for(const c of drivelineStudy?.candidates||[])if(c.placements.length)opts.push(shapeOption('driveline:'+c.id,c.label));
   for(const c of gearStudy?.candidates||[])if(c.placements.length)opts.push(shapeOption('gear-transmission:'+c.id,c.label));
   for(const c of rearDriveStudy?.candidates||[])if(c.placements.length)opts.push(shapeOption('rear-drive:'+c.id,c.label));
   for(const c of portfolioResult?.candidates||[])opts.push(shapeOption('portfolio:'+c.design.id,'Portfolio · '+c.label));
   shapeSelect.replaceChildren(...opts);shapeSelect.value='parts';cadSelection=null;q('car-shape-key').classList.remove('hidden');
 }
 shapeSelect.onchange=()=>{
   if(!renderer||!scaleConcept()||(!shapeStudy&&!packageStudy&&!partStudy&&!wholeBodyStudy))return;
   const choice=shapeStudy?.candidates.find(c=>c.id===shapeSelect.value),frame=packageStudy?.candidates.find(c=>'frame:'+c.id===shapeSelect.value),component=partStudy?.candidates.find(c=>'part:'+c.id===shapeSelect.value),optimised=optimisationStudy?.candidates.find(c=>'optimised:'+c.id===shapeSelect.value),bodyChoice=optimised||wholeBodyStudy?.candidates.find(c=>'body:'+c.id===shapeSelect.value),mechanical=mechanicalStudy?.candidates.find(c=>'mechanical:'+c.id===shapeSelect.value),steering=steeringStudy?.candidates.find(c=>'steering:'+c.id===shapeSelect.value)||reinforcedStudy?.candidates.find(c=>'reinforced:'+c.id===shapeSelect.value),suspension=suspensionStudy?.candidates.find(c=>'suspension:'+c.id===shapeSelect.value),combined=combinedStudy?.candidates.find(c=>'combined:'+c.id===shapeSelect.value),shock=shockStudy?.candidates.find(c=>'shock:'+c.id===shapeSelect.value),sprung=sprungStudy?.candidates.find(c=>'sprung:'+c.id===shapeSelect.value),sprungSteering=sprungCandidates().find(c=>'sprung-steering:'+c.id===shapeSelect.value),driveline=drivelineStudy?.candidates.find(c=>'driveline:'+c.id===shapeSelect.value),gear=gearStudy?.candidates.find(c=>'gear-transmission:'+c.id===shapeSelect.value),rearDrive=rearDriveStudy?.candidates.find(c=>'rear-drive:'+c.id===shapeSelect.value),ground=concept.mount?.groundPlaneStuds??0;
   for(const {slider,readout} of steeringControls){slider.value='0';readout.textContent='0° (neutral)';}
   const portfolio=previewedPortfolio();
   if(portfolio){
     cadSelection=portfolio.design.placements;cadSave.disabled=!root.TechnicCadBridge||blocked();frameSave.classList.add('hidden');frameSave.disabled=true;hullToggle.disabled=guideToggle.disabled=true;
     renderer.setScene(cadSelection,null,p=>p.id.includes('-tyre')?[.11,.12,.13]:p.id.startsWith('body-')?rgbArray(colour.value).map(n=>n/255):[.65,.70,.72]);renderer.setReferenceLines?.([]);renderer.fit();return;
   }
   const active=rearDrive||gear||driveline||sprungSteering||sprung||shock||combined||suspension||steering||mechanical||bodyChoice||component||frame;cadSelection=active?active.placements:choice?[]:null;cadSave.disabled=!root.TechnicCadBridge||blocked()||!!(sprungSteering?.bodyParentId||sprungSteering?.sourceDriveParentId||sprungSteering?.sourceGearParentId||sprungSteering?.sourceRearParentId)||(cadSelection!==null&&!cadSelection.length);frameSave.classList.toggle('hidden',!active?.placements.length);frameSave.disabled=!active?.placements.length;frameSave.textContent=rearDrive?'Download neutral rear drive study':gear?'Download neutral retained gear stage':driveline?'Download neutral supported driveshaft':sprungSteering?.sourceRearParentId?'Download source-checked rear pinion stage':sprungSteering?.sourceGearParentId?'Download source-checked gear stage':sprungSteering?.sourceDriveParentId?'Download source-checked supported axle study':sprungSteering?.bodyParentId?'Download protected sprung body study':sprungSteering?'Download neutral steering and springs':sprung?'Download neutral spring-aware chassis':shock?'Download neutral shock study':combined?'Download neutral coordinated study':suspension?'Download neutral rear arm study':steering?'Download neutral steering study':mechanical?'Download mounted study':optimised?'Download optimised body':bodyChoice?'Download body study':component?'Download attachment study':'Download frame study';
   if(combined||shock||sprung||sprungSteering||driveline||gear||rearDrive){const study=rearDrive||gear||driveline||sprungSteering||combined||shock||sprung;renderer.setScene(study.placements,null,p=>p.id.includes('-tyre')?[.11,.12,.13]:p.id.startsWith('rear-pinion')?[.95,.35,.20]:p.id.startsWith('train-')?[.18,.65,.90]:p.id.startsWith('drive-')?[.65,.28,.85]:p.id.startsWith('shock-')?[.95,.74,.19]:(combined?.kinematics.front.groups[p.id]||sprungSteering?.kinematics.front.groups[p.id]||driveline?.kinematics.front.groups[p.id]||gear?.kinematics.front.groups[p.id]||rearDrive?.kinematics.front.groups[p.id])?[.95,.57,.16]:(rearDrive?.kinematics.rear.groups[p.id]||gear?.kinematics.rear.groups[p.id]||driveline?.kinematics.rear.groups[p.id]||sprungSteering?.kinematics.rear.groups[p.id]||combined?.kinematics.rear.groups[p.id]||shock?.kinematics.groups[p.id]||sprung?.kinematics.groups[p.id])?[.26,.69,.72]:p.id.startsWith('replan-')?[.15,.60,.70]:p.id.startsWith('body-')?rgbArray(colour.value).map(n=>n/255):[.65,.70,.72]);renderer.setReferenceLines?.([]);}
   else if(suspension){renderer.setScene(suspension.placements,null,p=>p.id.includes('-tyre')?[.11,.12,.13]:p.id.includes('-tower')?[.15,.60,.70]:suspension.kinematics.groups[p.id]?[.95,.57,.16]:p.id.startsWith('body-')?rgbArray(colour.value).map(n=>n/255):[.65,.70,.72]);renderer.setReferenceLines?.([]);}
   else if(steering){renderer.setScene(steering.placements,null,p=>p.id.includes('-tyre')?[.11,.12,.13]:p.id.startsWith('steer-')?[.95,.57,.16]:p.id.startsWith('brace-')?[.15,.60,.70]:p.id.startsWith('wheel-stack-')?[.53,.58,.63]:p.id.startsWith('body-')?(p.part==='2780'?[.20,.46,.72]:rgbArray(colour.value).map(n=>n/255)):[.65,.70,.72]);renderer.setReferenceLines?.([]);}
   else if(mechanical){renderer.setScene(mechanical.placements,null,p=>p.id.includes('-tyre')?[.11,.12,.13]:p.id.startsWith('wheel-stack-')?[.53,.58,.63]:p.id.startsWith('wheel-support-')?[.36,.48,.64]:p.id.startsWith('body-')?(p.part==='2780'?[.20,.46,.72]:rgbArray(colour.value).map(n=>n/255)):[.65,.70,.72]);renderer.setReferenceLines?.([]);}
   else if(bodyChoice){renderer.setScene(bodyChoice.placements,null,p=>p.id.startsWith('body-')?(p.part==='2780'?[.20,.46,.72]:rgbArray(colour.value).map(n=>n/255)):[.65,.70,.72]);renderer.setReferenceLines?.(bodyChoice.base?Packaging.guides(packageStudy,bodyChoice.base.id):[]);}
   else if(component){renderer.setScene(component.placements,null,p=>p.id.startsWith('select-body-')?[.16,.74,.72]:p.id.startsWith('select-pin-')?[.2,.48,.75]:[.65,.7,.72]);renderer.setReferenceLines?.(partStudy.base?Packaging.guides(packageStudy,partStudy.base.id):[]);}
   else if(frame){renderer.setScene(frame.placements,null,p=>p.part==='2780'?[.32,.38,.46]:p.id.startsWith('rail-spine')?[.59,.38,.8]:[.65,.7,.72]);renderer.setReferenceLines?.(Packaging.guides(packageStudy,frame.id));}
   else if(choice){renderer.setScene([],null,()=>[.5,.5,.5]);renderer.setReferenceLines?.([Hypotheses.guides(shapeStudy,choice.id,ground)]);}
   else{shapeSelect.value='parts';renderer.setScene(concept.placements,null,p=>modelPaint(concept,p));renderer.setReferenceLines?.(guideToggle.checked?currentGuides(concept):hullToggle.checked&&vehicleTarget?[Target.guides(vehicleTarget,ground)]:[]);}
   hullToggle.disabled=guideToggle.disabled=!!(choice||frame||component||bodyChoice||mechanical||steering||suspension||combined||shock||sprung||sprungSteering||driveline||gear||rearDrive);renderer.fit();
 };
 hullToggle.onchange=guideToggle.onchange=()=>{if(scaleConcept()&&renderer&&shapeSelect.value==='parts'){renderer.setReferenceLines?.(guideToggle.checked?currentGuides(concept):hullToggle.checked&&vehicleTarget?[Target.guides(vehicleTarget,concept.mount?.groundPlaneStuds??0)]:[]);renderer.fit();}};
 function showNineView(){
   if(!Nine||!vehicleTarget)return;
   try{
     const models=[{id:'legacy',label:'Current LEGO model',placements:concept.placements,ground:concept.mount?.groundPlaneStuds??0},...(wholeBodyStudy?.candidates||[]).filter(c=>c.placements.length).map(c=>({id:c.id,label:c.label,placements:c.placements,ground:0}))];
     const source={side:{profile,basis:sideBasis},front:refs.front,top:refs.top,review:referenceReview,tiles:referenceTiles,frontDirection:frontEnd.value,topReversed:reverse.checked,tolerance:Number(tolerance.value)},prepared=Nine.prepare(vehicleTarget,source);
     const study=Nine.evaluate(vehicleTarget,models,source,prepared);
     concept.nineViewEvaluation=study.summary;
     let extra=[];
     if(Optimiser&&wholeBodyStudy)try{
       optimisationStudy=Optimiser.generate(wholeBodyStudy,prepared);concept.optimisationStudy=optimisationStudy.summary;
       const improved=optimisationStudy.candidates.filter(c=>c.placements.length).map(c=>({id:c.id,label:c.label,placements:c.placements,ground:0}));
       if(improved.length){extra=Nine.evaluate(vehicleTarget,improved,source,prepared).candidates;models.push(...improved);}
     }catch(e){optimisationStudy=null;delete concept.optimisationStudy;report.append(el('p','Design optimisation unavailable: '+e.message+' — original models retained.','note'));}
     if(optimisationStudy){
       const s=optimisationStudy.summary,d=el('details');d.open=true;d.append(el('summary','Generative design engine · automatic optimisation (v0.94)'),el('p','Independent rebuilds of the experimental body studies. Each accepted change must improve confidence-weighted overlap, preserve reviewed views and pass nominal attachment, hull and reservation checks. The existing models remain unchanged.','note'));
       for(const c of s.candidates){
         d.append(el('strong',c.label));
         if(!c.before){d.append(el('p',c.reason,'note'));continue;}
         const fmt=n=>n==null?'unavailable':Number(n).toFixed(2)+'%';
         d.append(el('p',c.status==='nominal-optimised-study'?'Accepted: '+c.beforeParts+' → '+c.parts+' actual pieces; weighted overlap '+fmt(c.before.weightedIoUPercent)+' → '+fmt(c.after.weightedIoUPercent)+'.':'Original retained: no qualifying improvement.','note'));
         d.append(el('p','All available recovered-mask views '+fmt(c.before.allViewMeanIoUPercent)+' → '+fmt(c.after.allViewMeanIoUPercent)+'; hull score '+c.beforeHull.toFixed(2)+' → '+c.afterHull.toFixed(2)+'. '+c.search.visualTrials+' screened visual trials; '+c.search.fullAudits+' full nominal proposal audits.','note'));
         d.append(el('p','Missing silhouette by region: '+c.before.regions.map((r,i)=>r.region+' '+fmt(r.missingPercent)+' → '+fmt(c.after.regions[i].missingPercent)).join(' · ')+'.','note'));
         d.append(el('p','Dependency repair: '+c.search.repairAttempts.filter(a=>a.accepted).length+' accepted / '+c.search.repairAttempts.length+' attempts.','note'));
         const breakdown=el('details');breakdown.append(el('summary','Per-angle confidence and overlap'));
         for(const [i,v] of c.after.views.entries())breakdown.append(el('p',v.id+': '+fmt(c.before.views[i].iouPercent)+' → '+fmt(v.iouPercent)+' · '+s.references[i].confidence+' · weight '+v.weight+' · recovered '+fmt(s.references[i].repairPercent)+(s.references[i].reason?' · '+s.references[i].reason:''),'note'));d.append(breakdown);
       }
       d.append(el('p','Oblique recovery is bounded and heuristic. Unreliable views retain diagnostic scores but cannot drive acceptance. Look for optimised bodies in the 3D selector and nine-angle comparison.','note'),el('p',s.scope+' '+s.feedbackScope,'note'));report.append(d);
     }
     if(mechanicalStudy){
       const s=mechanicalStudy.summary,d=el('details');d.open=true;d.append(el('summary','Generative design engine · wheel and chassis integration (v0.95)'),el('p','New wheel-aware chassis alternatives, designed for the same estimated vehicle. Original body and optimised variants remain available. Mounted-body growth is regenerated from exact unoccupied ports on the new chassis, not pasted on top of an unrelated frame.','note'));
       concept.mechanicalStudy=s;
       const mountedModels=mechanicalStudy.candidates.filter(c=>c.placements.length).map(c=>({id:c.id,label:c.label,placements:c.placements,ground:0}));
       if(mountedModels.length){
         const v=Nine.evaluate(vehicleTarget,mountedModels,source,prepared);concept.mechanicalNineView=v.summary;extra.push(...v.candidates);models.push(...mountedModels);
       }
       for(const c of s.candidates){
         d.append(el('strong',c.label));
         if(!c.installedWheels){d.append(el('p',c.reason,'note'));continue;}
         d.append(el('p',c.parts+' actual pieces · '+c.installedWheels+' seated tyres/rims · '+c.independentStubAxles+' independent axles · '+c.bearingContacts+' nominal round-bearing contacts · '+c.supportPins+' frame-to-rail pins. '+c.architecture+'.','note'));
         d.append(el('p','Tyres '+c.tyreDiameterMm+' mm; track '+c.trackStuds+' studs; nominal ground offset '+c.groundOffsetStuds+' studs. '+(c.bodyModules?c.bodyModules+' newly grown body modules, '+c.bodyPins+' exact body attachment pins.':'Body-growth gate not reached; wheel chassis retained.')+'','note'));
         d.append(el('p','Axle bays occupied by wheel supports: '+(c.consumedBays.map(b=>b.id).join(', ')||'none')+'. '+(c.reallocatedBays.length?'Reallocated: '+c.reallocatedBays.map(b=>b.id).join(', ')+'. ':'')+'Occupied or shortened bays are not claims of working mechanisms.','note'));
         const details=el('details');details.append(el('summary','Wheel, bearing and collar stack details'));
         for(const m of c.mounts)details.append(el('p',m.role+' '+(m.sign<0?'left':'right')+': '+m.shaftLengthStuds+'L axle, '+m.bearingContacts.length+' round bore(s), '+m.spacerIds.length+' spacers, nominal residual stack gap '+m.axialSpaceStuds+' studs. Centre offset '+m.offsetFromReferenceStuds.join(' / ')+' studs (X/Y/Z).','note'));
         d.append(details);
         const scored=concept.mechanicalNineView?.candidates.find(v=>v.id===c.id);
         if(scored)d.append(el('p','Fixed-camera mean silhouette IoU '+(scored.meanIoUPercent??'unavailable')+'% (diagnostic only).','note'));
       }
       d.append(el('p',s.scope,'note'),el('p','Select the mounted study in the 3D selector or nine-angle viewer. Its download independently checks the exact inventory, original and additional contacts and occupied/reallocated bays.','note'));report.append(d);
     }else if(mechanicalError)report.append(el('p','Wheel integration unavailable: '+mechanicalError+' — previous designs retained.','note'));
     if(steeringStudy){
       const s=steeringStudy.summary,d=el('details');d.open=true;d.append(el('summary','Generative design engine · steering kinematics (v0.96)'),el('p','A real four-wheel chassis alternative with two keyed pivot carriers and a manually translating pinned tie rod. The rear wheel stacks remain unchanged. Orange pieces identify the steering linkage; slide the preview angle to inspect equal-angle wheel motion.','note'));
       concept.steeringStudy=s;
       const steeredModels=steeringStudy.candidates.filter(c=>c.placements.length).map(c=>({id:c.id,label:c.label,placements:c.placements,ground:0}));
       if(steeredModels.length){const v=Nine.evaluate(vehicleTarget,steeredModels,source,prepared);concept.steeringNineView=v.summary;extra.push(...v.candidates);models.push(...steeredModels);}
       for(const candidate of steeringStudy.candidates){
         const c=candidate.summary;d.append(el('strong',c.label));
         if(!candidate.placements.length){d.append(el('p',c.reason+' '+Object.entries(c.failures).map(([k,v])=>v+' × '+k).join(' · '),'note'));continue;}
         const m=c.motion,fmt=n=>Number(n.toFixed(3))+'°';
         d.append(el('p',c.parts+' actual pieces · '+c.installedWheels+' wheels · '+c.frontWheelBearings+' front / '+c.rearWheelBearings+' rear wheel bearings. Nominal sweep '+fmt(m.minDegrees)+' to +'+fmt(m.maxDegrees)+'; '+m.certifiedIntervals+' continuously screened intervals. '+c.retainedBodyModules+' stationary body modules retained; '+c.withheldBodyModules.length+' withheld.','note'));
         const label=el('label','Preview steering angle '),slider=el('input'),readout=el('span','0° (neutral)');
         slider.type='range';slider.min=String(m.minDegrees);slider.max=String(m.maxDegrees);slider.step='0.125';slider.value='0';slider.setAttribute('aria-label',c.label+' steering angle');
         slider.oninput=()=>{const degrees=Number(slider.value),choice='steering:'+c.id;if(shapeSelect.value!==choice){shapeSelect.value=choice;shapeSelect.onchange();slider.value=String(degrees);}renderer?.setAnimatedFrame?.(Steering.pose(candidate,degrees));readout.textContent=fmt(degrees)+(degrees===0?' (neutral)':' (motion preview only)');};
         label.append(slider,readout);d.append(label);steeringControls.push({slider,readout});
         const blockers=[m.negativeBlocker,m.positiveBlocker].filter(Boolean);
         if(blockers.length)d.append(el('p','Travel not extended beyond the accepted bounds: '+blockers.map(b=>b.parts.join(' / ')+' ('+b.status.replaceAll('-',' ')+')').join(' · ')+'.','note'));
         d.append(el('p','Newly occupied front bays: '+(c.consumedBays.map(z=>z.id).join(', ')||'none')+'. Nine-angle review and download use the neutral assembly, not rotated display poses.','note'));
       }
       d.append(el('p',s.scope,'note'));report.append(d);
     }else if(steeringError)report.append(el('p','Steering integration unavailable: '+steeringError+' — previous designs retained.','note'));
     if(reinforcedStudy){
       const s=reinforcedStudy.summary,d=el('details');d.open=true;
       d.append(el('summary','Generative design engine · dual-bearing steering (v0.97)'),el('p','Alternative steering layouts with two stationary bearing bores supporting each kingpin. Teal braces are independently pinned to the chassis. Orange parts move with steering. This is not a suspension or a measured strength test.','note'));
       concept.reinforcedStudy=s;
       const ms=reinforcedStudy.candidates.filter(c=>c.placements.length).map(c=>({id:c.id,label:c.label,placements:c.placements,ground:0}));
       if(ms.length){const v=Nine.evaluate(vehicleTarget,ms,source,prepared);concept.reinforcedNineView=v.summary;extra.push(...v.candidates);models.push(...ms);}
       for(const candidate of reinforcedStudy.candidates){
         const c=candidate.summary;d.append(el('strong',c.label));
         if(!candidate.placements.length){d.append(el('p',c.reason+' '+Object.entries(c.failures).map(([k,v])=>v+' × '+k).join(' · '),'note'));continue;}
         const m=c.motion,fmt=n=>Number(n.toFixed(3))+'°';
         d.append(el('p',c.parts+' pieces · '+c.frontKingpinBearings+' vertical kingpin bores · '+c.frontWheelBearings+' front wheel-axle bores · '+Math.abs(c.config.lever)+'-stud crank. Nominal sweep '+fmt(m.minDegrees)+' to +'+fmt(m.maxDegrees)+(c.priorRange?' (previous '+fmt(c.priorRange[0])+' to +'+fmt(c.priorRange[1])+')':'')+'. '+c.retainedBodyModules+' body modules retained; '+c.withheldBodyModules.length+' withheld.','note'));
         const label=el('label','Preview dual-bearing steering angle '),slider=el('input'),readout=el('span','0° (neutral)');
         slider.type='range';slider.min=String(m.minDegrees);slider.max=String(m.maxDegrees);slider.step='0.125';slider.value='0';slider.setAttribute('aria-label',c.label+' steering angle');
         slider.oninput=()=>{const degrees=Number(slider.value),choice='reinforced:'+c.id;if(shapeSelect.value!==choice){shapeSelect.value=choice;shapeSelect.onchange();slider.value=String(degrees);}renderer?.setAnimatedFrame?.(Steering.pose(candidate,degrees));readout.textContent=fmt(degrees)+(degrees===0?' (neutral)':' (motion preview only)');};
         label.append(slider,readout);d.append(label);steeringControls.push({slider,readout});
         const blockers=[m.negativeBlocker,m.positiveBlocker].filter(Boolean);
         if(blockers.length)d.append(el('p','Travel bounded by: '+blockers.map(b=>b.parts.join(' / ')).join(' · ')+'.','note'));
       }
       d.append(el('p',s.scope+' Both earlier and new candidates remain selectable; nine-angle review and export use neutral assemblies.','note'));report.append(d);
     }else if(reinforcedError)report.append(el('p','Dual-bearing integration unavailable: '+reinforcedError+' — previous designs retained.','note'));
     if(suspensionStudy){
       const s=suspensionStudy.summary,d=el('details');d.open=true;
       d.append(el('summary','Generative design engine · rear suspension linkage (v0.98)'),el('p','Two independently pivoting rear wheel arms. Orange identifies the moving rear parts; teal identifies actual fixed shock towers where a layout passes. This is an unsprung linkage study, not installed suspension; the front axle remains the stationary v0.95 layout.','note'));
       concept.suspensionStudy=s;
       const ms=suspensionStudy.candidates.filter(c=>c.placements.length).map(c=>({id:c.id,label:c.label,placements:c.placements,ground:0}));
       if(ms.length){const v=Nine.evaluate(vehicleTarget,ms,source,prepared);concept.suspensionNineView=v.summary;extra.push(...v.candidates);models.push(...ms);}
       for(const candidate of suspensionStudy.candidates){
         const c=candidate.summary;d.append(el('strong',c.label));
         if(!candidate.placements.length){d.append(el('p',c.reason+' '+Object.entries(c.failures).map(([k,v])=>v+' × '+k).join(' · '),'note'));continue;}
         d.append(el('p',c.parts+' pieces · two retained pivot axles · '+c.hinges[0].armLengthStuds+'-stud pivot-to-wheel distance · '+c.retainedBodyModules+' stationary body modules retained. Rear track change '+(c.config.trackShift*16)+' mm across both wheels. '+c.towers.length+' independently pinned upper mount structures.','note'));
         const controls={};
         for(const side of ['left','right']){
           const m=c.motion.sides[side],label=el('label','Rear '+side+' arm angle '),slider=el('input'),readout=el('span','0° (neutral)');
           slider.type='range';slider.min=String(m.minDegrees);slider.max=String(m.maxDegrees);slider.step='0.125';slider.value='0';slider.setAttribute('aria-label',c.label+' rear '+side+' arm angle');controls[side]={slider,readout};
           slider.oninput=()=>{const angle=Number(slider.value),choice='suspension:'+c.id;if(shapeSelect.value!==choice){shapeSelect.value=choice;shapeSelect.onchange();slider.value=String(angle);}const angles=Object.fromEntries(Object.entries(controls).map(([g,v])=>[g,Number(v.slider.value)]));renderer?.setAnimatedFrame?.(Suspension.pose(candidate,angles));readout.textContent=angle+'°'+(angle===0?' (neutral)':' (motion only)');};
           label.append(slider,readout);d.append(label);steeringControls.push({slider,readout});
           d.append(el('p',side+' wheel: '+Number((-m.droopStuds*8).toFixed(2))+' mm droop / '+Number((m.bumpStuds*8).toFixed(2))+' mm bump within the screened ±20° search cap.','note'));
         }
         for(const site of c.shockReview.sites){const p=site.nearestPair;d.append(el('p',p?site.side+' eye-site proposal: '+p.minSpanStuds+'–'+p.maxSpanStuds+' studs projected eye spacing; '+p.requiredStrokeStuds+' studs required stroke; '+Math.abs(p.lateralOffsetStuds)+' studs lateral offset still needs mounting hardware.':site.side+': no elevated free eye-site; bracket rejected by packaging/clearance.','note'));}
         d.append(el('p','No shock absorber installed. '+c.shockReview.reason,'note'));
       }
       d.append(el('p',s.scope+' Exports and nine-view comparison use neutral placements.','note'));report.append(d);
     }else if(suspensionError)report.append(el('p','Rear linkage integration unavailable: '+suspensionError+' — previous designs retained.','note'));
     if(combinedStudy){
       const s=combinedStudy.summary,d=el('details');d.open=true;d.append(el('summary','Generative design engine · coordinated steering and rear motion (v0.99)'),el('p','Orange front steering and teal independent rear arms move together. The three angle controls share one exact neutral chassis; separate swept front/rear longitudinal envelopes prove the accepted combinations do not cross. Unsprung only.','note'));
       concept.combinedStudy=s;
       const ms=combinedStudy.candidates.filter(c=>c.placements.length).map(c=>({id:c.id,label:c.label,placements:c.placements,ground:0}));
       if(ms.length){const v=Nine.evaluate(vehicleTarget,ms,source,prepared);concept.combinedNineView=v.summary;extra.push(...v.candidates);models.push(...ms);}
       for(const candidate of combinedStudy.candidates){const c=candidate.summary;d.append(el('strong',c.label));if(!candidate.placements.length){d.append(el('p',c.reason+' '+Object.entries(c.failures).map(([k,v])=>v+' × '+k).join(' · '),'note'));continue;}
         d.append(el('p',c.parts+' pieces · '+(c.config.dual?'Dual-bearing':'Single-bearing')+' kingpins · '+Number(c.separation.gapStuds.toFixed(2))+' studs positive longitudinal gap between the complete front and rear swept envelopes. '+c.retainedBodyModules+' stationary body modules retained; '+c.withheldBodyModules.length+' withheld.','note'));
         const controls={},ranges={front:c.motion.front,...c.motion.rear.sides};
         for(const side of ['front','left','right']){const m=ranges[side],label=el('label',side==='front'?'Front steering angle ':'Rear '+side+' arm angle '),slider=el('input'),readout=el('span','0° (neutral)');slider.type='range';slider.min=String(m.minDegrees);slider.max=String(m.maxDegrees);slider.step='0.125';slider.value='0';slider.setAttribute('aria-label',c.label+' '+side+' angle');controls[side]={slider,readout};
           slider.oninput=()=>{const angle=Number(slider.value),choice='combined:'+c.id;if(shapeSelect.value!==choice){shapeSelect.value=choice;shapeSelect.onchange();slider.value=String(angle);}const angles=Object.fromEntries(Object.entries(controls).map(([g,v])=>[g,Number(v.slider.value)]));renderer?.setAnimatedFrame?.(Combined.pose(candidate,angles));readout.textContent=angle+'°'+(angle===0?' (neutral)':' (motion preview only)');};
           label.append(slider,readout);d.append(label);steeringControls.push({slider,readout});
         }
       }d.append(el('p',s.scope+' All exports and nine-angle views use the actual neutral layout.','note'));report.append(d);
     }else if(combinedError)report.append(el('p','Coordinated motion unavailable: '+combinedError+' — previous designs retained.','note'));
     if(shockStudy){
       const s=shockStudy.summary,d=el('details');d.open=true;concept.shockStudy=s;d.append(el('summary','Generative design engine · source-bounded shock fit (v0.99)'),el('p','The 73129 shock has a reported nominal 1-stud stroke. The search requires 4.625–5.375 studs of eye-to-eye spacing throughout the accepted range; actual spring rate and specimen fit are not verified.','note'));
       const links=el('p'),cad=el('a','CAD eye spacing'),measure=el('a','Independent compression comparison');cad.href=s.evidence.cadSource;measure.href=s.evidence.compressionSource;cad.target=measure.target='_blank';cad.rel=measure.rel='noopener noreferrer';links.append(cad,el('span',' · '),measure);d.append(links);
       const ms=shockStudy.candidates.filter(c=>c.placements.length).map(c=>({id:c.id,label:c.label,placements:c.placements,ground:0}));
       if(ms.length){const v=Nine.evaluate(vehicleTarget,ms,source,prepared);concept.shockNineView=v.summary;extra.push(...v.candidates);models.push(...ms);}
       for(const candidate of shockStudy.candidates){const c=candidate.summary;d.append(el('strong',c.label));for(const r of c.results)d.append(el('p',r.side+': '+r.geometricPairs+' projected eye pairs; '+r.axialPlans+' real retained-axle stack layouts; '+r.trials+' screened. '+Object.entries(r.failures).map(([k,v])=>v+' × '+k).join(' · '),'note'));
         if(!candidate.placements.length){d.append(el('p','No shock added to inventory. '+c.reason,'note'));continue;}
         d.append(el('p',c.parts+' pieces · 2 nominal fitted shocks; independent rear movement, front stationary.','note'));
         const controls={};for(const side of ['left','right']){const m=c.motion.sides[side],label=el('label','Rear '+side+' shock motion '),slider=el('input'),readout=el('span','0° (neutral)');slider.type='range';slider.min=String(m.minDegrees);slider.max=String(m.maxDegrees);slider.step='0.125';slider.value='0';slider.setAttribute('aria-label',c.label+' '+side+' shock motion');controls[side]={slider,readout};
           slider.oninput=()=>{const angle=Number(slider.value),choice='shock:'+c.id;if(shapeSelect.value!==choice){shapeSelect.value=choice;shapeSelect.onchange();slider.value=String(angle);}renderer?.setAnimatedFrame?.(Shocks.pose(candidate,Object.fromEntries(Object.entries(controls).map(([g,v])=>[g,Number(v.slider.value)]))));readout.textContent=angle+'°'+(angle===0?' (neutral)':' (motion preview only)');};label.append(slider,readout);d.append(label);steeringControls.push({slider,readout});}
       }d.append(el('p',s.scope,'note'));report.append(d);
     }else if(shockError)report.append(el('p','Shock mounting study unavailable: '+shockError+' — unsprung designs retained.','note'));
     if(sprungStudy){
       const s=sprungStudy.summary,d=el('details');d.open=true;concept.sprungStudy=s;d.append(el('summary','Generative design engine · spring-aware chassis (v1.00)'),el('p','Replans rear bearing support, keyed rocker, upper mounting tower and actual spring geometry together. The rear-drive bay is reserved for suspension in any accepted alternative; the front wheels remain stationary.','note'));
       const ms=sprungStudy.candidates.filter(c=>c.placements.length).map(c=>({id:c.id,label:c.label,placements:c.placements,ground:0}));
       if(ms.length){const v=Nine.evaluate(vehicleTarget,ms,source,prepared);concept.sprungNineView=v.summary;extra.push(...v.candidates);models.push(...ms);}
       for(const candidate of sprungStudy.candidates){const c=candidate.summary;d.append(el('strong',c.label));
         for(const t of c.trials)d.append(el('p',t.config.width+'L chassis: '+(t.reason??((t.validFrames??0)+' valid frame layouts; '+(t.validArms??0)+' valid arm layouts; '+(t.validRockers??0)+' rocker configurations; '+(t.towers??0)+' pinned tower layouts; '+(t.neutralPairs??0)+' exact neutral mount trials; '+(t.fullTrials??0)+' continuous-motion trials.')),'note'));
         if(!candidate.placements.length){d.append(el('p','No springs installed. '+c.reason,'note'));continue;}
         d.append(el('p',c.parts+' parts · two real shock absorbers · '+c.rockers.length+' keyed rockers · neutral assembly only in export. Rear-drive reserved; no physical clearance guarantee.','note'));
         const controls={};for(const side of ['left','right']){const m=c.motion.sides[side],r=c.response[side],label=el('label','Rear '+side+' articulation '),slider=el('input'),readout=el('span','0° (neutral)');slider.type='range';slider.min=String(m.minDegrees);slider.max=String(m.maxDegrees);slider.step='0.125';slider.value='0';slider.setAttribute('aria-label',c.label+' '+side+' spring-aware motion');controls[side]={slider,readout};
           d.append(el('p',side+': '+m.droopStuds+' to +'+m.bumpStuds+' studs travel, '+r.bumpSpanStuds+'–'+r.droopSpanStuds+' stud shock span'+(m.nominalTangency?' · nominal tangency, physical tolerance unverified':'')+'.','note'));
           slider.oninput=()=>{const angle=Number(slider.value),choice='sprung:'+c.id;if(shapeSelect.value!==choice){shapeSelect.value=choice;shapeSelect.onchange();slider.value=String(angle);}renderer?.setAnimatedFrame?.(Sprung.pose(candidate,Object.fromEntries(Object.entries(controls).map(([g,v])=>[g,Number(v.slider.value)]))));readout.textContent=angle+'°'+(angle===0?' (neutral)':' (motion preview only)');};label.append(slider,readout);d.append(label);steeringControls.push({slider,readout});}
       }d.append(el('p',s.scope,'note'));report.append(d);
     }else if(sprungError)report.append(el('p','Spring-aware chassis unavailable: '+sprungError+' — earlier designs retained.','note'));
     if(sprungSteeringStudy){
       const s=sprungSteeringStudy.summary,d=el('details');d.open=true;concept.sprungSteeringStudy=s;d.append(el('summary','Generative design engine · coordinated steering and springs (v1.01)'),el('p','Three independent controls on one exact neutral chassis. Orange front linkage, teal rear swing arms and gold telescoping shocks. A full-length protected cross-section is searched within the rear-drive bay. A separate supported axle alternative may be available; no gearbox or wheel torque is established.','note'));
       const ms=sprungCandidates().filter(c=>c.placements.length).map(c=>({id:c.id,label:c.label,placements:c.placements,ground:0}));
       if(ms.length){const v=Nine.evaluate(vehicleTarget,ms,source,prepared);concept.sprungSteeringNineView=v.summary;extra.push(...v.candidates);models.push(...ms);}
       for(const candidate of sprungCandidates()){const c=candidate.summary;d.append(el('strong',c.label));
         if(!candidate.placements.length){d.append(el('p',c.reason+' '+Object.entries(c.failures).map(([r,n])=>n+' × '+r).join('; '),'note'));continue;}
         d.append(el('p',c.parts+' parts · four wheels · two shocks · '+c.separation.gapStuds+' stud separation of swept front/rear structures. Neutral export; nominal spring tangencies are not measured clearances.','note'));
         const sourceCheck=c.sourceShockDiagnostic;
         if(sourceCheck){const checks=Object.entries(sourceCheck).map(([side,e])=>side+': '+(e.rangeRetained?'full rigid-source sweep retained':'rigid-source sweep withheld')+' (source radius '+e.rigidRadiusStuds+'L vs nominal '+e.nominalRadiusStuds+'L; neutral eye spacing '+e.neutral.eyeSpanStuds.toFixed(3)+'L)'+(e.rangeRetained?'':' — '+(e.sourceSweep.reason||e.sourceSweep.negativeBlocker?.reason||e.sourceSweep.positiveBlocker?.reason||'full accepted travel not preserved')));
           d.append(el('p','LDraw piston and cylinder diagnostic: '+checks.join('; ')+'. Compressed spring wire and physical fit are unverified; normal rigid CAD export remains withheld.','note'));}
         if(c.sourceRearEvidence){const e=c.sourceRearEvidence,r=e.rear,diff=r.differential;d.append(el('p','Retained rear bevel pinion: '+e.baseParts+' → '+e.parts+' mapped pieces; 12T bevel pinion on the retained shaft, with two keyed stops. '+(r.gearOutputReplan?'Upstream gear pair moved '+r.gearOutputReplan.gearShiftStuds+'L while retaining all prior mates. ':'')+'Differential remains uninstalled: '+diff.clearFootprints+' clear footprints from '+diff.stationTrials+' trials; '+diff.nominalDualRouteOptions+' nominal dual routes. No actual bevel mesh or wheel torque.','note'));}
         if(c.sourceGearEvidence){const e=c.sourceGearEvidence,g=e.gear;d.append(el('p','Retained gear stage: '+e.baseParts+' → '+e.parts+' mapped pieces; two 16T gears at 2L pitch distance; nominal reverse 1:1 input-to-shaft rotation. Fully retained source spring and steering travel; no wheel torque, engine, actual tooth mesh or physical fit claim.','note'));}
         if(c.sourceDriveEvidence){const e=c.sourceDriveEvidence;d.append(el('p','Supported axle: '+e.baseParts+' → '+e.parts+' mapped pieces; '+e.shaft.bearingSpanStuds+'L bearing span; '+e.shaft.totalNominalFloatStuds+'L nominal axial float. Both source-checked spring intervals and the entire original body remain unchanged. No gearbox or wheel torque.','note'));}
         if(c.bodyEvidence){const e=c.bodyEvidence;d.append(el('p','Separate protected body: '+e.baseParts+' → '+e.parts+' actual mapped pieces; '+e.addedModules+' connected stationary modules; estimated hull score '+e.hullBefore.toFixed(2)+' → '+e.hullAfter.toFixed(2)+'. Entire parent-specific continuous steering, rear travel and rigid-source shock clearances retained. Not a completed exterior or a native CAD accepted model.','note'));}
         if(c.sourceRepair){const a=c.sourceRepair;
           if(c.config?.sourceReplanned){const before=a.originalRange,after=a.combinedRange;
             const ranges=['left','right'].map(side=>side+' '+before[side].minDegrees.toFixed(2)+'°…'+before[side].maxDegrees.toFixed(2)+'° → '+after[side].minDegrees.toFixed(2)+'°…'+after[side].maxDegrees.toFixed(2)+'°');
             d.append(el('p',(a.fullRangeRetained?'Full original travel retained. ':'Separate travel trade-off; original design retained. ')+'Source-aware tower and rocker search: '+a.towersScreened+' towers, '+a.fullTrials+' complete trials. Rear articulation '+ranges.join('; ')+'. Source checks cover rigid components, not spring wire or physical fit.','note'));
           }else if(a.status==='withheld')d.append(el('p','Source-aware alternate withheld: '+a.reason+'; original nominal study retained.','note'));
           else if(a.status==='rigid-source-travel-tradeoff'||a.status==='full-rigid-source-range-retained')d.append(el('p','A separate source-checked spring alternative is available in the design selector. This original nominal study is unchanged.','note'));
         }
         if(root.TechnicShockDiagnostic){const download=el('button','Download neutral shock geometry diagnostic'); download.type='button'; download.onclick=()=>{try{const exact=c.sourceRearEvidence?root.TechnicSourceRear.exportStudy(sprungSteeringStudy,sprungBodyStudy,sourceDriveStudy,sourceGearStudy,sourceRearStudy,c.id):c.sourceGearEvidence?root.TechnicSourceGear.exportStudy(sprungSteeringStudy,sprungBodyStudy,sourceDriveStudy,sourceGearStudy,c.id):c.sourceDriveEvidence?root.TechnicSourceDriveline.exportStudy(sprungSteeringStudy,sprungBodyStudy,sourceDriveStudy,c.id):c.bodyEvidence?root.TechnicSprungBody.exportStudy(sprungSteeringStudy,sprungBodyStudy,c.id):SprungSteering.exportStudy(sprungSteeringStudy,c.id),diagnostic=exact.sourceDiagnostic??root.TechnicShockDiagnostic.exportDiagnostic(exact.placements);root.download('DIAGNOSTIC-NOT-INVENTORY-'+c.id+'.ldr',diagnostic.ldr,'text/plain');say('Diagnostic only: rigid source components and estimated compressed coil. Do not use its component counts as parts inventory.');}catch(e){say(e.message,true);}};d.append(download,el('p','Separate geometry diagnostic for CAD review; the normal purchase inventory and native export remain unchanged.','note'));}
         const q=c.driveCorridor;if(!c.sourceDriveEvidence&&!c.sourceGearEvidence&&!c.sourceRearEvidence)d.append(el('p',q.status==='nominal-empty-shaft-corridor'?'Rear-drive bay: '+q.crossSectionStuds+' × '+q.crossSectionStuds+' × '+q.lengthStuds+' stud nominal protected shaft corridor with '+q.marginStuds+' stud margin. No verified drivetrain connection.':'Rear-drive bay remains reserved: '+q.reason,'note'));
         const controls={};for(const g of ['front','left','right',...((c.sourceGearEvidence||c.sourceRearEvidence)?['input']:[])]){const m=g==='input'?{minDegrees:0,maxDegrees:360}:g==='front'?c.motion.front:c.motion.rear.sides[g],label=el('label',g==='input'?'Nominal input gear rotation ':g==='front'?'Front steering ':'Rear '+g+' spring articulation '),slider=el('input'),readout=el('span','0° (neutral)');slider.type='range';slider.min=String(m.minDegrees);slider.max=String(m.maxDegrees);slider.step=c.config?.sourceReplanned?'any':'0.125';slider.value='0';slider.setAttribute('aria-label',c.label+' '+g+' coordinated sprung motion');controls[g]={slider,readout};
           // Preserve the other two controls when changing one angle.
           slider.oninput=()=>{const angle=Number(slider.value),choice='sprung-steering:'+c.id;if(shapeSelect.value!==choice){shapeSelect.value=choice;shapeSelect.onchange();slider.value=String(angle);}renderer?.setAnimatedFrame?.((c.sourceRearEvidence?root.TechnicSourceRear.pose:c.sourceGearEvidence?root.TechnicSourceGear.pose:SprungSteering.pose)(candidate,Object.fromEntries(Object.entries(controls).map(([g,v])=>[g,Number(v.slider.value)]))));readout.textContent=angle+'°'+(angle===0?' (neutral)':' (motion preview only)');};label.append(slider,readout);d.append(label);steeringControls.push({slider,readout});}
       }if(sourceRearStudy){concept.sourceRearStudy={schema:sourceRearStudy.schema,status:sourceRearStudy.status,candidates:sourceRearStudy.candidates.map(c=>c.summary),diagnostics:sourceRearStudy.diagnostics,physicalFitCertified:false};if(!sourceRearStudy.candidates.length&&sourceGearStudy?.candidates.length)d.append(el('p','Source rear pinion withheld: '+sourceRearStudy.diagnostics.map(q=>q.reason).join('; ')+'. Earlier gear stages retained.','note'));}else if(sourceRearError)d.append(el('p','Source rear pinion unavailable: '+sourceRearError,'note'));if(sourceGearStudy){concept.sourceGearStudy={schema:sourceGearStudy.schema,status:sourceGearStudy.status,candidates:sourceGearStudy.candidates.map(c=>c.summary),diagnostics:sourceGearStudy.diagnostics,physicalFitCertified:false};if(!sourceGearStudy.candidates.length&&sourceDriveStudy?.candidates.length)d.append(el('p','Source gear stage withheld: '+sourceGearStudy.diagnostics.map(q=>q.reason).join('; ')+'. Earlier axles retained.','note'));}else if(sourceGearError)d.append(el('p','Source gear stage unavailable: '+sourceGearError,'note'));if(sourceDriveStudy){concept.sourceDriveStudy={schema:sourceDriveStudy.schema,status:sourceDriveStudy.status,candidates:sourceDriveStudy.candidates.map(c=>c.summary),diagnostics:sourceDriveStudy.diagnostics,physicalFitCertified:false};if(!sourceDriveStudy.candidates.length&&sprungBodyStudy?.candidates.length)d.append(el('p','Source-supported axle withheld: '+sourceDriveStudy.diagnostics.map(q=>q.reason).join('; ')+'. Earlier bodies retained.','note'));}else if(sourceDriveError)d.append(el('p','Source-supported axle unavailable: '+sourceDriveError,'note'));if(sprungBodyStudy){concept.sprungBodyStudy={schema:sprungBodyStudy.schema,status:sprungBodyStudy.status,candidates:sprungBodyStudy.candidates.map(c=>c.summary),diagnostics:sprungBodyStudy.diagnostics,physicalFitCertified:false};if(!sprungBodyStudy.candidates.length)d.append(el('p','Protected sprung body withheld: '+sprungBodyStudy.diagnostics.map(x=>x.reason).join('; ')+'. Earlier models retained.','note'));}else if(sprungBodyError)d.append(el('p','Protected sprung body unavailable: '+sprungBodyError,'note'));d.append(el('p',s.scope,'note'));report.append(d);
     }else if(sprungSteeringError)report.append(el('p','Coordinated steering and springs unavailable: '+sprungSteeringError+' — earlier designs retained.','note'));
     if(drivelineStudy){
       const s=drivelineStudy.summary,d=el('details');d.open=true;concept.drivelineStudy=s;d.append(el('summary','Generative design engine · supported longitudinal driveshaft (v1.02)'),el('p','Purple identifies the actual axle, its two pinned bearing beams and keyed stops. The full earlier steering and spring motion remains available. The shaft ends are not yet coupled to a gearbox, differential or wheels.','note'));
       const ms=drivelineStudy.candidates.filter(c=>c.placements.length).map(c=>({id:c.id,label:c.label,placements:c.placements,ground:0}));
       if(ms.length){const v=Nine.evaluate(vehicleTarget,ms,source,prepared);concept.drivelineNineView=v.summary;extra.push(...v.candidates);models.push(...ms);}
       for(const candidate of drivelineStudy.candidates){const c=candidate.summary;d.append(el('strong',c.label));
         if(!candidate.placements.length){d.append(el('p',c.reason+' — '+c.stations+' bearing options; '+c.attempts+' full layout trials.','note'));continue;}
         d.append(el('p',c.parts+' parts · '+c.shaftLengthStuds+'L axle · '+c.bearingSpanStuds+'L bearing span · '+c.sweptClearanceStuds+' stud conservative separation from previous moving envelopes · '+c.totalNominalFloatStuds+' stud nominal axial float (assumes bush grip).','note'));
         if(c.relocation)d.append(el('p','Rear crossmember moved below its rail anchor layer, preserving exact original pin mates.','note'));
         if(!c.shaftInsideRearBayCrossSection)d.append(el('p','The path spans the rear-drive bay longitudinally but sits outside its original cross-section; the spring reservation stays protected.','note'));
         if(c.transmissionReallocated)d.append(el('p','Transmission reservation shortened by '+c.transmissionReallocated.removedLengthStuds+' studs to accommodate the shaft module.','note'));
         d.append(el('p',c.interfaces.map(q=>q.role+': '+q.guaranteedExposedKeyStuds+'L exposed axle, uncoupled'+(q.couplingPocket.status==='withheld'?' · future coupling pocket withheld':' · nominal 0.5L coupling pocket reserved')).join(' · '),'note'));
         const controls={};for(const g of ['front','left','right',...((c.sourceGearEvidence||c.sourceRearEvidence)?['input']:[])]){const m=g==='input'?{minDegrees:0,maxDegrees:360}:g==='front'?c.motion.front:c.motion.rear.sides[g],label=el('label',g==='input'?'Nominal input gear rotation ':g==='front'?'Front steering ':'Rear '+g+' spring articulation '),slider=el('input'),readout=el('span','0° (neutral)');slider.type='range';slider.min=String(m.minDegrees);slider.max=String(m.maxDegrees);slider.step='0.125';slider.value='0';slider.setAttribute('aria-label',c.label+' '+g+' motion');controls[g]={slider,readout};
           slider.oninput=()=>{const angle=Number(slider.value),choice='driveline:'+c.id;if(shapeSelect.value!==choice){shapeSelect.value=choice;shapeSelect.onchange();slider.value=String(angle);}renderer?.setAnimatedFrame?.(Driveline.pose(candidate,Object.fromEntries(Object.entries(controls).map(([g,v])=>[g,Number(v.slider.value)]))));readout.textContent=angle+'°'+(angle===0?' (neutral)':' (motion preview only)');};label.append(slider,readout);d.append(label);steeringControls.push({slider,readout});}
       }d.append(el('p',s.scope,'note'));report.append(d);
     }else if(drivelineError)report.append(el('p','Supported driveline unavailable: '+drivelineError+' — earlier designs retained.','note'));
     if(gearStudy){
       const s=gearStudy.summary,d=el('details');d.open=true;concept.gearStudy=s;d.append(el('summary','Generative design engine · retained spur gear stage (v1.03)'),el('p','Blue: pinned input shaft, frame, 16T gears and stops; purple: extended longitudinal shaft. Nominal 1:1 reversal; the engine and wheels are not coupled.','note'));
       const ms=gearStudy.candidates.filter(c=>c.placements.length).map(c=>({id:c.id,label:c.label,placements:c.placements,ground:0}));
       if(ms.length){const v=Nine.evaluate(vehicleTarget,ms,source,prepared);concept.gearNineView=v.summary;extra.push(...v.candidates);models.push(...ms);}
       for(const candidate of gearStudy.candidates){const c=candidate.summary;d.append(el('strong',c.label));
         if(!candidate.placements.length){d.append(el('p',c.reason+' — '+c.frames+' frame trials; '+c.attempts+' assembly trials.','note'));continue;}
         d.append(el('p',c.parts+' parts · two real 16T gears · '+c.inputBearingSpanStuds+'L input bearing span · '+c.mainBearingSpanStuds+'L main bearing span · '+c.gearOverhangStuds+'L input gear overhang · minimum '+c.minimumAxialFaceOverlapStuds+'L nominal gear face overlap under bounded float · '+c.sweptClearanceStuds+' stud swept separation.','note'));
         d.append(el('p',c.phase.trial.framesTested+' sampled tooth phases across one tooth period without modeled overlap; this is not a physical mesh or torque test. Input and rear keys remain exposed: '+c.inputExposedKeyStuds+'L / '+c.rearExposedKeyStuds+'L.','note'));
         const controls={};for(const g of ['front','left','right','input']){const m=g==='front'?c.motion.front:g==='input'?{minDegrees:0,maxDegrees:360}:c.motion.rear.sides[g],label=el('label',g==='front'?'Front steering ':g==='input'?'Gear input rotation ':'Rear '+g+' spring articulation '),slider=el('input'),readout=el('span','0° (neutral)');slider.type='range';slider.min=String(m.minDegrees);slider.max=String(m.maxDegrees);slider.step=g==='input'?'0.5':'0.125';slider.value='0';slider.setAttribute('aria-label',c.label+' '+g+' motion');controls[g]={slider,readout};
           slider.oninput=()=>{const angle=Number(slider.value),choice='gear-transmission:'+c.id;if(shapeSelect.value!==choice){shapeSelect.value=choice;shapeSelect.onchange();slider.value=String(angle);}renderer?.setAnimatedFrame?.(GearTrain.pose(candidate,Object.fromEntries(Object.entries(controls).map(([k,v])=>[k,Number(v.slider.value)]))));readout.textContent=angle+'° (nominal preview)';};label.append(slider,readout);d.append(label);steeringControls.push({slider,readout});}
       }d.append(el('p',s.scope,'note'));report.append(d);
     }else if(gearError)report.append(el('p','Retained gear stage unavailable: '+gearError+' — earlier designs retained.','note'));
     if(rearDriveStudy){
       const s=rearDriveStudy.summary,d=el('details');d.open=true;concept.rearDriveStudy=s;d.append(el('summary','Generative design engine · rear differential packaging and pinion (v1.04)'),el('p','Orange identifies the installed retained 12T rear bevel pinion. The differential and both articulated wheel-drive shafts are proposals only and do not appear in the parts inventory.','note'));
       const ms=rearDriveStudy.candidates.filter(c=>c.placements.length).map(c=>({id:c.id,label:c.label,placements:c.placements,ground:0}));
       if(ms.length){const v=Nine.evaluate(vehicleTarget,ms,source,prepared);concept.rearDriveNineView=v.summary;extra.push(...v.candidates);models.push(...ms);}
       for(const candidate of rearDriveStudy.candidates){const c=candidate.summary;d.append(el('strong',c.label));
         if(!candidate.placements.length){d.append(el('p',c.reason+' — '+c.attempts+' pinion trials.','note'));continue;}
         d.append(el('p',c.parts+' parts · real 12T bevel pinion with two keyed retaining stops · '+c.minimumSweptClearanceStuds+' stud new hardware clearance from previous moving envelopes.'+(c.shaftReplan?' The longitudinal axle was lengthened while preserving all exact previous mates.':''),'note'));
         const diff=c.differential;d.append(el('p',diff.stationTrials+' differential footprint trials · '+diff.clearFootprints+' clear footprints · '+diff.nominalDualRouteOptions+' provisional dual routes. Differential and wheel torque withheld.','note'));
         for(const w of diff.wheelInterfaces){const added=w.options.flatMap(q=>q.addedContacts||[]),hosts=[...new Set(added.map(q=>q.host))];d.append(el('p',w.side+' wheel: '+w.availableKeyStuds+'L exposed inboard axle; '+w.options.length+' catalogue axle lengths screened. '+w.reason+(hosts.length?' Conflicting new bores: '+hosts.join(', ')+'.':''),'note'));}
         const best=diff.stations[0];if(best){d.append(el('p','Least-conflicted footprint: '+best.centre.join(', ')+' studs; '+(best.blockers.length?'blocked by '+best.blockers.join(', '):'nominal envelope clear; mounting and tooth mesh remain unverified')+'.','note'));for(const r of best.routes)d.append(el('p',r.side+' half-shaft: '+(r.maxJointAngleDegrees==null?'axis unavailable':r.maxJointAngleDegrees+'° maximum bend / '+r.spanVariationStuds+'L span change')+'; '+r.reasons.join('; ')+'.','note'));}
         const controls={};for(const g of ['front','left','right','input']){const m=g==='front'?c.motion.front:g==='input'?{minDegrees:0,maxDegrees:360}:c.motion.rear.sides[g],label=el('label',g==='front'?'Front steering ':g==='input'?'Gear input / rear pinion rotation ':'Rear '+g+' spring articulation '),slider=el('input'),readout=el('span','0° (neutral)');slider.type='range';slider.min=String(m.minDegrees);slider.max=String(m.maxDegrees);slider.step=g==='input'?'0.5':'0.125';slider.value='0';slider.setAttribute('aria-label',c.label+' '+g+' motion');controls[g]={slider,readout};
           slider.oninput=()=>{const angle=Number(slider.value),choice='rear-drive:'+c.id;if(shapeSelect.value!==choice){shapeSelect.value=choice;shapeSelect.onchange();slider.value=String(angle);}renderer?.setAnimatedFrame?.(RearDrive.pose(candidate,Object.fromEntries(Object.entries(controls).map(([k,v])=>[k,Number(v.slider.value)]))));readout.textContent=angle+'° (nominal preview)';};label.append(slider,readout);d.append(label);steeringControls.push({slider,readout});}
       }d.append(el('p',s.scope,'note'));report.append(d);
     }else if(rearDriveError)report.append(el('p','Rear drive unavailable: '+rearDriveError+' — earlier designs retained.','note'));
     if(root.TechnicGearedSwing){
       const study=root.TechnicGearedSwing.generate(),a=study.summary,d=el('details');d.append(el('summary','Geared swing-arm research · v1.60'));
       if(a.status==='nominal-coaxial-geared-carrier'){
         const fit=root.TechnicGearedSwing.assessTarget(a,vehicleTarget);
         d.append(el('p',a.partCount+' mapped pieces; coaxial pivot and input axle, equal 16T spur gears and a separate supported wheel axle. ±'+a.range.maxDegrees+'° nominal continuous rigid carrier sweep; ±'+a.wheelCentreTravelStuds+'L wheel centre travel. Independent wheel and carrier angles are coupled through the relative tooth rotation. No telescoping half-shaft required.'));
         if(fit.status!=='unavailable')d.append(el('p','Current target width '+fit.targetWidthStuds+'L; two disjoint mirrored assemblies alone require at least '+fit.minimumDisjointMirroredWidthStuds+'L. '+(fit.status==='withheld-width'?'Withheld: insufficient width.':'Width-only screen; differential, attachment and complete vehicle clearance are not established.'),'note'));
         d.append(el('p','Separate research assembly, not added to the car inventory. No springs, differential, tested axial float, actual tooth clearance, instruction sequence or physical certification.','note'));
         const btn=el('button','Download geared carrier neutral CAD study');btn.type='button';btn.onclick=()=>root.download('geared-swing-carrier.json',JSON.stringify(study,null,2),'application/json');d.append(btn);
       }else d.append(el('p','Study withheld: '+a.reason,'note'));
       report.append(d);
     }
     if(root.TechnicPairedSwing){
       const d=el('details');d.append(el('summary','Paired compact geared carriers · v1.61'));
       const wheel=concept.wheelProposal,track=wheel?.centres?.length===4?Math.max(...wheel.centres.map(c=>c[2]))-Math.min(...wheel.centres.map(c=>c[2])):null;
       const alternatives=root.TechnicPairedSwing.search({wheelDiameterMm:wheel?.diameterMm,widthStuds:vehicleTarget.dimensions.widthStuds,wheelCentreTrackStuds:track});
       d.append(el('p','Two independently articulating coaxial gear carriers on a pinned cradle. Each side has four keyed cage ties, two input carrier bearings and two wheel-axle bearings; separate common stationary input support. The central bay is reserved, not a differential.'));
       if(alternatives.status==='unavailable')d.append(el('p','Available only for the mapped 56 and 81.6 mm wheel packages with known target track.','note'));
       else {
         for(const candidate of alternatives.candidates){const s=candidate.summary,f=candidate.fit;
           if(!candidate.placements.length){d.append(el('p','Mechanism withheld: '+f.reasons.join('; '),'note'));continue;}
           d.append(el('p',s.centralBayStuds[2]+'L central bay · '+s.widthStuds+'L total width · '+s.wheelCentreTrackStuds+'L track · '+(f.status==='packaging-only'?'packaging option only':f.reasons.join('; '))+'.','note'));
           const btn=el('button','Download '+s.centralBayStuds[2]+'L-bay paired CAD research study');btn.type='button';btn.onclick=()=>root.download('paired-geared-carriers-'+s.wheelDiameterMm+'-'+s.shift+'.json',JSON.stringify(candidate,null,2),'application/json');d.append(btn);
         }
         d.append(el('p',(alternatives.selected===null?'No matching track, width and provisional bay; vehicle model unchanged.':'Matched a width/track option only; vehicle model unchanged.')+' For each retained research assembly: 108 mapped parts, continuous nominal ±20° travel per side, source-bounds empty central volume. No actual differential, spring, tested axial float, assembly sequence, complete chassis integration or physical certification.','note'));
       }
       report.append(d);
     }
     if(root.TechnicDifferentialDiagnostic&&[56,81.6].includes(concept.wheelProposal?.diameterMm)){
       const d=el('details'),a=root.TechnicDifferentialDiagnostic.generate({wheelDiameterMm:concept.wheelProposal.diameterMm});d.append(el('summary','Source differential output interfaces · v1.62'));
       if(a.status==='neutral-source-key-access-diagnostic'){const s=a.summary;
         d.append(el('p',s.retainedCradleParts+' mapped cradle parts plus seven explicit source differential components. Longer separate input shafts enter the actual keyed side gears; neutral sampled key overlap '+s.seat.map(q=>q.side+' '+(q.nominalKeyOverlapLdu/20).toFixed(3)+'L').join(', ')+'. The diagnostic requires '+s.widthStuds+'L total width and '+s.wheelCentreTrackStuds+'L track; it is a separate research assembly, not a vehicle fit.'));
         d.append(el('p','Full axial range withheld: minimum sampled key overlap at the hard-stop limits is '+s.seat.map(q=>q.side+' '+(q.hardStopMinimumKeyOverlapLdu/20).toFixed(3)+'L').join(', ')+'. The bounded ±0.02L diagnostic subset is not the full mechanical travel. No internal tooth, pinion, load, complete vehicle, assembly access or physical certification.','note'));
         const btn=el('button','Download neutral source differential diagnostic (LDraw)');btn.type='button';btn.onclick=()=>root.download('differential-interface-diagnostic.ldr',a.ldr,'text/plain');d.append(btn);
       }else d.append(el('p','Withheld: '+a.reason,'note'));
       report.append(d);
     }
     if(root.TechnicDifferentialDiagnostic&&[56,81.6].includes(concept.wheelProposal?.diameterMm)){
       const d=el('details'),a=root.TechnicDifferentialDiagnostic.generateRetained({wheelDiameterMm:concept.wheelProposal.diameterMm});d.append(el('summary','Coupled differential axial retention · v1.63'));
       if(a.status==='retained-source-key-range-diagnostic'){const s=a.summary,e=s.axialSearchEvidence;
         d.append(el('p',e.tested+' collar-stack combinations screened; '+e.feasible+' pass the provisional sampled source interface policy. Selected '+s.diagnosticPieceCount+'-component diagnostic retains at least '+s.seat.map(q=>q.side+' '+(q.hardStopMinimumKeyOverlapLdu/20).toFixed(3)+'L').join(', ')+' keyed overlap across the full coupled case/output hard-stop range.'));
         d.append(el('p','Minimum source-sampled blind-stop gap '+Math.min(...s.seat.map(q=>q.hardStopSampledBottomGapLdu))/20+'L; full shaft rectangle leaves '+e.proof.minimumCavityFreedomLdu/20+'L cavity freedom. Nominal clearance only, selected half-LDU collar settings require actual tolerances and physical testing. Wider separate research assembly; internal mesh, pinion, carrier axial running fit, spring, full vehicle and physical certification withheld.','note'));
         const btn=el('button','Download retained output interface diagnostic (LDraw)');btn.type='button';btn.onclick=()=>root.download('retained-differential-interface-diagnostic.ldr',a.ldr,'text/plain');d.append(btn);
       }else d.append(el('p','Withheld: '+a.reason,'note'));
       report.append(d);
     }
     if(root.TechnicDifferentialPinionProfile&&[56,81.6].includes(concept.wheelProposal?.diameterMm)){
       const p=root.TechnicDifferentialPinionProfile,d=el('details'),b=p.bestNeutral,f=p.bestFull;
       d.append(el('summary','Perpendicular source gear research · v1.64'));
       d.append(el('p',p.candidateCount+' crown/pinion positions and phase settings screened on both crown faces, across '+p.initialPoseCount+' finite source-pose samples. '+p.neutralPassingCandidates+' meet the provisional nominal sample policy; '+p.fullSamplePassingCandidates+' meet all sampled hard-stop positions.'));
       d.append(el('p','Best neutral study: pinion centre '+b.xLdu+' LDU from the differential axis, lateral position of the input axis '+b.zLdu+' LDU, phase '+b.phaseDeg+'°. Complete sampled range has '+f.full.failedPoses+' failed poses even in the highest-ranked full-range study. A surface intersection or missing proximity witness withholds the candidate; proximity is not verified tooth contact.','note'));
       const btn=el('button','Download unsupported two-gear source study (LDraw)');btn.type='button';btn.onclick=()=>root.download('unsupported-perpendicular-source-gears.ldr',['0 Technic Design Lab — unsupported gear source diagnostic only','0 No assembly, measured tooth mesh or physical fit.','0 LDraw 65413 Philippe Hurbain; 32270 Marc Klein; CC BY 4.0.',...p.coupon.map(r=>'1 '+[r.colour,...r.position,...r.matrix,r.modelId+'.dat'].join(' '))].join('\n')+'\n','text/plain');d.append(btn);
       report.append(d);
     }
     if(root.TechnicDifferentialDiagnostic?.generateShifted&&[56,81.6].includes(concept.wheelProposal?.diameterMm)){
       const d=el('details'),a=root.TechnicDifferentialDiagnostic.generateShifted({wheelDiameterMm:concept.wheelProposal.diameterMm});d.append(el('summary','Translated differential retention and source gear window · v1.65'));
       if(a.status==='shifted-source-mesh-window-diagnostic'){
         const s=a.summary,e=s.shiftedMeshWindowEvidence,m=e.mesh;
         d.append(el('p','Translated both real output shafts and two collar faces by '+e.translationLdu+' LDU, preserving all previous key depths and carrier ranges. '+s.axialSearchEvidence.tested+' competing arrangements; '+s.axialSearchEvidence.feasible+' pass the finite source-window screen.'));
         d.append(el('p',m.finitePoseCount+' finite source samples across actual case travel '+m.caseRangeLdu.join('–')+' LDU and proposed pinion range '+m.pinionXRangeLdu.join('–')+' LDU; '+e.cycle.poseCount+' additional paired-cycle samples at four corners and neutral. Pinion remains uninstalled; continuous mesh, supported shaft fit, tolerances, torque and physical buildability are unverified.','note'));
         const btn=el('button','Download translated output-interface diagnostic (LDraw)');btn.type='button';btn.onclick=()=>root.download('translated-differential-retention-diagnostic.ldr',a.ldr,'text/plain');d.append(btn);
       }else d.append(el('p','Withheld: '+a.reason,'note'));
       report.append(d);
     }
     if(root.TechnicDifferentialInput&&[56,81.6].includes(concept.wheelProposal?.diameterMm)){
       const d=el('details'),a=root.TechnicDifferentialInput.generate({wheelDiameterMm:concept.wheelProposal.diameterMm});d.append(el('summary','Source-supported perpendicular pinion · v1.66'));
       if(a.status==='nominal-supported-source-pinion-diagnostic'){
         const s=a.summary;d.append(el('p',s.parts+' mapped components and seven source differential parts; '+a.attempts.filter(q=>q.ok).length+'/'+a.attempts.length+' pinned support arrangements survived. Actual 8L stopped shaft seats in two independently pinned bearing positions, with a keyed 12T input and three retaining bushes.'));
         d.append(el('p','Exact nominal shaft and pinion-relative hard stops each '+s.shaftTravelLdu.join(' to ')+' LDU; combined pinion centres '+s.absolutePinionCentreRangeLdu.join('–')+' LDU within the previous finite source window. Fixed support and prior carrier geometry pass the nominal checks. Tight 0.1 mm individual gaps are not measured tolerances; continuous tooth mesh, differential internal spin, mechanical performance, instruction sequence and physical fit remain unverified.','note'));
         const btn=el('button','Download supported neutral pinion diagnostic (LDraw)');btn.type='button';btn.onclick=()=>root.download('supported-source-pinion-diagnostic.ldr',a.ldr,'text/plain');d.append(btn);
       }else d.append(el('p','Withheld: '+a.reason,'note'));
       report.append(d);
     }
     if(root.TechnicDifferentialInternalMotion&&[56,81.6].includes(concept.wheelProposal?.diameterMm)){
       const study=root.TechnicDifferentialInternalMotion,r=study.report(),d=el('details');d.append(el('summary','Internal differential motion · v1.67 (withheld)'));
       d.append(el('p','Ideal unequal wheel rotation: case angle is the average of both output angles; the three planets rotate oppositely to their local side bevels. '+r.phaseSearch.totalPairSamples+' phase-search gear-pair samples and '+r.fullCycle.gearPairSamples+' full-revolution gear-pair samples; '+r.fullCycle.failedToothPoses+'/'+r.fullCycle.poses+' relative poses have an intended tooth-pair obstruction or missing witness.','note'));
       d.append(el('p','Rotating output-key probes: '+r.shaftEvidence.map(q=>(q.nativeSign<0?'negative':'positive')+' side '+q.blockedRayPoses+'/'+q.rayPoses+' blocked near-edge probe poses, '+q.blockedCoreRayPoses+' blocked core probe poses').join('; ')+'. Source surface observations are not a physical jam or a tolerance measurement. The drive remains withheld.','note'));
       for(const key of ['neutral','firstObstruction']){const c=study.coupon(key),btn=el('button',(key==='neutral'?'Download neutral internal coupon':'Download obstructed '+c.relativeRotationDeg+'° research coupon')+' (LDraw)');btn.type='button';btn.onclick=()=>root.download('internal-differential-'+key+'.ldr',c.ldr,'text/plain');d.append(btn);}
       report.append(d);
     }
     if(root.TechnicRearArchitecturePortfolio&&vehicleTarget&&sourcePlan&&packageStudy){const api=root.TechnicRearArchitecturePortfolio,d=el('details'),result=el('div'),button=el('button','Compare complete rear architectures');button.type='button';d.append(el('summary','Coordinated rear architecture portfolio · v1.98'),el('p','Compare exact-track rigid, common-bump and split-rail research against this reconstructed vehicle, not just an isolated axle. Existing chassis, wheel centres and body target stay unchanged.','note'),button,result);
       button.onclick=()=>{try{const r=api.assess(vehicleTarget,sourcePlan,packageStudy);result.replaceChildren(el('p',r.reason,'note'));if(!r.sourceModels.length)return;result.append(el('p',r.sourceModels.length+' exact source-qualified architectures; '+r.rows.length+' package/frame/orientation comparisons; '+r.frontier.length+' non-dominated research alternatives. Provisional '+r.provisionalStaticGroundReserveStuds+'L static ground reservation; protected mechanism and cabin zones, wheel-arch reservations, source hull and existing frame graph all compared. None are installed or physically approved.'));
       const save=el('button','Download rear architecture comparison (JSON research)');save.type='button';save.onclick=()=>root.download('rear-architecture-portfolio-research.json',JSON.stringify(r,null,2),'application/json');result.append(save);
       for(const row of r.rows.filter(x=>r.frontier.includes(x.id))){const detail=el('details'),impact=row.dependencyImpact,heading=(row.kind==='common-bump'?'Common-bump '+row.candidate.split('/').at(-1)+'L arm':row.kind==='split-rail'?'Split rails '+(row.candidate.endsWith('longitudinal')?'longitudinal':'vertical'):'Rigid axle '+row.candidate)+' · '+row.orientation+' · '+(row.frameId??'no frame');detail.append(el('summary',heading),el('p',row.records+' source records; '+row.sourcePoseCount+' frozen states; '+row.sourceGroundMarginLdu.toFixed(2)+' LDU minimum observed source ground margin. '+row.outsideHullPartIds.length+' outside-hull candidates; '+row.rearWheelBodyConflicts.pairs+' rear wheel reservation overlaps; '+row.protectedZoneConflicts.pairs+' protected bay overlaps; '+row.archExpansionTotalStuds.toFixed(2)+'L total conservative arch expansion demand. '+(row.pinionRetained?'Source pinion retained, drive unverified.':'No input pinion installed.'),'note'));if(impact){detail.append(el('p',impact.removedIds.length+' potentially conflicting original frame parts; '+impact.affectedOriginalMates+' affected mates; '+impact.retainedComponents+' hypothetical retained components; '+impact.distinctAdjacentPortCount+' disjoint adjacent free full-round-port pairs. No frame edited.','note'));if(impact.nearestAnchorDemands.length){const a=impact.nearestAnchorDemands[0];detail.append(el('p',a.framePart===null?'No parallel retained frame port for the closest fixed module site.':'Nearest nominal anchor demand: '+a.modulePart+' → '+a.framePart+' ('+a.nominalAdjacencyErrorStuds+'L positional adjacency error). This is a rebuild hint, not a fitted attachment.','note'));}else detail.append(el('p','No unoccupied full-depth round-hole attachment site on the fixed module topology. Redesign its mount.','note'));const overlay=el('button','Download conflicting target overlay (LDraw research)');overlay.type='button';overlay.onclick=()=>{try{const a=api.overlay(vehicleTarget,sourcePlan,packageStudy,row.id);root.download('rear-architecture-target-research.ldr',a.ldr,'text/plain');}catch(e){status.textContent='Overlay unavailable: '+e.message;}};detail.append(overlay);}detail.append(el('p',row.reasons.join(' '),'note'));result.append(detail);}
       }catch(e){result.replaceChildren(el('p','Rear architecture portfolio unavailable: '+e.message,'note'));}};report.append(d);}
     if(root.TechnicRearModulePackaging&&packageStudy&&[56,81.6].includes(concept.wheelProposal?.diameterMm)){
       const d=el('details');d.append(el('summary','Vehicle-specific rear module packaging · v1.68'));
       try{const x=root.TechnicRearModulePackaging,r=x.assess(vehicleTarget,concept,packageStudy);
         d.append(el('p',r.sourceParts+' source components · '+r.moduleWidthStuds+'L module width / '+r.targetWidthStuds+'L target width · '+r.moduleTrackStuds+'L module track. Front-facing and rear-facing input orientations aligned at the estimated rear axle midpoint and ride height.'));
         for(const c of r.candidates){const b=c.lateralBudget;d.append(el('p',(c.orientation==='toward-front'?'Input toward front':'Input toward rear')+' — '+c.status+'; '+c.minimumPerSideCompactionStuds+'L minimum per-side total compaction, '+b.remainingLateralSpaceBeyondCasePerSideStuds+'L inboard space beyond the conservative differential core, '+c.outsideHullPartIds.length+' non-wheel parts outside estimated hull; '+c.rearWheelNeighbours.pairs+' potential rear reservation intersections.'));
           d.append(el('p',c.reasons.join(' ')||'Geometry-only option; running drive and physical fit remain unverified.','note'));
           const frames=c.packageChecks.flatMap(p=>p.existingFrames);if(frames.length){const f=frames.slice().sort((a,b)=>a.dependencyImpact.conflictingOriginalParts-b.dependencyImpact.conflictingOriginalParts||a.potentialIntersections.pairs-b.potentialIntersections.pairs)[0],z=f.dependencyImpact;d.append(el('p','Least affected existing frame: '+f.frameId+'; '+z.conflictingOriginalParts+' overlapping original parts and '+z.affectedOriginalMates+' affected mates. Hypothetical removal would leave '+z.retainedComponents+' component(s); no frame parts actually removed.','note'));const btn=el('button','Download '+c.orientation+' placement overlay (LDraw)');btn.type='button';btn.onclick=()=>{try{const a=x.overlay(vehicleTarget,concept,packageStudy,c.id,f.frameId);root.download('rear-module-'+c.id+'-research-overlay.ldr',a.ldr,'text/plain');}catch(e){status.textContent='Overlay unavailable: '+e.message;}};d.append(btn);}
         }
         if(root.TechnicCompactRearCarrier){const x=root.TechnicCompactRearCarrier,c=x.search({wheelDiameterMm:r.wheelDiameterMm}),detail=el('details');detail.append(el('summary','Compact moving-carrier search · v1.69'));
           if(c.selected){const q=c.selected.summary,o=c.selected.options,f=x.fit(c,r.targetWidthStuds,r.candidates[0].transform.targetTrack);
             detail.append(el('p',c.accepted+' / '+c.tested+' arrangements survive nominal screens; '+q.partCount+' source components, '+q.widthStuds+'L total envelope and '+q.wheelTrackStuds+'L wheel track. Real '+o.inputLengthStuds+'L input, '+o.outputLengthStuds+'L output and '+o.tieLengthStuds+'L tie axles. Width reduced '+q.widthReductionStuds+'L; still '+f.minimumPerSideCompactionStuds+'L minimum per-side compaction for this target.'));
             detail.append(el('p','All '+q.retainedFixedMates+' previous fixed mates and both nominal ±20° intervals retained. Plate-face gear axial envelope overlap is not a measured tooth or running fit. This is lateral-only target comparison; complete vehicle, source solid sweep, shock, assembly sequence and differential motion remain withheld.','note'));
             const b=el('button','Download compact carrier research model (LDraw)');b.type='button';b.onclick=()=>root.download('compact-rear-carrier-research.ldr',c.diagnostic.ldr,'text/plain');detail.append(b);
           }else detail.append(el('p','No narrower carrier survived the nominal checks.','note'));d.append(detail);}
         if(root.TechnicArticulatedDriveSearch){const x=root.TechnicArticulatedDriveSearch,trackStuds=r.candidates[0].transform.targetTrack,a=x.assess({wheelDiameterMm:r.wheelDiameterMm,trackStuds}),detail=el('details'),labels={'universal-3l':'Double universal joint','cv-4.8':'Compact 4.8 mm CV','cv-8':'Larger 8 mm CV'};
           detail.append(el('summary','Articulated rear-drive route competition · v1.70'),el('p','Actual '+trackStuds+'L target track; ideal wheel travel ±'+a.verticalTravelEachWayStuds+'L. Real source joint, shaft and rim dimensions; no supported suspension or working plunge mechanism yet.','note'));
           for(const f of a.families){const label=labels[f.family]||f.family,q=f.selected;detail.append(el('p',label+' — '+f.pairedPartCombinations+' paired part combinations; '+(q?'geometry-route only, maximum ideal bend '+q.maximumBendDeg.toFixed(2)+'°, minimum geometric margin '+q.marginLdu.toFixed(2)+' LDU; required plunge up to '+Math.max(q.negative.requiredPlungeLdu,q.positive.requiredPlungeLdu).toFixed(2)+' LDU.':'withheld under current travel and retention reserves.')));
             if(q)for(const pose of ['neutral','bump']){const btn=el('button','Download '+label+' '+pose+' unsupported route (LDraw)');btn.type='button';btn.onclick=()=>{try{const model=x.routeDiagnostic({wheelDiameterMm:r.wheelDiameterMm,trackStuds,familyId:f.family,pose});root.download('articulated-'+f.family+'-'+pose+'-research.ldr',model.ldr,'text/plain');}catch(e){status.textContent='Articulated route unavailable: '+e.message;}};detail.append(btn);}
           }
           const evidence=root.TechnicArticulatedRouteSourceProfile;if(evidence)detail.append(el('p','Separate public synthetic source checks: '+evidence.cases.length+' neutral or raised-wheel snapshots; '+evidence.cases.filter(q=>q.counts['non-mating'].intersectingSourcePairs===0).length+' with no sampled non-mating surface intersection. Intended contacts, differential interface and actual motion remain unresolved. This is not a source sweep of your vehicle.','note'));
           for(const pose of ['neutral','bent']){const btn=el('button','Download '+pose+' joint family source coupon (LDraw)');btn.type='button';btn.onclick=()=>root.download('articulated-joints-'+pose+'-research.ldr',x.coupon(pose).ldr,'text/plain');detail.append(btn);}
           if(root.TechnicArticulatedSupportStations){const support=root.TechnicArticulatedSupportStations,station=el('details'),result=el('div'),btn=el('button','Search bearing and collar stations');btn.type='button';station.append(el('summary','Actual bearing and retention station search · v1.71'),el('p','The 2L notched axle interrupts the full keyed shaft profile. The stricter search requires 10 LDU of uninterrupted key engagement per socket and reserves real source bearing/collar thickness on candidate mounting grids.','note'),btn,result);
             btn.onclick=()=>{try{const options={wheelDiameterMm:r.wheelDiameterMm,trackStuds},a=support.assess(options),s=a.selected;result.replaceChildren(el('p',a.configurationsWithRoute+' / '+a.configurationsTested+' source station layouts retain a geometric route; '+a.configurationsWithTwoInboardCollars+' reserve both inboard collars.'));
               if(s){const q=s.selected;result.append(el('p','Selected '+q.id+' shaft combination; '+s.config.innerBearing+' / '+s.config.outerBearing+' bearing IDs; '+q.marginLdu.toFixed(2)+' LDU minimum geometric margin. Worst sampled round-bore radial gap '+q.negative.inner.support.sourceRadialGapLdu.toFixed(3)+' LDU; running clearance withheld.'));
                 for(const pose of ['neutral','bump']){const b=el('button','Download '+pose+' unmounted bearing station model (LDraw)');b.type='button';b.onclick=()=>{try{root.download('articulated-bearing-'+pose+'-research.ldr',support.diagnostic(options,pose).ldr,'text/plain');}catch(e){status.textContent='Bearing station research unavailable: '+e.message;}};result.append(b);}
               }else result.append(el('p','No double-universal route satisfies the stricter station and uninterrupted key requirements at this target wheel track. This does not rule out other architectures.','note'));
               const p=root.TechnicArticulatedSupportSourceProfile;if(p)result.append(el('p',p.cases.length+' separate synthetic source snapshots: '+p.cases.filter(q=>q.counts['new-non-mating'].intersectingSourcePairs===0).length+' without new sampled non-mating source intersections. The intended axle/round bore and collar contacts remain unresolved. No physical fit or mounting accepted.','note'));
             }catch(e){result.replaceChildren(el('p','Bearing station search unavailable: '+e.message,'note'));}};
             if(root.TechnicArticulatedStationaryCradle){const cradle=root.TechnicArticulatedStationaryCradle,detail2=el('details'),answer=el('div'),search=el('button','Search stationary cradle and input corridor');search.type='button';detail2.append(el('summary','Stationary keyed cradle co-design · v1.72'),el('p','Search actual cross-ended bearing and offset ties around the source case, full shaft key spans and a separately reserved input envelope. Not a mounted differential or chassis.','note'),search,answer);
               search.onclick=()=>{try{const options={wheelDiameterMm:r.wheelDiameterMm,trackStuds},a=cradle.assess(options),q=a.selected;answer.replaceChildren(el('p',a.candidates+' / '+a.attempts.length+' stationary cradle layouts meet the stated geometric screens.'));
                 if(q){answer.append(el('p',q.proof.nodes+' fixed keyed graph components; '+q.proof.edges+' geometric key interfaces; two independent cross-rail paths; '+q.marginLdu.toFixed(2)+' LDU minimum screened margin. Actual '+q.shortTies[0].lengthStuds+'L short and '+q.longTies[0].lengthStuds+'L long axles. Perpendicular input corridor reserved; no input installed.'));
                   for(const pose of ['neutral','bump','droop']){const b=el('button','Download '+pose+' stationary cradle research model (LDraw)');b.type='button';b.onclick=()=>{try{root.download('articulated-cradle-'+pose+'-research.ldr',cradle.diagnostic(options,pose).ldr,'text/plain');}catch(e){status.textContent='Cradle research unavailable: '+e.message;}};answer.append(b);}
                 }else answer.append(el('p','Withheld: no paired fully collared bearing and offset cradle survives at this target track. No substitute hardware is forced into the model.','note'));
                 const p=root.TechnicArticulatedCradleSourceProfile;if(p)answer.append(el('p',p.cases.length+' independent synthetic source snapshots: '+p.cases.filter(q=>!q.nonMatingIntersections.length).length+' without sampled non-mating source intersections. Intended key, shaft bearing and plate-face contact observations do not validate running fit, load or assembly.','note'));
                 answer.append(el('p','No physical fit, actual chassis attachment, suspension mounting, pinion support or building sequence accepted.','note'));
               }catch(e){answer.replaceChildren(el('p','Cradle search unavailable: '+e.message,'note'));}};
               if(root.TechnicArticulatedPinionBridge){const engine=root.TechnicArticulatedPinionBridge,d3=el('details'),out=el('div'),go=el('button','Search cradle-mounted input support');go.type='button';d3.append(el('summary','Cradle-mounted pinion bridge · v1.73'),el('p','Compare real orthogonal connectors, axle spacers and paired bridge beams while preserving the original pinion bearing and stop geometry. Symmetric layouts can intrude on the conservative rotating case envelope.','note'),go,out);
                 go.onclick=()=>{try{const options={wheelDiameterMm:r.wheelDiameterMm,trackStuds},a=engine.assess(options),q=a.selected;out.replaceChildren(el('p',a.candidates+' / '+a.attempts.length+' pinion-cradle configurations meet nominal and conservative source-bound screens.'));
                   if(q){out.append(el('p',q.stationary.partCount+' connected stationary parts / '+q.stationary.mateCount+' nominal mates; '+q.full.partCount+' connected parts / '+q.full.mateCount+' mates including the retained input shaft and stops. Adapter centres '+q.negativeAdapterZLdu+' / +'+q.positiveAdapterZLdu+' LDU. Minimum screened margin '+q.marginLdu.toFixed(2)+' LDU. Prior source pinion centre window '+q.retainedInput.absolutePinionCentreRangeLdu.join(' to ')+' LDU; actual running fit withheld.'));
                     for(const pose of ['neutral','bump','droop']){const b=el('button','Download '+pose+' pinion bridge research model (LDraw)');b.type='button';b.onclick=()=>{try{root.download('articulated-pinion-bridge-'+pose+'-research.ldr',engine.diagnostic(options,pose).ldr,'text/plain');}catch(e){status.textContent='Pinion bridge unavailable: '+e.message;}};out.append(b);}
                   }else out.append(el('p','Withheld: no supported pinion bridge survives at the target width. No hardware is added to the generated vehicle.','note'));
                   const p=root.TechnicArticulatedPinionBridgeSourceProfile;if(p)out.append(el('p',p.cases.length+' separate synthetic source snapshots; '+p.cases.filter(x=>!x.nonMatingIntersections.length).length+' without sampled non-mating surface intersections. Intended interfaces remain unresolved. No continuous running fit, suspension, chassis, instructions or physical fit established.','note'));
                 }catch(e){out.replaceChildren(el('p','Pinion bridge search unavailable: '+e.message,'note'));}};
                 if(root.TechnicArticulatedLinkPath){const link=root.TechnicArticulatedLinkPath,d4=el('details'),report4=el('div'),find4=el('button','Search parallel-link wheel path');find4.type='button';d4.append(el('summary','Circular suspension-path co-design · v1.74'),el('p','Real round-hole beam spans and paired ideal parallel links: the wheel moves inward on its arc while its axle remains parallel. Target anchor planes are not mounted.','note'),find4,report4);
                   find4.onclick=()=>{try{const o={wheelDiameterMm:r.wheelDiameterMm,trackStuds},a=link.assess(o),m=a.selected;report4.replaceChildren(el('p',a.candidates+' / '+a.attempts.length+' paired link/shaft configurations survive the ideal orbit and key-span screens.'));
                     if(m){report4.append(el('p',m.link.lengthStuds+'L source links; '+m.maximumInwardLdu.toFixed(3)+' LDU maximum inward wheel motion; '+m.maximumTrackReductionLdu.toFixed(3)+' LDU total track reduction; '+m.maximumBendDeg.toFixed(2)+'° maximum ideal bend; '+m.maximumPlungeLdu.toFixed(3)+' LDU resulting required plunge. Prior vertical-only route required '+Math.max(m.negative.priorIdealPlungeLdu,m.positive.priorIdealPlungeLdu).toFixed(3)+' LDU. No actual sliding mechanism or bracket attachment accepted.'));for(const [pose,y] of [['neutral',0],['bump',m.negative.orbit.verticalTravelEachWayLdu],['droop',-m.negative.orbit.verticalTravelEachWayLdu]]){const b=el('button','Download '+pose+' isolated link research coupon (LDraw)');b.type='button';b.onclick=()=>root.download('source-fourbar-'+pose+'-research.ldr',link.coupon(m.link.id,y).ldr,'text/plain');report4.append(b);}}
                     else report4.append(el('p','Withheld: no compatible pair of anchor targets and ideal keyed shaft routes at this track. No suspension installed.','note'));
                     const p=root.TechnicArticulatedLinkPathSourceProfile;if(p)report4.append(el('p',p.cases.length+' isolated source-link snapshots; '+p.cases.filter(x=>!x.nonMatingIntersections.length).length+' without observed non-mating surface intersections. Intended hinges and face contacts remain unresolved; no source running fit, actual mounts, springs or physical assembly.','note'));
                   }catch(e){report4.replaceChildren(el('p','Suspension path search unavailable: '+e.message,'note'));}};
                   if(root.TechnicArticulatedWheelBrackets){const engine5=root.TechnicArticulatedWheelBrackets,d5=el('details'),result5=el('div'),search5=el('button','Search retained moving wheel brackets');search5.type='button';d5.append(el('summary','Actual moving wheel hinge brackets · v1.75'),el('p','Co-design larger wheel shafts and bearing clearance before placing the real retained cross-key support towers. Existing narrow axle routes are not forced to accept the brackets.','note'),search5,result5);
                     search5.onclick=()=>{try{const o={wheelDiameterMm:r.wheelDiameterMm,trackStuds},a=engine5.assess(o),m=a.selected;result5.replaceChildren(el('p',a.candidates+' / '+a.attempts.length+' wheel-bracket configurations survive the nominal and conservative source-bound screens.'));
                       if(m){result5.append(el('p',m.partsPerWheel+' connected parts / '+m.nominalMatesPerWheel+' nominal keyed mates per wheel support; four round hinge ports per wheel, longitudinal planes aligned to the stationary cross-ended bearings. '+m.sourceMountMarginLdu.toFixed(2)+' LDU minimum new source-bound margin. Wheel shaft '+m.bridge.base.layout.selected.negative.outer.wheelAxleLengthStuds+'L; links and fixed brackets absent.'));for(const p of ['neutral','bump','droop']){const b=el('button','Download '+p+' retained moving bracket research model (LDraw)');b.type='button';b.onclick=()=>root.download('moving-wheel-brackets-'+p+'-research.ldr',engine5.diagnostic(o,p).ldr,'text/plain');result5.append(b);}}
                       else result5.append(el('p','Withheld: no supported paired bracket and axle route with sufficient wheel clearance at this track. No hardware is added to the model.','note'));
                       const p=root.TechnicArticulatedWheelBracketsSourceProfile;if(p)result5.append(el('p',p.cases.length+' separate synthetic finite vertical-pose source snapshots; '+p.cases.filter(x=>!x.nonMatingIntersections.length).length+' without observed non-mating source intersections. Circular link motion, linkage installation, fixed brackets, chassis, spring, wheel running fit and physical acceptance remain unresolved.','note'));
                     }catch(e){result5.replaceChildren(el('p','Moving bracket search unavailable: '+e.message,'note'));}};
                     if(root.TechnicArticulatedLinkedRear){const engine6=root.TechnicArticulatedLinkedRear,d6=el('details'),result6=el('div'),search6=el('button','Search complete linked rear assembly');search6.type='button';d6.append(el('summary','Actual linked rear suspension and axle orbit · v1.76'),el('p','Real fixed and moving hinge planes, longer retained source rails and paired links. The wheel centres follow the exact ideal link arc, including opposite-wheel bump/droop. Independent rear research assembly, not a chassis installation.','note'),search6,result6);
                       search6.onclick=()=>{try{const o={wheelDiameterMm:r.wheelDiameterMm,trackStuds},a=engine6.assess(o),m=a.selected;result6.replaceChildren(el('p',a.candidates+' / '+a.attempts.length+' complete linked configurations meet nominal and conservative source-bound screens.'));
                         if(m){result6.append(el('p',m.nominal.full.partCount+' connected nominal parts / '+m.nominal.full.mateCount+' mates including retained input; eight '+m.link.lengthStuds+'L links, sixteen pin hinges and actual '+m.fixed.longTies[0].lengthStuds+'L common rails. Inward wheel motion '+m.sourceBounds.maximumInwardLdu.toFixed(3)+' LDU, maximum ideal shaft plunge '+m.maximumPlungeLdu.toFixed(3)+' LDU. No functioning plunge joint, springs or continuous running fit.'));for(const p of engine6.poses){const b=el('button','Download '+p+' linked rear research model (LDraw)');b.type='button';b.onclick=()=>root.download('linked-rear-'+p+'-research.ldr',engine6.diagnostic(o,p).ldr,'text/plain');result6.append(b);}}
                         else result6.append(el('p','Withheld: no complete same-width linked assembly survives at this target. No module is inserted into the model.','note'));
                         const p=root.TechnicArticulatedLinkedRearSourceProfile;if(p)result6.append(el('p',p.cases.length+' separate synthetic complete circular-pose source snapshots; '+p.cases.filter(x=>!x.nonMatingIntersections.length).length+' without observed non-mating source intersections. Source contact, load, full motion, springs, chassis and physical acceptance remain unresolved.','note'));
                       }catch(e){result6.replaceChildren(el('p','Linked rear search unavailable: '+e.message,'note'));}};
                     if(root.TechnicArticulatedSprungRear){const e7=root.TechnicArticulatedSprungRear,d7=el('details'),out7=el('div'),button7=el('button','Search linked rigid shock mounts');button7.type='button';d7.append(el('summary','Linked rigid shock mount research · v1.77'),el('p','Actual keyed upper bridge and source shock eye spacing through the entire ideal wheel excursion. Real rigid piston/cylinder geometry only; compressed coils and spring force are not modelled.','note'),button7,out7);button7.onclick=()=>{try{const o={wheelDiameterMm:r.wheelDiameterMm,trackStuds},a=e7.assess(o),m=a.selected;out7.replaceChildren(el('p',a.candidates+' / '+a.attempts.length+' raised linked attachment configurations survive the stroke and rigid corridor screen.'));if(m){out7.append(el('p',m.nominal.partCount+' nominal connected components and '+m.nominal.mateCount+' expected mates; '+m.nominal.unresolvedNominalEyeWarnings+' unresolved nominal shock-eye intersection warnings. Eye span '+m.stroke.minimumLdu.toFixed(2)+'–'+m.stroke.maximumLdu.toFixed(2)+' LDU, '+m.stroke.requiredStrokeLdu.toFixed(2)+' LDU stroke. No accepted assembled shock or physical fit.','note'));for(const pose of e7.poses){const b=el('button','Download '+pose+' rigid shock research model (LDraw)');b.type='button';b.onclick=()=>root.download('linked-rigid-shocks-'+pose+'-research.ldr',e7.diagnostic(o,pose).ldr,'text/plain');out7.append(b);}}else out7.append(el('p','Withheld: no actual target-track shock attachment proposal. No hardware is installed.','note'));const p=root.TechnicArticulatedSprungRearSourceProfile;if(p)out7.append(el('p',p.cases.length+' selected synthetic finite source snapshots; '+p.cases.filter(x=>!x.nonMatingIntersections.length).length+' without observed non-mating intersections. No compressed coil, load, continuous source running, chassis or physical acceptance.','note'));}catch(e){out7.replaceChildren(el('p','Rigid shock research unavailable: '+e.message,'note'));}};d6.append(d7);}
                     if(root.TechnicCompactSwingRoute){const es=root.TechnicCompactSwingRoute,ds=el('details'),rs=el('div'),bs=el('button','Compare compact single-joint swing route');bs.type='button';ds.append(el('summary','Compact one-joint swing axle competitor · v1.78'),el('p','Alternative geometry for narrower tracks. Wheel tilt is inherent to this topology, not independent parallel-wheel suspension. No chassis mount, running fit or physical acceptance.','note'),bs,rs);bs.onclick=()=>{try{const o={wheelDiameterMm:r.wheelDiameterMm,trackStuds},a=es.assess(o),m=a.selected;rs.replaceChildren(el('p',a.rows.filter(x=>x.selected).length+' / '+a.rows.length+' source joint and support-tier combinations retain geometry options.'));if(m){rs.append(el('p',m.family+' · '+m.tier+' · '+m.maximumCamberDeg.toFixed(2)+'° maximum ideal wheel tilt, '+m.maximumInwardLdu.toFixed(2)+' LDU inward movement. No ideal shaft length change required. Neither bearing mounting nor retention under load is accepted.','note'));for(const pose of es.poses){const b=el('button','Download '+pose+' single-joint swing research model (LDraw)');b.type='button';b.onclick=()=>root.download('compact-swing-'+pose+'-research.ldr',es.diagnostic(o,pose).ldr,'text/plain');rs.append(b);}}else rs.append(el('p','Withheld: no paired single-joint source geometry survives this actual track and excursion.','note'));const p=root.TechnicCompactSwingRouteSourceProfile;if(p)rs.append(el('p',p.cases.length+' public synthetic complete finite source snapshots; '+p.cases.filter(x=>!x.nonMatingIntersections.length).length+' without observed non-mating intersections. No physical or continuous source running acceptance.','note'));}catch(e){rs.replaceChildren(el('p','Compact swing study unavailable: '+e.message,'note'));}};d6.append(ds);}
                     if(root.TechnicCompactSwingMount){const em=root.TechnicCompactSwingMount,dm=el('details'),rm=el('div'),bm=el('button','Search exact compact swing mounts');bm.type='button';dm.append(el('summary','Common-pivot rigid swing mount study · v1.79'),el('p','Real paired bent arms, aligned hinge pins, offset key rails and connected stationary cradle. This is a separate research assembly, not an installed suspension.','note'),bm,rm);bm.onclick=()=>{try{const o={wheelDiameterMm:r.wheelDiameterMm,trackStuds},a=em.assess(o),m=a.selected;rm.replaceChildren(el('p',a.candidates+' / '+a.attempts.length+' exact track mount configurations survive the nominal and conservative source screen.'));if(m){rm.append(el('p',m.nominal.partCount+' mounting components and '+m.nominal.mateCount+' nominal mates in one connected graph; '+m.sourceBounds.marginLdu.toFixed(2)+' LDU minimum conservative source gap. '+m.hardware.float.length+' unfilled axial gaps (retention under load unresolved).','note'));for(const pose of em.poses){const b=el('button','Download '+pose+' mounted swing research model (LDraw)');b.type='button';b.onclick=()=>root.download('compact-mounted-swing-'+pose+'-research.ldr',em.diagnostic(o,pose).ldr,'text/plain');rm.append(b);}}else rm.append(el('p','Withheld: no exact target-track mounted swing architecture survives. The target is not widened.','note'));const p=root.TechnicCompactSwingMountSourceProfile;if(p)rm.append(el('p',p.cases.length+' public synthetic finite full source snapshots; '+p.cases.filter(x=>!x.nonMatingIntersections.length).length+' without observed non-mating intersections. Source contacts, pinion, spring, chassis, continuous running and physical acceptance unresolved.','note'));const f=root.TechnicCompactMountFrontier;if(f){const exact=f.assess(o),ref=f.reference(o.wheelDiameterMm);rm.append(el('p','Parametric mount frontier · v1.94: '+exact.reason,'note'));if(exact.researchExportAvailable){for(const pose of f.poses){const b=el('button','Download '+pose+' exact parametric mount research (LDraw)');b.type='button';b.onclick=()=>root.download('compact-parametric-mount-'+pose+'-research.ldr',f.diagnostic(o,pose).ldr,'text/plain');rm.append(b);}}if(ref){const box=el('details');box.append(el('summary','Separate narrow mounting reference'),el('p',ref.fixture.trackStuds+' studs; '+ref.fixture.wheelDiameterMm+' mm wheels; ±'+ref.fixture.verticalTravelEachWayStuds+' studs research travel; '+ref.selected.trial.parts+' nominal mounting components and '+ref.selected.trial.mates+' expected mates. Five finite source poses have no observed non-mating intersections. Target geometry is unchanged.','note'));for(const pose of f.poses){const b=el('button','Download '+pose+' narrow reference mount (LDraw)');b.type='button';b.onclick=()=>root.download('compact-narrow-reference-'+ref.fixture.wheelDiameterMm+'-'+pose+'-research.ldr',f.diagnostic(ref.fixture,pose).ldr,'text/plain');box.append(b);}rm.append(box);}}
 const da=root.TechnicDirectAxleReview;if(da){const d=da.assess(o),box=el('details');box.append(el('summary','Exact-track rigid axle alternatives · v1.95'),el('p',d.nominalCandidates+' nominal alternatives; '+d.sourceCases.filter(x=>x.valid&&x.finiteClear).length+' of '+d.sourceCases.length+' exact independent source-screened alternatives. '+d.reason,'note'));for(const row of d.sourceCases){box.append(el('p',row.id+' · '+row.nominalParts+' source records / '+row.nominalMates+' nominal mates. '+row.reason+(row.nonMatingWitnesses?.length?' Observed: '+row.nonMatingWitnesses.join('; '):''),'note'));}if(d.researchExportAvailable){const m=d.selected;box.append(el('p','Selected rigid research: '+m.parts+' source records; '+m.sourcePoseCount+' frozen poses; '+m.minimumGroundMarginLdu.toFixed(2)+' LDU minimum static source ground margin; '+m.proposedWheelStopContacts+' proposed axial stop contacts. '+(m.pinionRetained?'Earlier supported pinion source geometry retained.':'No input bridge installed.'),'note'),el('p','Minimum full-key differential socket coverage '+m.minimumFullKeySocketOverlapLdu.join(' / ')+' LDU; axle-tip protrusions '+m.axleTipProtrusionLdu.join(' / ')+' LDU. No independent suspension, spring, running drive, assembly instructions, load or physical fit acceptance.','note'));for(const pose of da.poses){const button=el('button','Download '+pose+' source-bounded rigid axle research (LDraw)');button.type='button';button.onclick=()=>root.download('exact-rigid-axle-'+pose+'-research.ldr',da.diagnostic(o,pose).ldr,'text/plain');box.append(button);}}rm.append(box);}
 const cb=root.TechnicCommonBumpReview;if(cb){const d=cb.assess(o),box=el('details');box.append(el('summary','Dependent common-bump rear axle alternatives · v1.96'),el('p',d.qualified.length+' of '+d.nominalCandidates+' exact neutral-track common-bump alternatives with complete combined finite source screens. '+d.reason,'note'));for(const row of d.qualified){const arm=el('details');arm.append(el('summary',row.armLengthStuds+'-stud common-bump arm · '+row.records+' real source records'),el('p',row.sourcePoseCount+' combined frozen configurations; minimum actual static source ground margin '+row.minimumGroundLdu.toFixed(2)+' LDU; maximum longitudinal wheel-centre arc excursion '+row.maximumArcShiftLdu.toFixed(2)+' LDU; '+row.mates+' nominal mates. Longer arms consume more longitudinal space. No independent suspension, spring, prop shaft, running drive or physical validation.','note'));for(const [pose,axial] of [['neutral','neutral'],['bump','stop-outer-7'],['droop','stop-0']]){const button=el('button','Download '+row.armLengthStuds+'L '+pose+' / '+axial+' common-bump source research (LDraw)');button.type='button';button.onclick=()=>root.download('common-bump-'+row.armLengthStuds+'-'+pose+'-'+axial+'-research.ldr',cb.diagnostic(o,row.id,pose,axial).ldr,'text/plain');arm.append(button);}box.append(arm);}rm.append(box);}
 const sr=root.TechnicCompactSplitRailReview;if(sr){const d=sr.assess(o),box=el('details');box.append(el('summary','Exact narrow split-rail research · v1.97'),el('p',d.reason,'note'));if(d.researchExportAvailable){box.append(el('p',d.qualified.length+' source-screened support orientations; '+d.qualified.reduce((n,x)=>n+x.sourcePoseCount,0)+' combined frozen source configurations. '+d.selected.orientation+' offers the better static source ground margin, but consumes different longitudinal space. None are normal assembly candidates.','note'));for(const row of d.qualified){const plane=el('details');plane.append(el('summary',row.orientation+' support rails · '+row.records+' source records'),el('p',row.sourcePoseCount+' combined finite source configurations; '+row.partialMates+' explicitly withheld partial key contacts. '+row.minimumSourceGroundLdu.toFixed(2)+' LDU (about '+(row.minimumSourceGroundLdu*.4).toFixed(2)+' mm) minimum static source ground margin; this establishes neither an accepted vehicle clearance nor a load proof. Minimum full-key segment overlap '+row.minimumKeyOverlapLdu.toFixed(1)+' LDU; minimum tyre axial reserve '+row.minimumTyreAxialReserveLdu.toFixed(1)+' LDU. No normal assembly, structural, driving, spring, retention under load or physical acceptance.','note'));for(const [axial,z] of [['neutral',[0,0]],['stop-0',[-.5,.5]],['stop-outer-7',[.5,-.5]]]){const button=el('button','Download '+row.orientation+' '+axial+' narrow split-rail research (LDraw)');button.type='button';button.onclick=()=>root.download('narrow-split-rail-'+row.orientation+'-'+axial+'-research.ldr',sr.diagnostic(o,axial,z,row.orientation).ldr,'text/plain');plane.append(button);}box.append(plane);}}rm.append(box);}
 }catch(e){rm.replaceChildren(el('p','Mounted swing research unavailable: '+e.message,'note'));}};d6.append(dm);}
                     if(root.TechnicCompactSwingInput){const ei=root.TechnicCompactSwingInput,di=el('details'),ri=el('div'),bi=el('button','Search compact keyed input bridge');bi.type='button';di.append(el('summary','Two-registration keyed input bridge · v1.80'),el('p','Actual half-thick dual-keyed connectors join the quarter-stud and standard-grid reference groups through retained shaft seats. Separate research only; no verified vehicle ground clearance.','note'),bi,ri);bi.onclick=()=>{try{const o={wheelDiameterMm:r.wheelDiameterMm,trackStuds},a=ei.assess(o),m=a.selected;ri.replaceChildren(el('p',a.candidates+' / '+a.attempts.length+' keyed input bridge configurations survive the nominal and conservative source corridor screen.'));if(m){ri.append(el('p',m.g1.partCount+' + '+m.g2.partCount+' nominal components in two validated registration groups (two shared connectors), '+m.g1.mateCount+' + '+m.g2.mateCount+' exact expected nominal mates; '+m.sourceBoundMarginLdu.toFixed(2)+' LDU minimum conservative reserved corridor gap. '+m.retainedOriginalAxialGaps.length+' prior retention gaps remain. No spring, chassis, ground-clearance or physical acceptance.','note'));for(const pose of ei.poses){const b=el('button','Download '+pose+' compact input bridge research model (LDraw)');b.type='button';b.onclick=()=>root.download('compact-swing-input-'+pose+'-research.ldr',ei.diagnostic(o,pose).ldr,'text/plain');ri.append(b);}}else ri.append(el('p','Withheld: no exact target-track keyed input bridge proposal. No target widening or hardware insertion.','note'));const ground=root.TechnicCompactInputGroundPackaging?.assess(o);if(ground){const summary=ground.searches.map(x=>x.route+': '+x.candidates+'/'+x.attempts).join('; ');ri.append(el('p','Ground-envelope design gate · v1.81: '+summary+'. '+(ground.minimumSampledFullMarginLdu===null?'No exact target evidence.':('Minimum sampled whole-assembly margin '+ground.minimumSampledFullMarginLdu.toFixed(2)+' LDU; design reserve '+ground.minimumDesignMarginLdu+' LDU.'))+' '+ground.reason+' Not vehicle installation or physical clearance.','note'));}const route=root.TechnicCompactInputRouteArbitration?.assess(o);if(route){ri.append(el('p','Bounded frozen-phase route arbitration · v1.82: '+(route.continuousFrozenPhaseVerticalMarginLowerLdu===null?'No exact bounded target evidence.':('Conservative entire-travel vertical lower bound '+route.continuousFrozenPhaseVerticalMarginLowerLdu.toFixed(2)+' LDU; '+route.sourceEvidence.local.rejected+' short-rail candidates rejected by finite source evidence; '+route.sourceEvidence.directMount.candidates+' direct-moving mount candidates.'))+' '+route.reason+' No full running or physical certification.','note'));}const stopped=root.TechnicCompactInputStoppedPackaging?.assess(o);if(stopped){ri.append(el('p','Exact 3L stopped-axle bridge · v1.83: '+(stopped.continuousFrozenPhaseVerticalMarginLowerLdu===null?'No exact integral-stop target evidence.':('Conservative vertical lower bound '+stopped.continuousFrozenPhaseVerticalMarginLowerLdu.toFixed(2)+' LDU; reserve '+stopped.minimumDesignMarginLdu+' LDU.'))+' '+stopped.reason+' Experimental source research only.','note'));if(stopped.selectedRoute){for(const pose of ei.poses){const b=el('button','Download '+pose+' integral-stop research model (LDraw)');b.type='button';b.onclick=()=>root.download('compact-stopped-input-'+pose+'-research.ldr',ei.diagnostic(o,pose,stopped.sourceEvidence.selected.id,'side-local-stopped').ldr,'text/plain');ri.append(b);}}}const shockReview=(target,host)=>{const x=root.TechnicCompactShockMountReview?.assess(target);if(!x)return;const review=x.sourceEvidence;host.append(el('p','Source spring mounting search · v1.85: '+(review?x.eligibleOptions+' stroke-compatible oriented candidates; '+x.neutralPasses+' neutral rigid-source survivors ('+review.search.distinctNeutralEyePairs+' distinct eye pairs); '+x.verticalCandidates+' pass the conservative vertical design screen (negative '+x.verticalPassBySide.negative+', positive '+x.verticalPassBySide.positive+'). '+review.ports.frameUnused+' nominal unused frame ports searched. '+x.reason:x.reason)+' No coil, load, paired suspension or buildability acceptance.','note'));const sr=root.TechnicCompactInputSupportReview?.assess(target);if(sr){const e=sr.evidence;host.append(el('p','Two-bearing support topology competition · v1.86: '+(e?e.counters.nominal+' exact nominal arrangements; '+e.counters.passedDual+' two-tower and '+e.counters.passedFrame+' single-frame layouts pass the five-pose changed-source screen. '+(sr.selected?sr.selected.side.negative.length+' negative-side and '+sr.selected.side.positive.length+' positive-side unused upper mounting ports; guarded vertical reserve '+e.selectedRow.marginLdu.toFixed(2)+' LDU. ':'')+sr.reason:sr.reason),'note'));if(sr.researchExportAvailable){for(const pose of root.TechnicCompactInputSupportReview.poses){const dl=el('button','Download '+pose+' alternative support research (LDraw)');dl.type='button';dl.onclick=()=>root.download('compact-support-topology-'+target.wheelDiameterMm+'-'+pose+'-research.ldr',root.TechnicCompactInputSupportReview.diagnostic(target,pose).ldr,'text/plain');host.append(dl);}}}const co=root.TechnicCompactSuspensionCodesign?.assess(target);if(co){const e=co.evidence;host.append(el('p','Whole-system paired rigid suspension competition · v1.87: '+(e?e.lanes.map(x=>x.lane+': '+x.vertical.passesBySide.negative+' negative / '+x.vertical.passesBySide.positive+' positive vertical witnesses; '+x.pairs.passing+' of '+x.pairs.pairs+' bounded pairs pass the five-pose source screen').join('; ')+'. '+co.reason:co.reason)+' Coil omitted; no spring or physical acceptance.','note'));if(co.researchExportAvailable){for(const pose of root.TechnicCompactSuspensionCodesign.poses){const dl=el('button','Download '+pose+' paired rigid suspension research (LDraw; no coil)');dl.type='button';dl.onclick=()=>root.download('compact-paired-rigid-'+target.wheelDiameterMm+'-'+pose+'-research.ldr',root.TechnicCompactSuspensionCodesign.diagnostic(target,pose).ldr,'text/plain');host.append(dl);}}}const reserve=root.TechnicCompactSuspensionReserve?.assess(target);if(reserve){host.append(el('p','Pair-first stroke-reserve alternatives · v1.88: '+reserve.reason+' No mechanically matched or physically verified suspension.','note'));for(const winner of reserve.winners){const box=el('details'),b=winner.best;box.append(el('summary',winner.rankings.map(x=>({stroke:'Closest stroke match',geometry:'Closest eye geometry',reserve:'Largest stroke reserve'})[x]).join(' / ')),el('p','Minimum stroke reserve '+b.minimumStrokeReserveLdu.toFixed(3)+' LDU; stroke difference '+b.strokeMismatchLdu.toFixed(3)+' LDU; summed mirror-eye difference '+b.asym.toFixed(2)+' LDU; guarded frozen-phase vertical margin '+b.margin.toFixed(3)+' LDU. Experimental geometric evidence only.','note'));for(const pose of root.TechnicCompactSuspensionReserve.poses){const dl=el('button','Download '+winner.id+' '+pose+' reserve research (LDraw; no coil)');dl.type='button';dl.onclick=()=>root.download('compact-reserve-'+target.wheelDiameterMm+'-'+winner.id+'-'+pose+'-research.ldr',root.TechnicCompactSuspensionReserve.diagnostic(target,winner.id,pose).ldr,'text/plain');box.append(dl);}host.append(box);}}const curves=root.TechnicCompactSuspensionCurveReview?.assess(target);if(curves){host.append(el('p','Continuous compression-curve study · v1.89: '+curves.reason,'note'));if(curves.evidence){const e=curves.evidence,box=el('details');box.append(el('summary','Compare continuous shock geometry'));box.append(el('p','All '+e.pairCount+' finite source-qualified pairs; '+e.eyeGeometryCount+' distinct eye geometries. Experimental limits: 0.5 LDU relative-compression difference, 1 LDU absolute-span difference, 0.05 geometric motion-ratio difference. '+e.counts.relative+' / '+e.counts.absolute+' / '+e.counts.ratio+' pass the individual limits; '+e.counts.combined+' pass all.','note'));for(const w of e.winners){const m=w.metrics;box.append(el('p',w.objectives.map(x=>({relative:'Closest compression curve',absolute:'Closest absolute span',ratio:'Closest motion ratio',balanced:'Best combined score'})[x]).join(' / ')+': relative compression ≤ '+m.continuousCompressionDifferenceUpperLdu.toFixed(3)+' LDU; absolute span ≤ '+m.continuousAbsoluteSpanDifferenceUpperLdu.toFixed(3)+' LDU; geometric motion-ratio difference ≤ '+m.continuousMotionRatioDifferenceUpper.toFixed(4)+'; neutral span difference '+m.neutralSpanDifferenceLdu.toFixed(3)+' LDU.','note'));}host.append(box);}}const targeted=root.TechnicCompactSuspensionTargeted?.assess(target);if(targeted){host.append(el('p','Curve-targeted support topology competition · v1.90: '+targeted.reason,'note'));if(targeted.evidence){const box=el('details');box.append(el('summary','Compare opposite-side support alternatives'));for(const lane of targeted.evidence.lanes){box.append(el('p',lane.lane+': '+lane.nominal.targetPairGeometries+' nominal paired eye geometries ('+lane.nominal.mirroredPairGeometries+' mirrored), '+lane.neutral.bySide.negative+' / '+lane.neutral.bySide.positive+' neutral source witnesses, '+lane.pairs.compatible+' port-exclusive curve-qualified pairs, '+lane.pairs.passing+' survive finite paired checks.','note'));const conflict=Object.entries(lane.pairs.portConflicts).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))[0];if(conflict)box.append(el('p','Most repeated shared support port: '+conflict[0]+' ('+conflict[1]+' rejected combinations).','note'));}if(targeted.selected){const b=targeted.selected.selected,c=b.curve;box.append(el('p','Selected '+targeted.selected.lane+': relative compression ≤ '+c.relative.toFixed(3)+' LDU; absolute span ≤ '+c.absolute.toFixed(3)+' LDU; geometric ratio difference ≤ '+c.ratio.toFixed(4)+'; stroke reserve '+b.minimumStrokeReserveLdu.toFixed(3)+' LDU; mirror-eye difference '+b.asym.toFixed(2)+' LDU. Exact rigid source only, no coil or force.','note'));for(const pose of root.TechnicCompactSuspensionTargeted.poses){const dl=el('button','Download '+pose+' curve-targeted support research (LDraw; no coil)');dl.type='button';dl.onclick=()=>root.download('compact-curve-targeted-'+target.wheelDiameterMm+'-'+pose+'-research.ldr',root.TechnicCompactSuspensionTargeted.diagnostic(target,pose).ldr,'text/plain');box.append(dl);}}host.append(box);}}const motion=root.TechnicCompactSuspensionMotion?.assess(target,null,targeted);if(motion){host.append(el('p','Continuous added-hardware source motion screen · v1.91: '+motion.reason,'note'));if(motion.evidence){const box=el('details');box.append(el('summary','Review numerical motion boundaries'));const p=motion.evidence;box.append(el('p',p.considered+' source pairings; '+p.verifiedReferenceTransforms+' finite reference transforms; '+p.intervalStats.nodes+' interval nodes; '+p.intervalStats.triangleTests+' triangle distance tests. Boundary pairs require investigation; no positive clearance accepted.','note'));for(const x of [...p.unresolvedPairs,...p.observedIntersectionPairs,...p.boundaryPairs])box.append(el('p',x.pair+': '+x.status,'note'));host.append(box);}}const boundary=root.TechnicCompactSuspensionBoundary?.assess(target,null,motion);if(boundary){host.append(el('p','Triangle-level boundary refinement · v1.92: '+boundary.reason,'note'));if(boundary.evidence){const box=el('details');box.append(el('summary','Review exact source contact witnesses'));const p=boundary.evidence;for(const x of [...p.nearBoundarySamples,...p.unresolvedPairs,...p.observedIntersectionPairs]){const h=x.witness?.heightLdu;box.append(el('p',x.pair+' · '+x.relativeMotion+(h?' · wheel heights '+h.negative+' / '+h.positive+' LDU':'')+' · '+x.status,'note'));}const dl=el('button','Download source contact witness research (JSON)');dl.type='button';dl.onclick=()=>root.download('compact-source-boundary-'+target.wheelDiameterMm+'-research.json',JSON.stringify(p,null,2),'application/json');box.append(dl);host.append(box);}}const contact=root.TechnicCompactSuspensionContact?.assess(target,null,targeted,boundary);if(contact){host.append(el('p','Contact-ranked suspension competition · v1.93: '+contact.reason,'note'));if(contact.evidence){const box=el('details'),p=contact.evidence;box.append(el('summary','Review competing source contact designs'));for(const x of p.rows)box.append(el('p',(x.key===p.selectedKey?'Selected: ':'')+x.dynamic+' relative-motion / '+x.static+' static near-boundary witnesses; curve score '+x.curve.combined.toFixed(5)+'; stroke reserve '+x.reserve.toFixed(3)+' LDU; ground margin '+x.margin.toFixed(3)+' LDU.','note'));for(const pose of root.TechnicCompactSuspensionContact.poses){const dl=el('button','Download '+pose+' contact-ranked suspension research (LDraw; no coil)');dl.type='button';dl.onclick=()=>root.download('compact-contact-'+target.wheelDiameterMm+'-'+pose+'-research.ldr',root.TechnicCompactSuspensionContact.diagnostic(target,pose).ldr,'text/plain');box.append(dl);}const dl=el('button','Download contact competition source witnesses (JSON)');dl.type='button';dl.onclick=()=>root.download('compact-contact-'+target.wheelDiameterMm+'-research.json',JSON.stringify(p,null,2),'application/json');box.append(dl);host.append(box);}}};shockReview(o,ri);const te=root.TechnicCompactInputTravelFrontier,frontier=te?.assess(o);if(frontier){ri.append(el('p','Explicit suspension-travel alternatives · v1.84: '+(frontier.testedOptions.length?frontier.testedOptions.map(x=>'±'+x.travelStuds+' studs: '+x.boundLdu.toFixed(2)+' LDU '+(x.passesDesignScreen?'above reserve':'withheld')).join('; '):'No exact same-wheel, same-track travel evidence.')+' Requested travel and vehicle remain unchanged. No mechanical travel limiter.','note'));if(frontier.explicitAlternatives.length){const alt=el('div');for(const choice of frontier.explicitAlternatives){const b=el('button','Evaluate ±'+choice.travelStuds+'-stud travel research alternative');b.type='button';b.onclick=()=>{try{const proposed={...o,verticalTravelEachWayStuds:choice.travelStuds},q=te.assess(proposed);alt.replaceChildren(el('p',q.reason,'note'));shockReview(proposed,alt);if(q.selectedCandidate){for(const pose of te.poses){const dl=el('button','Download ±'+q.selectedTravelStuds+'-stud '+pose+' travel research (LDraw)');dl.type='button';dl.onclick=()=>root.download('compact-travel-'+q.selectedTravelStuds+'-'+pose+'-research.ldr',te.diagnostic(proposed,pose).ldr,'text/plain');alt.append(dl);}}}catch(e){alt.replaceChildren(el('p','Travel alternative withheld: '+e.message,'note'));}};ri.append(b);}ri.append(alt);}}const p=root.TechnicCompactSwingInputSourceProfile;if(p)ri.append(el('p',p.cases.length+' public synthetic full finite source snapshots; '+p.cases.filter(x=>!x.nonMatingIntersections.length).length+' without observed non-mating intersections. Not continuous running clearance or physical fit.','note'));}catch(e){ri.replaceChildren(el('p','Input bridge research unavailable: '+e.message,'note'));}};d6.append(di);}d5.append(d6);}
                     d4.append(d5);}
                   d3.append(d4);}
                 detail2.append(d3);
               }
               station.append(detail2);}
             detail.append(station);}
           detail.append(el('p','Unsupported research only: no bearings, locating links, collars, vehicle insertion, running clearance, instructions or physical fit accepted.','note'));d.append(detail);}
         d.append(el('p','Separate research only. Conservative swept source bounds include known axial stops; AABB overlaps are potential conflicts, not physical collisions. No module or conflicting frame part is added to a vehicle or its parts inventory.','note'));
       }catch(e){d.append(el('p','Packaging screen withheld: '+e.message,'note'));}
       report.append(d);
     }
     const detail=el('details');detail.append(el('summary','Generative design engine · nine-angle visual review (v0.93)'),el('p','Each actual assembly is rendered in nine shared, fixed cameras. Compare nominal part envelopes and source silhouettes — not photorealistic LEGO renders. The original v0.92/v0.94 exploratory bodies do not contain mounted wheels. The separate v0.95 mounted studies contain actual stationary wheels; The v0.96 and v0.97 studies add nominal parallel steering, viewed here in neutral. The v0.98 rear-arm and v0.99 combined candidates demonstrate nominal unsprung articulation; separate shock fit candidates are withheld unless both real mounts and continuous motion pass. No drivetrain motion is established. These are the original unrecovered reference-mask scores; the optimisation report uses separately weighted recovered silhouettes.','note'));
     for(const c of study.summary.candidates)detail.append(el('p',c.label+' — '+c.parts+' parts; '+c.scoredViews+' / 9 scored views; mean silhouette IoU '+(c.meanIoUPercent==null?'unavailable':c.meanIoUPercent+'%')+'; common-view mean '+(c.commonMeanIoUPercent==null?'unavailable':c.commonMeanIoUPercent+'%')+'.','note'));
     const label=el('label','Compare assembly'),select=el('select'),gallery=el('div',null,'car-nine-view-grid'),feedback=el('p',null,'note');
     select.setAttribute('aria-label','Nine-angle comparison assembly');select.replaceChildren(...models.map(c=>shapeOption(c.id,c.label)));select.value='legacy';label.append(select);
     function render(){
       const choice=[...study.candidates,...extra].find(c=>c.id===select.value)||study.candidates[0],s=choice.summary;
       feedback.textContent='Weakest scored views: '+(s.weakestViews.join(', ')||'none')+'. Missing outline by vehicle third (side/overhead): '+s.longitudinal.map(z=>z.region+' '+(z.missingPercent==null?'unavailable':z.missingPercent+'%')).join(' · ')+'.';
       const cards=choice.views.map(v=>{
         const item=el('div',null,'car-nine-view-tile'),r=v.summary,m=r.metrics;
         item.append(el('strong',r.label),el('p',m?'Overlap '+m.iouPercent+'% · coverage '+m.coveragePercent+'%':'Not scored: '+r.reason,'note'));
         const images=el('div',null,'car-nine-view-pair');
         for(const [name,pic] of [['Part envelope',v.model],['Error overlay',v.overlay]]){
           const col=el('div');col.append(el('small',name));
           if(pic){const canvas=el('canvas');canvas.setAttribute('aria-label',r.label+' '+name);paintPixels(canvas,pic);col.append(canvas);}
           else col.append(el('p','Unavailable','note'));images.append(col);
         }
         item.append(images);if(r.estimatedYawDegrees!=null)item.append(el('small','Estimated '+r.estimatedYawDegrees+'° yaw · '+r.estimatedPitchDegrees+'° elevation'));
         return item;
       });gallery.replaceChildren(...cards);
     }
     select.onchange=render;render();
     detail.append(label,el('p','Green = silhouette overlap · orange = reference missing from assembly · blue = assembly beyond reference. No score for an unavailable or clipped comparison.','note'),feedback,gallery,el('p',study.summary.scope,'note'));report.append(detail);
   }catch(e){report.append(el('p','Nine-angle evaluation unavailable: '+e.message+' — existing model retained.','note'));}
 }
 function show(){
   if(scaleConcept()){
     if(Shape)concept.finalShapeReview=Shape.review(concept,{includeOutline:true});
     if(vehicleTarget)try{concept.vehicleTarget={...vehicleTarget.summary,modelReview:Target.evaluate(vehicleTarget,concept)};q('car-hull-key').classList.remove('hidden');}
       catch(e){targetError=e.message;}
     showScale();
     if(concept.vehicleTarget){
       const t=concept.vehicleTarget,r=t.modelReview,fmt=p=>p?.intersectionOverUnionPercent==null?'unavailable':p.intersectionOverUnionPercent+'%';
       const details=el('details');details.append(el('summary','Generative design engine · 3D target (v0.88)'));
       details.append(el('p',t.status==='three-axis-estimate'?'Side, overhead and end silhouettes constrain a shared 3D envelope.':'Provisional envelope: one or more depth views are missing; no independent projection score is shown for a missing view; the 3D envelope still includes assumed depth.','note'),
         el('p','Half-stud grid '+t.gridDimensions.join(' × ')+' · '+t.occupiedEnvelopeSamples.toLocaleString()+' possible envelope samples. Toggle purple 3D target cross-sections above to inspect the estimated volume.','note'),
         el('p','Target reprojection overlap: side '+fmt(t.closure.side)+' · overhead '+fmt(t.closure.overhead)+' · end '+fmt(t.closure.end)+(t.closure.corroboratingEnd?' · opposite end '+fmt(t.closure.corroboratingEnd):'')+'. Low overlap indicates incompatible or approximate reference silhouettes.','note'),
         el('p','Model projection overlap: side '+fmt(r.projections.side)+' · overhead '+fmt(r.projections.overhead)+' · end '+fmt(r.projections.end)+(r.projections.corroboratingEnd?' · opposite end '+fmt(r.projections.corroboratingEnd):'')+'.','note'),
         el('p','Nominal envelope samples outside target: '+(r.outsideHullPercentOfModel??'unavailable')+'% · target boundary within 0.5 stud face-neighbour sampling: '+(r.nearSurfacePercent??'unavailable')+'%. Hollow interiors are not penalised as missing material.','note'),
         el('p',r.zones.map(z=>z.region+': '+(z.nearSurfacePercent==null?'unavailable':z.nearSurfacePercent+'%')).join(' · '),'note'),
         el('p',t.scope+' '+r.scope,'note'));for(const warning of t.warnings)details.append(el('p',warning,'note'));report.append(details);
     }else if(targetError){report.append(el('p','3D target review unavailable: '+targetError+' — existing model retained.','note'));}
     if(shapeStudy){
       concept.shapeStudy=shapeStudy.summary;
       const study=shapeStudy.summary,detail=el('details');detail.append(el('summary','Generative design engine · shape alternatives (v0.89)'),
         el('p','Six original parametric body families compared on one fixed spatial target. Preferred whole-vehicle envelope: '+study.selectedLabel+'.'+(study.conditionalPreviewLabel?' Upper-body review only: '+study.conditionalPreviewLabel+'. This does not pass the full vehicle gate.':''),'note'),
         el('p','Choose a 3D view to inspect green geometry cross-sections. These are estimated guides, not parts. Export and editor transfer always use the existing LEGO model.','note'));
       const fmt=p=>p?.intersectionOverUnionPercent==null?'unavailable':p.intersectionOverUnionPercent+'%';
       for(const c of study.candidates){const r=c.quality,u=c.upperReview;detail.append(el('p',c.label+' — side '+fmt(r.projections.side)+' · overhead '+fmt(r.projections.overhead)+' · end '+fmt(r.projections.end)+' · retained hull '+r.retainedTargetPercent+'%'+(u?' · above-sill side / end hull coverage '+u.side.aboveCoveragePercent+'% / '+u.end.aboveCoveragePercent+'%':'')+(c.review.reasons.length?' · '+c.review.reasons.join(' '):'')+'.','note'));}
       detail.append(el('p','Nominal wheel geometry is reserved independently; not a model of wheel movement. '+study.scope,'note'));report.append(detail);
     }else if(shapeError)report.append(el('p','Shape search unavailable: '+shapeError+' — existing model retained.','note'));
     if(packageStudy){
       concept.packageStudy=packageStudy.summary;const p=packageStudy.summary,detail=el('details');detail.append(el('summary','Generative design engine · coordinated chassis (v0.90)'),
         el('p','Competing front/rear engine packages and twin-rail ladder/three-rail spine prototypes. '+(p.preferredId?'Preferred nominal package: '+packageStudy.candidates.find(c=>c.id===p.preferredId).label+'.':'No complete package with sufficient spatial evidence is preferred.'),'note'),
         el('p','Choose a Chassis view to inspect a separate bare frame: cyan = proposed mechanical space, green = seat space, amber = static wheel reservation; red = unavailable requested space. Download frame study saves that candidate separately. The normal model and editor transfer remain unchanged.','note'));
       for(const pkg of p.packages){detail.append(el('strong',pkg.id==='front-engine'?'Front-engine package':'Rear-engine package'));for(const z of pkg.zones)detail.append(el('p',z.label+': '+(z.status==='reserved'?z.dimensionsStuds.join(' × ')+' studs reserved':'WITHHELD — '+z.reason),'note'));}
       for(const c of p.candidates)detail.append(el('p',c.label+' — '+(c.parts?c.parts+' real frame pieces; '+c.connectedGroups+' connected group; '+c.reservationConflicts+' reservation conflicts; '+c.bodyMountSiteCount+' unused outer-rail ports. ':'')+c.status+(c.reason?' — '+c.reason:'')+'.','note'));
       detail.append(el('p',p.scope,'note'));report.append(detail);
     }else if(packageError)report.append(el('p','Chassis package search unavailable: '+packageError+' — existing model retained.','note'));
     if(partStudy){
       const p=partStudy.summary,detail=el('details');concept.partStudy=p;
       detail.append(el('summary','Generative design engine · intelligent part selection (v0.91)'),
         el('p',p.portfolio.nominalSelectable+' executable nominal catalogue models; '+(p.portfolio.previewOnly+p.portfolio.pitchOnly)+' visual/pitch-only entries withheld. '+p.mirroredAnchorPairCount+' mirrored free rail-port pairs. '+(p.preferredId?'Preferred nominal attachment: '+p.candidates.find(c=>c.id===p.preferredId).label+'.':'No attachment is preferred.'),'note'),
         el('p','Choose an Attachment view to inspect independent original body supports (teal) and their new pins (blue). Download attachment study exports actual placements, exact pin contacts and inventory. The normal model remains unchanged.','note'));
       for(const c of p.candidates)detail.append(el('p',c.label+' — '+(c.partId?c.partName+' ('+c.partId+'); '+c.addedParts+' added pieces, '+c.exactPinAttachments+' exact pins, '+c.anchorSeparationStuds+' stud separation, '+c.meanLateralGapStuds+' stud mean lateral hull gap; '+c.status:c.reason)+'.','note'));
       for(const b of p.bayReview)detail.append(el('p',b.label+' — '+(b.fitIds.length?'Individual static-fit IDs: '+b.fitIds.join(', ')+'. ':'')+b.reason,'note'));
       detail.append(el('p',p.scope,'note'));report.append(detail);
     }else if(partError)report.append(el('p','Part selection unavailable: '+partError+' — existing model retained.','note'));
     if(wholeBodyStudy){
       const b=wholeBodyStudy.summary,detail=el('details');concept.wholeBodyStudy=b;
       detail.append(el('summary','Generative design engine · coordinated body search (v0.92)'),
         el('p',b.preferredId?'Preferred exploratory body structure: '+b.candidates.find(c=>c.id===b.preferredId).label+'.':'No multi-module structure has passed all preference gates.','note'),
         el('p','Choose a Body study view for competing connected structures on separate chassis candidates. Solid modelled supports use body preview paint, new pins are blue; wheel and mechanism outlines are reservations only. Download body study exports its own actual placements, exact BOM and attachment dependencies. The normal car model is unchanged.','note'));
       const fmt=(m,k)=>m?.projections?.[k]?.intersectionOverUnionPercent==null?'unavailable':m.projections[k].intersectionOverUnionPercent+'%';
       for(const c of b.candidates){
         detail.append(el('strong',c.label));
         if(!c.modules){detail.append(el('p',c.reason,'note'));continue;}
         detail.append(el('p',c.modules+' connected modules ('+c.dependentModules+' depend on earlier modules), '+c.parts+' actual total pieces, '+c.pins+' exact seated new pins; '+c.nominalIssues+' nominal issues and '+c.reservationConflicts+' target or reservation conflicts. '+c.status+(c.reason?' — '+c.reason:''),'note'),
           el('p','Estimated whole-assembly projection IoU: side '+fmt(c.baseline,'side')+' → '+fmt(c.review,'side')+'; overhead '+fmt(c.baseline,'overhead')+' → '+fmt(c.review,'overhead')+'; end '+fmt(c.baseline,'end')+' → '+fmt(c.review,'end')+'. Near exterior samples by third: '+c.exteriorCoverageByThird.map(z=>z.region+' '+z.percent+'%').join(', ')+'.','note'));
         if(c.search.repair)detail.append(el('p','Dependency repair: '+c.search.repair.removedModules.length+' module(s) removed and '+c.search.repair.replacementModules.length+' trial replacement(s); '+(c.search.repair.accepted?'accepted':'retained original')+'.','note'));
       }
       detail.append(el('p',b.scope,'note'));report.append(detail);
     }else if(wholeBodyError)report.append(el('p','Coordinated body search unavailable: '+wholeBodyError+' — existing model retained.','note'));
     showNineView();
     if(shapeStudy||packageStudy||partStudy||wholeBodyStudy)showShapeChoice();
     return;
   }
   const d=concept.dimensions,v=concept.validation;
   for(const [label,value] of [['Length',d.lengthStuds+' studs'],['Wheelbase',d.wheelbaseStuds+' studs'],['Parts',concept.placements.length],['Overall width',d.overallWidthStuds+' studs']]){
     const box=el('div',null,'metric');box.append(el('small',label),el('b',String(value)));metrics.append(box);
   }
   report.append(el('strong',v.ok?'Nominal connections and envelopes pass':'Nominal geometry needs revision',v.ok?null:'error'),el('p',v.components.length+' connected group'+(v.components.length===1?'':'s')+' · '+v.issues.length+' nominal warnings. Not a physical build test.','note'));
   report.append(el('p','Basic paired roof difference: '+concept.profile.meanAbsoluteHeightDifferenceStuds+' studs. Source wheelbase '+d.sourceWheelbaseStuds+' studs; quantised '+d.wheelbaseStuds+' studs. These are side-profile diagnostics, not a likeness percentage.','note'));
   if(concept.bodywork){const w=concept.bodywork,a=w.applied;report.append(el('strong',w.status==='refined'?'Detailed cladding review':'Bodywork withheld'),el('p',a.slopes+' slopes · '+a.smoothTiles+' smooth tiles · '+a.wheelCrowns+' wheel crowns · '+a.frontLights+' front / '+a.rearLights+' rear light suggestions · '+a.glazingPieces+' suggested glazing pieces.','note'),el('p','Half-stud side-envelope error: basic '+w.baselineProfileErrorStuds+(w.shapedRoofErrorStuds==null?'':' → shaped '+w.shapedRoofErrorStuds)+' → with details '+w.refinedProfileErrorStuds+' studs, including the visible details.','note'),el('p',w.scope,'note'));if(w.skips.length){const d=el('details');d.append(el('summary','Bodywork constraints ('+w.skips.length+')'));for(const line of w.skips)d.append(el('p',line,'note'));report.append(d);}}
   const orth=concept.profile.orthogonal;
   report.append(el('p','Body '+d.widthStuds+' studs; deck '+concept.assumptions.deckWidthStuds+' studs; '+concept.assumptions.widthMethod+'.','note'));
   if(orth.frontOverallWidthStuds!==null)report.append(el('p','Front reference estimated overall width: '+orth.frontOverallWidthStuds+' studs.','note'));
   if(orth.topOverallWidthStuds!==null)report.append(el('p','Overhead reference estimated overall width: '+orth.topOverallWidthStuds+' studs; mean sampled plan-width difference '+concept.profile.meanAbsolutePlanWidthDifferenceStuds+' studs.','note'));
   if(orth.disagreementFraction!==null)report.append(el('p','Front/overhead width difference: '+Math.round(orth.disagreementFraction*100)+'% of the larger estimate. Not a confidence score.','note'));
   for(const w of concept.profile.warnings)report.append(el('p',w,'error'));
   for(const issue of v.issues.slice(0,8))report.append(el('p',issue.message,'error'));
   if(v.issues.length>8)report.append(el('p','More warnings in the downloadable design JSON.','note'));
   report.append(el('p',concept.scope+' The sampled colour is for the preview only; parts keep unspecified catalogue colours.','note'));
   const list=el('details'),summary=el('summary','Exact modelled part quantities');list.append(summary);for(const p of concept.bom)list.append(el('p',p.quantity+' × '+p.name+' ('+p.id+')','note'));report.append(list);
   q('car-model-empty').classList.add('hidden');
   if(!renderer)try{renderer=root.TechnicRenderer.makeRenderer(model,m=>say(m,true));}catch(e){report.append(el('p','3D preview unavailable: '+e.message,'error'));}
   if(renderer){
     renderer.setScene(concept.placements,null,p=>modelPaint(concept,p));renderer.view('iso');renderer.fit();
   }
   controls();
 }
 function build(){
   discard();if(!profile)return;
   if(blocked()){say('An additional reference is loading or invalid. Wait, replace or remove it before generating.',true);paint();for(const r of Object.values(refs))paintRef(r);controls();return;}
   try{const options={colour:rgbArray(colour.value),frontView:refs.front.profile,topView:refs.top.profile,topReverse:reverse.checked,frontEnd:frontEnd.value==='right'?'right':'left'};
     const fitted=referenceReview&&root.TechnicCarReferenceReview?.reconcile(referenceReview,profile,W(),{frontProfile:refs.front.profile,topProfile:refs.top.profile,frontDirection:options.frontEnd,allowSide:sideBasis!=='uploaded-photo',allowEnd:refs.front.basis!=='uploaded-photo'}),designProfile=fitted?.designProfile||profile;if(fitted?.endWidthRatio!==null&&fitted?.endWidthRatio!==undefined)options.endWidthRatio=fitted.endWidthRatio;
     if(large()){const plan=Scale.plan(designProfile,W(),{...options,mode:scaleMode.value,realLengthMm:optionalNumber(actualLength),realWidthMm:optionalNumber(actualWidth)});
       sourcePlan=JSON.parse(JSON.stringify(plan));
       // Capture a fixed source-derived target BEFORE mounting and detail passes.
       // It remains local, and a failed/uncertain reconstruction never invalidates
       // an otherwise working v0.87 model.
       if(Target)try{const reconstruction={primaryEnd:refs.front.profile,secondaryEnd:fitted?.end.used?referenceReview.profiles.otherEnd:null,sideBasis,topBasis:refs.top.basis,endBasis:refs.front.basis};
         vehicleTarget=Target.reconstruct(plan,reconstruction);
         if(vehicleTarget.summary.status==='three-axis-estimate'){
           let sourceCues=null;
           if(Features&&pixels)try{
             const useEnds=featureEnds&&refs.front.basis!=='uploaded-photo'&&refs.front.state==='ready'&&refs.front.pixels===featureEnds.primaryPixels;
             const endSources=useEnds?{...featureEnds.sources,[featureEnds.primaryView]:{pixels:refs.front.pixels,profile:refs.front.profile}}:{};
             const detected=Features.inspect({side:{pixels,profile},...endSources,paint:profile.colour});
             sourceCues={schema:detected.schema,physicalFitCertified:false,features:detected.features.map(({role,view,box,pair})=>({role,view,box,...(pair?{pair}:{})}))};
           }catch(e){/* An uncertain colour cue must not invalidate the design. */}
           portfolioJob={plan,reconstruction,sourceCues,source:{side:{profile,basis:sideBasis},front:{profile:refs.front.profile,basis:refs.front.basis},top:{profile:refs.top.profile,basis:refs.top.basis},review:referenceReview,tiles:referenceTiles,frontDirection:frontEnd.value,topReversed:reverse.checked,tolerance:Number(tolerance.value)}};
           if(portfolioStart)portfolioStatus.textContent=typeof root.Worker==='function'?'Reviewed target ready. Generate competing whole-vehicle packages locally.':'This browser does not support the local design worker.';
         }
       }catch(e){targetError=e.message;}
       if(vehicleTarget&&Hypotheses)try{shapeStudy=Hypotheses.generate(vehicleTarget,plan);}catch(e){shapeError=e.message;}
       if(vehicleTarget&&Packaging)try{packageStudy=Packaging.generate(vehicleTarget,plan,shapeStudy);}catch(e){packageError=e.message;}
       if(packageStudy&&Selection)try{partStudy=Selection.generate(packageStudy);}catch(e){partError=e.message;}
       if(packageStudy&&CoordinatedBody)try{wholeBodyStudy=CoordinatedBody.generate(packageStudy,partStudy);}catch(e){wholeBodyError=e.message;}
       if(packageStudy&&Mechanical)try{mechanicalStudy=Mechanical.generate(packageStudy,plan);}catch(e){mechanicalError=e.message;}
       if(mechanicalStudy&&Steering)try{steeringStudy=Steering.generate(mechanicalStudy);}catch(e){steeringError=e.message;}
       if(mechanicalStudy&&Steering?.generateReinforced)try{reinforcedStudy=Steering.generateReinforced(mechanicalStudy,steeringStudy);}catch(e){reinforcedError=e.message;}
       if(mechanicalStudy&&Suspension)try{suspensionStudy=Suspension.generate(mechanicalStudy);}catch(e){suspensionError=e.message;}
       if(mechanicalStudy&&suspensionStudy&&Combined)try{combinedStudy=Combined.generate(mechanicalStudy,steeringStudy,reinforcedStudy,suspensionStudy);}catch(e){combinedError=e.message;}
       if(suspensionStudy&&Shocks)try{shockStudy=Shocks.generate(suspensionStudy);}catch(e){shockError=e.message;}
       if(mechanicalStudy&&Sprung)try{sprungStudy=Sprung.generate(mechanicalStudy);}catch(e){sprungError=e.message;}
       if(mechanicalStudy&&SprungSteering&&sprungStudy)try{sprungSteeringStudy=SprungSteering.generate(mechanicalStudy,steeringStudy,reinforcedStudy,sprungStudy);}catch(e){sprungSteeringError=e.message;}
       if(sprungSteeringStudy&&root.TechnicSprungBody)try{sprungBodyStudy=root.TechnicSprungBody.generate(sprungSteeringStudy);}catch(e){sprungBodyError=e.message;}
       if(sprungBodyStudy&&root.TechnicSourceDriveline)try{sourceDriveStudy=root.TechnicSourceDriveline.generate(sprungSteeringStudy,sprungBodyStudy);}catch(e){sourceDriveError=e.message;}
       if(sourceDriveStudy&&root.TechnicSourceGear)try{sourceGearStudy=root.TechnicSourceGear.generate(sprungSteeringStudy,sprungBodyStudy,sourceDriveStudy);}catch(e){sourceGearError=e.message;}
       if(sourceGearStudy&&root.TechnicSourceRear)try{sourceRearStudy=root.TechnicSourceRear.generate(sprungSteeringStudy,sprungBodyStudy,sourceDriveStudy,sourceGearStudy);}catch(e){sourceRearError=e.message;}
       if(sprungSteeringStudy&&Driveline)try{drivelineStudy=Driveline.generate(sprungSteeringStudy);}catch(e){drivelineError=e.message;}
       if(drivelineStudy&&GearTrain)try{gearStudy=GearTrain.generate(drivelineStudy);}catch(e){gearError=e.message;}
       if(gearStudy&&RearDrive)try{rearDriveStudy=RearDrive.generate(gearStudy);}catch(e){rearDriveError=e.message;}
       concept=Scale.build(plan);
       if(Mount&&mountStyle.value!=='layout')concept=Mount.attach(concept);if(Upper&&mountStyle.value!=='layout'&&['full','panels'].includes(scaleBodyStyle.value)){if(Accuracy&&scaleBodyStyle.value==='panels'){const fixed=concept,prepared=Accuracy.prepare?.(fixed);concept=prepared?Accuracy.finish(prepared):Accuracy.assemble(fixed);if(Features&&FeatureBody&&mounted()){
       const useEnds=featureEnds&&refs.front.basis!=='uploaded-photo'&&refs.front.state==='ready'&&refs.front.pixels===featureEnds.primaryPixels;
       const endSources=useEnds?{...featureEnds.sources,[featureEnds.primaryView]:{pixels:refs.front.pixels,profile:refs.front.profile}}:{};
       // A manual end upload may be front or rear; do not assign a semantic end without confirmation.
       const cues=Features.inspect({side:{pixels,profile},...endSources,paint:profile.colour});const endProfiles=useEnds?{front:featureEnds.primaryView==='front'||fitted?.end.used?endSources.front?.profile:null,rear:featureEnds.primaryView==='rear'||fitted?.end.used?endSources.rear?.profile:null,primary:featureEnds.primaryView}:{unassigned:refs.front.profile};function finishBody(concept,borderFloor=null,local=false){concept=FeatureBody.refine(concept,cues,{deferSideWindow:local});concept.featureCues=cues;if(Cabin)concept=Cabin.refine(concept,cues,{endProfiles});if(RoofSkin&&concept.cabinBodywork)concept=RoofSkin.refine(concept,cues);if(Surround&&concept.roofSkin)concept=Surround.refine(concept,endProfiles);if(Fascia&&concept.windowSurround)concept=Fascia.refine(concept,cues);if(ExteriorSkin&&concept.fascia)concept=ExteriorSkin.refine(concept,cues);if(Glazing&&concept.exteriorSkin)concept=Glazing.refine(concept,cues,{halfPinWindows:local});if(ExteriorSkin?.refineRelays&&concept.cabinGlazing)concept=ExteriorSkin.refineRelays(concept,cues,{windowReview:Glazing.review,roofReview:RoofSkin?.roofReview});if(ExteriorSkin?.refineExtensions&&concept.sideRelaySkin)concept=ExteriorSkin.refineExtensions(concept,cues,{windowReview:Glazing.review,roofReview:RoofSkin?.roofReview});if(borderFloor&&Surround?.refineBorderPlates&&concept.surfaceExtension)concept=Surround.refineBorderPlates(concept,cues,{floors:borderFloor,roofReview:RoofSkin?.roofReview,skinReview:ExteriorSkin.review,windowReview:Glazing.review,fasciaReview:Fascia.review});if(ExteriorSkin?.refineHalfPins&&concept.surfaceExtension)concept=ExteriorSkin.refineHalfPins(concept,cues,{windowReview:Glazing.review,roofReview:RoofSkin?.roofReview});if(RoofSkin?.refineCaps&&concept.halfPinSkin)concept=RoofSkin.refineCaps(concept,cues,{skinReview:ExteriorSkin.review,windowReview:Glazing.review,fasciaReview:Fascia.review});return concept;}const originalShell=concept;concept=finishBody(concept);if(prepared&&Glazing?.selectAlternative&&concept.cabinGlazing&&RoofSkin?.roofReview)concept=Glazing.selectAlternative(fixed,concept,cues,()=>finishBody(Accuracy.finish(prepared,{reserveCabin:true}),Surround?.edgeMetrics(concept)),{roofReview:RoofSkin.roofReview,edgeReview:Surround?.edgeMetrics,makeLocalAlternative:local=>finishBody(Accuracy.finish(prepared,{localShell:{original:originalShell,group:local.group}}),Surround?.edgeMetrics(concept),true)});if(EndGlazing&&Features.endWindows&&concept.cabinGlazing){const ec=Features.endWindows(concept,{...endSources,paint:profile.colour});const verifiedCues={...cues,features:cues.features.filter(f=>!['windscreen','rear-window'].includes(f.role)).concat(ec.features)};concept=EndGlazing.refine(concept,verifiedCues);concept.endWindowCues=ec;}if(PaintReference&&concept.exteriorSkin)concept.paintReference=PaintReference.analyse(concept,{pixels:refs.top.pixels,profile:refs.top.profile},profile.colour);
     }}else{concept=Upper.assemble(concept,{preferPanels:scaleBodyStyle.value==='panels'});if(Panels&&concept.panelBodywork)concept=Panels.refine(concept);}}else if(ScaleBody&&mountStyle.value!=='layout'&&scaleBodyStyle.value!=='chassis')concept=ScaleBody.refine(concept);show();say(concept.panelBodywork?.count?'Created connected Technic panels. Review unpanelled regions and nominal fit.':concept.upperBodywork?.status==='nominal-upper-contours'?'Created connected upper contours. Review the supported regions and unbuilt sections.':concept.scaleBodywork?.status==='nominal-side-structure'?'Created connected side bodywork around the fixed wheels. Review the unbuilt crown sections and blue profile traces.':mounted()?'Created a nominal connected four-wheel chassis. Orange = reserved arch space, teal = photo target.':concept.mount?.status==='withheld'?'Wheel mounting withheld; a reference-only chassis layout is shown. Check the review.':'Created a scale target and connected liftarm base. Orange wheel guides and teal outline are not built parts.');}
     else{concept=Core.generate(designProfile,W(),{...options,bodyWidth:bodyWidth.value==='auto'?'auto':Number(bodyWidth.value)});if(Body&&bodyStyle.value!=='basic')concept=Body.refine(concept,designProfile,options);show();say(manual?'Updated the original brick concept using your corrected landmarks.':'Created a brick concept from the available silhouette references. Check the orange wheel markers and adjust if needed.');}
     if(concept){if(fitted){concept.nineViewEvidence={...referenceReview.evidence,sideAgreement:fitted.side,endAgreement:fitted.end,paint:referencePaint,profileUsedForDesign:!!fitted.side.used,calibrated:false};report.append(el('strong','Nine-view design evidence'),el('p',referenceReview.evidence.views.filter(v=>v.usable).length+' of 9 views yielded an extractable silhouette or appearance cue. '+fitted.side.reason+' '+fitted.end.reason,'note'),el('p',referencePaint?.reason||'Paint is preview-only.','note'),el('p',referenceReview.evidence.scope,'note'));}concept.referenceBasis={side:sideBasis,front:refs.front.profile?refs.front.basis:null,top:refs.top.profile?refs.top.basis:null,calibrated:false,sourceNote:'Sheet-derived angles are estimates, not independent measurements. Real photos can replace them.'};if([sideBasis,refs.front.basis,refs.top.basis].some(v=>v&&v!=='uploaded-photo'))report.append(el('p','Estimated sheet references: review the silhouette, wheel positions and proportions against the original car. These are not measured dimensions.','note'));}}
   catch(e){say(e.message,true);}paint();for(const r of Object.values(refs))paintRef(r);controls();
 }
 function analyse(){
   discard();profile=null;manual=false;mark=null;marking=false;q('car-mark-wheels').textContent='Mark wheel centres on photo';setFields(null);
   if(!pixels){controls();return;}
   try{profile=sideBasis!=='uploaded-photo'&&root.TechnicCarReferenceSheet?root.TechnicCarReferenceSheet.analyse(pixels,'side',Core,Number(tolerance.value)).profile:Core.analyse(pixels,{tolerance:Number(tolerance.value)});colour.value=rgbHex(profile.colour);setFields(profile.wheels);for(const r of Object.values(refs))if(r.pixels)analyseRef(r);
     if(profile.wheels)build();else say('Side profile extracted. Wheel positions could not be estimated reliably. Mark both wheel centres or enter their pixel coordinates.');}
   catch(e){say(e.message,true);}paint();controls();
 }
 file.onchange=async()=>{
   const ticket=++revision,f=file.files?.[0],keepSheetRefs=!!f&&sideBasis!=='uploaded-photo'&&Object.values(refs).some(r=>r.profile)&&root.confirm('Is this the same car? Keep the existing front and overhead reference views?');sideBasis='uploaded-photo';pixels=null;profile=null;manual=false;mark=null;marking=false;q('car-mark-wheels').textContent='Mark wheel centres on photo';setFields(null);
   if(!keepSheetRefs){referenceReview=referenceTiles=referencePaint=featureEnds=null;for(const r of Object.values(refs))clearRef(r);}else referencePaint={colour:null,used:[],reason:'Real replacement side paint takes precedence.'};actualLength.value=actualWidth.value='';discard();image.width=image.height=1;image.classList.add('hidden');controls();
   if(!f){say('Choose a side-on car photo to begin.');return;}
   say('Reading your photo locally…');
   try{
     const imagePixels=await localPixels(f);if(ticket!==revision)return;
     pixels=imagePixels;image.classList.remove('hidden');analyse();
   }catch(e){if(ticket===revision){pixels=null;profile=null;discard();say(e.message,true);}}
 };
 let marking=false;
 q('car-mark-wheels').onclick=()=>{if(!profile)return;marking=true;mark=null;manual=true;discard();say('Click the centre of the left visible wheel, then the centre of the right wheel.');paint();};
 image.onclick=e=>{
   if(!marking||!profile)return;
   const rect=image.getBoundingClientRect(),x= Math.round((e.clientX-rect.left)*image.width/rect.width),y=Math.round((e.clientY-rect.top)*image.height/rect.height),b=profile.bounds;
   if(x<b.left||x>b.right||y<b.top||y>b.bottom){say('Choose a wheel centre within the extracted car.',true);return;}
   if(!mark){mark={x,y};say('Now click the other visible wheel centre.');paint();return;}
   const first=mark;mark=null;marking=false;setFields({leftX:Math.min(first.x,x),rightX:Math.max(first.x,x),diameter:Math.round(2*b.bottom-first.y-y)});build();
 };
 for(const input of [left,right,diameter,bodyWidth,colour,bodyStyle,frontEnd,scaleMode,actualLength,actualWidth,mountStyle,scaleBodyStyle])input.onchange=()=>{if([left,right,diameter].includes(input))manual=true;marking=false;mark=null;build();};
 q('car-photo-reanalyse').onclick=analyse;generate.onclick=build;
 open.onclick=()=>{if(!concept)return;const portfolio=previewedPortfolio();if(portfolio){if(!root.confirm('Open this nominal portfolio candidate in the 3D builder? Only actual mapped placements are transferred; Undo restores your previous assembly.'))return;root.TechnicEditor.loadTechnique(portfolio.design.placements);document.querySelector('[data-tab="editor"]').click();return;}if(!root.confirm(scaleConcept()?(mounted()?'Open the nominal scale model in the builder? Only actual part placements are transferred. Sampled paint is preview-only; photo and guides are omitted. Undo restores your previous assembly.':'Open only the connected liftarm base? The photo and wheel reference guides are not LEGO parts and will not be transferred. Undo restores your previous assembly.'):'Open this concept in the 3D builder? The current assembly can be restored with Undo. Preview paint is not assigned to catalogue colours.'))return;root.TechnicEditor.loadTechnique(concept.placements,concept.placements.map(p=>[p.id,modelPaint(concept,p)]));document.querySelector('[data-tab="editor"]').click();};
 frameSave.onclick=()=>{if(!packageStudy||frameSave.disabled)return;const rd=rearDriveStudy?.candidates.find(c=>'rear-drive:'+c.id===shapeSelect.value),gt=gearStudy?.candidates.find(c=>'gear-transmission:'+c.id===shapeSelect.value),dl=drivelineStudy?.candidates.find(c=>'driveline:'+c.id===shapeSelect.value),ss=sprungCandidates().find(c=>'sprung-steering:'+c.id===shapeSelect.value),sp=sprungStudy?.candidates.find(c=>'sprung:'+c.id===shapeSelect.value),co=combinedStudy?.candidates.find(c=>'combined:'+c.id===shapeSelect.value),sh=shockStudy?.candidates.find(c=>'shock:'+c.id===shapeSelect.value),su=suspensionStudy?.candidates.find(c=>'suspension:'+c.id===shapeSelect.value),rs=reinforcedStudy?.candidates.find(c=>'reinforced:'+c.id===shapeSelect.value),st=steeringStudy?.candidates.find(c=>'steering:'+c.id===shapeSelect.value),me=mechanicalStudy?.candidates.find(c=>'mechanical:'+c.id===shapeSelect.value),opt=optimisationStudy?.candidates.find(c=>'optimised:'+c.id===shapeSelect.value),b=wholeBodyStudy?.candidates.find(c=>'body:'+c.id===shapeSelect.value),a=partStudy?.candidates.find(c=>'part:'+c.id===shapeSelect.value),c=packageStudy.candidates.find(c=>'frame:'+c.id===shapeSelect.value);try{if(rd)root.download('car-rear-drive-study-'+rd.id+'.json',JSON.stringify(RearDrive.exportStudy(rearDriveStudy,rd.id),null,2),'application/json');else if(gt)root.download('car-retained-gear-stage-'+gt.id+'.json',JSON.stringify(GearTrain.exportStudy(gearStudy,gt.id),null,2),'application/json');else if(dl)root.download('car-supported-driveline-'+dl.id+'.json',JSON.stringify(Driveline.exportStudy(drivelineStudy,dl.id),null,2),'application/json');else if(ss)root.download('car-sprung-steering-'+ss.id+'.json',JSON.stringify(ss.sourceRearParentId?root.TechnicSourceRear.exportStudy(sprungSteeringStudy,sprungBodyStudy,sourceDriveStudy,sourceGearStudy,sourceRearStudy,ss.id):ss.sourceGearParentId?root.TechnicSourceGear.exportStudy(sprungSteeringStudy,sprungBodyStudy,sourceDriveStudy,sourceGearStudy,ss.id):ss.sourceDriveParentId?root.TechnicSourceDriveline.exportStudy(sprungSteeringStudy,sprungBodyStudy,sourceDriveStudy,ss.id):ss.bodyParentId?root.TechnicSprungBody.exportStudy(sprungSteeringStudy,sprungBodyStudy,ss.id):SprungSteering.exportStudy(sprungSteeringStudy,ss.id),null,2),'application/json');else if(sp)root.download('car-sprung-chassis-'+sp.id+'.json',JSON.stringify(Sprung.exportStudy(sprungStudy,sp.id),null,2),'application/json');else if(sh)root.download('car-shock-study-'+sh.id+'.json',JSON.stringify(Shocks.exportStudy(shockStudy,sh.id),null,2),'application/json');else if(co)root.download('car-coordinated-study-'+co.id+'.json',JSON.stringify(Combined.exportStudy(combinedStudy,co.id),null,2),'application/json');else if(su)root.download('car-rear-arm-study-'+su.id+'.json',JSON.stringify(Suspension.exportStudy(suspensionStudy,su.id),null,2),'application/json');else if(rs)root.download('car-dual-kingpin-study-'+rs.id+'.json',JSON.stringify(Steering.exportReinforced(reinforcedStudy,rs.id),null,2),'application/json');else if(st)root.download('car-steering-study-'+st.id+'.json',JSON.stringify(Steering.exportStudy(steeringStudy,st.id),null,2),'application/json');else if(me)root.download('car-mounted-study-'+me.id+'.json',JSON.stringify(Mechanical.exportStudy(mechanicalStudy,me.id),null,2),'application/json');else if(opt)root.download('car-optimised-body-'+opt.id+'.json',JSON.stringify(Optimiser.exportStudy(optimisationStudy,opt.id),null,2),'application/json');else if(b)root.download('car-body-study-'+b.id+'.json',JSON.stringify(CoordinatedBody.exportStudy(wholeBodyStudy,b.id),null,2),'application/json');else if(a)root.download('car-attachment-'+a.id+'.json',JSON.stringify(Selection.exportStudy(partStudy,a.id),null,2),'application/json');else if(c)root.download('car-frame-'+c.id+'.json',JSON.stringify(Packaging.exportFrame(packageStudy,c.id),null,2),'application/json');}catch(e){say(e.message,true);}};
 cadSave.onclick=()=>{if(cadSave.disabled||!concept)return;try{const parts=cadSelection??concept.placements,bridge=root.TechnicCadBridge,pack=bridge.exportModel(parts);if(!bridge.verifyRoundTrip(parts).unchanged)throw Error('The CAD round trip changed the engineering placement or nominal connections.');root.download('technic-vehicle.ldr',pack.ldr,'text/plain');say('Exported '+pack.total+' neutral placements. Open the .ldr in LeoCAD with the LDraw parts library. Colours and building sequence are not assigned.');}catch(e){say(e.message,true);}};
 save.onclick=()=>{if(concept)root.download(scaleConcept()?'car-scale-layout.json':'car-photo-brick-concept.json',JSON.stringify(concept,null,2),'application/json');};
 for(const [id,view] of [['car-view-iso','iso'],['car-view-profile','front'],['car-view-front','side'],['car-view-top','top']])q(id).onclick=()=>renderer?.view(view);
 q('car-view-fit').onclick=()=>renderer?.fit();
 let drag=null;model.addEventListener('pointerdown',e=>{if(renderer){drag=[e.clientX,e.clientY];model.setPointerCapture(e.pointerId);}});
 model.addEventListener('pointermove',e=>{if(drag&&renderer){renderer.orbit(e.clientX-drag[0],e.clientY-drag[1]);drag=[e.clientX,e.clientY];}});
 for(const event of ['pointerup','pointercancel'])model.addEventListener(event,()=>drag=null);
 root.addEventListener('resize',()=>renderer?.fit());
 root.TechnicCarPhotoUI={
   show(){renderer?.fit();},
   applySheet({side,front,top,tiles=null,selection=null,basis='imported-sheet',frontDirection='left',topReversed=false}){
     if(!root.TechnicCarReferenceSheet||!['ai-generated-sheet','imported-sheet'].includes(basis))throw Error('Invalid sheet basis.');
     const reviewed=tiles&&root.TechnicCarReferenceReview?root.TechnicCarReferenceReview.inspect(tiles,selection,Number(tolerance.value)):null;
     const a=reviewed?.profiles.side?{profile:reviewed.profiles.side,method:reviewed.evidence.views[reviewed.evidence.selection.side].method}:root.TechnicCarReferenceSheet.analyse(side,'side',Core,Number(tolerance.value)),refProfiles={},skips=[];
     for(const [key,value] of Object.entries({front,top})){
       try{refProfiles[key]={pixels:value,profile:reviewed?.profiles[key]||root.TechnicCarReferenceSheet.analyse(value,key,Core,Number(tolerance.value)).profile};}
       catch(e){skips.push(key+': '+e.message);}
     }
     if(pixels&&!root.confirm('Replace the current car reference with the selected sheet views? Actual photo references can be uploaded again afterward.'))return {cancelled:true};
     revision++;file.value='';for(const r of Object.values(refs))clearRef(r);
     actualLength.value=actualWidth.value='';sideBasis=basis;pixels=side;profile=a.profile;manual=false;mark=null;marking=false;
     featureEnds=null;
     if(reviewed&&tiles){
       const sel=reviewed.evidence.selection,sources={};
       for(const key of ['front','otherEnd']){const index=sel[key],view=index===0?'front':index===4?'rear':null;if(view&&reviewed.profiles[key])sources[view]={pixels:tiles[index].pixels,profile:reviewed.profiles[key]};}
       const primaryView=sel.front===0?'front':sel.front===4?'rear':null;
       if(primaryView&&sources[primaryView])featureEnds={sources,primaryView,primaryPixels:front};
     }
     referenceReview=reviewed;referenceTiles=reviewed?tiles:null;referencePaint=reviewed?root.TechnicCarReferenceReview.paintSuggestion(reviewed,profile):null;
     image.classList.remove('hidden');colour.value=rgbHex(referencePaint?.colour||profile.colour);setFields(profile.wheels);frontEnd.value=frontDirection==='right'?'right':'left';
     for(const [key,v] of Object.entries(refProfiles)){
       const r=refs[key];r.pixels=v.pixels;r.profile=v.profile;r.basis=basis;r.state='ready';refMessage(r,'Estimated reference from reviewed sheet. Replace with a real photo if available.');paintRef(r);
     }
     reverse.checked=!!topReversed&&refs.top.state==='ready';discard();if(profile.wheels)build();else{say('Sheet side profile extracted. Mark both wheel centres and set diameter before generating.');paint();controls();}
     return {applied:true,wheelEstimate:!!profile.wheels,skips,generated:!!concept,method:a.method};
   }
 };
 controls();
})(window);
