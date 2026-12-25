const assert=require('node:assert/strict'),S=require('./car-geared-swing'),C=require('./connections'),B=require('./cad-bridge'),Motion=require('./car-suspension-motion');
const a=S.generate(),p=a.placements,s=a.summary;
assert.equal(s.status,'nominal-coaxial-geared-carrier');assert.equal(p.length,35);
const v=C.validateAssembly(p);assert(v.ok);assert.equal(v.components.length,1);assert(B.audit(p).complete);
assert.equal(s.range.minDegrees,-20);assert.equal(s.range.maxDegrees,20);
assert.equal(s.range.checkedPairs,504);assert.equal(s.phase.overlapFrames,0);assert.equal(s.phase.framesTested,97);
assert.equal(s.minimumDisjointMirroredWidthStuds,30.75);assert.equal(s.wheelCentreTravelStuds,.68404);
for(const x of [a,s])assert.equal(x.physicalFitCertified,false);
for(const k of ['sourceRigidSweepCertified','independentAxialFloatCertified','springInstalled','differentialInstalled','completeVehicleInstalled'])assert.equal(s[k],false);
for(let a=-20;a<=20;a+=.5)for(let input=-180;input<=180;input+=15){
 const m=S.rotation(input,a);assert(Math.abs(m.inputRelativeDegrees+m.outputRelativeDegrees-11.25)<1e-9);assert(Math.abs(m.outputWorldDegrees-m.outputRelativeDegrees-a)<1e-9);
}
assert.deepEqual(S.rotation(0,10),{inputRelativeDegrees:-10,outputRelativeDegrees:21.25,outputWorldDegrees:31.25});
for(const width of [18,24,30])assert.equal(S.assessTarget(s,{dimensions:{widthStuds:width}}).status,'withheld-width');
assert.equal(S.assessTarget(s,{dimensions:{widthStuds:31}}).status,'width-only-not-integrated');
assert.equal(S.assessTarget(s,{}).status,'unavailable');
assert.equal(S.screen(p.filter(x=>x.id!=='carrier-pin-4--2')).status,'withheld');
assert.equal(S.screen(p.map(x=>x.id==='output-gear'?{...x,part:'3648'}:x)).status,'withheld');
const reduced=S.generate({limit:12});assert.equal(reduced.summary.range.maxDegrees,12);assert.throws(()=>S.generate({limit:31}));
const q=S.generate();assert.deepEqual(q.placements,p);assert.equal(q.summary.status,s.status);
console.log('35 mapped pieces; connected neutral; continuous rigid motion ±20°; 97 nominal tooth phase samples; width-only gating; no physical certification.');
