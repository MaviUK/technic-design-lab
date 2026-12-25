const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),
 S=require('./two-stage-gearbox'),P=require('./parts'),C=require('./connections'),G=require('./mechanism-generator'),
 T=require('./gear-profile'),Mesh=require('./gear-mesh-section'),L=require('./ldraw-preview'),
 A=require('./assembly-sequence'),Motion=require('./gear-motion'),Axial=require('./axial-motion'),Cal=require('./axial-physical-calibration');
const settings={wholeStudFrameOnly:true,targetRatio:9,maxWidth:16,maxDepth:6,maxHeight:12,
 retainAxles:true,runningClearanceStuds:.05,maxRatioErrorPct:0};
const r=S.generate(settings);assert.equal(r.connectedFrameOnly,true);assert.equal(r.offsetOnly,false);
assert.equal(r.wholeStudFrameOnly,true);assert(r.axialRangeFilter&&r.searchSpacerLayouts);
assert.equal(r.proposals.length,3);assert.equal(r.stats.spacerLayoutsChecked,6);assert.equal(r.stats.spacerLayoutsRecovered,3);
assert.equal(r.stats.axialRangeRejectedExact,3);assert.equal(r.stats.spacerSearchTruncated,false);
assert.equal(S.generate({...settings,searchSpacerLayouts:false}).proposals.length,0);
const historic=S.generate({...settings,axialRangeFilter:false});assert.equal(historic.proposals.length,3);
assert(historic.proposals.every(p=>p.axialRangeScreen.warningPairCount===3&&p.spacerLayout==='standard'));
for(const p of r.proposals){
 assert.equal(p.ratio,9);assert(p.exactRatio);assert.equal(p.supportLayout,'studded-frame-whole');
 assert.equal(p.externalFixtureRequired,false);assert.equal(p.placements.length,30);
 assert.equal(p.frameReview.status,'nominal-frame-connected');assert.equal(p.frameReview.componentCount,1);
 assert.equal(p.frameReview.twoStudJoints,10);assert.equal(p.frameReview.studContacts,20);
 assert(p.placements.filter(x=>x.id.startsWith('support-')).every(x=>x.part==='32000'));
 assert.deepEqual(p.stages.map(s=>[s.driverTeeth,s.drivenTeeth,s.pitch.actualCentreStuds]),[[8,24,2],[8,24,2]]);
 assert.equal(p.spacerLayout,'stagger-20-m5');assert.equal(p.clearanceScreen.maximumConditionalAxialPlayStuds,.1);
 assert.equal(p.clearanceScreen.minimumConditionalFaceOverlapStuds,.5);assert.equal(p.clearanceScreen.minimumGearToSpacerGapStuds,.05);
 assert.equal(p.axialRangeScreen.warningPairCount,0);assert.equal(p.axialRangeScreen.nominalContactPairCount,14);
 const old=historic.proposals.find(x=>x.bearingId===p.bearingId);
 assert.deepEqual(old.bom,p.bom);assert.deepEqual(old.footprint,p.footprint);
 assert.equal(T.twoStageLayout(p.placements),'studded-frame-whole');
 assert.deepEqual(Mesh.supportedGearboxIds(p.placements),['10928','3648b']);
 assert.equal(Axial.prepare(p.placements).report.layout,'studded-frame-whole');
 assert.equal(S.review(p.placements).supportLayout,'studded-frame-whole');
 assert(!p.readyForPublicLearning&&p.physicalVerification==='not-tested');
}
const p=r.proposals[0],raw=p.placements;
assert.deepEqual([p.footprint.widthStuds,p.footprint.depthStuds,p.footprint.heightStuds],[10,3.25,12]);
const saved=S.safeExport(r);assert.equal(saved.supportLayout,'studded-frame-whole');assert(saved.wholeStudFrameOnly);
assert.equal(saved.preflight.idealMotion.selected.outputDegrees,40);assert.equal(saved.axialRangeScreen.warningPairCount,0);
const other=S.generate({...settings,wholeStudFrameOnly:false,connectedFrameOnly:true,targetRatio:4}).proposals[0];
assert.throws(()=>S.safeExport({...r,proposals:[other],maxRatioErrorPct:25,targetRatio:4}),/support layout/);
assert.throws(()=>S.safeExport({...r,wholeStudFrameOnly:false}),/support layout/);
assert.throws(()=>S.safeExport({...r,spaceLimitStuds:{width:9,depth:6,height:12}}),/dimensions/);
assert.throws(()=>S.safeExport({...r,proposals:[historic.proposals[0]]}),/full nominal axial range filter/);
const broken=raw.map(x=>x.id==='frame-rail-right'?{...x,position:[x.position[0]+1,...x.position.slice(1)]}:x);
assert.notEqual(S.review(broken).status,'nominal-preflight-pass');
assert.throws(()=>S.safeExport({...r,proposals:[{...p,placements:broken}]}),/no longer passes/);
const seq=A.analyse(raw);assert.equal(seq.status,'nominal-straight-line-sequence-found');assert.equal(seq.steps.length,30);
for(let i=0;i<seq.steps.length;i++){const s=seq.steps[i],prefix=seq.steps.slice(0,i+1).map(t=>t.placement);
 assert(A.inspectExits(prefix,s.id).find(t=>t.directionLabel===s.fromDirectionLabel)?.clear);
 assert(C.validateAssembly(prefix).issues.every(x=>x.code==='DISCONNECTED'));
}
const motion=Motion.prepare(raw);assert.equal(motion.supportLayout,'studded-frame-whole');
assert.equal(motion.ratios.totalSpeed,.111111);assert(!motion.externalFixtureRequired);
const cal=Cal.report(Cal.blank(raw));assert.equal(cal.reference.layout,'studded-frame-whole');
assert.equal(cal.reference.nominalMinimumGearFaceOverlapMm,4);assert.equal(cal.evidence.comparedMetrics,0);
assert(!cal.physicalFitCertified&&!cal.readyForPublicLearning);
const stock=p.bom.map(x=>x.id+':'+x.quantity).join(',');
assert.equal(S.generate({...settings,availableParts:stock}).proposals.length,1);
assert.equal(S.generate({...settings,availableParts:stock.replace('32000:6','32000:5')}).proposals.length,0);
assert.equal(S.generate({...settings,maxWidth:9}).proposals.length,0);
assert.equal(S.generate({...settings,maxDepth:3}).proposals.length,0);
assert.equal(S.generate({...settings,maxHeight:11}).proposals.length,0);
assert.equal(S.generate({...settings,maxAxialPlayStuds:.09}).proposals.length,0);
assert.equal(S.generate({...settings,runningClearanceStuds:.1}).proposals.length,0);
assert.equal(S.generate({...settings,wholeStudFrameOnly:false,connectedFrameOnly:true}).proposals.length,0);
assert.throws(()=>S.generate({...settings,offsetOnly:true}),/Choose either/);
assert.throws(()=>S.generate({...settings,wholeStudFrameOnly:'true'}),/boolean/);
const legacy=S.generate();assert.equal(legacy.proposals[0].supportLayout,'shared-beams');
console.log('PASS v0.44 whole-stud connected compound: exact 9:1, 10 structural joints, unchanged strict gate, stock/space limits, 30-step replay, motion/metrology and export checks.');
if(process.env.LDRAW_GEAR_BUNDLE_DIR){
 const meshes=Object.fromEntries(['10928','3648b'].map(id=>[id,L.parse(JSON.parse(fs.readFileSync(path.join(process.env.LDRAW_GEAR_BUNDLE_DIR,id+'.json'),'utf8')))]));
 const report=Mesh.compareGearbox(raw,meshes);
 assert.equal(report.supportLayout,'studded-frame-whole');assert(!report.externalFixtureRequired);
 assert.deepEqual(report.stages.map(s=>s.centreDistanceStuds),[2,2]);
 assert.equal(report.sourceProfile.denseTotalFrameComparisons,194);assert.equal(report.sourceProfile.denseMeshOverlapFrames,0);
 assert.equal(report.physicalVerification,'not-tested');
 console.log('PASS local LDraw gear references: 194 dense section-based frame comparisons, zero sampled CAD-profile overlaps; no actual tooth/friction/fit certification.');
}
