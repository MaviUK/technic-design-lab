'use strict';
const fs=require('node:fs'),P=require('node:path'),A=require('node:assert/strict'),D=require('../car-native-long-rear-axle'),F=require('../car-native-rear-jackshaft-fixture.cjs'),Assets=require('../car-browser-native-assets'),B=require('../cad-bridge'),Access=require('../car-candidate-access'),W=require('./leocad-worker.cjs');
(async()=>{
 const [name,out]=process.argv.slice(2),b=F.original(name),meshes=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(__dirname,'../cad-native-bundles',n.split('/').at(-1))))),r=D.generate(b,meshes);
 A(['van','pickup'].includes(name)&&r.status==='nominal-coupled-rear-study'&&r.placements.length===142&&r.rotor.eligible);fs.mkdirSync(out,{recursive:true});
 const design={id:'original-direct-rear-'+name,frontEnd:b.source.frontEnd,ground:b.mount.groundPlaneStuds,placements:r.placements,physicalFitCertified:false},a=await Access.review(design,console.log);A(a.report.stats.residualParts===0&&a.chaptersLdr);A.equal(a.report.chapters.length,6);A.deepEqual(B.parseLdr(a.chaptersLdr).inventory,a.report.nativeInventory);
 fs.writeFileSync(P.join(out,'design.json'),JSON.stringify(design));fs.writeFileSync(P.join(out,'study.json'),JSON.stringify(r));fs.writeFileSync(P.join(out,'provisional-steps.ldr'),a.chaptersLdr);
 const w=W.run(P.join(out,'design.json'),P.join(out,'cad'));A.equal(w.status,'external-cad-evidence-verified');A.equal(w.artifactEvidence.geometry.matchedPieces,r.placements.length);A.equal(w.artifactEvidence.images.length,9);console.log('LONG_REAR_NEUTRAL_CAD '+JSON.stringify({name,parts:r.placements.length,physicalFitCertified:false}));
})().catch(e=>{console.error(e);process.exitCode=1});
