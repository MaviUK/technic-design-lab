/* Original motion-protected whole-vehicle body lane. Static actual part
 * geometry and continuous swept interfaces, not a physical motion guarantee. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports,api=factory(local?require('./connections'):root.TechnicConnections,local?require('./editor-model'):root.TechnicEditorModel,local?require('./car-packaging'):root.TechnicCarPackaging,local?require('./car-coordinated-body'):root.TechnicCoordinatedBody,local?require('./car-combined-motion'):root.TechnicCombinedMotion,local?require('./car-sprung-steering'):root.TechnicSprungSteering,local?require('./car-steering-integration'):root.TechnicSteeringIntegration,local?require('./car-suspension-integration'):root.TechnicSuspensionIntegration,local?require('./car-mechanical-integration'):root.TechnicMechanicalIntegration,local?require('./cad-bridge'):root.TechnicCadBridge,local?require('./cad-native-parts'):root.TechnicCadNativeParts);
 if(local)module.exports=api;else root.TechnicMotionBody=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(C,M,P,Body,Combined,SS,ST,SU,ME,B,Native){
 'use strict';
 const schema='technic-motion-protected-body-v1',policy=Object.freeze({maxLanes:2,maxFrameTrials:2,maxSteeringAlternativesPerPackage:1,maxAddedModules:6,minAddedModules:1,minimumHullGain:.05});
 const scope='Original body generated around the exact independent front steering and unsprung rear articulation package. Nominal outward-rounded continuous swept cell boxes protect all three controls; final exact neutral and full motion audits repeated. No springs, steering rack, drivetrain, load, physical clearances, assembly certification or independent CAD acceptance.';
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),cells=p=>p.rod?[{box:p.rod.box}]:p.cells,mapped=id=>Object.hasOwn(Native.parts,id),copy=x=>JSON.parse(JSON.stringify(x));
 // Rebuild an audited original mounted chassis with a smaller standard frame,
 // keeping the exact original wheel targets, all spatial bays and package.
 function alternate(mechanical,source,width){
   if(!source?.mountedPlacements?.length||!mechanical.candidates.includes(source)||![5,7].includes(width)||width>=source.config.width)throw Error('Invalid bounded alternate chassis width.');
   const original=ME.exportStudy(mechanical,source.id),config={...copy(source.config),width,kind:'stacked',bridgeSign:0},alt=ME.alternateMounted(mechanical,source,config);
   if(!alt)return null;
   const summary={...alt.summary,status:'nominal-mounted-wheel-study',bearingContacts:alt.summary.mounts.reduce((n,m)=>n+m.bearingContacts.length,0),installedWheels:4};
   for(const key of ['chassisParts','bodyModules','bodyPins','bodyStructureHull','bodySearch'])delete summary[key];
   const trial={...mechanical,candidates:[{...alt,summary}]};
   const checked=ME.exportStudy(trial,alt.id);
   if(!checked.validation.ok||!same(checked.mounts.map(m=>[m.role,m.sign,m.centre]),original.mounts.map(m=>[m.role,m.sign,m.centre]))||trial.candidates[0].pkg!==source.pkg)throw Error('Reframed chassis changed the original neutral wheel targets or package.');
   const originalBays=original.remainingZones.map(z=>({id:z.id,box:copy(z.box)})),actualBays=checked.remainingZones.map(z=>({id:z.id,box:copy(z.box)}));
   if(originalBays.some(a=>{const b=actualBays.find(b=>b.id===a.id);return !b||a.box.min.some((x,i)=>b.box.min[i]>x+1e-7||b.box.max[i]<a.box.max[i]-1e-7);}))throw Error('Alternate stationary chassis reduces an originally protected bay.');
   const frameReplan={sourceCandidateId:source.id,originalConfig:copy(source.config),actualConfig:copy(config),originalParts:source.mountedPlacements.length,reframedParts:checked.placements.length,originalWheelTargetsRetained:true,originalPackageRetained:true,originalBaysNotReduced:true,physicalFitCertified:false};
   trial.candidates[0].frameReplan=frameReplan;
   return trial;
 }
 function context(study,id){
   const {original,verify:verifyMotion}=Combined.bodyVerifier(study,id),s=study.mechanical.candidates.find(s=>s.id===original.sourceCandidateId),target=study.mechanical.study.target;
   if(!B.verifyRoundTrip(original.placements).unchanged)throw Error('Original moving assembly lacks complete checked native transfer.');
   const moving=Object.keys({...original.kinematics.front.groups,...original.kinematics.rear.groups}),movingSet=new Set(moving),swept=SS.envelopes(original.placements,original.kinematics,[],original.motion).filter(c=>c.group!=='fixed');
   if(!swept.length||!['front','rear'].every(g=>swept.some(c=>c.group===g)))throw Error('Missing swept group geometry.');
   const base={placements:copy(original.placements),metricExcludedIds:moving,idPrefix:"body-motion-"},reserved={...s.pkg,zones:original.remainingZones.map(z=>({...z,status:s.pkg.zones.find(q=>q.id===z.id)?.status==='reserved'?'reserved':z.status})),wheelReservations:[...s.pkg.wheelReservations,...swept]};
   const originalMates=new Set(original.validation.mates.map(m=>JSON.stringify(m)));
   function verify(raw){
     const clean=M.validate(raw),validation=C.validateAssembly(clean),conflicts=[];
     if(!same(clean.slice(0,base.placements.length),base.placements))conflicts.push('Motion parent changed');
     const now=new Set(validation.mates.map(m=>JSON.stringify(m)));
     if([...originalMates].some(m=>!now.has(m))||validation.mates.some(m=>(movingSet.has(m.shaft)||movingSet.has(m.host))&&!originalMates.has(JSON.stringify(m))))conflicts.push('Original contacts or moving attachments changed');
     for(const p of clean.slice(base.placements.length).map(C.place)){
       if(!mapped(p.part)||p.def.geometryStatus!=='nominal')conflicts.push(p.id+': not source mapped');
       for(const c of cells(p)){
         if(!P.hullBox(target,c.box,!!p.def.cadHandedMate).inside)conflicts.push(p.id+': outside hull');
         if(reserved.wheelReservations.some(w=>C.cellOverlap(c,w)))conflicts.push(p.id+': intersects continuous motion reservation');
         if(reserved.zones.some(z=>z.status==='reserved'&&C.cellOverlap(c,{box:z.box})))conflicts.push(p.id+': reserved bay');
       }
     }
     return {ok:validation.ok&&validation.components.length===1&&!conflicts.length,validation,conflicts,bom:M.bom(clean)};
   }
   return {target,s,original,base,reserved,swept,verify,verifyMotion};
 }
 function verifyDesign(ctx,design){
   if(design.motionParentId!==ctx.original.candidateId||!Array.isArray(design.bodyModules)||design.bodyModules.length!==design.moduleCount||design.moduleCount<policy.minAddedModules||design.moduleCount>policy.maxAddedModules||design.physicalFitCertified!==false)throw Error('Motion body candidate identity changed.');
   const v=Body.verifyMounted(ctx.target,ctx.base,{placements:design.placements,modules:design.bodyModules},ctx.verify);
   if(!B.verifyRoundTrip(v.placements).unchanged)throw Error('Motion body round trip changed.');
   const r=ctx.verifyMotion(v.placements);
   if(!r.ok)throw Error(r.reason);
   const baseline=Body.verifyMounted(ctx.target,ctx.base,{placements:ctx.base.placements,modules:[]},ctx.verify),h0=Body.hullScore(baseline.review),h1=Body.hullScore(v.review);
   if(h1<h0+policy.minimumHullGain||v.review.outsideHullVoxels>baseline.review.outsideHullVoxels||design.hullScore!==h1)throw Error('Motion body hull gain failed.');
   const evidence={schema,status:'nominal-motion-protected-body',parentId:ctx.original.candidateId,steeringArchitecture:ctx.original.review.config.dual?'dual-kingpin':'compact-single-kingpin',steeringParentId:ctx.original.parentIds.front,rearParentId:ctx.original.parentIds.rear,retainedOriginalBodyModules:ctx.original.retainedBodyModules.length,addedModules:design.moduleCount,baseParts:ctx.base.placements.length,parts:v.placements.length,protectedMovingParts:ctx.base.metricExcludedIds.length,sweptCells:ctx.swept.length,before:ctx.original.motion,after:r.motion,continuousSeparation:r.separation,originalMates:ctx.original.validation.mates.length,...(ctx.s.frameReplan?{frameReplan:copy(ctx.s.frameReplan)}:{}),hullBefore:h0,hullAfter:h1,independentCADAccepted:false,physicalFitCertified:false,scope};
   if(design.motionEvidence&&!same(design.motionEvidence,evidence))throw Error("Stored motion evidence changed.");
   return {evidence,placements:v.placements,bom:v.bom};
 }
 function prepare(mechanical){
   const steering=ST.generate(mechanical),reinforced=ST.generateReinforced(mechanical,steering),suspension=SU.generate(mechanical);return Combined.generate(mechanical,steering,reinforced,suspension);
 }
 function generate(mechanical,progress=()=>{}){
   progress('Generating exact front steering and independent rear articulation packages…');
   const study=prepare(mechanical),original=generateFromStudy(study,progress);return replan(mechanical,steeringCompetition(study,original,progress),progress);
 }
 function generateFromStudy(study,progress=()=>{},variant=null){
   if(variant!==null&&!['compact-steering','dual-kingpin'].includes(variant))throw Error('Unknown steering architecture variant.');
   const candidates=[],diagnostics=[];
   for(const c of study.candidates.slice(0,policy.maxLanes)){
     if(!c.placements.length){diagnostics.push({id:c.id,reason:c.summary.reason});continue;}
     if(variant&&((variant==='dual-kingpin')!==c.config.dual)){diagnostics.push({id:c.id,reason:'Variant differs from exact front parent.'});continue;}
     progress('Searching body modules outside continuous moving envelopes for '+c.id+'…');
     try{
       const ctx=context(study,c.id),growth=Body.growMounted(ctx.target,ctx.reserved,ctx.base,ctx.verify,ctx.s.pkg.enginePosition==='front'?'surface':'balanced',policy.maxAddedModules,mapped,true),id='motion-body-'+ctx.s.summary.packageId+(ctx.s.frameReplan?'-reframed-'+ctx.s.config.width:'')+(variant?'-'+variant:'');
       const design={id,familyId:id,motionParentId:c.id,frontEnd:ctx.target.frontEnd,ground:0,placements:growth.placements,bodyModules:growth.modules,moduleCount:growth.modules.length,hullScore:growth.score,physicalFitCertified:false};
       const checked=verifyDesign(ctx,design);
       candidates.push({design:{...design,motionEvidence:checked.evidence},family:{id,kind:ctx.s.frameReplan?'reframed-motion-protected-unsprung':'motion-protected-unsprung',packageId:ctx.s.summary.packageId,architecture:'coordinated-motion-protected-body / '+checked.evidence.steeringArchitecture,changes:ctx.s.frameReplan?[copy(ctx.s.frameReplan)]:[],mechanical:{bearingContacts:ctx.original.mounts.reduce((n,m)=>n+(m.bearings??0),0),mounts:ctx.original.mounts,physicalFitCertified:false}},label:ctx.s.summary.packageId+' / '+(ctx.s.frameReplan?'reframed '+ctx.s.config.width+'L / ':'')+'motion-protected unsprung body'+(variant?' / '+variant:''),physicalFitCertified:false});
     }catch(e){diagnostics.push({id:c.id,reason:e.message});}
   }
   return {schema,status:candidates.length?'nominal-motion-protected-candidates':'withheld',candidates,diagnostics,independentCADAccepted:false,physicalFitCertified:false,scope};
 }
 // Compete with the other actual front mechanism on the exact same
 // stationary chassis and rear parent. Native CAD mapping and swept-body
 // gates apply independently; the original accepted contender stays intact.
 function steeringCompetition(study,original,progress=()=>{}){
   const candidates=original.candidates.slice(),diagnostics=original.diagnostics.slice(),steeringTrials=[];
   for(const row of original.candidates){
     const parent=study.candidates.find(c=>c.id===row.design.motionParentId);
     if(!parent?.placements.length)continue;
     const pkg=row.family.packageId,variant=parent.config.dual?'compact-steering':'dual-kingpin',other=parent.config.dual?study.steering:study.reinforced;
     if(!other?.candidates.some(c=>c.summary.packageId===pkg&&c.placements.length))continue;
     const t={packageId:pkg,parentId:row.design.id,variant,status:'withheld',physicalFitCertified:false};steeringTrials.push(t);
     try{
       const mechanical={...study.mechanical,candidates:study.mechanical.candidates.filter(c=>c.summary.packageId===pkg)};
       if(mechanical.candidates.length!==1)throw Error('Steering competition requires one exact stationary package.');
       progress('Testing '+variant+' alternative on the same '+pkg+' chassis…');
       const alternateStudy=Combined.generate(mechanical,parent.config.dual?study.steering:null,parent.config.dual?null:study.reinforced,study.suspension),alt=alternateStudy.candidates[0];
       if(!alt?.placements.length||alt.config.dual===parent.config.dual||alt.config.rearId!==parent.config.rearId){t.reason='No distinct independently accepted front mechanism with the same rear parent.';continue;}
       const r=generateFromStudy(alternateStudy,progress,variant);
       if(!r.candidates.length){t.reason='Alternate mechanism body withheld by exact mapped/swept body gates.';t.diagnostics=r.diagnostics;continue;}
       const next=r.candidates[0];
       if(Object.keys(row.design.motionEvidence.after.rear.sides).some(g=>{const a=row.design.motionEvidence.after.rear.sides[g],b=next.design.motionEvidence.after.rear.sides[g];return b.minDegrees>a.minDegrees+1e-7||b.maxDegrees<a.maxDegrees-1e-7||b.bumpStuds+1e-7<a.bumpStuds||b.droopStuds-1e-7>a.droopStuds;})){t.reason='Alternate steering reduced original rear articulation.';continue;}
       if(next.design.motionEvidence.steeringArchitecture===row.design.motionEvidence.steeringArchitecture||next.design.placements.length===row.design.placements.length&&same(next.design.placements,row.design.placements))throw Error('Steering alternative did not change the exact architecture.');
       candidates.push(next);t.status='nominal-competing-steering-body';t.candidateId=next.design.id;
     }catch(e){t.reason=e.message;}
   }
   return {...original,candidates,diagnostics,steeringTrials};
 }
 // If the legacy chassis does not reach a protected body, search at most two
 // narrower standard-width frames. Never weaken the original motion gates.
 function replan(mechanical,original,progress=()=>{}){
   const candidates=original.candidates.slice(),diagnostics=original.diagnostics.slice(),trials=[],steeringTrials=(original.steeringTrials??[]).slice();
   for(const source of mechanical.candidates){
     if(!source.mountedPlacements?.length||candidates.some(c=>c.family.packageId===source.summary.packageId))continue;
     for(const width of [7,5].filter(w=>w<source.config.width).slice(0,policy.maxFrameTrials)){
       const log={packageId:source.summary.packageId,originalWidth:source.config.width,width,status:'withheld'};trials.push(log);
       try{
         progress('Testing '+width+'L narrower original-package chassis for '+source.summary.packageId+'…');
         const trial=alternate(mechanical,source,width);
         if(!trial){log.reason='Alternate stationary chassis failed original exact package checks.';continue;}
         const suspension=SU.generate(trial);
         if(!suspension.candidates.some(c=>c.placements.length)){log.reason='Alternate rear arm failed exact minimum travel.';log.rearFailures=suspension.candidates[0]?.summary.failures;continue;}
         const steering=ST.generate(trial),reinforced=ST.generateReinforced(trial,steering),combined=Combined.generate(trial,steering,reinforced,suspension),r=generateFromStudy(combined,progress);
         if(!r.candidates.length){log.reason='Alternate full motion-protected body withheld.';log.diagnostics=r.diagnostics;continue;}
         const competing=steeringCompetition(combined,r,progress);candidates.push(...competing.candidates);steeringTrials.push(...competing.steeringTrials);log.status='nominal-reframed-motion-body';log.candidateId=r.candidates[0].design.id;break;
       }catch(e){log.reason=e.message;}
     }
   }
   return {...original,status:candidates.length?'nominal-motion-protected-candidates':'withheld',candidates,diagnostics,frameTrials:trials,steeringTrials};
 }
 return Object.freeze({generate,prepare,generateFromStudy,replan,steeringCompetition,alternate,context,verifyDesign,policy,schema,scope});
});
