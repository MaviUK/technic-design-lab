/* Actual isolated browser worker route, pinned original registered neutral
 * rear/front fixtures, local checked source bundles and exact returned identities. */
'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),vm=require('node:vm'),F=require('./cad-rear-architecture-fixture.cjs'),Profiles=require('../car-registered-front-steering-source-observations'),Local=require('../car-registered-front-local-source'),Assets=require('../car-registered-source-assets'),Evidence=require('../car-registered-continuous-steering-evidence');
const root=P.resolve(__dirname,'..'),fetchNames=[],fetcher=async name=>{
 A.match(name,/^cad-native-bundles\/(?:manifest\.json|source-[0-9]{2}\.json\.gz|differential-manifest\.json|differential-source\.json\.gz)$/);
 fetchNames.push(name);return new Response(fs.readFileSync(P.join(root,name)));
};
function worker(){
 const messages=[],ctx=vm.createContext({console,crypto:require('node:crypto').webcrypto,Response,DecompressionStream,TextDecoder,TextEncoder,URL,btoa,atob,structuredClone,setTimeout,clearTimeout,fetch:fetcher});
 ctx.self=ctx;ctx.postMessage=value=>{messages.push(JSON.parse(JSON.stringify(value)));if(value.type==='progress')console.log(value.message);};ctx.importScripts=(...files)=>{for(const name of files){A.match(name,/^[a-z0-9.-]+\.js$/);vm.runInContext(fs.readFileSync(P.join(root,name),'utf8'),ctx,{filename:name});}};
 vm.runInContext(fs.readFileSync(P.join(root,'car-registered-body-local-source-worker.js'),'utf8'),ctx,{filename:'car-registered-body-local-source-worker.js'});
 return async job=>{messages.length=0;ctx.rawJob=JSON.stringify(job,(_k,v)=>ArrayBuffer.isView(v)?{__testTypedArray:v.constructor.name,values:Array.from(v)}:v);const data=vm.runInContext(`JSON.parse(rawJob,(_k,v)=>v&&['Uint8Array','Uint8ClampedArray','Int32Array','Float32Array','Float64Array'].includes(v.__testTypedArray)?new globalThis[v.__testTypedArray](v.values):v)`,ctx);delete ctx.rawJob;await ctx.onmessage({data});return messages.slice();};
}
(async()=>{
 const group=process.argv[2]||'pinned-a',e=group==='estate-a'?{kind:'estate',rowId:'rigid/direct-frame-4-3708-3708|positive-x-rearward|front-engine|front-engine-spine',shift:[-.5,.6,0]}:Profiles.cases[0],expected=group==='estate-a'?{records:135,mates:152,strict:2931,shared:2,angles:[-12.875,12.875]}:{records:102,mates:108,strict:2104,shared:4,angles:[-9.25,9.25]},{target,plan,pack}=F(e.kind),meshes=await Assets.load(fetcher),c=Local.context(target,plan,pack,e.rowId,e.shift,meshes,console.log),a=c.f.alternatives[0],frozen={...Local.evaluate(c,a,meshes,console.log),index:0};
 A(Evidence.ready(frozen));const job=Evidence.makeJob({target,plan,rowId:e.rowId,shift:e.shift},frozen),run=worker();
 const output=await run(job),result=output.at(-1);A.equal(result.type,'result',JSON.stringify(result));const q=result.result;A(Evidence.valid(q,job));A.equal(q.sourceRecordCount,expected.records);A.equal(q.nominalMateCount,expected.mates);A.equal(q.strictSourceSurfacePairs,expected.strict);A.equal(q.exactSharedInvariantPlanePairs,expected.shared);A.equal(q.remainingUnclassifiedPairs,0);A.equal(q.sampledCoplanarFacePatchPairs,expected.shared);A.deepEqual(q.angles,expected.angles);A(!q.physicalFitCertified&&!q.sourceContinuousMotionAccepted&&!q.vehicleInstalled);
 // Malformed request is rejected before loading even fixed public catalogue.
 const fetchCount=fetchNames.length,bad=await run({...job,expected:{...job.expected,sourceRecords:job.expected.sourceRecords+1}});A.equal(bad.at(-1).type,'error');A.equal(fetchNames.length,fetchCount);
 // Valid structure with tampered retained source record is withheld after
 // independent candidate reconstruction; no result can be accepted.
 const parent=JSON.parse(job.expected.parentRecordKey);parent[0][3][0]+=.001;const forged={...job,expected:{...job.expected,parentRecordKey:JSON.stringify(parent)}};A(Evidence.validateJob(forged));const wrong=await run(forged);A.equal(wrong.at(-1).type,'error');A.match(wrong.at(-1).message,/identity changed/);
 console.log('ACTUAL_REGISTERED_CONTINUOUS_WORKER '+JSON.stringify({group,records:q.sourceRecordCount,strict:q.strictSourceSurfacePairs,shared:q.exactSharedInvariantPlanePairs,unclassified:q.remainingUnclassifiedPairs,fixedCatalogueOnly:true,malformedWithheld:true,staleWithheld:true,physicalFitCertified:false}));
})().catch(e=>{console.error(e);process.exitCode=1;});
