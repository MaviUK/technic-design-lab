'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),Assets=require('../car-browser-native-assets'),Replay=require('../car-observed-gap-replay');
const [jobFile,parentFile,resultFile,reportFile,componentFile]=process.argv.slice(2),read=f=>JSON.parse(fs.readFileSync(f));
(async()=>{
 const job=read(jobFile),parent=read(parentFile),result=read(resultFile),report=read(reportFile),component=read(componentFile);
 A.equal(result.summary.starting,1167);A.equal(result.summary.ending,1209);A.equal(result.summary.targetRecovered,236);A.equal(result.summary.chapterCount,54);
 Replay.bindings(job,parent,result,report,component);
 const tamper=[
 ['source identity',(j,p,r,o,c)=>{o.sourceHash='0'.repeat(64)}],
 ['retained parent',(j,p)=>{p.candidate.placements[0].colour=999}],
 ['changed target pixels',(j,p,r,o,c)=>{c.pixels[0]++}],
 ['wrong normalized target',(j,p,r,o)=>{o.target.referenceFraction=0}],
 ['wrong recovered count',(j,p,r)=>{r.summary.targetRecovered++}],
 ['altered route',(j,p,r)=>{r.summary.accepted[0].route='unapproved'}],
 ['altered final native transform',(j,p,r)=>{r.candidate.placements.at(-1).x+=1}],
 ['wrong chapter order',(j,p,r)=>{r.access.report.chapters[0].reverse();r.access.report.chapters[0].push('invented-part')}],
 ['scope changed',(j,p,r)=>{r.physicalFitCertified=true}]
 ];
 for(const [label,mutate] of tamper){
  const bundle=JSON.parse(JSON.stringify([job,parent,result,report,component]));mutate(...bundle);
  A.throws(()=>Replay.bindings(...bundle),/Observed gap withheld|Invalid|native/i,label);
 }
 const mesh=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(__dirname,'..',n))));
 const proof=Replay.verify(job,parent,result,report,component,mesh);
 A.equal(proof.starting,1167);A.equal(proof.ending,1209);A.equal(proof.target,'front');A.equal(proof.targetPixels,1468);A.equal(proof.recovered,236);A.equal(proof.chapterCount,54);
 console.log('OBSERVED_GAP_INDEPENDENT_REPLAY '+JSON.stringify({...proof,tamperCases:tamper.length}));
})().catch(e=>{console.error(e);process.exitCode=1});
