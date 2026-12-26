const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),fixture=require('./scripts/cad-portfolio-fixture.cjs'),F=require('./scripts/cad-fixed-frame.cjs'),N=require('./car-nine-view-evaluation'),Core=require('./car-photo-model'),B=require('./cad-bridge'),Native=require('./cad-native-parts'),API=require('./car-browser-portfolio');
(async()=>{
const {plan,reconstruction,target}=fixture('coupe');
// The three independent synthetic reference profiles are original, not photos.
// Use actual raster contours rather than placing a manufactured perfect score.
function profile(view,w,h,hit){
 const data=new Uint8ClampedArray(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)data.set(hit(x,y)?[50,70,90,255]:[255,255,255,255],4*(y*w+x));
 return Core.analyse({width:w,height:h,data},{view});
}
const side=profile('side',380,120,(x,y)=>x>=10&&x<370&&y>=20+(x<100||x>270?28:0)&&y<110),
 top=profile('top',380,196,(x,y)=>x>=10&&x<370&&y>=10&&y<185);
const source={side:{profile:side,basis:'synthetic-reference'},front:{profile:reconstruction.primaryEnd,basis:'synthetic-reference'},top:{profile:top,basis:'synthetic-reference'},review:{evidence:{selection:{front:0},views:Array(9).fill(null)},profiles:{}},tiles:[],frontDirection:'left'};
const messages=[],fetched=[],fetcher=async url=>{assert(/^cad-native-bundles\/(manifest\.json|source-\d\d\.json\.gz)$/.test(url));fetched.push(url);return new Response(fs.readFileSync(url));};
const ctx=vm.createContext({console,btoa:s=>Buffer.from(s,'binary').toString('base64'),postMessage:m=>messages.push(JSON.parse(JSON.stringify(m))),fetch:fetcher,crypto:require('node:crypto').webcrypto,Response,TextEncoder,TextDecoder,DecompressionStream});
ctx.self=ctx;
ctx.importScripts=(...names)=>names.forEach(n=>vm.runInContext(fs.readFileSync(path.join(__dirname,n),'utf8'),ctx,{filename:n}));
vm.runInContext(fs.readFileSync('car-browser-portfolio-worker.js','utf8'),ctx,{filename:'car-browser-portfolio-worker.js'});
// Browser's worker boundary is structured-cloned, not a live object graph.
ctx.job=JSON.stringify({plan,reconstruction,source});
await vm.runInContext('self.onmessage({data:JSON.parse(job)})',ctx);
const result=JSON.parse(JSON.stringify(messages.at(-1)));
assert.equal(result.type,'result',result.message);
const r=result.result;
const initial=messages.find(m=>m.type==='baseline')?.result;
assert(initial?.candidates.length>=2);assert.equal(initial.hullRefinement.schema,'technic-multiview-estimated-hull-v1');assert.equal(initial.hullRefinement.calibrated,false);assert.equal(initial.hullRefinement.physicalFitCertified,false);assert.deepEqual(initial.hullRefinement,r.hullRefinement);assert(!initial.optimisation);assert(initial.candidates.every(c=>!c.comparison));
for(const c of initial.candidates){const final=r.candidates.find(x=>x.design.id===c.design.id);assert.deepEqual(final,c);}

assert.equal(r.independentCADAccepted,false);assert.equal(r.physicalFitCertified,false);assert(r.candidates.length>1);
assert(new Set(r.candidates.map(c=>c.family.id)).size>1);
assert.deepEqual(r.reference, JSON.parse(JSON.stringify(F.pack(N.prepare(target,source)))));
F.unpack(r.reference);
assert(r.candidates.every(c=>c.design.placements.every(p=>Native.parts[p.part])));
assert(r.candidates.every(c=>B.verifyRoundTrip(c.design.placements).unchanged));
assert(r.candidates.every(c=>c.score.views.length===9));
const visualAPI=require('./car-fixed-view-visuals');
for(const c of r.candidates){
 for(const basis of ['source','nominal']){
  const views=visualAPI.gallery(r.reference,c.visuals,basis),score=basis==='source'?c.sourceScore:c.score;
  assert.equal(views.length,9);
  for(const v of views){const raw=score.views.find(x=>x.id===v.id);if(v.metrics&&raw.rawIoUPercent!==null)assert(Math.abs(v.metrics.iouPercent-raw.rawIoUPercent)<=.0051);}
 }
}

assert(r.referenceEvidence.some(v=>v.weight===1));
assert.deepEqual(fetched,['cad-native-bundles/manifest.json',...require('./cad-native-bundles/manifest.json').chunks.map(c=>'cad-native-bundles/'+c.file)]);assert.equal(r.sourceBasis,'checked-ldraw-source-not-leocad');
assert(r.candidates.every(c=>c.sourceScore?.views.length===9));
assert(r.candidates.some(c=>c.sourceScore.weightedIoUPercent!==c.score.weightedIoUPercent));
const ranked=r.candidates.filter(c=>c.score.valid&&c.sourceScore.valid).sort((a,b)=>b.sourceScore.weightedIoUPercent-a.sourceScore.weightedIoUPercent||a.design.id.localeCompare(b.design.id));
assert.equal(r.preferredSourceId,ranked[0]?.design.id??null);
assert(r.preferredSourceId);
const measuredFeatures=require('./cad-feature-feedback');
const syncFeatures=measuredFeatures.prepare(N.prepare(target,source),plan),asyncFeatures=await measuredFeatures.prepareAsync(N.prepare(target,source),plan);
assert.equal(syncFeatures.specHash,asyncFeatures.specHash);assert.deepEqual(syncFeatures.manifest,asyncFeatures.manifest);
assert.equal(r.optimisation.status,'completed',r.optimisation.reason);
assert(r.optimisation.lanes.length>0&&r.optimisation.lanes.length<=API.optimisationPolicy.maxPackageLanes);
assert.equal(new Set(r.optimisation.lanes.map(l=>l.packageId)).size,r.optimisation.lanes.length);
assert(r.optimisation.lanes.every(l=>l.search||l.reason));
const improved=r.candidates.filter(c=>c.comparison?.status==='local-source-improvement');
assert.equal(improved.filter(c=>!['portfolio-shaped-skin','portfolio-continuity'].includes(c.comparison.revisionKind)).length,r.optimisation.accepted);assert(improved.length>0,'Synthetic coupe must produce at least one measured qualifying redesign.');
for(const c of improved){
 const parent=r.candidates.find(x=>x.design.id===c.comparison.parentId);
 assert(parent&&parent.design.familyId===c.design.familyId);assert(c.design.sourceGateReady);assert(c.design.hullScore>=parent.design.hullScore-1e-7);
 assert(c.comparison.sourceGain>=.15&&c.comparison.nominalGain>=.15&&c.comparison.sourceFeatureGain>=.25&&c.comparison.nominalFeatureGain>=.25);
 assert.equal(c.comparison.featureSpecHash,syncFeatures.specHash);assert.equal(c.comparison.independentCADAccepted,false);
 assert.deepEqual(API.handoff(r,c.design.id).localOptimisation,c.comparison);
}
console.log('Browser optimisation lanes:',r.optimisation.lanes, 'accepted:',improved.map(c=>[c.design.id,c.comparison.sourceGain,c.comparison.nominalGain]));

const mixedStage=messages.find(m=>m.type==='mixed-result')?.result,shape=r.shapedSkin;
assert(mixedStage&&!mixedStage.shapedSkin);for(const c of mixedStage.candidates)assert.deepEqual(r.candidates.find(x=>x.design.id===c.design.id),c);
assert.equal(shape.independentCADAccepted,false);assert.equal(shape.physicalFitCertified,false);
assert.equal(shape.status,'completed',shape.reason);assert(shape.search&&shape.search.finalists<=API.shapePolicy.maxFinalists);
assert(shape.measuredSectors.some(id=>id.startsWith('front-'))&&shape.measuredSectors.some(id=>id.startsWith('rear-')));
const curved=improved.filter(c=>c.comparison.revisionKind==='portfolio-shaped-skin');assert.deepEqual(curved.map(c=>c.design.id).sort(),shape.accepted.slice().sort());
for(const c of curved){assert(c.comparison.archPreservation.ok&&c.comparison.accessGate.ok);assert.equal(c.comparison.archSpecHash,shape.archSpecHash);}
const shapedStage=messages.find(m=>m.type==='shaped-result')?.result,repair=r.accessRepair;
assert(shapedStage&&!shapedStage.accessRepair);for(const c of shapedStage.candidates)assert.deepEqual(r.candidates.find(x=>x.design.id===c.design.id),c);
const continuityStage=messages.find(m=>m.type==='continuity-result')?.result,continuity=r.continuitySkin;
assert(shapedStage&&!shapedStage.continuitySkin);assert(continuityStage&&!continuityStage.accessRepair);for(const c of continuityStage.candidates)assert.deepEqual(r.candidates.find(x=>x.design.id===c.design.id),c);
assert(continuity&&continuity.physicalFitCertified===false&&continuity.independentCADAccepted===false);assert.equal(continuity.status,'completed',continuity.reason);
const joins=improved.filter(c=>c.comparison.revisionKind==='portfolio-continuity');assert.deepEqual(joins.map(c=>c.design.id).sort(),continuity.accepted.slice().sort());
for(const c of joins){assert(c.comparison.continuity.ok&&c.comparison.archPreservation.ok&&c.comparison.accessGate.ok);assert.equal(c.comparison.repairHash,continuity.repairHash);assert(c.design.continuity.witness.length>=2);}

assert(repair&&repair.physicalFitCertified===false&&repair.independentCADAccepted===false);
assert(['completed','not-needed'].includes(repair.status),repair.reason);
const repaired=r.candidates.filter(c=>c.comparison?.status==='local-access-improvement');assert.deepEqual(repaired.map(c=>c.design.id).sort(),repair.accepted.slice().sort());
for(const c of repaired){assert(c.comparison.accessGate.ok&&c.comparison.accessGate.residualChange<0&&c.comparison.accessGate.releasedRetainedIds.length);assert.equal(c.design.parentId,repair.parentId);assert.equal(c.design.physicalFitCertified,false);}
const repairStage=messages.find(m=>m.type==='repair-result')?.result;assert(repairStage&&!repairStage.refinedLane&&!repairStage.featureRepair);for(const c of repairStage.candidates)assert.deepEqual(r.candidates.find(x=>x.design.id===c.design.id),c);
const featureStage=messages.find(m=>m.type==='feature-result')?.result;assert(featureStage&&featureStage.featureRepair?.status==='withheld'&&!featureStage.refinedLane);assert.deepEqual(repairStage.candidates,featureStage.candidates);assert(r.featureRepair.physicalFitCertified===false&&r.featureRepair.independentCADAccepted===false);assert(r.refinedLane&&r.refinedLane.physicalFitCertified===false&&r.refinedLane.independentCADAccepted===false);assert(r.refinedLane.accepted.length<=API.refinedPolicy.maxAccepted);
if(r.hullRefinement.status!=='refined-estimate')assert.equal(r.refinedLane.status,'withheld');
for(const c of r.candidates.filter(c=>c.comparison?.status==='local-refined-hull-alternative')){assert(r.refinedLane.accepted.includes(c.design.id));assert(c.comparison.mechanicalGate.ok&&c.comparison.archGate.ok&&c.comparison.continuityGate.ok&&c.comparison.accessGate.ok);assert(c.design.id.startsWith('refined-')&&c.design.hullHypothesis.fieldHash===r.refinedLane.fieldHash);}
const visualStage=messages.find(m=>m.type==='visual-result')?.result,accessCompetition=r.accessCompetition,accessAPI=require('./car-portfolio-access'),rigid=require('./scripts/cad-rigid-sequence.cjs');
assert(visualStage);assert(visualStage.motionCompetition&&visualStage.motionCompetition.physicalFitCertified===false&&visualStage.motionCompetition.independentCADAccepted===false);for(const id of visualStage.motionCompetition.accepted){const d=visualStage.candidates.find(c=>c.design.id===id).design;assert(d.motionEvidence&&d.motionEvidence.physicalFitCertified===false&&d.motionEvidence.addedModules>0);}assert(!visualStage.accessCompetition);assert.deepEqual(r.candidates,visualStage.candidates);
assert.equal(accessCompetition.schema,accessAPI.schema);assert.equal(accessCompetition.independentCADAccepted,false);assert.equal(accessCompetition.physicalFitCertified,false);
assert.equal(accessCompetition.status,'completed',accessCompetition.reason);
assert(accessCompetition.candidates.length>=2&&accessCompetition.candidates.length<=accessAPI.policy.maxCandidates);
assert.equal(accessCompetition.visualLeaderId,r.preferredSourceId);assert.deepEqual(accessCompetition.lanes,accessAPI.shortlist(r));
for(const row of accessCompetition.candidates){const d=r.candidates.find(c=>c.design.id===row.id).design,expected=rigid.analyse(d.placements);assert.equal(row.residualParts,expected.stats.residualParts);assert.equal(row.placementHash,expected.designHash);}
assert.equal(accessCompetition.preferredAccessId,accessAPI.choose(r.preferredSourceId,accessCompetition.candidates));
const accessStage=messages.find(m=>m.type==='access-result')?.result;assert(accessStage&&!accessStage.featureDemand);assert.deepEqual(accessStage.candidates,r.candidates);assert.deepEqual(accessStage.accessCompetition,r.accessCompetition);assert(r.featureDemand&&r.featureDemand.status==='withheld'&&r.featureDemand.physicalFitCertified===false&&r.featureDemand.independentCADAccepted===false);
const assets=require('./car-browser-native-assets');
const shadedCandidate=r.candidates.find(c=>c.design.id===r.preferredSourceId),surface=require('./car-candidate-surface'),sourceMeshes=await assets.load(async url=>new Response(fs.readFileSync(url)));
const shaded=surface.render({design:shadedCandidate.design,reference:r.reference,visuals:shadedCandidate.visuals},sourceMeshes);
assert.equal(shaded.views.length,9);assert.equal(shaded.independentCADAccepted,false);assert.equal(shaded.physicalFitCertified,false);
await assert.rejects(assets.load(async url=>{if(url.endsWith('source-00.json.gz')){const b=fs.readFileSync(url);b[10]^=1;return new Response(b);}return new Response(fs.readFileSync(url));}),/Compressed source asset hash changed/);

assert(messages.some(m=>m.type==='progress'&&m.message.includes('fixed-view candidate')));
const candidate=r.candidates[0],handoff=API.handoff(r,candidate.design.id);
assert.deepEqual(handoff.design,candidate.design);assert.deepEqual(handoff.reference,r.reference);
assert(!('source' in handoff));assert.deepEqual(handoff.sourceDiagnostic.summary,candidate.sourceScore);assert(!('pixels' in handoff));assert.equal(handoff.independentCADAccepted,false);
assert.throws(()=>API.handoff(r,'wrong'));
assert.throws(()=>API.run({plan:{},reconstruction:{},source:{}}),/Invalid parametric/);
if(r.preferredNominalId){
 assert.equal(r.preferredNominalId,r.candidates[0].design.id);assert(r.candidates[0].score.valid);
 assert(r.candidates.filter(c=>c.score.valid).every(c=>c.score.weightedIoUPercent<=r.candidates[0].score.weightedIoUPercent));
}
const unsupported=API.run({plan:{...plan,source:{...plan.source,topView:null}},reconstruction:{},source:{}});
assert.equal(unsupported.status,'withheld');assert.equal(unsupported.preferredNominalId,null);
console.log('PASS browser-worker real source package competition, fixed source wire parity, all mapped placements, exact CAD handoff and provisional withholding:',r.candidates.map(c=>[c.design.id,c.design.placements.length,c.score.weightedIoUPercent,c.sourceScore.weightedIoUPercent]),'source rank:',r.preferredSourceId);
})().catch(e=>{console.error(e);process.exitCode=1;});
