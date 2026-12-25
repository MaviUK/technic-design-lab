const assert=require('node:assert/strict'),Body=require('./car-coordinated-body'),LD=require('./scripts/cad-local-demand.cjs');
const piece=id=>({id}),mod=(id,host)=>({id,added:[piece(id+'-piece')],expected:[{host}]});
const base=[piece('base')],a=mod('a','base'),b=mod('b','base'),c=mod('c','a-piece'),d=mod('d','base'),seed=[a,b,c,d];
function patch(id,region,removed,supportHost){
 const retained=seed.filter(m=>!removed.includes(m.id)),support=mod(id+'-support',supportHost),skin=mod(id+'-skin',support.added[0].id);
 return {id,modules:[...retained,support,skin],repair:{region,stations:['s'+region],removed,retained:retained.map(m=>m.id),newSupport:[support.id],newSkin:[skin.id]}};
}
const p=patch('p',0,['a','c'],'base'),q=patch('q',2,['b'],'d-piece'),r=patch('r',1,[],'d-piece');
const combined=Body.composeLocalPatches(base,seed,[p,q]);
assert(combined.ok);assert.deepEqual(combined.modules.map(m=>m.id),['d','p-support','p-skin','q-support','q-skin']);
assert.deepEqual(Body.composeLocalPatches(base,seed,[q,p]),combined);assert(Body.composeLocalPatches(base,seed,[p,q,r]).ok);
assert.match(Body.composeLocalPatches(base,seed,[p,patch('x',2,['a','c'],'base')]).reason,/Overlapping/);
assert.match(Body.composeLocalPatches(base,seed,[patch('x',0,['a'],'base'),q]).reason,/closure/);
assert.match(Body.composeLocalPatches(base,seed,[p,patch('x',1,['b'],'a-piece')]).reason,/dependency conflict/);
assert.match(Body.composeLocalPatches(base,seed,[p,patch('x',0,['b'],'base')]).reason,/region/);
const altered=structuredClone(q);altered.modules[0].added[0].id='tampered';
assert.match(Body.composeLocalPatches(base,seed,[p,altered]).reason,/changed retained/);
const duplicated=patch('p',1,['b'],'base');
assert.match(Body.composeLocalPatches(base,seed,[p,duplicated]).reason,/Duplicate module/);
const foreign=patch('x',1,['b'],'base');foreign.repair.newSupport=['a'];
assert.match(Body.composeLocalPatches(base,seed,[p,foreign]).reason,/membership/);
const design={id:'r9',coordinatedRepairs:[p,q].map(x=>({patchId:x.id,...x.repair}))},candidate={id:design.id,status:'external-cad-feature-improved-revision',featureGain:2,actual:{weightedIoUPercent:65},parts:40},choice={candidates:[candidate],parentId:'parent'},windows=design.coordinatedRepairs.map(r=>({patchId:r.patchId,region:r.region,stations:r.stations,sourceGain:2,nominalGain:2})),row={id:design.id,windows};
assert.equal(LD.selectCoordinated(choice,[design],[row]).preferredId,design.id);
for(const bad of [-1,0,.049,null,NaN]){
 const m=structuredClone(row);m.windows[1].nominalGain=bad;m.windows[0].sourceGain=50;
 assert.equal(LD.selectCoordinated(choice,[design],[m]).preferredId,'parent');
}
assert.equal(LD.selectCoordinated({...choice,candidates:[{...candidate,status:'withheld',reason:'Roof loss'}]},[design],[row]).candidates[0].reason,'Roof loss');
assert.throws(()=>LD.selectCoordinated(choice,[design],[{...row,windows:windows.slice(1)}]),/Missing coordinated/);
assert.throws(()=>LD.selectCoordinated(choice,[design],[{...row,windows:[windows[0],{...windows[1],stations:['wrong']}]}]),/changed/);
assert.equal(Body.coordinatedRepairPolicy.maxDesigns,3);
console.log('PASS v1.16 disjoint two/three-region composition, deterministic immutable retained modules, closure and dependency conflicts, duplicate rejection, per-window dual local gate, existing gate preservation and evidence identity.');
