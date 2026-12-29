'use strict';
const A=require('node:assert/strict'),R=require('./car-raised-rear-jackshaft'),J=require('./car-native-rear-jackshaft'),F=require('./car-native-rear-jackshaft-fixture.cjs'),B=require('./cad-bridge'),C=require('./connections'),Access=require('./cad-rigid-access'),H=require('./car-access-sha256');
function check(b,r){
 A.equal(r.status,'nominal-coupled-rear-study');A.equal(r.originalParts,b.placements.length);A.deepEqual(r.placements.slice(0,r.originalParts),b.placements);A(C.validateAssembly(r.placements).ok&&B.audit(r.placements).complete&&B.verifyRoundTrip(r.placements).unchanged);
 A.equal(r.review.nominalBearingSupportedWheels,4);A.equal(r.review.nominalWheelCoupledPairs,1);A.equal(r.review.gearPitchPairs.length,2);A.equal(r.powerRoute.gearPairs.length,2);A.equal(r.powerRoute.nominalParallelAxisRatio,1);A(!r.powerRoute.inconsistentPitchCycle);
 A.equal(r.phaseModel.perMeshTrial.framesTested,49);A.equal(r.phaseModel.perMeshTrial.overlapFrames,0);A(r.phaseModel.cardinalExportDoesNotEncodePhase);A(Object.keys(R.flags).every(k=>r[k]===false));
 if(r.schema==='technic-raised-rear-jackshaft-study-v1'){A.equal(r.addedParts,35);A.equal(r.frameSeatPins.length,16);A.equal(r.bearingCentres.length,4);A(r.photoStationEnvelopeScreened);A(R.insideStations(b,r.additions));}
 const core=Access.create(H.hash),a=core.analyse(r.placements);A.equal(a.stats.residualParts,0);A.equal(a.stats.removedParts,r.placements.length);A.equal(core.verify(r.placements,a).status,'conditional-nominal-rigid-sequence-found');A.deepEqual(B.parseLdr(B.exportModel(r.placements,{steps:a.chapters}).ldr).inventory,a.nativeInventory);
 return a.chapters.length;
}
let low=0,raised=0;const variants=[];
for(const length of [4000,4600,5200,5600])for(const realWidthMm of [1700,1900,2100,2300])for(const frontEnd of ['left','right']){
 const b=F.control({realLengthMm:length,realWidthMm,frontEnd}),j=J.generate(b),r=j.placements.length?j:R.generate(b);if(j.placements.length)low++;else raised++;
 const chapters=check(b,r);variants.push({length,realWidthMm,frontEnd,kind:j.placements.length?'low':'raised',parts:r.placements.length,chapters});
}
A.equal(low,8);A.equal(raised,24);A.equal(variants.length,32);
for(const n of ['hatchback','van','pickup']){const b=F.original(n),j=J.generate(b),r=j.placements.length?j:R.generate(b);A.equal(r.placements.length,n==='hatchback'?162:156);A.equal(check(b,r),7);console.log('RAISED_ORIGINAL '+JSON.stringify({name:n,parts:r.placements.length,added:r.addedParts,kind:j.placements.length?'low':'raised',physicalFitCertified:false}));}
const b=F.original('hatchback'),before=JSON.stringify(b),r=R.generate(b);A.deepEqual(R.generate(b),r);A.equal(JSON.stringify(b),before);
const blocked={...b,target:{...b.target,stations:b.target.stations.map(s=>({...s,top:1}))}};A.equal(R.generate(blocked).status,'withheld');A.equal(R.generate(F.control({mode:'wheel-56'})).status,'withheld');A.equal(R.generate({...b,placements:r.placements}).status,'withheld');
console.log('PASS 32/32 nominal coupled variants and full access replay, three original classes, conservative station negative, no small single-bearing fallback, exact original placements preserved.');
