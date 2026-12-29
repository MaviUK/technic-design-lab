'use strict';
const fs=require('node:fs'),P=require('node:path'),A=require('node:assert/strict'),Assets=require('../car-browser-native-assets'),J=require('../car-native-rear-jackshaft'),Raised=require('../car-raised-rear-jackshaft'),R=require('../car-source-refined-rear-jackshaft'),Motion=require('../car-source-gear-pair-motion'),F=require('../car-native-rear-jackshaft-fixture.cjs'),C=require('../connections'),B=require('../cad-bridge'),H=require('../car-access-sha256'),Access=require('../cad-rigid-access');
(async()=>{
 const meshes=await Assets.load(async name=>new Response(fs.readFileSync(P.resolve(__dirname,'../cad-native-bundles',name.split('/').at(-1))))),gear=meshes.get('4019'),triangles=[];
 A.equal(H.hash(JSON.stringify(Array.from(gear.faces))),Motion.pinnedFacesSha256);
 for(let i=0;i<gear.faces.length;i+=12)triangles.push([0,3,6].map(j=>[gear.faces[i+j],-gear.faces[i+j+1],-gear.faces[i+j+2]]));
 const bad=Motion.audit(triangles,[0,0,0],[-40,0,0],{phaseDegrees:0});A(!bad.sourcePairContinuousSurfaceSeparation&&bad.failure.kind==='sampled-source-surface-intersection');
 const limited=Motion.audit(triangles,[0,0,0],[-40,0,0],{maxPairTests:1});A(!limited.sourcePairContinuousSurfaceSeparation&&limited.failure.kind==='budget-withheld');
 A.throws(()=>Motion.audit(triangles,[0,0,0],[-39.5,0,0]),/40 LDU/);
 function verify(b,nominal,r){
   A.equal(r.status,'nominal-coupled-rear-study');A.equal(r.placements.length,nominal.placements.length);A.deepEqual(r.placements.slice(0,b.placements.length),b.placements);
   A(C.validateAssembly(r.placements).ok&&B.audit(r.placements).complete&&B.verifyRoundTrip(r.placements).unchanged);A(r.sourceCorrection.clash.eligible&&r.sourceCorrection.staticNonMatingSourceScreened&&r.sourceCorrection.nominalAxialPlayUnresolved&&r.sourceCorrection.sourceBoundaryContactsUnresolved&&r.sourceCorrection.sourceMatedContactMotionUnresolved);
   const m=r.sourceCorrection.gearMotion;A(m.eligible&&m.meshes.length===2&&m.meshes.every(q=>q.proof.sourcePairContinuousSurfaceSeparation&&q.proof.coveredDegrees===360));A.equal(m.placementSha256,r.review.placementSha256);A(!m.wholeMechanismAccepted&&!m.runningDriveAccepted&&!r.physicalFitCertified&&!r.sourceMotionAccepted);
   const core=Access.create(H.hash),a=core.analyse(r.placements);A.equal(a.stats.residualParts,0);A.equal(a.stats.removedParts,r.placements.length);A.equal(core.verify(r.placements,a).status,'conditional-nominal-rigid-sequence-found');A.deepEqual(B.parseLdr(B.exportModel(r.placements,{steps:a.chapters}).ldr).inventory,a.nativeInventory);return a.chapters.length;
 }
 const rows=[];for(const length of [4000,4600,5200,5600])for(const realWidthMm of [1700,1900,2100,2300])for(const frontEnd of ['left','right']){
   const b=F.control({realLengthMm:length,realWidthMm,frontEnd}),j=J.generate(b),n=j.placements.length?j:Raised.generate(b),r=R.refine(b,n,meshes);const chapters=verify(b,n,r);rows.push({length,realWidthMm,frontEnd,kind:r.sourceArchitecture,parts:r.placements.length,chapters});
 }
 A.equal(rows.length,32);A.equal(rows.filter(q=>q.kind==='low').length,8);
 for(const name of ['hatchback','van','pickup']){
   const b=F.original(name),low=J.generate(b),nominal=low.placements.length?low:Raised.generate(b),r=R.refine(b,nominal,meshes),chapters=verify(b,nominal,r);A.equal(chapters,7);A.equal(r.placements.length,name==='hatchback'?162:156);A.equal(r.sourceCorrection.unrepaired.nonMatingPositiveSurfaceIntersections.length,name==='hatchback'?8:2);A.equal(r.sourceCorrection.changedIds.length,name==='hatchback'?8:3);
   A(!Motion.auditCandidate({...r,phaseModel:{...r.phaseModel,jackshaftPhaseDegrees:0}},gear).eligible);const corrupt=Float64Array.from(gear.faces);corrupt[0]+=.01;A(!Motion.auditCandidate(r,{...gear,faces:corrupt}).eligible);
   console.log('SOURCE_REPAIRED_REAR '+JSON.stringify({name,parts:r.placements.length,chapters,removedPositiveSourceIntersections:r.sourceCorrection.unrepaired.nonMatingPositiveSurfaceIntersections.length,remainingPositiveSourceIntersections:r.sourceCorrection.clash.nonMatingPositiveSurfaceIntersections.length,unresolvedBoundaryPairs:r.sourceCorrection.clash.boundaries.length,gearMotion:r.sourceCorrection.gearMotion.meshes.map(x=>x.proof.coveredDegrees),physicalFitCertified:false}));
 }
 const report={schema:'technic-source-refined-rear-variant-research-v1',rows,negative:{wrongPhase:bad.failure,budget:limited.failure},physicalFitCertified:false,wholeMechanismAccepted:false,releaseEligible:false};if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(report,null,2));
 console.log('PASS 32/32 source-screened native variants and full access replay; all three original mesh-photo chassis; independently bound 360-degree source gear pair separation; nominal wrong phase and budget withheld.');
})().catch(e=>{console.error(e);process.exitCode=1});
