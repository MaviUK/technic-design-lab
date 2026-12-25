/* Original motion-protected whole-vehicle body lane. Static actual part
 * geometry and continuous swept interfaces, not a physical motion guarantee. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports,api=factory(local?require('./connections'):root.TechnicConnections,local?require('./editor-model'):root.TechnicEditorModel,local?require('./car-packaging'):root.TechnicCarPackaging,local?require('./car-coordinated-body'):root.TechnicCoordinatedBody,local?require('./car-combined-motion'):root.TechnicCombinedMotion,local?require('./car-sprung-steering'):root.TechnicSprungSteering,local?require('./car-steering-integration'):root.TechnicSteeringIntegration,local?require('./car-suspension-integration'):root.TechnicSuspensionIntegration,local?require('./cad-bridge'):root.TechnicCadBridge,local?require('./cad-native-parts'):root.TechnicCadNativeParts);
 if(local)module.exports=api;else root.TechnicMotionBody=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(C,M,P,Body,Combined,SS,ST,SU,B,Native){
 'use strict';
 const schema='technic-motion-protected-body-v1',policy=Object.freeze({maxLanes:2,maxAddedModules:6,minAddedModules:1,minimumHullGain:.05});
 const scope='Original body generated around the exact independent front steering and unsprung rear articulation package. Nominal outward-rounded continuous swept cell boxes protect all three controls; final exact neutral and full motion audits repeated. No springs, steering rack, drivetrain, load, physical clearances, assembly certification or independent CAD acceptance.';
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),cells=p=>p.rod?[{box:p.rod.box}]:p.cells,mapped=id=>Object.hasOwn(Native.parts,id),copy=x=>JSON.parse(JSON.stringify(x));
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
   const evidence={schema,status:'nominal-motion-protected-body',parentId:ctx.original.candidateId,retainedOriginalBodyModules:ctx.original.retainedBodyModules.length,addedModules:design.moduleCount,baseParts:ctx.base.placements.length,parts:v.placements.length,protectedMovingParts:ctx.base.metricExcludedIds.length,sweptCells:ctx.swept.length,before:ctx.original.motion,after:r.motion,continuousSeparation:r.separation,originalMates:ctx.original.validation.mates.length,hullBefore:h0,hullAfter:h1,independentCADAccepted:false,physicalFitCertified:false,scope};
   if(design.motionEvidence&&!same(design.motionEvidence,evidence))throw Error("Stored motion evidence changed.");
   return {evidence,placements:v.placements,bom:v.bom};
 }
 function prepare(mechanical){
   const steering=ST.generate(mechanical),reinforced=ST.generateReinforced(mechanical,steering),suspension=SU.generate(mechanical);return Combined.generate(mechanical,steering,reinforced,suspension);
 }
 function generate(mechanical,progress=()=>{}){
   progress('Generating exact front steering and independent rear articulation packages…');
   return generateFromStudy(prepare(mechanical),progress);
 }
 function generateFromStudy(study,progress=()=>{}){
   const candidates=[],diagnostics=[];
   for(const c of study.candidates.slice(0,policy.maxLanes)){
     if(!c.placements.length){diagnostics.push({id:c.id,reason:c.summary.reason});continue;}
     progress('Searching body modules outside continuous moving envelopes for '+c.id+'…');
     try{
       const ctx=context(study,c.id),growth=Body.growMounted(ctx.target,ctx.reserved,ctx.base,ctx.verify,ctx.s.pkg.enginePosition==='front'?'surface':'balanced',policy.maxAddedModules,mapped,true),id='motion-body-'+ctx.s.summary.packageId;
       const design={id,familyId:id,motionParentId:c.id,frontEnd:ctx.target.frontEnd,ground:0,placements:growth.placements,bodyModules:growth.modules,moduleCount:growth.modules.length,hullScore:growth.score,physicalFitCertified:false};
       const checked=verifyDesign(ctx,design);
       candidates.push({design:{...design,motionEvidence:checked.evidence},family:{id,kind:'motion-protected-unsprung',packageId:ctx.s.summary.packageId,architecture:'coordinated-motion-protected-body',changes:[],mechanical:{bearingContacts:ctx.original.mounts.reduce((n,m)=>n+(m.bearings??0),0),mounts:ctx.original.mounts,physicalFitCertified:false}},label:ctx.s.summary.packageId+' / motion-protected unsprung body',physicalFitCertified:false});
     }catch(e){diagnostics.push({id:c.id,reason:e.message});}
   }
   return {schema,status:candidates.length?'nominal-motion-protected-candidates':'withheld',candidates,diagnostics,independentCADAccepted:false,physicalFitCertified:false,scope};
 }
 return Object.freeze({generate,prepare,generateFromStudy,context,verifyDesign,policy,schema,scope});
});
