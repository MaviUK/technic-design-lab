const assert=require('node:assert/strict'), E=require('./engine.js');
const exact=E.gearPlans({target:3,maxStages:1,maxSpan:2,tolerance:0})[0];
assert.equal(exact.ratio,3);
assert.deepEqual(exact.fraction,[3,1]);
assert.equal(exact.span,2);
assert.equal(exact.direction,'opposite');
assert.equal(exact.stages[0].driver.id,'10928');
assert.equal(exact.stages[0].driven.id,'3648');
assert.ok(E.validate(exact).ok);
assert.deepEqual(E.gearBOM(exact).map(x=>x.quantity),[1,1]);
assert.ok(!E.validate({...exact,ratio:4}).ok);
assert.ok(!E.validate({...exact,stages:[{...exact.stages[0],distanceMm:15}]}).ok);
assert.equal(E.gearPlans({target:9,maxStages:2,maxSpan:4,tolerance:0})[0].ratio,9);
assert.equal(E.gearPlans({target:9,maxStages:2,maxSpan:4,tolerance:0})[0].direction,'same');
assert.ok(E.gearPlans({target:100,maxStages:1,maxSpan:1,tolerance:0}).every(p=>!p.withinTolerance));
assert.ok(E.gearPlans({target:0.2,maxStages:1,maxSpan:3,tolerance:0})[0].withinTolerance);
assert.throws(()=>E.gearPlans({target:0}));
assert.throws(()=>E.gearPlans({maxStages:5}));
assert.throws(()=>E.chassis({wheelbase:5500}));
const c=E.chassis({length:4400,width:1900,wheelbase:2600,track:1600,scale:8});
assert.deepEqual(c.dims,{length:69,width:30,wheelbase:41,track:25});
assert.equal(c.mm.length,552);
for(const target of [0.25,0.5,1,1.7,2,3,5,9,15,27]){
  for(const p of E.gearPlans({target,maxStages:3,maxSpan:10,tolerance:2})){
    assert.ok(E.validate(p).ok);
    assert.ok(p.span<=10);
    assert.ok(p.stages.length<=3);
    assert.equal(E.gearBOM(p).reduce((s,p)=>s+p.quantity,0),p.gearCount);
  }
}
console.log('PASS — exact ratios, mesh distances, composition, limits, invalid inputs, BOM and scaled dimensions.');
