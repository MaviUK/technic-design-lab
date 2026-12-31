'use strict';
// Frozen candidate evidence must be reproduced from the original job + parent.
// No source-fit or physical certification is granted by this verifier.
const A=require('node:assert/strict'),fs=require('node:fs'),E=require('../car-three-hole-native-portfolio-evidence'),S=require('../car-selected-three-hole-native-portfolio'),D=require('../car-three-hole-native-portfolio');
const read=p=>JSON.parse(fs.readFileSync(p));
const [original,previous,accepted]=process.argv.slice(2),job=read(original),parent=read(previous).candidate,result=read(accepted),input={...job,parent};
A(E.canAttempt(input,parent));A(E.verify(input,result));A(!E.canAttempt({...input,parent:result.candidate},result.candidate));A(result.summary.accepted.length<=3);A(result.summary.accepted.every(a=>a.skins.length>0&&a.rootIds.length>=2));A(result.summary.gap.deepRecovered>0);
for(const mutation of [r=>r.summary.parentHash='0'.repeat(64),r=>r.physicalFitCertified=true,r=>r.summary.accepted[0].rootIds[0]='forged:0',r=>r.summary.accepted[0].sourceClash.nonMatingPositiveSurfaceIntersections.push({pair:'forged'})]){const r=structuredClone(result);mutation(r);A.throws(()=>E.verify(input,r),/withheld/);}
const withheld={schema:S.schema,candidate:null,access:null,instructionEvidence:null,summary:{...S.identity(input,parent),starting:parent.placements.length,reason:'test withheld',...S.flags},...S.flags};A(E.withheld(input,withheld));A.throws(()=>E.withheld(input,{...withheld,candidate:result.candidate}),/withheld/);
const q=structuredClone(result),s=q.summary;s.accepted[0].added[0].position[0]+=.5;A.throws(()=>E.verify(input,q),/withheld/);
console.log('PASS immutable stock identities, reproducible dual seats, old mates, raw source mask arithmetic, source-positive intersections, full provisional chapters and withheld/tampered evidence.');
