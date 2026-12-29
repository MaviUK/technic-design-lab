'use strict';
const fs=require('node:fs'),P=require('node:path'),A=require('node:assert/strict'),Assets=require('../car-browser-native-assets'),J=require('../car-compact-rear-jackshaft'),F=require('../car-native-rear-jackshaft-fixture.cjs'),Motion=require('../car-source-gear-pair-motion'),Access=require('../cad-rigid-access'),H=require('../car-access-sha256'),B=require('../cad-bridge');
(async()=>{
 const meshes=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(__dirname,'../cad-native-bundles',n.split('/').at(-1))))),gear=meshes.get('10928'),core=Access.create(H.hash),tri=[];
 A.equal(H.hash(JSON.stringify(Array.from(gear.faces))),Motion.compactFacesSha256);for(let i=0;i<gear.faces.length;i+=12)tri.push([0,3,6].map(j=>[gear.faces[i+j],-gear.faces[i+j+1],-gear.faces[i+j+2]]));
 const wrong=Motion.audit(tri,[0,0,0],[0,-20,0],{phaseDegrees:0,centreDistanceLdu:20});A(!wrong.sourcePairContinuousSurfaceSeparation&&wrong.failure.kind==='sampled-source-surface-intersection');
 A.throws(()=>Motion.audit(tri,[0,0,0],[0,-19.5,0],{centreDistanceLdu:20}),/20 LDU/);
 for(const name of ['hatchback','van','pickup']){
 const b=F.original(name),n=J.generate(b),q=J.refine(b,n,meshes);A.equal(q.status,'nominal-coupled-rear-study');A.equal(q.placements.length,name==='hatchback'?152:168);A.equal(q.additions.length,25);A.equal(q.frameSeatPins.length,8);A.equal(q.phaseModel.jackshaftPhaseDegrees,22.5);A.deepEqual(q.placements.slice(0,b.placements.length),b.placements);
 const s=q.sourceCorrection,rotor=s.rotorSweep;A(s.clash.eligible&&s.gearMotion.eligible&&s.gearMotion.meshes.length===2&&s.gearMotion.meshes.every(r=>r.proof.sourcePairContinuousSurfaceSeparation&&r.proof.coveredDegrees===360));A.equal(s.gearMotion.placementSha256,q.review.placementSha256);A(rotor.eligible&&rotor.added.unresolvedPositiveOrOtherPairs===0&&rotor.added.axialBoundaryPairs===0&&rotor.added.separated===18&&rotor.added.localizedBearingPairs===2);A(!q.physicalFitCertified&&!q.runningDriveAccepted&&!rotor.runningDriveAccepted);
 const a=core.analyse(q.placements);A.equal(a.stats.residualParts,0);A.equal(a.chapters.length,7);A.equal(core.verify(q.placements,a).status,'conditional-nominal-rigid-sequence-found');A.deepEqual(B.parseLdr(B.exportModel(q.placements,{steps:a.chapters}).ldr).inventory,a.nativeInventory);
 A(!Motion.auditCandidate({...q,phaseModel:{...q.phaseModel,jackshaftPhaseDegrees:0}},gear).eligible);const faces=Float32Array.from(gear.faces);faces[0]+=.1;A(!Motion.auditCandidate(q,{...gear,faces}).eligible);
 console.log('COMPACT_REAR_CHASSIS '+JSON.stringify({name,parts:q.placements.length,added:q.additions.length,chapters:a.chapters.length,sweep:rotor.added,sourceGearDegrees:s.gearMotion.meshes.map(m=>m.proof.coveredDegrees),physicalFitCertified:false}));
 }
 console.log('PASS exact small gear source proof, zero new positive relative contacts, all three original chassis and nominal replay.');
})().catch(e=>{console.error(e);process.exitCode=1});
