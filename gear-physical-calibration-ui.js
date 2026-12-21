/* v0.33 independent measurement worksheet. Files remain local; CAD reads
 * reuse the existing preview service. Do not save measurements to the cloud
 * or mutate gear geometry, engineering rules, or generator classifications.
 */
(function(root){
 'use strict';
 const API=root.TechnicGearPhysicalCalibration,q=id=>document.querySelector(id);
 if(!API||!q('#physical-gear-entry'))return;
 const entry=q('#physical-gear-entry'),result=q('#physical-gear-results'),status=q('#physical-gear-status'),
   load=q('#physical-gear-cad'),run=q('#physical-gear-review'),download=q('#physical-gear-export'),
   picker=q('#physical-gear-import'),reset=q('#physical-gear-clear'),
   link=q('#physical-gear-reference-load'),unlink=q('#physical-gear-reference-clear'),referenceLabel=q('#physical-gear-reference'),
   Physical=root.TechnicGearboxMeasurementEvidence;
 let refs={},revision=0,gearboxReference=null;
 const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e;};
 const say=(message,bad=false)=>{status.textContent=message;status.classList.toggle('error',bad);};
 function field(container,label,options={}){
   const wrap=el('label',undefined,'field'),name=el('span',label),
     input=el(options.tag||'input');
   if(options.tag==='select'){
     for(const [value,text] of options.options){const opt=el('option',text);opt.value=value;input.append(opt);}
   }else if(options.tag==='textarea'){
     input.maxLength=options.max||100;
   }else{
     input.type=options.type||'text';if(input.type==='number'){
       input.step='any';input.min=String(options.min??0);if(options.max!==undefined)input.max=String(options.max);
       input.inputMode='decimal';input.placeholder='—';
     }else if(input.type==='text')input.maxLength=options.max||100;
   }
   wrap.append(name,input);container.append(wrap);return input;
 }
 function numbers(container,label,unit,max,min=0){
   const row=el('div',undefined,'physical-reading-row');
   row.append(el('strong',label+' ('+unit+')'));
   const fields=el('div',undefined,'physical-reading-values'),inputs=[];
   for(let i=1;i<=3;i++)inputs.push(field(fields,'Reading '+i,{type:'number',min,max}));
   row.append(fields);container.append(row);return inputs;
 }
 function group(title,opened=false){
   const details=el('details',undefined,'physical-measure-group');details.open=opened;
   details.append(el('summary',title));entry.append(details);return details;
 }
 const instrument=group('Measurement instruments and date',true),
   grid=el('div',undefined,'image-form-grid');
 instrument.append(el('p','Use a zeroed calliper. Enter its stated display resolution, not an assumed accuracy. For angular free play use a pointer and angular scale or protractor.','note'),grid);
 const measurementDate=field(grid,'Measurement date (optional)',{type:'date'});
 const inst={calliper:field(grid,'Calliper make / model'),
   mmResolution:field(grid,'Display resolution (mm)',{type:'number',min:.001,max:2}),
   zeroed:field(grid,'Calliper zero checked',{type:'checkbox'}),
   angularInstrument:field(grid,'Angular instrument or scale'),
   angleResolution:field(grid,'Angular display resolution (°)',{type:'number',min:.01,max:30}),
   angleZeroed:field(grid,'Angular zero/reference checked',{type:'checkbox'})};
 const gears={};
 for(const id of API.ids){
   const names={'10928':'8T reinforced','4019':'16T straight spur','3648b':'24T single axle hole','3649':'40T straight spur'};
   const g=group(id+' — '+names[id]),
     groupGrid=el('div',undefined,'image-form-grid');
   g.append(el('p','Label the specific physical piece and record its condition. Measure across opposing tooth tips, then valleys only if the jaws can reach. Measure axial width at the tooth tip separately from overall thickness. Repeat each reading independently; leave inaccessible dimensions blank.','note'),groupGrid);
   const specimen=field(groupGrid,'Specimen label / mould marking',{max:80}),
     condition=field(groupGrid,'Condition / variant notes',{max:250}),readings={};
   for(const m of API.metrics)readings[m.key]=numbers(g,m.label,m.unit,100,.001);
   gears[id]={specimen,condition,readings};
 }
 const rig=group('Supported 8T → 24T test rig');
 rig.append(el('p','Install both labelled gears on parallel, independently supported axles at nominal two-stud spacing. Check axial alignment, free rotation and tooth engagement without a motor or force. Measure centre distance using an appropriate gauge; for equal round rods, subtract one rod diameter from the outside-to-outside reading.','note'));
 const setupChecked=field(rig,'Both labelled specimens, parallel supported axles, axial alignment and unpowered setup checked',{type:'checkbox'}),
   centerDistance=numbers(rig,'Measured axle centre distance','mm',100,.001);
 rig.append(el('p','Hold the 8T driver stationary. Gently rock the 24T driven gear between contact limits; record its total angular free movement at three positions. This is a descriptive free-play reading, not a load test or an inferred tooth-clearance tolerance.','note'));
 const backlashDegrees=numbers(rig,'24T driven gear free play','°',180,0),
   rotation=field(rig,'Observation from up to three slow input turns',{tag:'select',options:[
     ['not-attempted','Not attempted'],['free-three-turns','Three slow turns completed freely'],
     ['binding','Binding / resistance observed'],['incomplete','Stopped or incomplete']
   ]}),notes=field(rig,'Rig observations / measurement method',{tag:'textarea',max:1000});
 rotation.value='not-attempted';
 const getNumber=e=>e.value.trim()===''?null:Number(e.value),
   getReadings=inputs=>inputs.map(getNumber);
 function read(){
   return {measurementDate:measurementDate.value,instrument:{calliper:inst.calliper.value,mmResolution:getNumber(inst.mmResolution),
       zeroed:inst.zeroed.checked,angularInstrument:inst.angularInstrument.value,
       angleResolution:getNumber(inst.angleResolution),angleZeroed:inst.angleZeroed.checked},
     gears:Object.fromEntries(API.ids.map(id=>[id,{specimen:gears[id].specimen.value,condition:gears[id].condition.value,
       readings:Object.fromEntries(API.metrics.map(m=>[m.key,getReadings(gears[id].readings[m.key])]))}])),
     rig:{centerDistance:getReadings(centerDistance),backlashDegrees:getReadings(backlashDegrees),
       setupChecked:setupChecked.checked,rotation:rotation.value,notes:notes.value}};
 }
 function write(data){
   const set=(e,v)=>{e.value=v===null?'':String(v);},
     setReadings=(fields,values)=>fields.forEach((e,i)=>set(e,values[i]));
   set(measurementDate,data.measurementDate);
   for(const k of ['calliper','mmResolution','angularInstrument','angleResolution'])set(inst[k],data.instrument[k]);
   inst.zeroed.checked=data.instrument.zeroed;inst.angleZeroed.checked=data.instrument.angleZeroed;
   for(const id of API.ids){
     set(gears[id].specimen,data.gears[id].specimen);set(gears[id].condition,data.gears[id].condition);
     for(const m of API.metrics)setReadings(gears[id].readings[m.key],data.gears[id].readings[m.key]);
   }
   setReadings(centerDistance,data.rig.centerDistance);setReadings(backlashDegrees,data.rig.backlashDegrees);
   setupChecked.checked=data.rig.setupChecked;set(rotation,data.rig.rotation);set(notes,data.rig.notes);
 }
 write(API.blank());
 const changed=()=>{revision++;result.replaceChildren();download.disabled=true;say('Readings changed. Calculate a fresh report before downloading.');};
 entry.addEventListener('input',changed);entry.addEventListener('change',changed);
 const fmt=(n,unit='')=>n===null||n===undefined?'—':Number(n.toFixed(3)).toLocaleString('en-GB',{maximumFractionDigits:3})+(unit?' '+unit:'');
 const formatRange=(s,unit)=>s?fmt(s.minimum)+'–'+fmt(s.maximum,unit)+' (spread '+fmt(s.range,unit)+')':'—';
 function metricRow(label,row){
   let statusText=row.comparisonStatus==='reference-inside-expanded-observed-range'?'Reference inside observed range + one increment':
     row.comparisonStatus==='reference-outside-expanded-observed-range'?'Reference outside observed range + one increment':
     row.status==='not-recorded'?'Not recorded':row.status==='incomplete-readings'?'Incomplete readings':'Comparison unavailable';
   if(row.statistics?.repeatability==='spread-exceeds-two-resolution-increments')statusText+='; repeatability flag';
   const rowEl=el('tr');
   for(const x of [label,fmt(row.referenceMm),row.statistics?fmt(row.statistics.mean):row.count+'/3',formatRange(row.statistics,'mm'),
     row.differenceMm===null?'—':(row.differenceMm>0?'+':'')+fmt(row.differenceMm),
     statusText+(row.comparisonStatus==='no-comparison'&&row.comparisonReason?' — '+row.comparisonReason:'')])rowEl.append(el('td',x));
   return rowEl;
 }
 function metricTable(entries){
   const scroll=el('div',undefined,'physical-results-table'),table=el('table'),head=el('thead'),tr=el('tr'),body=el('tbody');
   for(const title of ['Dimension','Reference (mm)','Mean (mm)','Observed min–max','Mean − reference (mm)','Evidence status']){
     const th=el('th',title);th.scope='col';tr.append(th);
   }
   head.append(tr);table.append(head,body);for(const [label,row] of entries)body.append(metricRow(label,row));scroll.append(table);return scroll;
 }
 function render(report){
   result.replaceChildren();
   result.append(el('strong','Measurement evidence — not a physical fit certificate'));
   for(const p of report.parts){
     result.append(el('h4',p.partId+' — '+(p.specimen||'no specimen recorded')));
     if(p.source){
       const a=el('a','LDraw '+p.partId+' · '+p.source.author+' · CC BY 4.0');
       a.href=p.source.sourceUrl;a.target='_blank';a.rel='noopener noreferrer';result.append(a);
     }else result.append(el('p','CAD reference not loaded.','note'));
     result.append(metricTable(API.metrics.map(m=>[m.label,p.dimensions[m.key]])));
     for(const warning of p.warnings)result.append(el('p',warning,'drivetrain-issue'));
   }
   result.append(el('h4','Physical 8T → 24T rig'));
   result.append(metricTable([['Axle centre distance (nominal reference)',report.rig.centerDistance]]));
   const b=report.rig.backlash,r=report.rig;
   result.append(el('p','24T driven gear free play: '+(b.statistics?
     fmt(b.statistics.mean,'°')+' mean; '+formatRange(b.statistics,'°'):b.count+'/3 readings')+
     '. No CAD backlash reference. '+b.reason,'technique-meta'));
   if(b.statistics?.repeatability==='spread-exceeds-two-resolution-increments')
     result.append(el('p','Free-play spread exceeds two display increments; repeatability flag.','drivetrain-issue'));
   result.append(el('p','Rotation observation: '+({ 'not-attempted':'Not attempted','free-three-turns':'Three slow turns completed freely',
     binding:'Binding / resistance observed',incomplete:'Stopped or incomplete'}[r.observation])+
     (r.setupAndSpecimensRecorded?' — setup recorded.':' — setup or specimen information incomplete.')+' User-reported only.',
     r.observation==='binding'?'drivetrain-issue':'note'));
   result.append(el('p','CAD millimetres use the approximate LDraw unit conversion. Statistical spread and comparison bands do not establish instrument accuracy, actual tolerances, physical fit or buildability.','note'));
 }
 function syncReference(){
   if(referenceLabel)referenceLabel.textContent=gearboxReference?
     'Linked '+gearboxReference.ratio+':1 '+gearboxReference.supportLayout.replaceAll('-',' ')+' · '+gearboxReference.placements.length+' placements. Digital reference only; one specimen per part variant, not proof of installed pieces.':
     'Standalone part specimen worksheet; optionally link an exact digital gearbox reference.';
   if(unlink)unlink.disabled=!gearboxReference;
 }
 if(link)link.onclick=()=>{
   try{
     const snap=root.TechnicEditor?.snapshot?.();
     if(snap?.kind!=='custom'||!Physical)throw Error('Open an original compound gearbox in the editor first.');
     const next=Physical.reference(snap.result?.placements);
     if(gearboxReference&&!Physical.equal(gearboxReference.placements,next.placements)&&!root.confirm('Change the digital reference for these local specimen readings? This does not prove the specimens are installed.'))return;
     gearboxReference=next;syncReference();changed();say('Linked captured digital gearbox. Specimen and separate rig readings remain user-reported only.');
   }catch(e){say('Cannot link reference: '+e.message,true);}
 };
 if(unlink)unlink.onclick=()=>{gearboxReference=null;syncReference();changed();say('Gearbox unlinked; specimen readings retained.');};
 syncReference();
 function review(){
   try{const report=API.createReport(read(),refs);
     if(gearboxReference)report.gearboxReference=gearboxReference;
     render(report);download.disabled=false;
     say('Report calculated locally. No readings were sent to the cloud.');return report;
   }catch(e){result.replaceChildren();download.disabled=true;say('Measurement report unavailable: '+e.message,true);return null;}
 }
 run.onclick=review;
 load.onclick=async()=>{
   load.disabled=true;say('Loading existing LDraw gear meshes…');
   try{
     if(!root.LDrawPreview?.get)throw Error('LDraw mesh service unavailable.');
     const completed=await Promise.allSettled(API.ids.map(async id=>API.cadReference(id,await root.LDrawPreview.get(id))));
     refs={};completed.forEach((r,i)=>{if(r.status==='fulfilled')refs[API.ids[i]]=r.value;});
     const missing=API.ids.filter(id=>!refs[id]);
     if(review())say(missing.length?'CAD reference unavailable for '+missing.join(', ')+'. Readings can still be recorded.':'All four CAD reference estimates loaded. Enter real readings to compare.',!!missing.length);
   }catch(e){refs={};review();say('CAD reference unavailable: '+e.message,true);}
   finally{load.disabled=false;}
 };
 download.onclick=()=>{
   const report=review();if(!report)return;
   const blob=new Blob([JSON.stringify(report,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=el('a');
   a.href=url;a.download='technic-physical-gear-measurements.json';
   document.body.append(a);a.click();a.remove();URL.revokeObjectURL(url);say('Downloaded measurement worksheet and comparison. Retain it to resume later.');
 };
 picker.onchange=async()=>{
   const file=picker.files?.[0];if(!file)return;
   const at=revision;
   try{
     if(file.size>256*1024)throw Error('Measurement worksheet exceeds 256 KB.');
     const payload=JSON.parse(await file.text()),data=API.importWorksheet(payload),
       nextRef=payload.gearboxReference!=null?Physical.importReference(payload.gearboxReference):null;
     if(at!==revision)throw Error('Readings changed while importing. Please choose the file again.');
     if((gearboxReference||JSON.stringify(read())!==JSON.stringify(API.blank()))&&!root.confirm('Replace current readings with the imported worksheet?'))return;
     revision++;write(data);gearboxReference=nextRef;syncReference();review();say('Imported only original worksheet entries, not saved comparison or certification claims.');
   }catch(e){say('Cannot import worksheet: '+e.message,true);}
   finally{picker.value='';}
 };
 reset.onclick=()=>{
   if(!root.confirm('Clear the local measurement entries? Download them first if you need to keep a copy.'))return;
   write(API.blank());changed();say('Measurement entries cleared. CAD and digital gearbox references remain available for this session.');
 };
 download.disabled=true;
 say('Load CAD reference estimates or enter your own readings first. No example measurements are prefilled.');
})(window);
