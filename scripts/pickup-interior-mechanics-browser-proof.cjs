'use strict';
const fs=require('node:fs'),P=require('node:path'),z=require('node:zlib'),A=require('node:assert/strict'),H=require('../car-access-sha256'),crypto=require('node:crypto'),hash=b=>crypto.createHash('sha256').update(b).digest('hex'),read=p=>JSON.parse(fs.readFileSync(p)),root=P.resolve(__dirname,'..');
const [mode,originalDir,neutralDir,out]=process.argv.slice(2);
if(mode==='prepare'){
 const job=read(P.join(originalDir,'job.json')),neutral=read(P.join(neutralDir,'candidate.json')),packed=fs.readFileSync(P.join(root,'research/fixtures/pickup-original-incumbent-457.json.gz'));
 A.equal(hash(packed),'7c310c6b4ba3abd121878ccb697edea7f25160a7b2bb788590e7024d421d07d8');
 job.incumbent=JSON.parse(z.gunzipSync(packed));job.parent=neutral;
 A.equal(H.hash(JSON.stringify(job.incumbent.placements)),'e7f9d8a0610f7496fe4417a23181a5854368b1a2f11c0a2be62534fb98dc27f5');
 A.equal(H.hash(JSON.stringify(neutral.placements)),'87045189dfe574082282d32e2dc9cf937dfed0812710ab0951b18f52f8bbf661');
 A.equal(hash(JSON.stringify({target:job.target,source:job.source})),'9c313d0c69c2b1f61fef616901054419fdf23959d8097430d7c3acc639373205');
 A(require('../car-finished-front-steering-contract').canAttempt(job));
 fs.mkdirSync(out,{recursive:true});fs.writeFileSync(P.join(out,'job.json'),JSON.stringify(job));fs.writeFileSync(P.join(out,'parent.json'),JSON.stringify({candidate:neutral}));
}else{
 const job=read(P.join(originalDir,'job.json')),front=read(P.join(out,'front/result.json')),combined=read(P.join(out,'combined/result.json')),f=read(P.join(out,'front/browser-worker-proof.json')),c=read(P.join(out,'combined/browser-worker-proof.json'));
 A(require('../car-finished-front-steering-evidence').verify(job,front));A(require('../car-combined-mechanics-evidence').verify({...job,neutral:job.parent,front},combined));
 A(f.actualChromium&&c.actualChromium&&f.cancelled&&c.cancelled&&f.chapters===40&&c.chapters===40);
 A.equal(f.placementHash,'6c31a05c3d52c6f2e9c40b660bd106547aed52e913bdf522bc3f9ff08e5be6a2');A.equal(c.placementHash,'0cefd01c3ac59faa4165ec5ebb4bee259f4e05944b4b9187f5547a17d9f4c039');
 const added=job.parent.placements.slice(860);A.equal(added.length,9);for(const layout of [front.candidate,combined.candidate]){const m=new Map(layout.placements.map(p=>[p.id,p]));A(added.every(p=>JSON.stringify(p)===JSON.stringify(m.get(p.id))));}
 A(combined.summary.crossGroupSourceSeparation.proof.strictAllCrossGroupPairs&&combined.summary.boundary.remaining===0);
 const report={actualChromium:true,exactNodeReplay:true,cancellation:true,originalHash:H.hash(JSON.stringify(job.incumbent.placements)),neutralHash:H.hash(JSON.stringify(job.parent.placements)),front:f,combined:c,interiorPlacementsPreserved:true,physicalFitCertified:false,loadedMotionCertified:false,simultaneousMotionCertified:false,runningDriveAccepted:false,releaseEligible:false};
 fs.writeFileSync(P.join(out,'report.json'),JSON.stringify(report));console.log('PICKUP_INTERIOR_ACTUAL_MECHANICAL_REPLAY',JSON.stringify(report));
}
