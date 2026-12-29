'use strict';
/* Original actual-browser stage frontier, no known-model cameras or labels
 * enter selection. Select the most detailed source-checked neutral stage
 * that supports the exact steering contract. Withhold on failed replay. */
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),C=require('../connections'),B=require('../cad-bridge'),H=require('../car-access-sha256'),Assets=require('../car-browser-native-assets'),S=require('../car-selected-finished-front-steering'),E=require('../car-finished-front-steering-evidence');
const hash=x=>H.hash(JSON.stringify(x)),flags={physicalFitCertified:false,heldOutUsedForSelection:false,releaseEligible:false,loadedMotionCertified:false,simultaneousMotionCertified:false,independentCADAccepted:false};
(async()=>{
 const [jobFile,stageFile,out]=process.argv.slice(2),job=JSON.parse(fs.readFileSync(jobFile)),stages=JSON.parse(fs.readFileSync(stageFile)),mesh=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(__dirname,'..',n))));fs.mkdirSync(out,{recursive:true});
 A(Array.isArray(stages)&&stages.length>8);const successful=stages.filter(z=>z.message==null&&z.type==='result'&&z.result?.candidate?.placements?.length&&z.result.access?.report?.stats?.residualParts===0&&!z.result.candidate.mechanicalResearch?.architecture);
 const ordered=successful.map(z=>({stage:z.id,route:z.route,...z.result})).reverse(),attempts=[];A(ordered.length>5);let selected=null;
 for(const parent of ordered){const m=parent.candidate,sourceHash=hash(m.placements);A.equal(parent.access.placementHash,sourceHash,'Actual retained-stage placement identity');
  const input={...job,parent:m},row={stage:parent.stage,route:parent.route,parts:m.placements.length,parentHash:sourceHash,eligible:false};attempts.push(row);
  if(!C.validateAssembly(m.placements).ok||!B.audit(m.placements).complete||!B.verifyRoundTrip(m.placements).unchanged||!S.canAttempt(input,m)){row.reason='Source or canonical selection contract withheld';continue;}
  console.log('FRONTIER_START '+JSON.stringify(row));
  const r=await S.run(input,mesh,m=>console.log(m));if(!r.candidate){A(E.withheld(input,r));row.reason=r.summary.reason;row.frame=r.summary.diag.frame?{reason:r.summary.diag.frame.reason??null,frames:r.summary.diag.frame.frames?.map(x=>({id:x.id,required:x.required?.length??0,variants:x.variants??0})),attempted:r.summary.diag.frame.attempted??0,sourceClean:r.summary.diag.frame.sourceClean??0}:null;row.rejected=r.summary.diag.rejected;console.log('FRONTIER_WITHHELD '+JSON.stringify(row));continue;}
  A(E.verify(input,r));A(r.access.report.stats.residualParts===0&&r.summary.boundary.remaining===0&&r.summary.motion.minDegrees<=-8&&r.summary.motion.maxDegrees>=8);
  row.eligible=true;row.steered=r.candidate.placements.length;row.chapters=r.access.report.chapters.length;row.motion=[r.summary.motion.minDegrees,r.summary.motion.maxDegrees];selected=row;
  fs.writeFileSync(P.join(out,'selected-parent.json'),JSON.stringify(parent));fs.writeFileSync(P.join(out,'source-worker-result.json'),JSON.stringify(r));break;
 }
 const report={schema:'technic-original-history-steering-frontier-v1',sourceHash:hash({source:job.source,target:job.target}),neutralStages:ordered.map(z=>({stage:z.stage,route:z.route,parts:z.candidate.placements.length})),attempts,selected,sourceOnlySelection:true,...flags};fs.writeFileSync(P.join(out,'frontier.json'),JSON.stringify(report));console.log('ORIGINAL_HISTORY_STEERING_FRONTIER '+JSON.stringify(report));
})().catch(e=>{console.error(e);process.exitCode=1});
