/* Original source-body gear/pinion co-design. Differential and universal
 * joints are still hypothetical packaging; never add them to the BOM. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports,api=factory(local?require('./connections'):root.TechnicConnections,local?require('./editor-model'):root.TechnicEditorModel,local?require('./car-sprung-body'):root.TechnicSprungBody,local?require('./car-source-gear'):root.TechnicSourceGear,local?require('./car-rear-drive'):root.TechnicRearDrive,local?require('./cad-shock-diagnostic'):root.TechnicShockDiagnostic,local?require('./cad-native-parts'):root.TechnicCadNativeParts);
 if(local)module.exports=api;else root.TechnicSourceRear=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(C,M,SB,SG,R,Diag,Native){
 'use strict';
 const schema='technic-source-body-rear-pinion-v1',scope='Original mapped retained 12T double-bevel output pinion and two keyed stops, coordinated with the retained 16T stage without changing any original body, stationary support or moving dependency. Nominal axial float, prior complete source-aware travel and all exact connections re-audited. Differential and articulated wheel routes are only blocked/uninstalled packaging hypotheses; no actual bevel mesh, engine or wheel torque, compressed-wire geometry, loading, assembly access or physical certification.',policy=Object.freeze({maximumParents:4,addedParts:3}),copy=x=>JSON.parse(JSON.stringify(x)),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),cells=p=>p.rod?[{box:p.rod.box}]:p.cells,
 gearChangeIds=new Set(['drive-shaft','train-main-gear','train-main-gear-low','train-main-gear-high','train-input-gear','train-input-gear-low','train-input-gear-high']),pinionIds=new Set(['rear-pinion','rear-pinion-low','rear-pinion-high']);
 function check(study,body,drive,gear,r){
   const ctx=SB.context(study,body.bodyParentId),e=gear.sourceGearEvidence;
   if(gear.sourceGearParentId!==drive.id||!e||!same(gear.kinematics,drive.kinematics)||!same(gear.pairs,drive.pairs))throw Error('Invalid original gear stage identity.');
   const parent=SG.check(study,body,drive,{ok:true,placements:gear.placements,summary:e.gear,geometries:e.geometries,stations:e.stations,stationPairs:e.stationPairs,clearGearStages:e.clearGearStages,attempts:e.attempts});
   if(!same(parent.evidence,e))throw Error('Original gear evidence changed.');
   if(!r?.ok||!r.summary?.retainedPinionInstalled||r.summary.gearStage.transmissionReallocated!==null||r.placements.length!==gear.placements.length+policy.addedParts)throw Error('No exact retained rear pinion candidate.');
   const changed=gear.placements.filter((p,i)=>!same(p,r.placements[i])).map(p=>p.id);
   if(!same(r.placements.slice(0,body.placements.length),body.placements)||changed.some(id=>!gearChangeIds.has(id))||!same(changed,r.summary.gearOutputReplan?.changedPartIds??[])||r.placements.slice(gear.placements.length).some(p=>!pinionIds.has(p.id)))throw Error('Immutable body or existing support geometry changed.');
   const added=r.placements.filter(p=>changed.includes(p.id)||pinionIds.has(p.id)),validation=C.validateAssembly(r.placements),parentKeys=new Set(parent.validation.mates.map(m=>JSON.stringify(m))),keys=new Set(validation.mates.map(m=>JSON.stringify(m))),newMates=validation.mates.filter(m=>!parentKeys.has(JSON.stringify(m)));
   if(!validation.ok||validation.components.length!==1||parent.validation.mates.some(m=>!keys.has(JSON.stringify(m)))||newMates.length!==3||![...pinionIds].every(id=>newMates.some(m=>m.shaft==='drive-shaft'&&m.host===id&&m.type==='keyed'))||added.some(p=>!Object.hasOwn(Native.parts,p.part)||p.part==='73129'))throw Error('Original dependencies or mapped inventory changed.');
   if(added.map(C.place).some(p=>cells(p).some(c=>ctx.reserved.zones.some(z=>z.id!=='rear-drive'&&z.status==='reserved'&&C.cellOverlap(c,{box:z.box})))))throw Error('Protected original bay consumed.');
   const d=r.summary.differential;if(d.installedDifferential!==false||d.installedHalfShafts!==0||d.driveToWheelsVerified!==false||d.physicalFitCertified!==false)throw Error('Differential packaging must remain uninstalled.');
   const full=ctx.motion.verify(r.placements);if(!full.ok)throw Error(full.reason);
   const diag=Diag.exportDiagnostic(r.placements);
   if(!same(diag.shocks,parent.diag.shocks)||diag.originalPlacementCount!==r.placements.length)throw Error('Source shock geometry changed.');
   const evidence={schema,status:'nominal-source-body-retained-rear-pinion',gearParentId:gear.id,driveParentId:drive.id,bodyParentId:body.id,baseParts:gear.placements.length,parts:r.placements.length,installedRearPinions:1,retainedMates:parent.validation.mates.length,rear:r.summary,attempts:r.attempts,originalMotion:e.motion,motion:full.motion,sourceShockDiagnostic:full.sourceShockDiagnostic,separation:full.separation,actualCompressedWireVerified:false,independentCADAccepted:false,driveToWheelsVerified:false,physicalFitCertified:false,scope};
   return {evidence,validation,diag};
 }
 function generate(study,bodies,drives,gears,progress=()=>{}){
   const candidates=[],diagnostics=[];
   for(const gear of gears.candidates.slice(0,policy.maximumParents)){
     const drive=drives.candidates.find(c=>c.id===gear.sourceGearParentId),body=bodies.candidates.find(c=>c.id===drive?.sourceDriveParentId);
     if(!drive||!body){diagnostics.push({gearParentId:gear.id,reason:'Missing exact source gear ancestry'});continue;}
     progress('Co-designing the retained gear stage and rear bevel output in '+gear.id+'…');
     try{
       const r=R.solveSource(drive,gear,study.mechanical.study.target);
       if(!r.ok){diagnostics.push({gearParentId:gear.id,...r});continue;}
       const {evidence:e}=check(study,body,drive,gear,r),id='source-rear-'+gear.id,label=gear.label+' · retained rear bevel pinion',summary={...copy(gear.summary),id,label,status:e.status,parts:e.parts,motion:e.motion,phase:e.rear.gearStage.phase,sourceShockDiagnostic:e.sourceShockDiagnostic,separation:e.separation,sourceRearEvidence:e,physicalFitCertified:false};
       delete summary.sourceGearEvidence;
       candidates.push({id,label,sourceRearParentId:gear.id,config:copy(gear.config),placements:r.placements,kinematics:copy(gear.kinematics),pairs:copy(gear.pairs),summary,sourceRearEvidence:e,physicalFitCertified:false});
     }catch(e){diagnostics.push({gearParentId:gear.id,reason:e.message,physicalFitCertified:false});}
   }
   if(!gears.candidates.length)diagnostics.push({reason:'No source-supported retained gear stage',physicalFitCertified:false});
   return {schema,status:candidates.length?'nominal-source-body-rear-pinion-candidates':'withheld',candidates,diagnostics,policy,physicalFitCertified:false,independentCADAccepted:false,scope};
 }
 function exportStudy(study,bodies,drives,gears,rears,id){
   const c=rears.candidates.find(q=>q.id===id),gear=gears.candidates.find(q=>q.id===c?.sourceRearParentId);if(!gear)throw Error('Choose a generated source-body retained rear pinion.');
   const exact=SG.exportStudy(study,bodies,drives,gears,gear.id),fresh=generate(study,bodies,drives,{candidates:[gear]}).candidates[0];
   if(!fresh||!same(exact.placements,gear.placements)||!same(fresh,c))throw Error('Source rear pinion or engineering evidence changed.');
   return {schema,candidateId:id,gearParentId:gear.id,placements:c.placements,bom:M.bom(c.placements),validation:C.validateAssembly(c.placements),kinematics:c.kinematics,pairs:c.pairs,evidence:c.sourceRearEvidence,sourceDiagnostic:Diag.exportDiagnostic(c.placements),scope,physicalFitCertified:false,independentCADAccepted:false,completedVehicle:false};
 }
 return Object.freeze({schema,policy,scope,generate,exportStudy,check,pose:R.pose});
});
