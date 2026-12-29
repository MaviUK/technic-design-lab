'use strict';
const fs=require('node:fs'),A=require('node:assert/strict'),E=require('../car-steering-instruction-checkpoints'),[file,out]=process.argv.slice(2),r=JSON.parse(fs.readFileSync(file)),e=E.build(r.candidate,r.access);
A(E.verify(r.candidate,r.access,e));A(e.jointRows.length===6&&e.checkpoints.length===3&&e.physicalFitCertified===false);A(e.checkpoints.every(x=>x.afterChapter<=e.totalChapters));A(e.jointRows.every(x=>x.witness==='exact final-boundary mate'||x.witness==='bounded internal subassembly mate'));
const bad=structuredClone(e);bad.checkpoints[0].afterChapter=1;A.throws(()=>E.verify(r.candidate,r.access,bad),/withheld/);
const invalid=structuredClone(r.access);invalid.report.steps[0].placementIds=[];A.throws(()=>E.build(r.candidate,invalid),/withheld/);
fs.writeFileSync(out,JSON.stringify(e));console.log('STEERING_INSTRUCTION_CHECKPOINTS '+JSON.stringify({parts:e.parts,chapters:e.totalChapters,joints:e.jointRows.length,checkpoints:e.checkpoints.map(x=>({id:x.id,chapter:x.afterChapter,step:x.afterStep})),physicalFitCertified:false}));
