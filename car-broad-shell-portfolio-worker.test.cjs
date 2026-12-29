'use strict';
// Test dispatch, cloning and route-specific failure handling; no fabricated
// geometric acceptance. The actual routes run in separate CAD study gates.
const A=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
(async()=>{
 const messages=[],imports=[],jobs=[],meshes={source:'test'},original={parent:{placements:[{id:'original'}]},target:{a:3},source:{b:4}};
 let loads=0;
 const ctx={structuredClone,importScripts:(...f)=>imports.push(...f),self:{postMessage:m=>messages.push(m),TechnicBrowserNativeAssets:{load:async()=>{loads++;return meshes;}},TechnicSelectedBroadShell:{run:async(job,assets,progress)=>{A.equal(assets,meshes);A.deepEqual(job.parent.placements,[{id:'original'}]);jobs.push(job.strategy);job.parent.placements[0].id='changed';progress('testing');if(job.strategy==='direct')throw Error('test direct failure');return {candidate:null};}}}};
 vm.runInNewContext(fs.readFileSync(require.resolve('./car-broad-shell-portfolio-worker.js'),'utf8'),ctx);await ctx.self.onmessage({data:original});
 A.deepEqual(imports,['car-broad-shell-worker.js']);A.equal(loads,1);A.deepEqual(jobs,['portfolio','two-rail','direct']);A.equal(original.parent.placements[0].id,'original');A.equal(messages.at(-1).type,'result');A.equal(messages.at(-1).results.length,3);A.equal(messages.at(-1).results[2].error,'test direct failure');A.equal(messages.at(-1).results[0].result.candidate,null);A(messages.some(m=>m.type==='progress'&&m.message.includes('Route 3 of 3')));
 console.log('PASS broad worker route isolation, shared pinned assets, partial errors and source preservation');
})().catch(e=>{console.error(e);process.exitCode=1});
