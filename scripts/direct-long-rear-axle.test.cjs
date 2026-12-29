'use strict';
const fs=require('node:fs'),P=require('node:path'),A=require('node:assert/strict'),D=require('../car-native-long-rear-axle'),F=require('../car-native-rear-jackshaft-fixture.cjs'),Assets=require('../car-browser-native-assets'),B=require('../cad-bridge'),H=require('../car-access-sha256'),Access=require('../cad-rigid-access');
(async()=>{
 const meshes=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(__dirname,'../cad-native-bundles',n.split('/').at(-1)))));A(D.verifiedSource(meshes.get('50450')));const core=Access.create(H.hash);
 for(const name of ['hatchback','van','pickup']){
   const b=F.original(name),d=D.generate(b,meshes);
   if(name==='hatchback'){A.equal(d.status,'withheld');A.match(d.reason,/protrusion/);continue;}
   A.equal(d.status,'nominal-coupled-rear-study');A.equal(d.placements.length,142);A.equal(d.placements.length,b.placements.length-1);A(D.verifyMount(b,d));A.deepEqual(d.placements.slice(0,-1),b.placements.filter(p=>!d.removedShaftIds.includes(p.id)));A(d.previousSourceOuterExtentStuds.every(x=>x>d.newSourceOuterExtentStuds));A.equal(d.powerRoute.kind,'same-coaxial-keyed-group');A.equal(d.review.gearPitchPairs.length,0);A.equal(d.review.nominalBearingSupportedWheels,4);
   A(d.rotor.eligible&&d.rotor.added.unresolvedPositiveOrOtherPairs===0&&d.rotor.added.axialBoundaryPairs===0&&d.rotor.added.localizedBearingPairs===2);A(d.rotor.rows.filter(x=>x.changed&&x.status==='conditional-round-bore-local-contact-only').every(x=>x.ports.length===2&&x.outsideBoreSeparation&&!x.sourceRoundBoreClearanceAccepted));A(!d.runningDriveAccepted&&!d.physicalFitCertified);
   const a=core.analyse(d.placements);A.equal(a.stats.residualParts,0);A.equal(a.chapters.length,6);A.equal(core.verify(d.placements,a).status,'conditional-nominal-rigid-sequence-found');A(B.verifyRoundTrip(d.placements).unchanged);
   const corrupt=new Map(meshes),m=meshes.get('50450'),faces=Float32Array.from(m.faces);faces[0]+=.1;corrupt.set('50450',{...m,faces});A.equal(D.generate(b,corrupt).status,'withheld');A(!D.verifyMount(b,{...d,mount:{...d.mount,wheelAxisHeightStuds:1}}));
   console.log('LONG_REAR_CHASSIS '+JSON.stringify({name,parts:d.placements.length,chapters:a.chapters.length,rotor:d.rotor.added,physicalFitCertified:false}));
 }
 console.log('PASS exact long-axle original chassis; narrow profile, corrupted mesh and altered mount withheld.');
})().catch(e=>{console.error(e);process.exitCode=1});
