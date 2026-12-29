'use strict';
const A=require('node:assert/strict'),J=require('./car-native-rear-jackshaft'),F=require('./car-native-rear-jackshaft-fixture.cjs'),C=require('./connections'),B=require('./cad-bridge'),Access=require('./cad-rigid-access'),SHA=require('./car-access-sha256');
function verify(b,r,expected,chapters){
 A.equal(r.status,'nominal-coupled-rear-study');A.equal(r.placements.length,expected);A.equal(r.originalParts,b.placements.length);A.deepEqual(r.placements.slice(0,r.originalParts),b.placements);A.deepEqual(r.placements.slice(r.originalParts),r.additions);
 A(C.validateAssembly(r.placements).ok&&r.validation.components.length===1&&B.audit(r.placements).complete&&B.verifyRoundTrip(r.placements).unchanged);
 A.equal(r.review.nominalBearingSupportedWheels,4);A.equal(r.review.nominalWheelCoupledPairs,1);A.equal(r.review.gearPitchPairs.length,2);A.equal(r.powerRoute.gearPairs.length,2);A.equal(r.powerRoute.nominalParallelAxisRatio,1);A(!r.powerRoute.inconsistentPitchCycle);A.equal(r.bearingCentres.length,2);
 A.equal(r.phaseModel.perMeshTrial.framesTested,49);A.equal(r.phaseModel.perMeshTrial.overlapFrames,0);A.equal(r.phaseModel.jackshaftPhaseDegrees,11.25);A.equal(r.phaseModel.meshesUsingIdenticalPhase,2);A(r.phaseModel.cardinalExportDoesNotEncodePhase);
 A(Object.keys(J.flags).every(k=>r[k]===false));A.equal(r.bom.reduce((n,p)=>n+p.quantity,0),r.placements.length);
 const v=Access.create(SHA.hash),a=v.analyse(r.placements);A.equal(a.stats.removedParts,expected);A.equal(a.stats.residualParts,0);A.equal(a.chapters.length,chapters);A.equal(v.verify(r.placements,a).status,'conditional-nominal-rigid-sequence-found');
 const steps=B.exportModel(r.placements,{steps:a.chapters}).ldr;A.deepEqual(B.parseLdr(steps).inventory,a.nativeInventory);
 const rearX=b.source.frontEnd==='left'?Math.max(...b.mount.mounts.map(m=>m.centre[0])):Math.min(...b.mount.mounts.map(m=>m.centre[0]));A.deepEqual(r.rearWheelIds,b.mount.mounts.filter(m=>m.centre[0]===rearX).sort((a,b)=>a.centre[2]-b.centre[2]).map(m=>m.rimId));
}
const b=F.control(),before=JSON.stringify(b),r=J.generate(b);verify(b,r,141,6);A.deepEqual(J.generate(b),r);A.equal(JSON.stringify(b),before);
for(const mode of ['wheel-56','wheel-81','1:12'])A.equal(J.generate(F.control({mode})).status,'withheld');
const reversed=F.control({frontEnd:'right'});verify(reversed,J.generate(reversed),141,6);
const results=[];for(const length of [4000,4600,5200,5600])for(const realWidthMm of [1700,1900,2100,2300])for(const frontEnd of ['left','right']){
 const b=F.control({realLengthMm:length,realWidthMm,frontEnd}),r=J.generate(b);A.equal(b.mount.status,'nominal-mounted');A.equal(r.status,realWidthMm===1900?'nominal-coupled-rear-study':'withheld');results.push({length,realWidthMm,frontEnd,status:r.status});
}
A.equal(results.filter(r=>r.status==='nominal-coupled-rear-study').length,8);
for(const name of ['hatchback','van','pickup']){
 const b=F.original(name),r=J.generate(b);A.equal(b.mount.status,'nominal-mounted');if(name==='hatchback'){A.equal(r.status,'withheld');A.equal(r.placements.length,0);}else verify(b,r,156,7);
 console.log('ORIGINAL_REAR_JACKSHAFT '+JSON.stringify({name,baseParts:b.placements.length,candidate:r.status,parts:r.placements.length,added:r.addedParts,physicalFitCertified:false}));
}
console.log('PASS exact preserved native rear-wheel coupling, one nominal gear route / two meshes, six or seven chapter access replay, 8/32 dimensional variants, original van and pickup accepted nominally; hatchback withheld.');
