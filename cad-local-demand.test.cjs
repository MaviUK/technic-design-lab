const assert=require('node:assert/strict'),F=require('./scripts/cad-fixed-frame.cjs'),N=require('./car-nine-view-evaluation'),LD=require('./scripts/cad-local-demand.cjs'),Body=require('./car-coordinated-body'),fixture=require('./car-mechanical-fixture.cjs'),Bench=require('./scripts/cad-feedback-benchmark.cjs');
for(const frontEnd of ['left','right']){
 const {pack}=fixture({type:'hatchback',frontEnd}),target=pack.target,prepared=F.unpack(F.pack(Bench.syntheticPrepared(target))),complete=prepared.registered.map(r=>({mask:new Uint8Array(r.mask),clipped:false})),blank=complete.map(r=>({mask:new Uint8Array(r.mask.length),clipped:false})),before={sourceMasks:complete,nominalMasks:complete},seed={sourceMasks:blank,nominalMasks:blank},d=LD.demand(prepared,target,before,seed);
 assert(d.report.stations.length>0&&d.report.stations.length<=15);
 assert(d.report.views.every(v=>v.status==='withheld'||v.lostPixels===v.missingPixels));
 assert.deepEqual(d.report,LD.demand(prepared,target,before,seed).report);
 for(const s of d.report.stations){
   assert(s.position[2]>0&&s.position[1]>=.5);assert(s.views.length&&s.lostViews.length===s.views.length);
   const x=frontEnd==='left'?s.position[0]:target.dimensions.lengthStuds-s.position[0];
   if(s.views.includes('front'))assert(x<=target.dimensions.lengthStuds*.25);
   if(s.views.includes('rear'))assert(x>=target.dimensions.lengthStuds*.75);
   const g=target.grid,[a,b,c]=s.position.map((v,i)=>Math.floor(v*2)-g.lo[i]);assert(g.cells[(a*g.n[1]+b)*g.n[2]+c]);
 }
 const ids=d.report.stations.map(s=>s.id),measure=d.window(ids);
 assert.deepEqual(measure(before),{source:100,nominal:100});assert.deepEqual(measure(seed),{source:0,nominal:0});
 assert.deepEqual(LD.demand(prepared,target,before,before).report.stations,[]);
 assert.throws(()=>d.window(['invented']),/Unknown/);assert.throws(()=>d.window([ids[0],ids[0]]),/Unknown/);
 const clipped=structuredClone(seed);clipped.sourceMasks[8].clipped=true;
 const withheld=LD.demand(prepared,target,before,clipped);assert.equal(withheld.report.views[8].status,'withheld');assert(withheld.report.stations.every(s=>!s.views.includes('overhead')));
 const obstructed=Body.supportStations(d.report,{wheelReservations:[],zones:[{status:'reserved',box:{min:[-100,-100,-100],max:[100,100,100]}}]});assert(obstructed.every(s=>s.blocked==='reserved-bay'));
 // A station close to an end is a hypothesis of missing occupancy only,
 // not evidence that all 3-D material at that point should be installed.
 assert.equal(d.report.physicalFitCertified,false);
}
const graph=[{id:'a',dependsOn:[]},{id:'b',dependsOn:['a']},{id:'c',dependsOn:[]},{id:'d',dependsOn:['b','c']},{id:'e',dependsOn:['d']}];
assert.deepEqual(Body.descendantClosure(graph,'a'),['a','b','d','e']);assert.deepEqual(Body.descendantClosure(graph,'c'),['c','d','e']);assert.deepEqual(Body.descendantClosure(graph,'e'),['e']);assert.throws(()=>Body.descendantClosure(graph,'x'),/Unknown/);
console.log('PASS deterministic fixed-view missing/lost residual station hypotheses, reverse end depth constraints, withheld clipping, symmetric ROI union, reserved bays and exact descendant closures.');
const choice={parentId:'parent',preferredId:'a',improved:true,candidates:[{id:'a',status:'external-cad-feature-improved-revision',featureGain:7,actual:{weightedIoUPercent:60},parts:100,reason:null},{id:'b',status:'external-cad-feature-improved-revision',featureGain:6,actual:{weightedIoUPercent:61},parts:100,reason:null},{id:'c',status:'withheld',featureGain:9,actual:{weightedIoUPercent:70},parts:99,reason:'Hull regression'}]};
const selected=LD.selectLocal(choice,[{id:'a',sourceGain:1,nominalGain:0},{id:'b',sourceGain:1,nominalGain:.1},{id:'c',sourceGain:10,nominalGain:10}]);
assert.equal(selected.preferredId,'b');assert.equal(selected.candidates[0].status,'withheld');assert.equal(selected.candidates[2].reason,'Hull regression');
assert(!LD.selectLocal(choice,choice.candidates.map(c=>({id:c.id,sourceGain:null,nominalGain:2}))).improved);
assert.throws(()=>LD.selectLocal(choice,[]),/Invalid/);
