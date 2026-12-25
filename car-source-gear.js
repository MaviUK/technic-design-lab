/* Co-design a retained 16T input stage around an immutable sprung body.
 * This is a nominal two-shaft mechanism, not a complete transmission. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports,api=factory(local?require('./connections'):root.TechnicConnections,local?require('./editor-model'):root.TechnicEditorModel,local?require('./car-sprung-body'):root.TechnicSprungBody,local?require('./car-source-driveline'):root.TechnicSourceDriveline,local?require('./car-gear-transmission'):root.TechnicGearTransmission,local?require('./cad-shock-diagnostic'):root.TechnicShockDiagnostic,local?require('./cad-native-parts'):root.TechnicCadNativeParts);
 if(local)module.exports=api;else root.TechnicSourceGear=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(C,M,SB,SD,G,Diag,Native){
 'use strict';
 const schema='technic-source-body-gearing-v1',scope='Two independently retained parallel shafts and a real mapped 16T spur pair with nominal sampled 1:1 reverse rotation. Original body, suspension, all prior dependencies and rear shaft interface remain unchanged. Phase is a nominal preview; actual gear mesh, torque, transmission selection, access, actual spring wire, fit and buildability are not certified.',policy=Object.freeze({maximumParents:4,addedParts:15}),copy=x=>JSON.parse(JSON.stringify(x)),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),cells=p=>p.rod?[{box:p.rod.box}]:p.cells;
 function check(study,body,drive,r){
   const ctx=SB.context(study,body.bodyParentId),e=drive.sourceDriveEvidence;
   if(drive.sourceDriveParentId!==body.id||!e||!same(drive.kinematics,body.kinematics)||!same(drive.pairs,body.pairs))throw Error('Invalid original supported axle identity.');
   const parent=SD.check(study,body,{ok:true,placements:drive.placements,summary:e.shaft,stations:e.stations,collinearStationPairs:e.collinearStationPairs,clearRoutes:e.clearRoutes,geometries:e.geometries,attempts:e.attempts});
   if(!same(parent.evidence,e))throw Error('Original shaft evidence changed.');
   if(!r?.ok||!r.summary?.nominalGearStageInstalled||r.summary.transmissionReallocated!==null||r.placements.length!==drive.placements.length+policy.addedParts)throw Error('No exact source-body gear stage.');
   if(!same(r.placements.slice(0,body.placements.length),body.placements)||drive.placements.some((p,i)=>p.id!=='drive-shaft'&&!same(r.placements[i],p)))throw Error('Immutable body or original axle support changed.');
   const added=r.placements.filter(p=>p.id==='drive-shaft'||p.id.startsWith('train-')),validation=C.validateAssembly(r.placements),keys=new Set(validation.mates.map(m=>JSON.stringify(m)));
   if(!validation.ok||validation.components.length!==1||parent.validation.mates.some(m=>!keys.has(JSON.stringify(m)))||added.some(p=>!Object.hasOwn(Native.parts,p.part)||p.part==='73129'))throw Error('Original dependencies or mapped inventory changed.');
   if(added.map(C.place).some(p=>cells(p).some(c=>ctx.reserved.zones.some(z=>z.id!=='rear-drive'&&z.status==='reserved'&&C.cellOverlap(c,{box:z.box})))))throw Error('Protected original bay consumed.');
   const full=ctx.motion.verify(r.placements);if(!full.ok)throw Error(full.reason);
   const diag=Diag.exportDiagnostic(r.placements),before=parent.diag;
   if(!same(diag.shocks,before.shocks)||diag.originalPlacementCount!==r.placements.length)throw Error('Source shock geometry changed.');
   const evidence={schema,status:'nominal-source-body-retained-gear-stage',driveParentId:drive.id,bodyParentId:body.id,baseParts:drive.placements.length,parts:r.placements.length,installedGears:2,retainedMates:parent.validation.mates.length,gear:r.summary,geometries:r.geometries,stations:r.stations,stationPairs:r.stationPairs,clearGearStages:r.clearGearStages,attempts:r.attempts,originalMotion:e.motion,motion:full.motion,sourceShockDiagnostic:full.sourceShockDiagnostic,separation:full.separation,actualCompressedWireVerified:false,independentCADAccepted:false,driveToWheelsVerified:false,physicalFitCertified:false,scope};
   return {evidence,validation,diag};
 }
 function generate(study,bodies,drives,progress=()=>{}){
   const candidates=[],diagnostics=[];
   for(const drive of drives.candidates.slice(0,policy.maximumParents)){
     const body=bodies.candidates.find(c=>c.id===drive.sourceDriveParentId);if(!body){diagnostics.push({driveParentId:drive.id,reason:'Missing exact body parent'});continue;}
     progress('Testing independently pinned 16T gear stages in '+drive.id+'…');
     try{
       const r=G.solveSource(drive,study.mechanical.study.target);
       if(!r.ok){diagnostics.push({driveParentId:drive.id,...r});continue;}
       const {evidence:e}=check(study,body,drive,r),id='source-gear-'+drive.id,label=drive.label+' · retained 1:1 gear stage',summary={...copy(drive.summary),id,label,status:e.status,parts:e.parts,motion:e.motion,phase:e.gear.phase,sourceShockDiagnostic:e.sourceShockDiagnostic,separation:e.separation,sourceGearEvidence:e,physicalFitCertified:false};
       // Do not inherit the standalone axle evidence under its own key;
       // the original axle remains selectable separately.
       delete summary.sourceDriveEvidence;
       candidates.push({id,label,sourceGearParentId:drive.id,config:copy(drive.config),placements:r.placements,kinematics:copy(drive.kinematics),pairs:copy(drive.pairs),summary,sourceGearEvidence:e,physicalFitCertified:false});
     }catch(e){diagnostics.push({driveParentId:drive.id,reason:e.message,physicalFitCertified:false});}
   }
   if(!drives.candidates.length)diagnostics.push({reason:'No source-supported shaft parent',physicalFitCertified:false});
   return {schema,status:candidates.length?'nominal-source-body-gearing-candidates':'withheld',candidates,diagnostics,policy,physicalFitCertified:false,independentCADAccepted:false,scope};
 }
 function exportStudy(study,bodies,drives,gears,id){
   const c=gears.candidates.find(q=>q.id===id),drive=drives.candidates.find(q=>q.id===c?.sourceGearParentId);if(!drive)throw Error('Choose a generated source-body retained gear stage.');
   const exact=SD.exportStudy(study,bodies,drives,drive.id),fresh=generate(study,bodies,{candidates:[drive]}).candidates[0];
   if(!fresh||!same(exact.placements,drive.placements)||!same(fresh,c))throw Error('Source gear geometry or engineering evidence changed.');
   return {schema,candidateId:id,driveParentId:drive.id,placements:c.placements,bom:M.bom(c.placements),validation:C.validateAssembly(c.placements),kinematics:c.kinematics,pairs:c.pairs,evidence:c.sourceGearEvidence,sourceDiagnostic:Diag.exportDiagnostic(c.placements),scope,physicalFitCertified:false,independentCADAccepted:false,completedVehicle:false};
 }
 return Object.freeze({schema,policy,scope,generate,exportStudy,check,pose:G.pose});
});
