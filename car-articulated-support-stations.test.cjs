const assert=require('node:assert/strict'),B=require('./car-articulated-support-stations'),P=require('./car-articulated-bearing-source-profile'),S=require('./car-articulated-support-source-profile'),A=require('./car-articulated-drive-search'),N=require('./cad-native-parts'),F=require('./scripts/cad-rear-package-fixture.cjs'),V=require('./scripts/cad-articulated-support-source.cjs');
assert.deepEqual(P.shaftProfiles[0].fullKeySpansLdu,[[-17.5,-11],[-8,8],[11,17.5]]);assert.equal(P.shaftProfiles[0].sections[0].maxRadiusLdu,4.096557);assert.equal(P.shaftProfiles[0].sections[1].maxRadiusLdu,6);
for(const q of P.shaftProfiles)assert.equal(q.bundleSha256,N.parts[q.id].sourceBundleSha256);
for(const b of P.bearings){assert.equal(b.sectionRows.length,7);assert.equal(b.phasesSampled,720);assert.equal(b.phasesWithNegativeGap,704);assert.equal(b.worstSampledGapLdu,-.115184);assert(!b.shaftRotationAccepted);}
assert.deepEqual(P.collars.map(q=>q.thicknessLdu),[10,20]);assert(P.collars.every(q=>!q.physicalRetentionAccepted));
for(const end of ['positive','negative']){const q=B.keyInsertion('32062',19.5,end);assert.equal(q.totalFullKeyLdu,14.5);assert.equal(q.longestUninterruptedFullKeyLdu,8);assert(!q.meetsUninterruptedPolicy);assert.equal(B.keyInsertion('4519',12,end).longestUninterruptedFullKeyLdu,10);}
assert.throws(()=>B.keyInsertion('not-real',10));assert.throws(()=>B.keyInsertion('32062',40));
for(const kind of ['coupe','pickup','estate','wide-utility']){
 const {target,plan}=F(kind),rear=target.frontEnd==='left'?plan.dimensions.axlesStuds[1]:plan.dimensions.axlesStuds[0],centres=plan.wheelProposal.centres.filter(c=>c[0]===rear).sort((a,b)=>a[2]-b[2]),track=centres[1][2]-centres[0][2],q=B.assess({wheelDiameterMm:56,trackStuds:track});assert(!q.vehicleInstalled&&!q.physicalFitCertified);assert.equal(q.status,kind==='wide-utility'?'axial-station-options-only':'withheld');
}
for(const [d,t] of [[56,11.5],[56,14],[81.6,17.75],[81.6,21.25],[81.6,21.5]])assert.equal(B.assess({wheelDiameterMm:d,trackStuds:t}).status,'withheld');
for(const [d,t,nc,full,parts] of [[56,25,4,0,37],[81.6,26,15,3,41]]){
 const options={wheelDiameterMm:d,trackStuds:t},q=B.assess(options),s=q.selected;assert.equal(q.configurationsTested,32);assert.equal(q.configurationsWithRoute,nc);assert.equal(q.configurationsWithTwoInboardCollars,full);assert.equal(s.config.innerBearing,'6632');assert.equal(s.config.outerBearing,'6632');assert(!q.shaftRotationAccepted&&!q.retentionAccepted&&!q.structuralMountAccepted&&!q.vehicleInstalled&&!q.physicalFitCertified);
 for(const side of ['negative','positive']){
   const r=s.selected[side],i=r.inner.support,o=r.outer.support;assert.notEqual(r.middleAxle,'32062');assert(r.keyEngagement.fixed.meetsUninterruptedPolicy&&r.keyEngagement.slidingAtMaximumExtension.meetsUninterruptedPolicy);
   assert(i.boreSpanLdu[0]>=r.inner.caseReservedOuterLdu+.5&&i.boreSpanLdu[1]<=r.inner.sourceNonKeyBodyBeginLdu-.5);assert(o.inboardCollarSpanLdu[0]>=r.outer.outerSourceBodyMouthLdu+.5&&o.boreSpanLdu[1]<=r.outer.hubSpanLdu[0]-.5);
   assert.equal(o.outboardCollarSpanLdu[0],r.outer.hubSpanLdu[1]+.5);assert.equal(o.outboardCollarSpanLdu[1]-o.outboardCollarSpanLdu[0],10);
   assert.equal(i.centreLdu%10,s.config.innerPhaseLdu);assert.equal(o.centreLdu%10,s.config.outerPhaseLdu);
   assert.equal(!!i.inboardCollarSpanLdu,!!full);assert.equal(!!i.outboardCollarSpanLdu,!!full);
 }
 const neutral=B.diagnostic(options),bump=B.diagnostic(options,'bump');assert.equal(neutral.records.length,parts);assert.equal(bump.records.length,parts);assert(neutral.ldr.includes('NOT FOR ASSEMBLY OR PURCHASE'));assert(!neutral.ldr.includes('0 STEP'));
 for(const n of neutral.records.filter(q=>/-(bearing|collar)$/.test(q.id))){const b=bump.records.find(q=>q.id===n.id);assert.equal(b.position[1]-n.position[1],n.id.includes('-outer-')?-15:0);}
}
assert.equal(S.cases.length,4);
for(const q of S.cases){assert.equal(q.allPairs,Object.values(q.counts).reduce((n,v)=>n+v.pairs,0));assert.equal(q.counts['non-mating'].intersectingSourcePairs,0);assert.equal(q.counts['new-non-mating'].intersectingSourcePairs,0);assert.equal(q.counts['proposed-round-bearing-interface'].intersectingSourcePairs,4);assert(q.counts['proposed-keyed-collar-interface'].intersectingSourcePairs>0);assert(!q.retentionAccepted&&!q.vehicleInstalled&&!q.physicalFitCertified);}
assert.equal(V.classify('negative-outer-bearing','negative-wheel-axle','universal-3l'),'proposed-round-bearing-interface');assert.equal(V.classify('negative-outer-bearing','negative-rim','universal-3l'),'new-non-mating');
console.log('Actual notched shaft key spans, five bearing source profiles, 720 sampled radial phases, paired axial support and collar search, four source snapshots; no retention, structural or physical acceptance.');
