const assert=require('node:assert/strict'),C=require('./connections'),B=require('./cad-bridge'),F=require('./scripts/cad-fixed-frame.cjs'),S=require('./scripts/cad-assembly-sequence.cjs'),W=require('./scripts/leocad-check.cjs');
const raw=(id,part,position,axis=[0,0,1],along=[1,0,0])=>({id,part,position,axis,along,colour_key:'unspecified'});
const beams=C.beamCoupon({}).placements,report=S.analyse(beams);
assert.equal(report.status,'conditional-nominal-cardinal-sequence-found');
assert.equal(report.steps.length,beams.length);assert.deepEqual(S.verify(beams,report),report);
assert(report.steps.some(s=>s.incompleteShaftSeats.some(m=>m.seated===1&&m.finalSeats===2)));
assert(!report.steps.at(-1).groupId.startsWith('pin'),'A two-seated friction pin cannot pass its central stop through a bore.');
assert.equal(report.physicalFitCertified,false);
const altered=structuredClone(report);altered.steps[1].insertionDirection=[0,1,0];assert.throws(()=>S.verify(beams,altered),/differs/);
assert.throws(()=>S.verify(beams.slice(1),report),/differs/);
assert.equal(S.analyse(beams.slice(0,3).map(p=>p.id==='pin-a'?{...p,position:[0,1,.5]}:p)).status,'static-or-native-rejected');
const mixed=C.axleCoupon({}).placements,mixedPlan=S.analyse(mixed);
assert(mixed.some(p=>p.part==='60483')&&B.audit(mixed).complete);
assert.equal(mixedPlan.status,'conditional-nominal-cardinal-sequence-found');assert.deepEqual(S.verify(mixed,mixedPlan),mixedPlan);
const unmapped=[raw('unmapped-brick','3700',[0,0,0])];
assert(C.validateAssembly(unmapped).ok&&!B.audit(unmapped).complete);
assert.equal(S.analyse(unmapped).status,'static-or-native-rejected','Nominal-only unmapped part stays withheld.');
const axles=[raw('bearing','32316',[0,0,0]),raw('retainer','3713',[0,0,1]),raw('axle','3705',[0,0,.5])];
assert(C.validateAssembly(axles).ok);const axlePlan=S.analyse(axles);assert.equal(axlePlan.status,'conditional-nominal-cardinal-sequence-found');assert.deepEqual(S.verify(axles,axlePlan),axlePlan);
const wheels=[raw('rim','41896',[0,4,0]),raw('tyre','41897',[0,4,0])],wheelPlan=S.analyse(wheels);
assert(C.validateAssembly(wheels).ok);assert.equal(wheelPlan.steps.length,1);assert.deepEqual(wheelPlan.steps[0].placementIds,['rim','tyre']);
assert.equal(wheelPlan.conditionalSubassemblies[0].condition,'preassembled-rim-tyre');assert.equal(wheelPlan.physicalFitCertified,false);S.verify(wheels,wheelPlan);
assert.equal(S.analyse(wheels.slice(1)).status,'static-or-native-rejected');
assert.deepEqual(S.analyse(wheels.slice().reverse()).steps[0].placementIds,['rim','tyre']);
// Original five-piece synthetic body access failure: frames and a crosswise
// panel are static-valid, but conservative cardinal paths lock all five.
const locked=[
 raw('frame-a','64179',[17.5,8.5,4],[0,1,0]),raw('frame-b','64179',[17.5,8.5,-4],[0,1,0]),
 raw('panel','5427',[19.5,8.5,0],[-1,0,0],[0,0,-1]),
 raw('pin-a','2780',[20,8.5,-4],[1,0,0],[0,1,0]),raw('pin-b','2780',[20,8.5,4],[1,0,0],[0,1,0])
];
assert(C.validateAssembly(locked).ok);const stuck=S.analyse(locked);assert.equal(stuck.status,'nominal-cardinal-sequence-blocked');assert.equal(stuck.stats.residualParts,5);assert.deepEqual(stuck.steps,[]);assert.deepEqual(stuck.chapters,[]);
assert(stuck.blockedCore.every(g=>g.paths.every(p=>p.blockers.length>0)));
assert(stuck.blockedCore.flatMap(g=>g.paths.flatMap(p=>p.blockers)).some(b=>b.reason==='pin-centre-stop'));
assert(stuck.accessHotspots.length&&stuck.accessHotspots.every(h=>h.blockedGroups.length));S.verify(locked,stuck);
const access=S.compare(locked.slice(0,1),locked);assert(!access.ok&&access.residualChange===5&&access.newlyTrappedRetainedIds.includes('frame-a'));
assert(S.compare(locked,locked.slice(0,1)).ok);
const more=[];for(let i=0;i<=24;i++){more.push(raw('beam-'+i,'32524',[0,0,i]));if(i)more.push(raw('pin-'+i,'2780',[i%2,0,i-.5]));}
assert(more.length>40&&C.validateAssembly(more).ok);
const long=S.analyse(more);assert.equal(long.status,'conditional-nominal-cardinal-sequence-found');assert.equal(long.steps.length,more.length);assert(long.chapters.length>1&&long.chapters.every(c=>c.length<=S.policy.chapterMaxParts));S.verify(more,long);
const soFar=[];for(const step of long.steps){for(const id of step.placementIds)soFar.push(more.find(p=>p.id===id));assert(C.validateAssembly(soFar).issues.every(e=>['DISCONNECTED','PIN_NOT_SEATED'].includes(e.code)),'An intermediate step may be loosely supported or partially seated, not nominally intersecting.');}
const worker=W.plan(more,'/tmp/sequence-test',{steps:long.chapters});assert.equal(worker.exported.total,more.length);assert.equal(worker.jobs.filter(j=>j.id.startsWith('step-')).length,long.chapters.length);
const ref={frontEnd:'left'},parent={id:'parent',familyId:'f',placements:locked.slice(0,1),physicalFitCertified:false},trial={...parent,id:'trial',parentId:parent.id,revisionKind:'portfolio-continuity',placements:locked},
 views=['front','front-left','left','rear-left','rear','rear-right','right','front-right','overhead'],
 sum=score=>({valid:true,scoredViews:9,weightedIoUPercent:score,orthogonalMeanIoUPercent:score,views:views.map(id=>({id,weight:1,iouPercent:score,rawIoUPercent:score}))}),
 ev=(d,n)=>({id:d.id,referenceHash:F.hash(JSON.stringify(ref)),designHash:F.hash(JSON.stringify(d)),geometryBasis:'leocad-worker-verified',objHash:'fixture-'+d.id,parts:d.placements.length,actual:sum(n),nominal:sum(n),status:'external-cad-continuity-improved-revision'}),
 visual=(p,t,status='external-cad-continuity-improved-revision')=>({schema:'technic-cad-continuity-choice-v1',parentId:p.id,preferredId:status==='withheld'?p.id:t.id,candidates:[{...ev(t,60),status}]}),
 select=(p,t,ch=visual(p,t))=>S.select(ref,p,ev(p,40),[t],ch);
let selected=select(parent,trial);assert.equal(selected.preferredId,parent.id);assert.equal(selected.visualPreferredId,trial.id);assert.equal(selected.candidates[0].eligible,false);assert.equal(selected.selectedReport.status,'conditional-nominal-cardinal-sequence-found');
assert.throws(()=>select(parent,trial,{...visual(parent,trial),candidates:[{...ev(trial,60),geometryBasis:'checked-ldraw-source-not-leocad'}]}),/Mismatched independent access candidate/);
const p2={...parent,placements:beams.slice(0,1)},t2={...trial,placements:beams};
assert.equal(select(p2,t2).preferredId,t2.id);
assert.equal(select(p2,t2,visual(p2,t2,'withheld')).preferredId,p2.id);
assert.equal(select(p2,t2,{...visual(p2,t2),candidates:[ev(t2,30)]}).preferredId,p2.id);
console.log('PASS complete mapped pin/axle/conditional wheel access, exact chapters and inventory, >40 pieces, static/native rejection, real trapped five-part core and hotspot evidence, deterministic tamper checks, access-aware independent visual selection and no physical certification.');
