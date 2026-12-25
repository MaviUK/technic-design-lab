const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),N=require('./car-nine-view-evaluation'),F=require('./scripts/cad-fixed-frame.cjs'),B=require('./scripts/cad-feedback-benchmark.cjs'),fixture=require('./scripts/cad-portfolio-fixture.cjs'),X=require('./cad-feature-feedback'),Cont=require('./cad-continuity');
(async()=>{
 const root=vm.createContext({console,crypto:require('node:crypto').webcrypto,TextEncoder,Uint8Array,Int16Array});Object.assign(root,{TechnicNineViewEvaluation:N,TechnicCADFeatures:X});vm.runInContext(fs.readFileSync('cad-continuity.js','utf8'),root);
 for(const type of ['estate','pickup']){
   const {target,plan}=fixture(type),prepared=F.unpack(F.pack(B.syntheticPrepared(target))),sync=Cont.prepare(prepared,plan),browser=await root.TechnicCADContinuity.prepareAsync(prepared,plan);
   assert.equal(browser.specHash,sync.specHash);assert.equal(JSON.stringify(browser.manifest),JSON.stringify(sync.manifest));
   const original=prepared.registered.map(r=>({mask:new Uint8Array(r?.mask??N.WIDTH*N.HEIGHT),clipped:false})),empty=original.map(r=>({mask:new Uint8Array(r.mask.length),clipped:false})),before={sourceMasks:empty,nominalMasks:empty},after={sourceMasks:original,nominalMasks:original};
   const a=sync.demand(target,before),b=await browser.demandAsync(target,before);
   assert(a.report.targets.length>0&&a.report.targets.every(t=>t.stations.some(s=>s.half===0)&&t.stations.some(s=>s.half===1)));assert.equal(JSON.stringify(a.report),JSON.stringify(b.report));assert.equal(JSON.stringify(a.baseline),JSON.stringify(b.baseline));
   const id=a.report.targets[0].id,joined=b.check(browser.assess(after),id);assert(joined.ok);assert.deepEqual(JSON.parse(JSON.stringify(joined)),a.check(sync.assess(after),id));
   assert(!b.check(browser.assess({sourceMasks:original,nominalMasks:empty}),id).ok);
   const tampered={...target,frontEnd:target.frontEnd==='left'?'right':'left'};await assert.rejects(browser.demandAsync(tampered,before),/Invalid continuity hull/);
   console.log('PASS browser WebCrypto longitudinal demand and fixed opposite-half recovery parity for '+type+' ('+target.frontEnd+' front).');
 }
})().catch(e=>{console.error(e);process.exitCode=1});
