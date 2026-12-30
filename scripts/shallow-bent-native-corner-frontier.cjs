'use strict';
const fs=require('node:fs'),P=require('node:path'),A=require('node:assert/strict'),H=require('../car-access-sha256'),Assets=require('../car-browser-native-assets'),Select=require('../car-selected-shallow-bent-corner-carrier'),C=require('../connections'),B=require('../cad-bridge');
(async()=>{const [jobPath,parentPath,out]=process.argv.slice(2),job=JSON.parse(fs.readFileSync(jobPath)),p=JSON.parse(fs.readFileSync(parentPath)),parent=p.candidate;
 A.equal(p.physicalFitCertified,false);A.equal(p.heldOutUsedForSelection,false);A.equal(p.access.report.stats.residualParts,0);A.equal(p.summary.inputHash,H.hash(JSON.stringify({target:job.target,source:job.source})));A.equal(p.summary.baseHash,H.hash(JSON.stringify(job.base.placements)));A(Select.canAttempt(job,parent));
 fs.mkdirSync(out,{recursive:true});fs.writeFileSync(P.join(out,'parent.json'),JSON.stringify(p));
 const meshes=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(__dirname,'..',n)))),r=await Select.run({...job,parent},meshes,console.log);
 if(!r.candidate){fs.writeFileSync(P.join(out,'withheld.json'),JSON.stringify(r));console.log('SHALLOW_WITHHELD '+JSON.stringify(r.summary));return;}
 A(r.candidate.placements.length>parent.placements.length&&C.validateAssembly(r.candidate.placements).ok&&B.verifyRoundTrip(r.candidate.placements).unchanged&&r.access.report.stats.residualParts===0&&r.summary.accepted.every(q=>q.rootIds.length===2*q.skins.length&&q.layer.length===2*q.skins.length));A.equal(r.physicalFitCertified,false);A.equal(r.heldOutUsedForSelection,false);
 fs.writeFileSync(P.join(out,'result.json'),JSON.stringify(r));console.log('SHALLOW_RESULT '+JSON.stringify({starting:r.summary.starting,ending:r.summary.ending,gap:r.summary.gap,source:r.summary.source,chapters:r.access.report.chapters.length,physicalFitCertified:false,heldOutUsedForSelection:false}));
})().catch(e=>{console.error(e);process.exitCode=1});
