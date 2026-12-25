const assert=require('node:assert/strict'),F=require('./scripts/cad-fixed-frame.cjs'),X=require('./scripts/cad-feature-feedback.cjs'),Body=require('./car-coordinated-body'),fixture=require('./car-mechanical-fixture.cjs'),Bench=require('./scripts/cad-feedback-benchmark.cjs');
for(const frontEnd of ['left','right']){
 const {pack,plan}=fixture({type:'hatchback',frontEnd}),target=pack.target,prepared=F.unpack(F.pack(Bench.syntheticPrepared(target))),features=X.prepare(prepared,plan),
  complete=prepared.registered.map(r=>({mask:new Uint8Array(r.mask),clipped:false})),blank=complete.map(r=>({mask:new Uint8Array(r.mask.length),clipped:false})),perfect={sourceMasks:complete,nominalMasks:complete},empty={sourceMasks:blank,nominalMasks:blank};
 const search=features.compensation(target,perfect,empty);
 assert.equal(search.report.targets.length,2);assert.equal(search.report.physicalFitCertified,false);
 assert.deepEqual(search.report,features.compensation(target,perfect,empty).report);
 assert.deepEqual(features.compensation(target,perfect,perfect).report.targets,[]);
 assert.throws(()=>search.measure('not-a-real-region',empty),/Unknown/);
 for(const t of search.report.targets){
  assert.equal(t.loss,100);assert(t.stations.length>0&&t.stations.length<=5);
  assert(t.stations.every(s=>s.position[2]>0&&s.position[1]>=.5&&s.views.every(v=>['left','right','overhead'].includes(v))));
  assert.deepEqual(search.measure(t.id,perfect),{source:100,nominal:100});assert.deepEqual(search.measure(t.id,empty),{source:0,nominal:0});
 }
 const lost=complete.map((r,i)=>({mask:prepared.frames[i].pose.id==='overhead'?new Uint8Array(r.mask.length):new Uint8Array(r.mask),clipped:false})),
  lossPlan=features.compensation(target,perfect,{sourceMasks:lost,nominalMasks:lost});
 assert(lossPlan.report.targets.some(t=>t.id==='overhead'||t.id.includes('plan-taper')));
 assert(lossPlan.report.targets.every(t=>t.stations.every(s=>s.views.every(v=>v==='overhead'))));
 const clip=lost.map((r,i)=>({...r,clipped:prepared.frames[i].pose.id==='overhead'}));
 assert.equal(features.compensation(target,perfect,{sourceMasks:clip,nominalMasks:clip}).report.targets.length,0);
 assert.throws(()=>features.compensation({...target,frontEnd:frontEnd==='left'?'right':'left'},perfect,empty),/target changed/);
}
const d={id:'trial',seedId:'seed',compensation:{id:'bonnet-outline',repairHash:'hash'}},measurement={id:'trial',seedId:'seed',basis:'verified-leocad-fixed-feature-and-nominal',targetId:'bonnet-outline',repairHash:'hash',before:{source:10,nominal:15},after:{source:15,nominal:20}};
const passed={parentId:'incumbent',candidates:[{id:'trial',status:'external-cad-feature-improved-revision',featureGain:1,actual:{weightedIoUPercent:70},parts:120}]};
assert.equal(X.selectCompensation(passed,[d],[measurement]).preferredId,'trial');
assert.equal(X.selectCompensation(passed,[d],[{...measurement,after:{source:30,nominal:15.24}}]).preferredId,'incumbent');
assert.equal(X.selectCompensation(passed,[d],[{...measurement,after:{source:null,nominal:20}}]).preferredId,'incumbent');
assert.equal(X.selectCompensation({...passed,candidates:[{...passed.candidates[0],status:'withheld',reason:'protected-view loss'}]},[d],[measurement]).preferredId,'incumbent');
assert.throws(()=>X.selectCompensation(passed,[d],[{...measurement,repairHash:'changed'}]),/Mismatched/);
assert.throws(()=>X.selectCompensation(passed,[d],[{...measurement,basis:'checked-ldraw-source-not-leocad'}]),/Mismatched/);
assert.equal(X.selectCompensation(passed,[d],[{...measurement,after:{source:110,nominal:20}}]).preferredId,'incumbent');
const q=Body.featureCompensationQuality({valid:true,worst:0,total:0},{source:10,nominal:30},{source:12,nominal:29});
assert.equal(q.nominalGain,-1);assert.equal(q.localWorst,1.25);assert.equal(q.worst,1.25);
console.log('PASS fixed feature/overhead compensation regions, mirrored hull stations, no residual and clipped withholding, deterministic plans, independent dual target gate and existing acceptance preservation.');
