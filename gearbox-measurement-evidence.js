/* v0.52: accept raw worksheet entries only, and distinguish exact digital
 * snapshot references from standalone part specimen evidence. No approval. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports;
 const api=factory(local?require('./editor-model'):root.TechnicEditorModel,
   local?require('./two-stage-gearbox'):root.TechnicTwoStageGearboxes,
   local?require('./axial-physical-calibration'):root.TechnicAxialPhysicalCalibration,
   local?require('./gear-physical-calibration'):root.TechnicGearPhysicalCalibration,
   local?require('./bearing-physical-calibration'):root.TechnicBearingPhysicalCalibration);
 if(local)module.exports=api;else root.TechnicGearboxMeasurementEvidence=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(M,S,Axial,Gear,Bearing){
 'use strict';
 const referenceSchema='technic-gearbox-measurement-reference-v1';
 function reference(raw){
   if(!Array.isArray(raw)||raw.length<9||raw.length>30)throw Error('Capture an original compound gearbox first.');
   const placements=M.validate(raw),r=S.review(placements);
   if(r.status!=='nominal-preflight-pass')throw Error('The reference gearbox must pass nominal preflight.');
   return {schema:referenceSchema,placements,ratio:r.ratio,supportLayout:r.supportLayout,
     scope:'Exact digital placement snapshot only; user-entered physical specimen identity is not independently verified.'};
 }
 function importReference(ref){
   if(ref?.schema!==referenceSchema)throw Error('Unsupported gearbox measurement reference.');
   return reference(ref.placements);
 }
 // Order has no mechanical significance. All canonical placement fields,
 // including part variant, ID, orientation, coordinates and colour, must match.
 function key(raw){return JSON.stringify(M.validate(raw).sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0));}
 function equal(a,b){return key(a)===key(b);}
 function normalise(payload){
   if(payload?.schema===Axial.schema)return {kind:'axial',worksheet:{schema:Axial.schema,input:Axial.importWorksheet(payload)}};
   if(payload?.schema===Bearing.schema)return {kind:'bearing',worksheet:{schema:Bearing.schema,input:Bearing.importWorksheet(payload)}};
   const input=Gear.importWorksheet(payload);
   return {kind:'gear',worksheet:{schema:Gear.schema,input,...(payload.gearboxReference!=null?{gearboxReference:importReference(payload.gearboxReference)}:{})}};
 }
 function review(raw,{axialWorksheet=null,gearWorksheet=null,bearingWorksheet=null,meshes=null,cadBearingRotation=null}={}){
   if(!axialWorksheet&&!gearWorksheet&&!bearingWorksheet)return {axial:null,gear:null,bearing:null,status:'not-tested',
     detail:'No physical measurements, unpowered rotation observation, clutch/retention, load, backlash or durability test is included in this report. Use the separate measurement worksheets.',
     physicalVerification:'not-tested'};
   const ref=reference(raw),warnings=[],details=[];
   let axial=null,gear=null,bearing=null,recorded=0;
   if(axialWorksheet){
     const n=normalise(axialWorksheet);
     if(n.kind!=='axial')throw Error('Expected an axial measurement worksheet.');
     if(!equal(ref.placements,n.worksheet.input.placements))throw Error('Axial worksheet does not match the exact captured gearbox placements.');
     axial=Axial.report(n.worksheet.input);
     const entries=[...axial.bushes.map(x=>x.width),...axial.shafts.map(x=>x.endPlay),...axial.gears.map(x=>x.relativeTravel)];
     const readings=entries.reduce((n,x)=>n+x.count,0),spread=entries.filter(x=>x.repeatability==='spread-exceeds-two-resolution-increments').length;
     recorded+=readings+(axial.observation.rotation==='not-attempted'?0:1);
     if(axial.evidence.mismatchedMetrics)warnings.push(axial.evidence.mismatchedMetrics+' axial comparisons outside expanded observed range');
     if(spread)warnings.push(spread+' axial repeatability flags');
     if(axial.evidence.userReportedBinding)warnings.push('binding reported during assembled gearbox rotation');
     details.push('Exact axial snapshot matched: '+readings+'/27 readings, '+axial.evidence.comparedMetrics+'/'+axial.evidence.totalMetrics+' descriptive comparisons, '+axial.evidence.mismatchedMetrics+' outside expanded observed range. Rig setup '+(axial.evidence.rigSetupRecorded?'recorded':'not confirmed')+'; rotation: '+axial.observation.rotation.replaceAll('-',' ')+'.');
   }
   if(gearWorksheet){
     const n=normalise(gearWorksheet);
     if(n.kind!=='gear')throw Error('Expected a gear specimen worksheet.');
     const w=n.worksheet,linked=!!w.gearboxReference;
     if(linked&&!equal(ref.placements,w.gearboxReference.placements))throw Error('Gear worksheet reference does not match the exact captured gearbox placements.');
     const actual=ref.placements.filter(x=>/^stage[12]-(driver|driven)$/.test(x.id)),ids=[...new Set(actual.map(x=>x.part))].filter(id=>Gear.ids.includes(id));
     if(!ids.length)throw Error('The captured gearbox uses no supported gear specimen variants.');
     const refs={},unavailable=[];
     for(const id of ids){
       if(meshes?.[id]){try{refs[id]=Gear.cadReference(id,meshes[id]);}catch(e){unavailable.push(id);}}
       else unavailable.push(id);
     }
     const result=Gear.createReport(w.input,refs);
     const parts=result.parts.filter(p=>ids.includes(p.partId)).map(p=>({...p,
       relatedPlacementIds:actual.filter(x=>x.part===p.partId).map(x=>x.id)}));
     const entries=parts.flatMap(p=>Object.values(p.dimensions)),readings=entries.reduce((n,x)=>n+x.count,0),
       compared=entries.filter(x=>x.comparisonStatus!=='no-comparison').length,
       mismatch=entries.filter(x=>x.comparisonStatus==='reference-outside-expanded-observed-range').length,
       contradictions=parts.reduce((n,p)=>n+p.warnings.length,0),
       spread=entries.filter(x=>x.statistics?.repeatability==='spread-exceeds-two-resolution-increments').length;
     recorded+=readings;
     if(mismatch)warnings.push(mismatch+' gear specimen comparisons outside expanded observed range');
     if(contradictions)warnings.push(contradictions+' contradictory specimen dimension flags');
     if(spread)warnings.push(spread+' gear specimen repeatability flags');
     const stages=[1,2].filter(i=>actual.find(p=>p.id==='stage'+i+'-driver')?.part==='10928'&&actual.find(p=>p.id==='stage'+i+'-driven')?.part==='3648b');
     // Existing rig measures one 8T -> 24T pair, never the complete compound.
     // Keep this evidence only if the ordered pair exists in the design.
     const rig=stages.length?{...result.rig,relatedStages:stages,scope:'Separate 8T to 24T test rig observation; not assembled gearbox evidence.'}:null;
     const rigReadings=rig?rig.centerDistance.count+rig.backlash.count:0;
     if(rig){
       recorded+=rigReadings+(rig.observation==='not-attempted'?0:1);
       if(rig.centerDistance.comparisonStatus==='reference-outside-expanded-observed-range')warnings.push('separate pair rig centre distance outside expanded observed range');
       if(rig.centerDistance.statistics?.repeatability==='spread-exceeds-two-resolution-increments'||rig.backlash.statistics?.repeatability==='spread-exceeds-two-resolution-increments')warnings.push('separate pair rig repeatability flag');
       if(rig.observation==='binding')warnings.push('binding reported in separate 8T to 24T rig');
     }
     gear={referenceScope:linked?'exact-digital-reference-matched':'part-variant-only',gearboxReference:linked?ref:null,
       measurementDate:result.input.measurementDate,instrument:result.input.instrument,parts,rig,
       excludedPartIds:Gear.ids.filter(id=>!ids.includes(id)),cadReferencesUnavailable:unavailable,
       evidence:{readings,totalReadingSlots:entries.length*3,comparedMetrics:compared,totalMetrics:entries.length,mismatchedMetrics:mismatch,
         contradictoryDimensions:contradictions,repeatabilityFlags:spread,rigReadings},
       physicalVerification:'not-independently-verified',
       limitations:'One user-identified specimen per part variant is not a measurement of every related gear. The optional pair rig is separate from the assembled compound. CAD dimensions are recomputed from loaded meshes, not imported estimates. No physical fit, unit accuracy or buildability claim.'};
     details.push((linked?'Gear worksheet digital reference matched':'Unbound gear worksheet: part-variant reference only')+': '+readings+'/'+entries.length*3+' relevant specimen readings, '+compared+'/'+entries.length+' CAD dimensional comparisons, '+mismatch+' outside expanded observed range.'+
       (rig?' Separate pair rig: '+rigReadings+'/6 readings; rotation '+rig.observation.replaceAll('-',' ')+'.':' 8T to 24T rig evidence is not applicable to this design.')+
       ' Specimen readings do not verify every installed gear.');
   }
   if(bearingWorksheet){
     const n=normalise(bearingWorksheet);
     if(n.kind!=='bearing')throw Error('Expected a bearing measurement worksheet.');
     if(!equal(ref.placements,n.worksheet.input.placements))throw Error('Bearing worksheet does not match the exact captured gearbox placements.');
     bearing=Bearing.report(n.worksheet.input,cadBearingRotation);
     recorded+=bearing.evidence.recorded;
     warnings.push(...bearing.evidence.warnings);
     details.push('Exact bearing snapshot matched: '+bearing.evidence.readings+'/'+bearing.evidence.readingSlots+' readings, '+bearing.evidence.descriptiveBrackets+'/'+bearing.evidence.totalPairs+' descriptive diameter brackets, '+bearing.evidence.rotationObservations+' loose-pair rotation observation(s). Not installed gearbox or physical fit evidence.');
   }
   if(!recorded)details.push('No physical readings or rotation observations entered.');
   if(warnings.length)details.push('Reported concerns: '+warnings.join('; ')+'.');
   details.push('User-entered only, not independently verified; no physical fit approval.');
   return {axial,gear,bearing,status:warnings.length?'warning':recorded?'user-reported':'not-tested',detail:details.join(' '),
     physicalVerification:recorded?'not-independently-verified':'not-tested',recorded,warnings};
 }
 function axialTemplate(raw){return Axial.report(Axial.blank(reference(raw).placements));}
 return Object.freeze({referenceSchema,reference,importReference,equal,normalise,review,axialTemplate});
});
