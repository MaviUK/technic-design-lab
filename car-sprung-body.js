/* Separate stationary body growth on a source-checked sprung chassis.
 * Compressed coil geometry is only diagnostic; never enter the normal
 * native inventory, rigid assembly access or independent CAD acceptance. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports,api=factory(local?require('./connections'):root.TechnicConnections,local?require('./editor-model'):root.TechnicEditorModel,local?require('./car-packaging'):root.TechnicCarPackaging,local?require('./car-coordinated-body'):root.TechnicCoordinatedBody,local?require('./car-sprung-steering'):root.TechnicSprungSteering,local?require('./cad-native-parts'):root.TechnicCadNativeParts,local?require('./cad-shock-diagnostic'):root.TechnicShockDiagnostic);
 if(local)module.exports=api;else root.TechnicSprungBody=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(C,M,P,Body,SS,Native,D){
 'use strict';
 const schema='technic-source-sprung-body-v1',policy=Object.freeze({maxParents:2,maxModules:6,minModules:1,minHullGain:.05,modes:['surface','balanced']}),scope='Stationary original real-part body modules on a rigid-source checked spring and steering mechanism. Full neutral dependencies, protected bays and entire accepted travel ranges re-audited after growth. Affine coil geometry is diagnostic only; no native CAD acceptance, actual compressed wire, load, physical fit or completed exterior.';
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),copy=x=>JSON.parse(JSON.stringify(x)),mapped=id=>Object.hasOwn(Native.parts,id),cells=p=>p.rod?[{box:p.rod.box}]:p.cells;
 function context(study,id){
   const motion=SS.extensionVerifier(study,id),{candidate:parent,source:s}=motion,target=study.mechanical.study.target;
   if(!target?.grid?.cells||!Array.isArray(s.pkg.wheelReservations))throw Error('Complete original target and wheel reserves required for sprung body.');
   const exactDiagnostic=D.exportDiagnostic(parent.placements);
   if(exactDiagnostic.shocks.length!==2)throw Error('Two exact source shock diagnostics required.');
   const swept=SS.envelopes(parent.placements,parent.kinematics,parent.pairs,parent.summary.motion,true).filter(q=>q.group!=='fixed'),moving=motion.moving,base={placements:copy(parent.placements),metricExcludedIds:[...moving],idPrefix:'body-sprung-'};
   if(!['front','rear'].every(g=>swept.some(q=>q.group===g))||parent.pairs.some(p=>!swept.some(q=>q.id===p.id)))throw Error('Missing continuous spring or movement reservation.');
   const priorCorridor=parent.summary.driveCorridor,driveReserve=priorCorridor?.status==='nominal-empty-shaft-corridor'?[{id:'retained-shaft-margin',box:priorCorridor.protectedBox}]:[],reserved={...s.pkg,zones:motion.baseline.remainingZones.map(z=>({...z,status:s.pkg.zones.find(q=>q.id===z.id)?.status==='reserved'?'reserved':z.status})),wheelReservations:[...s.pkg.wheelReservations,...swept,...driveReserve]},mates=new Set(motion.validation.mates.map(q=>JSON.stringify(q)));
   function verify(raw){
     const clean=M.validate(raw),validation=C.validateAssembly(clean),conflicts=[];
     if(!same(clean.slice(0,base.placements.length),base.placements))conflicts.push('Immutable sprung parent changed.');
     const got=new Set(validation.mates.map(q=>JSON.stringify(q)));
     if([...mates].some(m=>!got.has(m))||validation.mates.some(q=>(moving.has(q.shaft)||moving.has(q.host))&&!mates.has(JSON.stringify(q))))conflicts.push('Original motion connections changed.');
     for(const p of clean.slice(base.placements.length).map(C.place)){
       if(!mapped(p.part)||p.def.geometryStatus!=='nominal'||p.def.kind==='shock')conflicts.push(p.id+': not a stationary mapped body part');
       for(const c of cells(p)){
         if(!P.hullBox(target,c.box,!!p.def.cadHandedMate).inside)conflicts.push(p.id+': outside estimated hull');
         if(reserved.wheelReservations.some(w=>C.cellOverlap(c,w)))conflicts.push(p.id+': overlaps protected wheel or motion reservation');
         if(reserved.zones.some(z=>z.status==='reserved'&&C.cellOverlap(c,{box:z.box})))conflicts.push(p.id+': reserved bay');
       }
     }
     return {ok:validation.ok&&validation.components.length===1&&!conflicts.length,validation,conflicts,bom:M.bom(clean)};
   }
   return {motion,parent,s,target,base,swept,reserved,verify};
 }
 function verifyDesign(ctx,d){
   if(d.bodyParentId!==ctx.parent.id||!same(d.config,ctx.parent.config)||!same(d.kinematics,ctx.parent.kinematics)||!same(d.pairs,ctx.parent.pairs)||!Array.isArray(d.bodyModules)||d.bodyModules.length<policy.minModules||d.bodyModules.length>policy.maxModules||d.physicalFitCertified!==false)throw Error('Invalid bounded sprung body identity.');
   const v=Body.verifyMounted(ctx.target,ctx.base,{placements:d.placements,modules:d.bodyModules},ctx.verify),prior=Body.verifyMounted(ctx.target,ctx.base,{placements:ctx.base.placements,modules:[]},ctx.verify),h0=Body.hullScore(prior.review),h1=Body.hullScore(v.review);
   if(h1<h0+policy.minHullGain||v.review.outsideHullVoxels>prior.review.outsideHullVoxels||d.hullScore!==h1)throw Error('No qualifying body hull improvement.');
   const full=ctx.motion.verify(v.placements);if(!full.ok)throw Error(full.reason);
   const priorDrive=ctx.parent.summary.driveCorridor;if(priorDrive?.status==='nominal-empty-shaft-corridor'&&(full.driveCorridor.status!==priorDrive.status||!same(full.driveCorridor.protectedBox,priorDrive.protectedBox)))throw Error('Original protected shaft corridor changed.');
   const diagnostic=D.exportDiagnostic(v.placements);
   if(diagnostic.originalPlacementCount!==v.placements.length||diagnostic.shocks.length!==2||!same(diagnostic.shocks,D.exportDiagnostic(ctx.base.placements).shocks))throw Error('Source shock geometry changed in body extension.');
   const evidence={schema,status:'nominal-source-sprung-motion-body',parentId:ctx.parent.id,baseParts:ctx.base.placements.length,parts:v.placements.length,addedModules:d.bodyModules.length,protectedMovingParts:ctx.base.metricExcludedIds.length,sweptCells:ctx.swept.length,reservedBays:ctx.reserved.zones.filter(z=>z.status==='reserved').map(z=>z.id),originalMates:ctx.motion.validation.mates.length,hullBefore:h0,hullAfter:h1,before:ctx.parent.summary.motion,after:full.motion,sourceShockDiagnostic:full.sourceShockDiagnostic,separation:full.separation,driveCorridor:full.driveCorridor,renderComponentCount:diagnostic.renderComponentCount,actualCompressedWireVerified:false,independentCADAccepted:false,physicalFitCertified:false,scope};
   if(d.bodyEvidence&&!same(d.bodyEvidence,evidence))throw Error('Stored sprung body evidence changed.');
   return {evidence,placements:v.placements,bom:v.bom,modules:v.modules,dependencies:v.dependencies,validation:v.validation,diagnostic};
 }
 function generate(study,progress=()=>{}){
   const candidates=[],diagnostics=[];
   const parents=[...study.sourceAlternatives??[],...study.candidates].filter(c=>c.placements.length&&c.summary.sourceShockDiagnostic&&Object.keys(c.summary.sourceShockDiagnostic).length===2&&Object.values(c.summary.sourceShockDiagnostic).every(q=>q.rangeRetained)).slice(0,policy.maxParents);
   if(!parents.length)diagnostics.push({id:'sprung-body',reason:'No fully retained rigid-source sprung chassis available.'});
   for(const parent of parents){
     let ctx;try{ctx=context(study,parent.id);}catch(e){diagnostics.push({id:parent.id,reason:e.message});continue;}
     for(const mode of policy.modes){
       progress('Growing '+mode+' body outside full spring and steering swept envelopes for '+parent.id+'…');
       try{
         const g=Body.growMounted(ctx.target,ctx.reserved,ctx.base,ctx.verify,mode,policy.maxModules,mapped,true),id='sprung-body-'+parent.id+'-'+mode,label=parent.label+' · '+mode+' protected body',d={id,label,bodyParentId:parent.id,config:copy(parent.config),placements:g.placements,bodyModules:g.modules,hullScore:g.score,kinematics:copy(parent.kinematics),pairs:copy(parent.pairs),physicalFitCertified:false};
         if(candidates.some(q=>same(q.placements,d.placements)))continue;
         const checked=verifyDesign(ctx,d),e=checked.evidence;
         const summary={...copy(parent.summary),id,label,status:e.status,parts:e.parts,motion:e.after,sourceShockDiagnostic:e.sourceShockDiagnostic,separation:e.separation,driveCorridor:e.driveCorridor,bodyEvidence:e,physicalFitCertified:false};
         candidates.push({...d,bodyEvidence:e,summary});
       }catch(e){diagnostics.push({id:parent.id,mode,reason:e.message});}
     }
   }
   return {schema,status:candidates.length?'nominal-source-sprung-bodies':'withheld',candidates,diagnostics,physicalFitCertified:false,independentCADAccepted:false,scope};
 }
 function exportStudy(study,bodies,id){
   const d=bodies.candidates.find(c=>c.id===id);if(!d)throw Error('Choose a generated sprung body.');
   // Independently replay the exact original mechanical/source parents
   // before regenerating all body dependency and motion evidence.
   const parent=SS.exportStudy(study,d.bodyParentId),ctx=context(study,d.bodyParentId),r=verifyDesign(ctx,d);
   if(!same(parent.placements,ctx.base.placements)||!same(d.kinematics,ctx.parent.kinematics)||!same(d.pairs,ctx.parent.pairs)||!same(d.summary.bodyEvidence,r.evidence))throw Error('Sprung body parent or evidence differs.');
   return {schema,candidateId:id,parentId:d.bodyParentId,placements:r.placements,bom:r.bom,modules:r.modules,dependencies:r.dependencies,validation:r.validation,evidence:r.evidence,kinematics:d.kinematics,pairs:d.pairs,sourceDiagnostic:r.diagnostic,scope,completedBody:false,independentCADAccepted:false,physicalFitCertified:false};
 }
 return Object.freeze({schema,policy,scope,context,verifyDesign,generate,exportStudy});
});
