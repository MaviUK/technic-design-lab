/* Source-checked spring/body and retained driveshaft co-design.
 * Preserve both source-checked suspension ranges, no wheel torque claim. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports,api=factory(local?require('./connections'):root.TechnicConnections,local?require('./editor-model'):root.TechnicEditorModel,local?require('./car-sprung-body'):root.TechnicSprungBody,local?require('./car-supported-driveline'):root.TechnicSupportedDriveline,local?require('./cad-shock-diagnostic'):root.TechnicShockDiagnostic,local?require('./cad-native-parts'):root.TechnicCadNativeParts);
 if(local)module.exports=api;else root.TechnicSourceDriveline=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(C,M,SB,D,Diag,Native){
 'use strict';
 const schema='technic-source-body-driveline-v1',scope='Exact original rigid-source spring/body layouts compete as potential support structures for a retained longitudinal axle. Two independently two-pin-supported full round bearings, keyed end stops, nominal float and source-aware moving envelopes. No gearbox, differential, wheel torque, compressed-wire, assembly-access or physical certification.',copy=x=>JSON.parse(JSON.stringify(x)),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),cells=p=>p.rod?[{box:p.rod.box}]:p.cells,
 policy=Object.freeze({maxBodyParents:4,addedParts:9});
 function check(study,body,r){
   const ctx=SB.context(study,body.bodyParentId),previous=SB.verifyDesign(ctx,body);
   if(!r?.ok||!r.summary?.shaftInsideRearBayCrossSection||!r.summary.shaftCrossesRearBayLongitudinally||r.summary.relocation!==null||r.summary.transmissionReallocated!==null||!same(r.placements.slice(0,body.placements.length),body.placements)||r.placements.length!==body.placements.length+policy.addedParts)throw Error('No immutable, fully in-bay supported shaft candidate');
   const added=r.placements.slice(body.placements.length),validation=C.validateAssembly(r.placements),keys=new Set(validation.mates.map(m=>JSON.stringify(m)));
   if(!validation.ok||validation.components.length!==1||previous.validation.mates.some(m=>!keys.has(JSON.stringify(m)))||added.some(p=>!Object.hasOwn(Native.parts,p.part)||p.part==='73129')||added.map(C.place).some(p=>cells(p).some(c=>ctx.reserved.zones.some(z=>z.id!=='rear-drive'&&z.status==='reserved'&&C.cellOverlap(c,{box:z.box})))))throw Error('Original stationary dependencies, mapped inventory or reserved bays changed');
   const full=ctx.motion.verify(r.placements);if(!full.ok)throw Error(full.reason);
   const diag=Diag.exportDiagnostic(r.placements),before=Diag.exportDiagnostic(body.placements);
   if(diag.originalPlacementCount!==r.placements.length||!same(diag.shocks,before.shocks))throw Error('Original shock geometry changed');
   const evidence={schema,status:'nominal-source-body-supported-driveline',bodyParentId:body.id,baseParts:body.placements.length,parts:r.placements.length,installedDriveShafts:1,retainedBodyModules:body.bodyModules.length,retainedMates:previous.validation.mates.length,shaft:r.summary,stations:r.stations,collinearStationPairs:r.collinearStationPairs,clearRoutes:r.clearRoutes,geometries:r.geometries,attempts:r.attempts,originalMotion:body.summary.motion,motion:full.motion,sourceShockDiagnostic:full.sourceShockDiagnostic,separation:full.separation,actualCompressedWireVerified:false,independentCADAccepted:false,driveToWheelsVerified:false,physicalFitCertified:false,scope};
   return {evidence,validation,diag};
 }
 function generate(study,bodies,progress=()=>{}){
   const candidates=[],diagnostics=[];
   for(const body of bodies.candidates.slice(0,policy.maxBodyParents)){
     progress('Testing real bearing stations around '+body.id+'…');
     try{
       const r=D.solveSource(body,study.mechanical.study.target);
       if(!r.ok){diagnostics.push({bodyParentId:body.id,...r});continue;}
       const {evidence:e}=check(study,body,r),id='source-drive-'+body.id,label=body.label+' · supported axle',summary={...copy(body.summary),id,label,status:e.status,parts:e.parts,motion:e.motion,sourceShockDiagnostic:e.sourceShockDiagnostic,separation:e.separation,sourceDriveEvidence:e,physicalFitCertified:false};
       candidates.push({id,label,sourceDriveParentId:body.id,config:copy(body.config),placements:r.placements,kinematics:copy(body.kinematics),pairs:copy(body.pairs),summary,sourceDriveEvidence:e,physicalFitCertified:false});
     }catch(e){diagnostics.push({bodyParentId:body.id,reason:e.message,physicalFitCertified:false});}
   }
   if(!bodies.candidates.length)diagnostics.push({reason:'No source-checked protected body parent',physicalFitCertified:false});
   return {schema,status:candidates.length?'nominal-source-body-driveline-candidates':'withheld',candidates,diagnostics,policy,physicalFitCertified:false,independentCADAccepted:false,scope};
 }
 function exportStudy(study,bodies,drives,id){
   const c=drives.candidates.find(q=>q.id===id),body=bodies.candidates.find(q=>q.id===c?.sourceDriveParentId);if(!body)throw Error('Choose a generated source-body supported axle');
   const exact=SB.exportStudy(study,bodies,body.id),fresh=generate(study,{candidates:[body]}).candidates[0];
   if(!fresh||!same(exact.placements,body.placements)||!same(fresh,c))throw Error('Source-body shaft geometry or engineering evidence changed');
   return {schema,candidateId:id,bodyParentId:body.id,placements:c.placements,bom:M.bom(c.placements),validation:C.validateAssembly(c.placements),kinematics:c.kinematics,pairs:c.pairs,evidence:c.sourceDriveEvidence,sourceDiagnostic:Diag.exportDiagnostic(c.placements),scope,physicalFitCertified:false,independentCADAccepted:false,completedVehicle:false};
 }
 return Object.freeze({schema,policy,scope,generate,exportStudy,check});
});
