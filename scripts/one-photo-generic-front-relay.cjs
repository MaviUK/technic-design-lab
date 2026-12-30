'use strict';
const fs=require('fs'),P=require('path'),A=require('assert/strict'),Assets=require('../car-browser-native-assets'),Relay=require('../car-one-photo-front-relay');
(async()=>{const [jobPath,out]=process.argv.slice(2),job=JSON.parse(fs.readFileSync(jobPath));fs.mkdirSync(out,{recursive:true});fs.writeFileSync(P.join(out,'parent.json'),JSON.stringify({candidate:job.incumbent}));
 const m=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(__dirname,'..',n)))),r=await Relay.run(job,m,console.log);if(!r.candidate){fs.writeFileSync(P.join(out,'withheld.json'),JSON.stringify(r));console.log('GENERIC_WITHHELD '+JSON.stringify(r.summary));return;}
 A(Relay.complete(r.access,r.candidate));fs.writeFileSync(P.join(out,'result.json'),JSON.stringify(r));console.log('GENERIC_RELAY '+JSON.stringify({starting:r.summary.starting,repaired:r.summary.repaired,ending:r.summary.ending,route:r.repair.route,residual:r.repair.originalResidual,chapters:r.summary.chapterCount,source:r.summary.source,physicalFitCertified:false}));
})().catch(e=>{console.error(e);process.exitCode=1});
