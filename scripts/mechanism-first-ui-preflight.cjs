'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),A=require('node:assert/strict'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),job=JSON.parse(fs.readFileSync(process.argv[2])),result=JSON.parse(fs.readFileSync(process.argv[3]));
const ctx=vm.createContext({console,crypto:crypto.webcrypto,TextEncoder,TextDecoder,btoa,atob,Response,DecompressionStream,setTimeout,clearTimeout,self:null,fetch:async f=>{A(/^cad-native-bundles\/[a-zA-Z0-9_.-]+\.json(?:\.gz)?$/.test(f));return new Response(fs.readFileSync(path.resolve(root,f)));}});
ctx.self=ctx;ctx.importScripts=(...names)=>{for(const f of names){A(/^[a-zA-Z0-9_.-]+\.js$/.test(f));vm.runInContext(fs.readFileSync(path.join(root,f),'utf8'),ctx,{filename:f});}};
ctx.postMessage=()=>{};ctx.importScripts('car-mechanism-first-body-worker.js','car-mechanism-first-ui-evidence.js');
ctx.jobString=JSON.stringify(job);ctx.resultString=JSON.stringify(result);
(async()=>{let r=await vm.runInContext(`(async()=>{const job=JSON.parse(jobString),r=JSON.parse(resultString),mesh=await TechnicBrowserNativeAssets.load(),prep=TechnicNineViewEvaluation.prepare(job.target,job.source);
r.instructionEvidence=TechnicDirectInstructionEvidence.build(r.candidate,r.access,prep,mesh);
r.originalSourceViews=TechnicFixedViewVisuals.packViews(prep.frames,TechnicCADNativeRaster.createRasters(prep,mesh,job.incumbent.mount.groundPlaneStuds).raster(job.incumbent.placements));const source=TechnicExactSourceEvaluator.create(prep,mesh,job.base.mount.groundPlaneStuds),depth=TechnicHullSurfaceDepth.ranker(prep,mesh,job.base.mount.groundPlaneStuds),seedDepth=depth.compare(job.base,r.steering.candidate);r.chassisGate={schema:'technic-mechanism-first-chassis-gate-v1',baseHash:TechnicAccessSHA256.hash(JSON.stringify(job.base.placements)),source:source.compare(job.base,r.candidate),depth:depth.compare(job.base,r.candidate),seedDepth,intermediateDepthCompensated:!seedDepth.eligible,physicalFitCertified:false};
if(!TechnicMechanismFirstUIEvidence.canAttempt(job)||!TechnicMechanismFirstUIEvidence.verify(job,r))throw Error('Exact prior browser result rejected');
return r;})()`,ctx);
const M=require('../car-mechanism-first-ui-evidence');A(M.verify(job,r)); console.log('EXACT_BROWSER_RESULT_ATTACHED_AND_VERIFIED',r.placementHash,r.parts,r.chapters);
for(const tamper of [x=>x.sourceHash='0'.repeat(64),x=>x.physicalFitCertified=true,x=>x.candidate.placements[0].position[0]+=1,x=>x.source.views[0].after+=1,x=>x.chassisGate.depth.views[0].gain=-1,x=>x.chassisGate.source.views[0].after+=1,x=>x.access.chaptersLdr+='\n0 STEP\n',x=>x.originalSourceViews[0].bits=x.originalSourceViews[1].bits]){const x=JSON.parse(JSON.stringify(r));tamper(x);A.throws(()=>M.verify(job,x));}
const incomplete=JSON.parse(JSON.stringify(job));delete incomplete.source.top;A.equal(M.canAttempt(incomplete),false);console.log('TAMPERED_IDENTITY_SCOPE_SOURCE_AND_SEQUENCE_WITHHELD');
if(process.argv[4])fs.writeFileSync(process.argv[4],JSON.stringify(r));
})().catch(e=>{console.error(e);process.exitCode=1;});
