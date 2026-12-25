const assert=require('node:assert/strict'),S=require('./two-stage-gearbox'),A=require('./axial-motion'),Range=require('./axial-range-core');
const settings={searchSpacerLayouts:false,targetRatio:4,connectedFrameOnly:true,maxWidth:16,maxDepth:6,maxHeight:12,retainAxles:true,runningClearanceStuds:.05};
const research=S.generate({...settings,axialRangeFilter:false});
assert.equal(research.axialRangeFilter,false);assert.equal(research.proposals[0].ratio,4);
const historic=research.proposals[0];assert.equal(historic.axialRangeScreen.status,'nominal-range-screen-rejected');
assert.equal(historic.axialRangeScreen.warningPairCount,3);assert.equal(historic.axialRangeScreen.appliedAsFilter,false);
const strict=S.generate(settings);
assert(strict.axialRangeFilter);assert.equal(strict.stats.axialRangeChecked,19);assert.equal(strict.stats.axialRangeRejected,16);assert.equal(strict.stats.axialRangeRejectedExact,4);
assert.equal(strict.searchedCandidateCount,3);assert.equal(strict.proposals[0].ratio,4.166667);assert.equal(strict.proposals[0].ratioErrorPct,4.166667);
assert(strict.proposals.every(p=>!p.exactRatio&&p.axialRangeScreen.status==='nominal-range-screen-pass'));
assert(strict.axialRangeRejectionExamples.some(x=>x.ratio===4&&x.warningPairCount===3));
for(const p of strict.proposals){
 const report=A.prepare(p.placements).report,a=p.axialRangeScreen;
 assert.equal(report.interference.warnings.length,0);assert.deepEqual(report.engagement,a.engagement);
 assert.equal(a.nominalContactPairCount,14);assert.equal(a.minimumFaceOverlapStuds,.6);
 assert(!a.buildabilityPromoted&&!a.readyForPublicLearning);assert(p.footprint.widthStuds<=settings.maxWidth);
 assert.equal(a.physicalVerification,'not-tested');
 assert.equal(S.reviewAxialRange(p.placements).status,'nominal-range-screen-pass');
}
const exact=S.generate({...settings,maxRatioErrorPct:0});assert.equal(exact.proposals.length,0);assert.equal(exact.stats.axialRangeRejectedExact,4);
assert(exact.message.includes('within 0%'));assert(exact.message.includes('4 layouts rejected'));
const allowed=S.generate({...settings,maxRatioErrorPct:5});
assert(allowed.proposals.length);assert(allowed.proposals.every(p=>p.ratioErrorPct<=5));assert.equal(allowed.proposals[0].ratio,4.166667);
assert.equal(S.generate({...settings,maxRatioErrorPct:4}).proposals.length,0);
const exactResearch=S.generate({...settings,maxRatioErrorPct:0,axialRangeFilter:false});assert(exactResearch.proposals.every(p=>p.exactRatio&&p.axialRangeScreen.warningPairCount>0));
const stock=historic.bom.map(p=>p.id+':'+p.quantity).join(',');
assert.equal(S.generate({...settings,availableParts:stock}).proposals.length,0);
assert(S.generate({...settings,availableParts:stock,axialRangeFilter:false}).proposals.length);
const alternativeStock=strict.proposals[0].bom.map(p=>p.id+':'+p.quantity).join(',');
assert(S.generate({...settings,availableParts:alternativeStock}).proposals.length);
assert.equal(S.generate({...settings,maxWidth:8}).proposals.length,0);
for(const ratio of [2.25,6.25]){
 const r=S.generate({...settings,targetRatio:ratio,maxRatioErrorPct:0});
 assert(r.proposals.length);assert(r.proposals.every(p=>p.exactRatio&&p.axialRangeScreen.warningPairCount===0));
}
assert.equal(S.generate({...settings,targetRatio:9}).proposals.length,0);
const saved=S.safeExport(strict);assert.equal(saved.axialRangeScreen.status,'nominal-range-screen-pass');
assert(saved.axialRangeFilter);assert(!saved.readyForPublicLearning);
const tampered={...strict,proposals:[{...historic,axialRangeScreen:{status:'nominal-range-screen-pass',warningPairCount:0}}]};
assert.throws(()=>S.safeExport(tampered),/full nominal axial range filter/);
assert.throws(()=>S.safeExport({...strict,maxRatioErrorPct:0}),/ratio tolerance/);
const recorded=S.safeExport(research);assert.equal(recorded.axialRangeScreen.warningPairCount,3);assert.equal(recorded.axialRangeScreen.status,'nominal-range-screen-rejected');
const legacy=S.generate();assert.equal(legacy.axialRangeFilter,false);assert.equal(legacy.stats.axialRangeChecked,0);assert.equal(legacy.proposals[0].axialRangeScreen,null);
assert.throws(()=>S.generate({...settings,axialRangeFilter:'false'}),/boolean/);
assert.throws(()=>S.generate({...settings,maxRatioErrorPct:26}),/maxRatioErrorPct/);
assert.throws(()=>S.reviewAxialRange(legacy.proposals[0].placements),/positive-clearance/);
assert.throws(()=>Range.analyse({base:historic.placements.filter(p=>p.part!=='4265c')}),/positive-clearance/);
console.log('PASS v0.42 axial range generator: default filter rejects 16/19 layouts, exact and approximate alternatives, unchanged constraints and historical research mode, viewer consistency, recomputed export refusing flagged/tampered models, legacy preservation.');
