const assert=require('node:assert/strict'),S=require('./two-stage-gearbox'),R=require('./axial-retention'),
 A=require('./assembly-sequence'),M=require('./gear-motion'),C=require('./connections'),P=require('./parts');
const opts={connectedFrameOnly:true,targetRatio:4,axialRangeFilter:false,maxWidth:16,maxHeight:12,retainAxles:true,runningClearanceStuds:.05};
assert.equal(P.byId['4265c'].length,.5);
for(const [g,play,overlap,gap] of [[.05,.1,.6,.4],[.1,.2,.45,.3],[.15,.3,.3,.2],[.2,.4,.15,.1]]){
 const result=S.generate({...opts,runningClearanceStuds:g,maxAxialPlayStuds:1,minFaceOverlapStuds:0}),p=result.proposals[0];
 assert(p);assert.equal(p.axleId,'3708');assert.equal(p.placements.length,30);
 assert.equal(p.bom.find(x=>x.id==='3713').quantity,6);assert.equal(p.bom.find(x=>x.id==='4265c').quantity,7);
 assert(C.validateAssembly(p.placements).ok);
 assert.equal(p.axialReview.runningClearanceStuds,g);
 assert(p.axialReview.shafts.every(s=>s.totalTravelStuds===play&&s.frontExtensionStuds>=1&&s.backExtensionStuds>=1));
 assert.equal(p.clearanceScreen.maximumConditionalAxialPlayStuds,play);
 assert.equal(p.clearanceScreen.minimumConditionalFaceOverlapStuds,overlap);
 assert.equal(p.clearanceScreen.minimumConditionalSpacerBearingGapStuds,gap);
 assert.equal(p.clearanceScreen.physicalVerification,'not-tested');
 assert.equal(S.safeExport(result).clearanceScreen.status,'conditional-clearance-screen-pass');
 const seq=A.analyse(p.placements);assert.equal(seq.steps.length,30);
 for(const step of seq.steps)assert(A.inspectExits(seq.steps.slice(0,step.number).map(s=>s.placement),step.id).find(x=>x.directionLabel===step.fromDirectionLabel)?.clear);
 assert.equal(M.sample(M.prepare(p.placements),90).placements.length,30);
}
for(const targetRatio of [4,2.25,6.25]){
 const p=S.generate({...opts,targetRatio}).proposals[0];assert(p);assert.equal(p.clearanceScreen.status,'conditional-clearance-screen-pass');
 assert.equal(A.analyse(p.placements).steps.length,30);
}
const result=S.generate(opts),p=result.proposals[0],stock=p.bom.map(x=>x.id+':'+x.quantity).join(',');
assert(S.generate({...opts,availableParts:stock}).proposals.length);
assert.equal(S.generate({...opts,availableParts:stock.replace('4265c:7','4265c:6')}).proposals.length,0);
assert.equal(S.generate({...opts,maxHeight:11}).proposals.length,0);
assert.equal(S.generate({...opts,maxAxialPlayStuds:.05}).proposals.length,0);
const rejected=S.generate({...opts,runningClearanceStuds:.1});assert.equal(rejected.proposals.length,0);assert(rejected.stats.clearanceRejected>0);
assert.throws(()=>S.generate({...opts,runningClearanceStuds:.07}),/Choose nominal clearance/);
assert.throws(()=>S.generate({...opts,retainAxles:false}),/requires/);
const spacer=p.placements.find(x=>x.part==='4265c');
const moved=p.placements.map(x=>x.id===spacer.id?{...x,position:[x.position[0],x.position[1],x.position[2]+.05]}:x);
assert.equal(R.review(moved).status,'review-needed');assert.equal(S.review(moved).status,'review-needed');
assert.equal(A.analyse(moved).steps.length,0);
assert.throws(()=>S.safeExport({...result,proposals:[{...p,placements:moved}]}),/no longer passes/);
assert.throws(()=>S.safeExport({...result,minFaceOverlapStuds:.9}),/no longer passes/);
assert.equal(R.review(p.placements.filter(x=>x.id!==spacer.id)).status,'review-needed');
assert.throws(()=>C.place({...spacer,position:[spacer.position[0],0,1.03]}),/position/);
console.log('PASS adjustable nominal clearance: four settings, 3 compound ratios, gap/play/overlap limits, inventory, 30-step replay, motion, edited stack and export rejection.');
