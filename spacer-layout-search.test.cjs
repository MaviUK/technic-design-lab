const assert=require('node:assert/strict'),S=require('./two-stage-gearbox'),R=require('./axial-retention'),
 Motion=require('./axial-motion'),A=require('./assembly-sequence'),P=require('./axial-physical-calibration');
const settings={targetRatio:4,connectedFrameOnly:true,maxWidth:16,maxDepth:6,maxHeight:12,retainAxles:true,
 runningClearanceStuds:.05,maxRatioErrorPct:0};
const historic=S.generate({...settings,axialRangeFilter:false}),old=historic.proposals[0];
assert.equal(old.axialRangeScreen.warningPairCount,3);assert.equal(historic.searchSpacerLayouts,false);
assert.equal(old.axialReview.spacerLayout,'standard');
const centre=S.generate({...settings,searchSpacerLayouts:false});assert.equal(centre.proposals.length,0);
assert.equal(centre.stats.axialRangeRejectedExact,4);
const r=S.generate(settings);assert(r.searchSpacerLayouts);assert(r.axialRangeFilter);
assert.equal(r.stats.spacerLayoutsChecked,8);assert.equal(r.stats.spacerLayoutsRecovered,4);
assert.equal(r.stats.spacerSearchTruncated,false);assert.equal(r.proposals.length,4);
for(const p of r.proposals){
 assert.equal(p.ratio,4);assert(p.exactRatio);assert.equal(p.spacerLayout,'stagger-20-m5');assert.equal(p.placements.length,30);
 const prev=historic.proposals.find(x=>x.bearingId===p.bearingId);
 assert.deepEqual(p.bom,prev.bom);assert.deepEqual(p.footprint,prev.footprint);
 assert.deepEqual(p.placements.filter(x=>x.part!=='4265c'),prev.placements.filter(x=>x.part!=='4265c'));
 const stack=R.review(p.placements);assert.equal(stack.status,'conditional-nominal-stack-pass');
 assert.equal(stack.spacerLayout,p.spacerLayout);assert.deepEqual(stack.sharedSpacerGapsStuds,[.2,.3]);
 assert.equal(stack.targetCrossShaftMarginStuds,.05);
 const c=p.clearanceScreen;assert.equal(c.minimumGearToSpacerGapStuds,.05);
 assert.equal(c.maximumConditionalAxialPlayStuds,.1);assert.equal(c.minimumConditionalFaceOverlapStuds,.5);
 assert.equal(c.minimumConditionalSpacerBearingGapStuds,.25);
 const motion=Motion.prepare(p.placements).report;
 assert.equal(motion.interference.warnings.length,0);assert.equal(motion.interference.nominalContactPairs.length,14);
 assert.equal(motion.spacerLayout,stack.spacerLayout);assert.equal(p.axialRangeScreen.minimumFaceOverlapStuds,.5);
 assert.equal(p.axialRangeScreen.warningPairCount,0);assert(!p.readyForPublicLearning);assert.equal(p.physicalVerification,'not-tested');
}
const p=r.proposals[0],saved=S.safeExport(r);
assert.equal(saved.spacerLayout,p.spacerLayout);assert.equal(saved.axialRangeScreen.warningPairCount,0);
assert.throws(()=>S.safeExport({...r,searchSpacerLayouts:false}),/not enabled/);
assert.throws(()=>S.safeExport({...r,proposals:[{...p,placements:old.placements}]}),/full nominal axial range filter/);
const changed=p.placements.map(x=>x.part==='4265c'&&x.id.includes('input')?{...x,position:[x.position[0],x.position[1],x.position[2]+.05]}:x);
assert.equal(R.review(changed).status,'review-needed');
assert.throws(()=>S.safeExport({...r,proposals:[{...p,placements:changed}]}),/no longer passes/);
const seq=A.analyse(p.placements);assert.equal(seq.status,'nominal-straight-line-sequence-found');assert.equal(seq.steps.length,30);
for(let i=0;i<seq.steps.length;i++){
 const s=seq.steps[i],prefix=seq.steps.slice(0,i+1).map(t=>t.placement);
 assert(A.inspectExits(prefix,s.id).find(t=>t.directionLabel===s.fromDirectionLabel)?.clear);
}
const worksheet=P.report(P.blank(p.placements));assert.equal(worksheet.reference.spacerLayout,p.spacerLayout);
assert.equal(worksheet.reference.nominalMinimumGearFaceOverlapMm,4);assert.equal(worksheet.evidence.comparedMetrics,0);
assert(!worksheet.physicalFitCertified&&!worksheet.readyForPublicLearning);
const stock=old.bom.map(p=>p.id+':'+p.quantity).join(',');
assert.equal(S.generate({...settings,availableParts:stock}).proposals.length,1);
assert.equal(S.generate({...settings,maxHeight:11}).proposals.length,0);
assert.equal(S.generate({...settings,maxAxialPlayStuds:.09}).proposals.length,0);
assert.equal(S.generate({...settings,runningClearanceStuds:.10}).proposals.length,0);
const stronger=S.generate({...settings,minFaceOverlapStuds:.51});assert(stronger.proposals.length);
assert(stronger.proposals.every(p=>p.clearanceScreen.minimumConditionalFaceOverlapStuds>=.51&&p.axialRangeScreen.warningPairCount===0));
for(const targetRatio of [2.25,6.25]){
 const original=S.generate({...settings,targetRatio});assert(original.proposals.length);
 assert(original.proposals.every(p=>p.spacerLayout==='standard'));assert.equal(original.stats.spacerLayoutsRecovered,0);
}
assert.throws(()=>S.generate({...settings,searchSpacerLayouts:'false'}),/boolean/);
console.log('PASS v0.43 exact 4:1 recovered with unchanged parts, footprint and filters; positive-margin preference, alternate stack reconstruction, export integrity, 30-step replay, calibration reference, stricter limits and legacy preservation.');
