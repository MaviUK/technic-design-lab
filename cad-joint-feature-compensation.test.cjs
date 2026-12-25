const assert=require('node:assert/strict'),Body=require('./car-coordinated-body'),X=require('./scripts/cad-feature-feedback.cjs');
const piece=id=>({id}),mod=(id,host)=>({id,added:[piece(id+'-piece')],expected:[{host}]}),base=[piece('chassis')],a=mod('a','chassis'),b=mod('b','chassis'),c=mod('c','a-piece'),d=mod('d','chassis'),seed=[a,b,c,d],report={repairHash:'frozen',targets:[{id:'bonnet-outline'},{id:'roof-outline'}]};
function patch(id,target,removed,host){
 const retained=seed.filter(m=>!removed.includes(m.id)),fresh=mod(id+'-fresh',host);
 return {id,modules:[...retained,fresh],compensation:{id:target,repairHash:'frozen',removed,retained:retained.map(m=>m.id),replacements:[{id:fresh.id,origin:'generated'}]}};
}
const p=patch('p','bonnet-outline',['a','c'],'chassis'),q=patch('q','roof-outline',['b'],'d-piece'),joined=Body.composeFeaturePatches(base,seed,[p,q],report);
assert(joined.ok);assert.deepEqual(joined.modules.map(m=>m.id),['d','p-fresh','q-fresh']);
assert.deepEqual(Body.composeFeaturePatches(base,seed,[q,p],report),joined);
assert.match(Body.composeFeaturePatches(base,seed,[p,patch('x','roof-outline',['a','c'],'chassis')],report).reason,/Overlapping/);
assert.match(Body.composeFeaturePatches(base,seed,[p,patch('x','roof-outline',['b'],'a-piece')],report).reason,/Cross-feature/);
assert.match(Body.composeFeaturePatches(base,seed,[p,patch('x','bonnet-outline',['b'],'chassis')],report).reason,/distinct/);
assert.match(Body.composeFeaturePatches(base,seed,[p,patch('p','roof-outline',['b'],'chassis')],report).reason,/Duplicate/);
assert.match(Body.featurePatch(base,seed,patch('x','bonnet-outline',['a'],'chassis'),report).reason,/closure/);
const altered=structuredClone(q);altered.modules[0].added[0].id='tampered';assert.match(Body.featurePatch(base,seed,altered,report).reason,/changed retained/);
assert.match(Body.featurePatch(base,seed,{...q,compensation:{...q.compensation,repairHash:'different'}},report).reason,/identity/);
const before={source:10,nominal:20},windows=[{id:'bonnet-outline',before,after:{source:15,nominal:25}},{id:'roof-outline',before,after:{source:90,nominal:19}}];
const quality=Body.jointFeatureQuality({valid:true,worst:0,total:0},windows);
assert.equal(quality.quality.worst,1.25);assert.equal(quality.windows[1].nominalGain,-1);
const candidate={id:'r12',seedId:'seed',joint:{repairHash:'frozen',targetIds:report.targets.map(t=>t.id)}},choice={parentId:'parent',candidates:[{id:'r12',status:'external-cad-feature-improved-revision',featureGain:1,actual:{weightedIoUPercent:70},parts:124}]},measurement={id:'r12',seedId:'seed',repairHash:'frozen',basis:'verified-leocad-joint-fixed-feature-and-nominal',windows};
assert.equal(X.selectJointCompensation(choice,[candidate],[measurement]).preferredId,'parent');
const good=structuredClone(measurement);good.windows[1].after.nominal=25;
assert.equal(X.selectJointCompensation(choice,[candidate],[good]).preferredId,'r12');
assert.equal(X.selectJointCompensation({...choice,candidates:[{...choice.candidates[0],status:'withheld',reason:'Roof regression'}]},[candidate],[good]).preferredId,'parent');
assert.throws(()=>X.selectJointCompensation(choice,[candidate],[{...good,basis:'checked-ldraw-source-not-leocad'}]),/Mismatched/);
assert.throws(()=>X.selectJointCompensation(choice,[candidate],[{...good,windows:good.windows.slice(1)}]),/Mismatched/);
assert.throws(()=>X.selectJointCompensation(choice,[candidate],[{...good,repairHash:'other'}]),/Mismatched/);
console.log('PASS joint feature patch identity, exact seed retention, disjoint complete cuts, cross-host and duplicate rejection, per-target dual evidence and existing gate preservation.');
