/* v0.54: original captured prototype test pack, not certified instructions. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports;
 const api=factory(local?require('./editor-model'):root.TechnicEditorModel,local?require('./parts'):root.TechnicParts,
   local?require('./two-stage-gearbox'):root.TechnicTwoStageGearboxes,local?require('./assembly-sequence'):root.TechnicAssemblySequence,
   local?require('./gearbox-measurement-evidence'):root.TechnicGearboxMeasurementEvidence,local?require('./bearing-physical-calibration'):root.TechnicBearingPhysicalCalibration,
   local?require('./gear-physical-calibration'):root.TechnicGearPhysicalCalibration);
 if(local)module.exports=api;else root.TechnicGearboxPrototypePack=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(M,P,S,A,Physical,Bearing,Gear){
 'use strict';
 const schema='technic-gearbox-prototype-test-pack-v1',copy=x=>JSON.parse(JSON.stringify(x));
 const scope='Original nominal prototype review materials only. No certified assembly, fit, retention, power/load or durability approval. Stop if parts do not align, resist insertion or bind; do not force or power the prototype.';
 function create(report){
   if(report?.schema!=='technic-gearbox-evidence-review-v1'||!report.validationPlan||!Array.isArray(report.placements)||report.placements.length<9||report.placements.length>30)throw Error('Capture a gearbox verification report first.');
   const placements=M.validate(report.placements),pre=S.review(placements),ok=pre.status==='nominal-preflight-pass',
     stack=pre.axialReview,retained=stack?.status==='conditional-nominal-stack-pass'&&stack.runningClearanceStuds>0,
     table=new Map(),checks=report.checks.map(c=>({id:c.id,title:c.title,status:c.status,detail:c.detail}));
   for(const item of placements){
     const def=P.byId[item.part],key=item.part+'|'+item.colour_key,entry=table.get(key)||{partId:item.part,name:def.name,kind:def.kind,colourKey:item.colour_key,quantity:0,placementIds:[]};
     entry.quantity++;entry.placementIds.push(item.id);table.set(key,entry);
   }
   const parts=[...table.values()].sort((a,b)=>a.partId.localeCompare(b.partId)||a.colourKey.localeCompare(b.colourKey));
   const reasons=[];
   if(!ok)reasons.push('Static connection or gear ratio review rejected the captured geometry.');
   if(pre.externalFixtureRequired)reasons.push('Independent bearings require an external fixture that is not included in this model.');
   if(!retained)reasons.push('A positive-clearance conditional retaining stack is not established.');
   if(pre.frameReview&&pre.frameReview.status!=='nominal-frame-connected')reasons.push('Stationary frame review has unresolved nominal concerns.');
   let order=null;
   if(!reasons.length){
     order=A.analyse(placements,{externalFixtureRequired:pre.externalFixtureRequired});
     if(order.status!=='nominal-straight-line-sequence-found'||order.steps.length!==placements.length||new Set(order.steps.map(s=>s.id)).size!==placements.length)reasons.push('No complete original one-piece straight-line sequence was found.');
   }
   const available=!reasons.length,steps=available?order.steps.map(s=>({
     number:s.number,placementId:s.id,partId:s.part,name:s.name,colourKey:s.placement.colour_key,
     targetStuds:s.placement.position.slice(),axis:s.placement.axis.slice(),along:s.placement.along.slice(),
     approachFrom:s.number===1?null:s.fromDirectionLabel,insertionDirection:s.number===1?null:s.insertionDirectionLabel,
     nominalTravelStuds:s.number===1?null:s.travelStuds,temporarySupport:s.holdLooseGroups,groupCount:s.groupCount,assumptions:s.assumptions.slice()
   })):[], worksheets={},worksheetUnavailable=[];
   if(ok){
     try{worksheets.bearing= Bearing.report(Bearing.blank(placements));}catch(e){worksheetUnavailable.push({kind:'bearing',reason:e.message});}
     try{worksheets.axial=Physical.axialTemplate(placements);}catch(e){worksheetUnavailable.push({kind:'axial',reason:e.message});}
     try{
       const applicable=placements.filter(p=>/^stage[12]-(driver|driven)$/.test(p.id)&&Gear.ids.includes(p.part));
       if(!applicable.length)throw Error('No supported exact gear specimen variants.');
       worksheets.gear={...Gear.createReport(Gear.blank()),gearboxReference:Physical.reference(placements)};
     }catch(e){worksheetUnavailable.push({kind:'gear',reason:e.message});}
   }else worksheetUnavailable.push({kind:'all',reason:'Static geometry rejected; correct the design before binding measurement worksheets.'});
   const queue=copy(report.validationPlan.tasks),manualChecklist=[
     {id:'identity',title:'Check required part IDs, variants and quantities',scope:'preparation',instructions:'Confirm the exact catalogue variants and selected colours. Colour keys are design references only; verify availability separately. Keep extra test specimens and measuring equipment separate from the design BOM.',record:''},
     {id:'static',title:'Review outstanding nominal and CAD warnings',scope:'preparation',instructions:'Inspect the current validation queue and resolve blockers. CAD contacts and faceting differences are not proven physical fits.',record:''},
     {id:'loose',title:'Measure loose axle, bearing and gear specimens',scope:'loose specimens',instructions:'Use the blank measurement worksheets and appropriate checked tools. Record actual readings, specimen identification and repeatability; stop at binding and leave uncertain readings blank.',record:''},
     {id:'assembly',title:'Review the provisional sequence and temporary supports',scope:'assembly review',instructions:available?'Use the straight-line path as a reference, not proven instructions. Check each placement and loose-group support; stop at any mismatch, resistance or interference.':'Sequence withheld. Do not attempt assembly from this pack until blockers are resolved.',record:''},
     {id:'travel',title:'Observe unpowered axial travel and hand rotation',scope:'assembled observation',instructions:'Only after fit, support, retaining-stack and movement concerns have been addressed, use the existing axial worksheet for a gentle unpowered observation. Stop at binding. Do not use a motor or apply load.',record:''},
     {id:'review',title:'Reattach genuine worksheets and review discrepancies',scope:'evidence review',instructions:'Import completed raw worksheets into the exact captured verification report and compare against the CAD/nominal references. Record unresolved discrepancies separately. No automatic approval.',record:''}
   ];
   const tools=[
     {name:'Suitable external calliper or micrometer',purpose:'Repeated loose axle, bush and gear dimensions; record stated resolution, accuracy and checks.'},
     {name:'Smooth calibrated GO/NO-GO pin gauges',purpose:'Loose bearing bore bracket; use without force, record sizes and stated tolerance.'},
     {name:'Suitable fixed displacement gauge',purpose:'Conditional unpowered axial travel, only when setup and retaining stack are appropriate.'},
     {name:'Stable work surface and temporary supports',purpose:'Supporting nominal intermediate groups; extra supports are not included in BOM or validated.'}
   ];
   return {schema,scope,reference:{ratio:pre.ratio,supportLayout:pre.supportLayout,partCount:placements.length,footprint:pre.footprint,placements},
     parts,distinctPartIds:new Set(parts.map(p=>p.partId)).size,distinctPartColourRows:parts.length,
     sequence:{status:available?'provisional-nominal-sequence':'withheld',reasons,steps,temporarySupportSteps:steps.filter(s=>s.temporarySupport).length,
       scope:'One nominal fixed-orientation straight-line insertion per original placement; no real assembly/access, clutch, tooth phase, force or gravity validation.'},
     checks,validationQueue:queue,measurementWorksheets:worksheets,worksheetUnavailable,tools,manualChecklist,
     colourScope:'The BOM preserves internal colour keys exactly; unspecified colours are not assigned or converted into retailer codes. No inventory, price or purchasing availability checked.',
     evidenceScope:'Current captured review summary and blank templates only; no previous raw physical readings are copied into these blank worksheets.',
     physicalFitCertified:false,buildabilityPromoted:false,readyForPublicLearning:false};
 }
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const tuple=v=>v.map(n=>String(n)).join(', ');
 const cell=v=>'<td>'+esc(v)+'</td>',row=values=>'<tr>'+values.map(cell).join('')+'</tr>',
   head=values=>'<thead><tr>'+values.map(v=>'<th scope="col">'+esc(v)+'</th>').join('')+'</tr></thead>';
 function csv(pack){
   const safe=v=>{const s=String(v??'');return '"'+(/^[=+\-@\t\r]/.test(s)?"'"+s:s).replace(/"/g,'""')+'"';};
   return [['part_id','name','colour_key','quantity'],...pack.parts.map(p=>[p.partId,p.name,p.colourKey,p.quantity])].map(a=>a.map(safe).join(',')).join('\r\n')+'\r\n';
 }
 function html(pack,diagrams={}){
   const images=pack.sequence.steps.filter(s=>typeof diagrams[s.number]==='string'&&diagrams[s.number].length<2e6&&/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(diagrams[s.number]));
   const validImages=new Set(images.map(s=>s.number)),ref=pack.reference;
   const warnings=pack.validationQueue.filter(t=>t.priority<=2);
   const checklist=pack.manualChecklist.map(t=>'<li><label><input type="checkbox"> <strong>'+esc(t.title)+'</strong></label><p>'+esc(t.instructions)+'</p><div class="line">Observation / remaining issue:</div><div class="line"></div></li>').join('');
   const steps=pack.sequence.steps.map(s=>'<article class="step"><h3>Step '+s.number+' · '+esc(s.name)+' ('+esc(s.partId)+')</h3>'+
     (validImages.has(s.number)?'<img alt="Two nominal views of step '+s.number+' with newly added piece highlighted" src="'+diagrams[s.number]+'"><p class="small">Opposed nominal views: orange = new part; previous pieces = grey. Hidden surfaces and access remain unverified.</p>':'<p class="small">Diagram unavailable; use exact coordinates or the original 3D assembly review.</p>')+
     '<p><strong>'+esc(s.placementId)+'</strong> · colour '+esc(s.colourKey)+'<br>Target (X, Y, Z): '+esc(tuple(s.targetStuds))+' studs · axis '+esc(tuple(s.axis))+' · along '+esc(tuple(s.along))+'</p>'+
     (s.approachFrom===null?'<p>Place first piece as referenced.</p>':'<p>Nominal approach from '+esc(s.approachFrom)+'; insertion direction '+esc(s.insertionDirection)+'; model sweep '+esc(s.nominalTravelStuds)+' studs.</p>')+
     (s.temporarySupport?'<p class="warn">Temporary support required: '+s.groupCount+' nominal connected groups.</p>':'')+
     s.assumptions.map(a=>'<p class="small">'+esc(a)+'</p>').join('')+'</article>').join('');
   return '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Technic prototype test pack</title>'+
     '<style>body{font:15px/1.45 system-ui,sans-serif;color:#16202b;background:#fff;max-width:960px;margin:24px auto;padding:0 20px}h1{font-size:29px}h2{border-bottom:2px solid #b6c7d5;padding-bottom:5px;margin-top:28px}h3{font-size:17px;margin:0 0 8px}p{margin:6px 0}table{border-collapse:collapse;width:100%;margin:10px 0}th,td{border-bottom:1px solid #cbd5df;padding:7px;text-align:left;vertical-align:top}th{background:#eaf0f5}.warn{color:#8d3d08;font-weight:650}.notice{padding:12px;border:1px solid #ad6829;border-left:5px solid #ad6829;background:#fff9ef}.step{border:1px solid #cbd5df;padding:10px;margin:12px 0;break-inside:avoid;page-break-inside:avoid}.step img{width:100%;max-width:680px;display:block;margin:auto}.small{font-size:12px;color:#475569}.line{border-bottom:1px solid #888;min-height:24px;margin:4px 0}li{margin-bottom:13px}section{margin-bottom:16px}@media print{body{margin:0;padding:0;max-width:none;font-size:11pt}.notice,.warn{color:#000;background:#fff}.step{break-inside:avoid}h2,h3{break-after:avoid}thead{display:table-header-group}.print-note{display:none}}@media(max-width:550px){body{padding:0 10px}th,td{padding:5px;font-size:12px}}</style></head><body>'+
     '<h1>'+esc(ref.ratio)+':1 Technic prototype test pack</h1><p>'+esc(ref.supportLayout.replaceAll('-',' '))+' · '+ref.partCount+' parts · '+pack.distinctPartIds+' distinct part IDs</p><p class="print-note">Use your browser’s Print command to print or save as PDF. This standalone file has no external assets or scripts.</p><p class="notice">'+esc(pack.scope)+'</p>'+
     '<h2>Parts checklist</h2><p>'+esc(pack.colourScope)+'</p><table>'+head(['Part ID','Name','Colour key','Quantity','Collected'])+'<tbody>'+pack.parts.map(p=>row([p.partId,p.name,p.colourKey,p.quantity,'□'])).join('')+'</tbody></table>'+
     '<h2>Warning review before testing</h2>'+(warnings.length?warnings.map(t=>'<p><strong>'+esc(t.title)+'</strong> · '+esc(t.state.replaceAll('-',' '))+'<br>'+esc(t.detail)+'<br>'+esc(t.action)+'</p>').join(''):'<p>No priority warning in the captured checks. Outstanding evidence still matters.</p>')+
     '<h2>Tools and aids (not included in BOM)</h2><ul>'+pack.tools.map(t=>'<li><strong>'+esc(t.name)+'</strong> — '+esc(t.purpose)+'</li>').join('')+'</ul>'+
     '<h2>Provisional assembly sequence</h2><p>'+esc(pack.sequence.scope)+'</p>'+
     (pack.sequence.status==='withheld'?'<p class="warn">Sequence withheld: '+esc(pack.sequence.reasons.join(' '))+'</p>':'<p>'+pack.sequence.steps.length+' steps; '+pack.sequence.temporarySupportSteps+' require temporary loose-group support in the nominal model.</p>'+steps)+
     '<h2>Physical testing checklist</h2><ol>'+checklist+'</ol>'+
     '<h2>Remaining review queue</h2><table>'+head(['Item','Status','Next action'])+'<tbody>'+pack.validationQueue.map(t=>row([t.title,t.state.replaceAll('-',' '),t.action])).join('')+'</tbody></table>'+
     '<h2>Measurement records</h2><p>'+esc(pack.evidenceScope)+' Download individual JSON templates from the website or use the JSON pack and reattach each completed original worksheet. Templates: '+esc(Object.keys(pack.measurementWorksheets).join(', ')||'none available')+'.</p>'+
     pack.worksheetUnavailable.map(w=>'<p>'+esc(w.kind)+': '+esc(w.reason)+'</p>').join('')+'</body></html>';
 }
 return Object.freeze({schema,create,csv,html});
});
