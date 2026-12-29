'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),{performance}=require('node:perf_hooks'),Assets=require('../car-browser-native-assets'),B=require('../cad-bridge'),N=require('../car-nine-view-evaluation'),Old=require('../.prior-native-raster.cjs'),Next=require('../cad-native-raster'),H=require('../car-access-sha256');
(async()=>{
 const dir=process.argv[2],read=n=>JSON.parse(fs.readFileSync(P.join(dir,n+'.json'))),origin=read('original-model'),job=read('job'),middle=read('model'),approved=read('worker-result'),known=read('independent-known-camera-review'),full=approved.candidate;
 A.equal(origin.profile,'van');A.equal(origin.result.placements.length,499);A.equal(full.placements.length,777);A.equal(known.knownCameraGatePassed,true);A.equal(approved.access.placementHash,H.hash(JSON.stringify(full.placements)));A.deepEqual(approved.access.placements,full.placements);
 const meshes=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(__dirname,'..',n)))),prep=N.prepare(job.target,job.source),ground=full.mount.groundPlaneStuds??0;
 const old=Old.createRasters(prep,meshes,ground),next=Next.createRasters(prep,meshes,ground),a=full.placements,variants=[origin.result.placements,middle.result.placements,a,a.slice(0,-1),[...a].reverse(),a],rows=[];
 for(const raw of variants){A(B.audit(raw).complete);const start=performance.now(),before=old.raster(raw),t=performance.now(),after=next.raster(raw),end=performance.now();A.deepEqual(after,before,'Full original model fixed source mask or clipping changed');rows.push({parts:raw.length,oldMS:t-start,newMS:end-t,oldBytes:old.stats().bytes,newBytes:next.stats().bytes});}
 A(next.stats().bytes<old.stats().bytes);A(next.stats().triangleProjections<=old.stats().triangleProjections);
 const sample=R=>{let start=performance.now();for(let i=0;i<8;i++)R.raster(a);return performance.now()-start;};const first=[sample(old),sample(next)],second=[sample(next),sample(old)].reverse();
 console.log('EXACT_LARGE_NATIVE_CACHE '+JSON.stringify({rows,defaultBefore:old.stats(),defaultAfter:next.stats(),pairedWarmMilliseconds:[first,second],exactAllMasks:true,physicalFitCertified:false}));
})().catch(e=>{console.error(e);process.exitCode=1;});
