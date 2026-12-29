'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),{performance}=require('node:perf_hooks'),Bench=require('./cad-feedback-benchmark.cjs'),Assets=require('../car-browser-native-assets'),B=require('../cad-bridge'),N=require('../car-nine-view-evaluation'),Old=require('../.prior-native-raster.cjs'),Next=require('../cad-native-raster');
(async()=>{
 const mesh=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(__dirname,'..',n)))),summary=[];
 for(const [type,frontEnd] of [['hatchback','right'],['van','left']]){
   const {study,id,target}=Bench.context(type,frontEnd),selected=study.candidates.find(x=>x.id===id),placements=selected.mountedPlacements,ground=selected.mount?.groundPlaneStuds??0;
   A(placements.length>30);A(B.audit(placements).complete);
   const prepared=Bench.syntheticPrepared(target),a=placements.slice(),last=a.at(-1),changed={...last,id:last.id+'-offset',position:[last.position[0]+.5,...last.position.slice(1)]},clipped={...last,id:last.id+'-clip',position:[100,...last.position.slice(1)]},variants=[a,a.slice(0,-1),[...a.slice(0,-1),changed],[...a,clipped],a.map(p=>({...p,id:'renamed-'+p.id})),[],[...a].reverse(),a];
   for(const budget of [{cacheEntries:0},{cacheEntries:3,cacheBytes:2048},{}]){
     const old=Old.createRasters(prepared,mesh,ground,budget),next=Next.createRasters(prepared,mesh,ground,budget);
     for(const p of variants)A.deepEqual(next.raster(p),old.raster(p),type+' exact pose/removal/clipping/equivalence');
     A(next.stats().bytes<=32*1024*1024);A(next.stats().entries<=1024);if(budget.cacheEntries!==undefined)A(next.stats().entries<=budget.cacheEntries);
     if(budget.cacheEntries===undefined){A(next.stats().bytes<old.stats().bytes,type+' no cache compression');A(next.stats().triangleProjections<=old.stats().triangleProjections);}
     if(budget.cacheEntries!==undefined&&budget.cacheEntries<3)A.equal(next.stats().entries,0);
     summary.push({type,placements:a.length,budget,old:old.stats(),next:next.stats()});
   }
   const run=(R)=>{const raster=R.createRasters(prepared,mesh,ground),expected=raster.raster(a),t=performance.now();for(let i=0;i<40;i++)A.deepEqual(raster.raster(a),expected);return performance.now()-t;};
   // Alternate order to reduce systematic warmup bias. Report actual timings
   // but do not pretend a shared runner can certify end-user performance.
   const samples=[[run(Old),run(Next)],[run(Next),run(Old)].reverse()];summary.push({type,pairedWarmMilliseconds:samples});
 }
 console.log('EXACT_NATIVE_RASTER_CACHE '+JSON.stringify({summary,physicalFitCertified:false}));
})().catch(e=>{console.error(e);process.exitCode=1;});