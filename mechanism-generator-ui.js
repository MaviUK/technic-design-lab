/* Private original mechanism proposal UI. Generation is local and read-only
 * until the user explicitly chooses to open a candidate in the editor.
 */
(function(root){
 'use strict';
 const G=root.TechnicMechanismGenerator,S=root.TechnicTwoStageGearboxes,q=id=>document.querySelector(id);
 if(!G||!q('#mechanism-generate'))return;
 const kind=q('#mechanism-kind'),ratio=q('#mechanism-ratio'),
   width=q('#mechanism-width'),depth=q('#mechanism-depth'),
   height=q('#mechanism-height'),stock=q('#mechanism-stock'),offset=q('#mechanism-offset'),retain=q('#mechanism-retain'),
   clearance=q('#mechanism-clearance'),maxPlay=q('#mechanism-max-play'),minOverlap=q('#mechanism-min-overlap'),rangeFilter=q('#mechanism-range-filter'),wholeFrameOption=q('#mechanism-whole-frame-option'),spacerSearch=q('#mechanism-search-spacers'),ratioError=q('#mechanism-ratio-error'),
   status=q('#mechanism-status'),results=q('#mechanism-results'),
   open=q('#mechanism-open'),save=q('#mechanism-export'),
   reviewButton=q('#mechanism-review-current'),reviewOutput=q('#mechanism-review-output');
 let current=null,selected=0;
 const el=(tag,value,cls)=>{
   const n=document.createElement(tag);
   if(value!=null)n.textContent=value;
   if(cls)n.className=cls;
   return n;
 };
 const say=(value,error=false)=>{
   status.textContent=value;
   status.classList.toggle('error',error);
 };
 function clear(){
   current=null;selected=0;results.replaceChildren();
   reviewOutput.replaceChildren();open.disabled=true;save.disabled=true;
 }
 function controls(){
   ratio.disabled=kind.value==='supported-axle';
   if(offset)offset.disabled=kind.value==='supported-axle';
   if(wholeFrameOption)wholeFrameOption.disabled=kind.value!=='two-stage-gearbox';
   if(kind.value!=='two-stage-gearbox'&&offset?.value==='whole-stud-frame')offset.value='studded-frame';
   if(retain)retain.disabled=kind.value==='supported-axle';
   const adjustable=kind.value==='two-stage-gearbox'&&retain?.checked===true;
   if(clearance)clearance.disabled=!adjustable;
   if(maxPlay)maxPlay.disabled=!adjustable||!Number(clearance?.value);
   if(minOverlap)minOverlap.disabled=!adjustable||!Number(clearance?.value);
   if(rangeFilter)rangeFilter.disabled=!adjustable||!Number(clearance?.value);
   if(spacerSearch)spacerSearch.disabled=!adjustable||!Number(clearance?.value)||rangeFilter?.checked===false;
   if(ratioError)ratioError.disabled=kind.value!=='two-stage-gearbox';
   if(offset?.value==='studded-frame'&&kind.value!=='supported-axle'){
     if(Number(height.value)<(kind.value==='two-stage-gearbox'?10:6))height.value=kind.value==='two-stage-gearbox'?'10':'6';
     if(Number(width.value)<(kind.value==='two-stage-gearbox'?16:10))width.value=kind.value==='two-stage-gearbox'?'16':'10';
   }
   if(retain?.checked&&kind.value!=='supported-axle'){
     const min=kind.value==='two-stage-gearbox'?(Number(clearance?.value)>0?12:11):7;
     if(Number(height.value)<min)height.value=String(min);
   }
   reviewButton.disabled=kind.value!=='two-stage-gearbox';
   if(kind.value==='two-stage-gearbox'){
     if(Number(height.value)<7)height.value='8';
     if(ratio.value==='3')ratio.value='9';
   }else if(kind.value==='gear-pair'&&
     (Number(ratio.value)>8||Number(ratio.value)<.125))ratio.value='3';
   clear();
   say('Choose constraints and generate original nominal candidates.');
 }
 function fields(){
   const number=(node,name)=>{
     const v=Number(node.value);
     if(!node.value.trim()||!Number.isFinite(v))throw Error('Enter a valid '+name+'.');
     return v;
   };
   return {
     kind:kind.value,targetRatio:kind.value!=='supported-axle'?number(ratio,'target reduction'):3,
     maxWidth:number(width,'maximum width'),
     maxDepth:number(depth,'maximum depth'),
     maxHeight:number(height,'maximum height'),
     runningClearanceStuds:kind.value==='two-stage-gearbox'&&retain?.checked&&clearance?number(clearance,'running clearance'):0,
     maxAxialPlayStuds:maxPlay&&!maxPlay.disabled?number(maxPlay,'maximum axle play'):.2,
     minFaceOverlapStuds:minOverlap&&!minOverlap.disabled?number(minOverlap,'minimum gear overlap'):.5,
     axialRangeFilter:rangeFilter&&!rangeFilter.disabled?rangeFilter.checked!==false:true,
     searchSpacerLayouts:spacerSearch&&!spacerSearch.disabled?spacerSearch.checked!==false:true,
     maxRatioErrorPct:ratioError&&!ratioError.disabled?number(ratioError,'maximum ratio error'):25,
     availableParts:stock.value,retainAxles:retain?.checked===true&&kind.value!=='supported-axle',offsetOnly:offset?.value==='half-stud'&&kind.value!=='supported-axle',connectedFrameOnly:offset?.value==='studded-frame'&&kind.value!=='supported-axle',wholeStudFrameOnly:offset?.value==='whole-stud-frame'&&kind.value==='two-stage-gearbox'
   };
 }
 function show(list){
   current=list;selected=0;results.replaceChildren();
   if(list.runningClearanceStuds>0){
     const s=list.stats;
     results.append(el('p','Axial range: '+s.axialRangeChecked+' layouts checked · '+s.axialRangeRejected+' excluded · '+s.axialRangeWarnings+' flagged. '+(list.axialRangeFilter?'Filter active.':'Research mode: flagged layouts retained.'),'technique-meta'));
     if(list.searchSpacerLayouts)results.append(el('p','Spacer search: '+s.spacerLayoutsChecked+' alternate arrangements checked · '+s.spacerLayoutsRecovered+' base layouts recovered.'+(s.spacerSearchTruncated?' Bounded search limit reached.':''),'technique-meta'));
     if(s.axialRangeRejectedExact&&!list.proposals.some(p=>p.exactRatio))
       results.append(el('p','No acceptable exact-ratio layout found in this search. '+s.axialRangeRejectedExact+' exact-ratio layouts excluded by the axial range filter. Alternatives stay within your '+list.maxRatioErrorPct+'% ratio error limit.','drivetrain-issue'));
     for(const x of list.axialRangeRejectionExamples??[]){
       results.append(el('p','Rejected example '+x.ratio+':1 ('+x.gearTrain+') · '+x.warningPairCount+' potential interference pairs'+(x.firstWarning?' · '+x.firstWarning.partIds.join(' / '):'')+'.','note'));
     }
   }
   if(!list.proposals.length){
     results.append(el('p',list.message,'note'));
     const hint=el('p','No proposal has been approved or added to your 3D builder. Review the ratio tolerance, space or inventory constraints to search again. No limits have been automatically relaxed.','note');
     results.append(hint);
     open.disabled=true;save.disabled=true;
     return;
   }
   results.append(el('p',
     list.proposals.length+' shortlisted, '+list.searchedCandidateCount+
     ' nominal candidates fit constraints. All require physical testing.','technique-meta'));
   const cards=el('div',null,'mechanism-proposal-list');
   list.proposals.forEach((model,index)=>{
     const card=el('div',null,'mechanism-proposal');
     card.append(el('strong',(index+1)+'. '+model.title));
     const description=model.kind==='two-stage-gearbox'?
       'Stage 1: '+model.stages[0].driverTeeth+'T → '+model.stages[0].drivenTeeth+
       'T · stage 2: '+model.stages[1].driverTeeth+'T → '+model.stages[1].drivenTeeth+
       'T · combined '+model.ratio+':1 · '+
       (model.exactRatio?'exact nominal ratio':'approximation, '+model.ratioErrorPct+'% error')+
       ' · shared intermediate axle · centres '+model.stages.map(s=>s.pitch.actualCentreStuds).join(' / ')+' studs':
       model.kind==='gear-pair'?
       'Ratio '+model.ratio+':1 · target '+model.targetRatio+
       ':1 · '+(model.exactRatio?'exact nominal ratio':'approximation, '+model.ratioErrorPct+'% error')+
       ' · shaft spacing '+model.shaftCentreStuds+' studs':
       'One keyed element, two axial round supports.';
     card.append(el('p',description,'technique-meta'));
     if(model.supportLayout==='studded-frame-whole')card.append(el('p','Whole-stud interconnected frame · no separate external fixture in nominal topology.','note'));
     if(model.externalFixtureRequired)card.append(el('p',model.fixtureNotice,'drivetrain-issue'));
     if(model.axialReview)card.append(el('p',model.axialReview.exteriorBushCount+' exterior retaining bushes + '+model.axialReview.interiorSpacerCount+
       ' gear spacers · '+model.axialReview.shafts.map(s=>s.totalTravelStuds).join(' / ')+' studs conditional axial travel. Assumes bush grip; no measured clearance.','note'));
     if(model.axialReview?.spacerLayout&&model.axialReview.spacerLayout!=='standard')card.append(el('p','Alternate half-bush layout: '+model.axialReview.spacerLayoutDescription+' Same inventory; positions are nominal.','note'));
     if(model.clearanceScreen){
       const c=model.clearanceScreen;
       card.append(el('p','Conditional clearance screen: '+model.axialReview.runningClearanceStuds+' studs requested · max axle play '+c.maximumConditionalAxialPlayStuds+' studs · min gear-face overlap '+c.minimumConditionalFaceOverlapStuds+' studs · min spacer-to-bearing gap '+c.minimumConditionalSpacerBearingGapStuds+' studs. Not physically tested.','note'));
     }
     if(model.axialRangeScreen){
       const a=model.axialRangeScreen;
       card.append(el('p','Full nominal axial range: '+a.warningPairCount+' potential interference pairs · '+a.nominalContactPairCount+' zero-gap face contacts · '+(a.status==='nominal-range-screen-pass'?'no envelope warning flagged':'potential problem — research only')+'. Not physical clearance certification.',a.status==='nominal-range-screen-pass'?'note':'drivetrain-issue'));
       if(a.warningPairCount)card.append(el('p','Inspect warning poses in Axial movement and engagement. '+a.warnings[0].partIds.join(' / '),'note'));
     }
     if(model.frameReview)card.append(el('p',model.frameReview.twoStudJoints+' multi-stud stationary joints · '+model.frameReview.studContacts+' nominal stud contacts · '+model.fixtureNotice,'note'));
     card.append(el('p','Footprint '+model.footprint.widthStuds+' × '+
       model.footprint.depthStuds+' × '+model.footprint.heightStuds+
       ' studs · '+model.placements.length+' pieces','technique-meta'));
     card.append(el('p',model.bom.map(p=>p.id+' ×'+p.quantity).join(' · '),'note'));
     const choose=el('button',index===selected?'Selected — inspect in 3D':'Select candidate','ghost');
     choose.type='button';choose.onclick=()=>{
       selected=index;
       for(const item of cards.children){
         const button=item.children.find(c=>c.tagName==='button');
         if(button)button.textContent='Select candidate';
       }
       choose.textContent='Selected — inspect in 3D';
       say('Selected candidate '+(index+1)+'. Open in the 3D builder when ready.');
     };
     card.append(choose);cards.append(card);
   });
   results.append(cards);
   if(list.stats?.searchTruncated)results.append(el('p',
     'Search stopped at its bounded evaluation limit; this is a shortlist, not a complete search of possible gearboxes.','note'));
   results.append(el('p','Every candidate passed simplified nominal connection and preflight checks, but real gear teeth, friction, strength, movement, tolerances and step-by-step assembly are not verified.','note'));
   open.disabled=false;save.disabled=false;
 }
 kind.onchange=controls;
 if(offset)offset.onchange=controls;
 if(retain)retain.onchange=controls;
 if(clearance)clearance.onchange=controls;
 if(rangeFilter)rangeFilter.onchange=controls;
 for(const node of [maxPlay,minOverlap,spacerSearch,ratioError])if(node)node.onchange=()=>{clear();say('Generate again using the revised screening limits.');};
 q('#mechanism-generate').onclick=()=>{
   try{
     clear();
     const settings=fields(),report=settings.kind==='two-stage-gearbox'?
       S.generate(settings):G.generate(settings);
     show(report);
     say(report.proposals.length?
       'Generated original candidates from nominal parts only. Select and inspect a design.':
       'No nominal solution found for these constraints.');
   }catch(e){clear();say('Cannot generate: '+e.message,true);}
 };
 open.onclick=()=>{
   try{
     if(!current?.proposals[selected])throw Error('Generate and select a candidate first.');
     const item=current.proposals[selected];
     root.TechnicEditor.loadTechnique(item.placements);
     q('[data-tab="editor"]').click();
     say('Opened candidate '+(selected+1)+' in the editable 3D builder. Physical buildability is not verified.');
   }catch(e){say('Cannot open generated design: '+e.message,true);}
 };
 save.onclick=()=>{
   try{
     if(!current?.proposals[selected])throw Error('Generate and select a candidate first.');
     const data=current.kind==='two-stage-gearbox'?
       S.safeExport(current,selected):G.safeExport(current,selected),
       blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),
       url=URL.createObjectURL(blob),a=document.createElement('a');
     a.href=url;a.download='technic-original-mechanism-'+(selected+1)+'.json';
     document.body.append(a);a.click();a.remove();URL.revokeObjectURL(url);
     say('Downloaded a nominal design and bill of materials; no PDF images or physical certification.');
   }catch(e){say('Cannot download design: '+e.message,true);}
 };
 reviewButton.onclick=()=>{
   try{
     if(kind.value!=='two-stage-gearbox')
       throw Error('Choose the two-stage gearbox mechanism first.');
     const snapshot=root.TechnicEditor?.snapshot?.();
     if(!snapshot||snapshot.kind!=='custom'||snapshot.parameters?.editor!=='3d-v1'||
        !Array.isArray(snapshot.result?.placements))
       throw Error('Open a two-stage proposal in the 3D builder first.');
     const report=S.review(snapshot.result.placements);
     const axialRange=report.status==='nominal-preflight-pass'&&report.axialReview?.runningClearanceStuds>0?S.reviewAxialRange(snapshot.result.placements):null;
     reviewOutput.replaceChildren();
     reviewOutput.append(el('strong',report.status==='nominal-preflight-pass'?
       'Original gearbox nominal checks passed':'Gearbox layout needs review'));
     reviewOutput.append(el('p',report.ratio+':1 combined nominal reduction · '+
       report.gearCount+' gears · '+report.shaftCount+' shafts · '+
       report.bearingCount+' bearing supports.','technique-meta'));
     if(report.supportLayout==='studded-frame-whole')reviewOutput.append(el('p','Whole-stud interconnected frame','note'));
     if(report.externalFixtureRequired)reviewOutput.append(el('p',report.fixtureNotice,'drivetrain-issue'));
     if(report.axialReview)reviewOutput.append(el('p',report.axialReview.status.replaceAll('-',' ')+': '+report.axialReview.exteriorBushCount+' exterior bushes · '+report.axialReview.interiorSpacerCount+' spacers. '+report.axialReview.scope+' '+(report.axialReview.spacerLayoutDescription??''),'note'));
     if(axialRange)reviewOutput.append(el('p','Edited layout axial range: '+axialRange.warningPairCount+' potential envelope interference pairs · '+axialRange.nominalContactPairCount+' zero-gap face contacts. '+(axialRange.status==='nominal-range-screen-pass'?'No envelope warning flagged.':'Potential problem; inspect axial motion warning poses.'),axialRange.status==='nominal-range-screen-pass'?'note':'drivetrain-issue'));
     if(report.frameReview)reviewOutput.append(el('p',report.frameReview.status.replaceAll('-',' ')+' · '+report.frameReview.twoStudJoints+' multi-stud joints. '+report.fixtureNotice,'note'));
     reviewOutput.append(el('p','Ideal 360° input → '+report.idealMotion.sampleAngles[5].outputDegrees+
       '° output; rotating teeth and physical clearance are not simulated.','note'));
     for(const issue of report.issues.slice(0,15))
       reviewOutput.append(el('p',issue.code+' ('+issue.origin+'): '+issue.message,'drivetrain-issue'));
     say(axialRange?.status==='nominal-range-screen-rejected'?'Rechecked edited model: static geometry passes, but axial range has potential interference warnings.':report.status==='nominal-preflight-pass'?
       'Rechecked edited model: nominal geometry passes; physical testing is still required.':
       'Rechecked edited model: '+report.issues.length+' nominal concern(s).');
   }catch(e){
     reviewOutput.replaceChildren();
     say('Cannot recheck two-stage layout: '+e.message,true);
   }
 };
 // Read-only bridge: a motion preview may inspect the selected generated
 // candidate, but can never replace the editor model or source image.
 root.TechnicMechanismSelection=Object.freeze({
   current:()=>current?.proposals?.[selected]||null
 });
 controls();
})(window);
