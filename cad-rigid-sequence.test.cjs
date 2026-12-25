const assert=require('node:assert/strict'),C=require('./connections'),A=require('./scripts/cad-assembly-sequence.cjs'),R=require('./scripts/cad-rigid-sequence.cjs'),F=require('./scripts/cad-fixed-frame.cjs'),B=require('./cad-bridge'),W=require('./scripts/leocad-check.cjs');
const raw=(id,part,position,axis=[0,0,1],along=[1,0,0])=>({id,part,position,axis,along,colour_key:'unspecified'});
const fixture=require('./scripts/fixtures/rigid-access-synthetic.json');
assert.equal(fixture.length,52);assert(C.validateAssembly(fixture).ok&&B.audit(fixture).complete);
const singles=A.analyse(fixture),rigid=R.analyse(fixture);
assert.equal(singles.stats.residualParts,52);assert.equal(rigid.stats.singletonResidualParts,52);assert.equal(rigid.stats.residualParts,26);
assert.equal(rigid.status,'nominal-rigid-sequence-incomplete');assert.deepEqual(rigid.steps,[]);assert.deepEqual(rigid.chapters,[]);
assert(rigid.stats.rigidOperations>0&&rigid.subassemblyWitnesses.length>0);
for(const w of rigid.subassemblyWitnesses){
 const ids=new Set(w.placementIds),internal=w.internalSteps.flatMap(s=>s.placementIds),subset=fixture.filter(p=>ids.has(p.id));
 assert(ids.size>=2&&ids.size<=R.policy.maxClusterParts&&new Set(internal).size===ids.size&&internal.every(id=>ids.has(id)));
 assert(C.validateAssembly(subset).issues.every(i=>i.code==='PIN_NOT_SEATED'));
 assert(w.boundaryMates.length>0&&w.physicalFitCertified===false);
}
assert.deepEqual(R.verify(fixture,rigid),rigid);
const altered=structuredClone(rigid),m=altered.removals.find(m=>m.internalRemoval);m.internalRemoval.pop();
assert.throws(()=>R.verify(fixture,altered),/differs/);
const falseDirection=structuredClone(rigid);falseDirection.removals.find(m=>m.internalRemoval).insertionDirection=[0,0,0];assert.throws(()=>R.verify(fixture,falseDirection),/differs/);
const locked=[
 raw('frame-a','64179',[17.5,8.5,4],[0,1,0]),raw('frame-b','64179',[17.5,8.5,-4],[0,1,0]),
 raw('panel','5427',[19.5,8.5,0],[-1,0,0],[0,0,-1]),
 raw('pin-a','2780',[20,8.5,-4],[1,0,0],[0,1,0]),raw('pin-b','2780',[20,8.5,4],[1,0,0],[0,1,0])];
assert(C.validateAssembly(locked).ok);const trapped=R.analyse(locked);assert.equal(trapped.stats.residualParts,5);assert(!trapped.subassemblyWitnesses.length&&trapped.chapters.length===0);
assert(R.compare(locked,locked.slice(0,1)).ok);assert(!R.compare(locked.slice(0,1),locked).ok);
const beams=C.beamCoupon({}).placements,plan=R.analyse(beams);
assert.equal(plan.status,'conditional-nominal-rigid-sequence-found');assert.equal(plan.steps.length,beams.length);assert.deepEqual(R.verify(beams,plan),plan);
assert(plan.steps.some(s=>s.incompleteShaftSeats.some(m=>m.seated===1&&m.finalSeats===2)));
assert.equal(W.plan(beams,'/tmp/rigid-unit-test',{steps:plan.chapters}).exported.total,beams.length);
const wheels=[raw('rim','41896',[0,4,0]),raw('tyre','41897',[0,4,0])],wp=R.analyse(wheels);assert.equal(wp.steps.length,1);assert.deepEqual(wp.steps[0].placementIds,['rim','tyre']);assert.equal(wp.steps[0].conditional,'preassembled-rim-tyre');R.verify(wheels,wp);
const mixed=C.axleCoupon({}).placements,mixedPlan=R.analyse(mixed);assert.equal(mixedPlan.status,'conditional-nominal-rigid-sequence-found');assert.deepEqual(R.verify(mixed,mixedPlan),mixedPlan);
assert.equal(R.analyse([raw('nominal-only','3700',[0,0,0])]).status,'static-or-native-rejected');
const ref={frontEnd:'left'},parent={id:'parent',familyId:'f',placements:locked.slice(0,1),physicalFitCertified:false},trial={...parent,id:'trial',parentId:parent.id,revisionKind:'portfolio-continuity',placements:locked},
 views=['front','front-left','left','rear-left','rear','rear-right','right','front-right','overhead'],
 sum=score=>({valid:true,scoredViews:9,weightedIoUPercent:score,orthogonalMeanIoUPercent:score,views:views.map(id=>({id,weight:1,iouPercent:score,rawIoUPercent:score}))}),
 ev=(d,n)=>({id:d.id,referenceHash:F.hash(JSON.stringify(ref)),designHash:F.hash(JSON.stringify(d)),geometryBasis:'leocad-worker-verified',objHash:'fixture-'+d.id,parts:d.placements.length,actual:sum(n),nominal:sum(n),status:'external-cad-continuity-improved-revision'}),
 visual=(p,t)=>({schema:'technic-cad-continuity-choice-v1',parentId:p.id,preferredId:t.id,candidates:[ev(t,60)]}),
 select=(p,t,ch=visual(p,t))=>R.select(ref,p,ev(p,40),[t],ch);
let selected=select(parent,trial);assert.equal(selected.preferredId,parent.id);assert.equal(selected.candidates[0].eligible,false);assert.equal(selected.cardinal.preferredId,parent.id);
assert.throws(()=>select(parent,trial,{...visual(parent,trial),candidates:[{...ev(trial,60),geometryBasis:'checked-ldraw-source-not-leocad'}]}),/Mismatched independent access candidate/);
const p2={...parent,placements:beams.slice(0,1)},t2={...trial,placements:beams};assert.equal(select(p2,t2).preferredId,t2.id);
console.log('PASS hierarchical blocker closure, genuine connected internally replayed subassemblies, 52→26-piece synthetic core, no whole-core shortcut, exact membership/direction tamper rejection, incomplete instruction withholding, complete native chapters and independent visual/access gates.');
