/* Local, explicit as-built evidence. No database writes, no automatic geometry changes. */
(function(root){
 'use strict';
 const API=root.TechnicAxialPhysicalCalibration,q=id=>document.querySelector(id);
 if(!API||!q('#axial-physical-entry'))return;
 const entry=q('#axial-physical-entry'),result=q('#axial-physical-results'),status=q('#axial-physical-status'),
   load=q('#axial-physical-load'),run=q('#axial-physical-review'),save=q('#axial-physical-export'),
   picker=q('#axial-physical-import'),clear=q('#axial-physical-clear'),reference=q('#axial-physical-reference');
 let placements=null,latest=null,dirty=false;
 const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;},
   say=(text,bad=false)=>{status.textContent=text;status.classList.toggle('error',bad);};
 function field(container,label,opts={}){
   const wrap=el('label',undefined,'field'),input=el(opts.tag||'input');
   if(opts.options){for(const [v,name] of opts.options){const opt=el('option',name);opt.value=v;input.append(opt);}}
   else if(opts.tag==='textarea')input.maxLength=opts.max||1000;
   else{
     input.type=opts.type||'text';
     if(input.type==='number'){input.min=String(opts.min??0);input.max=String(opts.max??20);input.step='any';input.inputMode='decimal';input.placeholder='—';}
     else if(input.type==='text')input.maxLength=opts.max||100;
   }
   wrap.append(el('span',label),input);container.append(wrap);return input;
 }
 function group(title,note,opened=false){
   const node=el('details',undefined,'physical-measure-group');node.open=opened;
   node.append(el('summary',title),el('p',note,'note'));entry.append(node);return node;
 }
 function grid(container){const n=el('div',undefined,'image-form-grid');container.append(n);return n;}
 function slots(container,label,min,max){
   const n=el('div',undefined,'physical-reading-row'),fields=el('div',undefined,'physical-reading-values');
   n.append(el('strong',label+' (mm)'),fields);container.append(n);
   return [1,2,3].map(i=>field(fields,'Reading '+i,{type:'number',min,max}));
 }
 const tools=group('Measurement instruments and reference rig','Use an appropriate zeroed calliper for bush width and a suitable displacement gauge (e.g. a dial indicator on a fixed stand) for end-to-end movement. Record stated resolution, not an assumed accuracy.',true);
 const info=grid(tools),date=field(info,'Measurement date (optional)',{type:'date'}),rigLabel=field(info,'Physical rig identifier');
 function instrument(label){
   const n=grid(tools);return {description:field(n,label+' make / model'),resolutionMm:field(n,label+' resolution (mm)',{type:'number',min:.001,max:2}),zeroChecked:field(n,label+' zero checked',{type:'checkbox'})};
 }
 const calliper=instrument('Calliper'),travelGauge=instrument('Travel gauge');
 const bushes={};
 for(const id of API.partIds){
   const n=group(id+(id==='3713'?' — full bush':' — half bush'),'Measure axial thickness between the two end faces on an identified loose specimen. Repeat three times after removing and repositioning the gauge; do not squeeze or distort the plastic.');
   const g=grid(n);bushes[id]={specimen:field(g,'Specimen label / mould marking'),notes:field(g,'Condition / variant notes',{tag:'textarea',max:250}),widthMm:slots(n,'Axial thickness',.001,20)};
 }
 const rig=group('Assembled gearbox — axle end play','Build the captured reference layout with all supports, six full bushes and seven half bushes. Align the axle ends with a fixed travel gauge. With the motor/power disconnected, gently slide one axle between its two stops without moving the frame, using no force if it binds. Record total travel, not distance from an arbitrary centre. Repeat individually for each shaft.');
 const matchesDesign=field(rig,'Actual parts, spacer positions and bearing frame match the captured design',{type:'checkbox'}),
   unpowered=field(rig,'Rig is unpowered, fixed and accessible for gentle hand testing',{type:'checkbox'}),shaftEndPlayMm={};
 for(const id of API.shaftIds)shaftEndPlayMm[id]=slots(rig,id.replaceAll('-',' ')+' end-to-end play',0,20);
 const gears=group('Optional gear axial movement','Hold the corresponding axle stationary without loading the gear teeth. Measure how far the gear moves along that axle between adjacent stops. Leave a reading blank if you cannot isolate the motion. These are not direct tooth-face overlap measurements.');
 const gearTravelMm={};for(const id of API.gearIds)gearTravelMm[id]=slots(gears,id.replaceAll('-',' ')+' travel relative to its axle',0,20);
 const observation=group('Unpowered rotation observation','With a supported gearbox and no motor attached, gently rotate the input by hand for up to three complete revolutions. Stop if binding or interference is observed. No torque or endurance rating is inferred.');
 const rotation=field(observation,'Rotation outcome',{tag:'select',options:[
   ['not-attempted','Not attempted'],['free-three-input-turns','Three input turns without observed binding'],['binding-observed','Binding / interference observed'],['incomplete','Incomplete test']]});
 rotation.value='not-attempted';
 const notes=field(observation,'Observations and test limitations',{tag:'textarea',max:1000});
 const value=n=>n.value.trim(),number=n=>value(n)===''?null:Number(n.value),readSlots=a=>a.map(number),
   readInstrument=i=>({description:value(i.description),resolutionMm:number(i.resolutionMm),zeroChecked:i.zeroChecked.checked});
 function read(){
   return {placements,date:value(date),rigLabel:value(rigLabel),calliper:readInstrument(calliper),travelGauge:readInstrument(travelGauge),
     bushes:Object.fromEntries(API.partIds.map(id=>[id,{specimen:value(bushes[id].specimen),notes:value(bushes[id].notes),widthMm:readSlots(bushes[id].widthMm)}])),
     rig:{matchesDesign:matchesDesign.checked,unpowered:unpowered.checked,shaftEndPlayMm:Object.fromEntries(API.shaftIds.map(id=>[id,readSlots(shaftEndPlayMm[id])])),
       gearTravelMm:Object.fromEntries(API.gearIds.map(id=>[id,readSlots(gearTravelMm[id])])),rotation:rotation.value,notes:value(notes)}};
 }
 function put(n,v){n.value=v??'';}
 function putSlots(a,v){a.forEach((n,i)=>put(n,v[i]));}
 function putInst(a,v){put(a.description,v.description);put(a.resolutionMm,v.resolutionMm);a.zeroChecked.checked=v.zeroChecked;}
 function write(data){
   placements=data.placements;put(date,data.date);put(rigLabel,data.rigLabel);putInst(calliper,data.calliper);putInst(travelGauge,data.travelGauge);
   for(const id of API.partIds){put(bushes[id].specimen,data.bushes[id].specimen);put(bushes[id].notes,data.bushes[id].notes);putSlots(bushes[id].widthMm,data.bushes[id].widthMm);}
   matchesDesign.checked=data.rig.matchesDesign;unpowered.checked=data.rig.unpowered;
   for(const id of API.shaftIds)putSlots(shaftEndPlayMm[id],data.rig.shaftEndPlayMm[id]);
   for(const id of API.gearIds)putSlots(gearTravelMm[id],data.rig.gearTravelMm[id]);
   put(rotation,data.rig.rotation);put(notes,data.rig.notes);entry.hidden=!placements;run.disabled=!placements;
   if(placements){
     const ref=API.report(data).reference;
     reference.textContent='Captured '+ref.ratio+':1 gearbox · '+ref.placementCount+' parts · '+ref.clearanceStuds+' studs nominal gap ('+(ref.clearanceStuds*8).toFixed(2)+' mm). '+(ref.spacerLayoutDescription??'')+' Reference remains fixed even if the 3D editor is changed.';
   }else reference.textContent='No reference captured. Open a positive-clearance compound proposal in the 3D editor first.';
 }
 function invalidate(){latest=null;save.disabled=true;result.replaceChildren();}
 function edited(){dirty=true;invalidate();say('Readings changed. Calculate a new report before downloading.');}
 entry.addEventListener('input',edited);entry.addEventListener('change',edited);
 function showRow(title,row){
   const n=el('div',undefined,'mechanism-proposal');
   n.append(el('strong',title),el('p','Nominal reference '+row.referenceMm+' mm · '+row.count+'/3 readings','technique-meta'));
   if(row.statistics)n.append(el('p','Observed mean '+row.statistics.mean+' mm · min–max '+row.statistics.minimum+'–'+row.statistics.maximum+' mm · spread '+row.statistics.range+' mm.','note'));
   if(row.comparisonStatus!=='not-compared'){
     const label={'nominal-inside-observed-range':'Nominal inside expanded observed range','nominal-above-observed-range':'Nominal above expanded observed range','nominal-below-observed-range':'Nominal below expanded observed range'}[row.comparisonStatus];
     n.append(el('p',label+' · observed mean minus nominal '+row.differenceMm+' mm. '+row.reason,row.comparisonStatus==='nominal-inside-observed-range'?'note':'drivetrain-issue'));
   }else n.append(el('p',row.reason,'note'));
   if(row.repeatability==='spread-exceeds-two-resolution-increments')n.append(el('p','Reading spread exceeds two display increments; check repeatability.','drivetrain-issue'));
   result.append(n);
 }
 function calculate(){
   invalidate();
   try{
     latest=API.report(read());
     const e=latest.evidence,ref=latest.reference;
     result.append(el('p',e.comparedMetrics+'/'+e.totalMetrics+' descriptive comparisons · '+e.mismatchedMetrics+' outside expanded observed range. Neither a match nor a mismatch certifies fit.','technique-meta'));
     result.append(el('p','Modelled minimum gear-face overlap '+ref.nominalMinimumGearFaceOverlapMm+' mm — not measured by this worksheet.','note'));
     if(e.userReportedBinding)result.append(el('p','Binding was reported: stop hand testing and inspect the assembly. No fit approval.','drivetrain-issue'));
     if(!e.rigSetupRecorded)result.append(el('p','Rig identity and setup not confirmed. Assembled motion comparisons are withheld.','note'));
     for(const b of latest.bushes)showRow(b.partId+' bush thickness',b.width);
     for(const a of latest.shafts)showRow(a.shaftId+' ('+a.axlePartId+') total end play',a.endPlay);
     for(const g of latest.gears)showRow(g.gearId+' ('+g.partId+') relative travel',g.relativeTravel);
     result.append(el('p',latest.limitations,'note'));save.disabled=false;
     say('Local report calculated. No physical fit or generator rules have been approved.');
   }catch(e){say('Cannot calculate: '+e.message,true);}
 }
 load.onclick=()=>{
   try{
     const snap=root.TechnicEditor?.snapshot(),raw=snap?.result?.placements;
     const data=API.blank(raw);
     if(!data.placements)throw Error('Open a positive-clearance compound proposal in the 3D editor first.');
     if(dirty&&!root.confirm('Replace the existing local readings with a new reference? Download them first if needed.'))return;
     write(data);dirty=false;invalidate();say('Captured the reference. Enter independent physical measurements.');
   }catch(e){say('Cannot capture reference: '+e.message,true);}
 };
 run.onclick=calculate;
 save.onclick=()=>{
   if(!latest)return;
   const blob=new Blob([JSON.stringify(latest,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=el('a');
   a.href=url;a.download='technic-axial-physical-calibration.json';document.body.append(a);a.click();a.remove();URL.revokeObjectURL(url);
 };
 picker.onchange=async()=>{
   try{
     const file=picker.files?.[0];if(!file)return;
     if(file.size>256*1024)throw Error('Worksheet must be under 256 KB.');
     const data=API.importWorksheet(JSON.parse(await file.text()));
     if(dirty&&!root.confirm('Replace the existing local worksheet?'))return;
     write(data);dirty=true;calculate();say('Resumed validated entries and recomputed reference; imported claims were ignored.');
   }catch(e){say('Cannot import worksheet: '+e.message,true);}finally{picker.value='';}
 };
 clear.onclick=()=>{
   if(dirty&&!root.confirm('Clear the local measurements? Download them first if needed.'))return;
   write(API.blank(placements));invalidate();dirty=false;say('Readings cleared; reference retained.');
 };
 write(API.blank());invalidate();say('Capture a supported adjustable compound from the editor. No physical data is prefilled.');
})(window);
