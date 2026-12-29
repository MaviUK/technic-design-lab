'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path');
const [name,dir,out]=process.argv.slice(2),read=n=>JSON.parse(fs.readFileSync(P.join(dir,n+'.json'))),job=read('job'),r=read('result'),selected=read('selected'),known=read('independent-known-camera-review');
A(known.knownCameraGatePassed&&known.priorAccepted&&known.physicalFitCertified===false);A.deepEqual(selected.placements,r.candidate.placements);A(r.summary.tracePreviewExact.eligible&&r.access.report.stats.residualParts===0);
A(job.source.uploadedEndRole==='front'&&job.source.oppositeEnd.role==='rear'&&job.source.frontDirection==='left');fs.mkdirSync(out,{recursive:true});
const model={profile:name,profiles:{side:job.source.side.profile,top:job.source.top.profile,endProfiles:{front:job.source.front.profile,rear:job.source.oppositeEnd.profile}},result:job.incumbent,target:job.target};
fs.writeFileSync(P.join(out,'model.json'),JSON.stringify(model));fs.writeFileSync(P.join(out,'large-study.json'),JSON.stringify({candidate:r.candidate,incumbent:job.incumbent}));fs.writeFileSync(P.join(out,'provisional-chapters.ldr'),r.access.chaptersLdr);
