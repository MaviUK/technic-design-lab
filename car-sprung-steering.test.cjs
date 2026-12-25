const assert=require('node:assert/strict'),C=require('./connections'),P=require('./parts'),ME=require('./car-mechanical-integration'),ST=require('./car-steering-integration'),SP=require('./car-sprung-chassis'),SS=require('./car-sprung-steering'),Front=require('./car-steering-motion'),Rear=require('./car-suspension-motion'),Shocks=require('./car-shock-integration'),M=require('./editor-model');
const radius=Math.PI/180,near=(a,b)=>Math.abs(a-b)<1e-6,part=(id,part,position,axis=[0,1,0],along=[1,0,0])=>({id,part,position,axis,along,colour_key:'unspecified'});
// Verify complete swept boxes, not merely endpoint samples. These
// independent coordinates also exercise interior extrema and translations.
const box={min:[1,-1,-.5],max:[2,2,.5]},range={minDegrees:-20,maxDegrees:25},kf={pivots:{left:[3,0,1]},lever:2},kr={pivots:{left:[0,1,2]}};
for(const [kind,k,g] of [['front',kf,'left'],['front',kf,'tie'],['rear',kr,'left']]){
 const b=SS.sweptCell(box,k,g,range,kind);
 for(let angle=-20;angle<=25;angle+=.25)for(const x of [1,2])for(const y of [-1,2])for(const z of [-.5,.5]){
   const p=part('point','32523',[x,y,z]),kin={...k,groups:{point:g}},q=kind==='front'?Front.pose([p],kin,angle)[0].position:Rear.pose([p],kin,{left:angle})[0].position;
   assert(q.every((v,i)=>v>=b.min[i]-1e-7&&v<=b.max[i]+1e-7));
 }
}
const sb=SS.shockBox({lower:{centre:[6,1,3]},upper:{centre:[7,6,3]}},{pivots:{left:[5,1,3]}},'left',range);
for(let a=-20;a<=25;a+=.25){const lower=Rear.point([6,1,3],[5,1,3],a*radius);for(const p of [lower,[7,6,3]])assert(p.every((n,i)=>n-.5>=sb.min[i]-1e-7&&n+.5<=sb.max[i]+1e-7));}
const zone=[{id:'rear-drive',box:{min:[8,0,-1],max:[11,2,1]}}],obstacle=(id,min,max)=>({id,group:'fixed',box:{min,max}}),bounds=[obstacle('left-wall',[7,-1,-2],[12,3,-.5]),obstacle('right-wall',[7,-1,.5],[12,3,2])];
const q=SS.corridor(zone,bounds);assert.equal(q.status,'nominal-empty-shaft-corridor');assert.equal(q.crossSectionStuds,.75);assert.equal(q.lengthStuds,3);assert.equal(q.marginStuds,.125);assert(!q.installed&&!q.driveConnectionVerified&&!q.physicalFitCertified);
assert.equal(SS.corridor(zone,[...bounds,obstacle('moving-intrusion',[9,0,-.5],[9.01,2,.5])]).status,'withheld');
assert.equal(SS.corridor([],bounds).status,'unavailable');
assert(SS.separation([{group:'front',box:{min:[0,0,0],max:[2,1,1]}},{group:'rear',box:{min:[3,0,0],max:[5,1,1]}}]).ok);
assert(!SS.separation([{group:'front',box:{min:[0,0,0],max:[2,1,1]}},{group:'rear',box:{min:[1.9,0,0],max:[5,1,1]}}]).ok);
// Original four-wheel bench rig: two spliced longitudinal rails, pinned
// bridges, 5x7 frames and real wheel stacks. No private reference assets.
let raw=[],mounts=[],axles=[9.5,29.5];
for(const sign of [-1,1]){
 const z=sign*5;raw.push(part('rail-a-'+sign,'32278',[6.5,4,z]),part('rail-b-'+sign,'41239',[21.5,4,z]),part('splice-'+sign,'32316',[18.5,5,z]));
 for(const x of [19.5,20.5,21.5,22.5])raw.push(part('splice-pin-'+sign+'-'+x,'2780',[x,4.5,z]));
 for(const [i,x] of axles.entries()){
  const id=i+'-'+sign,frame='frame-'+id;raw.push(part(frame,'64179',[x,5,sign*3]));
  const w=ME.makeWheelStack({id,station:i,sign,frameId:frame,x,y:5,outer:5,inner:1,bearings:2},P.byId['44772'],P.byId['2997'],9);
  raw.push(...w.parts);mounts.push({...w.mount,role:i===0?'front':'rear',offsetFromReferenceStuds:[0,0,0]});
  for(const dx of [-3,-1,1,3])raw.push(part('frame-pin-'+id+'-'+dx,'2780',[x+dx,4.5,z]));
 }
}
for(const x of [17.5,24.5]){raw.push(part('cross-'+x,'32525',[x,3,-5],[0,1,0],[0,0,1]));for(const z of [-5,5])raw.push(part('cross-pin-'+x+'-'+z,'2780',[x,3.5,z]));}
assert(C.validateAssembly(raw).ok&&C.validateAssembly(raw).components.length===1);
const source={id:'rig',pkg:{id:'rig',enginePosition:'front',zones:[{id:'rear-drive',box:{min:[28,5.5,-1.5],max:[31,7.5,1.5]},status:'reserved'}]},config:{width:11,axles,y:5,z:9,kind:'stacked',bridgeSign:0},mountedPlacements:raw,summary:{packageId:'rig',mounts,reallocatedBays:[],consumedBays:[]}},target={dimensions:{lengthStuds:44,widthStuds:24,heightStuds:16}},mechanical={study:{target},candidates:[source]};
const steered=ST.generate(mechanical),reinforced=ST.generateReinforced(mechanical,steered),sprung=SP.generate(mechanical),before=JSON.stringify([steered,reinforced,sprung]),study=SS.generate(mechanical,steered,reinforced,sprung),result=study.candidates[0];
assert.equal(JSON.stringify([steered,reinforced,sprung]),before);
assert.equal(result.summary.status,'nominal-sprung-steering-study');assert.equal(result.summary.installedShocks,2);assert.equal(M.bom(result.placements).find(q=>q.id==='73129').quantity,2);
for(const [side,e] of Object.entries(result.summary.sourceShockDiagnostic)){assert(['left','right'].includes(side));assert(e.rigidRadiusStuds>.5);assert.equal(e.neutral.saleableAssemblyQuantity,1);assert(!e.coilDeformationVerified&&!e.physicalFitCertified);assert.deepEqual(e.nominalRange,{minDegrees:result.summary.motion.rear.sides[side].minDegrees,maxDegrees:result.summary.motion.rear.sides[side].maxDegrees});}
assert.equal(Object.keys(result.summary.sourceShockDiagnostic).length,2);
console.log('Rigid source diagnostic',Object.fromEntries(Object.entries(result.summary.sourceShockDiagnostic).map(([side,e])=>[side,{status:e.status,minDegrees:e.sourceSweep.minDegrees,maxDegrees:e.sourceSweep.maxDegrees,neutralSpan:e.neutral.eyeSpanStuds}])));
// v1.54: the full-travel nominal design stays intact. Its source envelope
// is obstructed at the tower; search a real retained 5L hinge and tower.
assert.equal(study.sourceAlternatives.length,1);
const alternative=study.sourceAlternatives[0],repair=alternative.summary.sourceRepair,oldMotion=result.summary.motion;
assert.equal(alternative.summary.status,'nominal-rigid-source-travel-tradeoff');assert.equal(repair.rockerVariant,'retained-5L-inboard-rocker');
assert(!repair.fullRangeRetained&&repair.towersScreened>=2&&repair.fullTrials>0&&repair.fullTrials<=SP.repairPolicy.maximumFullTrials);
assert.equal(alternative.placements.length,result.placements.length+4);
assert.deepEqual(alternative.kinematics.front,result.kinematics.front);
assert.deepEqual(alternative.kinematics.rear.pivots,result.kinematics.rear.pivots);assert.deepEqual(alternative.kinematics.rear.wheelCentres,result.kinematics.rear.wheelCentres);
assert.deepEqual([alternative.summary.motion.front.minDegrees,alternative.summary.motion.front.maxDegrees],[oldMotion.front.minDegrees,oldMotion.front.maxDegrees]);
const av=C.validateAssembly(alternative.placements);assert(av.ok&&av.components.length===1);
assert.equal(M.bom(alternative.placements).find(q=>q.id==='73129').quantity,2);
for(const side of ['left','right']){
 const m=alternative.summary.motion.rear.sides[side],old=oldMotion.rear.sides[side],e=alternative.summary.sourceShockDiagnostic[side],sign=side==='right'?1:-1;
 assert(e.rangeRetained&&!e.coilDeformationVerified&&!e.physicalFitCertified);assert(m.minDegrees>old.minDegrees&&m.maxDegrees===old.maxDegrees&&m.droopStuds<-.6&&m.bumpStuds===old.bumpStuds);
 const axle=alternative.placements.find(p=>p.id==='susp-'+side+'-pivot-axle'),prior=result.placements.find(p=>p.id===axle.id),inner=alternative.placements.find(p=>p.id==='susp-'+side+'-pivot-inner-stop'),outer=alternative.placements.find(p=>p.id==='susp-'+side+'-pivot-outer-stop');
 assert.equal(axle.part,'32073');assert.equal(axle.position[2]+sign*2.5,prior.position[2]+sign*2);
 assert.equal(inner.position[2],axle.position[2]-sign*2.25);assert.equal(outer.position[2],axle.position[2]+sign*2.25);
 for(const p of [inner,outer])assert(av.mates.some(q=>q.host===p.id&&q.shaft===axle.id&&q.type==='keyed'));
}
for(const p of result.placements.filter(p=>!repair.changedPartIds.includes(p.id)))assert.deepEqual(alternative.placements.find(q=>q.id===p.id),p);
assert.throws(()=>SS.pose(alternative,{left:-20}),/outside/i);
const altPose=SS.pose(alternative,{left:alternative.summary.motion.rear.sides.left.minDegrees,right:20,front:alternative.summary.motion.front.maxDegrees});assert.equal(altPose.length,alternative.placements.length);assert.deepEqual(SS.pose(alternative,{front:0,left:0,right:0}),alternative.placements);
const parentTampered=structuredClone(sprung.candidates[0]);parentTampered.pairs[0].shock.position[0]+=.25;assert(!Shocks.stripMounts(parentTampered).ok);
// The real source-aware rig can be exchanged only through the explicitly
// separate articulated diagnostic; native saleable CAD remains withheld.
const diagnostic=require('./cad-shock-diagnostic').exportDiagnostic(alternative.placements);
assert.equal(diagnostic.originalPlacementCount,alternative.placements.length);assert.equal(diagnostic.renderComponentCount,alternative.placements.length+4);assert.equal(diagnostic.shocks.length,2);assert(diagnostic.shocks.every(q=>q.affineCoilContained&&!q.actualCompressedWireVerified));
assert.throws(()=>require('./cad-bridge').exportModel(alternative.placements),/Compressed shock geometry/);
console.log('PASS v1.54 independent source-checked suspension trade-off',alternative.placements.length,'parts, full original layout unchanged, actual retained 5L axles and source clearance',Object.values(alternative.summary.motion.rear.sides).map(x=>[x.minDegrees,x.maxDegrees,x.droopStuds,x.bumpStuds]));
// v1.56: reconstruct an original public 44 × 24 × 16 stud target
// independently from the bench mechanism, not a commercial model.
const SB=require('./car-sprung-body'),T=require('./car-vehicle-target'),Dg=require('./cad-shock-diagnostic'),L=44,W=24,H=16,plan={schema:'technic-car-scale-plan-v1',source:{frontEnd:'left',topView:{view:'top'}},dimensions:{lengthStuds:L,overallWidthStuds:W,heightStuds:H},target:{stations:Array.from({length:L+1},(_,x)=>({x,top:H,bottom:0,planWidth:W}))}};
const realTarget=T.reconstruct(plan,{}),wheels=axles.flatMap(x=>[-9,9].map(z=>[x,5,z])).map((p,i)=>({id:'wheel-'+i,box:{min:[p[0]-5.6,p[1]-5.6,p[2]-2.625],max:[p[0]+5.6,p[1]+5.6,p[2]+2.625]}})),
 bodySource={...source,pkg:{...source.pkg,wheelReservations:wheels}},bodyParents={...study,mechanical:{...mechanical,study:{target:realTarget},candidates:[bodySource]}},bodyBefore=JSON.stringify(study),bodies=SB.generate(bodyParents,console.log);
assert.equal(JSON.stringify(study),bodyBefore);assert.equal(bodies.status,'nominal-source-sprung-bodies',JSON.stringify(bodies.diagnostics));assert.equal(bodies.candidates.length,2);
assert.notDeepEqual(bodies.candidates[0].placements,bodies.candidates[1].placements);
assert.throws(()=>SB.context(bodyParents,result.id),/rigid-source/);
const ctx=SB.context(bodyParents,alternative.id);
for(const d of bodies.candidates){
 const e=d.bodyEvidence,checked=SB.verifyDesign(ctx,d);assert.deepEqual(checked.evidence,e);assert.deepEqual(checked.bom,M.bom(d.placements));assert.deepEqual(d.placements.slice(0,e.baseParts),alternative.placements);
 assert.equal(e.baseParts,127);assert.equal(e.addedModules,6);assert(e.parts>e.baseParts&&e.hullAfter>e.hullBefore);
 assert.equal(e.renderComponentCount,d.placements.length+4);assert.equal(checked.diagnostic.shocks.length,2);assert(!e.actualCompressedWireVerified&&!e.independentCADAccepted&&!e.physicalFitCertified);
 assert.deepEqual([e.after.front.minDegrees,e.after.front.maxDegrees],[e.before.front.minDegrees,e.before.front.maxDegrees]);
 for(const g of ['left','right']){assert(e.sourceShockDiagnostic[g].rangeRetained);for(const key of ['minDegrees','maxDegrees','bumpStuds','droopStuds'])assert.equal(e.after.rear.sides[g][key],e.before.rear.sides[g][key]);}
 for(const p of d.placements.slice(e.baseParts).map(C.place))assert((p.rod?[{box:p.rod.box}]:p.cells).every(c=>!ctx.swept.some(w=>C.cellOverlap(c,w))));
 assert(d.bodyModules.every(m=>m.expected.every(q=>!ctx.motion.moving.has(q.host))));
 assert.deepEqual(SS.pose(d,{left:e.after.rear.sides.left.minDegrees,front:e.after.front.maxDegrees}).slice(e.baseParts),d.placements.slice(e.baseParts));
 assert.throws(()=>SB.verifyDesign(ctx,{...d,bodyEvidence:{...e,sweptCells:e.sweptCells+1}}),/evidence changed/);
 const changed=structuredClone(d);changed.placements[0].position[0]+=.5;assert.throws(()=>SB.verifyDesign(ctx,changed));
 const fake=structuredClone(d);fake.kinematics.front.pivots.left[0]+=.5;assert.throws(()=>SB.verifyDesign(ctx,fake),/identity/);
 assert.throws(()=>require('./cad-bridge').exportModel(d.placements),/Compressed shock geometry/);
 console.log('PASS source-sprung body',d.id,e.baseParts,'→',e.parts,'parts;',e.hullBefore,'→',e.hullAfter,'estimated hull;',e.sweptCells,'swept records; six stationary modules');
}
// v1.57: compete both protected bodies as real bearing support structures.
const SD=require('./car-source-driveline'),driveBodies=SD.generate(bodyParents,bodies,console.log);assert.equal(driveBodies.status,'nominal-source-body-driveline-candidates',JSON.stringify(driveBodies.diagnostics));
assert.equal(driveBodies.candidates.length,1);const sourceDrive=driveBodies.candidates[0],driveEvidence=sourceDrive.sourceDriveEvidence,bodyChosen=bodies.candidates.find(c=>c.id===sourceDrive.sourceDriveParentId);
assert.equal(bodyChosen.placements.length,157);assert.equal(sourceDrive.placements.length,166);assert.deepEqual(sourceDrive.placements.slice(0,157),bodyChosen.placements);
assert.equal(driveEvidence.shaft.shaftPart,'23948');assert.equal(driveEvidence.shaft.bearingSpanStuds,7);assert(driveEvidence.shaft.shaftInsideRearBayCrossSection&&driveEvidence.shaft.shaftCrossesRearBayLongitudinally);assert.equal(sourceDrive.placements.find(p=>p.id==='drive-bearing-1').part,'32526');
assert.equal(driveEvidence.shaft.totalNominalFloatStuds,.1);assert.equal(driveEvidence.shaft.relocation,null);assert(!driveEvidence.independentCADAccepted&&!driveEvidence.actualCompressedWireVerified&&!driveEvidence.driveToWheelsVerified&&!driveEvidence.physicalFitCertified);
assert(driveEvidence.clearRoutes>0&&driveEvidence.attempts<=require('./car-supported-driveline').sourcePolicy.maxTrials);
const driveAudit=C.validateAssembly(sourceDrive.placements);assert(driveAudit.ok&&driveAudit.components.length===1);assert.equal(driveAudit.mates.filter(q=>q.shaft==='drive-shaft'&&q.type==='free-rotation').length,2);assert.equal(driveAudit.mates.filter(q=>q.shaft==='drive-shaft'&&q.type==='keyed').length,2);
for(const side of ['left','right']){assert(driveEvidence.sourceShockDiagnostic[side].rangeRetained);for(const k of ['minDegrees','maxDegrees','bumpStuds','droopStuds'])assert.equal(driveEvidence.motion.rear.sides[side][k],bodyChosen.summary.motion.rear.sides[side][k]);}
assert.deepEqual([driveEvidence.motion.front.minDegrees,driveEvidence.motion.front.maxDegrees],[bodyChosen.summary.motion.front.minDegrees,bodyChosen.summary.motion.front.maxDegrees]);
assert(driveBodies.diagnostics.some(q=>q.bodyParentId===bodies.candidates[1].id&&!q.ok));assert(!SD.generate(bodyParents,{candidates:[]}).candidates.length);
assert.throws(()=>SD.exportStudy(bodyParents,bodies,driveBodies,'invalid'),/Choose/);
const tamperedDrive=structuredClone(sourceDrive);tamperedDrive.placements[0].position[0]+=.5;assert.throws(()=>SD.check(bodyParents,bodyChosen,{ok:true,placements:tamperedDrive.placements,summary:driveEvidence.shaft}),/immutable/);
assert.throws(()=>require('./cad-bridge').exportModel(sourceDrive.placements),/Compressed shock geometry/);
console.log('PASS v1.57 source-checked supported axle',bodyChosen.placements.length,'→',sourceDrive.placements.length,'placements; 7L bearing span, full motion retained, no torque claim');
// v1.58: a source-aware input gear stage uses actual stationary support
// ports rather than imposing the legacy gear-frame layout.
const SG=require('./car-source-gear'),sourceGears=SG.generate(bodyParents,bodies,driveBodies,console.log);assert.equal(sourceGears.status,'nominal-source-body-gearing-candidates',JSON.stringify(sourceGears.diagnostics));
assert.equal(sourceGears.candidates.length,1);const sourceGear=sourceGears.candidates[0],ge=sourceGear.sourceGearEvidence,gs=ge.gear;
assert.equal(ge.baseParts,166);assert.equal(ge.parts,181);assert.equal(gs.gearPart,'4019');assert.equal(gs.ratio,-1);assert.equal(gs.centreDistanceStuds,2);assert.equal(gs.mainShaftPart,'50451');assert.equal(gs.inputShaftPart,'3737');assert.equal(gs.mainBearingSpanStuds,7);assert.equal(gs.inputBearingSpanStuds,6);assert(gs.gearBetweenBearings&&gs.phase.trial.overlapFrames===0&&gs.minimumAxialFaceOverlapStuds===.8);
assert.equal(gs.inputFrameAnchorPins.length,4);assert.equal(new Set(gs.inputFrameAnchorPins.map(q=>q.host+':'+q.port)).size,4);
assert.deepEqual(sourceGear.placements.slice(0,157),bodyChosen.placements);assert(sourceDrive.placements.every((p,i)=>p.id==='drive-shaft'||JSON.stringify(p)===JSON.stringify(sourceGear.placements[i])));
const gearAudit=C.validateAssembly(sourceGear.placements);assert(gearAudit.ok&&gearAudit.components.length===1);assert.equal(gearAudit.mates.filter(q=>q.type==='gear-pitch').length,1);
for(const id of ['drive-shaft','train-input-shaft']){const mates=gearAudit.mates.filter(q=>q.shaft===id);assert.equal(mates.filter(q=>q.type==='free-rotation').length,2);assert.equal(mates.filter(q=>q.type==='keyed').length,5);}
for(const side of ['left','right']){assert(ge.sourceShockDiagnostic[side].rangeRetained);for(const k of ['minDegrees','maxDegrees','bumpStuds','droopStuds'])assert.equal(ge.motion.rear.sides[side][k],driveEvidence.motion.rear.sides[side][k]);}
assert.deepEqual([ge.motion.front.minDegrees,ge.motion.front.maxDegrees],[driveEvidence.motion.front.minDegrees,driveEvidence.motion.front.maxDegrees]);
assert(!ge.independentCADAccepted&&!ge.actualCompressedWireVerified&&!ge.driveToWheelsVerified&&!ge.physicalFitCertified&&!gs.engineCoupled);
assert.deepEqual(SG.pose(sourceGear,{front:0,left:0,right:0}),sourceGear.placements);assert.throws(()=>SG.pose(sourceGear,{input:361}),/outside/);
assert(!SG.generate(bodyParents,bodies,{candidates:[]}).candidates.length);assert.throws(()=>SG.exportStudy(bodyParents,bodies,driveBodies,sourceGears,'invalid'),/Choose/);
assert.throws(()=>require('./cad-bridge').exportModel(sourceGear.placements),/Compressed shock geometry/);
console.log('PASS v1.58 source-checked 16T retained gear stage',ge.baseParts,'→',ge.parts,'placements; independently supported input and main, nominal 1:1 ratio, full motion retained');
// v1.59: co-design the upstream gears for a real retained rear pinion.
const SR=require('./car-source-rear'),sourceRears=SR.generate(bodyParents,bodies,driveBodies,sourceGears,console.log);assert.equal(sourceRears.status,'nominal-source-body-rear-pinion-candidates',JSON.stringify(sourceRears.diagnostics));
assert.equal(sourceRears.candidates.length,1);const sourceRear=sourceRears.candidates[0],re=sourceRear.sourceRearEvidence,rs=re.rear,rr=rs.gearOutputReplan;
assert.equal(re.baseParts,181);assert.equal(re.parts,184);assert.equal(rs.pinionPart,'32270');assert.deepEqual(rs.pinionCentre,[36,7,0]);assert.equal(rr.beforeGearCentreX,22.5);assert.equal(rr.afterGearCentreX,23);assert.equal(rr.gearShiftStuds,.5);assert.deepEqual(rr.beforeMainShaft.position,[27.5,7,0]);assert.deepEqual(rr.afterMainShaft.position,[29.5,7,0]);assert(rr.allPriorMatesRetained&&rr.changedPartIds.length===7);
assert.deepEqual(sourceRear.placements.slice(0,157),bodyChosen.placements);assert(sourceGear.placements.every((p,i)=>rr.changedPartIds.includes(p.id)||JSON.stringify(p)===JSON.stringify(sourceRear.placements[i])));
const rearAudit=C.validateAssembly(sourceRear.placements);assert(rearAudit.ok&&rearAudit.components.length===1);assert(gearAudit.mates.every(m=>rearAudit.mates.some(q=>JSON.stringify(q)===JSON.stringify(m))));assert.equal(rearAudit.mates.length,gearAudit.mates.length+3);
assert.equal(rearAudit.mates.filter(q=>q.shaft==='drive-shaft'&&q.host.startsWith('rear-pinion')&&q.type==='keyed').length,3);
assert.equal(rs.differential.stationTrials,12);assert.equal(rs.differential.clearFootprints,0);assert.equal(rs.differential.nominalDualRouteOptions,0);assert(rs.differential.wheelInterfaces.every(w=>w.status==='withheld'));assert(!rs.differential.installedDifferential&&!rs.differential.installedHalfShafts&&!re.driveToWheelsVerified&&!re.physicalFitCertified&&!re.independentCADAccepted&&!re.actualCompressedWireVerified);
assert(!sourceRear.placements.some(p=>['65414','65413','6589','61903','62520c01'].includes(p.part)));
for(const side of ['left','right']){assert(re.sourceShockDiagnostic[side].rangeRetained);for(const k of ['minDegrees','maxDegrees','bumpStuds','droopStuds'])assert.equal(re.motion.rear.sides[side][k],ge.motion.rear.sides[side][k]);}
assert.deepEqual([re.motion.front.minDegrees,re.motion.front.maxDegrees],[ge.motion.front.minDegrees,ge.motion.front.maxDegrees]);
assert.deepEqual(SR.pose(sourceRear,{front:0,left:0,right:0}),sourceRear.placements);assert.deepEqual(SR.pose(sourceRear,{input:90}).find(p=>p.id==='rear-pinion').along,SR.pose(sourceRear,{input:90}).find(p=>p.id==='train-main-gear').along);
assert(!SR.generate(bodyParents,bodies,driveBodies,{candidates:[]}).candidates.length);assert.throws(()=>SR.exportStudy(bodyParents,bodies,driveBodies,sourceGears,sourceRears,'invalid'),/Choose/);
assert.throws(()=>require('./cad-bridge').exportModel(sourceRear.placements),/Compressed shock geometry/);
// Check every generated whole-model diagnostic against the exact pinned
// source bundles before independent CAD rendering. Catch aliases and any
// missing meshes locally rather than fail only on the remote renderer.
const Art=require('./scripts/cad-articulated-geometry.cjs');
for(const candidate of [...bodies.candidates,sourceDrive,sourceGear,sourceRear]){
 const geometry=Art.expectedGeometry(candidate.placements),diagnostic=Dg.exportDiagnostic(candidate.placements);
 assert.equal(geometry.length,diagnostic.renderComponentCount);assert.equal(geometry.length,candidate.placements.length+4);
 assert(geometry.every(q=>q.box.every(Number.isFinite)));assert(geometry.some(q=>q.modelId==='32123a'));
}
console.log('PASS source-body, shaft, gear and rear pinion pinned catalogue/native geometry preflight');
console.log('PASS v1.59 source-checked rear bevel pinion',re.baseParts,'→',re.parts,'placements; gear stage replanned, all source ranges retained and all 12 differential packaging stations withheld');
const broken=structuredClone(bodyParents.sourceAlternatives[0]);broken.summary.motion.rear.sides.left.minDegrees+=1;
assert.throws(()=>SS.extensionVerifier({...bodyParents,sourceAlternatives:[broken]},broken.id),/diagnostic does not match/);
if(process.argv[2]==='--emit-sprung-bodies'){
 const fs=require('node:fs'),path=require('node:path'),out=process.argv[3];if(!out)throw Error('Supply independent diagnostic fixture directory.');fs.mkdirSync(out,{recursive:true});
 for(const d of bodies.candidates)fs.writeFileSync(path.join(out,d.id+'.json'),JSON.stringify({placements:d.placements,bodyEvidence:d.bodyEvidence}));
 fs.writeFileSync(path.join(out,sourceDrive.id+'.json'),JSON.stringify({placements:sourceDrive.placements,sourceDriveEvidence:sourceDrive.sourceDriveEvidence}));
 fs.writeFileSync(path.join(out,sourceGear.id+'.json'),JSON.stringify({placements:sourceGear.placements,sourceGearEvidence:ge}));
 fs.writeFileSync(path.join(out,sourceRear.id+'.json'),JSON.stringify({placements:sourceRear.placements,sourceRearEvidence:re}));
 return;
}
const v=C.validateAssembly(result.placements),k=result.kinematics,m=result.summary.motion;assert(v.ok&&v.components.length===1);assert(result.summary.separation.ok&&result.summary.separation.includesShockCapsules);assert(!result.summary.physicalFitCertified);
const fixed=C.validateAssembly(result.placements.filter(p=>!k.front.groups[p.id]&&!k.rear.groups[p.id]&&!result.pairs.some(q=>q.id===p.id)));assert(fixed.ok&&fixed.components.length===1);
for(const j of [...k.front.joints,...k.rear.joints,...result.pairs.flatMap(p=>p.expected)])assert(v.mates.some(q=>q.shaft===j.shaft&&q.host===j.host&&q.port===j.port&&q.type===j.type&&q.friction===j.friction));
const neutral=SS.pose(result,{front:0,left:0,right:0});assert.deepEqual(neutral,result.placements);
for(const front of [m.front.minDegrees,m.front.maxDegrees])for(const left of [m.rear.sides.left.minDegrees,m.rear.sides.left.maxDegrees])for(const right of [m.rear.sides.right.minDegrees,m.rear.sides.right.maxDegrees]){
 const posed=SS.pose(result,{front,left,right}),f=Front.pose(result.placements,k.front,front),r=Shocks.pose({...result,kinematics:k.rear,summary:{motion:m.rear}},{left,right});
 for(const p of posed){assert.deepEqual(p,(k.front.groups[p.id]?f:r).find(q=>q.id===p.id));const b=k.front.groups[p.id]?result.summary.separation.front:k.rear.groups[p.id]||result.pairs.some(q=>q.id===p.id)?result.summary.separation.rear:null;if(b)assert(p.position[0]>=b.minStuds-1e-6&&p.position[0]<=b.maxStuds+1e-6);}
}
assert.throws(()=>SS.pose(result,{front:m.front.maxDegrees+1}),/outside/i);assert.throws(()=>SS.pose(result,{right:NaN}),/outside/i);assert.throws(()=>SS.exportStudy(study,'invalid'),/Choose/);
const parent=sprung.candidates[0],front=(result.config.dual?reinforced:steered).candidates[0];assert(!SS.build(source,front,{...parent,summary:{...parent.summary,originalChassisRetained:false}}).ok);
const withheld=SS.generate(mechanical,steered,reinforced,{candidates:[]});assert.equal(withheld.candidates[0].summary.installedShocks,0);assert.throws(()=>SS.exportStudy(withheld,withheld.candidates[0].id),/Choose/);
console.log('PASS v1.01 original four-wheel coordinated rig, continuous envelope extrema, exact neutral joints and BOM, three independent inputs, shaft margin and obstruction withholding.',result.placements.length,'parts');
// v1.02: reuse the original source-independent four-wheel fixture.
// The driveline must add real supported parts, not just show a corridor.
const D=require('./car-supported-driveline'),parentBefore=JSON.stringify(study),drive=D.generate(study),dc=drive.candidates[0];
assert.equal(JSON.stringify(study),parentBefore);assert.equal(dc.summary.status,'nominal-supported-driveline-study');assert.equal(dc.summary.installedDriveShafts,1);assert.equal(dc.placements.length,result.placements.length+9);assert.deepEqual(dc.summary.motion,result.summary.motion);assert(!dc.summary.driveToWheelsVerified&&!dc.summary.physicalFitCertified);
const dv=C.validateAssembly(dc.placements),shaft=dv.mates.filter(m=>m.shaft===dc.summary.shaftId);assert(dv.ok&&dv.components.length===1);assert.equal(shaft.filter(m=>m.type==='free-rotation').length,2);assert.equal(shaft.filter(m=>m.type==='keyed').length,2);
assert.equal(dc.summary.bearings.length,2);assert(dc.summary.bearings.every(q=>q.anchors.length===2));assert.equal(dc.summary.totalNominalFloatStuds,.1);assert(dc.summary.sweptClearanceStuds>=D.policy.minimumSweptGapStuds);assert(dc.summary.interfaces.every(q=>q.guaranteedExposedKeyStuds>=.5&&!q.coupled&&Math.abs(q.stationaryExposedKeyRangeStuds[1]-q.stationaryExposedKeyRangeStuds[0]-q.guaranteedExposedKeyStuds)<1e-6));assert(dc.summary.interfaces.some(q=>q.couplingPocket.status==='nominal-reserved-half-stud-engagement'));assert.equal(M.bom(dc.placements).reduce((n,q)=>n+q.quantity,0),dc.placements.length);
assert(v.mates.every(m=>dv.mates.some(q=>JSON.stringify(q)===JSON.stringify(m))));
for(const front of [m.front.minDegrees,m.front.maxDegrees])for(const left of [m.rear.sides.left.minDegrees,m.rear.sides.left.maxDegrees])for(const right of [m.rear.sides.right.minDegrees,m.rear.sides.right.maxDegrees]){
 const posed=D.pose(dc,{front,left,right}),old=SS.pose(result,{front,left,right});for(const p of old)assert.deepEqual(posed.find(q=>q.id===p.id),p);assert.deepEqual(posed.find(p=>p.id==='drive-shaft'),dc.placements.find(p=>p.id==='drive-shaft'));
}
// Block that bearing station with a real transverse crossmember connected to
// two stationary rail ends. The planner must flip the same two pin mates,
// not remove the obstructing bridge or sacrifice suspension travel.
const upper=[part('drive-test-bridge','32525',[33.5,5,-5],[0,1,0],[0,0,1]),...[-5,5].map((z,i)=>part('drive-test-bridge-pin-'+i,'2780',[33.5,4.5,z]))],blocked={...result,placements:[...result.placements,...upper]},blockedAudit=C.validateAssembly(blocked.placements);
assert(blockedAudit.ok);const repaired=D.solve(blocked,target);assert(repaired.ok);assert.equal(repaired.summary.relocation.bridgeId,'drive-test-bridge');assert.equal(repaired.summary.relocation.to[1],3);assert.equal(repaired.placements.length,blocked.placements.length+9);assert(blockedAudit.mates.every(m=>repaired.validation.mates.some(q=>JSON.stringify(q)===JSON.stringify(m))));
const bad=D.solve(blocked,{dimensions:{...target.dimensions,heightStuds:3}});assert(!bad.ok);assert.equal(D.generate(withheld).candidates[0].summary.installedDriveShafts,0);assert.throws(()=>D.exportStudy(D.generate(withheld),'invalid'),/Choose/);
console.log('PASS v1.02 exact two-bearing retained shaft, two-pin support stations, full continuous moving-envelope clearance, conditional axial float, unused key stubs and retained-pin bridge relocation.',dc.placements.length,'parts');
