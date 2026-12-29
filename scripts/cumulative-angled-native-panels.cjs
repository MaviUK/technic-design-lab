'use strict';
// Research-only cumulative exact angled stock-panel frontier. Every stage is
// independently assembled against its immediate source-qualified parent.
// No held-out view or external CAD is available to this selection process.
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),CP=require('node:child_process'),H=require('../car-access-sha256'),B=require('../cad-bridge'),C=require('../connections');
const [job,initial,out]=process.argv.slice(2);A(job&&initial&&out);
const read=f=>JSON.parse(fs.readFileSync(f)),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
fs.mkdirSync(out,{recursive:true});let previous=initial;const steps=[],original=read(initial).candidate;A(original.placements.length>500);
for(let i=1;i<=5;i++){
 const dir=P.join(out,'step-'+i),r=CP.spawnSync(process.execPath,[P.join(__dirname,'rational-native-panel-vehicle-frontier.cjs'),job,previous,dir,'oblique-'+i],{stdio:'inherit'});
 A.equal(r.status,0,r.error?.message??'Angled stage failed');const report=read(P.join(dir,'report.json')),prior=read(previous).candidate;
 A.equal(report.parentHash,H.hash(JSON.stringify(prior.placements)));A(report.sourceOnly&&report.heldOutUsedForSelection===false);
 const path=P.join(dir,'result.json');if(!fs.existsSync(path)){steps.push({attempt:i,withheld:true,starting:prior.placements.length});break;}
 const next=read(path),q=next.candidate,p=q.placements.length,A0=prior.placements.length;A(p>A0&&same(q.placements.slice(0,A0),prior.placements));
 A(C.validateAssembly(q.placements).ok&&B.audit(q.placements).complete&&B.verifyRoundTrip(q.placements).unchanged);
 A.equal(next.access.placementHash,H.hash(JSON.stringify(q.placements)));A.equal(next.access.report.stats.residualParts,0);A(next.summary.gap.deepRecovered>0&&next.physicalFitCertified===false&&next.heldOutUsedForSelection===false);
 const all=new Set(q.placements.map(x=>x.id));A.equal(all.size,p);A(q.placements.slice(A0).every(x=>x.id.startsWith('oblique-'+i+'-')));
 steps.push({attempt:i,starting:A0,ending:p,deep:next.summary.gap.deepRecovered,placementHash:next.access.placementHash,file:path,physicalFitCertified:false});previous=path;
}
const final=read(previous),report={schema:'technic-cumulative-experimental-angled-frontier-v1',starting:original.placements.length,ending:final.candidate.placements.length,steps,sourceOnly:true,heldOutUsedForSelection:false,physicalFitCertified:false,releaseEligible:false};
fs.writeFileSync(P.join(out,'report.json'),JSON.stringify(report));console.log('CUMULATIVE_ANGLED_SOURCE '+JSON.stringify(report));
if(steps.some(x=>!x.withheld))fs.copyFileSync(previous,P.join(out,'result.json'));else fs.writeFileSync(P.join(out,'withheld.json'),JSON.stringify(report));
