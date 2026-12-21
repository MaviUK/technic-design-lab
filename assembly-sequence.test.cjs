const assert=require('node:assert/strict'),A=require('./assembly-sequence'),C=require('./connections'),
 G=require('./mechanism-generator'),S=require('./two-stage-gearbox');
const cases=[
 [G,{},6],[G,{kind:'supported-axle'},4],[S,{},9],
 [G,{connectedFrameOnly:true,targetRatio:2,maxWidth:16,maxHeight:8},12],
 ...[4,2.25,6.25].map(targetRatio=>[S,{connectedFrameOnly:true,targetRatio,maxWidth:16,maxHeight:10},17])
];
for(const [engine,opts,count] of cases){
 const p=engine.generate(opts).proposals[0],raw=p.placements,before=JSON.stringify(raw),r=A.analyse(raw);
 assert.equal(r.status,'nominal-straight-line-sequence-found');assert.equal(r.steps.length,count);
 assert.equal(r.partCount,count);assert.equal(r.bom.reduce((n,b)=>n+b.quantity,0),count);
 assert.deepEqual(r.steps.map(s=>s.id).sort(),raw.map(s=>s.id).sort());
 assert.equal(r.readyForPublicLearning,false);assert.equal(r.physicalVerification,'not-tested');
 assert(r.axles.every(a=>a.retentionStatus==='unobstructed-axial-withdrawal'&&a.openDirectionLabels.length===2));
 assert(r.steps.some(s=>s.holdLooseGroups));
 for(let i=0;i<r.steps.length;i++){
   const s=r.steps[i],prefix=r.steps.slice(0,i+1).map(t=>t.placement);
   assert.equal(s.number,i+1);
   // Replay precisely the inverse path with the already assembled pieces.
   const exit=A.inspectExits(prefix,s.id).find(t=>t.directionLabel===s.fromDirectionLabel);
   assert(exit?.clear,s.id+' must have a clear inverse path');
   assert(C.validateAssembly(prefix).issues.every(x=>x.code==='DISCONNECTED'));
 }
 assert.equal(JSON.stringify(raw),before);assert.deepEqual(A.analyse(raw),r);
}
const external=S.generate({offsetOnly:true,targetRatio:4}).proposals[0];
const ext=A.analyse(external.placements,{externalFixtureRequired:true});
assert.equal(ext.status,'external-fixture-required');assert.equal(ext.steps.length,0);
// Valid stationary caps on both accessible ends create a trapped shaft
// in the completed model. The planner must insert shafts before the
// chosen closing cap (rather than claim both original paths are free).
const p=G.generate({connectedFrameOnly:true,targetRatio:2,maxWidth:16,maxHeight:8}).proposals[0];
const short=p.placements.map(p=>p.id.endsWith('-axle')?{...p,part:'4519'}:p);
const caps=[{id:'cap-front',part:'3700',position:[1.5,0,-1],axis:[0,0,1],along:[1,0,0]},
 {id:'cap-back',part:'3700',position:[1.5,0,3],axis:[0,0,1],along:[1,0,0]}];
const capped=[...short,...caps];assert(C.validateAssembly(capped).ok);
const blocked=A.analyse(capped);assert.equal(blocked.status,'nominal-straight-line-sequence-found');
for(const a of blocked.axles){
 assert.equal(a.openDirectionLabels.length,0);assert.equal(a.retentionStatus,'retention-not-demonstrated');
 assert(a.paths.find(t=>t.directionLabel==='+Z').blockers.some(b=>b.part==='cap-back'));
 assert(a.paths.find(t=>t.directionLabel==='−Z').blockers.some(b=>b.part==='cap-front'));
 const s=blocked.steps.find(s=>s.id===a.id),closure=blocked.steps.find(t=>t.id===(s.fromDirectionLabel==='+Z'?'cap-back':'cap-front'));
 assert(s.number<closure.number);
}
const oneCap=A.analyse([...short,caps[0]]);
assert(oneCap.axles.every(a=>a.openDirectionLabels.join()==='+Z'));
// Axial sweep cannot treat an off-axis bore as open access, or ignore
// a stud-clutch direction. No sequence for the collision-invalid model.
const invalid=A.analyse([...p.placements,...caps]);
assert.equal(invalid.status,'nominal-geometry-rejected');assert.equal(invalid.steps.length,0);assert(invalid.issues.length);
const brickPaths=A.inspectExits(short,'support-front-driver');
assert(brickPaths.find(t=>t.directionLabel==='−Y').blockers.some(b=>b.reason==='stud-joint-direction'));
assert.throws(()=>A.analyse([{id:'pin',part:'2780',position:[0,0,0]}]),/supports nominal/);
assert.throws(()=>A.analyse([]),/1–40/);
assert.throws(()=>A.analyse([short[0],short[0]]),/Duplicate/);
console.log('PASS assembly sequence: reversible continuous nominal sweeps, all seven original layouts, trapped-axle caps reordered, one-sided access, stud direction, invalid/fixture withholding, physical flags.');
