/* Inspect the actual original single-photo incumbent before any optional body addition.
 * No candidate is selected, no geometry is changed. */
'use strict';
const fs=require('node:fs'),A=require('node:assert/strict'),C=require('../connections'),Access=require('../car-candidate-access'),B=require('../cad-bridge'),H=require('../car-access-sha256');
(async()=>{
 const [jobPath,out]=process.argv.slice(2),j=JSON.parse(fs.readFileSync(jobPath)),p=j.incumbent;
 A.equal(j.source.side.basis,'uploaded-photo');A(!j.source.front?.profile&&!j.source.top?.profile&&!j.source.oppositeEnd);A.equal(p.placements.length,500);A(C.validateAssembly(p.placements).ok);A(B.audit(p.placements).complete);
 const inputHash=H.hash(JSON.stringify({target:j.target,source:j.source})),r=await Access.review({id:'actual-original-single-photo-baseline',placements:p.placements},()=>{});
 const trapped=new Set((r.report.blockedCore??[]).flatMap(g=>g.partIds));
 const parts=p.placements.filter(x=>trapped.has(x.id)),mates=C.validateAssembly(p.placements).mates.filter(m=>trapped.has(m.shaft)||trapped.has(m.host));
 const result={inputHash,placementHash:r.placementHash,stats:r.report.stats,status:r.report.status,blockedCore:r.report.blockedCore??[],parts,mates,physicalFitCertified:false};
 fs.mkdirSync(out,{recursive:true});fs.writeFileSync(out+'/baseline-access-diagnostics.json',JSON.stringify(result,null,2));
 console.log('EXACT_BASELINE_ACCESS '+JSON.stringify(result));
})().catch(e=>{console.error(e);process.exitCode=1;});
