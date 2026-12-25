/* Private evidence snapshot. Never modifies the editor, generation or cloud.
 * Optional CAD requests are bound to the captured placements, not the active UI.
 */
(function(root){
 'use strict';
 const V=root.TechnicGearboxVerification,Physical=root.TechnicGearboxMeasurementEvidence,q=id=>document.querySelector(id);
 if(!V||!q('#gearbox-verification-selected'))return;
 const selected=q('#gearbox-verification-selected'),editor=q('#gearbox-verification-editor'),
   cad=q('#gearbox-verification-cad'),axialCad=q('#gearbox-verification-axial-cad'),save=q('#gearbox-verification-export'),
   status=q('#gearbox-verification-status'),output=q('#gearbox-verification-results'),
   picker=q('#gearbox-verification-import'),template=q('#gearbox-verification-template'),remove=q('#gearbox-verification-clear-measurements');
 const labels={'nominal-pass':'Nominal check passed','conditional':'Conditional model','warning':'Warning',
   'limited':'Limited evidence','sampled-no-warning':'No sampled CAD warning','not-run':'Not checked',
   'screened-no-warning':'No CAD envelope warning','unavailable':'Unavailable','not-tested':'Not tested','user-reported':'User-reported evidence'};
 let bearingForm=null,dashboard=null,prototypePack=null;
 let report=null,source='',revision=0,worksheets={},cadState={cadRequested:false,meshes:null,axialCadRequested:false,axialMeshes:null};
 const el=(tag,value,cls)=>{
   const n=document.createElement(tag);if(value!=null)n.textContent=value;if(cls)n.className=cls;return n;
 };
 const say=(message,bad=false)=>{status.textContent=message;status.classList.toggle('error',bad);};
 function controls(busy=false){
   if(axialCad)axialCad.disabled=busy||!report?.axialCad.supported;
   if(picker)picker.disabled=busy||!report||report.status==='static-review-rejected';
   if(template)template.disabled=busy||!report||report.externalFixtureRequired||!(report.evidence.preflight.axialReview?.runningClearanceStuds>0)||report.status==='static-review-rejected';
   if(remove)remove.disabled=busy||!report||!worksheets.axialWorksheet&&!worksheets.gearWorksheet&&!worksheets.bearingWorksheet;
   bearingForm?.busy(busy);dashboard?.busy(busy);prototypePack?.busy(busy);
 }
 function clear(){++revision;report=null;source='';worksheets={};cadState={cadRequested:false,meshes:null,axialCadRequested:false,axialMeshes:null};output.replaceChildren();bearingForm?.set(null);dashboard?.set(null);prototypePack?.set(null);cad.disabled=true;save.disabled=true;controls();}
 function showPhysical(row,m){
   if(!m?.axial&&!m?.gear&&!m?.bearing)return;
   const details=el('details',null,'verification-measurements'),metric=(title,x,unit='mm')=>{
     if(!x?.count)return;
     const mean=x.statistics?.mean,reference=x.referenceMm,
       comparison=x.comparisonStatus||'no comparison',spread=x.repeatability??x.statistics?.repeatability,
       warning=comparison.includes('outside')||comparison.includes('above')||comparison.includes('below')||spread==='spread-exceeds-two-resolution-increments';
     details.append(el('p',title+': '+x.count+'/3 readings'+(mean!=null?' · mean '+mean+' '+unit:' (incomplete)')+
       (reference!=null?' · reference '+reference+' '+unit:'')+(x.differenceMm!=null?' · difference '+x.differenceMm+' '+unit:'')+
       ' · '+comparison.replaceAll('-',' ')+(spread==='spread-exceeds-two-resolution-increments'?' · repeatability flag':''),warning?'drivetrain-issue':'note'));
   };
   details.append(el('summary','Entered measurements and discrepancies'));
   if(m.axial){
     details.append(el('strong','Assembled gearbox · exact digital snapshot'));
     for(const x of m.axial.bushes)metric(x.partId+' bush width',x.width);
     for(const x of m.axial.shafts)metric(x.shaftId+' end play',x.endPlay);
     for(const x of m.axial.gears)metric(x.gearId+' relative axial travel',x.relativeTravel);
   }
   if(m.gear){
     details.append(el('strong','Gear specimens · '+(m.gear.referenceScope==='exact-digital-reference-matched'?'linked digital reference':'part-variant reference only')));
     for(const p of m.gear.parts){
       for(const [name,x] of Object.entries(p.dimensions))metric(p.partId+' '+name.replace(/([A-Z])/g,' $1').toLowerCase(),x);
       for(const warning of p.warnings)details.append(el('p',p.partId+': '+warning,'drivetrain-issue'));
     }
     if(m.gear.rig){
       details.append(el('strong','Separate 8T → 24T rig (not compound gearbox)'));
       metric('Axle centre distance',m.gear.rig.centerDistance);metric('24T angular free play',m.gear.rig.backlash,'°');
     }
   }
   if(m.bearing){
     details.append(el('strong','Loose axle / bearing specimens · exact digital mate reference'));
     for(const p of m.bearing.pairs){
       if(!p.recorded&&p.rotation==='not-attempted')continue;
       details.append(el('p',p.shaftId+' / '+p.hostId+' · '+p.recorded+'/9 readings · '+p.rotation.replaceAll('-',' ')+' ('+p.rotationStatus.replaceAll('-',' ')+')','note'));
       if(p.axleDiameterBandMm)details.append(el('p','Observed axle width band '+p.axleDiameterBandMm.join(' to ')+' mm.','note'));
       if(p.boreGaugeBandMm)details.append(el('p','Observed pin gauge bore band '+p.boreGaugeBandMm.join(' to ')+' mm.','note'));
       details.append(el('p',p.diameterGapBracketMm?'Descriptive diameter bracket '+p.diameterGapBracketMm.join(' to ')+' mm; concentric radial equivalent '+p.concentricRadialGapBracketMm.join(' to ')+' mm.':p.reason,'note'));
       if(p.cadReference)details.append(el('p','CAD sampled radial gap '+p.cadReference.minimumRadialGapMm+' mm; circular sensitivity '+p.cadReference.circularSensitivityRadialGapMm+' mm. These are reference approximations, not specimen readings.','note'));
       for(const w of p.warnings)details.append(el('p',w,'drivetrain-issue'));
     }
     details.append(el('p',m.bearing.limitations,'note'));
   }
   row.append(details);
 }
 function showSpacerStudy(row,x){
   if(!x)return;
   const details=el('details',null,'verification-measurements');details.append(el('summary','Gear-to-spacer contact and clearance study'));
   if(x.status!=='conditional-study'){
     details.append(el('p',x.detail||'CAD study unavailable.','note'));row.append(details);return;
   }
   details.append(el('p',x.possibleTravelStopContacts+' of '+x.gearFlankCount+' adjacent gear flanks have possible contact at their travel stop; '+x.otherPossibleInteractions.length+' other potential CAD envelope interactions.','note'),
     el('p','Minimum adjacent full-travel outer gap: '+x.minimumFullTravelAdjacentOuterGapStuds+' studs. This is an extent comparison, not a friction or solid contact test.','note'));
   for(const g of x.gears){
     details.append(el('strong',g.gearId+' · '+g.partId));
     for(const f of g.flanks)details.append(el('p',f.side+' spacer: '+f.centeredCadGapStuds+' studs at reference placement; '+f.fullTravelMinGapStuds+' studs minimum at full travel · '+f.status.replaceAll('-',' '),'note'));
   }
   details.append(el('strong','Illustrative operating reserve · not physically enforced'));
   for(const v of x.reserveSensitivity){
     details.append(el('p',v.marginStuds+' studs ('+v.marginMm+' mm): '+v.gears.filter(g=>g.positiveWidth).length+'/4 gears retain a positive-width interior range'+
       (v.minimumNominalMeshFaceOverlapInInteriorStuds!=null?'; '+v.minimumNominalMeshFaceOverlapInInteriorStuds+' studs minimum nominal face overlap in that restricted range.':'; no simultaneous interior range.'),'note'));
     for(const g of v.gears)details.append(el('p',g.gearId+': '+(g.interiorRangeStuds?g.interiorRangeStuds.join(' to ')+' studs relative movement':'no allowable interior range'),'note'));
   }
   details.append(el('strong','Compare existing spacer layouts (same gears, frame and axles)'),
     el('p','Default nominal thresholds: shaft travel ≤ '+x.nominalStudyThresholds.maxAxialPlayStuds+' studs; gear-face overlap ≥ '+x.nominalStudyThresholds.minFaceOverlapStuds+' studs.','note'));
   for(const v of x.layoutStudy)details.append(el('p',
     v.clearanceStuds+' studs ('+v.clearanceMm+' mm): '+v.eligibleCount+'/'+v.candidateCount+' pass nominal stack and full-range screens; best static-valid face overlap '+(v.bestStaticValidNominalFaceOverlapStuds??'not available')+
     ' studs; '+v.cadScreenedCount+' eligible CAD screens, '+v.cadNoOverlapOrContactCount+' without overlap/contact/extent warnings.','note'));
   details.append(el('p',x.interpretation,'note'),el('p',x.limitations,'note'));row.append(details);
 }
 function showFrameCAD(row,x){
   if(!x)return;
   const details=el('details',null,'verification-measurements');details.append(el('summary','Frame contacts, intended bearing mates and source references'));
   for(const m of x.stationaryModels){
     const link=el('a','LDraw '+m.id+' · '+m.author+' (CC BY 4.0)');
     link.href=m.sourceUrl;link.target='_blank';link.rel='noopener noreferrer';
     const line=el('p');line.append(link);details.append(line,el('p',m.mapping+' · '+m.boreSectionChecks.length+' CAD hole anchors checked.','note'));
   }
   for(const m of x.missingStationary)details.append(el('p',m.id+': '+m.reason,'note'));
   if(x.missingMoving.length)details.append(el('p','Missing moving references: '+x.missingMoving.join(', '),'note'));
   for(const p of x.pairs.filter(p=>p.status.startsWith('possible')))details.append(el('p',p.movingId+' / '+p.stationaryId+': '+p.status.replaceAll('-',' ')+(p.witnessReachesSweptZInterior?'':' (axial boundary)')+' · radial envelope difference '+p.surfaceRadialGapAtWitnessStuds+' studs','drivetrain-issue'));
   details.append(el('strong','Intended free-rotation axle / bearing mates'));
   for(const p of x.bearingPairs)details.append(el('p',p.movingId+' / '+p.stationaryId+' · '+p.status.replaceAll('-',' ')+
     (p.centralSectionEnvelopeDifferenceStuds!=null?' · CAD central-section radius '+p.sectionSurfaceRadiusStuds+' studs, axle envelope radius '+p.axleOuterRadiusStuds+' studs, difference '+p.centralSectionEnvelopeDifferenceStuds+' studs':''),
     p.status.startsWith('possible')?'drivetrain-issue':'note'));
   details.append(el('p',x.scope,'note'),el('p',x.limitations,'note'));row.append(details);
 }
 function showBearingRotation(row,x){
   if(!x)return;
   const details=el('details',null,'verification-measurements');details.append(el('summary','Bearing rotation phases and circular sensitivity'));
   for(const p of x.pairs){
     const f=p.finePhaseCounts,w=p.worstWitness,c=p.coarsePhaseCounts;
     details.append(el('strong',p.movingId+' / '+p.stationaryId+' · LDraw '+p.partIds.join(' / ')),
       el('p',f.negative+' of 720 sampled phases with negative radial gap; '+f['near-zero']+' near-zero; '+f.positive+' positive. Worst sampled gap '+w.gapMm+' mm at '+w.phaseDegrees+'° (bearing depth '+w.bearingDepthStuds+' studs, shaft shift '+w.shaftShiftStuds+' studs).','note'),
       el('p','1° replay: '+c.negative+' of 360 negative, '+p.sharedPhaseDisagreements+' shared-phase classification disagreements. '+p.sectionCombinations+' depth/shaft-position combinations.','note'),
       el('p','Circular sensitivity minimum '+p.circularSensitivityMinimumGapStuds+' studs ('+p.circularSensitivityClassification+'); counterfactual radius only, not a fit clearance.','note'));
   }
   for(const p of x.unchecked)details.append(el('p',p.movingId+' / '+p.stationaryId+': '+p.reason,'note'));
   details.append(el('p',x.scope,'note'),el('p',x.interpretation,'note'),el('p',x.limitations,'note'));row.append(details);
 }
 function show(r){
   report=r;output.replaceChildren();
   output.append(el('strong',r.ratio+':1 gearbox · '+r.partCount+' pieces · '+r.supportLayout.replaceAll('-',' ')));
   output.append(el('p',source+' · '+r.footprint.widthStuds+' × '+r.footprint.depthStuds+' × '+r.footprint.heightStuds+' studs. Captured snapshot; review again after editing or choosing another candidate.','technique-meta'));
   output.append(el('p',r.counts.warning+' warning(s) · '+r.counts['nominal-pass']+' nominal checks passed · '+r.counts['not-run']+' checks not run. No overall physical pass is assigned.','note'));
   const cards=el('div',null,'verification-check-list');
   for(const c of r.checks){
     const row=el('div',null,'verification-check');
     const header=el('div',null,'verification-check-header');
     header.append(el('strong',c.title),el('span',labels[c.status],'verification-state verification-'+c.status));
     row.append(header,el('p',c.detail,'note'));
     if(c.id==='cad'&&r.evidence.cadSections)for(const part of r.evidence.cadSections.parts){
       const link=el('a','LDraw '+part.id+' · '+part.author+' (CC BY 4.0)');link.href=part.sourceUrl;link.target='_blank';link.rel='noopener noreferrer';row.append(link);
     }
     if(c.id==='cad-axial'&&r.evidence.cadAxialEnvelopes){
       const x=r.evidence.cadAxialEnvelopes,details=el('details');
       details.append(el('summary','CAD pair evidence and missing variants'));
       for(const m of x.models){
         if(m.mappingScope)details.append(el('p',m.mappingScope,'note'));
         for(const variant of m.sourceVariants||[m]){
           const link=el('a','LDraw '+variant.id+' · '+variant.author+' · source axis '+variant.sourceAxis+' (CC BY 4.0)');
           link.href=variant.sourceUrl;link.target='_blank';link.rel='noopener noreferrer';const line=el('p');line.append(link);details.append(line);
         }
       }
       for(const m of x.missing)details.append(el('p',m.id+': '+m.reason,'note'));
       for(const p of x.pairs.filter(p=>p.status.startsWith('possible')))details.append(el('p',p.placementIds.join(' / ')+': '+p.status.replaceAll('-',' ')+' · axial gap at witness '+p.axialGapAtWitnessStuds+' studs','drivetrain-issue'));
       for(const p of x.coverage.filter(p=>p.status==='possible-host-extent-overhang'))details.append(el('p',p.placementIds.join(' / ')+': outer axial extent margin '+p.minimumAxialExtentMarginStuds+' studs','drivetrain-issue'));
       details.append(el('p',x.scope,'note'),el('p',x.limitations,'note'));row.append(details);
       showSpacerStudy(row,r.evidence.cadSpacerStudy);
     }
     if(c.id==='cad-frame')showFrameCAD(row,r.evidence.cadFrame);
     if(c.id==='cad-bearing')showBearingRotation(row,r.evidence.cadBearingRotation);
     if(c.id==='physical')showPhysical(row,r.evidence.physicalMeasurements);
     cards.append(row);
   }
   output.append(cards,el('p',r.scope,'note'));
   dashboard?.set(r,worksheets);prototypePack?.set(r);
   cad.disabled=!r.cad.supported;save.disabled=false;controls();
 }
 function capture(raw,label){
   clear();
   try{
     source=label;
     show(V.analyse(raw));
     if(report.status!=='static-review-rejected')bearingForm?.set(report.placements);
     say('Captured and checked original placements locally. CAD loading is optional; physical testing remains outstanding.',report.status==='static-review-rejected');
   }catch(e){clear();say('Cannot create verification report: '+e.message,true);}
 }
 selected.onclick=()=>{
   const p=root.TechnicMechanismSelection?.current?.();
   if(p?.kind!=='two-stage-gearbox'){clear();say('Generate and select an original two-stage gearbox first.',true);return;}
   capture(p.placements,'Selected generated proposal');
 };
 editor.onclick=()=>{
   const snapshot=root.TechnicEditor?.snapshot?.();
   if(snapshot?.kind!=='custom'||!Array.isArray(snapshot.result?.placements)){
     clear();say('Open an original compound gearbox in the 3D editor first.',true);return;
   }
   capture(snapshot.result.placements,'3D editor snapshot');
 };
 cad.onclick=async()=>{
   if(!report?.cad.supported||cad.disabled)return;
   const request=++revision,active=report;
   cad.disabled=true;save.disabled=true;controls(true);
   say('Loading reference bundles for the captured gearbox…');
   let meshes=null;
   try{
     if(!root.LDrawPreview?.get)throw Error('CAD mesh service unavailable.');
     meshes=Object.fromEntries(await Promise.all(active.cad.partIds.map(async id=>[id,await root.LDrawPreview.get(id)])));
   }catch(e){/* missing CAD data is a distinct unavailable state, not a pass */}
   if(request!==revision||report!==active)return;
   try{
     const nextCAD={...cadState,cadRequested:true,meshes};
     const next=V.analyse(active.placements,{...nextCAD,...worksheets});
     cadState=nextCAD;show(next);
     const checked=report.checks.find(c=>c.id==='cad');
     say(checked.status==='unavailable'?'CAD review unavailable; other recomputed checks are retained.':'CAD comparison completed for the captured geometry. Nominal-model warnings remain visible.',checked.status==='unavailable');
   }catch(e){show(active);say('Cannot complete CAD review: '+e.message,true);}
 };
 if(axialCad)axialCad.onclick=async()=>{
   if(!report?.axialCad.supported||axialCad.disabled)return;
   const request=++revision,active=report;
   cad.disabled=true;save.disabled=true;controls(true);
   say('Loading exact gear, bush, axle and stationary frame CAD for the captured stack…');
   // Both documented half-bush variants are original official LDraw
   // source archives shipped with this preview; other CAD comes from
   // the existing release service. No database/catalogue mutation.
   const halfIds=['32123a','32123b'];
   const local=active.axialCad.loadIds.some(id=>halfIds.includes(id))?
     Promise.resolve().then(async()=>{
       const response=await fetch('cad-axial-half-bushes.json');
       if(!response.ok)throw Error('Official half-bush bundle unavailable.');
       return response.json();
     }):null;
   const loadIds=[...new Set([...active.axialCad.loadIds,...active.frameCad.loadIds])];
   const settled=await Promise.allSettled(loadIds.map(async id=>{
     if(halfIds.includes(id)){
       const bundle=(await local)?.[id];
       if(bundle?.root!=='parts/'+id+'.dat')throw Error('Wrong half-bush source bundle.');
       return [id,root.LDrawPreview.parse(bundle)];
     }
     return [id,await root.LDrawPreview.get(id)];
   }));
   if(request!==revision||report!==active)return;
   try{
     const nextCAD={...cadState,axialCadRequested:true,axialMeshes:Object.fromEntries(settled.filter(x=>x.status==='fulfilled').map(x=>x.value))};
     const next=V.analyse(active.placements,{...nextCAD,...worksheets});
     cadState=nextCAD;show(next);
     const checked=report.checks.find(c=>c.id==='cad-axial');
     say(checked.status==='unavailable'?'CAD axial review unavailable; nominal checks remain visible.':'CAD axial and stationary frame reviews completed for this snapshot. Missing variants and possible interactions remain explicit.',checked.status==='unavailable');
   }catch(e){show(active);say('Cannot complete CAD axial review: '+e.message,true);}
 };
 const downloadFile=(content,name,mime)=>{
   const url=URL.createObjectURL(new Blob([content],{type:mime})),a=el('a');
   a.href=url;a.download=name;document.body.append(a);a.click();a.remove();URL.revokeObjectURL(url);
 };
 const download=(payload,name)=>downloadFile(JSON.stringify(payload,null,2),name,'application/json');
 if(template)template.onclick=()=>{
   if(template.disabled||!report)return;
   try{download(Physical.axialTemplate(report.placements),'technic-axial-measurement-template.json');say('Downloaded a blank axial worksheet tied to this exact placement snapshot. Open it in Physical axle clearance calibration.');}
   catch(e){say('Cannot create axial template: '+e.message,true);}
 };
 if(picker)picker.onchange=async()=>{
   const file=picker.files?.[0];if(!file||picker.disabled||!report)return;
   const request=++revision,active=report;
   controls(true);cad.disabled=true;save.disabled=true;
   try{
     if(file.size>256*1024)throw Error('Measurement worksheet exceeds 256 KB.');
     const payload=Physical.normalise(JSON.parse(await file.text()));
     if(request!==revision||report!==active)return;
     const next={...worksheets,[payload.kind+'Worksheet']:payload.worksheet};
     const reviewed=V.analyse(active.placements,{...cadState,...next});
     worksheets=next;show(reviewed);
     if(payload.kind==='bearing')bearingForm?.set(report.placements,payload.worksheet);
     say('Attached '+payload.kind+' worksheet from validated entries. All derived comparisons were recomputed. No physical approval.');
   }catch(e){if(request===revision&&report===active){show(active);say('Cannot attach worksheet: '+e.message,true);}}
   finally{picker.value='';}
 };
 if(remove)remove.onclick=()=>{
   if(remove.disabled||!report)return;
   try{const reviewed=V.analyse(report.placements,cadState);worksheets={};show(reviewed);bearingForm?.set(report.placements);say('Removed attached readings from this report. Original files and editor unchanged.');}
   catch(e){say('Cannot remove readings: '+e.message,true);}
 };
 save.onclick=()=>{
   if(!report||save.disabled)return;
   if(bearingForm?.dirty()){say('Bearing worksheet has unattached edits. Calculate and attach them before exporting.',true);return;}
   try{
     // The full report was computed from a cloned canonical placement snapshot;
     // never accept a supplied claim or substitute current editor geometry.
     download(report,'technic-gearbox-verification-review.json');
     say('Downloaded the captured original geometry, parts list and check evidence. Not physical certification.');
   }catch(e){say('Cannot export verification review: '+e.message,true);}
 };
 const bearingContainer=q('#gearbox-verification-bearing-entry');
 if(bearingContainer&&root.TechnicBearingPhysicalUI)bearingForm=root.TechnicBearingPhysicalUI.create(bearingContainer,{download,say,apply(payload){
   if(!report||save.disabled||report.status==='static-review-rejected')return false;
   try{
     const n=Physical.normalise(payload),next={...worksheets,bearingWorksheet:n.worksheet},reviewed=V.analyse(report.placements,{...cadState,...next});
     worksheets=next;show(reviewed);say('Attached bearing worksheet from validated readings. CAD warnings remain visible.');return true;
   }catch(e){say('Cannot attach bearing readings: '+e.message,true);return false;}
 }});
 const dashboardContainer=q('#gearbox-verification-dashboard');
 if(dashboardContainer&&root.TechnicGearboxValidationDashboardUI)dashboard=root.TechnicGearboxValidationDashboardUI.create(dashboardContainer,{
   download,say,hasUnattachedEdits:()=>!!bearingForm?.dirty(),
   open(entry){
     if(!entry)throw Error('Tracked design no longer exists.');
     const next=V.analyse(entry.placements,entry.worksheets);
     clear();source='Tracked design: '+entry.title;worksheets=entry.worksheets;show(next);
     if(next.status!=='static-review-rejected')bearingForm?.set(next.placements,worksheets.bearingWorksheet??null);
     say('Opened exact raw snapshot and attached worksheets. Load CAD references again to recompute CAD evidence; tracked session summary is retained until explicitly updated.');
   }});
 const packContainer=q('#gearbox-verification-prototype-pack');
 if(packContainer&&root.TechnicGearboxPrototypePackUI)prototypePack=root.TechnicGearboxPrototypePackUI.create(packContainer,{downloadFile,say,hasUnattachedEdits:()=>!!bearingForm?.dirty()});
 clear();say('Generate or open a nominal two-stage gearbox to begin.');
})(window);
